import type { IsoDate } from '../dates.ts';
import { niceDate } from '../dates.ts';
import type { Cents } from '../money.ts';
import { mulDiv, usd } from '../money.ts';
import type { RuleResult, Source } from '../sources.ts';

export type TuitionPlan =
  | { kind: 'perCredit'; perCreditCents: Cents }
  | {
      kind: 'flat';
      /** One price covers this range of credits. Outside it, credits are charged one by one. */
      flatCents: Cents;
      minCredits: number;
      maxCredits: number;
      perCreditCents: Cents;
    };

export interface RefundStep {
  /** Last day, included, that this refund share applies. */
  through: IsoDate;
  percent: number;
}

/** What the school charges for a number of credits. */
export function tuitionFor(plan: TuitionPlan, credits: number): Cents {
  if (plan.kind === 'perCredit' || credits < plan.minCredits) return credits * plan.perCreditCents;
  return plan.flatCents + Math.max(0, credits - plan.maxCredits) * plan.perCreditCents;
}

/** Refund share on a date. The schedule must be in date order. After the last step it is 0%. */
export const refundPercent = (schedule: readonly RefundStep[], date: IsoDate): number =>
  schedule.find((step) => date <= step.through)?.percent ?? 0;

export interface TuitionChange {
  plan: TuitionPlan;
  schedule: readonly RefundStep[];
  date: IsoDate;
  creditsBefore: number;
  creditsDropped: number;
  creditsAdded: number;
  source: Source;
}

/** Said beside every refund, because a student may know another college's rules. */
const REFUNDS_DIFFER = 'Refund rules and dates differ by college.';

/**
 * Change in the tuition bill. Positive = the student pays more, negative = money back.
 * The school keeps the non-refunded share of the dropped credits.
 */
export function tuitionChange(change: TuitionChange): RuleResult {
  const { plan, creditsBefore, creditsDropped, creditsAdded } = change;
  const percent = refundPercent(change.schedule, change.date);
  const oldBill = tuitionFor(plan, creditsBefore);
  const newSchedule = tuitionFor(plan, creditsBefore - creditsDropped + creditsAdded);
  const everything = tuitionFor(plan, creditsBefore + creditsAdded);
  const refund = mulDiv(everything - newSchedule, percent, 100);
  const amountCents = everything - refund - oldBill;

  const when = niceDate(change.date);
  let reason: string;
  if (amountCents < 0) {
    reason = `Your bill falls by ${usd(-amountCents)}. The school refunds ${percent}% on ${when}. ${REFUNDS_DIFFER}`;
  } else if (amountCents > 0) {
    reason = `Your bill rises by ${usd(amountCents)} for the added class. The school refunds ${percent}% of what you drop on ${when}. ${REFUNDS_DIFFER}`;
  } else if (percent === 0) {
    reason = `No refund. The school's refund period is over by ${when}. ${REFUNDS_DIFFER}`;
  } else {
    reason = 'Your bill stays the same because the price does not change with this number of credits.';
  }
  return { amountCents, reason, source: change.source };
}
