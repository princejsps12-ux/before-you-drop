import { WORDS, WORDS_TITLE } from '@before-you-drop/panel';

/** A native fold-out, so it opens by tap, keyboard and screen reader. */
export function Words() {
  return (
    <details className="details">
      <summary>{WORDS_TITLE}</summary>
      <ul className="reasons">{WORDS.map(({ word, meaning }) => <li key={word}><strong>{word}</strong><span>{meaning}</span></li>)}</ul>
    </details>
  );
}
