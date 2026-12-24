import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { formatSolution } from '../src/format.ts';
import type { Scenario } from '../src/scenario.ts';
import { solve } from '../src/solver.ts';
import { FICTIONAL_STUDENTS } from '../src/students.ts';

const { maya, jordan, sam } = FICTIONAL_STUDENTS;
const print = (s: Scenario, show = 6) => formatSolution(s, solve(s), { show });

describe('printed report', () => {
  it('labels fictional students and keeps loans out of the total', () => {
    const text = print(maya);
    expect(text).toContain('[FICTIONAL STUDENT]');
    expect(text).toContain('Loan access lost (not in the total)');
    expect(text).toContain('You save $2,124.37');
    expect(text).toContain('not financial advice');
  });
  it('puts the cheaper date next to the first idea', () => {
    expect(print(maya).replace(/\s+/g, ' ')).toContain('the same step on Sep 15, 2026 costs $240. Waiting saves $2,124.37.');
    expect(print(sam).replace(/\s+/g, ' ')).toContain('Waiting saves $787.32. This is only true if you really keep attending');
    expect(print(jordan)).not.toContain('The date matters');
  });
  it('warns when the cheapest option still cuts borrowing', () => {
    expect(print(jordan)).toContain('you can borrow $780 less this year');
    expect(print(jordan)).toContain('already has the lowest total cost');
  });
  it('shortens long date lists and hides extra rows unless asked', () => {
    expect(print(sam)).toContain('more times');
    expect(print(maya)).toContain('more with --all');
    expect(print(maya, Infinity)).not.toContain('--all');
  });
  it('explains when no option fits, and why the idea is not possible', () => {
    const stuck = { ...maya, student: { ...maya.student, limits: { mustKeep: ['chem'], cannotContinue: ['chem'] } } };
    expect(print(stuck)).toContain('NO OPTION FITS YOUR LIMITS');
    expect(print(stuck)).toContain('Not possible within your limits');
  });
  it('keeps every line readable, apart from links', () => {
    const long = print(maya, Infinity).split('\n').filter((l) => l.length > 106 && !/https?:|Handbook/.test(l));
    expect(long).toEqual([]);
  });
});

describe('command', () => {
  const bin = fileURLToPath(new URL('../bin/options.ts', import.meta.url));
  const run = (...args: string[]) => execFileSync(process.execPath, [bin, ...args], { encoding: 'utf8', stdio: 'pipe' });
  it('prints a student, JSON and help', () => {
    expect(run('Maya')).toContain('BEST OPTION: Swap Chemistry');
    expect(JSON.parse(run('sam', '--json'))).toMatchObject({ best: { rank: 1 } });
    expect(run()).toContain('Usage');
  });
  it('can pretend it is another day', () => {
    expect(run('maya', '--today', '2026-09-15')).toContain('TOTAL COST (1 + 2)                                    $240');
    expect(() => run('maya', '--today', '2026-02-30')).toThrow(/Not a real YYYY-MM-DD date/);
  });
  it('fails clearly for an unknown student', () => {
    expect(() => run('nobody')).toThrow(/Unknown student "nobody"/);
    expect(() => run('constructor')).toThrow(/Unknown student/);
  });
});
