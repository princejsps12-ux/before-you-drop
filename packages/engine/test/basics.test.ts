import { describe, expect, it } from 'vitest';
import { addDays, dateInWords, eachDay, isIsoDate, lengthInDays, niceDate } from '../src/dates.ts';
import { mulDiv, roundToDollar, usd, wholePercent } from '../src/money.ts';

describe('money', () => {
  it('rounds half up using whole numbers only', () => {
    expect(mulDiv(1, 1, 2)).toBe(1);
    expect(mulDiv(100, 1, 3)).toBe(33);
    expect(mulDiv(200, 1, 3)).toBe(67);
    expect(roundToDollar(1_687_50)).toBe(1_688_00);
    expect(roundToDollar(1_687_49)).toBe(1_687_00);
  });
  it('refuses inputs it cannot calculate exactly', () => {
    expect(() => mulDiv(1, 1, 0)).toThrow(RangeError);
    expect(() => mulDiv(-1, 1, 2)).toThrow(RangeError);
    expect(() => mulDiv(1.5, 1, 2)).toThrow(RangeError);
  });
  it('rounds 87.5% up to 88% and never goes above 100%', () => {
    expect(wholePercent(21, 24)).toBe(88);
    expect(wholePercent(18, 12)).toBe(100);
  });
  it('prints dollars', () => {
    expect(usd(924_38)).toBe('$924.38');
    expect(usd(1_234_500)).toBe('$12,345');
    expect(usd(-5_05)).toBe('-$5.05');
  });
});

describe('dates', () => {
  it('counts across daylight saving and leap days', () => {
    expect(lengthInDays({ start: '2026-10-31', end: '2026-11-02' })).toBe(3);
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(eachDay({ start: '2026-01-02', end: '2026-01-01' })).toEqual([]);
  });
  it('rejects dates that do not exist', () => {
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('2026-13-01')).toBe(false);
    expect(isIsoDate('9/1/2026')).toBe(false);
    expect(isIsoDate('2026-09-01')).toBe(true);
  });
  it('prints dates', () => {
    expect(niceDate('2026-09-04')).toBe('Sep 4, 2026');
    expect(dateInWords('2026-09-10')).toBe('Thu, Sep 10, 2026');
  });
});
