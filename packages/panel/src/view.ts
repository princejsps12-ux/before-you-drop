import {
  joinNames,
  niceDate,
  plainReason,
  riskFindings,
  solve,
  usd,
  type Cents,
  type OpenQuestion,
  type Option,
  type Outcome,
  type Scenario,
  type Solution,
  type Source,
} from '@before-you-drop/engine';

export interface Reason {
  /** "$775", "$240 back", or empty when the rule changes nothing. */
  amount: string;
  text: string;
  source: Source;
}

export interface BestView {
  heading: string;
  total: string;
  /** "About $2,275 less than dropping today", or empty. */
  saving: string;
  reason: string;
  warnings: string[];
  option: Option;
}

/** Everything the panel shows, as plain text. No layout and no DOM, so it is easy to test. */
export interface DropView {
  fictional: boolean;
  /** What is being dropped, for example "Chemistry". */
  what: string;
  total: string;
  cashCents: Cents;
  riskCents: Cents;
  risks: { amount: string; assumption: string }[];
  /** Empty when borrowing does not change. */
  loans: string;
  reasons: Reason[];
  unchanged: Reason[];
  warnings: string[];
  questions: OpenQuestion[];
  /** Why the idea is not allowed, or empty. */
  problem: string;
  /** "same": the idea already is the best option. "none": nothing fits the student's limits. */
  bestIs: 'other' | 'same' | 'none';
  best: BestView | null;
}

/** "$5" when it costs the student, "$5 back" when the student comes out ahead. */
export const cost = (cents: Cents): string => (cents < 0 ? `${usd(-cents)} back` : usd(cents));

/** "Drop Chemistry on Sep 15, 2026". Waiting is said as waiting, because that is what the student has to do. */
export function headingFor(o: Outcome, today: string): string {
  if (o.option.kind === 'keep') return 'Keep every class';
  if (o.option.date === today) return `${o.title} today`;
  return `Wait until ${niceDate(o.option.date)}, then ${o.title.charAt(0).toLowerCase()}${o.title.slice(1)}`;
}

const reasonsOf = (o: Outcome): Reason[] =>
  o.findings
    .filter((f) => f.assumption === undefined)
    .map((f) => ({ amount: f.amountCents === 0 ? '' : f.rule === 'directLoan' ? `${usd(f.amountCents)} less to borrow` : cost(f.amountCents), text: f.reason, source: f.source }));

export function uniqueQuestions(outcomes: readonly Outcome[]): OpenQuestion[] {
  const all = outcomes.flatMap((o) => o.askAidOffice);
  return all.filter((q, i) => all.findIndex((other) => other.question === q.question) === i);
}

const sameOption = (a: Option, b: Option): boolean => JSON.stringify(a) === JSON.stringify(b);

export function viewOf(scenario: Scenario, solution: Solution): DropView {
  const { idea, best } = solution;
  if (!idea) throw new Error('No class was named.');
  const { student } = scenario;
  const o = idea.outcome;
  const bestIs = best === null ? 'none' : sameOption(best.outcome.option, o.option) ? 'same' : 'other';
  const saving = best ? o.totalCostCents - best.outcome.totalCostCents : 0;
  const reasons = reasonsOf(o);
  return {
    fictional: student.fictional,
    what: o.option.kind === 'withdraw' ? 'every class' : joinNames(student.classes.filter((c) => o.option.dropIds.includes(c.id)).map((c) => c.name)),
    total: cost(o.totalCostCents),
    cashCents: o.cashLost.totalCents,
    riskCents: o.futureRisk.totalCents,
    risks: riskFindings(o).map((f) => ({ amount: usd(f.amountCents), assumption: f.assumption })),
    loans: o.loanAccessLostCents > 0 ? `You could also borrow ${usd(o.loanAccessLostCents)} less in federal loans this year. That is not money lost, so it is not in the total.` : '',
    reasons: reasons.filter((r) => r.amount !== ''),
    unchanged: reasons.filter((r) => r.amount === ''),
    warnings: o.warnings.map((w) => w.text),
    questions: uniqueQuestions(best ? [o, best.outcome] : [o]),
    problem: idea.brokenLimits.length > 0 ? `This does not fit your limits: ${idea.brokenLimits.join('; ')}.` : '',
    bestIs,
    best: best && {
      heading: headingFor(best.outcome, student.today),
      total: cost(best.outcome.totalCostCents),
      saving: saving > 0 ? `About ${usd(saving)} less than your first idea` : '',
      reason: plainReason(best.outcome),
      warnings: best.outcome.warnings.map((w) => w.text),
      option: best.outcome.option,
    },
  };
}

/** Prices dropping one more class, on top of anything the student has already named. */
export function viewForDrop(scenario: Scenario, classId: string): DropView {
  const thinkingOfDropping = [...new Set([...scenario.student.thinkingOfDropping, classId])];
  const asked: Scenario = { ...scenario, student: { ...scenario.student, thinkingOfDropping } };
  return viewOf(asked, solve(asked));
}
