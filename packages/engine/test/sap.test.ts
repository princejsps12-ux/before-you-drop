import { describe, expect, it } from 'vitest';
import { projectSap, type SapClass, type SapPolicy, type SapRecord } from '../src/rules/sap.ts';

const policy: SapPolicy = {
  minPace: [2, 3],
  minGpa: 2,
  maxTimeframePercent: 150,
  checksAfterThisTerm: true,
  givesWarningTerm: false,
};
const record = (attempted: number, completed: number, gpa = 3): SapRecord => ({
  attemptedCredits: attempted,
  completedCredits: completed,
  gpa,
  gpaCredits: completed,
});
const cls = (gradePoints: number, withdrawn = false): SapClass => ({ credits: 3, gradePoints, withdrawn });

describe('Satisfactory Academic Progress', () => {
  it('Handbook Vol. 1, Ch. 1, Example 7: 15 of 27 credits fails a two-thirds pace; 18 of 27 passes exactly', () => {
    const lenient = { ...policy, minGpa: 1.5 };
    expect(projectSap(record(27, 15, 1.71), [], 120, lenient).failed).toEqual(['pace']);
    expect(projectSap(record(27, 18, 1.71), [], 120, lenient).meets).toBe(true);
    expect(projectSap(record(27, 17, 1.71), [], 120, lenient).meets).toBe(false);
  });
  it('a W lowers pace but leaves the GPA alone', () => {
    const result = projectSap(record(24, 24, 3), [cls(0, true)], 120, policy);
    expect(result).toMatchObject({ attemptedCredits: 27, completedCredits: 24, gpa: 3 });
  });
  it('an F lowers both pace and GPA', () => {
    const result = projectSap(record(9, 9, 2), [cls(0)], 120, policy);
    expect(result).toMatchObject({ attemptedCredits: 12, completedCredits: 9, gpa: 1.5, failed: ['gpa'] });
  });
  it('a GPA of exactly the minimum passes', () => {
    expect(projectSap(record(30, 30, 2), [cls(2)], 120, policy).meets).toBe(true);
    expect(projectSap(record(30, 30, 1.99), [], 120, policy).failed).toEqual(['gpa']);
  });
  it('maximum timeframe fails when finishing within 150% becomes impossible, not when the limit is reached', () => {
    expect(projectSap(record(150, 90), [], 120, { ...policy, minPace: [1, 2] }).meets).toBe(true);
    expect(projectSap(record(151, 90), [], 120, { ...policy, minPace: [1, 2] }).failed).toEqual(['maximum timeframe']);
  });
  it('a brand-new student with no credits is not failed', () => {
    expect(projectSap(record(0, 0, 0), [], 120, policy).meets).toBe(true);
  });
  it('is pass or fail, never a dollar amount', () => {
    expect(projectSap(record(27, 15), [], 120, policy).amountCents).toBe(0);
  });
});
