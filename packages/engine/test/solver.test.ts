import { describe, expect, it } from 'vitest';
import { createEvaluator, joinNames, type Option } from '../src/evaluate.ts';
import { dollars } from '../src/money.ts';
import type { Scenario, StudentLimits } from '../src/scenario.ts';
import { brokenLimits, listOptions, solve } from '../src/solver.ts';
import { FICTIONAL_STUDENTS } from '../src/students.ts';

const { maya, jordan, sam } = FICTIONAL_STUDENTS;
const withLimits = (scenario: Scenario, limits: StudentLimits): Scenario => ({ ...scenario, student: { ...scenario.student, limits } });
const drop = (date: string, ...dropIds: string[]): Option => ({ kind: 'drop', date, dropIds, addIds: [] });

describe('Maya: a drop before the census date', () => {
  const solution = solve(maya);
  it('prices the first idea line by line', () => {
    expect(solution.idea?.outcome).toMatchObject({
      credits: 9,
      // Pell: $3,697.50 at 100% becomes $2,773.13 at 75%.
      cashLost: { federalGrantsCents: 924_37, scholarshipsCents: dollars(600), tuitionBillCents: -dollars(240), totalCents: 1_284_37 },
      futureRisk: { repeatCreditsCents: dollars(480), nextTermAidCents: dollars(600) },
      totalCostCents: 2_364_37,
      loanAccessLostCents: dollars(780),
    });
  });
  it('finds the late-start swap', () => {
    expect(solution.best?.outcome).toMatchObject({ option: { kind: 'swap', dropIds: ['chem'], addIds: ['psych'] }, totalCostCents: dollars(240), loanAccessLostCents: 0 });
  });
  it('shows the price of dropping falling the day after the census date', () => {
    const windows = solution.ranked.find((r) => r.outcome.title === 'Drop Chemistry')?.windows;
    expect(windows).toEqual([
      { from: '2026-09-10', through: '2026-09-14', totalCostCents: 2_364_37, loanAccessLostCents: dollars(780) },
      { from: '2026-09-15', through: '2026-09-18', totalCostCents: dollars(240), loanAccessLostCents: dollars(780) },
      { from: '2026-09-19', through: '2026-11-06', totalCostCents: dollars(480), loanAccessLostCents: dollars(780) },
    ]);
  });
});

describe('Jordan: the census date protects Pell but not loans', () => {
  it('loses no Pell, loses loan access, and the loss is not in the total', () => {
    const { best } = solve(jordan);
    expect(best?.outcome).toMatchObject({
      title: 'Drop Calculus',
      cashLost: { totalCents: 0 },
      loanAccessLostCents: dollars(780),
      totalCostCents: dollars(1720),
    });
  });
});

describe('Sam: Return of Title IV Funds only when every class is left', () => {
  const evaluate = createEvaluator(sam);
  const rules = (option: Option) => evaluate(option).findings.map((f) => f.rule);
  it('uses the rule for a full withdrawal and never for a partial drop', () => {
    expect(rules({ kind: 'withdraw', date: '2027-03-22', dropIds: ['nursing', 'anatomy', 'ethics'], addIds: [] })).toContain('returnOfFunds');
    expect(rules(drop('2027-03-22', 'nursing', 'anatomy'))).not.toContain('returnOfFunds');
  });
  it('costs grants through Mar 31 and none from Apr 1, the day after the 60% point', () => {
    const lost = (date: string) =>
      evaluate({ kind: 'withdraw', date, dropIds: ['nursing', 'anatomy', 'ethics'], addIds: [] }).cashLost.federalGrantsCents;
    // 65 of 109 days is 59.6%. 66 of 109 is 60.6%.
    expect(lost('2027-03-31')).toBeGreaterThan(0);
    expect(lost('2027-04-01')).toBe(0);
  });
  it('keeping one class beats leaving all of them', () => {
    expect(solve(sam).best?.outcome.title).toBe('Drop Nursing Basics and Anatomy');
  });
});

describe('options', () => {
  it('cover keep, every group of classes, swaps and full withdrawal, on every allowed day', () => {
    const options = listOptions(maya);
    const days = (kind: string) => new Set(options.filter((o) => o.kind === kind).map((o) => o.date));
    expect(options.filter((o) => o.kind === 'keep')).toHaveLength(1);
    expect(days('drop').size).toBe(58); // Sep 10 to Nov 6
    expect(days('swap').size).toBe(37); // Sep 10 to Oct 16, the last day to join
    expect(days('withdraw').size).toBe(72); // Sep 10 to Nov 20
    expect(options).toHaveLength(1 + 14 * 58 + 14 * 37 + 72);
    expect(solve(maya).optionsChecked).toBe(options.length);
  });
  it('add up: total = cash lost now + future risk, and loans are never inside', () => {
    for (const scenario of Object.values(FICTIONAL_STUDENTS)) {
      for (const { outcome: o } of solve(scenario).ranked) {
        const { federalGrantsCents, scholarshipsCents, tuitionBillCents, totalCents } = o.cashLost;
        expect(totalCents).toBe(federalGrantsCents + scholarshipsCents + tuitionBillCents);
        expect(o.totalCostCents).toBe(totalCents + o.futureRisk.repeatCreditsCents + o.futureRisk.nextTermAidCents);
      }
    }
  });
  it('give a reason and a source for every finding', () => {
    for (const scenario of Object.values(FICTIONAL_STUDENTS)) {
      for (const { outcome, why } of solve(scenario).ranked) {
        expect(why).toMatch(/^(Won|Lost)/);
        for (const f of [...outcome.findings.map((x) => ({ text: x.reason, source: x.source })), ...outcome.warnings]) {
          expect(f.text.length).toBeGreaterThan(20);
          expect(f.source.url).toMatch(/^https:\/\//);
        }
      }
    }
  });
  it('are repeatable: the same student always gets the same answer', () => {
    expect(solve(jordan)).toEqual(solve(structuredClone(jordan)));
  });
});

describe('loans not paid yet', () => {
  it('count as cash to find this term, but not as cost', () => {
    const unpaid: Scenario = { ...jordan, student: { ...jordan.student, loans: { ...jordan.student.loans, paidThisTerm: null } } };
    const outcome = createEvaluator(unpaid)(drop('2026-10-05', 'calculus', 'history', 'biology'));
    // 3 credits is below half-time, so this term's $3,250 loan never arrives.
    expect(outcome.cashNeededCents).toBe(dollars(3250));
    expect(outcome.cashLost.totalCents).toBe(0);
    expect(outcome.warnings.some((w) => w.text.includes('grace period'))).toBe(true);
  });
  it('are partly kept after a full withdrawal, up to the share earned', () => {
    const unpaid: Scenario = { ...jordan, student: { ...jordan.student, limits: {}, loans: { ...jordan.student.loans, paidThisTerm: null } } };
    const ids = jordan.student.classes.map((c) => c.id);
    const outcome = createEvaluator(unpaid)({ kind: 'withdraw', date: '2026-10-05', dropIds: ids, addIds: [] });
    // 43 of 103 days = 41.7%. Earned $2,230.95 of $5,350; Pell already paid $2,100, so $130.95 of loan is still due.
    expect(outcome.cashLost.federalGrantsCents).toBe(0);
    expect(outcome.cashNeededCents).toBe(dollars(3250) - 130_95);
  });
});

describe('student limits', () => {
  const best = (scenario: Scenario, limits: StudentLimits) => solve(withLimits(scenario, limits)).best?.outcome;
  it('remove options instead of ranking them lower', () => {
    const solution = solve(withLimits(maya, { minCredits: 12 }));
    expect(solution.ranked.every((r) => r.outcome.credits >= 12)).toBe(true);
    expect(solution.rejected.find((r) => r.title === 'Drop Chemistry')?.why).toContain('at least 12 credits');
  });
  it('handle every kind of limit', () => {
    const evaluate = createEvaluator(maya);
    const today = evaluate(drop('2026-09-10', 'chem'));
    const broken = (limits: StudentLimits) => brokenLimits(withLimits(maya, limits), today);
    expect(broken({})).toEqual([]);
    expect(broken({ maxCashNeededCents: 1_284_37 })).toEqual([]);
    expect(broken({ maxCashNeededCents: 1_284_36 })[0]).toContain('find $1,284.37');
    expect(broken({ maxLoanAccessLostCents: dollars(779) })[0]).toContain('$780 of loan access');
    expect(broken({ mustKeep: ['chem'] })[0]).toContain('keep Chemistry');
    expect(broken({ cannotContinue: ['english', 'algebra'] })[0]).toContain('English and Algebra');
    expect(best(maya, { noFullWithdrawal: true })?.option.kind).toBe('swap');
  });
  it('can require satisfactory progress', () => {
    const keep = solve(withLimits(jordan, { mustKeepSap: true })).rejected.find((r) => r.title === 'Keep every class');
    expect(keep?.why).toContain('academic progress');
  });
  it('apply per date: with a cash limit Maya can still drop after the census date', () => {
    const ranked = solve(withLimits(maya, { maxCashNeededCents: dollars(100) })).ranked;
    expect(ranked.find((r) => r.outcome.title === 'Drop Chemistry')?.windows[0]?.from).toBe('2026-09-15');
  });
  it('can leave nothing, and says so', () => {
    const solution = solve(withLimits(maya, { mustKeep: ['chem'], cannotContinue: ['chem'] }));
    expect(solution.best).toBeNull();
    expect(solution.ranked).toEqual([]);
    expect(solution.rejected.length).toBeGreaterThan(0);
  });
});

describe('special cases', () => {
  it('says when the deadline for the first idea has passed', () => {
    const late: Scenario = { ...maya, student: { ...maya.student, today: '2026-11-10' } };
    const solution = solve(late);
    expect(solution.idea?.brokenLimits).toEqual(["the school's deadline has passed"]);
    expect(solution.ranked.map((r) => r.outcome.option.kind).sort()).toEqual(['keep', 'withdraw']);
  });
  it('works when the student named no idea', () => {
    expect(solve({ ...maya, student: { ...maya.student, thinkingOfDropping: [] } }).idea).toBeNull();
  });
  it('asks for written confirmation when only a later class is left', () => {
    const [chem] = maya.student.classes;
    const [psych] = maya.school.lateClasses;
    if (!chem || !psych) throw new Error('demo data changed');
    const twoClasses: Scenario = { school: { ...maya.school, lateClasses: [] }, student: { ...maya.student, classes: [chem, psych] } };
    const outcome = createEvaluator(twoClasses)(drop('2026-09-10', 'chem'));
    expect(outcome.warnings.some((w) => w.text.includes('written confirmation'))).toBe(true);
  });
  it('a warning term removes the dollar risk but keeps the warning', () => {
    const failing: Scenario = { ...maya, student: { ...maya.student, record: { ...maya.student.record, gpa: 1.5 } } };
    const evaluate = (s: Scenario) => createEvaluator(s)({ kind: 'keep', date: '2026-09-10', dropIds: [], addIds: [] });
    expect(evaluate(failing).futureRisk.nextTermAidCents).toBe(0);
    expect(evaluate(failing).warnings[0]?.text).toContain('one warning term');
    const second = { ...failing, student: { ...failing.student, onAidWarning: true } };
    expect(evaluate(second).futureRisk.nextTermAidCents).toBe(3_697_50);
    const noCheck = { ...failing, school: { ...failing.school, sap: { ...failing.school.sap, givesWarningTerm: false, checksAfterThisTerm: false } } };
    expect(evaluate(noCheck).futureRisk.nextTermAidCents).toBe(0);
    expect(evaluate(noCheck).warnings[0]?.text).toContain('next check');
  });
  it('joins names the way people write them', () => {
    expect([[], ['A'], ['A', 'B'], ['A', 'B', 'C']].map(joinNames)).toEqual(['', 'A', 'A and B', 'A, B and C']);
  });
});
