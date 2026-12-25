/*
 * The video script. The captions, docs/VIDEO_SCRIPT.md and the recording all read this one list,
 * so the words, the times and the pictures cannot disagree.
 */
/** `seconds` replaces the usual reading time, when a line needs more room. */
export interface Line { id: string; text: string; seconds?: number }
export interface Scene { id: string; title: string; screen: string; lines: Line[] }
export interface Cue extends Line { scene: string; from: number; to: number }

export const SCENES: Scene[] = [
  { id: 'title', title: 'Hello', screen: 'Title card: name, division, project', lines: [
    { id: 'hello', text: 'This is Before You Drop, by Prince Pandey, in the College/University division.', seconds: 6.3 },
  ] },
  { id: 'problem', title: 'The problem', screen: 'Fact card with its source, then the first page of the live site', lines: [
    { id: 'fact', text: 'In a study of one Texas college district, two out of three students dropped a class.' },
    { id: 'button', text: 'But the Drop button does not show the price.' },
  ] },
  { id: 'click', title: 'Nina clicks Drop', screen: 'Live site with the real extension on. The mouse clicks Drop on Chemistry', lines: [
    { id: 'nina', text: 'This is Nina. Nina is made up, but the federal aid rules are real.' },
    { id: 'drop', text: 'Nina is failing Chemistry, and clicks Drop.' },
    { id: 'pause', text: 'The browser extension pauses the click. Nothing is dropped yet.' },
  ] },
  { id: 'price', title: '$2,515 or $240', screen: 'The panel. Zoom on $2,515, the two bars, then the best option', lines: [
    { id: 'total', text: 'Dropping today could cost $2,515.' },
    { id: 'now', text: 'The solid bar is $1,285. By the rules, that is lost now.' },
    { id: 'risk', text: 'The striped bar is $1,230. That is only a risk. It may never happen.' },
    { id: 'swap', text: 'The best option is a swap to a class that starts later, for about $240.' },
    { id: 'depends', text: 'But Nina must go to it, and the school must count it. If not, Nina loses $775 more.' },
  ] },
  { id: 'why', title: 'Why', screen: 'The panel scrolls to the reasons. Zoom on the official source links', lines: [
    { id: 'pell', text: 'Why? With fewer credits, the Pell Grant gets smaller.' },
    { id: 'source', text: 'Each federal rule links to its official source. The school’s own rules are made up.' },
  ] },
  { id: 'dates', title: 'The date changes the price', screen: 'Results page. Zoom on the price by date', lines: [
    { id: 'date', text: 'The date matters too.' },
    { id: 'later', text: 'Five days later, the same drop is $1,740, because Pell is already locked.' },
  ] },
  { id: 'debt', title: 'Debt, from GradBuddy', screen: 'The debt table. Zoom on +$1,600 and +$297', lines: [
    { id: 'borrow', text: 'What if Nina borrows the lost money? GradBuddy estimates $1,600 more to pay back.' },
    { id: 'less', text: 'With the swap, it is only $297 more. This helps students decide how to pay.' },
  ] },
  { id: 'email', title: 'The email', screen: 'The email to the aid office, slow scroll', lines: [
    { id: 'email', text: 'Then the tool writes an email to the aid office, with the questions to ask.' },
  ] },
  { id: 'how', title: 'How it works', screen: 'Architecture card, then the test numbers', lines: [
    { id: 'engine', text: 'How does it work? A rules engine prices every choice.' },
    { id: 'solver', text: 'A solver checks them all. For Nina, that is 1,403 options.' },
    { id: 'shared', text: 'The website and the extension share the same code.' },
    { id: 'tests', text: '166 unit tests and 113 browser tests pass. Some use official government examples.' },
  ] },
  { id: 'ai', title: 'How AI was used', screen: 'AI card', lines: [
    { id: 'claude', text: 'Claude Code wrote the code, from instructions that Prince planned with Claude.', seconds: 4.4 },
    { id: 'noai', text: 'But the tool itself uses no AI. Fixed rules do the maths.' },
  ] },
  { id: 'limits', title: 'Limits', screen: 'Limits card', lines: [
    { id: 'estimate', text: 'It is an estimate, not financial advice. It works only on the demo site.' },
    { id: 'people', text: 'Six people tried it, three of them studying in the US, and Prince fixed what confused them.' },
    { id: 'unchecked', text: 'No aid expert has checked it yet.' },
  ] },
  { id: 'close', title: 'The last line', screen: 'The panel again, zoom on “Drop anyway”, then the closing card with the link', lines: [
    { id: 'anyway', text: 'Nina can still drop anyway. The student decides.' },
    { id: 'end', text: 'But before you drop a class, know the price. Thank you.' },
  ] },
];

/** Words a second. Slow on purpose: about 150 spoken words a minute. */
const PACE = 2.5;
const GAP = 0.3;
const SCENE_GAP = 0.25;
const START = 0.8;
const END_HOLD = 1.4;

/** "$2,515" is one word on paper but six in the mouth. */
export function spokenWords(text: string): number {
  return text.split(/\s+/).reduce((n, word) => {
    const digits = word.replace(/\D/g, '');
    if (digits === '') return n + (word.includes('/') ? 2 : 1);
    const value = Number(digits);
    const hundreds = value % 1000 >= 100 ? 2 : 0;
    const rest = value % 100 === 0 ? 0 : value % 100 > 20 && value % 10 !== 0 ? 2 : 1;
    return n + (value >= 1000 ? 2 : 0) + hundreds + rest + (word.startsWith('$') ? 1 : 0);
  }, 0);
}

export function cues(): Cue[] {
  let at = START;
  return SCENES.flatMap((scene) => {
    const list = scene.lines.map((line) => {
      const from = at;
      const to = from + (line.seconds ?? Math.max(1.6, spokenWords(line.text) / PACE));
      at = to + GAP;
      return { ...line, scene: scene.id, from: round(from), to: round(to) };
    });
    at += SCENE_GAP;
    return list;
  });
}

export const videoSeconds = (): number => round((cues().at(-1)?.to ?? 0) + END_HOLD);
const round = (n: number): number => Math.round(n * 100) / 100;

const two = (n: number): string => String(n).padStart(2, '0');
const srtTime = (s: number): string => {
  const ms = Math.round(s * 1000);
  return `${two(Math.floor(ms / 3_600_000))}:${two(Math.floor(ms / 60_000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
};
export const clock = (s: number): string => `${Math.floor(Math.round(s) / 60)}:${two(Math.round(s) % 60)}`;

/** The table in docs/VIDEO_SCRIPT.md. */
export const table = (): string => ['| Time | On the screen | Say this |', '|---|---|---|', ...SCENES.map(({ id, title, screen, lines }) => {
  const mine = cues().filter((c) => c.scene === id);
  return `| ${clock(mine[0]?.from ?? 0)} to ${clock(mine.at(-1)?.to ?? 0)} | **${title}.** ${screen} | ${lines.map((l) => l.text).join('<br>')} |`;
})].join('\n');

export const srt = (): string => cues().map((c, i) => `${i + 1}\n${srtTime(c.from)} --> ${srtTime(c.to)}\n${c.text}\n`).join('\n');
