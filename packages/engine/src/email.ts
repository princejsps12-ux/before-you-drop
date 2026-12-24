import { niceDate } from './dates.ts';
import { joinNames, type Outcome } from './evaluate.ts';
import { usd, type Cents } from './money.ts';
import type { Scenario } from './scenario.ts';
import type { Solution } from './solver.ts';

export interface AidEmail {
  subject: string;
  body: string;
}

const bullets = (lines: readonly string[]): string => lines.map((l) => `- ${l}`).join('\n');

/** The same amounts the student sees on screen, one per line. */
function estimate(o: Outcome): string[] {
  const { federalGrantsCents, scholarshipsCents, tuitionBillCents } = o.cashLost;
  const { repeatCreditsCents, nextTermAidCents } = o.futureRisk;
  const loss = (name: string, cents: Cents): string[] => (cents > 0 ? [`${name}: I would lose ${usd(cents)} this term`] : []);
  const lines = [
    ...loss('Federal grants', federalGrantsCents),
    ...loss('Scholarships', scholarshipsCents),
    ...(tuitionBillCents === 0 ? [] : [`Tuition bill: ${usd(Math.abs(tuitionBillCents))} ${tuitionBillCents > 0 ? 'higher' : 'lower'}`]),
    ...(o.loanAccessLostCents > 0 ? [`Federal loans: I could borrow ${usd(o.loanAccessLostCents)} less this year`] : []),
    ...(nextTermAidCents > 0 ? [`Next term: ${usd(nextTermAidCents)} of aid at risk`] : []),
    ...(repeatCreditsCents > 0 ? [`Later: about ${usd(repeatCreditsCents)} if I have to take credits again`] : []),
  ];
  return lines.length > 0 ? lines : ['No change to my aid or my bill'];
}

const dated = (o: Outcome): string => (o.option.kind === 'keep' ? 'keep every class' : `${o.title.charAt(0).toLowerCase()}${o.title.slice(1)} on ${niceDate(o.option.date)}`);

/**
 * A ready-to-send email to the financial aid office. Fixed template, no AI.
 * Returns null when the student has not named a class to drop.
 */
export function aidOfficeEmail({ student, school }: Scenario, solution: Solution): AidEmail | null {
  const { idea, best } = solution;
  if (!idea) return null;
  const o = idea.outcome;
  const credits = student.classes.reduce((n, c) => n + c.credits, 0);
  const named = (ids: readonly string[]): string =>
    joinNames([...student.classes, ...school.lateClasses].filter((c) => ids.includes(c.id)).map((c) => `${c.name} (${c.credits} credits)`));
  const { kind, dropIds, addIds } = o.option;
  const step = kind === 'withdraw' ? `withdraw from every class: ${named(dropIds)}` : `drop ${named(dropIds)}${kind === 'swap' ? ` and join ${named(addIds)}` : ''}`;
  const other = best && (best.outcome.title !== o.title || best.outcome.option.date !== o.option.date) ? best.outcome : null;
  const outcomes = other ? [o, other] : [o];

  const pell = o.findings.find((f) => f.rule === 'pell' || f.rule === 'returnOfFunds');
  const questions: string[] = [];
  if (school.pell.recalculates) questions.push(`Is ${niceDate(school.pell.censusDate)} the date you use to lock my credits for the Pell Grant?`);
  if (pell && pell.amountCents > 0) questions.push(`Is this right for my federal grants? "${pell.reason}"`);
  for (const s of student.scholarships) {
    const when = s.checkedOn === null ? 'at the end of the term' : `on ${niceDate(s.checkedOn)}`;
    questions.push(`Does ${s.name} need ${s.minCredits} credits, and do you check them ${when}?`);
  }
  if (outcomes.some((x) => x.loanAccessLostCents > 0)) {
    questions.push('How much can I still borrow in federal loans this year if I have fewer credits?');
  }
  questions.push('Would I still meet your satisfactory academic progress rules?');
  if (o.option.date > school.addDropDeadline) questions.push('Would this leave a "W" on my transcript, and does it count as attempted credits?');
  const asked = new Set<string>();
  for (const q of outcomes.flatMap((x) => x.askAidOffice)) {
    if (!asked.has(q.question)) questions.push(q.question);
    asked.add(q.question);
  }

  const body = [
    'Hello,',
    `My name is ${student.name}${student.fictional ? ' (a fictional demo student)' : ''}. My student ID is [add your student ID]. I study at ${school.name} and I am taking ${credits} credits this term.`,
    `On ${niceDate(o.option.date)} I am thinking about this step: ${step}. It would leave me with ${o.credits} credits. I have not done it yet, and I would like to check the effect on my aid first.`,
    `My own estimate for this step:\n${bullets(estimate(o))}`,
    ...(other ? [`Another option I am looking at is to ${dated(other)}. My estimate for it:\n${bullets(estimate(other))}`] : []),
    `Please can you confirm:\n${questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`,
    'These numbers come from an online estimate, so please correct anything that is wrong.',
    `Thank you,\n${student.name}`,
  ].join('\n\n');

  return { subject: `Before I ${dated(o)}: what happens to my aid?`, body };
}
