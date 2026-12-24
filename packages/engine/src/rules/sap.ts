import { mulDiv } from '../money.ts';
import { SOURCES, type RuleResult } from '../sources.ts';

/** A school's own Satisfactory Academic Progress policy. Nothing here is a federal fixed number except the 150% cap. */
export interface SapPolicy {
  /** Minimum completed ÷ attempted, as a fraction. Two thirds is [2, 3], so 18 of 27 passes exactly. */
  minPace: readonly [number, number];
  minGpa: number;
  /** At most 150 for undergraduate credit-hour programs. */
  maxTimeframePercent: number;
  /** Does the school check at the end of this term? */
  checksAfterThisTerm: boolean;
  /** Does the school give one warning term with aid? Only allowed if it checks every term. */
  givesWarningTerm: boolean;
}

export interface SapRecord {
  attemptedCredits: number;
  completedCredits: number;
  gpa: number;
  /** Credits the GPA is based on. */
  gpaCredits: number;
}

export interface SapClass {
  credits: number;
  /** 0 to 4. 0 is an F: attempted but not completed. */
  gradePoints: number;
  /** A "W" counts as attempted, not completed, and leaves the GPA alone. */
  withdrawn: boolean;
}

export interface SapResult extends RuleResult {
  meets: boolean;
  failed: ('pace' | 'gpa' | 'maximum timeframe')[];
  attemptedCredits: number;
  completedCredits: number;
  gpa: number;
}

/** Tiny allowance so a GPA of exactly 2.0 is not failed by floating-point noise. */
const EPSILON = 1e-9;

/** Where the student's record will stand after this term. amountCents is always 0: this rule is pass or fail. */
export function projectSap(
  record: SapRecord,
  classes: readonly SapClass[],
  programCredits: number,
  policy: SapPolicy,
): SapResult {
  let { attemptedCredits, completedCredits, gpaCredits } = record;
  let points = record.gpa * record.gpaCredits;
  for (const c of classes) {
    attemptedCredits += c.credits;
    if (c.withdrawn) continue;
    gpaCredits += c.credits;
    points += c.gradePoints * c.credits;
    if (c.gradePoints > 0) completedCredits += c.credits;
  }
  const gpa = gpaCredits === 0 ? 0 : points / gpaCredits;
  const [num, den] = policy.minPace;
  const maxAttempts = Math.floor((programCredits * policy.maxTimeframePercent) / 100);
  const stillNeeded = Math.max(0, programCredits - completedCredits);

  const failed: SapResult['failed'] = [];
  if (completedCredits * den < attemptedCredits * num) failed.push('pace');
  if (gpaCredits > 0 && gpa + EPSILON < policy.minGpa) failed.push('gpa');
  if (attemptedCredits + stillNeeded > maxAttempts) failed.push('maximum timeframe');

  const pacePercent = attemptedCredits === 0 ? 100 : mulDiv(completedCredits, 1000, attemptedCredits) / 10;
  const minimum = mulDiv(num, 1000, den) / 10;
  const facts =
    `completed ${completedCredits} of ${attemptedCredits} credits (${pacePercent}%, school minimum ${minimum}%), ` +
    `GPA ${gpa.toFixed(2)} (minimum ${policy.minGpa.toFixed(2)}), ` +
    `${attemptedCredits + stillNeeded} credits needed in total (maximum ${maxAttempts})`;
  return {
    amountCents: 0,
    meets: failed.length === 0,
    failed,
    attemptedCredits,
    completedCredits,
    gpa,
    reason:
      failed.length === 0
        ? `You are projected to keep satisfactory academic progress: ${facts}.`
        : `You are projected to miss satisfactory academic progress on ${failed.join(' and ')}: ${facts}.`,
    source: SOURCES.sap,
  };
}
