import { describe, expect, it } from 'vitest';
import { dollars } from '../src/money.ts';
import { pellChange, pellCredits, pellForTerm, type PellClass, type PellInput } from '../src/rules/pell.ts';

const START = '2026-08-24';
const CENSUS = '2026-09-21';
const policy = { recalculates: true, censusDate: CENSUS };
const input = (credits: number, extra: Partial<PellInput> = {}): PellInput => ({
  scheduledAwardCents: dollars(7500),
  credits,
  fullTimeCredits: 12,
  halfTimeCredits: 6,
  termsPerYear: 2,
  ...extra,
});
const threeCredit = (extra: Partial<PellClass> = {}): PellClass => ({ credits: 3, startDate: START, ...extra });

describe('Pell enrollment intensity', () => {
  it('matches the whole Handbook chart (Vol. 7, Ch. 3)', () => {
    const chart = [8, 17, 25, 33, 42, 50, 58, 67, 75, 83, 92, 100];
    expect(chart.map((_, i) => pellForTerm(input(i + 1)).intensityPercent)).toEqual(chart);
  });
  it('drops from 100% at 12 credits to 92% at 11, and is not higher at 15', () => {
    expect(pellForTerm(input(12)).amountCents).toBe(dollars(3750));
    expect(pellForTerm(input(11)).amountCents).toBe(dollars(3450));
    expect(pellForTerm(input(15)).amountCents).toBe(dollars(3750));
  });
  it('has no half-time cliff: 6 credits pay 50% and 5 credits still pay 42%', () => {
    expect(pellForTerm(input(6)).amountCents).toBe(dollars(1875));
    expect(pellForTerm(input(5)).amountCents).toBe(dollars(1575));
  });
  it('Handbook Vol. 7, Ch. 4, Example 4: 9 credits pay $2,812.50', () => {
    expect(pellForTerm(input(9)).amountCents).toBe(dollars(2812.5));
  });
  it('Handbook Vol. 7, Ch. 4, Example 5: below half-time the award is capped first, $437.50', () => {
    const cap = { lessThanHalfTimeCoaCents: dollars(3500) };
    expect(pellForTerm(input(3, cap)).amountCents).toBe(dollars(437.5));
    expect(pellForTerm(input(6, cap)).amountCents).toBe(dollars(1875));
  });
});

describe('Pell and the census date', () => {
  const dropOn = (droppedOn: string) =>
    pellCredits([threeCredit(), threeCredit(), threeCredit(), threeCredit({ droppedOn })], policy).credits;

  it('counts a drop the day before and on the census date, but not the day after', () => {
    expect(dropOn('2026-09-20')).toBe(9);
    expect(dropOn(CENSUS)).toBe(9);
    expect(dropOn('2026-09-22')).toBe(12);
  });
  it('Handbook Vol. 7, Ch. 7, Example 1: a class never attended is always taken out', () => {
    const never = { credits: 6, startDate: START, droppedOn: '2026-08-23' };
    const kept = [threeCredit(), threeCredit(), threeCredit()];
    expect(pellCredits([...kept, never], policy).credits).toBe(9);
    expect(pellCredits([...kept, never], { ...policy, recalculates: false }).credits).toBe(9);
  });
  it('Handbook Vol. 7, Ch. 7, Example 2: adding a Module 2 class makes the later census date apply', () => {
    const drop = threeCredit({ droppedOn: '2026-10-03' });
    const module2 = threeCredit({ startDate: '2026-10-19', addedOn: '2026-10-19', censusDate: '2026-11-01' });
    expect(pellCredits([threeCredit(), threeCredit(), drop, drop, module2], policy)).toEqual({
      credits: 9,
      lockedOn: '2026-11-01',
    });
    expect(pellCredits([threeCredit(), threeCredit(), drop, drop], policy)).toEqual({ credits: 12, lockedOn: CENSUS });
  });
  it('Handbook Vol. 7, Ch. 7, Example 3: a school that never recalculates still pays the original amount', () => {
    const drop = threeCredit({ droppedOn: '2026-08-30' });
    const none = { ...policy, recalculates: false };
    expect(pellCredits([threeCredit(), threeCredit(), threeCredit(), drop, drop], none)).toEqual({
      credits: 15,
      lockedOn: null,
    });
  });
  it('Handbook Vol. 7, Ch. 7, "Tuition and Fee Charges and Recalculation": 12 credits, but a 3-credit class after the add/drop date is never started, pays 75%', () => {
    const late = threeCredit({ startDate: '2026-10-19', addedOn: '2026-09-10' });
    const begun = [threeCredit(), threeCredit(), threeCredit()];
    expect(pellCredits([...begun, late], policy).credits).toBe(12);
    const neverStarted = pellCredits([...begun, { ...late, droppedOn: '2026-10-18' }], policy);
    expect(neverStarted.credits).toBe(9);
    expect(pellForTerm(input(neverStarted.credits)).intensityPercent).toBe(75);
  });
  it('ignores a class added after the only census date', () => {
    const late = threeCredit({ startDate: '2026-10-19', addedOn: '2026-10-01' });
    expect(pellCredits([threeCredit(), late], policy).credits).toBe(3);
  });
  it('explains each kind of change in plain English', () => {
    const full = pellForTerm(input(12));
    const less = pellForTerm(input(9));
    expect(pellChange(full, less, CENSUS, '2026-09-10')).toMatchObject({ amountCents: dollars(937.5) });
    expect(pellChange(full, less, CENSUS, '2026-09-10').reason).toContain('on or before the census date');
    expect(pellChange(full, less, CENSUS, '2026-10-10').reason).toContain('later census date');
    expect(pellChange(full, full, CENSUS, '2026-09-10').reason).toContain('full-time');
    expect(pellChange(less, less, CENSUS, '2026-09-10').reason).toContain('same number of credits');
    expect(pellChange(less, less, CENSUS, '2026-09-22').reason).toContain('locked');
    expect(pellChange(less, less, null, '2026-09-22').reason).toContain('does not recalculate');
  });
});
