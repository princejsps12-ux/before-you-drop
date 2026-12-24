import type { IsoDate } from './dates.ts';
import { addDays, eachDay } from './dates.ts';
import { createEvaluator, joinNames, type Option, type Outcome } from './evaluate.ts';
import type { Cents } from './money.ts';
import { sum, usd } from './money.ts';
import type { Scenario } from './scenario.ts';
import { assertValid } from './validate.ts';

/** Days in a row on which an action has the same cost and the same loan effect. */
export interface CostWindow {
  from: IsoDate;
  through: IsoDate;
  totalCostCents: Cents;
  loanAccessLostCents: Cents;
}

export interface RankedOption {
  rank: number;
  outcome: Outcome;
  /** How much more than the best option. */
  extraCents: Cents;
  why: string;
  /** How the price of this same action moves from today to its deadline. */
  windows: CostWindow[];
}

export interface RejectedOption {
  title: string;
  why: string;
}

export interface Solution {
  best: RankedOption | null;
  /** One entry per action, on its cheapest allowed date, cheapest first. */
  ranked: RankedOption[];
  /** Actions with no allowed date that respects the student's limits. */
  rejected: RejectedOption[];
  /** What the student was about to do, priced for today. null if nothing was named. */
  idea: {
    outcome: Outcome;
    brokenLimits: string[];
    /** The same action on its cheapest allowed date, with its place in the ranking. null if no date is allowed. */
    ranked: RankedOption | null;
  } | null;
  /** Every action on every allowed date. */
  optionsChecked: number;
}

/** All ways to choose from a list, the empty choice included. */
function subsets<T>(items: readonly T[]): T[][] {
  return items.reduce<T[][]>((all, item) => [...all, ...all.map((chosen) => [...chosen, item])], [[]]);
}

const earliest = (dates: IsoDate[]): IsoDate => dates.reduce((a, b) => (a < b ? a : b));

/** Every action the school's calendar allows, on every day it allows it. */
export function listOptions({ student, school }: Scenario): Option[] {
  const options: Option[] = [{ kind: 'keep', date: student.today, dropIds: [], addIds: [] }];
  for (const dropped of subsets(student.classes)) {
    if (dropped.length === 0) continue;
    const dropIds = dropped.map((c) => c.id);
    const lastDays = dropped.map((c) => c.endDate);
    if (dropped.length === student.classes.length) {
      const end = earliest([school.fullWithdrawalDeadline, ...lastDays]);
      options.push(...eachDay({ start: student.today, end }).map((date) => ({ kind: 'withdraw' as const, date, dropIds, addIds: [] })));
      continue;
    }
    for (const added of subsets(school.lateClasses)) {
      const kind = added.length === 0 ? ('drop' as const) : ('swap' as const);
      const addIds = added.map((c) => c.id);
      const end = earliest([school.dropDeadline, ...lastDays, ...added.map((c) => c.addBy)]);
      options.push(...eachDay({ start: student.today, end }).map((date) => ({ kind, date, dropIds, addIds })));
    }
  }
  return options;
}

/** Plain-English list of the limits an outcome breaks. Empty means it is allowed. */
export function brokenLimits({ student, school }: Scenario, outcome: Outcome): string[] {
  const { limits } = student;
  const { option } = outcome;
  const names = (ids: string[]): string =>
    joinNames(student.classes.filter((c) => ids.includes(c.id)).map((c) => c.name));
  const broken: string[] = [];

  if (outcome.credits > school.maxCredits) broken.push(`it goes over the school's maximum of ${school.maxCredits} credits`);
  if (limits.noFullWithdrawal === true && option.kind === 'withdraw') broken.push('you ruled out leaving every class');
  if (limits.minCredits !== undefined && outcome.credits < limits.minCredits) {
    broken.push(`you need at least ${limits.minCredits} credits and this leaves ${outcome.credits}`);
  }
  const lost = (limits.mustKeep ?? []).filter((id) => option.dropIds.includes(id));
  if (lost.length > 0) broken.push(`you must keep ${names(lost)}`);
  const stuck = (limits.cannotContinue ?? []).filter((id) => !option.dropIds.includes(id));
  if (stuck.length > 0) broken.push(`you said you cannot continue ${names(stuck)}`);
  if (limits.maxCashNeededCents !== undefined && outcome.cashNeededCents > limits.maxCashNeededCents) {
    broken.push(`you would have to find ${usd(outcome.cashNeededCents)} this term and your limit is ${usd(limits.maxCashNeededCents)}`);
  }
  if (limits.maxLoanAccessLostCents !== undefined && outcome.loanAccessLostCents > limits.maxLoanAccessLostCents) {
    broken.push(`you would lose ${usd(outcome.loanAccessLostCents)} of loan access and your limit is ${usd(limits.maxLoanAccessLostCents)}`);
  }
  if (limits.mustKeepSap === true && !outcome.futureRisk.sap.meets) broken.push('you would lose satisfactory academic progress');
  return broken;
}

const TIE_BREAKS: { value: (o: Outcome) => number; why: string }[] = [
  { value: (o) => o.loanAccessLostCents, why: 'you would lose more loan access' },
  { value: (o) => o.cashNeededCents, why: 'you would have to find more cash this term' },
  { value: (o) => o.warnings.filter((w) => w.serious).length, why: 'it carries more serious warnings' },
  { value: (o) => o.option.dropIds.length + o.option.addIds.length, why: 'it changes more of your schedule' },
  { value: (o) => o.credits * -1, why: 'it leaves you with fewer credits' },
];

/** Cheapest first. Ties go to the option that protects the student more, then to the earlier date. */
export function compareOutcomes(a: Outcome, b: Outcome): number {
  if (a.totalCostCents !== b.totalCostCents) return a.totalCostCents - b.totalCostCents;
  for (const { value } of TIE_BREAKS) {
    const gap = value(a) - value(b);
    if (gap !== 0) return gap;
  }
  return a.option.date.localeCompare(b.option.date) || a.title.localeCompare(b.title);
}

const PARTS: { label: string; value: (o: Outcome) => Cents }[] = [
  { label: 'federal grants lost', value: (o) => o.cashLost.federalGrantsCents },
  { label: 'scholarship money lost this term', value: (o) => o.cashLost.scholarshipsCents },
  { label: 'the tuition bill', value: (o) => o.cashLost.tuitionBillCents },
  { label: 'the risk of paying for credits again', value: (o) => o.futureRisk.repeatCreditsCents },
  { label: "next term's aid at risk", value: (o) => o.futureRisk.nextTermAidCents },
];

/** The exact dollar differences between two outcomes, biggest first. */
function differences(a: Outcome, b: Outcome): { label: string; gap: Cents }[] {
  return PARTS.map(({ label, value }) => ({ label, gap: value(a) - value(b) }))
    .filter((d) => d.gap !== 0)
    .sort((x, y) => Math.abs(y.gap) - Math.abs(x.gap));
}

function whyLost(loser: Outcome, best: Outcome): string {
  const extra = loser.totalCostCents - best.totalCostCents;
  if (extra === 0) {
    const reason = TIE_BREAKS.find(({ value }) => value(loser) !== value(best))?.why ?? 'it comes later in the list';
    return `Lost the tie: its estimate is the same as the best option, but ${reason}.`;
  }
  const gaps = differences(loser, best);
  const show = (d: { label: string; gap: Cents }): string => `${d.label} (${d.gap > 0 ? '+' : '-'}${usd(Math.abs(d.gap))})`;
  const worse = gaps.filter((d) => d.gap > 0).map(show);
  const better = gaps.filter((d) => d.gap < 0).map(show);
  const saved = better.length > 0 ? ` It does better on ${better.join(', ')}, but not by enough.` : '';
  return `Lost: its estimate is ${usd(extra)} higher than the best option because of ${worse.join(', ')}.${saved}`;
}

function whyWon(best: Outcome, next: Outcome | undefined): string {
  if (!next) return 'Won: it is the only option that respects your limits.';
  const saving = next.totalCostCents - best.totalCostCents;
  if (saving === 0) {
    const reason = TIE_BREAKS.find(({ value }) => value(next) !== value(best))?.why ?? 'it comes later in the list';
    return `Won the tie: "${next.title}" has the same estimate, but ${reason}.`;
  }
  const main = differences(next, best).find((d) => d.gap > 0);
  return `Won: it has the lowest estimated cost, ${usd(saving)} less than the next option ("${next.title}")${main ? `, mostly on ${main.label}` : ''}.`;
}

function costWindows(outcomes: Outcome[]): CostWindow[] {
  const windows: CostWindow[] = [];
  for (const { option, totalCostCents, loanAccessLostCents } of outcomes) {
    const last = windows.at(-1);
    const continues = last !== undefined && addDays(last.through, 1) === option.date;
    if (continues && last.totalCostCents === totalCostCents && last.loanAccessLostCents === loanAccessLostCents) last.through = option.date;
    else windows.push({ from: option.date, through: option.date, totalCostCents, loanAccessLostCents });
  }
  return windows;
}

const actionKey = ({ kind, dropIds, addIds }: Option): string => JSON.stringify([kind, dropIds, addIds]);

/** What the student named, as an option for today. null if no class was named. */
export function ideaOption({ student, school }: Scenario): Option | null {
  const dropIds = student.classes.map((c) => c.id).filter((id) => student.thinkingOfDropping.includes(id));
  if (dropIds.length === 0) return null;
  // Leaving every class is always priced as a full withdrawal, the safer reading of the rule.
  if (dropIds.length === student.classes.length) return { kind: 'withdraw', date: student.today, dropIds, addIds: [] };
  const addIds = school.lateClasses.map((c) => c.id).filter((id) => student.thinkingOfAdding?.includes(id));
  return { kind: addIds.length > 0 ? 'swap' : 'drop', date: student.today, dropIds, addIds };
}

/** Prices every option on every allowed day, removes those that break a limit, and ranks the rest. */
export function solve(scenario: Scenario): Solution {
  assertValid(scenario);
  const evaluate = createEvaluator(scenario);
  const actions = new Map<string, Outcome[]>();
  for (const option of listOptions(scenario)) {
    const key = actionKey(option);
    const outcome = evaluate(option);
    const known = actions.get(key);
    if (known) known.push(outcome);
    else actions.set(key, [outcome]);
  }

  const rejected: RejectedOption[] = [];
  const allowed: { outcome: Outcome; windows: CostWindow[] }[] = [];
  for (const outcomes of actions.values()) {
    const ok = outcomes.filter((o) => brokenLimits(scenario, o).length === 0);
    const cheapest = [...ok].sort(compareOutcomes)[0];
    if (cheapest) {
      allowed.push({ outcome: cheapest, windows: costWindows(ok) });
    } else {
      const first = outcomes[0];
      if (first) rejected.push({ title: first.title, why: `Removed: ${brokenLimits(scenario, first).join('; ')}.` });
    }
  }
  allowed.sort((a, b) => compareOutcomes(a.outcome, b.outcome));

  const winner = allowed[0]?.outcome;
  const ranked = allowed.map(({ outcome, windows }, i): RankedOption => ({
    rank: i + 1,
    outcome,
    windows,
    extraCents: winner ? outcome.totalCostCents - winner.totalCostCents : 0,
    why: winner && i > 0 ? whyLost(outcome, winner) : whyWon(outcome, allowed[1]?.outcome),
  }));

  const named = ideaOption(scenario);
  let idea: Solution['idea'] = null;
  if (named) {
    const outcome = evaluate(named);
    const key = actionKey(named);
    idea = {
      outcome,
      ranked: ranked.find((r) => actionKey(r.outcome.option) === key) ?? null,
      brokenLimits: [...(actions.has(key) ? [] : ["the school's deadline has passed"]), ...brokenLimits(scenario, outcome)],
    };
  }
  return { best: ranked[0] ?? null, ranked, rejected, idea, optionsChecked: sum([...actions.values()].map((o) => o.length)) };
}
