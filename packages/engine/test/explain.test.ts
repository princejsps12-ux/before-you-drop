import { describe, expect, it } from 'vitest';
import { createEvaluator, type Option, type Outcome } from '../src/evaluate.ts';
import { plainReason, riskFindings, whyLaterIsCheaper } from '../src/explain.ts';
import { dollars } from '../src/money.ts';
import type { Scenario } from '../src/scenario.ts';
import { solve } from '../src/solver.ts';
import { FICTIONAL_STUDENTS } from '../src/students.ts';

const { nina, maya, jordan, sam } = FICTIONAL_STUDENTS;
const drop = (date: string, ...dropIds: string[]): Option => ({ kind: 'drop', date, dropIds, addIds: [] });
const amounts = (o: Outcome) => o.findings.filter((f) => f.amountCents !== 0).map((f) => [f.rule, f.amountCents]);

describe('Maya, traced line by line', () => {
  const evaluate = createEvaluator(maya);
  const today = evaluate(drop('2026-09-10', 'chem'));
  const later = evaluate(drop('2026-09-15', 'chem'));
  const keep = evaluate({ kind: 'keep', date: '2026-09-10', dropIds: [], addIds: [] });

  it('today: $1,080 at risk = 3 credits x $160, plus $600 because the award check on Sep 14 is still ahead', () => {
    expect(amounts(today)).toEqual([
      ['pell', 924_37],
      ['scholarship', dollars(600)],
      ['tuition', -dollars(240)],
      ['directLoan', dollars(780)],
      ['repeatCredits', dollars(480)],
      ['scholarshipNextTerm', dollars(600)],
    ]);
    expect(today.futureRisk.totalCents).toBe(dollars(1080));
  });
  it('Sep 15: only the $480 is left, and cash is -$240 because half of 3 x $160 comes back', () => {
    expect(amounts(later)).toEqual([
      ['tuition', -dollars(240)],
      ['directLoan', dollars(780)],
      ['repeatCredits', dollars(480)],
    ]);
    expect(later.cashLost.totalCents).toBe(-dollars(240));
    expect(plainReason(later)).toBe('Now: you lose no aid and get $240 of tuition back. At risk later, not certain: $480 to take credits again.');
  });
  it('keeping every class: $480 only because she expects to fail Chemistry', () => {
    expect(amounts(keep)).toEqual([['repeatCredits', dollars(480)]]);
    expect(keep.cashLost.totalCents).toBe(0);
    expect(riskFindings(keep)[0]?.assumption).toContain('Assumes you fail Chemistry, the grade you guessed');
    const passes = { ...maya, student: { ...maya.student, classes: maya.student.classes.map((c) => ({ ...c, expectedGradePoints: 2 })) } };
    expect(createEvaluator(passes)({ kind: 'keep', date: '2026-09-10', dropIds: [], addIds: [] }).totalCostCents).toBe(0);
  });
  it('names the two checks that make Sep 15 cheaper', () => {
    const why = whyLaterIsCheaper(today, later).join(' ');
    expect(why).toContain('locked your credits on its census date, Sep 14, 2026');
    expect(why).toContain('credits were checked on Sep 14, 2026');
  });
});

describe('future risk', () => {
  it('always carries its assumption, and the parts add up to the total', () => {
    for (const scenario of Object.values(FICTIONAL_STUDENTS)) {
      const solution = solve(scenario);
      for (const o of [...solution.ranked.map((r) => r.outcome), ...(solution.idea ? [solution.idea.outcome] : [])]) {
        const risks = riskFindings(o);
        expect(risks.reduce((n, f) => n + f.amountCents, 0)).toBe(o.futureRisk.totalCents);
        for (const f of risks) expect(f.assumption).toMatch(/^Assumes /);
        if (o.futureRisk.totalCents > 0) expect(plainReason(o)).toContain('not certain');
      }
    }
  });
});

describe('Nina: one option is clearly better', () => {
  const { best, ranked, idea } = solve(nina);
  it('has the same school and rules as Maya', () => {
    expect(nina.school).toBe(maya.school);
  });
  it('beats every other option by at least $1,500, with no tie', () => {
    expect(best?.outcome).toMatchObject({ title: 'Swap Chemistry for Psychology (late start)', totalCostCents: dollars(240), loanAccessLostCents: 0 });
    expect(ranked[1]?.extraCents).toBeGreaterThanOrEqual(dollars(1500));
  });
  it('is not solved by waiting, because her award checks credits at the end of the term', () => {
    expect(idea?.outcome.totalCostCents).toBe(dollars(2515));
    expect(idea?.ranked?.outcome.totalCostCents).toBe(dollars(1740));
  });
  it('keeping every class risks a whole term of Pell, because she is already on a warning', () => {
    expect(ranked.find((r) => r.outcome.option.kind === 'keep')?.outcome.futureRisk).toMatchObject({ nextTermAidCents: dollars(3100), repeatCreditsCents: dollars(480) });
  });
});

describe('the five points to ask the aid office', () => {
  const asks = (s: Scenario, option: Option) => createEvaluator(s)(option).askAidOffice.map((q) => q.id);
  const everything = (s: Scenario, date: string): Option => ({ kind: 'withdraw', date, dropIds: s.student.classes.map((c) => c.id), addIds: [] });

  it('loans after leaving every class: only with a later term this year and a loan', () => {
    expect(asks(maya, everything(maya, '2026-09-15'))).toEqual(['loansAfterWithdrawal']);
    expect(asks(sam, everything(sam, '2027-03-22'))).toEqual([]);
  });
  it('census day: only on the day itself, and only when it changes Pell', () => {
    expect(asks(maya, drop('2026-09-13', 'chem'))).toEqual([]);
    expect(asks(maya, drop('2026-09-14', 'chem'))).toEqual(['censusDay']);
    expect(asks(maya, drop('2026-09-15', 'chem'))).toEqual([]);
    const noPell = { ...maya, student: { ...maya.student, pell: { scheduledAwardCents: 0, paid: true } } };
    expect(asks(noPell, drop('2026-09-14', 'chem'))).toEqual([]);
  });
  it('swap refund: only when part of the old class is not refunded', () => {
    const swap = (date: string): Option => ({ kind: 'swap', date, dropIds: ['chem'], addIds: ['psych'] });
    expect(asks(maya, swap('2026-09-04'))).not.toContain('swapRefund');
    expect(asks(maya, swap('2026-09-10'))).toContain('swapRefund');
    expect(createEvaluator(maya)(swap('2026-09-10')).askAidOffice.find((q) => q.id === 'swapRefund')?.question).toContain('$240');
    const flat: Scenario = { ...maya, school: { ...maya.school, tuition: { kind: 'flat', flatCents: dollars(5200), minCredits: 9, maxCredits: 18, perCreditCents: dollars(430) } } };
    expect(asks(flat, swap('2026-09-10'))).not.toContain('swapRefund');
  });
  it('late-start Pell: Nina keeps $775 only if she starts Psychology, which begins after the census date', () => {
    const swap = (s: Scenario, date: string) => createEvaluator(s)({ kind: 'swap', date, dropIds: ['chem'], addIds: ['psych'] });
    const today = swap(nina, '2026-09-10');
    expect(today.cashLost.federalGrantsCents).toBe(0);
    const question = today.askAidOffice.find((q) => q.id === 'lateStartPell');
    expect(question?.question).toContain('attend from Oct 19, 2026, do those 3 credits count');
    expect(question?.assumed).toContain('you lose $775 more of Pell');
    // After the census date Chemistry is locked in, so Pell no longer rests on Psychology.
    expect(asks(nina, { kind: 'swap', date: '2026-09-15', dropIds: ['chem'], addIds: ['psych'] })).not.toContain('lateStartPell');
    const neverRecalculates = { ...nina, school: { ...nina.school, pell: { ...nina.school.pell, recalculates: false } } };
    expect(asks(neverRecalculates, { kind: 'swap', date: '2026-09-10', dropIds: ['chem'], addIds: ['psych'] })).not.toContain('lateStartPell');
  });
  it('late-start Pell: a school with one census date is asked only about a class joined by then', () => {
    const oneDate: Scenario = { ...nina, school: { ...nina.school, lateClasses: nina.school.lateClasses.map(({ censusDate: _own, ...c }) => c) } };
    const swap = (date: string): Option => ({ kind: 'swap', date, dropIds: ['chem'], addIds: ['psych'] });
    expect(asks(oneDate, swap('2026-09-13'))).toContain('lateStartPell');
    expect(asks(oneDate, swap('2026-09-15'))).not.toContain('lateStartPell');
  });
  it("next year's Pell: only when next term is in a new year and aid is at risk", () => {
    const keep: Option = { kind: 'keep', date: '2026-10-05', dropIds: [], addIds: [] };
    expect(asks(jordan, keep)).toEqual([]);
    expect(asks({ ...jordan, student: { ...jordan.student, earlierTerms: [{ credits: 12, disbursed: null }], laterTermCredits: [] } }, keep)).toEqual(['nextYearPell']);
  });
});

describe('an idea that also adds a class', () => {
  const swapping: Scenario = { ...maya, student: { ...maya.student, thinkingOfDropping: ['chem', 'english'], thinkingOfAdding: ['psych'] } };
  it('is priced as a swap', () => {
    expect(solve(swapping).idea).toMatchObject({ brokenLimits: [], outcome: { option: { kind: 'swap' }, credits: 9 } });
  });
  it('is priced as a full withdrawal when nothing already running is left', () => {
    const all = { ...swapping, student: { ...swapping.student, thinkingOfDropping: maya.student.classes.map((c) => c.id) } };
    expect(solve(all).idea?.outcome.option).toMatchObject({ kind: 'withdraw', addIds: [] });
  });
  it('must name a class the school offers', () => {
    expect(() => solve({ ...swapping, student: { ...swapping.student, thinkingOfAdding: ['golf'] } })).toThrow(/not offered/);
  });
});
