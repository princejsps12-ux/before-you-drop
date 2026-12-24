'use client';

import { EXTENSION_ATTRIBUTE } from '@before-you-drop/panel';
import { useSyncExternalStore } from 'react';

function subscribe(notify: () => void): () => void {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [EXTENSION_ATTRIBUTE] });
  return () => { observer.disconnect(); };
}

/** true while the browser extension is active on this page. */
export const useExtension = (): boolean =>
  useSyncExternalStore(subscribe, () => document.documentElement.hasAttribute(EXTENSION_ATTRIBUTE), () => false);
