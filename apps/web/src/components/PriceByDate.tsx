import { createEvaluator, niceDate, usd, type CostWindow, type Option, type Scenario } from '@before-you-drop/engine';
import { cost } from '@before-you-drop/panel';
import { CostBar } from './parts.tsx';

const short = (date: string): string => niceDate(date).replace(/, \d+$/, '');

/** The price of one step on every date it is allowed. A real table, with a bar in each row. */
export function PriceByDate({ scenario, windows, option, title }: { scenario: Scenario; windows: CostWindow[]; option: Option; title: string }) {
  const evaluate = createEvaluator(scenario);
  const rows = windows.map((w) => ({ ...w, outcome: evaluate({ ...option, date: w.from }) }));
  const scale = Math.max(...rows.map(({ outcome: o }) => Math.max(0, o.cashLost.totalCents) + o.futureRisk.totalCents));
  return (
    <table className="dates">
      <caption>{title}: estimated cost by date. <span className="keys"><span><i className="key cash" aria-hidden="true" />Cash lost now</span> <span><i className="key risk" aria-hidden="true" />At risk later</span></span></caption>
      <thead><tr><th scope="col">Date of the step</th><th scope="col"><span className="hidden">Bar</span></th><th scope="col">Cash now</th><th scope="col">At risk</th><th scope="col">Estimate</th></tr></thead>
      <tbody>
        {rows.map(({ from, through, outcome: o }) => (
          <tr key={from}>
            <th scope="row">{from === through ? short(from) : `${short(from)} to ${short(through)}`}</th>
            <td className="barcell"><CostBar outcome={o} scale={scale} /></td>
            <td data-label="Cash now">{cost(o.cashLost.totalCents)}</td>
            <td data-label="At risk">{usd(o.futureRisk.totalCents)}</td>
            <td className="estimate"><strong>{cost(o.totalCostCents)}</strong></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
