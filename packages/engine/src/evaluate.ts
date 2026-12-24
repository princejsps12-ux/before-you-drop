import type { IsoDate } from './dates.ts';
import { addDays, niceDate } from './dates.ts';
import type { Cents } from './money.ts';
import { sum, usd } from './money.ts';
import { directLoanForYear, loanTotal, NO_LOAN, type LoanPair, type LoanResult } from './rules/directLoan.ts';
import { pellChange, pellCredits, pellForTerm, type PellCredits, type PellResult } from './rules/pell.ts';
import { returnOfFunds, type ReturnResult } from './rules/returnOfFunds.ts';
import { projectSap, type SapClass, type SapResult } from './rules/sap.ts';
import { scholarshipLoss } from './rules/scholarship.ts';
import { refundPercent, tuitionChange, tuitionFor } from './rules/tuition.ts';
import type { ClassInfo, Scenario } from './scenario.ts';
import { SOURCES, type RuleResult, type Source } from './sources.ts';
import { openQuestion, type OpenQuestion } from './openQuestions.ts';

export type OptionKind = 'keep' | 'drop' | 'swap' | 'withdraw';

export interface Option {
  kind: OptionKind;
  date: IsoDate;
  dropIds: string[];
  addIds: string[];
}

export type RuleId =
  | 'pell'
  | 'tuition'
  | 'scholarship'
  | 'returnOfFunds'
  | 'directLoan'
  | 'repeatCredits'
  | 'sap'
  | 'sapAid'
  | 'scholarshipNextTerm';

export interface Finding extends RuleResult {
  rule: RuleId;
  /** Set only on future risks: what has to happen for this amount to become real. */
  assumption?: string;
}

export interface Warning {
  text: string;
  source: Source;
  /** Serious warnings break ties between options that cost the same. */
  serious: boolean;
}

export interface Outcome {
  option: Option;
  title: string;
  credits: number;
  /** Bucket 1: money gone this term. Below zero means money back. */
  cashLost: {
    federalGrantsCents: Cents;
    scholarshipsCents: Cents;
    tuitionBillCents: Cents;
    totalCents: Cents;
  };
  /** Bucket 2: borrowing the student can no longer use. Never added to the cost. */
  loanAccessLostCents: Cents;
  /** Bucket 3: money that could be lost later. Never certain: each part rests on an assumption, given in `findings`. */
  futureRisk: {
    repeatCreditsCents: Cents;
    nextTermAidCents: Cents;
    totalCents: Cents;
    sap: SapResult;
  };
  /** Buckets 1 + 3. This is what options are ranked by. */
  totalCostCents: Cents;
  /** Cash to find this term, including loan money that will not arrive or goes back. */
  cashNeededCents: Cents;
  findings: Finding[];
  warnings: Warning[];
  /** Rules that official sources do not settle and that change this result. */
  askAidOffice: OpenQuestion[];
}

/** ["A", "B", "C"] → "A, B and C" */
export const joinNames = (names: readonly string[]): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}`;

/** "Drop Chemistry" → "drop Chemistry", for the middle of a sentence. */
export const midSentence = (title: string): string => `${title.charAt(0).toLowerCase()}${title.slice(1)}`;

function titleOf(option: Option, nameOf: (id: string) => string): string {
  const dropped = joinNames(option.dropIds.map(nameOf));
  switch (option.kind) {
    case 'keep':
      return 'Keep every class';
    case 'withdraw':
      return 'Withdraw from every class';
    case 'drop':
      return `Drop ${dropped}`;
    case 'swap':
      return `Swap ${dropped} for ${joinNames(option.addIds.map(nameOf))}`;
  }
}

/** What has to happen before the student really pays for credits again. */
function repeatAssumption(failing: readonly string[], credits: number): string {
  const fail = failing.length > 0 ? `you fail ${joinNames(failing)}, the grade you guessed, and that ` : '';
  return `Assumes ${fail}you still need these ${credits} credits for your degree and take them later at today's price.`;
}

interface Schedule {
  kept: readonly ClassInfo[];
  added: readonly ClassInfo[];
  creditsBefore: number;
  creditsAfter: number;
  /** A class is dropped after the add/drop period, so it stays on the record. */
  leavesW: boolean;
}

/** What the student should know about the new schedule. None of it changes the cost. */
function scheduleWarnings({ student, school }: Scenario, { kind, date }: Option, { kept, added, creditsBefore, creditsAfter, leavesW }: Schedule): Warning[] {
  const warnings: Warning[] = [];
  const hasLoans = student.loans.hasOlderLoans || loanTotal(student.loans.requested) > 0;
  if (kind !== 'keep' && hasLoans && creditsAfter < school.halfTimeCredits && creditsBefore >= school.halfTimeCredits) {
    warnings.push({
      serious: true,
      source: SOURCES.gracePeriod,
      text: 'You fall below half-time, so the six-month grace period on your federal loans starts. After that, payments are due unless you return at least half-time.',
    });
  }
  if (kind !== 'keep' && kind !== 'withdraw' && !kept.some((c) => c.startDate <= date)) {
    warnings.push({
      serious: true,
      source: SOURCES.returnOfFunds,
      text: 'You would have no class running right now. Give the school written confirmation of your later class, or it must treat you as fully withdrawn.',
    });
  }
  if (kind === 'withdraw' && date > student.today) {
    warnings.push({
      serious: false,
      source: SOURCES.returnOfFunds,
      text: `This price is only real if you stay enrolled and keep taking part in class until ${niceDate(date)}.`,
    });
  }
  for (const c of added) {
    warnings.push({
      serious: false,
      source: SOURCES.degreeCourses,
      text: `Check that ${c.name} counts toward your degree. If it does not, it does not count for federal aid.`,
    });
    warnings.push({
      serious: false,
      source: SOURCES.pellRecalculation,
      text: `You must actually attend ${c.name}, which starts ${niceDate(c.startDate)}. A class you never attend does not count for Pell.`,
    });
  }
  if (leavesW) {
    warnings.push({
      serious: false,
      source: school.source,
      text: `The add/drop period ended ${niceDate(school.addDropDeadline)}, so this leaves a "W" on your transcript.`,
    });
  }
  return warnings;
}

/** Fixed facts about "doing nothing", worked out once and compared with every option. */
interface Baseline {
  credits: number;
  pell: PellResult;
  loans: LoanResult;
  loanThisTerm: LoanPair;
}

/**
 * Prepares a function that prices any option for one student. The same input always gives
 * the same answer. Call `assertValid` first.
 */
export function createEvaluator(scenario: Scenario): (option: Option) => Outcome {
  const { student, school } = scenario;
  const byId = new Map<string, ClassInfo>([...student.classes, ...school.lateClasses].map((c) => [c.id, c]));
  const nameOf = (id: string): string => byId.get(id)?.name ?? id;
  const creditsOf = (classes: readonly ClassInfo[]): number => sum(classes.map((c) => c.credits));
  const thisTerm = student.earlierTerms.length;

  const pellFor = (credits: number): PellResult =>
    pellForTerm({ ...student.pell, credits, fullTimeCredits: school.fullTimeCredits, halfTimeCredits: school.halfTimeCredits, termsPerYear: school.termsPerYear });

  const loansFor = (credits: number, paid: LoanPair | null): LoanResult =>
    directLoanForYear({
      limit: student.loans.limit,
      requested: student.loans.requested,
      terms: [
        ...student.earlierTerms,
        { credits, disbursed: paid },
        ...student.laterTermCredits.map((c) => ({ credits: c, disbursed: null })),
      ],
      fullTimeCreditsPerTerm: school.fullTimeCredits,
      halfTimeCredits: school.halfTimeCredits,
      distribution: school.loanDistribution,
    });

  const credits = creditsOf(student.classes);
  const loans = loansFor(credits, student.loans.paidThisTerm);
  const baseline: Baseline = { credits, pell: pellFor(credits), loans, loanThisTerm: loans.byTerm[thisTerm] ?? NO_LOAN };

  /** Leaving every class: the only case where Return of Title IV Funds applies. */
  function withdrawal(date: IsoDate): { result: ReturnResult; loanKept: LoanPair } {
    const begun = student.classes.filter((c) => c.startDate <= date);
    // Classes never begun are taken out of Pell first (Handbook Vol. 7, Ch. 7).
    const pellCents = pellFor(creditsOf(begun)).amountCents;
    const other = student.otherFederalGrants;
    const paid = student.loans.paidThisTerm;
    const waiting = paid === null ? baseline.loanThisTerm : NO_LOAN;
    const result = returnOfFunds({
      withdrawalDate: date,
      begunClasses: begun.map((c) => ({ start: c.startDate, end: c.endDate })),
      breaks: school.breaks,
      disbursed: { ...(paid ?? NO_LOAN), pellCents: student.pell.paid ? pellCents : 0, otherGrantCents: other.paid ? other.amountCents : 0 },
      notYetDisbursed: { ...waiting, pellCents: student.pell.paid ? 0 : pellCents, otherGrantCents: other.paid ? 0 : other.amountCents },
      institutionalChargesCents: tuitionFor(school.tuition, baseline.credits) + student.otherSchoolChargesCents,
    });
    const keptOfPaid = loanTotal(paid ?? NO_LOAN) - result.schoolReturns.subsidizedCents - result.schoolReturns.unsubsidizedCents;
    const late = result.loansKeptCents - keptOfPaid;
    const lateSubsidized = Math.min(late, waiting.subsidizedCents);
    return {
      result,
      loanKept: {
        subsidizedCents: (paid ?? NO_LOAN).subsidizedCents - result.schoolReturns.subsidizedCents + lateSubsidized,
        unsubsidizedCents: (paid ?? NO_LOAN).unsubsidizedCents - result.schoolReturns.unsubsidizedCents + late - lateSubsidized,
      },
    };
  }

  return function evaluate(option: Option): Outcome {
    const { kind, date } = option;
    const changed = kind !== 'keep';
    const kept = student.classes.filter((c) => !option.dropIds.includes(c.id));
    const dropped = student.classes.filter((c) => option.dropIds.includes(c.id));
    const added = school.lateClasses.filter((c) => option.addIds.includes(c.id));
    const newCredits = creditsOf(kept) + creditsOf(added);
    const findings: Finding[] = [];
    const warnings: Warning[] = [];
    const askAidOffice: OpenQuestion[] = [];

    // Bucket 1: cash lost now.
    let federalGrantsCents = 0;
    let loanResult = baseline.loans;
    if (kind === 'withdraw') {
      const { result, loanKept } = withdrawal(date);
      federalGrantsCents = baseline.pell.amountCents + student.otherFederalGrants.amountCents - result.grantsKeptCents;
      loanResult = loansFor(0, loanKept);
      findings.push({ ...result, rule: 'returnOfFunds', amountCents: federalGrantsCents });
      if (loanTotal(student.loans.requested) > 0 && student.laterTermCredits.some((c) => c > 0)) {
        askAidOffice.push(openQuestion.loansAfterWithdrawal());
      }
    } else if (changed) {
      const pellOn = (day: IsoDate, joined: readonly ClassInfo[] = added): PellCredits =>
        pellCredits(
          [
            // A class not begun on the real date stays "never attended", whatever day is tried.
            ...student.classes.map((c) => ({ ...c, ...(dropped.includes(c) ? { droppedOn: c.startDate <= date ? day : date } : {}) })),
            ...joined.map((c) => ({ ...c, addedOn: day })),
          ],
          school.pell,
        );
      const pell = pellOn(date);
      if (pell.lockedOn === date && pellFor(pellOn(addDays(date, 1)).credits).amountCents !== pellFor(pell.credits).amountCents) {
        askAidOffice.push(openQuestion.censusDay(date));
      }
      const pellAfter = pellFor(pell.credits);
      const later = added.filter((c) => c.startDate > school.pell.censusDate);
      const [firstDay] = later.map((c) => c.startDate).sort();
      if (firstDay !== undefined) {
        // A class counts for Pell only once the student attends it (34 CFR 690.80(b)(2)(ii)).
        const ifNeverBegun = pellFor(pellOn(date, added.filter((c) => !later.includes(c))).credits);
        const atStake = pellAfter.amountCents - ifNeverBegun.amountCents;
        if (atStake > 0) askAidOffice.push(openQuestion.lateStartPell(joinNames(later.map((c) => c.name)), creditsOf(later), firstDay, school.pell.censusDate, atStake));
      }
      const change = pellChange(baseline.pell, pellAfter, pell.lockedOn, date);
      federalGrantsCents = change.amountCents;
      loanResult = loansFor(newCredits, student.loans.paidThisTerm);
      findings.push({ ...change, rule: 'pell' });
    }

    const scholarships = changed ? student.scholarships.map((s) => scholarshipLoss(s, newCredits, date)) : [];
    const scholarshipsCents = sum(scholarships.map((s) => s.amountCents));
    const scholarshipNextCents = sum(scholarships.map((s) => s.nextTermCents));
    findings.push(...scholarships.map((s) => ({ ...s, rule: 'scholarship' as const })));

    let tuitionBillCents = 0;
    if (changed) {
      const bill = tuitionChange({
        plan: school.tuition,
        schedule: school.refundSchedule,
        date,
        creditsBefore: baseline.credits,
        creditsDropped: creditsOf(dropped),
        creditsAdded: creditsOf(added),
        source: school.source,
      });
      tuitionBillCents = bill.amountCents;
      findings.push({ ...bill, rule: 'tuition' });
      const newBill = tuitionFor(school.tuition, newCredits);
      if (kind === 'swap' && refundPercent(school.refundSchedule, date) < 100 && tuitionFor(school.tuition, baseline.credits + creditsOf(added)) !== newBill) {
        askAidOffice.push(openQuestion.swapRefund(tuitionBillCents - (newBill - tuitionFor(school.tuition, baseline.credits))));
      }
    }
    const cashTotal = federalGrantsCents + scholarshipsCents + tuitionBillCents;

    // Bucket 2: loan access lost. Shown, but never added to the cost.
    const loanAccessLostCents = baseline.loans.amountCents - loanResult.amountCents;
    if (changed && loanTotal(student.loans.requested) > 0) {
      findings.push({ ...loanResult, rule: 'directLoan', amountCents: loanAccessLostCents });
    }

    // Bucket 3: future risk.
    const passed = [...kept, ...added].filter((c) => c.expectedGradePoints > 0);
    const creditsShort = Math.max(0, baseline.credits - creditsOf(passed));
    const repeatCreditsCents = creditsShort * school.repeatCreditCents;
    if (creditsShort > 0) {
      findings.push({
        rule: 'repeatCredits',
        amountCents: repeatCreditsCents,
        reason: `You could finish this term ${creditsShort} credits short of your plan. Taking them later would cost about ${usd(repeatCreditsCents)} at today's price.`,
        assumption: repeatAssumption([...kept, ...added].filter((c) => c.expectedGradePoints === 0).map((c) => c.name), creditsShort),
        source: school.source,
      });
    }

    const graded = (c: ClassInfo): SapClass => ({ credits: c.credits, gradePoints: c.expectedGradePoints, withdrawn: false });
    const leavesW = dropped.length > 0 && date > school.addDropDeadline;
    const sap = projectSap(
      student.record,
      [
        ...[...kept, ...added].map(graded),
        ...(leavesW ? dropped.map((c) => ({ credits: c.credits, gradePoints: 0, withdrawn: true })) : []),
      ],
      student.programCredits,
      school.sap,
    );
    findings.push({ ...sap, rule: 'sap' });
    const hasWarningTerm = school.sap.givesWarningTerm && !student.onAidWarning;
    let sapAidCents = 0;
    if (!sap.meets) {
      if (school.sap.checksAfterThisTerm && !hasWarningTerm) {
        sapAidCents = pellFor(student.nextTermCredits).amountCents;
        findings.push({
          rule: 'sapAid',
          amountCents: sapAidCents,
          reason: `Without satisfactory progress, next term's federal aid stops. That puts ${usd(sapAidCents)} of Pell at risk, plus any federal loans. An appeal may be possible.`,
          assumption: 'Assumes your grades come out the way you guessed, and that no appeal is accepted.',
          source: SOURCES.sap,
        });
        if (sapAidCents > 0 && student.laterTermCredits.length === 0) askAidOffice.push(openQuestion.nextYearPell());
      }
      warnings.push({
        serious: true,
        source: SOURCES.sap,
        text: !school.sap.checksAfterThisTerm
          ? 'Your academic progress falls below the minimum. The school does not check this term, but it will at the next check.'
          : hasWarningTerm
            ? 'Your academic progress falls below the minimum. You would get one warning term with aid, and must recover in it.'
            : 'Your academic progress falls below the minimum, so federal grants and loans can stop next term.',
      });
    }
    if (scholarshipNextCents > 0) {
      const source = scholarships.find((s) => s.nextTermCents > 0)?.source ?? school.source;
      findings.push({
        rule: 'scholarshipNextTerm',
        amountCents: scholarshipNextCents,
        reason: `Scholarship money of ${usd(scholarshipNextCents)} could stop next term.`,
        assumption: `Assumes ${joinNames(scholarships.flatMap((s, i) => (s.nextTermCents > 0 ? [student.scholarships[i]?.name ?? 'the scholarship'] : [])))} would have been renewed, and that the credit rule is applied with no exception.`,
        source,
      });
    }
    const nextTermAidCents = sapAidCents + scholarshipNextCents;
    const futureTotal = repeatCreditsCents + nextTermAidCents;

    warnings.push(...scheduleWarnings(scenario, option, { kept, added, creditsBefore: baseline.credits, creditsAfter: newCredits, leavesW }));

    const loanThisTerm = loanTotal(loanResult.byTerm[thisTerm] ?? NO_LOAN);
    return {
      option,
      title: titleOf(option, nameOf),
      credits: newCredits,
      cashLost: { federalGrantsCents, scholarshipsCents, tuitionBillCents, totalCents: cashTotal },
      loanAccessLostCents,
      futureRisk: { repeatCreditsCents, nextTermAidCents, totalCents: futureTotal, sap },
      totalCostCents: cashTotal + futureTotal,
      cashNeededCents: Math.max(0, cashTotal + loanTotal(baseline.loanThisTerm) - loanThisTerm),
      findings,
      warnings,
      askAidOffice,
    };
  };
}
