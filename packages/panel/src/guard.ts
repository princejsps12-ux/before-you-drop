import type { Option, Scenario } from '@before-you-drop/engine';
import { openPanel } from './panel.ts';
import { borrowingLine, viewForDrop } from './view.ts';

/*
 * How a page and the panel talk. The page marks its Drop buttons and shares the student's facts in
 * one attribute. The extension and the built-in mode both use this file, so they behave the same.
 */

/** On each Drop button. The value is the class id. */
export const DROP_ATTRIBUTE = 'data-byd-drop';
/** On one element: the scenario as JSON. */
export const SCENARIO_ATTRIBUTE = 'data-byd-scenario';
/** On the same element: the path of the full results page. */
export const RESULTS_ATTRIBUTE = 'data-byd-results';
/** On <html> while the extension is active, so the built-in mode steps back. */
export const EXTENSION_ATTRIBUTE = 'data-byd-extension';
/** Sent to the page when the student picks the better option. The detail is an Option as JSON. */
export const CHOOSE_EVENT = 'before-you-drop:choose';

/** Sent to the page when the panel opens. The detail is the class id. */
export const OPEN_EVENT = 'before-you-drop:open';
/** Sent to the page when the panel closes, for any reason. */
export const CLOSE_EVENT = 'before-you-drop:close';
/** Sent by the page, if it has a debt estimate for the open panel. The detail is a Borrowing as JSON. */
export const BORROWING_EVENT = 'before-you-drop:borrowing';

export interface GuardSettings {
  owner: 'extension' | 'page';
  /** Asked at every click. false lets the click through untouched. */
  enabled?: () => boolean;
}

/** Address of the results page for one class. Empty for any other site, so the panel never leads away. */
function resultsHref(path: string | null | undefined, classId: string): string {
  if (!path) return '';
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin) return '';
  url.searchParams.set('drop', classId);
  return url.href;
}

/**
 * Pauses clicks on Drop buttons and opens the panel. The student always decides:
 * "Drop anyway" repeats the same click, and any error lets the click through.
 * Returns a function that removes the guard.
 */
export function guardDropButtons({ owner, enabled = () => true }: GuardSettings): () => void {
  const root = document.documentElement;
  if (owner === 'extension') root.setAttribute(EXTENSION_ATTRIBUTE, 'on');
  let letThrough = false;

  const onClick = (event: MouseEvent): void => {
    if (letThrough || !(event.target instanceof Element)) return;
    if (owner === 'page' && root.hasAttribute(EXTENSION_ATTRIBUTE)) return;
    const button = event.target.closest<HTMLElement>(`[${DROP_ATTRIBUTE}]`);
    const classId = button?.getAttribute(DROP_ATTRIBUTE);
    if (!button || !classId || !enabled()) return;

    const repeatClick = (): void => {
      letThrough = true;
      try {
        // The page may have drawn the button again in the meantime.
        const current = button.isConnected ? button : document.querySelector<HTMLElement>(`[${DROP_ATTRIBUTE}="${CSS.escape(classId)}"]`);
        current?.click();
      } finally {
        letThrough = false;
      }
    };

    try {
      const page = document.querySelector(`[${SCENARIO_ATTRIBUTE}]`);
      const results = resultsHref(page?.getAttribute(RESULTS_ATTRIBUTE), classId);
      const onBorrowing = (e: Event): void => { if (e instanceof CustomEvent) panel.showBorrowing(borrowingLine(e.detail, classId)); };
      const panel = openPanel({
        opener: button,
        load: () => viewForDrop(JSON.parse(page?.getAttribute(SCENARIO_ATTRIBUTE) ?? '') as Scenario, classId),
        onDropAnyway: repeatClick,
        onChoose: (option: Option) => document.dispatchEvent(new CustomEvent(CHOOSE_EVENT, { detail: JSON.stringify(option) })),
        onClose: () => {
          document.removeEventListener(BORROWING_EVENT, onBorrowing);
          document.dispatchEvent(new CustomEvent(CLOSE_EVENT));
        },
        ...(results === '' ? {} : { onSeeAll: () => { location.assign(results); }, emailHref: `${results}#email` }),
      });
      document.addEventListener(BORROWING_EVENT, onBorrowing);
      document.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: classId }));
    } catch {
      return; // The panel could not open. The student's click goes through as normal.
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  window.addEventListener('click', onClick, { capture: true });
  return () => {
    window.removeEventListener('click', onClick, { capture: true });
    if (owner === 'extension') root.removeAttribute(EXTENSION_ATTRIBUTE);
  };
}
