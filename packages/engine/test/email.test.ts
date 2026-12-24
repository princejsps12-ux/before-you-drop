import { describe, expect, it } from 'vitest';
import { aidOfficeEmail } from '../src/email.ts';
import type { Scenario } from '../src/scenario.ts';
import { solve } from '../src/solver.ts';
import { FICTIONAL_STUDENTS } from '../src/students.ts';

const { nina, maya, jordan, sam } = FICTIONAL_STUDENTS;
const write = (s: Scenario) => aidOfficeEmail(s, solve(s));

describe('email to the aid office', () => {
  it('uses the exact dates, credits and amounts of the student', () => {
    const { subject, body } = write(nina) ?? { subject: '', body: '' };
    expect(subject).toBe('Before I drop Chemistry on Sep 10, 2026: what happens to my aid?');
    for (const text of ['12 credits this term', 'Chemistry (3 credits)', 'leave me with 9 credits', 'lose $775 this term', 'lose $750 this term', '$240 lower', '$780 less', 'Sep 14, 2026', 'at the end of the term', 'swap Chemistry for Psychology (late start) on Sep 10, 2026']) {
      expect(body).toContain(text);
    }
  });
  it('includes the unverified rules that affect either option', () => {
    expect(write(nina)?.body).toContain('do you still charge the $240 that is not refunded?');
    expect(write(nina)?.body).toContain('do those 3 credits count for my Pell Grant?');
  });
  it('fits every student, numbers its questions and never invents a student id', () => {
    for (const s of [nina, maya, jordan, sam]) {
      const body = write(s)?.body ?? '';
      expect(body).toMatch(/\n1\. /);
      expect(body).toContain('[add your student ID]');
      expect(body).toContain('fictional demo student');
      expect(body).not.toMatch(/undefined|NaN|null/);
    }
  });
  it('says so when nothing changes, and does not repeat the same option twice', () => {
    const body = write(jordan)?.body ?? '';
    expect(body).not.toContain('Another option');
    expect(body).toContain('Later: about $1,720');
  });
  it('is not written when no class is named', () => {
    expect(write({ ...maya, student: { ...maya.student, thinkingOfDropping: [] } })).toBeNull();
  });
});
