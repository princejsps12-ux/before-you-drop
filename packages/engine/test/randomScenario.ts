import { addDays } from '../src/dates.ts';
import { dollars } from '../src/money.ts';
import { ANNUAL_LOAN_LIMITS, NO_LOAN } from '../src/rules/directLoan.ts';
import type { ClassInfo, LateClass, Scenario } from '../src/scenario.ts';

/** Small seeded generator (mulberry32), so a failing case can always be repeated. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Builds a random but valid student and school. */
export function randomScenario(seed: number): Scenario {
  const next = seeded(seed);
  const int = (low: number, high: number): number => low + Math.floor(next() * (high - low + 1));
  const yes = (chance = 0.5): boolean => next() < chance;
  const pick = <T>(items: readonly [T, ...T[]]): T => items[int(0, items.length - 1)] ?? items[0];

  const start = '2026-08-24';
  const end = addDays(start, 109);
  const todayOffset = int(0, 75);
  const today = addDays(start, todayOffset);
  const source = { title: 'Random test school', url: 'https://example.edu/', checkedOn: '2026-12-25' };
  const grade = (): number => pick([0, 0, 1, 2, 3, 4]);

  const classes: ClassInfo[] = Array.from({ length: int(1, 5) }, (_, i) => {
    const secondHalf = i > 0 && yes(0.2);
    return {
      id: `c${i}`,
      name: `Class ${i}`,
      credits: int(1, 5),
      startDate: secondHalf ? addDays(start, 56) : start,
      endDate: end,
      expectedGradePoints: grade(),
      ...(secondHalf && yes() ? { censusDate: addDays(start, 63) } : {}),
    };
  });
  const lateClasses: LateClass[] = Array.from({ length: int(0, 2) }, (_, i) => ({
    id: `late${i}`,
    name: `Late class ${i}`,
    credits: int(1, 4),
    startDate: addDays(start, 56),
    endDate: end,
    expectedGradePoints: grade(),
    addBy: addDays(start, int(40, 58)),
    ...(yes() ? { censusDate: addDays(start, 63) } : {}),
  }));

  const addDrop = int(5, 14);
  const deadline = Math.min(108, todayOffset + int(0, 25));
  const limit = pick([ANNUAL_LOAN_LIMITS.dependent.first, ANNUAL_LOAN_LIMITS.independent.thirdPlus]);
  const requested = yes(0.8) ? limit : NO_LOAN;
  const attempted = int(0, 90);
  const completed = Math.round(attempted * (0.6 + next() * 0.4));
  const perCreditCents = dollars(int(50, 600));
  const checksAfterThisTerm = yes(0.8);
  return {
    school: {
      name: 'Random test school',
      term: { start, end },
      breaks: yes(0.7) ? [{ start: '2026-11-23', end: addDays('2026-11-23', int(2, 6)) }] : [],
      termsPerYear: 2,
      fullTimeCredits: 12,
      halfTimeCredits: 6,
      maxCredits: int(16, 20),
      addDropDeadline: addDays(start, addDrop),
      dropDeadline: addDays(start, Math.max(deadline, addDrop)),
      fullWithdrawalDeadline: addDays(start, deadline),
      pell: { recalculates: yes(0.8), censusDate: addDays(start, int(7, 35)) },
      loanDistribution: pick(['equal', 'proportional']),
      tuition: yes()
        ? { kind: 'perCredit', perCreditCents }
        : { kind: 'flat', flatCents: perCreditCents * 12, minCredits: 12, maxCredits: 18, perCreditCents },
      refundSchedule: [
        { through: addDays(start, addDrop), percent: 100 },
        { through: addDays(start, addDrop + int(5, 20)), percent: int(10, 90) },
      ],
      repeatCreditCents: yes(0.8) ? perCreditCents : 0,
      sap: { minPace: [2, 3], minGpa: 2, maxTimeframePercent: 150, checksAfterThisTerm, givesWarningTerm: checksAfterThisTerm && yes(0.4) },
      lateClasses,
      source,
    },
    student: {
      name: `Random ${seed}`,
      fictional: true,
      story: 'Random test student.',
      today,
      classes,
      thinkingOfDropping: ['c0'],
      earlierTerms: [],
      laterTermCredits: [pick([0, 3, 6, 9, 12, 15])],
      nextTermCredits: 12,
      pell: {
        scheduledAwardCents: dollars(int(0, 7395)),
        paid: yes(0.8),
        ...(yes(0.3) ? { lessThanHalfTimeCoaCents: dollars(int(1000, 6000)) } : {}),
      },
      otherFederalGrants: { amountCents: dollars(int(0, 800)), paid: yes(0.8) },
      loans: {
        limit,
        requested,
        paidThisTerm: yes(0.7)
          ? { subsidizedCents: requested.subsidizedCents / 2, unsubsidizedCents: requested.unsubsidizedCents / 2 }
          : null,
        hasOlderLoans: yes(),
      },
      scholarships: yes()
        ? [
            {
              name: 'Random award',
              minCredits: pick([6, 9, 12]),
              checkedOn: yes(0.7) ? addDays(start, int(7, 40)) : null,
              thisTermCents: dollars(int(0, 2000)),
              nextTermCents: dollars(int(0, 2000)),
              source,
            },
          ]
        : [],
      otherSchoolChargesCents: yes(0.4) ? dollars(int(0, 6000)) : 0,
      record: { attemptedCredits: attempted, completedCredits: completed, gpa: Math.round((1.6 + next() * 2.2) * 100) / 100, gpaCredits: completed },
      programCredits: pick([60, 120]),
      onAidWarning: yes(0.2),
      limits: {
        ...(yes(0.3) ? { minCredits: pick([3, 6, 12]) } : {}),
        ...(yes(0.2) ? { mustKeep: [`c${classes.length - 1}`] } : {}),
        ...(yes(0.2) ? { cannotContinue: ['c0'] } : {}),
        ...(yes(0.2) ? { noFullWithdrawal: true } : {}),
      },
    },
  };
}
