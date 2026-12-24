import type { IsoDate } from './dates.ts';

export interface Source {
  title: string;
  url: string;
  /** The day a person or tool last opened the page and compared it with the code. */
  checkedOn: IsoDate;
}

const HANDBOOK = 'https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027';
const CFR = 'https://www.ecfr.gov/current/title-34';
const checkedOn = '2026-12-25';

/** Official pages behind each rule. docs/RULES.md explains what each one says. */
export const SOURCES = {
  pellIntensity: {
    title: '2026-27 FSA Handbook, Vol. 7, Ch. 3: Pell Grant enrollment intensity',
    url: `${HANDBOOK}/vol7/ch3-pell-grant-enrollment-intensity-and-cost-attendance`,
    checkedOn,
  },
  pellRecalculation: {
    title: '2026-27 FSA Handbook, Vol. 7, Ch. 7: Pell recalculation (34 CFR 690.80(b))',
    url: `${HANDBOOK}/vol7/ch7-initial-calculations-recalculations-and-overawards`,
    checkedOn,
  },
  loanLimits: {
    title: '2026-27 FSA Handbook, Vol. 8, Ch. 4: loan limits and the schedule of reductions (34 CFR 685.203(m))',
    url: `${HANDBOOK}/vol8/ch4-annual-aggregate-and-lifetime-loan-limits`,
    checkedOn,
  },
  loanHalfTime: {
    title: '2026-27 FSA Handbook, Vol. 8, Ch. 1: half-time enrollment for Direct Loans',
    url: `${HANDBOOK}/vol8/ch1-student-and-parent-eligibility-direct-loans`,
    checkedOn,
  },
  sap: {
    title: '34 CFR 668.34: Satisfactory academic progress',
    url: `${CFR}/section-668.34`,
    checkedOn,
  },
  returnOfFunds: {
    title: '34 CFR 668.22: Treatment of Title IV funds when a student withdraws',
    url: `${CFR}/section-668.22`,
    checkedOn,
  },
  degreeCourses: {
    title: '2026-27 FSA Handbook, Vol. 1, Ch. 1: only courses that count toward the degree count for aid',
    url: `${HANDBOOK}/vol1/ch1-school-determined-requirements`,
    checkedOn,
  },
  gracePeriod: {
    title: 'studentaid.gov: Subsidized and Unsubsidized Loans (six-month grace period)',
    url: 'https://studentaid.gov/understand-aid/types/loans/subsidized-unsubsidized',
    checkedOn,
  },
} as const satisfies Record<string, Source>;

/** Settings of the made-up schools. They have no real page to open. */
export const isMadeUp = ({ url }: Source): boolean => url.startsWith('https://example.edu/');

/** What every rule gives back: an amount, a plain-English reason and where the rule comes from. */
export interface RuleResult {
  amountCents: number;
  reason: string;
  source: Source;
}
