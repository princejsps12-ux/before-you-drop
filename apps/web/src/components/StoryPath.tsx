'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { clickDrop, closePanel, scrollToBest, type OpenPanel } from '../lib/panelHost.ts';
import { NOTHING_DONE, type Portal } from '../lib/session.ts';
import { STORY, STORY_EMAIL, type StoryStep } from '../lib/story.ts';
import { StoryGuide } from './StoryGuide.tsx';

/** Every class in place, whatever happened on an earlier visit. */
const FRESH = { done: NOTHING_DONE, planned: null };

/** The first four steps, on the class page. Visitors can click for themselves or let the guide click. */
export function StoryPath({ steps, portal, panel }: { steps: StoryStep[]; portal: Portal; panel: OpenPanel | null }) {
  const router = useRouter();
  const { update, done } = portal;
  const [begun, setBegun] = useState(false);
  const [bestShownIn, setBestShownIn] = useState<Element | null>(null);
  useEffect(() => { update(FRESH); }, [update]);

  const host = panel?.classId === STORY.classId ? panel.host : null;
  const at = host ? (bestShownIn === host ? 3 : 2) : begun ? 1 : 0;
  const actions = [
    () => { setBegun(true); },
    clickDrop,
    () => { setBestShownIn(host); scrollToBest(); },
    () => { closePanel(); router.push(STORY_EMAIL); },
  ];
  const restart = (): void => {
    closePanel();
    setBegun(false);
    update(FRESH);
  };
  const guide = <StoryGuide steps={steps} at={at} onAction={actions[at]} onRestart={restart} ended={done.dropIds.length > 0} />;
  // While the panel is open, only what is inside it can be clicked. So the guide moves in.
  return host ? createPortal(guide, host) : guide;
}
