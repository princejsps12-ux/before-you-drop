import { FICTIONAL_STUDENTS, solve, type Scenario } from '@before-you-drop/engine';
import { describe, expect, it } from 'vitest';
import { cost, headingFor, viewForDrop, viewOf } from '../src/view.ts';

const { nina, maya, jordan, sam } = FICTIONAL_STUDENTS;

describe('panel text', () => {
  it('splits the cost into cash now and risk later, and shows the assumptions', () => {
    const v = viewForDrop(nina, 'chem');
    expect(v).toMatchObject({ what: 'Chemistry', total: '$2,515', cashCents: 1285_00, riskCents: 1230_00, bestIs: 'other' });
    expect(v.risks).toHaveLength(2);
    expect(v.best).toMatchObject({ heading: 'Swap Chemistry for Psychology (late start) today', total: '$240', saving: 'About $2,275 less than your first idea' });
  });
  it('keeps loans out of the total', () => {
    expect(viewForDrop(jordan, 'calculus').loans).toContain('$780 less');
    expect(viewForDrop(sam, 'nursing').loans).toBe('');
  });
  it('gives every reason a source, and separates what does not change', () => {
    const v = viewForDrop(maya, 'chem');
    expect(v.reasons.length).toBeGreaterThan(2);
    for (const r of [...v.reasons, ...v.unchanged]) expect(r.source.url).toMatch(/^https:/);
    expect(v.unchanged.every((r) => r.amount === '')).toBe(true);
  });
  it('shows an unverified rule once, even when it affects both options', () => {
    expect(viewForDrop(maya, 'chem').questions.map((q) => q.id)).toEqual(['lateStartPell', 'swapRefund']);
    const census: Scenario = { ...maya, student: { ...maya.student, today: '2026-09-14' } };
    expect(viewForDrop(census, 'chem').questions.map((q) => q.id)).toEqual(['censusDay', 'lateStartPell', 'swapRefund']);
  });
  it('says when the first idea is already the best', () => {
    expect(viewForDrop(jordan, 'calculus').bestIs).toBe('same');
  });
  it('says when nothing fits', () => {
    const stuck: Scenario = { ...maya, student: { ...maya.student, limits: { mustKeep: ['chem'], cannotContinue: ['chem'] } } };
    expect(viewForDrop(stuck, 'chem')).toMatchObject({ bestIs: 'none', best: null });
    expect(viewForDrop(stuck, 'chem').problem).toContain('does not fit your limits');
  });
  it('adds the clicked class to what was already named', () => {
    expect(viewForDrop(maya, 'english').what).toBe('Chemistry and English');
  });
  it('says "wait" when the best date is later', () => {
    const later = solve(maya).ranked.find((r) => r.outcome.title === 'Drop Chemistry');
    expect(later && headingFor(later.outcome, maya.student.today)).toBe('Wait until Sep 15, 2026, then drop Chemistry');
  });
  it('shows money back as money back', () => {
    expect([cost(-240_00), cost(0), cost(5_00)]).toEqual(['$240 back', '$0', '$5']);
  });
  it('needs a class', () => {
    const none = { ...maya, student: { ...maya.student, thinkingOfDropping: [] } };
    expect(() => viewOf(none, solve(none))).toThrow('No class was named');
  });
});
