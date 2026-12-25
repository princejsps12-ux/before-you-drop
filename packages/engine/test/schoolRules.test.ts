import { describe, expect, it } from 'vitest';
import { dollars } from '../src/money.ts';
import { scholarshipLoss, type Scholarship } from '../src/rules/scholarship.ts';
import { refundPercent, tuitionChange, tuitionFor, type TuitionChange, type TuitionPlan } from '../src/rules/tuition.ts';

const source = { title: 'Test school', url: 'https://example.edu/', checkedOn: '2026-12-25' };
const perCredit: TuitionPlan = { kind: 'perCredit', perCreditCents: dollars(200) };
const flat: TuitionPlan = { kind: 'flat', flatCents: dollars(5000), minCredits: 12, maxCredits: 18, perCreditCents: dollars(400) };
const schedule = [
  { through: '2026-09-04', percent: 100 },
  { through: '2026-09-18', percent: 50 },
];
const change = (extra: Partial<TuitionChange>): number =>
  tuitionChange({ plan: perCredit, schedule, date: '2026-09-04', creditsBefore: 12, creditsDropped: 3, creditsAdded: 0, source, ...extra }).amountCents;

describe('tuition refund by date', () => {
  it('uses each step through its last day, then 0%', () => {
    expect(['2026-09-04', '2026-09-05', '2026-09-18', '2026-09-19'].map((d) => refundPercent(schedule, d))).toEqual([100, 50, 50, 0]);
  });
  it('charges by credit or with a flat price for a range', () => {
    expect(tuitionFor(perCredit, 9)).toBe(dollars(1800));
    expect([11, 12, 18, 19].map((c) => tuitionFor(flat, c) / 100)).toEqual([4400, 5000, 5000, 5400]);
  });
  it('refunds per-credit drops by date', () => {
    expect(change({})).toBe(-dollars(600));
    expect(change({ date: '2026-09-18' })).toBe(-dollars(300));
    expect(change({ date: '2026-09-19' })).toBe(0);
  });
  it('gives nothing back when a drop stays inside the flat price', () => {
    expect(change({ plan: flat, creditsBefore: 15 })).toBe(0);
    expect(change({ plan: flat, creditsBefore: 12 })).toBe(-dollars(1400));
  });
  it('says beside every refund that colleges differ, and only there', () => {
    const reason = (extra: Partial<TuitionChange>): string => tuitionChange({ plan: perCredit, schedule, date: '2026-09-10', creditsBefore: 12, creditsDropped: 3, creditsAdded: 0, source, ...extra }).reason;
    expect(reason({})).toBe('Your bill falls by $300. The school refunds 50% on Sep 10, 2026. Refund rules and dates differ by college.');
    for (const refund of [{ creditsAdded: 3 }, { date: '2026-09-19' }]) expect(reason(refund)).toContain('Refund rules and dates differ by college.');
    expect(reason({ plan: flat, creditsBefore: 15 })).not.toContain('Refund');
  });
  it('a swap costs nothing at 100% refund, and the full price of the new class at 0%', () => {
    expect(change({ creditsAdded: 3 })).toBe(0);
    expect(change({ creditsAdded: 3, date: '2026-09-19' })).toBe(dollars(600));
    expect(change({ creditsAdded: 3, date: '2026-09-19', plan: flat })).toBe(0);
  });
});

describe('scholarship minimum credits', () => {
  const award: Scholarship = {
    name: 'Test award',
    minCredits: 12,
    checkedOn: '2026-09-21',
    thisTermCents: dollars(500),
    nextTermCents: dollars(700),
    source,
  };
  it('is safe at 12 credits and lost at 11', () => {
    expect(scholarshipLoss(award, 12, '2026-09-10')).toMatchObject({ amountCents: 0, nextTermCents: 0 });
    expect(scholarshipLoss(award, 11, '2026-09-10')).toMatchObject({ amountCents: dollars(500), nextTermCents: dollars(700) });
  });
  it('says that falling below the minimum is the reason, not the drop itself', () => {
    const lost = scholarshipLoss(award, 9, '2026-09-10').reason;
    expect(lost).toContain('This scholarship (Test award) needs 12 credits. Dropping leaves you with 9.');
    expect(lost).toContain('If you stay at 12 credits or more, dropping a class does not cost you this scholarship.');
    expect(scholarshipLoss(award, 13, '2026-09-10').reason).toBe('This scholarship (Test award) is safe. It needs 12 credits, and you would have 13.');
  });
  it('is lost on the check date and safe the day after', () => {
    expect(scholarshipLoss(award, 9, '2026-09-21').amountCents).toBe(dollars(500));
    expect(scholarshipLoss(award, 9, '2026-09-22').amountCents).toBe(0);
  });
  it('with an end-of-term check, no drop date is safe', () => {
    expect(scholarshipLoss({ ...award, checkedOn: null }, 9, '2026-11-30').amountCents).toBe(dollars(500));
  });
});
