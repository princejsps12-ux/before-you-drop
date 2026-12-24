import type { IsoDate } from './dates.ts';
import { niceDate } from './dates.ts';
import { usd, type Cents } from './money.ts';

export type OpenQuestionId = 'loansAfterWithdrawal' | 'censusDay' | 'swapRefund' | 'nextYearPell';

/** A point that official sources do not settle. docs/RULES.md lists the same four. */
export interface OpenQuestion {
  id: OpenQuestionId;
  /** What the student should ask. */
  question: string;
  /** What the engine assumed to reach a number. */
  assumed: string;
}

export const openQuestion = {
  loansAfterWithdrawal: (): OpenQuestion => ({
    id: 'loansAfterWithdrawal',
    question: 'If I leave every class now and come back next term, how much can I still borrow this year?',
    assumed: 'We count 0 credits for this term and take off only the loan money you keep.',
  }),
  censusDay: (date: IsoDate): OpenQuestion => ({
    id: 'censusDay',
    question: `Does a change made on ${niceDate(date)}, the census date itself, count for my Pell Grant?`,
    assumed: 'We treat a change on that day as before the deadline, so it counts.',
  }),
  swapRefund: (extra: Cents): OpenQuestion => ({
    id: 'swapRefund',
    question: `If I swap one class for another now, do you still charge the ${usd(extra)} that is not refunded?`,
    assumed: `We assume yes. Some schools waive it for an even swap, which would make this ${usd(extra)} cheaper.`,
  }),
  nextYearPell: (): OpenQuestion => ({
    id: 'nextYearPell',
    question: 'What will my Pell Grant be next year?',
    assumed: "We assume next year's award is the same as this year's. The real award is not known yet.",
  }),
};
