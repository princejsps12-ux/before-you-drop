import { isMadeUp, usd, type Outcome, type Source } from '@before-you-drop/engine';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { STORY_START } from '../lib/story.ts';

/** The way back, and the way to the guided story for someone who is new here. */
export function Crumb({ href, children }: { href: string; children: ReactNode }) {
  return <div className="crumb"><Link href={href}>{children}</Link><Link className="button" href={STORY_START}>See Nina’s story</Link></div>;
}

/** Solid = lost now, by the rules. Striped = only a risk. The same marks are used everywhere. */
export function CostBar({ outcome, scale }: { outcome: Outcome; scale?: number }) {
  const cash = Math.max(0, outcome.cashLost.totalCents);
  const risk = outcome.futureRisk.totalCents;
  if (cash + risk === 0) return <div className="bar" aria-hidden="true" />;
  return (
    <div className="bar" aria-hidden="true" style={scale ? { width: `${Math.max(1, ((cash + risk) / scale) * 100)}%` } : undefined}>
      {cash > 0 && <span className="cash" style={{ flexGrow: cash }} />}
      {risk > 0 && <span className="risk" style={{ flexGrow: risk }} />}
    </div>
  );
}

export function CostSplit({ outcome }: { outcome: Outcome }) {
  const cash = outcome.cashLost.totalCents;
  return (
    <>
      <CostBar outcome={outcome} />
      <dl className="split">
        <div><dt><i className="key cash" aria-hidden="true" />{cash < 0 ? 'Cash back now' : 'Cash lost now'}</dt><dd>{usd(Math.abs(cash))}</dd></div>
        <div><dt><i className="key risk" aria-hidden="true" />At risk later, not certain</dt><dd>{usd(outcome.futureRisk.totalCents)}</dd></div>
      </dl>
    </>
  );
}

export function SourceLink({ source }: { source: Source }) {
  if (isMadeUp(source)) return <span className="source">{source.title}</span>;
  return <a className="source" href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<span className="hidden"> (opens in a new tab)</span></a>;
}
