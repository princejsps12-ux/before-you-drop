'use client';

import { niceDate, usd, type Solution } from '@before-you-drop/engine';
import { cost } from '@before-you-drop/panel';
import { useState } from 'react';

const FIRST = 6;

export function OptionsTable({ solution, today }: { solution: Solution; today: string }) {
  const [all, setAll] = useState(false);
  const { ranked, rejected, idea } = solution;
  if (ranked.length === 0) return <p className="empty">No option fits all your limits.</p>;
  const shown = all ? ranked : ranked.filter((r, i) => i < FIRST || r === idea?.ranked);
  return (
    <>
      <table className="options">
        <thead><tr><th scope="col">Option</th><th scope="col">Best day</th><th scope="col">Cash now</th><th scope="col">At risk later</th><th scope="col">Estimate</th><th scope="col">Less to borrow</th></tr></thead>
        <tbody>
          {shown.map((r) => {
            const { outcome: o } = r;
            return (
              <tr key={o.title} className={r.rank === 1 ? 'win' : undefined}>
                <th scope="row">
                  <span className="name">{r.rank}. {o.title}</span>
                  {r.rank === 1 && <span className="pill gainpill">Best</span>}
                  {r === idea?.ranked && <span className="pill">Your idea</span>}
                  {o.askAidOffice.length > 0 && <span className="pill askpill">Ask your aid office</span>}
                  <span className="why">{r.why}</span>
                </th>
                <td data-label="Best day">{o.option.kind === 'keep' ? 'No change' : o.option.date === today ? 'Today' : niceDate(o.option.date)}</td>
                <td data-label="Cash now">{cost(o.cashLost.totalCents)}</td>
                <td data-label="At risk later">{usd(o.futureRisk.totalCents)}</td>
                <td data-label="Estimate"><strong>{cost(o.totalCostCents)}</strong></td>
                <td data-label="Less to borrow">{usd(o.loanAccessLostCents)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {ranked.length > FIRST && <p><button type="button" className="button" aria-expanded={all} onClick={() => { setAll(!all); }}>{all ? 'Show fewer options' : `Show all ${ranked.length} options`}</button></p>}
      {rejected.length > 0 && (
        <details>
          <summary>{rejected.length} {rejected.length === 1 ? 'option was' : 'options were'} removed by the student’s limits</summary>
          <ul className="plain">{rejected.map((r) => <li key={r.title}><strong>{r.title}.</strong> {r.why}</li>)}</ul>
        </details>
      )}
    </>
  );
}
