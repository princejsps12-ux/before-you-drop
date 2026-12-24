import type { IsoDate } from '../dates.ts';
import { niceDate } from '../dates.ts';
import type { Cents } from '../money.ts';
import { mulDiv, sum, usd, wholePercent } from '../money.ts';
import { SOURCES, type RuleResult } from '../sources.ts';

/** One class as the Pell rules see it. */
export interface PellClass {
  credits: number;
  startDate: IsoDate;
  /** When the student signed up. Leave out for classes held since before the term. */
  addedOn?: IsoDate;
  /** When the student dropped it. Leave out if still enrolled. */
  droppedOn?: IsoDate;
  /** A recalculation date for this class's own part of term, if the school sets one. */
  censusDate?: IsoDate;
}

export interface PellPolicy {
  /**
   * true: the school recalculates Pell for changes up to its census date.
   * false: the school never recalculates once every class has begun. Both are allowed.
   */
  recalculates: boolean;
  /** The school's "Pell recalculation date". Often the census or add/drop date. */
  censusDate: IsoDate;
}

export interface PellCredits {
  credits: number;
  /** The date that locked the credits in, or null when no census date applies. */
  lockedOn: IsoDate | null;
}

/** The student must attend a class at least once for it to count. Dropping on day one counts as attending. */
const attended = (c: PellClass): boolean => c.droppedOn === undefined || c.droppedOn >= c.startDate;

/**
 * Which credits count for Pell this term.
 * - A class never attended is always taken out, whatever the school's policy.
 * - A change on or before the census date counts. A change after it does not.
 * - With several census dates, the latest one among the classes attended applies,
 *   and earlier drops are then counted too.
 */
export function pellCredits(classes: readonly PellClass[], policy: PellPolicy): PellCredits {
  const begun = classes.filter(attended);
  if (!policy.recalculates) {
    const original = begun.filter((c) => c.addedOn === undefined);
    return { credits: sum(original.map((c) => c.credits)), lockedOn: null };
  }
  const census = begun.reduce((latest, c) => {
    const own = c.censusDate ?? policy.censusDate;
    return own > latest ? own : latest;
  }, policy.censusDate);
  const counted = begun.filter(
    (c) => (c.addedOn === undefined || c.addedOn <= census) && (c.droppedOn === undefined || c.droppedOn > census),
  );
  return { credits: sum(counted.map((c) => c.credits)), lockedOn: census };
}

export interface PellInput {
  /** Full-year award at full-time enrollment, from the student's aid offer. */
  scheduledAwardCents: Cents;
  credits: number;
  fullTimeCredits: number;
  halfTimeCredits: number;
  termsPerYear: number;
  /** Below half-time the award is capped at a smaller cost of attendance. The school knows this number. */
  lessThanHalfTimeCoaCents?: Cents;
}

export interface PellResult extends RuleResult {
  intensityPercent: number;
}

/** Pell for one term = scheduled award × enrollment intensity ÷ terms in the year. */
export function pellForTerm(input: PellInput): PellResult {
  const { credits, fullTimeCredits, halfTimeCredits, termsPerYear, lessThanHalfTimeCoaCents } = input;
  const intensityPercent = wholePercent(credits, fullTimeCredits);
  const capped = credits < halfTimeCredits && lessThanHalfTimeCoaCents !== undefined;
  const award = capped ? Math.min(input.scheduledAwardCents, lessThanHalfTimeCoaCents) : input.scheduledAwardCents;
  const amountCents = mulDiv(award, intensityPercent, 100 * termsPerYear);
  return {
    amountCents,
    intensityPercent,
    reason:
      `Pell pays for ${credits} of ${fullTimeCredits} full-time credits, which is ${intensityPercent}% intensity: ` +
      `${usd(award)} × ${intensityPercent}% ÷ ${termsPerYear} terms = ${usd(amountCents)}.`,
    source: SOURCES.pellIntensity,
  };
}

/** How much Pell a change of schedule costs this term. */
export function pellChange(
  before: PellResult,
  after: PellResult,
  lockedOn: IsoDate | null,
  changedOn: IsoDate,
): RuleResult {
  const amountCents = before.amountCents - after.amountCents;
  const name = lockedOn === null ? '' : niceDate(lockedOn);
  let reason: string;
  if (amountCents === 0) {
    if (lockedOn === null) {
      reason = 'Pell does not change: this school does not recalculate Pell after classes begin.';
    } else if (changedOn > lockedOn) {
      reason = `Pell does not change: the school locked your credits on its census date, ${name}.`;
    } else if (after.intensityPercent === 100) {
      reason = 'Pell does not change: you still count as full-time.';
    } else {
      reason = 'Pell does not change: the same number of credits counts.';
    }
  } else {
    const why =
      lockedOn !== null && changedOn <= lockedOn
        ? `the change is on or before the census date (${name})`
        : 'a class you never attended, or a later census date, changes the count';
    reason = `Pell goes from ${usd(before.amountCents)} (${before.intensityPercent}%) to ${usd(after.amountCents)} (${after.intensityPercent}%) because ${why}.`;
  }
  return { amountCents, reason, source: SOURCES.pellRecalculation };
}
