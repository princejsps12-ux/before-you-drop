import type { Cents } from '../money.ts';
import { dollars, mulDiv, roundToDollar, sum, usd, wholePercent } from '../money.ts';
import { SOURCES, type RuleResult } from '../sources.ts';

export interface LoanPair {
  subsidizedCents: Cents;
  unsubsidizedCents: Cents;
}

export const LOAN_KINDS = ['subsidizedCents', 'unsubsidizedCents'] as const;
export const NO_LOAN: LoanPair = { subsidizedCents: 0, unsubsidizedCents: 0 };
export const loanTotal = (pair: LoanPair): Cents => pair.subsidizedCents + pair.unsubsidizedCents;

const pair = (subsidized: number, total: number): LoanPair => ({
  subsidizedCents: dollars(subsidized),
  unsubsidizedCents: dollars(total - subsidized),
});

/** Undergraduate yearly limits for 2026-27 (Handbook Vol. 8, Ch. 4, Tables 1A and 1B). */
export const ANNUAL_LOAN_LIMITS = {
  dependent: { first: pair(3500, 5500), second: pair(4500, 6500), thirdPlus: pair(5500, 7500) },
  independent: { first: pair(3500, 9500), second: pair(4500, 10500), thirdPlus: pair(5500, 12500) },
} as const;

export interface LoanTerm {
  credits: number;
  /** What was already paid out for this term. null = not paid yet. */
  disbursed: LoanPair | null;
}

export interface LoanInput {
  /** Yearly limit after cost of attendance and lifetime caps. For a one-term loan, that term's share. */
  limit: LoanPair;
  /** What the student asked to borrow for the same period. */
  requested: LoanPair;
  /** Every term in the academic year, in order. */
  terms: readonly LoanTerm[];
  fullTimeCreditsPerTerm: number;
  halfTimeCredits: number;
  /** Schools may split a reduced loan evenly, or in line with each term's credits. */
  distribution: 'equal' | 'proportional';
}

export interface LoanResult extends RuleResult {
  /** Share of full-time credits over the whole academic year. */
  percent: number;
  reducedLimit: LoanPair;
  /** Paid or payable, term by term. */
  byTerm: LoanPair[];
}

/**
 * Loans a student can receive over the academic year, using the "schedule of reductions" that
 * applies to enrollment from 1 July 2026. Money already paid out is not taken back; the cut
 * lands on later payments. A term below half-time gets no new payment.
 */
export function directLoanForYear(input: LoanInput): LoanResult {
  const { terms, halfTimeCredits, distribution } = input;
  const credits = sum(terms.map((t) => t.credits));
  const fullTimeYear = input.fullTimeCreditsPerTerm * terms.length;
  const percent = wholePercent(credits, fullTimeYear);
  const reducedLimit: LoanPair = { ...NO_LOAN };
  const byTerm: LoanPair[] = terms.map((t) => ({ ...(t.disbursed ?? NO_LOAN) }));
  const payable = terms.flatMap((t, i) => (t.disbursed === null && t.credits >= halfTimeCredits ? [i] : []));

  for (const kind of LOAN_KINDS) {
    reducedLimit[kind] = roundToDollar(mulDiv(input.limit[kind], percent, 100));
    const allowed = Math.min(reducedLimit[kind], input.requested[kind]);
    let left = Math.max(0, allowed - sum(terms.map((t) => t.disbursed?.[kind] ?? 0)));
    payable.forEach((termIndex, position) => {
      const term = terms[termIndex];
      const slot = byTerm[termIndex];
      if (!term || !slot) return;
      const fairShare =
        distribution === 'equal'
          ? mulDiv(left, 1, payable.length - position)
          : mulDiv(allowed, term.credits, credits);
      const amount = Math.min(left, roundToDollar(fairShare));
      slot[kind] = amount;
      left -= amount;
    });
  }

  const amountCents = sum(byTerm.map(loanTotal));
  const belowHalf = terms.some((t) => t.disbursed === null && t.credits < halfTimeCredits);
  const reduction =
    percent === 100
      ? `You have at least ${fullTimeYear} credits over the academic year, so there is no part-time cut.`
      : `You have ${credits} of ${fullTimeYear} full-time credits over the academic year, so the yearly limit is cut to ${percent}%: ${usd(loanTotal(reducedLimit))}.`;
  const overLimit = amountCents > loanTotal(reducedLimit) ? ' Loan money you already received is not taken back.' : '';
  const cutoff = belowHalf ? ` A term under ${halfTimeCredits} credits is below half-time and gets no new loan payment.` : '';
  return {
    amountCents,
    percent,
    reducedLimit,
    byTerm,
    reason: `${reduction}${overLimit}${cutoff} Loans you can receive this year: ${usd(amountCents)}.`,
    source: belowHalf && percent === 100 ? SOURCES.loanHalfTime : SOURCES.loanLimits,
  };
}
