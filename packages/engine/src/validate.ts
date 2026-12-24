import { isIsoDate } from './dates.ts';
import { dollars } from './money.ts';
import { ANNUAL_LOAN_LIMITS, LOAN_KINDS, loanTotal } from './rules/directLoan.ts';
import type { Scenario } from './scenario.ts';

/** Highest 2026-27 scheduled award (Department letter of 30 January 2026). */
export const MAX_PELL_CENTS = dollars(7395);
/** Every subset of classes is tried, so the list has to stay small. */
const MAX_CLASSES = 8;
const MAX_LATE_CLASSES = 3;

export class ScenarioError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`This scenario cannot be calculated:\n- ${problems.join('\n- ')}`);
    this.name = 'ScenarioError';
    this.problems = problems;
  }
}

/** Collects every problem at once, so nothing is silently guessed. */
export function findProblems({ student, school }: Scenario): string[] {
  const problems: string[] = [];
  const need = (ok: boolean, message: string): void => {
    if (!ok) problems.push(message);
  };
  const allClasses = [...student.classes, ...school.lateClasses];

  const dates = [
    student.today,
    school.term.start,
    school.term.end,
    school.addDropDeadline,
    school.dropDeadline,
    school.fullWithdrawalDeadline,
    school.pell.censusDate,
    ...school.breaks.flatMap((b) => [b.start, b.end]),
    ...school.refundSchedule.map((s) => s.through),
    ...allClasses.flatMap((c) => [c.startDate, c.endDate, ...(c.censusDate === undefined ? [] : [c.censusDate])]),
    ...school.lateClasses.map((c) => c.addBy),
    ...student.scholarships.flatMap((s) => (s.checkedOn === null ? [] : [s.checkedOn])),
  ];
  const badDates = dates.filter((d) => !isIsoDate(d));
  need(badDates.length === 0, `Not a real YYYY-MM-DD date: ${badDates.join(', ')}.`);
  if (badDates.length > 0) return problems;

  need(student.today >= school.term.start && student.today <= school.term.end, 'Today must be inside the term.');
  need(school.fullTimeCredits >= 12, 'Full-time cannot be under 12 credits for an undergraduate semester (34 CFR 668.2).');
  need(school.halfTimeCredits * 2 >= 12, 'Half-time must be at least half of the 12-credit minimum (34 CFR 668.2).');
  need(school.dropDeadline >= school.addDropDeadline, 'The drop deadline must be on or after the add/drop deadline.');
  need(school.fullWithdrawalDeadline <= school.term.end, 'The withdrawal deadline must be inside the term.');
  need(
    school.refundSchedule.every((s, i, all) => {
      const previous = all[i - 1];
      return s.percent >= 0 && s.percent <= 100 && (previous === undefined || (s.through > previous.through && s.percent <= previous.percent));
    }),
    'Refund steps must be in date order, with shares from 100 down to 0.',
  );
  const { tuition } = school;
  need(
    tuition.kind === 'perCredit' ||
      (tuition.minCredits <= tuition.maxCredits && (tuition.minCredits - 1) * tuition.perCreditCents <= tuition.flatCents),
    'The flat tuition price is lower than the price just below it, so dropping a class would raise the bill. Phase 1 does not cover that.',
  );
  need(school.sap.maxTimeframePercent <= 150, 'Maximum timeframe cannot be above 150% (34 CFR 668.34).');
  need(!school.sap.givesWarningTerm || school.sap.checksAfterThisTerm, 'A warning term is only allowed if progress is checked every term (34 CFR 668.34).');

  need(student.classes.length > 0 && student.classes.length <= MAX_CLASSES, `Enter 1 to ${MAX_CLASSES} classes.`);
  need(school.lateClasses.length <= MAX_LATE_CLASSES, `Enter at most ${MAX_LATE_CLASSES} late-start classes.`);
  need(new Set(allClasses.map((c) => c.id)).size === allClasses.length, 'Every class needs its own id.');
  for (const c of allClasses) {
    need(Number.isInteger(c.credits) && c.credits > 0, `${c.name}: credits must be a whole number above 0.`);
    need(c.startDate <= c.endDate && c.startDate >= school.term.start && c.endDate <= school.term.end, `${c.name}: dates must be inside the term.`);
    need(c.expectedGradePoints >= 0 && c.expectedGradePoints <= 4, `${c.name}: expected grade must be 0 to 4.`);
  }
  for (const c of student.classes) {
    need(c.endDate >= student.today, `${c.name} has already ended. Phase 1 does not cover classes that finish before the decision.`);
  }
  need(student.classes.some((c) => c.startDate <= student.today), 'At least one class must have begun.');
  need(student.earlierTerms.length + 1 + student.laterTermCredits.length <= school.termsPerYear, 'Too many terms for one academic year.');

  const ids = new Set(student.classes.map((c) => c.id));
  const named = [...student.thinkingOfDropping, ...(student.limits.mustKeep ?? []), ...(student.limits.cannotContinue ?? [])];
  need(named.every((id) => ids.has(id)), 'A class id in the plan or limits is not on the schedule.');
  const lateIds = new Set(school.lateClasses.map((c) => c.id));
  need((student.thinkingOfAdding ?? []).every((id) => lateIds.has(id)), 'A class the student wants to add is not offered as a late-start class.');

  const { limit, requested, paidThisTerm } = student.loans;
  const paid = paidThisTerm ?? { subsidizedCents: 0, unsubsidizedCents: 0 };
  const amounts = [
    student.pell.scheduledAwardCents,
    student.pell.lessThanHalfTimeCoaCents ?? 0,
    student.otherFederalGrants.amountCents,
    student.otherSchoolChargesCents,
    school.repeatCreditCents,
    school.tuition.perCreditCents,
    school.tuition.kind === 'flat' ? school.tuition.flatCents : 0,
    ...LOAN_KINDS.flatMap((k) => [limit[k], requested[k], paid[k]]),
    ...student.scholarships.flatMap((s) => [s.thisTermCents, s.nextTermCents]),
  ];
  need(amounts.every((a) => Number.isSafeInteger(a) && a >= 0), 'Money must be whole cents, 0 or more.');
  need(student.pell.scheduledAwardCents <= MAX_PELL_CENTS, 'The Pell award is above the 2026-27 maximum of $7,395.');
  need(
    loanTotal(limit) <= loanTotal(ANNUAL_LOAN_LIMITS.independent.thirdPlus) && LOAN_KINDS.every((k) => requested[k] <= limit[k]),
    'Loans asked for are above the yearly limit.',
  );
  const { attemptedCredits, completedCredits, gpa } = student.record;
  need(completedCredits <= attemptedCredits, 'Completed credits cannot be more than attempted credits.');
  need(gpa >= 0 && gpa <= 4, 'GPA must be 0 to 4.');
  return problems;
}

export function assertValid(scenario: Scenario): void {
  const problems = findProblems(scenario);
  if (problems.length > 0) throw new ScenarioError(problems);
}
