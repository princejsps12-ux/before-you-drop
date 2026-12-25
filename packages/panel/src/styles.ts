/** Styles for the panel. They live inside its shadow root and touch nothing on the page. */
export const PANEL_CSS = `
:host { all: initial; }
* { box-sizing: border-box; margin: 0; }
dialog {
  --ink: #17191e; --soft: #555b66; --line: #d9dce1; --card: #fff; --hover: #f0f1f3; --link: #0b4f9c;
  --signal: #ffd21f; --on-signal: #17191e; --signal-soft: #fff7d1;
  --loss: #b3261e; --loss-soft: #fbe3e0; --gain: #0a6148; --gain-hover: #084d39; --on-gain: #fff;
  --hatch: repeating-linear-gradient(135deg, var(--loss) 0 2px, var(--loss-soft) 2px 6px);
  color-scheme: light dark;
  width: min(35rem, 100vw - 1.5rem); max-height: min(52rem, 100dvh - 1.5rem);
  margin: auto; padding: 0; border: 0; border-radius: 10px; overflow: hidden;
  color: var(--ink); background: var(--card);
  font: 400 1rem/1.5 'Public Sans Variable', system-ui, -apple-system, 'Segoe UI', sans-serif;
  box-shadow: 0 1.5rem 4rem rgb(23 25 30 / .35);
}
@media (prefers-color-scheme: dark) {
  dialog {
    --ink: #eef2f3; --soft: #a8b4ba; --line: #31454d; --card: #14252c; --hover: #1e343d; --link: #93c8f4;
    --signal-soft: #33300f; --loss: #ff8f82; --loss-soft: #42211e; --gain: #5fd0a3; --gain-hover: #83dfba; --on-gain: #06251b;
  }
}
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgb(23 25 30 / .6); }
.head { color: var(--on-signal); background: var(--signal); padding: .875rem 1.5rem 1rem; }
.brand { display: flex; align-items: center; gap: .5rem; font-size: .875rem; font-weight: 700; }
.pause { width: .875rem; height: .875rem; border: solid currentColor; border-width: 0 .3125rem; }
.state { margin-left: auto; font-weight: 500; }
h2 { margin-top: .75rem; font: 700 1.375rem/1.2 'Archivo Variable', 'Public Sans Variable', system-ui, sans-serif; text-wrap: balance; }
h3 { font: 700 1.0625rem/1.3 'Archivo Variable', 'Public Sans Variable', system-ui, sans-serif; }
.body { flex: 1 1 auto; overflow-y: auto; padding: 1.125rem 1.5rem 1.5rem; display: grid; gap: 1.375rem; align-content: start; }
.loading { padding: 2.5rem 0; color: var(--soft); }
.totalline { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem .75rem; font-weight: 600; }
.total { font: 800 clamp(3rem, 14vw, 4.25rem)/1 'Archivo Variable', 'Public Sans Variable', system-ui, sans-serif; letter-spacing: -.02em; }
.bar { display: flex; gap: 2px; height: .75rem; margin-top: .875rem; }
.bar span { min-width: .5rem; border-radius: 2px; }
.cash { background: var(--loss); }
.risk { background: var(--hatch); }
.split { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: .75rem; }
dt { display: flex; align-items: center; gap: .4375rem; font-size: .875rem; color: var(--soft); }
dd { font-size: 1.25rem; font-weight: 700; }
.key { width: .75rem; height: .75rem; border-radius: 2px; flex: none; }
.borrowing { min-height: 3em; margin-top: .75rem; font-size: .9375rem; }
.borrowing span { color: var(--soft); }
.next, .condition { border-left: 4px solid var(--signal); padding-left: .75rem; }
.best { border: 2px solid var(--gain); border-radius: 8px; padding: 1rem 1.125rem; display: grid; gap: .5rem; }
.tag { font-size: .875rem; font-weight: 700; color: var(--gain); }
.best h3 { font-size: 1.25rem; }
.bestcost strong { font-size: 1.25rem; }
.saving { display: block; color: var(--gain); font-weight: 700; }
ul { padding: 0; list-style: none; display: grid; gap: .75rem; }
details ul, .ask ul { margin-top: .625rem; }
li > strong, li > span, li > a { display: block; }
.reasons { margin-top: .625rem; }
.reasons li { padding-top: .75rem; border-top: 1px solid var(--line); }
.source { margin-top: .1875rem; font-size: .875rem; color: var(--soft); }
a { color: var(--link); text-underline-offset: 2px; }
a.source { color: var(--link); }
.note { font-size: .875rem; color: var(--soft); }
section .note { margin-top: .75rem; }
.ask { background: var(--signal-soft); border-radius: 8px; padding: 1rem 1.125rem; }
.problem { background: var(--loss-soft); border-radius: 8px; padding: .75rem 1rem; }
summary { cursor: pointer; font-weight: 600; padding: .25rem 0; }
.actions { flex: none; display: flex; flex-wrap: wrap; gap: .5rem; padding: .75rem 1.5rem; border-top: 1px solid var(--line); background: var(--card); }
button { font: inherit; font-weight: 600; line-height: 1.2; min-height: 2.75rem; padding: .5rem 1rem; border-radius: 6px; cursor: pointer; border: 1.5px solid var(--ink); background: var(--card); color: var(--ink); }
button.primary { background: var(--gain); border-color: var(--gain); color: var(--on-gain); }
button.quiet { border-color: transparent; margin-left: auto; text-decoration: underline; text-underline-offset: 3px; }
@media (hover: hover) {
  button:hover { background: var(--hover); }
  button.primary:hover { background: var(--gain-hover); border-color: var(--gain-hover); }
}
:focus-visible { outline: 3px solid var(--link); outline-offset: 2px; }
.hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@media (max-width: 30rem) {
  dialog { width: 100vw; max-width: 100vw; max-height: 94dvh; margin: auto 0 0; border-radius: 12px 12px 0 0; }
  .head, .body, .actions { padding-left: 1rem; padding-right: 1rem; }
  .state { margin-left: 0; }
  .brand { flex-wrap: wrap; }
  .actions button { flex: 1 1 auto; margin: 0; padding-inline: .625rem; font-size: .9375rem; }
}
@media (forced-colors: active) { .bar span, .key { forced-color-adjust: none; } }
`;
