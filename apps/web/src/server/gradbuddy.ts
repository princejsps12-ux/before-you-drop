import { createHash } from 'node:crypto';
import type { DebtAnswer, DebtChange, DebtOption, DebtPlan, DebtProfile, DebtRequest } from '../lib/debt.ts';

/*
 * Asks GradBuddy for a student-loan plan before and after a change. docs/GRADBUDDY.md explains the
 * method and its limits. Nothing is logged, and nothing is stored apart from a short memory cache.
 */

const LIVE_API = 'https://plan.gradbuddy.io';
const PARTNER = 'before-you-drop';
const GRANT_ROW = 'Estimated Financial Aid & Scholarships';
const CACHE_MS = 10 * 60_000;
const CACHE_SIZE = 200;
const MAX_CALLS_PER_MINUTE = 40;
const MAX_CHANGE_CENTS = 5_000_000;

export interface Settings {
  baseUrl: string;
  testServer: boolean;
  timeoutMs: number;
  fetch: typeof fetch;
  now: () => number;
}

/** Tests may point to a local stand-in server. Any other address is refused, and test answers are labelled. */
export function settingsFrom(env: Record<string, string | undefined>): Settings {
  const override = env['GRADBUDDY_TEST_URL'];
  if (override !== undefined && !['localhost', '127.0.0.1'].includes(new URL(override).hostname)) {
    throw new Error('GRADBUDDY_TEST_URL may only point to this computer.');
  }
  return {
    baseUrl: override ?? LIVE_API,
    testServer: override !== undefined,
    timeoutMs: Number(env['GRADBUDDY_TIMEOUT_MS'] ?? 8000),
    fetch: globalThis.fetch,
    now: () => Date.now(),
  };
}

// ---------- Checking what the browser sent ----------

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const isCents = (v: unknown, min: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= MAX_CHANGE_CENTS;

/** Returns the request, or one sentence that says what is wrong. Unknown fields are dropped. */
export function readRequest(body: unknown): DebtRequest | string {
  if (!isRecord(body) || !isRecord(body['profile']) || !Array.isArray(body['changes'])) return 'The request is not complete.';
  const { college, major, degreeType, state, familyIncome } = body['profile'];
  if (!isText(college, 120)) return 'Enter a college name.';
  if (!isText(major, 120)) return 'Enter a major.';
  if (degreeType !== 'associates' && degreeType !== 'bachelors') return "The degree must be an associate's or a bachelor's.";
  if (typeof state !== 'string' || !/^[A-Za-z]{2}$/.test(state)) return 'Enter the home state as two letters, for example OH.';
  if (typeof familyIncome !== 'number' || !Number.isFinite(familyIncome) || familyIncome < 0 || familyIncome > 10_000_000) return 'Enter a family income from $0 to $10,000,000.';

  const changes: DebtChange[] = [];
  for (const c of body['changes'] as unknown[]) {
    if (!isRecord(c)) return 'The request is not complete.';
    const { id, grantsLostCents, billChangeCents } = c;
    if ((id !== 'idea' && id !== 'best') || changes.some((known) => known.id === id)) return 'The request is not complete.';
    if (!isCents(grantsLostCents, 0) || !isCents(billChangeCents, -MAX_CHANGE_CENTS)) return 'An amount is outside the range we can check.';
    changes.push({ id, grantsLostCents, billChangeCents });
  }
  return { profile: { college: college.trim(), major: major.trim(), degreeType, state: state.toUpperCase(), familyIncome }, changes };
}

// ---------- Reading what GradBuddy answered ----------

/** GradBuddy is down, slow, or answered something we cannot trust. */
class Unavailable extends Error {}
/** GradBuddy does not know the college, major or another value. */
class Refused extends Error {
  readonly suggestions: string[];
  constructor(message: string, suggestions: string[]) {
    super(message);
    this.suggestions = suggestions;
  }
}

const FIELD_MESSAGES: Record<string, string> = {
  college: 'GradBuddy does not know this college. Use the exact name of a real US college.',
  major: 'GradBuddy does not list this major for this degree. Use its exact name.',
  degree_type: 'This college does not give this kind of degree.',
  state: 'Enter the home state as two letters, for example OH.',
};

interface Plan {
  kind: 'plan' | 'no-loans' | 'no-plan';
  reason: string;
  college: string;
  borrowed: number;
  repaid: number;
  url: string;
  grantRow: { name: string; amount: number; is_recurring: boolean } | null;
  tuition: number;
  growth: number;
  years: number;
  /** Totals over all college years. GradBuddy leaves them out when nothing is borrowed. */
  totals: { grants: number; tuition: number } | null;
  /** Everything else the plan was built from. It must not move between calls. */
  otherInputs: string;
}

const number = (v: unknown): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Unavailable('A number is missing.');
  return v;
};
const record = (v: unknown): Record<string, unknown> => {
  if (!isRecord(v)) throw new Unavailable('A part is missing.');
  return v;
};

/** Only real GradBuddy pages are shown as links. */
function planUrl(v: unknown): string {
  const url = typeof v === 'string' ? URL.parse(v) : null;
  if (url?.protocol !== 'https:' || !(url.hostname === 'gradbuddy.io' || url.hostname.endsWith('.gradbuddy.io'))) throw new Unavailable('The link is not a GradBuddy link.');
  return url.href;
}

function readPlan(body: unknown): Plan {
  const answer = record(body);
  const person = record(answer['person']);
  const explanation = record(answer['explanation']);
  const { kind } = explanation;
  if (kind !== 'plan' && kind !== 'no-loans' && kind !== 'no-plan') throw new Unavailable('Unknown kind of plan.');
  const result = record(answer['result']);
  const rows = Array.isArray(person['scholarships']) ? person['scholarships'].map(record) : [];
  const row = rows.find((r) => r['name'] === GRANT_ROW);
  const breakdown = isRecord(answer['headline']) && isRecord(answer['headline']['breakdown']) ? answer['headline']['breakdown'] : null;
  const collegeYears = breakdown && Array.isArray(breakdown['college_years']) ? breakdown['college_years'].map(record) : null;
  const { scholarships: _rows, tuition, ...others } = person;
  const college = record(answer['context'])['college_name'];
  return {
    kind,
    reason: typeof explanation['title'] === 'string' ? explanation['title'] : '',
    college: typeof college === 'string' ? college : '',
    borrowed: number(result['total_borrowed']),
    repaid: number(result['total_cost']),
    url: planUrl(record(answer['link'])['url']),
    grantRow: row ? { name: GRANT_ROW, amount: number(row['amount']), is_recurring: row['is_recurring'] === true } : null,
    tuition: number(tuition),
    growth: number(person['tuition_increase_rate']),
    years: number(person['graduation_time']),
    totals: collegeYears && {
      grants: collegeYears.reduce((n, y) => n + number(y['grants']), 0),
      tuition: collegeYears.reduce((n, y) => n + number(y['tuition']), 0),
    },
    otherInputs: JSON.stringify(others),
  };
}

// ---------- Asking ----------

/**
 * GradBuddy repeats a yearly amount in every college year and lets it grow. A one-time loss is
 * therefore divided so that its yearly parts add up to exactly the real amount, once.
 */
export function yearlyShare(once: number, growth: number, years: number): number {
  let growthSum = 0;
  for (let y = 0; y < years; y++) growthSum += (1 + growth) ** y;
  return once / growthSum;
}

const cents = (dollars: number): number => Math.round(dollars * 100) / 100;

export function createDebtService(settings: Settings): (request: DebtRequest) => Promise<DebtAnswer> {
  const cache = new Map<string, { until: number; answer: Promise<DebtAnswer> }>();
  let recentCalls: number[] = [];

  async function call(profile: DebtProfile, changes: Record<string, unknown>): Promise<Plan> {
    const now = settings.now();
    recentCalls = recentCalls.filter((t) => now - t < 60_000);
    if (recentCalls.length >= MAX_CALLS_PER_MINUTE) throw new Unavailable('Too many calls.');
    recentCalls.push(now);

    let response: Response;
    let body: unknown;
    try {
      response = await settings.fetch(`${settings.baseUrl}/v1/plan`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'user-agent': PARTNER },
        body: JSON.stringify({
          partner: PARTNER,
          person: {
            college: /^\d+$/.test(profile.college) ? Number(profile.college) : profile.college,
            major: profile.major,
            degree_type: profile.degreeType,
            state: profile.state,
            family_income: profile.familyIncome,
            ...changes,
          },
        }),
        signal: AbortSignal.timeout(settings.timeoutMs),
        redirect: 'error',
        cache: 'no-store',
      });
      body = await response.json();
    } catch {
      throw new Unavailable('No answer.');
    }
    if (response.status === 400 && isRecord(body) && typeof body['error'] === 'string') {
      const closest = Array.isArray(body['closest']) ? body['closest'] : [];
      const labels = closest.map((c: unknown) => (isRecord(c) ? c['label'] : c)).filter((l) => typeof l === 'string');
      const field = typeof body['field'] === 'string' ? body['field'] : '';
      throw new Refused(FIELD_MESSAGES[field] ?? 'GradBuddy did not accept these details. Check the college, degree, major and state.', labels.slice(0, 5));
    }
    if (!response.ok) throw new Unavailable(`Status ${response.status}.`);
    return readPlan(body);
  }

  const asPlan = (p: Plan): DebtPlan => ({ borrowed: p.borrowed, repaid: p.repaid, url: p.url });

  async function after(profile: DebtProfile, before: Plan, change: DebtChange): Promise<DebtOption> {
    const { id } = change;
    const grantsLost = change.grantsLostCents / 100;
    const billChange = change.billChangeCents / 100;
    if (grantsLost === 0 && billChange === 0) return { id, kind: 'same' };

    // The grant row goes back with the loss taken out of it. Leaving it out would erase all grants.
    const row = before.grantRow ?? { name: GRANT_ROW, amount: 0, is_recurring: true };
    const amount = cents(row.amount - yearlyShare(grantsLost, before.growth, before.years));
    const tuition = cents(before.tuition + yearlyShare(billChange, before.growth, before.years));
    if (amount < 0 || tuition < 0) throw new Unavailable('The loss is larger than the grant estimate.');
    const plan = await call(profile, { scholarships: [{ ...row, amount }], tuition });
    if (plan.kind === 'no-plan') return { id, kind: 'noPlan', url: plan.url };

    // Check that GradBuddy really priced our change, once, and changed nothing else.
    const sameInputs = plan.otherInputs === before.otherInputs && plan.grantRow?.amount === amount && plan.tuition === tuition;
    const rounding = before.years + 1; // It rounds each year to whole dollars.
    const pricedOnce =
      !plan.totals ||
      !before.totals ||
      (Math.abs(before.totals.grants - plan.totals.grants - grantsLost) <= rounding && Math.abs(plan.totals.tuition - before.totals.tuition - billChange) <= rounding);
    if (!sameInputs || !pricedOnce) throw new Unavailable('The two plans cannot be compared.');
    return { id, kind: 'plan', plan: asPlan(plan) };
  }

  async function ask({ profile, changes }: DebtRequest): Promise<DebtAnswer> {
    try {
      const before = await call(profile, {});
      const shared = { checkedAt: new Date(settings.now()).toISOString(), testServer: settings.testServer, college: before.college };
      if (before.kind === 'no-plan') return { status: 'noPlan', ...shared, reason: before.reason, url: before.url };
      const options = await Promise.all(changes.map((c) => after(profile, before, c)));
      return { status: 'ok', ...shared, years: before.years, before: asPlan(before), after: options };
    } catch (error) {
      if (error instanceof Refused) return { status: 'badInput', message: error.message, suggestions: error.suggestions };
      return { status: 'unavailable', message: 'GradBuddy did not give an answer we can use, so there is no debt estimate right now. Everything else on this page still works.' };
    }
  }

  return async (request) => {
    // Hashed, so family income is never kept as readable text.
    const key = createHash('sha256').update(JSON.stringify(request)).digest('hex');
    const now = settings.now();
    for (const [k, entry] of cache) if (entry.until <= now) cache.delete(k);
    const known = cache.get(key);
    if (known) return known.answer;

    const answer = ask(request);
    if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value ?? '');
    cache.set(key, { until: now + CACHE_MS, answer });
    // Failures are not remembered, so the next try asks again.
    if ((await answer).status === 'unavailable') cache.delete(key);
    return answer;
  };
}
