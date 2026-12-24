import { describe, expect, it } from 'vitest';
import { dollars } from '../src/money.ts';
import type { School, Student } from '../src/scenario.ts';
import { solve } from '../src/solver.ts';
import { FICTIONAL_STUDENTS } from '../src/students.ts';
import { findProblems, ScenarioError } from '../src/validate.ts';

const { maya } = FICTIONAL_STUDENTS;
const student = (change: Partial<Student>) => findProblems({ ...maya, student: { ...maya.student, ...change } }).join(' ');
const school = (change: Partial<School>) => findProblems({ ...maya, school: { ...maya.school, ...change } }).join(' ');
const [chem] = maya.student.classes;
if (!chem) throw new Error('demo data changed');

describe('input checks', () => {
  it('accept all demo students', () => {
    for (const s of Object.values(FICTIONAL_STUDENTS)) expect(findProblems(s)).toEqual([]);
  });
  it('mark every demo student and school as fictional', () => {
    for (const s of Object.values(FICTIONAL_STUDENTS)) {
      expect(s.student.fictional).toBe(true);
      expect(s.school.name).toContain('(fictional)');
      expect(s.school.source.title).toContain('Made-up');
    }
  });
  it('refuse school settings that federal rules do not allow', () => {
    expect(school({ fullTimeCredits: 9 })).toContain('under 12 credits');
    expect(school({ halfTimeCredits: 5 })).toContain('Half-time');
    expect(school({ sap: { ...maya.school.sap, maxTimeframePercent: 151 } })).toContain('150%');
    expect(school({ sap: { ...maya.school.sap, checksAfterThisTerm: false } })).toContain('warning term');
  });
  it('refuse a flat price that would make dropping a class cost more', () => {
    const tuition = { kind: 'flat', flatCents: dollars(4000), minCredits: 12, maxCredits: 18, perCreditCents: dollars(500) } as const;
    expect(school({ tuition })).toContain('would raise the bill');
    expect(school({ tuition: { ...tuition, flatCents: dollars(5500) } })).toBe('');
  });
  it('refuse calendars that make no sense', () => {
    expect(school({ dropDeadline: '2026-09-01' })).toContain('drop deadline');
    expect(school({ fullWithdrawalDeadline: '2027-01-01' })).toContain('withdrawal deadline');
    expect(school({ refundSchedule: [{ through: '2026-09-18', percent: 50 }, { through: '2026-09-04', percent: 100 }] })).toContain('date order');
    expect(student({ today: '2026-08-01' })).toContain('inside the term');
    expect(student({ today: '2026-02-30' })).toBe('Not a real YYYY-MM-DD date: 2026-02-30.');
  });
  it('refuse schedules it cannot price', () => {
    expect(student({ classes: [], thinkingOfDropping: [] })).toContain('1 to 8 classes');
    expect(student({ classes: [chem, chem] })).toContain('own id');
    expect(student({ classes: [{ ...chem, credits: 1.5 }] })).toContain('whole number');
    expect(student({ classes: [{ ...chem, endDate: '2026-09-01' }] })).toContain('already ended');
    expect(student({ classes: [{ ...chem, startDate: '2026-10-19' }] })).toContain('must have begun');
    expect(student({ classes: [{ ...chem, expectedGradePoints: 5 }] })).toContain('0 to 4');
    expect(student({ thinkingOfDropping: ['nope'] })).toContain('not on the schedule');
    expect(student({ laterTermCredits: [12, 12] })).toContain('Too many terms');
  });
  it('refuse impossible money and records', () => {
    expect(student({ pell: { scheduledAwardCents: dollars(7396), paid: true } })).toContain('$7,395');
    expect(student({ otherSchoolChargesCents: 10.5 })).toContain('whole cents');
    expect(student({ loans: { ...maya.student.loans, requested: { subsidizedCents: dollars(9000), unsubsidizedCents: 0 } } })).toContain('yearly limit');
    expect(student({ record: { attemptedCredits: 3, completedCredits: 6, gpa: 4.5, gpaCredits: 6 } })).toMatch(/Completed.*GPA/);
  });
  it('stop the solver and list every problem at once', () => {
    const bad = { school: { ...maya.school, fullTimeCredits: 6 }, student: { ...maya.student, otherSchoolChargesCents: -1 } };
    expect(() => solve(bad)).toThrow(ScenarioError);
    expect(findProblems(bad).length).toBe(2);
  });
});
