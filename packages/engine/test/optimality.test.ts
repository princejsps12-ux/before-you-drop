import { describe, expect, it } from 'vitest';
import { toDay } from '../src/dates.ts';
import { createEvaluator } from '../src/evaluate.ts';
import { brokenLimits, compareOutcomes, listOptions, solve } from '../src/solver.ts';
import { FICTIONAL_STUDENTS } from '../src/students.ts';
import type { Scenario } from '../src/scenario.ts';
import { optionKey, oraclePrices } from './oracle.ts';
import { randomScenario } from './randomScenario.ts';

/** Engine and oracle round at different moments, so allow two cents. */
const CENTS = 2;
const RANDOM_CASES = 400;

function check(scenario: Scenario): void {
  const oracle = oraclePrices(scenario);
  const evaluate = createEvaluator(scenario);
  const allowed = listOptions(scenario).map(evaluate).filter((o) => brokenLimits(scenario, o).length === 0);

  // 1. Both calculators list exactly the same options, at the same prices.
  const engine = new Map(allowed.map((o) => [`${optionKey(o.option.dropIds, o.option.addIds)}@${toDay(o.option.date)}`, o.totalCostCents]));
  expect(engine.size).toBe(oracle.length);
  for (const { key, day, cents } of oracle) {
    const mine = engine.get(`${key}@${day}`);
    if (mine === undefined || Math.abs(mine - cents) > CENTS) {
      expect.fail(`${scenario.student.name}: ${key} on day ${day - toDay(scenario.student.today)}: engine ${mine}, oracle ${cents}`);
    }
  }

  // 2. Nothing beats the solver's answer.
  const { best } = solve(scenario);
  if (oracle.length === 0) {
    expect(best).toBeNull();
    return;
  }
  const cheapest = Math.min(...oracle.map((o) => o.cents));
  expect(Math.abs((best?.outcome.totalCostCents ?? Infinity) - cheapest)).toBeLessThanOrEqual(CENTS);
  for (const other of allowed) if (best) expect(compareOutcomes(best.outcome, other)).toBeLessThanOrEqual(0);
}

describe('no option beats the solver', () => {
  it.each(Object.entries(FICTIONAL_STUDENTS))('for %s, checked by a separate calculator', (_, scenario) => {
    check(scenario);
  });
  it(`for ${RANDOM_CASES} random students`, () => {
    for (let seed = 1; seed <= RANDOM_CASES; seed++) check(randomScenario(seed));
  }, 60_000);
});
