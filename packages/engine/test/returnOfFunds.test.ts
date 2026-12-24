import { describe, expect, it } from 'vitest';
import { addDays } from '../src/dates.ts';
import { dollars } from '../src/money.ts';
import { countDays, earnedPermille, returnOfFunds, type FederalAid, type ReturnInput } from '../src/rules/returnOfFunds.ts';

const aid = (pell: number, other = 0, subsidized = 0, unsubsidized = 0): FederalAid => ({
  pellCents: dollars(pell),
  otherGrantCents: dollars(other),
  subsidizedCents: dollars(subsidized),
  unsubsidizedCents: dollars(unsubsidized),
});
const base: ReturnInput = {
  withdrawalDate: '2027-01-18',
  begunClasses: [{ start: '2027-01-08', end: '2027-05-04' }],
  breaks: [],
  disbursed: aid(0),
  notYetDisbursed: aid(0),
  institutionalChargesCents: 0,
};

describe('Return of Title IV Funds: official 2026-27 case studies (Vol. 5, Ch. 3)', () => {
  it('Case Study 1: 52 of 110 days, $277.10 still to be offered', () => {
    const result = returnOfFunds({
      ...base,
      begunClasses: [{ start: '2026-08-23', end: '2026-12-10' }],
      withdrawalDate: '2026-10-13',
      disbursed: aid(1000),
      notYetDisbursed: aid(0, 0, 1700),
    });
    expect(result).toMatchObject({
      daysCompleted: 52,
      daysInPeriod: 110,
      earnedPermille: 473,
      earnedCents: dollars(1277.1),
      postWithdrawalCents: dollars(277.1),
      amountCents: 0,
      grantsKeptCents: dollars(1000),
      loansKeptCents: dollars(277.1),
    });
    expect(result.reason).toContain('must offer you $277.10');
  });
  it('Case Study 2: a 7-day break is left out, school returns $900, student repays $140', () => {
    const result = returnOfFunds({
      ...base,
      breaks: [{ start: '2027-03-08', end: '2027-03-14' }],
      disbursed: aid(1400, 1200),
      institutionalChargesCents: dollars(1000),
    });
    expect(result).toMatchObject({
      daysCompleted: 11,
      daysInPeriod: 110,
      earnedPermille: 100,
      earnedCents: dollars(260),
      schoolReturnsCents: dollars(900),
      schoolReturns: aid(900),
      studentGrantRepaymentCents: dollars(140),
      grantsKeptCents: dollars(1560),
    });
  });
  it('Case Study 3: loans go back before Pell, and grant protection leaves the student owing nothing', () => {
    const result = returnOfFunds({
      ...base,
      begunClasses: [{ start: '2026-09-01', end: '2026-12-09' }],
      withdrawalDate: '2026-10-20',
      disbursed: aid(2750, 2000, 1930),
      institutionalChargesCents: dollars(6500),
    });
    expect(result).toMatchObject({
      earnedPermille: 500,
      schoolReturnsCents: dollars(3250),
      schoolReturns: aid(1320, 0, 1930),
      studentGrantRepaymentCents: 0,
      loansKeptCents: 0,
    });
  });
});

describe('Return of Title IV Funds: the 60% point', () => {
  it('60% exactly earns 60%; one day more earns 100%', () => {
    expect(earnedPermille(60, 100)).toBe(600);
    expect(earnedPermille(61, 100)).toBe(1000);
  });
  it('0.6001 is not rounded back down to 60% (Handbook rounding exception)', () => {
    expect(earnedPermille(6001, 10_000)).toBe(1000);
    expect(earnedPermille(6000, 10_000)).toBe(600);
  });
  it('0.4486 rounds to 44.9% (Handbook rounding example)', () => {
    expect(earnedPermille(4486, 10_000)).toBe(449);
  });
  it('a day before, on and after the point in a 100-day term', () => {
    const start = '2026-09-01';
    const on = (day: number) =>
      returnOfFunds({
        ...base,
        begunClasses: [{ start, end: addDays(start, 99) }],
        withdrawalDate: addDays(start, day - 1),
        disbursed: aid(3000),
        institutionalChargesCents: dollars(3000),
      }).amountCents;
    expect([on(59), on(60), on(61)]).toEqual([dollars(1230), dollars(1200), 0]);
  });
  it('refuses a period with no days', () => {
    expect(() => earnedPermille(0, 0)).toThrow(RangeError);
  });
});

describe('Return of Title IV Funds: details', () => {
  it('Handbook Vol. 5, Ch. 2, Example 11: a module never begun is left out, so 35 of 56 days passes 60%', () => {
    const module1 = { start: '2026-08-24', end: '2026-10-18' };
    const days = countDays([module1], [], '2026-09-27');
    expect(days).toEqual({ completed: 35, total: 56 });
    expect(earnedPermille(days.completed, days.total)).toBe(1000);
  });
  it('a 4-day break still counts; a 5-day break does not', () => {
    const term = [{ start: '2026-09-01', end: '2026-09-30' }];
    expect(countDays(term, [{ start: '2026-09-10', end: '2026-09-13' }], '2026-09-30').total).toBe(30);
    expect(countDays(term, [{ start: '2026-09-10', end: '2026-09-14' }], '2026-09-30').total).toBe(25);
  });
  it('a student grant debt of $50 is forgiven, $50.01 is not', () => {
    // 10% earned, no school charges: debt = 90% of the grant minus 50% protection = 40% of the grant.
    const owes = (grant: number) =>
      returnOfFunds({ ...base, begunClasses: [{ start: '2027-01-09', end: '2027-04-18' }], disbursed: aid(grant) })
        .studentGrantRepaymentCents;
    expect(owes(125)).toBe(0);
    expect(owes(125.03)).toBe(50_01);
  });
  it('loans the school does not return stay the student\'s debt on normal terms', () => {
    const result = returnOfFunds({ ...base, begunClasses: [{ start: '2027-01-09', end: '2027-04-18' }], disbursed: aid(0, 0, 1000, 1000) });
    expect(result).toMatchObject({ schoolReturnsCents: 0, studentLoanStillOwedCents: dollars(1800), amountCents: 0 });
  });
});
