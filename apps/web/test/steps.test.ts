import { FICTIONAL_STUDENTS, listOptions } from '@before-you-drop/engine';
import { describe, expect, it } from 'vitest';
import { readOption, stepFor } from '../src/lib/steps.ts';

const { maya } = FICTIONAL_STUDENTS;

describe('what the portal does with a chosen option', () => {
  it('does it today, plans it for later, or changes nothing', () => {
    const option = { kind: 'drop' as const, date: '2026-09-10', dropIds: ['chem'], addIds: [] };
    expect(stepFor(option, '2026-09-10')).toEqual({ done: { dropIds: ['chem'], addIds: [] }, planned: null });
    expect(stepFor({ ...option, date: '2026-09-15' }, '2026-09-10')).toMatchObject({ done: { dropIds: [] }, planned: { date: '2026-09-15' } });
    expect(stepFor({ ...option, kind: 'keep', dropIds: [] }, '2026-09-10')).toMatchObject({ planned: null });
  });
  it('accepts only options the school allows', () => {
    const [keep] = listOptions(maya);
    expect(readOption(JSON.stringify(keep), maya)).toEqual(keep);
    for (const bad of [keep, 'nonsense', JSON.stringify({ ...keep, date: '1999-01-01' })]) expect(readOption(bad, maya)).toBeNull();
  });
});
