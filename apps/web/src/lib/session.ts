'use client';

import { findProblems, type Option, type Scenario } from '@before-you-drop/engine';
import { useCallback, useSyncExternalStore } from 'react';
import type { DebtProfile } from './debt.ts';
import { demoStudent, type StudentId } from './demo.ts';

/** What the visitor did in this tab. It is kept in sessionStorage, so closing the tab erases it. */
export interface PortalState {
  scenario: Scenario;
  profile: DebtProfile;
  /** true once the visitor changed a detail. */
  edited: boolean;
  /** Steps taken in the demo portal. */
  done: { dropIds: string[]; addIds: string[] };
  /** A step the student chose for a later date. */
  planned: Option | null;
  /** The panel that works without the extension. */
  builtIn: boolean;
}

const EVENT = 'byd-state';
/** The guided story has its own place, so it never touches what the visitor did as Nina. */
type Slot = StudentId | `story-${StudentId}`;
const cache = new Map<Slot, { raw: string | null; state: PortalState }>();

export const NOTHING_DONE: PortalState['done'] = { dropIds: [], addIds: [] };

const initial = new Map<StudentId, PortalState>();
function initialState(id: StudentId): PortalState {
  let state = initial.get(id);
  if (!state) {
    const { scenario, profile } = demoStudent(id);
    state = { scenario, profile, edited: false, done: NOTHING_DONE, planned: null, builtIn: true };
    initial.set(id, state);
  }
  return state;
}

const keyFor = (slot: Slot): string => `before-you-drop:${slot}`;

function read(id: StudentId, slot: Slot): PortalState {
  let raw: string | null;
  try {
    raw = sessionStorage.getItem(keyFor(slot));
  } catch {
    return cache.get(slot)?.state ?? initialState(id); // Storage is blocked. Memory still works.
  }
  const known = cache.get(slot);
  if (known?.raw === raw) return known.state;
  let state = initialState(id);
  if (raw !== null) {
    try {
      const saved = JSON.parse(raw) as PortalState;
      if (findProblems(saved.scenario).length === 0) state = saved;
    } catch {
      // Saved by an older version, or damaged. Start again from the demo student.
    }
  }
  cache.set(slot, { raw, state });
  return state;
}

function write(slot: Slot, state: PortalState): void {
  const raw = JSON.stringify(state);
  let stored: string | null = raw;
  try {
    sessionStorage.setItem(keyFor(slot), raw);
  } catch {
    stored = null;
  }
  cache.set(slot, { raw: stored, state });
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(notify: () => void): () => void {
  window.addEventListener(EVENT, notify);
  return () => { window.removeEventListener(EVENT, notify); };
}

export interface Portal extends PortalState {
  id: StudentId;
  update: (change: Partial<PortalState>) => void;
  /** New facts about the student. Steps taken so far no longer fit, so they are undone. */
  edit: (scenario: Scenario, profile: DebtProfile) => void;
  undo: () => void;
  reset: () => void;
}

export function usePortal(id: StudentId, inStory = false): Portal {
  const slot: Slot = inStory ? `story-${id}` : id;
  const state = useSyncExternalStore(subscribe, () => read(id, slot), () => initialState(id));
  const update = useCallback((change: Partial<PortalState>) => { write(slot, { ...read(id, slot), ...change }); }, [id, slot]);
  return {
    ...state,
    id,
    update,
    edit: (scenario, profile) => { update({ scenario, profile, edited: true, done: NOTHING_DONE, planned: null }); },
    undo: () => { update({ done: NOTHING_DONE, planned: null }); },
    reset: () => { update({ ...initialState(id), builtIn: state.builtIn }); },
  };
}

/** The student's facts, with the given classes as the idea. Classes already dropped cannot come back. */
export function scenarioWithIdea({ scenario, done }: Pick<PortalState, 'scenario' | 'done'>, dropIds: readonly string[]): Scenario {
  const { student } = scenario;
  const cannotContinue = [...new Set([...(student.limits.cannotContinue ?? []), ...done.dropIds])];
  return {
    ...scenario,
    student: {
      ...student,
      thinkingOfDropping: [...new Set([...done.dropIds, ...dropIds])],
      thinkingOfAdding: done.addIds,
      limits: { ...student.limits, ...(cannotContinue.length > 0 ? { cannotContinue } : {}) },
    },
  };
}
