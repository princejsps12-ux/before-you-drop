'use client';

import type { Outcome } from '@before-you-drop/engine';
import { useEffect, useState } from 'react';
import { changeFor, type DebtAnswer, type DebtOption, type DebtPlan, type DebtProfile, type DebtRequest } from '../lib/debt.ts';

const money = (dollars: number): string => Math.round(dollars).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const DOWN: DebtAnswer = { status: 'unavailable', message: 'We could not reach the debt service, so there is no debt estimate right now. Everything else on this page still works.' };

function Difference({ now, before }: { now: number; before: number }) {
  const gap = Math.round(now) - Math.round(before);
  return <span className="gap">{gap === 0 ? 'no change' : `${gap > 0 ? '+' : '-'}${money(Math.abs(gap))}`}</span>;
}

const PlanLink = ({ url, label }: { url: string; label: string }) => <a href={url} target="_blank" rel="noopener noreferrer">Open the plan on GradBuddy<span className="hidden"> for {label} (opens in a new tab)</span></a>;

function Row({ label, title, option, before }: { label: string; title: string; option: DebtOption; before: DebtPlan | null }) {
  const head = <th scope="row">{label}<span className="why">{title}</span></th>;
  if (option.kind === 'noPlan') return <tr>{head}<td colSpan={2}>GradBuddy finds no loan plan this student could afford after this step.</td><td><PlanLink url={option.url} label={title} /></td></tr>;
  const plan = option.kind === 'same' ? before : option.plan;
  if (plan === null) return null;
  return (
    <tr>
      {head}
      <td data-label="Borrowed in total">{money(plan.borrowed)} {before && <Difference now={plan.borrowed} before={before.borrowed} />}</td>
      <td data-label="Paid back in total">{money(plan.repaid)} {before && <Difference now={plan.repaid} before={before.repaid} />}</td>
      <td data-label="Plan"><PlanLink url={plan.url} label={title} /></td>
    </tr>
  );
}

async function askServer(request: DebtRequest, signal: AbortSignal): Promise<DebtAnswer> {
  try {
    const response = await fetch('/api/debt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(request), signal });
    const body = (await response.json()) as Partial<DebtAnswer>;
    return typeof body.status === 'string' ? (body as DebtAnswer) : DOWN;
  } catch {
    return DOWN;
  }
}

interface Props {
  profile: DebtProfile;
  idea: Outcome;
  best: Outcome | null;
  /** Ask before sending, because the details may belong to a real person. */
  ask: boolean;
}

export function DebtEstimate({ profile, idea, best, ask }: Props) {
  const [agreed, setAgreed] = useState(!ask);
  const [answer, setAnswer] = useState<DebtAnswer | null>(null);

  useEffect(() => {
    if (!agreed || answer !== null) return;
    const stop = new AbortController();
    const request: DebtRequest = { profile, changes: [changeFor('idea', idea), ...(best ? [changeFor('best', best)] : [])] };
    void askServer(request, stop.signal).then((next) => { if (!stop.signal.aborted) setAnswer(next); });
    return () => { stop.abort(); };
  }, [agreed, answer, profile, idea, best]);

  const retry = <button type="button" className="button" onClick={() => { setAnswer(null); }}>Try again</button>;
  const time = (iso: string): string => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <section id="debt" aria-labelledby="debt-title">
      <h2 id="debt-title">What it could do to student debt</h2>
      <p>If the lost money is borrowed instead, this is the total for the whole degree. Only cash lost now is counted. Risks and loan limits are not, because <a href="https://gradbuddy.io" target="_blank" rel="noopener noreferrer">GradBuddy</a>, the planner behind this estimate, cannot show them.</p>
      {!agreed && (
        <div className="empty">
          <p>You changed the student’s details. To get this estimate we send the college, major, degree, home state, family income and the changed amounts to GradBuddy. We do not send the name.</p>
          <p><button type="button" className="button solid" onClick={() => { setAgreed(true); }}>Send and get the estimate</button></p>
        </div>
      )}
      <div aria-live="polite" aria-busy={agreed && answer === null}>
        {agreed && answer === null && <p className="empty">Asking GradBuddy for the plan before and after…</p>}
        {answer?.status === 'unavailable' && <div className="empty"><p><strong>Debt estimate unavailable.</strong> {answer.message}</p><p>{retry}</p></div>}
        {answer?.status === 'badInput' && (
          <div className="empty">
            <p><strong>No debt estimate.</strong> {answer.message}</p>
            {answer.suggestions.length > 0 && <><p>Did you mean:</p><ul className="plain">{answer.suggestions.map((s) => <li key={s}>{s}</li>)}</ul></>}
          </div>
        )}
        {answer?.status === 'noPlan' && <div className="empty"><p><strong>No debt to compare.</strong> GradBuddy finds no loan plan this student could afford at {answer.college}, even before dropping a class. It says: “{answer.reason}”.</p><p><PlanLink url={answer.url} label="the current plan" /></p></div>}
        {answer?.status === 'ok' && (
          <>
            {answer.testServer && <p className="fault"><strong>Test server. These are not real GradBuddy numbers.</strong></p>}
            <table className="options debt">
              <caption>Costs of {answer.college} are used as a stand-in. {scopeNote(answer.years)}</caption>
              <thead><tr><th scope="col">Plan</th><th scope="col">Borrowed in total</th><th scope="col">Paid back in total</th><th scope="col">Plan</th></tr></thead>
              <tbody>
                <Row label="Before" title="All classes kept, no aid lost" option={{ id: 'idea', kind: 'plan', plan: answer.before }} before={null} />
                {answer.after.map((option) => <Row key={option.id} option={option} before={answer.before} label={option.id === 'idea' ? 'After your idea' : 'After the best option'} title={(option.id === 'idea' ? idea : (best ?? idea)).title} />)}
              </tbody>
            </table>
            <p className="small">Answer from GradBuddy on {time(answer.checkedAt)}. The links open the full plan, which includes estimated costs, grants and salary but not family income.</p>
          </>
        )}
      </div>
    </section>
  );
}

const scopeNote = (years: number): string => `The plan covers ${years} years of college from the first year, so it is a scale, not a bill.`;
