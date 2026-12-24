import { listOptions, type Option, type Scenario } from '@before-you-drop/engine';
import { NOTHING_DONE, type PortalState } from './session.ts';

/** What the portal does when an option is chosen: today's steps happen now, later ones become a plan. */
export function stepFor(option: Option, today: string): Pick<PortalState, 'done' | 'planned'> {
  if (option.kind === 'keep') return { done: NOTHING_DONE, planned: null };
  if (option.date === today) return { done: { dropIds: option.dropIds, addIds: option.addIds }, planned: null };
  return { done: NOTHING_DONE, planned: option };
}

/** Reads an option sent by the panel. Only an option this school really allows is accepted. */
export function readOption(detail: unknown, scenario: Scenario): Option | null {
  if (typeof detail !== 'string') return null;
  return listOptions(scenario).find((o) => JSON.stringify(o) === detail) ?? null;
}
