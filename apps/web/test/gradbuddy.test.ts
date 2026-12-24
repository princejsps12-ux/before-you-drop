import { describe, expect, it, vi } from 'vitest';
import type { DebtRequest } from '../src/lib/debt.ts';
import { createDebtService, readRequest, settingsFrom, yearlyShare, type Settings } from '../src/server/gradbuddy.ts';

const GRANT_ROW = 'Estimated Financial Aid & Scholarships';
const request: DebtRequest = {
  profile: { college: '202222', major: 'Business', degreeType: 'associates', state: 'OH', familyIncome: 31_000 },
  changes: [
    { id: 'idea', grantsLostCents: 1525_00, billChangeCents: -240_00 },
    { id: 'best', grantsLostCents: 0, billChangeCents: 240_00 },
  ],
};

interface Sent {
  partner: string;
  person: { college: unknown; tuition?: number; scholarships?: { name: string; amount: number; is_recurring: boolean }[] };
}

/** Answers like GradBuddy: the grant row and the costs grow each year, and the gap is borrowed. */
function plan(sent: Sent, change: Record<string, unknown> = {}): unknown {
  const [growth, years] = [0.033, 2];
  const tuition = sent.person.tuition ?? 6050;
  const row = sent.person.scholarships?.[0] ?? { name: GRANT_ROW, amount: 8264, is_recurring: true };
  const collegeYears = Array.from({ length: years }, (_, y) => ({ tuition: Math.round(tuition * (1 + growth) ** y), grants: Math.round(row.amount * (1 + growth) ** y) }));
  const borrowed = collegeYears.reduce((n, y) => n + y.tuition + 7673 - y.grants, 0);
  return {
    person: { tuition, scholarships: [row], tuition_increase_rate: growth, graduation_time: years, max_dti: 0.2 },
    context: { college_name: 'Columbus State Community College' },
    explanation: { kind: 'plan', title: 'Borrow' },
    result: { total_borrowed: borrowed, total_cost: borrowed * 1.1 },
    headline: { breakdown: { college_years: collegeYears } },
    link: { url: 'https://uat.gradbuddy.io/undergrad-planner?plan=x' },
    ...change,
  };
}

function setup(answer: (sent: Sent, call: number) => Response | Promise<Response>, more: Partial<Settings> = {}) {
  const sent: Sent[] = [];
  const fake = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(init?.body as string) as Sent;
    sent.push(body);
    return answer(body, sent.length);
  });
  const clock = { now: 1_800_000_000_000 };
  const service = createDebtService({ baseUrl: 'https://plan.gradbuddy.io', testServer: false, timeoutMs: 50, fetch: fake, now: () => clock.now, ...more });
  return { service, sent, fake, clock };
}
const ok = (body: unknown): Response => Response.json(body);

describe('a one-time loss as a yearly share', () => {
  it('adds up to exactly the loss after growth', () => {
    const share = yearlyShare(1285, 0.033, 4);
    expect([0, 1, 2, 3].reduce((n, y) => n + share * 1.033 ** y, 0)).toBeCloseTo(1285, 8);
  });
});

describe('asking GradBuddy', () => {
  it('gets the baseline first, then sends the grant row back with only the loss taken out', async () => {
    const { service, sent } = setup((s) => ok(plan(s)));
    const answer = await service(request);
    expect(sent[0]?.partner).toBe('before-you-drop');
    expect(sent[0]?.person).toEqual({ college: 202222, major: 'Business', degree_type: 'associates', state: 'OH', family_income: 31_000 });
    expect(sent[1]?.person.scholarships).toEqual([{ name: GRANT_ROW, amount: 7513.88, is_recurring: true }]);
    expect(sent[1]?.person.tuition).toBeCloseTo(6050 - 118.05, 2);
    expect(sent[2]?.person.scholarships?.[0]?.amount).toBe(8264);
    if (answer.status !== 'ok') throw new Error(answer.status);
    const gaps = answer.after.map((o) => (o.kind === 'plan' ? Math.round(o.plan.borrowed - answer.before.borrowed) : null));
    // $1,525 lost, $240 back: about $1,285 once. The swap: about $240 once.
    expect(Math.abs((gaps[0] ?? 0) - 1285)).toBeLessThanOrEqual(3);
    expect(Math.abs((gaps[1] ?? 0) - 240)).toBeLessThanOrEqual(3);
  });
  it('does not call again when nothing it can price has changed', async () => {
    const { service, fake } = setup((s) => ok(plan(s)));
    expect(await service({ ...request, changes: [{ id: 'idea', grantsLostCents: 0, billChangeCents: 0 }] })).toMatchObject({ status: 'ok', after: [{ id: 'idea', kind: 'same' }] });
    expect(fake).toHaveBeenCalledTimes(1);
  });
  it('says when there is no affordable plan, before or after', async () => {
    const none = { explanation: { kind: 'no-plan', title: 'Too much' }, result: { total_borrowed: 0, total_cost: 0 }, headline: { kind: 'infeasible' } };
    expect(await setup((s) => ok(plan(s, none))).service(request)).toMatchObject({ status: 'noPlan', reason: 'Too much' });
    expect(await setup((s, n) => ok(plan(s, n === 1 ? {} : none))).service(request)).toMatchObject({ status: 'ok', after: [{ kind: 'noPlan' }, { kind: 'noPlan' }] });
  });
  it('accepts a student who needs no loans', async () => {
    const free = { explanation: { kind: 'no-loans', title: 'No loans needed' }, result: { total_borrowed: 0, total_cost: 0 }, headline: { kind: 'no-loans' } };
    expect(await setup((s) => ok(plan(s, free))).service(request)).toMatchObject({ status: 'ok', before: { borrowed: 0 }, after: [{ plan: { borrowed: 0 } }, { plan: { borrowed: 0 } }] });
  });
});

describe('when something is wrong, no number is shown', () => {
  const unavailable = { status: 'unavailable' };
  it.each([
    ['an error status', () => Response.json({ error: 'x' }, { status: 503 })],
    ['text that is not JSON', () => new Response('<html>')],
    ['a missing part', () => ok({})],
    ['no answer', () => Promise.reject(new Error('network'))],
  ])('%s', async (_name, answer) => {
    expect(await setup(answer).service(request)).toMatchObject(unavailable);
  });
  it('a slow answer', async () => {
    const { service } = setup(() => ok({}), {
      fetch: ((_url: unknown, init?: RequestInit) => new Promise((_resolve, reject) => { init?.signal?.addEventListener('abort', () => { reject(new Error('timeout')); }); })),
    });
    expect(await service(request)).toMatchObject(unavailable);
  });
  it('a plan that ignored our change, or changed something else', async () => {
    expect(await setup((s) => ok(plan({ ...s, person: { college: 1 } }))).service(request)).toMatchObject(unavailable);
    const moved = (s: Sent, n: number) => {
      const body = plan(s) as { person: Record<string, unknown> };
      return ok({ ...body, person: { ...body.person, max_dti: n } });
    };
    expect(await setup(moved).service(request)).toMatchObject(unavailable);
  });
  it('a loss larger than the grants GradBuddy estimates', async () => {
    expect(await setup((s) => ok(plan(s))).service({ ...request, changes: [{ id: 'idea', grantsLostCents: 30_000_00, billChangeCents: 0 }] })).toMatchObject(unavailable);
  });
  it('a link that does not go to GradBuddy', async () => {
    for (const url of ['https://evil.example/plan', 'http://gradbuddy.io/x', 'https://notgradbuddy.io/x', 'javascript:alert(1)']) {
      expect(await setup((s) => ok(plan(s, { link: { url } }))).service(request)).toMatchObject(unavailable);
    }
  });
});

describe('refused details', () => {
  it('explains the field in our words and passes on the suggestions', async () => {
    const refuse = () => Response.json({ error: 'person.major ...', field: 'major', closest: [{ value: 'a', label: 'Business' }] }, { status: 400 });
    expect(await setup(refuse).service(request)).toEqual({ status: 'badInput', message: 'GradBuddy does not list this major for this degree. Use its exact name.', suggestions: ['Business'] });
  });
});

describe('memory cache', () => {
  it('answers the same question once, keeps the time of the real answer, and forgets after ten minutes', async () => {
    const { service, fake, clock } = setup((s) => ok(plan(s)));
    const first = await service(request);
    clock.now += 9 * 60_000;
    expect(await service(request)).toEqual(first);
    expect(fake).toHaveBeenCalledTimes(3);
    clock.now += 2 * 60_000;
    expect(await service(request)).not.toEqual(first);
    expect(fake).toHaveBeenCalledTimes(6);
  });
  it('never uses an old answer when GradBuddy goes down, and tries again next time', async () => {
    let down = false;
    const { service, clock } = setup((s) => (down ? new Response('', { status: 500 }) : ok(plan(s))));
    await service(request);
    clock.now += 11 * 60_000;
    down = true;
    expect(await service(request)).toMatchObject({ status: 'unavailable' });
    down = false;
    expect(await service(request)).toMatchObject({ status: 'ok' });
  });
  it('stops after too many calls in a minute', async () => {
    const { service, fake } = setup((s) => ok(plan(s)));
    for (let i = 0; i < 20; i++) await service({ ...request, profile: { ...request.profile, familyIncome: i } });
    expect(fake.mock.calls.length).toBeLessThanOrEqual(40);
  });
});

describe('input checks', () => {
  const body = (profile: object, changes: unknown = []) => readRequest({ profile: { ...request.profile, ...profile }, changes });
  it('accepts a good request and drops unknown fields', () => {
    expect(readRequest({ ...request, name: 'secret', profile: { ...request.profile, state: 'oh', ssn: '1' } })).toEqual(request);
  });
  it.each([
    [null, 'not complete'],
    [{ profile: {}, changes: [] }, 'college'],
  ])('refuses %j', (input, text) => {
    expect(readRequest(input)).toContain(text);
  });
  it('refuses each bad field', () => {
    expect(body({ college: 'x'.repeat(121) })).toContain('college');
    expect(body({ major: ' ' })).toContain('major');
    expect(body({ degreeType: 'masters' })).toContain('degree');
    expect(body({ state: 'Ohio' })).toContain('state');
    expect(body({ familyIncome: -1 })).toContain('income');
    const change = { id: 'idea', grantsLostCents: 1, billChangeCents: 0 };
    for (const bad of [[null], [{ ...change, id: 'other' }], [change, change]]) expect(body({}, bad)).toContain('not complete');
    for (const bad of [{ grantsLostCents: -1 }, { grantsLostCents: 1.5 }, { billChangeCents: 9e9 }]) expect(body({}, [{ ...change, ...bad }])).toContain('range');
  });
});

describe('settings', () => {
  it('use the real service unless a local test server is named', () => {
    expect(settingsFrom({})).toMatchObject({ baseUrl: 'https://plan.gradbuddy.io', testServer: false });
    expect(settingsFrom({ GRADBUDDY_TEST_URL: 'http://localhost:4010' })).toMatchObject({ testServer: true });
    expect(() => settingsFrom({ GRADBUDDY_TEST_URL: 'https://example.com' })).toThrow(/this computer/);
  });
});
