import { listOptions, type Option, type Scenario } from '@before-you-drop/engine';
import type { PortalState } from './session.ts';

/** What the portal does when an option is chosen: today's steps happen now, later ones become a plan. */
export function stepFor(option: Option, today: string): Pick<PortalState, 'done' | 'planned'> {
  const nothing = { dropIds: [], addIds: [] };
  if (option.kind === 'keep') return { done: nothing, planned: null };
  if (option.date === today) return { done: { dropIds: option.dropIds, addIds: option.addIds }, planned: null };
  return { done: nothing, planned: option };
}

/** Reads an option sent by the panel. Only an option this school really allows is accepted. */
export function readOption(detail: unknown, scenario: Scenario): Option | null {
  if (typeof detail !== 'string') return null;
  return listOptions(scenario).find((o) => JSON.stringify(o) === detail) ?? null;
}
