import type { DateRange, IsoDate } from './dates.ts';
import type { Cents } from './money.ts';
import type { LoanPair, LoanTerm } from './rules/directLoan.ts';
import type { PellPolicy } from './rules/pell.ts';
import type { SapPolicy, SapRecord } from './rules/sap.ts';
import type { Scholarship } from './rules/scholarship.ts';
import type { RefundStep, TuitionPlan } from './rules/tuition.ts';
import type { Source } from './sources.ts';

export interface ClassInfo {
  id: string;
  name: string;
  credits: number;
  startDate: IsoDate;
  endDate: IsoDate;
  /** The student's own honest guess, 0 (F) to 4 (A). */
  expectedGradePoints: number;
  /** Pell census date for this class's part of term, if the school sets a separate one. */
  censusDate?: IsoDate;
}

export interface LateClass extends ClassInfo {
  /** Last day to sign up. */
  addBy: IsoDate;
}

/** Everything a school decides for itself. None of these are federal facts. */
export interface School {
  name: string;
  term: DateRange;
  breaks: DateRange[];
  termsPerYear: number;
  fullTimeCredits: number;
  halfTimeCredits: number;
  maxCredits: number;
  /** Drops up to this day leave no trace on the record. */
  addDropDeadline: IsoDate;
  /** Last day to drop one class with a "W". */
  dropDeadline: IsoDate;
  /** Last day to withdraw from everything. */
  fullWithdrawalDeadline: IsoDate;
  pell: PellPolicy;
  loanDistribution: 'equal' | 'proportional';
  tuition: TuitionPlan;
  refundSchedule: RefundStep[];
  /** What one credit costs when the student has to take it again. */
  repeatCreditCents: Cents;
  sap: SapPolicy;
  lateClasses: LateClass[];
  /** Where these settings were read. */
  source: Source;
}

/** Hard limits set by the student. Options that break one are removed, never just ranked lower. */
export interface StudentLimits {
  /** For example 12 for a visa, a team, housing or health insurance. */
  minCredits?: number;
  /** The most money the student can find this term. */
  maxCashNeededCents?: Cents;
  maxLoanAccessLostCents?: Cents;
  /** Classes that must stay, by id. */
  mustKeep?: string[];
  /** Classes the student cannot continue, by id. */
  cannotContinue?: string[];
  mustKeepSap?: boolean;
  noFullWithdrawal?: boolean;
}

export interface Student {
  name: string;
  /** True for the made-up demo students. */
  fictional: boolean;
  story: string;
  today: IsoDate;
  classes: ClassInfo[];
  /** What the student was about to drop, by id. */
  thinkingOfDropping: string[];
  /** Late-start classes the student would join at the same time, by id. */
  thinkingOfAdding?: string[];
  /** Terms of the same academic year before and after this one. */
  earlierTerms: LoanTerm[];
  laterTermCredits: number[];
  /** Planned credits for the next term the student will attend, in this or the next academic year. */
  nextTermCredits: number;
  pell: { scheduledAwardCents: Cents; paid: boolean; lessThanHalfTimeCoaCents?: Cents };
  /** FSEOG and similar, for this term. */
  otherFederalGrants: { amountCents: Cents; paid: boolean };
  loans: {
    /** Yearly limit that applies to this student, after other caps. */
    limit: LoanPair;
    requested: LoanPair;
    /** Paid out for this term so far. null = not yet. */
    paidThisTerm: LoanPair | null;
    hasOlderLoans: boolean;
  };
  scholarships: Scholarship[];
  /** School housing, meals and fees for the term. Used only in the full-withdrawal rule. */
  otherSchoolChargesCents: Cents;
  record: SapRecord;
  programCredits: number;
  /** Already on a financial aid warning, so there is no second one. */
  onAidWarning: boolean;
  limits: StudentLimits;
}

export interface Scenario {
  student: Student;
  school: School;
}
