'use client';

import { aidOfficeEmail, cost, dateInWords, niceDate, plainReason, riskFindings, ScenarioError, solve, uniqueQuestions, usd, whyLaterIsCheaper, type Outcome, type Scenario, type Solution } from '@before-you-drop/engine';
import { conditionOf, headingFor } from '@before-you-drop/panel';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import type { StudentId } from '../lib/demo.ts';
import { scenarioWithIdea, usePortal, type PortalState } from '../lib/session.ts';
import { stepFor } from '../lib/steps.ts';
import type { StoryStep } from '../lib/story.ts';
import { AidEmail } from './AidEmail.tsx';
import { DebtEstimate } from './DebtEstimate.tsx';
import { OptionsTable } from './OptionsTable.tsx';
import { PriceByDate } from './PriceByDate.tsx';
import { StoryGuide } from './StoryGuide.tsx';
import { Words } from './Words.tsx';
import { CostSplit, Crumb, SourceLink } from './parts.tsx';

function trySolve(scenario: Scenario): Solution | string[] {
  try {
    return solve(scenario);
  } catch (error) {
    if (error instanceof ScenarioError) return error.problems;
    throw error;
  }
}

/** Compares every option again only when the facts or the idea change. */
function useSolution(scenario: Scenario, done: PortalState['done'], ideaKey: string): { idea: Scenario; solution: Solution | string[] } {
  return useMemo(() => {
    const idea = scenarioWithIdea({ scenario, done }, ideaKey === '' ? [] : ideaKey.split(','));
    return { idea, solution: trySolve(idea) };
  }, [scenario, done, ideaKey]);
}

function OptionCard({ label, heading, outcome, children, best = false, id }: { label: string; heading: string; outcome: Outcome; children?: ReactNode; best?: boolean; id?: string | undefined }) {
  return (
    <article id={id} className={best ? 'card best' : 'card'}>
      <p className="tag">{label}</p>
      <h2>{heading}</h2>
      <p className="big">{cost(outcome.totalCostCents)}</p>
      <p className="small">Estimated: cash now plus risk later</p>
      <CostSplit outcome={outcome} />
      <p>{plainReason(outcome)}</p>
      {conditionOf(outcome) !== '' && <p className="condition"><strong>Depends on your school.</strong> {conditionOf(outcome)}</p>}
      {outcome.loanAccessLostCents > 0 && <p className="small">You could also borrow {usd(outcome.loanAccessLostCents)} less in federal loans this year. That is not in the estimate, because it is not money lost.</p>}
      {children}
    </article>
  );
}

function Reasons({ outcome }: { outcome: Outcome }) {
  return (
    <ul className="reasons">
      {outcome.findings.map((f) => (
        <li key={`${f.rule}${f.reason}`}>
          {f.amountCents !== 0 && <strong>{f.rule === 'directLoan' ? `${usd(f.amountCents)} less to borrow` : cost(f.amountCents)}{f.assumption !== undefined && ' at risk'}</strong>}
          <span>{f.reason}</span>
          {f.assumption !== undefined && <span>{f.assumption}</span>}
          <SourceLink source={f.source} />
        </li>
      ))}
      {outcome.warnings.map((w) => <li key={w.text}><strong>Watch out</strong><span>{w.text}</span><SourceLink source={w.source} /></li>)}
    </ul>
  );
}

/** Jumps to each part of a long page. A part that is not shown gets no link. */
function QuickLinks({ hasDates }: { hasDates: boolean }) {
  return (
    <nav className="quick" aria-label="On this page">
      <a href="#best">Best option</a>
      {hasDates && <a href="#dates">Dates</a>}
      <a href="#options">All options</a>
      <a href="#debt">Debt</a>
      <a href="#email">Email</a>
    </nav>
  );
}

export function Results({ id, drop, story }: { id: StudentId; drop: string[] | null; story?: StoryStep[] }) {
  const portal = usePortal(id, story !== undefined);
  const router = useRouter();
  const { scenario, done, profile, edited } = portal;
  const { classes, thinkingOfDropping, today } = scenario.student;
  const [picked, setPicked] = useState(drop);
  const known = (picked ?? (done.dropIds.length > 0 ? [] : thinkingOfDropping)).filter((c) => classes.some((k) => k.id === c));
  const ideaKey = known.join(',');

  const { idea, solution } = useSolution(scenario, done, ideaKey);

  const chosen = idea.student.thinkingOfDropping;
  const toggle = (classId: string): void => {
    const next = known.includes(classId) ? known.filter((c) => c !== classId) : [...known, classId];
    setPicked(next);
    // Keeps the address correct for a reload, without asking the server again.
    window.history.replaceState(null, '', `?drop=${next.join(',')}`);
  };

  const picker = (
    <fieldset className="picker">
      <legend>What are you thinking of dropping?</legend>
      {classes.map((c) => (
        <label key={c.id}><input type="checkbox" checked={chosen.includes(c.id)} disabled={done.dropIds.includes(c.id)} onChange={() => { toggle(c.id); }} />{c.name}{done.dropIds.includes(c.id) && ' (already dropped)'}</label>
      ))}
    </fieldset>
  );
  const top = (
    <>
      {story ? <p className="crumb"><Link href={`/students/${id}`}>Back to {scenario.student.name}’s classes</Link></p> : <Crumb href={`/students/${id}`}>Back to {scenario.student.name}’s classes</Crumb>}
      <h1>Every option and what it could cost</h1>
      <p>{scenario.student.name}, {scenario.school.name}. Today is {dateInWords(today)}.</p>
    </>
  );

  if (Array.isArray(solution)) {
    return <>{top}<div className="problems" role="alert"><p><strong>These details do not fit together, so we show no numbers.</strong></p><ul>{solution.map((p) => <li key={p}>{p}</li>)}</ul></div></>;
  }
  const { best } = solution;
  const first = solution.idea?.outcome ?? null;
  if (!first) return <>{top}{picker}<p className="empty">Pick at least one class to see what dropping it could cost.</p></>;

  const later = solution.idea?.ranked?.outcome;
  const waiting = later ? first.totalCostCents - later.totalCostCents : 0;
  const same = best !== null && JSON.stringify(best.outcome.option) === JSON.stringify(first.option);
  const outcomes = best && !same ? [first, best.outcome] : [first];
  const questions = uniqueQuestions(outcomes);
  const email = aidOfficeEmail(idea, solution);
  const windows = solution.idea?.ranked?.windows ?? [];
  const saving = best ? first.totalCostCents - best.outcome.totalCostCents : 0;
  const choose = (o: Outcome): void => {
    portal.update(stepFor(o.option, today));
    router.push(`/students/${id}`);
  };

  return (
    <>
      {top}
      <QuickLinks hasDates={windows.length > 1} />
      {picker}
      <div className="pair">
        <OptionCard id={same ? 'best' : undefined} label={same ? 'Your idea, and the best option we found' : 'Your idea'} heading={`${first.title} today`} outcome={first}>
          {solution.idea && solution.idea.brokenLimits.length > 0 && <p className="fault">This does not fit your limits: {solution.idea.brokenLimits.join('; ')}.</p>}
        </OptionCard>
        {best && !same && (
          <OptionCard id="best" label="Best option we found" heading={headingFor(best.outcome, today)} outcome={best.outcome} best>
            {saving > 0 && <p className="gain">About {usd(saving)} less than your idea.</p>}
            <p className="row"><button type="button" className="button go" onClick={() => { choose(best.outcome); }}>Choose this option</button></p>
          </OptionCard>
        )}
        {!best && <article id="best" className="card"><h2>No option fits all your limits</h2><p>Relax a limit in the student’s details, or talk to your financial aid office.</p></article>}
      </div>

      <Words />

      {questions.length > 0 && (
        <section className="ask" aria-labelledby="ask">
          <h2 id="ask">Ask your aid office</h2>
          <p>Your school decides these points, or the official rules leave them open. They change the result above. The email below includes them.</p>
          <ul>{questions.map((q) => <li key={q.question}><strong>{q.question}</strong><span>{q.assumed}</span></li>)}</ul>
        </section>
      )}

      {windows.length > 1 && (
        <section id="dates" aria-labelledby="dates-title">
          <h2 id="dates-title">The date changes the price</h2>
          {later && waiting > 0 ? (
            <>
              <p><strong>The same step on {niceDate(later.option.date)} is estimated at {cost(later.totalCostCents)}, which is {usd(waiting)} less than today.</strong>{later.option.kind === 'withdraw' && ' This is only true if you really keep going to class until then.'}</p>
              <ul className="plain">{whyLaterIsCheaper(first, later).map((r) => <li key={r}>{r}</li>)}</ul>
            </>
          ) : <p>Today is the cheapest day for this step. Waiting does not help.</p>}
          <PriceByDate scenario={idea} windows={windows} option={first.option} title={first.title} />
        </section>
      )}

      <section id="options" aria-labelledby="options-title">
        <h2 id="options-title">All options, cheapest first</h2>
        <p>{solution.optionsChecked.toLocaleString('en-US')} combinations of classes and dates were checked. Each step below is shown on its cheapest day.</p>
        <OptionsTable solution={solution} today={today} />
      </section>

      <section aria-labelledby="rules">
        <h2 id="rules">The rules behind these numbers</h2>
        <div className="pair">
          {outcomes.map((o, i) => <div key={o.title}><h3>{i === 0 ? 'Your idea' : 'Best option'}: {o.title}</h3><Reasons outcome={o} /></div>)}
        </div>
        {riskFindings(first).length > 0 && <p className="small">Amounts marked “at risk” rest on an assumption. They may never happen.</p>}
      </section>

      <DebtEstimate key={JSON.stringify([profile, first.option, best?.outcome.option])} profile={profile} idea={first} best={same ? null : (best?.outcome ?? null)} ask={edited} />

      {email && <AidEmail key={email.body} email={email} />}
      {story && <StoryGuide steps={story} at={story.length - 1} />}
    </>
  );
}
