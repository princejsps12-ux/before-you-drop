import type { LateClass, Scenario, ClassInfo } from '../src/scenario.ts';

/*
 * A second, separate price calculator used only to check the solver.
 * It shares TYPES with the engine but no code: it has its own dates, rounding, option list and
 * cost formula. If the engine and this file ever disagree, a test fails.
 */

const DAY = 86_400_000;
const num = (d: string): number => new Date(`${d}T00:00:00Z`).getTime() / DAY;
const total = (cs: readonly ClassInfo[]): number => cs.reduce((n, c) => n + c.credits, 0);
const pct = (part: number, whole: number): number => Math.min(100, Math.floor((part / whole) * 100 + 0.5 + 1e-9));

export interface OraclePrice {
  key: string;
  day: number;
  cents: number;
}

export function optionKey(drop: readonly string[], add: readonly string[]): string {
  return `${[...drop].sort().join(',')}>${[...add].sort().join(',')}`;
}

function pellFor(s: Scenario, credits: number): number {
  const { pell } = s.student;
  const cap = credits < s.school.halfTimeCredits ? (pell.lessThanHalfTimeCoaCents ?? Infinity) : Infinity;
  return (Math.min(pell.scheduledAwardCents, cap) * pct(credits, s.school.fullTimeCredits)) / 100 / s.school.termsPerYear;
}

function bill(s: Scenario, credits: number): number {
  const t = s.school.tuition;
  if (t.kind === 'perCredit') return credits * t.perCreditCents;
  if (credits < t.minCredits) return credits * t.perCreditCents;
  return t.flatCents + (credits > t.maxCredits ? (credits - t.maxCredits) * t.perCreditCents : 0);
}

function refundShare(s: Scenario, day: number): number {
  let share = 0;
  for (const step of [...s.school.refundSchedule].reverse()) if (day <= num(step.through)) share = step.percent / 100;
  return share;
}

/** Federal grants left after a full withdrawal, straight from 34 CFR 668.22. */
function grantsAfterLeaving(s: Scenario, day: number): number {
  const { student, school } = s;
  const begun = student.classes.filter((c) => num(c.startDate) <= day);
  let all = 0;
  let done = 0;
  for (let d = num(school.term.start); d <= num(school.term.end); d++) {
    const inClass = begun.some((c) => d >= num(c.startDate) && d <= num(c.endDate));
    const onBreak = school.breaks.some((b) => num(b.end) - num(b.start) >= 4 && d >= num(b.start) && d <= num(b.end));
    if (!inClass || onBreak) continue;
    all++;
    if (d <= day) done++;
  }
  const earned = done / all > 0.6 + 1e-9 ? 1 : Math.floor((done / all) * 1000 + 0.5 + 1e-9) / 1000;
  const pell = pellFor(s, total(begun));
  const other = student.otherFederalGrants.amountCents;
  const paidGrants = (student.pell.paid ? pell : 0) + (student.otherFederalGrants.paid ? other : 0);
  const paidLoans = student.loans.paidThisTerm
    ? student.loans.paidThisTerm.subsidizedCents + student.loans.paidThisTerm.unsubsidizedCents
    : 0;
  const waitingLoans = student.loans.paidThisTerm ? 0 : loanThisTermIfUnpaid(s);
  const everything = pell + other + paidLoans + waitingLoans;
  const back = paidGrants + paidLoans - everything * earned;
  if (back <= 0) return paidGrants + Math.min(-back, pell + other - paidGrants);
  const school$ = Math.min(back, (bill(s, total(student.classes)) + student.otherSchoolChargesCents) * (1 - earned));
  const schoolFromGrants = Math.max(0, school$ - paidLoans);
  const loansLeft = Math.max(0, paidLoans - school$);
  const mine = Math.max(0, back - school$ - loansLeft - (pell + other) / 2);
  return paidGrants - schoolFromGrants - (mine <= 5000.5 ? 0 : mine);
}

function loanThisTermIfUnpaid(s: Scenario): number {
  const { student, school } = s;
  const now = total(student.classes);
  if (now < school.halfTimeCredits) return 0;
  const all = [...student.earlierTerms.map((t) => t.credits), now, ...student.laterTermCredits];
  const share = pct(all.reduce((a, b) => a + b, 0), all.length * school.fullTimeCredits) / 100;
  const paying = 1 + student.laterTermCredits.filter((c) => c >= school.halfTimeCredits).length;
  let sum = 0;
  for (const kind of ['subsidizedCents', 'unsubsidizedCents'] as const) {
    const cap = Math.min(Math.round((student.loans.limit[kind] * share) / 100 + 1e-9) * 100, student.loans.requested[kind]);
    const before = student.earlierTerms.reduce((n, t) => n + (t.disbursed?.[kind] ?? 0), 0);
    const left = Math.max(0, cap - before);
    const part = school.loanDistribution === 'equal' ? left / paying : (cap * now) / all.reduce((a, b) => a + b, 0);
    sum += Math.min(left, Math.round(part / 100 + 1e-9) * 100);
  }
  return sum;
}

function price(s: Scenario, dropped: ClassInfo[], added: LateClass[], day: number): number {
  const { student, school } = s;
  const change = dropped.length > 0;
  const kept = student.classes.filter((c) => !dropped.includes(c));
  const planned = total(student.classes);
  const now = total(kept) + total(added);
  let cost = 0;

  if (change && kept.length === 0) {
    cost += pellFor(s, planned) + student.otherFederalGrants.amountCents - grantsAfterLeaving(s, day);
  } else if (change) {
    let counted: number;
    const wentTo = dropped.filter((c) => num(c.startDate) <= day);
    if (school.pell.recalculates) {
      const census = Math.max(...[...kept, ...wentTo, ...added].map((c) => num(c.censusDate ?? school.pell.censusDate)), num(school.pell.censusDate));
      counted = total(kept) + (day > census ? total(wentTo) : 0) + (day <= census ? total(added) : 0);
    } else {
      counted = total(kept) + total(wentTo);
    }
    cost += pellFor(s, planned) - pellFor(s, counted);
  }
  if (change) {
    for (const award of student.scholarships) {
      const checked = award.checkedOn === null || day <= num(award.checkedOn);
      if (now < award.minCredits && checked) cost += award.thisTermCents + award.nextTermCents;
    }
    const keepsShare = 1 - refundShare(s, day);
    cost += bill(s, now) + keepsShare * (bill(s, planned + total(added)) - bill(s, now)) - bill(s, planned);
  }

  const passed = [...kept, ...added].filter((c) => c.expectedGradePoints > 0);
  cost += Math.max(0, planned - total(passed)) * school.repeatCreditCents;

  const w = day > num(school.addDropDeadline) ? total(dropped) : 0;
  const tried = student.record.attemptedCredits + now + w;
  const finished = student.record.completedCredits + total(passed);
  const graded = student.record.gpaCredits + now;
  const points = student.record.gpa * student.record.gpaCredits + [...kept, ...added].reduce((n, c) => n + c.credits * c.expectedGradePoints, 0);
  const tooSlow = finished / Math.max(1, tried) < school.sap.minPace[0] / school.sap.minPace[1] - 1e-9 && tried > 0;
  const lowGpa = graded > 0 && points / graded < school.sap.minGpa - 1e-6;
  const tooLong = tried + Math.max(0, student.programCredits - finished) > (student.programCredits * school.sap.maxTimeframePercent) / 100;
  const spared = school.sap.givesWarningTerm && !student.onAidWarning;
  if ((tooSlow || lowGpa || tooLong) && school.sap.checksAfterThisTerm && !spared) cost += pellFor(s, student.nextTermCredits);
  return cost;
}

/** Prices every allowed option by brute force with bit masks. Handles credit and class limits only. */
export function oraclePrices(s: Scenario): OraclePrice[] {
  const { student, school } = s;
  const { limits } = student;
  const out: OraclePrice[] = [];
  const today = num(student.today);
  for (let d = 0; d < 1 << student.classes.length; d++) {
    const dropped = student.classes.filter((_, i) => (d >> i) & 1);
    const all = dropped.length === student.classes.length;
    for (let a = 0; a < 1 << school.lateClasses.length; a++) {
      const added = school.lateClasses.filter((_, i) => (a >> i) & 1);
      if (added.length > 0 && (dropped.length === 0 || all)) continue;
      const now = total(student.classes) - total(dropped) + total(added);
      if (now > school.maxCredits || now < (limits.minCredits ?? 0)) continue;
      if (all && limits.noFullWithdrawal === true) continue;
      if (dropped.some((c) => limits.mustKeep?.includes(c.id) === true)) continue;
      if (limits.cannotContinue?.some((id) => !dropped.some((c) => c.id === id)) === true) continue;
      const last = Math.min(num(all ? school.fullWithdrawalDeadline : school.dropDeadline), ...dropped.map((c) => num(c.endDate)), ...added.map((c) => num(c.addBy)));
      const key = optionKey(dropped.map((c) => c.id), added.map((c) => c.id));
      for (let day = today; day <= (dropped.length === 0 ? today : last); day++) out.push({ key, day, cents: price(s, dropped, added, day) });
    }
  }
  return out;
}
