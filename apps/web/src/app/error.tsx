'use client';

import { Shell } from '../components/Shell.tsx';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <Shell place="product">
      <section className="hero single" role="alert">
        <h1>This page stopped working</h1>
        <p className="lead">We show no numbers rather than wrong ones. Your class schedule was not changed.</p>
        <p><button type="button" className="button" onClick={reset}>Try again</button></p>
      </section>
    </Shell>
  );
}
