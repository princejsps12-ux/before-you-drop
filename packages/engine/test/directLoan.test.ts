import { describe, expect, it } from 'vitest';
import { dollars } from '../src/money.ts';
import { ANNUAL_LOAN_LIMITS, directLoanForYear, loanTotal, type LoanInput, type LoanPair } from '../src/rules/directLoan.ts';

const loan = (subsidized: number, unsubsidized: number): LoanPair => ({
  subsidizedCents: dollars(subsidized),
  unsubsidizedCents: dollars(unsubsidized),
});
const firstYear = ANNUAL_LOAN_LIMITS.dependent.first;
const year = (credits: number[], extra: Partial<LoanInput> = {}): LoanInput => ({
  limit: firstYear,
  requested: firstYear,
  terms: credits.map((c) => ({ credits: c, disbursed: null })),
  fullTimeCreditsPerTerm: 12,
  halfTimeCredits: 6,
  distribution: 'equal',
  ...extra,
});

describe('Direct Loan yearly limits', () => {
  it('match Handbook Vol. 8, Ch. 4, Tables 1A and 1B', () => {
    const totals = (group: Record<string, LoanPair>) => Object.values(group).map((p) => loanTotal(p) / 100);
    expect(totals(ANNUAL_LOAN_LIMITS.dependent)).toEqual([5500, 6500, 7500]);
    expect(totals(ANNUAL_LOAN_LIMITS.independent)).toEqual([9500, 10500, 12500]);
  });
});

describe('Direct Loan cut for part-time years: official examples (Vol. 8, Ch. 4)', () => {
  it('Examples 3 and 8: 9 + 12 credits give 88%, split evenly', () => {
    const result = directLoanForYear(year([9, 12]));
    expect(result.percent).toBe(88);
    expect(result.reducedLimit).toEqual(loan(3080, 1760));
    expect(result.byTerm).toEqual([loan(1540, 880), loan(1540, 880)]);
  });
  it('Example 10: the same loan split by credits', () => {
    const result = directLoanForYear(year([9, 12], { distribution: 'proportional' }));
    expect(result.byTerm).toEqual([loan(1320, 754), loan(1760, 1006)]);
  });
  it('Example 4 (and FAQ 17): dropping after fall is paid wipes out spring, but fall is not taken back', () => {
    const terms = [{ credits: 6, disbursed: loan(1750, 1000) }, { credits: 6, disbursed: null }];
    const result = directLoanForYear(year([], { terms }));
    expect(result.percent).toBe(50);
    expect(result.byTerm).toEqual([loan(1750, 1000), loan(0, 0)]);
  });
  it('Examples 5, 9 and 11: three terms at 75%', () => {
    expect(directLoanForYear(year([6, 9, 12])).byTerm).toEqual([loan(875, 500), loan(875, 500), loan(875, 500)]);
    const byCredits = directLoanForYear(year([6, 9, 12], { distribution: 'proportional' })).byTerm;
    expect(byCredits).toEqual([loan(583, 333), loan(875, 500), loan(1167, 667)]);
  });
  it('Example 6: a lifetime cap comes first, then the cut to 67%', () => {
    const capped = loan(0, 4000);
    expect(directLoanForYear(year([6, 6, 12], { limit: capped, requested: capped })).reducedLimit).toEqual(loan(0, 2680));
  });
  it('Example 7: a one-term loan is measured over that term, and $1,687.50 rounds to $1,688', () => {
    const half = loan(2250, 1000);
    expect(directLoanForYear(year([9], { limit: half, requested: half })).reducedLimit).toEqual(loan(1688, 750));
  });
});

describe('Direct Loan boundaries', () => {
  it('12 credits keep the full limit, 11 credits cut it to 96% over the year', () => {
    expect(directLoanForYear(year([12, 12])).percent).toBe(100);
    expect(directLoanForYear(year([11, 12])).percent).toBe(96);
    expect(directLoanForYear(year([11, 12])).amountCents).toBe(dollars(5280));
  });
  it('measures the year, not one term: 15 + 9 credits have no cut', () => {
    expect(directLoanForYear(year([15, 9])).amountCents).toBe(dollars(5500));
  });
  it('pays at 6 credits and pays nothing new at 5', () => {
    const terms = (credits: number) => [{ credits, disbursed: null }];
    const half = { limit: loan(1750, 1000), requested: loan(1750, 1000) };
    expect(directLoanForYear(year([], { ...half, terms: terms(6) })).amountCents).toBe(dollars(1375));
    const below = directLoanForYear(year([], { ...half, terms: terms(5) }));
    expect(below.amountCents).toBe(0);
    expect(below.reason).toContain('below half-time');
  });
  it('credits in a below-half-time term still count towards the year', () => {
    const byCredits = directLoanForYear(year([19, 5], { distribution: 'proportional' }));
    expect(byCredits.percent).toBe(100);
    expect(byCredits.byTerm[1]).toEqual(loan(0, 0));
    expect(byCredits.source.title).toContain('half-time');
  });
  it('never pays more than was asked for (FAQ 15)', () => {
    expect(directLoanForYear(year([9, 12], { requested: loan(1000, 0) })).amountCents).toBe(dollars(1000));
  });
});
