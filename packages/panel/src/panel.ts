import { isMadeUp, usd, type Option } from '@before-you-drop/engine';
import { PANEL_CSS } from './styles.ts';
import type { DropView, Reason } from './view.ts';
import { NEXT_LINK, NEXT_STEP, WORDS, WORDS_TITLE } from './words.ts';

export interface PanelSettings {
  /** Gets the focus back when the panel closes. */
  opener: HTMLElement;
  /** Works out the cost. If it throws, the panel says so and the student can still drop. */
  load: () => DropView;
  onDropAnyway: () => void;
  onChoose: (option: Option) => void;
  onClose: () => void;
  /** Leave out if the page has no results page. */
  onSeeAll?: () => void;
  /** Address of the ready-made email. Leave out if the page has none. */
  emailHref?: string;
}

export interface Panel {
  /** Adds one line about debt. It may come late or never, so nothing waits for it. */
  showBorrowing: (line: string) => void;
}

type Child = Node | string | null;

/** Builds elements with text only. No HTML strings, so page data can never become markup. */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children.filter((c) => c !== null));
  return element;
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const element = h('button', { type: 'button', class: className }, label);
  element.addEventListener('click', onClick);
  return element;
}

const sourceLink = ({ source }: Reason): HTMLElement =>
  isMadeUp(source)
    ? h('span', { class: 'source' }, source.title)
    : h('a', { class: 'source', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, source.title, h('span', { class: 'hidden' }, ' (opens in a new tab)'));

const reasonItem = (r: Reason): HTMLElement => h('li', {}, r.amount === '' ? null : h('strong', {}, r.amount), h('span', {}, r.text), sourceLink(r));

function costBlock(v: DropView, borrowing: HTMLElement): HTMLElement {
  const cash = Math.max(0, v.cashCents);
  const bar = h('div', { class: 'bar', 'aria-hidden': 'true' });
  for (const [kind, cents] of [['cash', cash], ['risk', v.riskCents]] as const) {
    if (cents <= 0) continue;
    const part = h('span', { class: kind });
    part.style.flexGrow = String(cents);
    bar.append(part);
  }
  return h(
    'div',
    { class: 'cost' },
    h('p', { class: 'totalline' }, h('strong', { class: 'total' }, v.total), h('span', {}, 'Estimated')),
    bar.childElementCount > 0 ? bar : null,
    h(
      'dl',
      { class: 'split' },
      h('div', {}, h('dt', {}, h('i', { class: 'key cash', 'aria-hidden': 'true' }), v.cashCents < 0 ? 'Cash back now' : 'Cash lost now'), h('dd', {}, usd(Math.abs(v.cashCents)))),
      h('div', {}, h('dt', {}, h('i', { class: 'key risk', 'aria-hidden': 'true' }), 'At risk later, not certain'), h('dd', {}, usd(v.riskCents))),
    ),
    v.cashCents > 0 ? borrowing : null,
  );
}

function bestBlock(v: DropView, choose: (option: Option) => void): HTMLElement {
  if (v.best === null) return h('section', { class: 'best' }, h('h3', {}, 'No option fits all your limits'), h('p', {}, 'Relax a limit in your details, or talk to your financial aid office.'));
  const { best } = v;
  if (v.bestIs === 'same') return h('section', { class: 'best' }, h('p', { class: 'tag' }, 'Best option we found'), h('h3', {}, 'Dropping today is already your cheapest option'), h('p', {}, best.reason));
  return h(
    'section',
    { class: 'best' },
    h('p', { class: 'tag' }, 'Best option we found'),
    h('h3', {}, best.heading),
    h('p', { class: 'bestcost' }, h('strong', {}, best.total), ' estimated', best.saving === '' ? null : h('span', { class: 'saving' }, best.saving)),
    h('p', {}, best.reason),
    best.condition === '' ? null : h('p', { class: 'condition' }, h('strong', {}, 'Depends on your school. '), best.condition),
    button('Choose this option', 'primary', () => { choose(best.option); }),
    best.warnings.length > 0 ? h('details', {}, h('summary', {}, 'Before you choose it'), h('ul', {}, ...best.warnings.map((w) => h('li', {}, w)))) : null,
  );
}

const nextStep = (emailHref: string | undefined): HTMLElement =>
  h('p', { class: 'next' }, h('strong', {}, NEXT_STEP), ...(emailHref === undefined ? [] : [' ', h('a', { href: emailHref }, NEXT_LINK)]));

function content(v: DropView, borrowing: HTMLElement, emailHref: string | undefined, choose: (option: Option) => void): HTMLElement[] {
  const details = (title: string, items: HTMLElement[], open = false): HTMLElement | null =>
    items.length === 0 ? null : h('details', open ? { open: '' } : {}, h('summary', {}, title), h('ul', { class: 'reasons' }, ...items));
  const parts = [
    costBlock(v, borrowing),
    v.problem === '' ? null : h('p', { class: 'problem' }, v.problem),
    bestBlock(v, choose),
    nextStep(emailHref),
    h('section', {}, h('h3', {}, 'Why it costs this much'), v.reasons.length === 0 ? h('p', {}, 'No rule takes money away for this step today.') : h('ul', { class: 'reasons' }, ...v.reasons.map(reasonItem)), v.loans === '' ? null : h('p', { class: 'note' }, v.loans)),
    details(WORDS_TITLE, WORDS.map(({ word, meaning }) => h('li', {}, h('strong', {}, word), h('span', {}, meaning)))),
    v.risks.length === 0 ? null : h('section', {}, h('h3', {}, 'What the risk assumes'), h('ul', { class: 'reasons' }, ...v.risks.map((r) => h('li', {}, h('strong', {}, `${r.amount} at risk`), h('span', {}, r.assumption))))),
    v.questions.length === 0
      ? null
      : h('section', { class: 'ask' }, h('h3', {}, 'Ask your aid office'), h('p', {}, 'Your school decides these points, or the official rules leave them open. They change the result.'), h('ul', {}, ...v.questions.map((q) => h('li', {}, h('strong', {}, q.question), h('span', {}, q.assumed))))),
    details('What does not change', v.unchanged.map(reasonItem)),
    details('Also know this', v.warnings.map((w) => h('li', {}, w))),
    h('p', { class: 'note' }, `This is an estimate, not financial advice. Check with your financial aid office before you drop.${v.fictional ? ' The student and the college are made up.' : ''}`),
  ];
  return parts.filter((p) => p !== null);
}

/** Opens the panel as a modal dialog in its own shadow root, so page styles cannot break it. */
export function openPanel(settings: PanelSettings): Panel {
  const host = h('div', { 'data-byd-panel': '' });
  const root = host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(PANEL_CSS);
  root.adoptedStyleSheets = [sheet];

  const title = h('h2', { id: 'title' }, 'Checking the real cost…');
  const body = h('div', { class: 'body', 'aria-live': 'polite', 'aria-busy': 'true' }, h('p', { class: 'loading' }, 'Comparing every option and date. Nothing has been dropped.'));
  const dialog = h('dialog', { 'aria-labelledby': 'title' });
  // Keeps its place from the start, so the buttons below never move when the answer arrives.
  const borrowing = h('p', { class: 'borrowing' });

  const finish = (after?: () => void): void => {
    dialog.close();
    after?.();
  };
  const actions = h(
    'div',
    { class: 'actions' },
    settings.onSeeAll ? button('See all options', 'secondary', () => { finish(settings.onSeeAll); }) : null,
    button('Drop anyway', 'secondary', () => { finish(settings.onDropAnyway); }),
    button('Cancel', 'quiet', () => { finish(); }),
  );
  dialog.append(h('div', { class: 'head' }, h('p', { class: 'brand' }, h('span', { class: 'pause', 'aria-hidden': 'true' }), 'Before You Drop', h('span', { class: 'state' }, 'Paused. Nothing is dropped yet.')), title), body, actions, h('slot'));
  dialog.addEventListener('close', () => {
    host.remove();
    if (settings.opener.isConnected) settings.opener.focus();
    settings.onClose();
  });
  root.append(dialog);
  document.body.append(host);
  try {
    dialog.showModal();
  } catch (error) {
    host.remove();
    throw error;
  }

  const show = (): void => {
    if (!dialog.open) return;
    try {
      const view = settings.load();
      title.textContent = `Dropping ${view.what} today could cost you`;
      body.replaceChildren(...content(view, borrowing, settings.emailHref, (option) => { finish(() => { settings.onChoose(option); }); }));
    } catch {
      title.textContent = 'We could not work out the cost';
      body.replaceChildren(h('p', { class: 'problem' }, 'Some details are missing or do not fit together, so we show no number instead of a wrong one. Check the student details, or ask your financial aid office. You can still drop the class.'));
    }
    body.setAttribute('aria-busy', 'false');
  };
  // Two frames, so the "checking" message is drawn before the work starts.
  requestAnimationFrame(() => requestAnimationFrame(show));

  return {
    showBorrowing: (line) => {
      if (line !== '') borrowing.replaceChildren(line, ' ', h('span', {}, 'Estimate by ', h('a', { href: 'https://gradbuddy.io', target: '_blank', rel: 'noopener noreferrer' }, 'GradBuddy', h('span', { class: 'hidden' }, ' (opens in a new tab)')), '.'));
    },
  };
}
