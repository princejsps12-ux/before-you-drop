import type { Finding, Outcome } from './evaluate.ts';
import { sum, usd, type Cents } from './money.ts';

const list = (parts: readonly string[]): string => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1) ?? ''}`);

/** The findings that make up the future risk. Each one has an amount and an assumption. */
export const riskFindings = (o: Outcome): (Finding & { assumption: string })[] =>
  o.findings.flatMap((f) => (f.assumption === undefined ? [] : [{ ...f, assumption: f.assumption }]));

/** One plain sentence or two: what is lost now, what comes back, and what is only a risk. */
export function plainReason(o: Outcome): string {
  const { federalGrantsCents, scholarshipsCents, tuitionBillCents } = o.cashLost;
  const lost = (
    [
      [federalGrantsCents, 'of federal grants'],
      [scholarshipsCents, 'of scholarships'],
    ] as const
  ).flatMap(([cents, name]): string[] => (cents > 0 ? [`${usd(cents)} ${name}`] : []));
  const back: Cents = tuitionBillCents < 0 ? -tuitionBillCents : 0;

  const bill = back > 0 ? `get ${usd(back)} of tuition back` : tuitionBillCents > 0 ? `pay ${usd(tuitionBillCents)} more tuition` : '';
  const aid = lost.length > 0 ? `lose ${list(lost)}` : bill === '' ? 'lose nothing' : 'lose no aid';
  const now = `Now: you ${aid}${bill === '' ? '' : ` and ${bill}`}.`;

  const { repeatCreditsCents, nextTermAidCents } = o.futureRisk;
  const risks = [
    ...(repeatCreditsCents > 0 ? [`${usd(repeatCreditsCents)} to take credits again`] : []),
    ...(nextTermAidCents > 0 ? [`${usd(nextTermAidCents)} of next term's aid`] : []),
  ];
  return `${now} ${risks.length > 0 ? `At risk later, not certain: ${list(risks)}.` : 'No future risk found.'}`;
}

/** Why the same step costs less on a later date: the rule that stops applying, in the engine's own words. */
export function whyLaterIsCheaper(today: Outcome, later: Outcome): string[] {
  const total = (o: Outcome, rule: Finding['rule']): Cents => sum(o.findings.filter((f) => f.rule === rule).map((f) => f.amountCents));
  return later.findings.filter((f) => f.assumption === undefined && total(today, f.rule) > total(later, f.rule)).map((f) => f.reason);
}
