import { createEvaluator, ideaOption, type Scenario } from '@before-you-drop/engine';
import type { Borrowing } from '@before-you-drop/panel';
import { changeFor, type DebtAnswer, type DebtProfile, type DebtRequest } from './debt.ts';

const DOWN: DebtAnswer = { status: 'unavailable', message: 'We could not reach the debt service, so there is no debt estimate right now. Everything else on this page still works.' };

/** Asks our own server, which asks GradBuddy. It never throws. */
export async function askDebt(request: DebtRequest, signal: AbortSignal): Promise<DebtAnswer> {
  try {
    const response = await fetch('/api/debt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(request), signal });
    const body = (await response.json()) as Partial<DebtAnswer>;
    return typeof body.status === 'string' ? (body as DebtAnswer) : DOWN;
  } catch {
    return DOWN;
  }
}

/** What borrowing the cash lost now would add to the total paid back. null = nothing to show. */
export async function borrowingFor(scenario: Scenario, classId: string, profile: DebtProfile, signal: AbortSignal): Promise<Borrowing | null> {
  const option = ideaOption(scenario);
  if (!option) return null;
  const outcome = createEvaluator(scenario)(option);
  const lostCents = outcome.cashLost.totalCents;
  if (lostCents <= 0) return null;
  const answer = await askDebt({ profile, changes: [changeFor('idea', outcome)] }, signal);
  const [after] = answer.status === 'ok' ? answer.after : [];
  if (answer.status !== 'ok' || after?.kind !== 'plan') return null;
  // Whole dollars, rounded the same way as on the results page.
  const extraCents = (Math.round(after.plan.repaid) - Math.round(answer.before.repaid)) * 100;
  return { classId, lostCents, extraCents, testServer: answer.testServer };
}
