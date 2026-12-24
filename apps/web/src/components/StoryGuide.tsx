'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { STORY_EXIT, STORY_START, type StoryStep } from '../lib/story.ts';

interface Props {
  steps: StoryStep[];
  /** Counted from 0. */
  at: number;
  /** Does the step for the visitor. Leave out on the last step. */
  onAction?: (() => void) | undefined;
  /** Leave out where starting again means going back to the first page. */
  onRestart?: () => void;
  /** The visitor dropped the class, so the path stops here. */
  ended?: boolean;
}

/** The card that leads a visitor through Nina's story. */
export function StoryGuide({ steps, at, onAction, onRestart, ended = false }: Props) {
  const next = useRef<HTMLButtonElement>(null);
  // The first step leaves the focus alone. Later ones follow a click, so the focus moves along.
  useEffect(() => {
    if (at > 0) next.current?.focus({ preventScroll: true });
  }, [at]);
  const step = steps[at];
  if (!step) return null;
  const last = ended || !onAction;
  return (
    <section className="guide" data-step={ended ? 0 : at + 1} aria-label="Nina’s story">
      <div aria-live="polite">
        {ended
          ? <p><strong>The class is dropped.</strong> “Drop anyway” always works. The student decides.</p>
          : <><p className="count">Step {at + 1} of {steps.length}</p><p><strong>{step.title}.</strong> {step.text}</p></>}
      </div>
      <p className="row">
        {last
          ? <Link className="button signal" href={STORY_EXIT}>Try it yourself</Link>
          : <button type="button" className="button signal" ref={next} onClick={onAction}>{step.action}</button>}
        {(at > 0 || ended) && (onRestart ? <button type="button" className="text" onClick={onRestart}>Start again</button> : <Link href={STORY_START}>Start again</Link>)}
        {!last && <Link href={STORY_EXIT}>Skip</Link>}
      </p>
    </section>
  );
}
