'use client';

import { CLOSE_EVENT, DROP_ATTRIBUTE, OPEN_EVENT } from '@before-you-drop/panel';
import { useEffect, useState } from 'react';
import { STORY } from './story.ts';

const PANEL = '[data-byd-panel]';
const openDialog = (): HTMLDialogElement | null | undefined => document.querySelector(PANEL)?.shadowRoot?.querySelector('dialog');

export interface OpenPanel {
  classId: string;
  /** The element the panel lives in. Its children are drawn inside the panel. */
  host: Element;
}

/** Follows the panel on this page, whoever opened it: the page, the extension or the story. */
export function useOpenPanel(): OpenPanel | null {
  const [open, setOpen] = useState<OpenPanel | null>(null);
  useEffect(() => {
    const onOpen = (event: Event): void => {
      const host = document.querySelector(PANEL);
      if (host && event instanceof CustomEvent && typeof event.detail === 'string') setOpen({ classId: event.detail, host });
    };
    const onClose = (): void => { setOpen(null); };
    document.addEventListener(OPEN_EVENT, onOpen);
    document.addEventListener(CLOSE_EVENT, onClose);
    return () => {
      document.removeEventListener(OPEN_EVENT, onOpen);
      document.removeEventListener(CLOSE_EVENT, onClose);
      // Leaving the page, for example with the Back button, must not leave a panel behind.
      openDialog()?.close();
    };
  }, []);
  return open;
}

export const closePanel = (): void => { openDialog()?.close(); };
export const clickDrop = (): void => { document.querySelector<HTMLElement>(`[${DROP_ATTRIBUTE}="${STORY.classId}"]`)?.click(); };
/** Scrolls only the text of the panel. Its title and buttons stay in place. */
export const scrollToBest = (): void => {
  const body = openDialog()?.querySelector('.body');
  const best = body?.querySelector('.best');
  if (body && best) body.scrollTop += best.getBoundingClientRect().top - body.getBoundingClientRect().top - 16;
};
