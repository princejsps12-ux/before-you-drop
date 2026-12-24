import { dollars } from './money.ts';
import { ANNUAL_LOAN_LIMITS, NO_LOAN } from './rules/directLoan.ts';
import type { ClassInfo, Scenario, School } from './scenario.ts';
import type { Source } from './sources.ts';

/*
 * EVERYTHING IN THIS FILE IS MADE UP.
 * The students, schools, prices and dates are fictional and exist only for demos and tests.
 */

const fictionalSource = (what: string): Source => ({
  title: `Made-up ${what} (fictional, for demo only)`,
  url: 'https://example.edu/fictional-school',
  checkedOn: '2026-12-25',
});

const lakeside: School = {
  name: 'Lakeside Community College (fictional)',
  term: { start: '2026-08-24', end: '2026-12-11' },
  breaks: [{ start: '2026-11-23', end: '2026-11-29' }],
  termsPerYear: 2,
  fullTimeCredits: 12,
  halfTimeCredits: 6,
  maxCredits: 18,
  addDropDeadline: '2026-09-04',
  dropDeadline: '2026-11-06',
  fullWithdrawalDeadline: '2026-11-20',
  pell: { recalculates: true, censusDate: '2026-09-14' },
  loanDistribution: 'equal',
  tuition: { kind: 'perCredit', perCreditCents: dollars(160) },
  refundSchedule: [
    { through: '2026-09-04', percent: 100 },
    { through: '2026-09-18', percent: 50 },
  ],
  repeatCreditCents: dollars(160),
  sap: { minPace: [2, 3], minGpa: 2, maxTimeframePercent: 150, checksAfterThisTerm: true, givesWarningTerm: true },
  lateClasses: [
    {
      id: 'psych',
      name: 'Psychology (late start)',
      credits: 3,
      startDate: '2026-10-19',
      endDate: '2026-12-11',
      expectedGradePoints: 3,
      censusDate: '2026-10-26',
      addBy: '2026-10-16',
    },
  ],
  source: fictionalSource('school settings'),
};

const northfield: School = {
  ...lakeside,
  name: 'Northfield State University (fictional)',
  pell: { recalculates: true, censusDate: '2026-09-21' },
  tuition: { kind: 'flat', flatCents: dollars(5200), minCredits: 12, maxCredits: 18, perCreditCents: dollars(430) },
  repeatCreditCents: dollars(430),
  refundSchedule: [
    { through: '2026-09-04', percent: 100 },
    { through: '2026-09-25', percent: 25 },
  ],
  sap: { ...lakeside.sap, givesWarningTerm: false },
  lateClasses: [],
};

const harbor: School = {
  ...lakeside,
  name: 'Harbor City College (fictional)',
  term: { start: '2027-01-19', end: '2027-05-14' },
  breaks: [{ start: '2027-03-15', end: '2027-03-21' }],
  addDropDeadline: '2027-01-29',
  dropDeadline: '2027-04-16',
  fullWithdrawalDeadline: '2027-04-23',
  pell: { recalculates: true, censusDate: '2027-02-08' },
  tuition: { kind: 'perCredit', perCreditCents: dollars(180) },
  repeatCreditCents: dollars(180),
  refundSchedule: [
    { through: '2027-01-29', percent: 100 },
    { through: '2027-02-12', percent: 50 },
  ],
  lateClasses: [],
};

const wholeTerm = (school: School, id: string, name: string, credits: number, expectedGradePoints: number): ClassInfo => ({
  id,
  name,
  credits,
  expectedGradePoints,
  startDate: school.term.start,
  endDate: school.term.end,
});

const maya: Scenario = {
  school: lakeside,
  student: {
    name: 'Maya Rivera',
    fictional: true,
    story: 'Is failing Chemistry and wants to drop it today, four days before the census date.',
    today: '2026-09-10',
    classes: [
      wholeTerm(lakeside, 'chem', 'Chemistry', 3, 0),
      wholeTerm(lakeside, 'english', 'English', 3, 3),
      wholeTerm(lakeside, 'algebra', 'Algebra', 3, 2),
      wholeTerm(lakeside, 'sociology', 'Sociology', 3, 3),
    ],
    thinkingOfDropping: ['chem'],
    earlierTerms: [],
    laterTermCredits: [12],
    nextTermCredits: 12,
    pell: { scheduledAwardCents: dollars(7395), paid: true },
    otherFederalGrants: { amountCents: 0, paid: true },
    loans: {
      limit: ANNUAL_LOAN_LIMITS.dependent.second,
      requested: ANNUAL_LOAN_LIMITS.dependent.second,
      paidThisTerm: { subsidizedCents: dollars(2250), unsubsidizedCents: dollars(1000) },
      hasOlderLoans: true,
    },
    scholarships: [
      {
        name: 'Lakeside Promise award',
        minCredits: 12,
        checkedOn: '2026-09-14',
        thisTermCents: dollars(600),
        nextTermCents: dollars(600),
        source: fictionalSource('scholarship terms'),
      },
    ],
    otherSchoolChargesCents: 0,
    record: { attemptedCredits: 27, completedCredits: 24, gpa: 2.6, gpaCredits: 24 },
    programCredits: 60,
    onAidWarning: false,
    limits: {},
  },
};

/**
 * Same school and same rules as Maya. Only her own facts differ: her scholarship checks credits at
 * the END of the term, and she is already on a financial aid warning because of her GPA. So waiting does not help and
 * failing is expensive, which leaves one option far ahead of the rest.
 */
const nina: Scenario = {
  school: lakeside,
  student: {
    ...maya.student,
    name: 'Nina Brooks',
    story: 'Is failing Chemistry while on a financial aid warning. Her scholarship checks credits at the end of the term.',
    pell: { scheduledAwardCents: dollars(6200), paid: true },
    scholarships: [
      {
        name: 'Riverbend Future award',
        minCredits: 12,
        checkedOn: null,
        thisTermCents: dollars(750),
        nextTermCents: dollars(750),
        source: fictionalSource('scholarship terms'),
      },
    ],
    record: { attemptedCredits: 27, completedCredits: 21, gpa: 1.85, gpaCredits: 24 },
    onAidWarning: true,
  },
};

const jordan: Scenario = {
  school: northfield,
  student: {
    name: 'Jordan Lee',
    fictional: true,
    story: 'Is failing Calculus after the census date and was told that dropping is now "safe" for aid.',
    today: '2026-10-05',
    classes: [
      wholeTerm(northfield, 'calculus', 'Calculus', 4, 0),
      wholeTerm(northfield, 'history', 'History', 3, 2),
      wholeTerm(northfield, 'biology', 'Biology', 3, 2),
      wholeTerm(northfield, 'writing', 'Writing', 3, 2),
    ],
    thinkingOfDropping: ['calculus'],
    earlierTerms: [],
    laterTermCredits: [12],
    nextTermCredits: 12,
    pell: { scheduledAwardCents: dollars(4200), paid: true },
    otherFederalGrants: { amountCents: 0, paid: true },
    loans: {
      limit: ANNUAL_LOAN_LIMITS.dependent.second,
      requested: ANNUAL_LOAN_LIMITS.dependent.second,
      paidThisTerm: { subsidizedCents: dollars(2250), unsubsidizedCents: dollars(1000) },
      hasOlderLoans: true,
    },
    scholarships: [],
    otherSchoolChargesCents: dollars(4000),
    record: { attemptedCredits: 30, completedCredits: 27, gpa: 2.15, gpaCredits: 30 },
    programCredits: 120,
    onAidWarning: false,
    limits: { minCredits: 6 },
  },
};

const sam: Scenario = {
  school: harbor,
  student: {
    name: 'Sam Carter',
    fictional: true,
    story: 'Is ill, cannot continue two classes, and is about to withdraw from everything today.',
    today: '2027-03-22',
    classes: [
      wholeTerm(harbor, 'nursing', 'Nursing Basics', 3, 0),
      wholeTerm(harbor, 'anatomy', 'Anatomy', 3, 0),
      wholeTerm(harbor, 'ethics', 'Ethics (online)', 3, 3),
    ],
    thinkingOfDropping: ['nursing', 'anatomy', 'ethics'],
    earlierTerms: [{ credits: 12, disbursed: NO_LOAN }],
    laterTermCredits: [],
    nextTermCredits: 9,
    pell: { scheduledAwardCents: dollars(6000), paid: true },
    otherFederalGrants: { amountCents: dollars(400), paid: true },
    loans: {
      limit: ANNUAL_LOAN_LIMITS.dependent.first,
      requested: NO_LOAN,
      paidThisTerm: NO_LOAN,
      hasOlderLoans: true,
    },
    scholarships: [],
    otherSchoolChargesCents: 0,
    record: { attemptedCredits: 24, completedCredits: 24, gpa: 3.1, gpaCredits: 24 },
    programCredits: 60,
    onAidWarning: false,
    limits: { cannotContinue: ['nursing', 'anatomy'] },
  },
};

/** Four made-up students for demos and tests. */
export const FICTIONAL_STUDENTS = { nina, maya, jordan, sam } as const satisfies Record<string, Scenario>;
