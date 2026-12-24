import { niceDate } from './dates.ts';
import type { Outcome } from './evaluate.ts';
import { plainReason, riskFindings, whyLaterIsCheaper } from './explain.ts';
import { usd, type Cents } from './money.ts';
import type { Scenario } from './scenario.ts';
import type { CostWindow, RankedOption, Solution } from './solver.ts';
import type { Source } from './sources.ts';

export interface FormatOptions {
  /** How many ranked options to print. */
  show: number;
  /** Adds emphasis, for example bold in a terminal. Defaults to plain text. */
  strong?: (text: string) => string;
}

const WIDTH = 96;

function wrap(text: string, indent: string, first = indent): string {
  const lines: string[] = [];
  let line = first;
  let empty = true;
  for (const word of text.split(' ')) {
    if (!empty && line.length + 1 + word.length > WIDTH) {
      lines.push(line);
      line = indent;
      empty = true;
    }
    line += empty ? word : ` ${word}`;
    empty = false;
  }
  return [...lines, line].join('\n');
}

const cell = (text: string, width: number): string => text.padStart(width);
const clip = (text: string, width: number): string => (text.length > width ? `${text.slice(0, width - 1)}…` : text.padEnd(width));

/** "$5" when it costs the student, "$5 back" when the student comes out ahead. */
const change = (cents: Cents): string => (cents < 0 ? `${usd(-cents)} back` : usd(cents));

const when = (o: Outcome): string => (o.option.kind === 'keep' ? 'no change' : niceDate(o.option.date).replace(/, \d+$/, ''));

function buckets(o: Outcome): string[] {
  const { cashLost, futureRisk } = o;
  const row = (label: string, cents: Cents): string => `  ${label.padEnd(44)}${cell(change(cents), 14)}`;
  return [
    row('1. Cash lost now', cashLost.totalCents),
    row('     Federal grants', cashLost.federalGrantsCents),
    row('     Scholarships', cashLost.scholarshipsCents),
    row('     Tuition bill', cashLost.tuitionBillCents),
    row('2. Future risk (could happen, not certain)', futureRisk.totalCents),
    row('     Credits to take again', futureRisk.repeatCreditsCents),
    row("     Next term's aid at risk", futureRisk.nextTermAidCents),
    row('TOTAL COST (1 + 2)', o.totalCostCents),
    row('3. Loan access lost (not in the total)', o.loanAccessLostCents),
    row('Cash you must find this term', o.cashNeededCents),
    wrap(`Why: ${plainReason(o)}`, '  '),
    ...riskFindings(o).map((f) => wrap(`${usd(f.amountCents)} risk. ${f.assumption}`, '      ', '    - ')),
    ...o.askAidOffice.map((q) => wrap(`Ask your aid office: ${q.question} ${q.assumed}`, '      ', '    ? ')),
  ];
}

function table(options: readonly RankedOption[], idea: RankedOption | null): string[] {
  const head = `  ${'#'.padStart(2)}  ${'Option'.padEnd(42)} ${'Date'.padEnd(9)} ${cell('Cash now', 11)} ${cell('Future', 10)} ${cell('TOTAL', 10)}  ${cell('Loans*', 9)}`;
  const rows = options.map((r) => {
    const { rank, outcome: o } = r;
    return `${r === idea ? '>' : ' '} ${String(rank).padStart(2)}  ${clip(o.title, 42)} ${when(o).padEnd(9)} ${cell(usd(o.cashLost.totalCents), 11)} ${cell(usd(o.futureRisk.totalCents), 10)} ${cell(usd(o.totalCostCents), 10)}  ${cell(usd(o.loanAccessLostCents), 9)}`;
  });
  return [head, `  ${'-'.repeat(head.length - 2)}`, ...rows, '  * Borrowing you could no longer use. This is not money lost, so it is not in the total.', ...(idea && options.includes(idea) ? ['  > Your idea.'] : [])];
}

/** Shows the price of one action by date. Long day-by-day changes are shortened in the middle. */
function calendar(windows: readonly CostWindow[]): string[] {
  const line = (w: CostWindow): string => {
    const days = w.from === w.through ? niceDate(w.from) : `${niceDate(w.from)} to ${niceDate(w.through)}`;
    const loans = w.loanAccessLostCents === 0 ? '' : `   (and ${usd(w.loanAccessLostCents)} less loan access)`;
    return `  ${days.padEnd(30)}${cell(usd(w.totalCostCents), 11)}${loans}`;
  };
  if (windows.length <= 6) return windows.map(line);
  return [...windows.slice(0, 2).map(line), `  ... the price changes ${windows.length - 4} more times ...`, ...windows.slice(-2).map(line)];
}

const cite = ({ title, url }: Source): string => `${wrap(title, '      ')}\n      ${url}`;

/** Turns a solved scenario into plain text. Every word comes from fixed templates, not from AI. */
export function formatSolution({ student, school }: Scenario, solution: Solution, options: FormatOptions): string {
  const strong = options.strong ?? ((text: string) => text);
  const out: string[] = [];
  const section = (title: string): void => {
    out.push('', strong(title));
  };
  const credits = student.classes.reduce((n, c) => n + c.credits, 0);

  out.push(strong('BEFORE YOU DROP'));
  out.push(`${student.name}${student.fictional ? '  [FICTIONAL STUDENT]' : ''}`);
  out.push(wrap(student.story, ''));
  out.push(`${school.name} | ${niceDate(student.today)} | ${credits} credits`);

  const { best, idea, ranked } = solution;
  if (idea) {
    section(`YOUR IDEA: ${idea.outcome.title} today`);
    out.push(...buckets(idea.outcome));
    const later = idea.ranked?.outcome;
    const waiting = later ? idea.outcome.totalCostCents - later.totalCostCents : 0;
    if (later && waiting > 0) {
      const only = later.option.kind === 'withdraw' ? ' This is only true if you really keep attending until then.' : '';
      const text = `The date matters: the same step on ${niceDate(later.option.date)} costs ${usd(later.totalCostCents)}. Waiting saves ${usd(waiting)}.`;
      out.push(strong(wrap(text + only, '  ')));
      for (const reason of whyLaterIsCheaper(idea.outcome, later)) out.push(wrap(reason, '      ', '    - '));
    }
    if (idea.brokenLimits.length > 0) out.push(wrap(`Not possible within your limits: ${idea.brokenLimits.join('; ')}.`, '  '));
  }

  if (!best) {
    section('NO OPTION FITS YOUR LIMITS');
    out.push('  Relax a limit, or talk to your financial aid office.');
  } else {
    section(`BEST OPTION: ${best.outcome.title}${best.outcome.option.kind === 'keep' ? '' : ` on ${niceDate(best.outcome.option.date)}`}`);
    out.push(...buckets(best.outcome));
    const saved = idea ? idea.outcome.totalCostCents - best.outcome.totalCostCents : 0;
    if (saved > 0) out.push(strong(`  You save ${usd(saved)} compared with your idea.`));
    else if (idea && saved === 0) out.push('  Your idea already has the lowest total cost.');
    const { loanAccessLostCents } = best.outcome;
    if (loanAccessLostCents > 0) {
      out.push(wrap(`Know this first: it is the cheapest, but you can borrow ${usd(loanAccessLostCents)} less this year.`, '  '));
    }
    const shown = ranked.slice(0, options.show);
    section(`RANKING (${ranked.length} actions, each on its cheapest date; ${solution.optionsChecked} options checked)`);
    out.push(...table(shown, idea?.ranked ?? null));
    if (shown.length < ranked.length) out.push(`  ${ranked.length - shown.length} more with --all.`);

    section('WHY EACH ONE WON OR LOST');
    for (const r of shown) out.push(wrap(`${r.outcome.title}. ${r.why} ${plainReason(r.outcome)}`, '      ', `  ${String(r.rank).padStart(2)}  `));

    if (idea?.ranked && idea.ranked.windows.length > 1) {
      section(`HOW THE DATE CHANGES THE PRICE: ${idea.outcome.title}`);
      out.push(...calendar(idea.ranked.windows));
    }

    section('RULES BEHIND THE BEST OPTION');
    for (const f of best.outcome.findings) out.push(wrap(f.assumption === undefined ? f.reason : `${f.reason} ${f.assumption}`, '    ', '  - '), cite(f.source));
    for (const w of best.outcome.warnings) out.push(wrap(`Watch out: ${w.text}`, '    ', '  ! '), cite(w.source));
  }

  if (solution.rejected.length > 0) {
    section(`REMOVED BY YOUR LIMITS (${solution.rejected.length})`);
    const shown = solution.rejected.slice(0, options.show);
    for (const r of shown) out.push(wrap(`${r.title}. ${r.why}`, '    ', '  - '));
    if (shown.length < solution.rejected.length) out.push(`  ${solution.rejected.length - shown.length} more with --all.`);
  }

  out.push('', wrap('This is an estimate, not financial advice. Future risk uses your own grade guesses. Check with your financial aid office before you drop.', ''));
  return out.join('\n');
}
