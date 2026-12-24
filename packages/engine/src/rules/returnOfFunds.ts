import type { DateRange, IsoDate } from '../dates.ts';
import { eachDay, lengthInDays, within } from '../dates.ts';
import type { Cents } from '../money.ts';
import { mulDiv, usd } from '../money.ts';
import { SOURCES, type RuleResult } from '../sources.ts';

/** Student grants of this size or less do not have to be repaid (34 CFR 668.22(h)(3)(ii)(B)). */
const SMALL_GRANT_CENTS = 50_00;
/** Only scheduled breaks this long are left out of the day count (34 CFR 668.22(f)(2)). */
const MIN_BREAK_DAYS = 5;

export interface FederalAid {
  unsubsidizedCents: Cents;
  subsidizedCents: Cents;
  pellCents: Cents;
  /** FSEOG and similar federal grants. */
  otherGrantCents: Cents;
}

export interface ReturnInput {
  withdrawalDate: IsoDate;
  /** Dates of every class the student actually began. Classes never begun are left out. */
  begunClasses: readonly DateRange[];
  breaks: readonly DateRange[];
  /** Federal aid already paid for this term. */
  disbursed: FederalAid;
  /** Federal aid approved for this term but not paid yet. */
  notYetDisbursed: FederalAid;
  /** Tuition, fees and school housing first charged for the term, before any refund. */
  institutionalChargesCents: Cents;
}

export interface ReturnResult extends RuleResult {
  daysCompleted: number;
  daysInPeriod: number;
  /** Tenths of a percent, so 473 means 47.3%. */
  earnedPermille: number;
  earnedCents: Cents;
  /** Aid earned but not yet paid. The school must offer it. */
  postWithdrawalCents: Cents;
  schoolReturns: FederalAid;
  schoolReturnsCents: Cents;
  /** Grant money the student must personally pay back. */
  studentGrantRepaymentCents: Cents;
  /** Unearned loan money the student keeps owing under the normal loan terms. */
  studentLoanStillOwedCents: Cents;
  /** What the student ends up keeping of each grant and loan. */
  grantsKeptCents: Cents;
  loansKeptCents: Cents;
}

const total = (aid: FederalAid): Cents =>
  aid.unsubsidizedCents + aid.subsidizedCents + aid.pellCents + aid.otherGrantCents;
const loans = (aid: FederalAid): Cents => aid.unsubsidizedCents + aid.subsidizedCents;
const grants = (aid: FederalAid): Cents => aid.pellCents + aid.otherGrantCents;

/** Days the student was scheduled to attend, and how many had passed by the withdrawal date (that day counts). */
export function countDays(
  begunClasses: readonly DateRange[],
  breaks: readonly DateRange[],
  withdrawalDate: IsoDate,
): { completed: number; total: number } {
  const longBreaks = breaks.filter((b) => lengthInDays(b) >= MIN_BREAK_DAYS);
  const days = new Set(begunClasses.flatMap(eachDay).filter((d) => !longBreaks.some((b) => within(d, b))));
  const completed = [...days].filter((d) => d <= withdrawalDate).length;
  return { completed, total: days.size };
}

/** Up to and including 60% the student earns aid day by day. Any amount over 60% earns all of it. */
export function earnedPermille(completed: number, totalDays: number): number {
  if (totalDays <= 0) throw new RangeError('The period needs at least one day');
  return completed * 10 > totalDays * 6 ? 1000 : mulDiv(completed, 1000, totalDays);
}

/**
 * Return of Title IV Funds. This applies ONLY when the student leaves every class.
 * Steps and names follow the Department's credit-hour worksheet.
 */
export function returnOfFunds(input: ReturnInput): ReturnResult {
  const { disbursed, notYetDisbursed } = input;
  const days = countDays(input.begunClasses, input.breaks, input.withdrawalDate);
  const permille = earnedPermille(days.completed, days.total);

  const paid = total(disbursed);
  const earnedCents = mulDiv(paid + total(notYetDisbursed), permille, 1000);
  const postWithdrawalCents = Math.max(0, earnedCents - paid);
  const unearned = Math.max(0, paid - earnedCents);

  // The school returns the smaller of the unearned aid and the unearned share of its charges.
  const schoolReturnsCents = Math.min(unearned, mulDiv(input.institutionalChargesCents, 1000 - permille, 1000));
  let left = schoolReturnsCents;
  const take = (available: Cents): Cents => {
    const amount = Math.min(left, available);
    left -= amount;
    return amount;
  };
  // Legal order: unsubsidized loans, subsidized loans, Pell, then other grants.
  const schoolReturns: FederalAid = {
    unsubsidizedCents: take(disbursed.unsubsidizedCents),
    subsidizedCents: take(disbursed.subsidizedCents),
    pellCents: take(disbursed.pellCents),
    otherGrantCents: take(disbursed.otherGrantCents),
  };

  // The rest is the student's share. Loans come first and are repaid under normal loan terms.
  const studentShare = unearned - schoolReturnsCents;
  const studentLoanStillOwedCents = Math.min(studentShare, loans(disbursed) - loans(schoolReturns));
  const grantShare = studentShare - studentLoanStillOwedCents;
  const protectedGrants = mulDiv(grants(disbursed) + grants(notYetDisbursed), 1, 2);
  const grantDebt = Math.max(0, grantShare - protectedGrants);
  const studentGrantRepaymentCents = grantDebt <= SMALL_GRANT_CENTS ? 0 : grantDebt;

  // Earned but unpaid aid comes from grants first, then loans.
  const lateGrants = Math.min(postWithdrawalCents, grants(notYetDisbursed));
  const lateLoans = Math.min(postWithdrawalCents - lateGrants, loans(notYetDisbursed));

  const amountCents = schoolReturnsCents + studentGrantRepaymentCents;
  const attended = `You attended ${days.completed} of ${days.total} days (${(Math.floor((days.completed * 1000) / days.total) / 10).toFixed(1)}%)`;
  let reason: string;
  if (permille === 1000) {
    reason = `${attended}. That is past the 60% point, so you keep all of your federal aid for the term.`;
  } else if (unearned === 0) {
    reason = `${attended}, so you earned ${usd(earnedCents)} of federal aid. Nothing goes back, and the school must offer you ${usd(postWithdrawalCents)} more.`;
  } else {
    reason =
      `${attended}, so you earned only ${(permille / 10).toFixed(1)}% of your federal aid. ` +
      `The school sends back ${usd(schoolReturnsCents)} and can bill you for it. You repay ${usd(studentGrantRepaymentCents)} of grants yourself.`;
  }
  return {
    amountCents,
    reason,
    source: SOURCES.returnOfFunds,
    daysCompleted: days.completed,
    daysInPeriod: days.total,
    earnedPermille: permille,
    earnedCents,
    postWithdrawalCents,
    schoolReturns,
    schoolReturnsCents,
    studentGrantRepaymentCents,
    studentLoanStillOwedCents,
    grantsKeptCents: grants(disbursed) - grants(schoolReturns) - studentGrantRepaymentCents + lateGrants,
    loansKeptCents: loans(disbursed) - loans(schoolReturns) + lateLoans,
  };
}
