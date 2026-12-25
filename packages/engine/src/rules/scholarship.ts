import type { IsoDate } from '../dates.ts';
import { niceDate } from '../dates.ts';
import type { Cents } from '../money.ts';
import { usd } from '../money.ts';
import type { RuleResult, Source } from '../sources.ts';

export interface Scholarship {
  name: string;
  minCredits: number;
  /** The day credits are checked. Drops after it are safe. null = checked at the end of the term. */
  checkedOn: IsoDate | null;
  /** Money for this term that must be given back if the check fails. */
  thisTermCents: Cents;
  /** Money for next term that stops if the check fails. */
  nextTermCents: Cents;
  source: Source;
}

export interface ScholarshipResult extends RuleResult {
  nextTermCents: Cents;
}

/** Compares credits with the scholarship's own minimum. amountCents is what is lost this term. */
export function scholarshipLoss(
  scholarship: Scholarship,
  credits: number,
  changedOn: IsoDate,
): ScholarshipResult {
  const { name, minCredits, checkedOn, source } = scholarship;
  const which = `This scholarship (${name})`;
  if (credits >= minCredits) {
    return { amountCents: 0, nextTermCents: 0, source, reason: `${which} is safe. It needs ${minCredits} credits, and you would have ${credits}.` };
  }
  if (checkedOn !== null && changedOn > checkedOn) {
    return {
      amountCents: 0,
      nextTermCents: 0,
      source,
      reason: `${which} is safe: credits were checked on ${niceDate(checkedOn)}, before this change.`,
    };
  }
  return {
    amountCents: scholarship.thisTermCents,
    nextTermCents: scholarship.nextTermCents,
    source,
    reason: `${which} needs ${minCredits} credits. Dropping leaves you with ${credits}. You lose ${usd(scholarship.thisTermCents)} this term, and ${usd(scholarship.nextTermCents)} next term is at risk. If you stay at ${minCredits} credits or more, dropping a class does not cost you this scholarship.`,
  };
}
