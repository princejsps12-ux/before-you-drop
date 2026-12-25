/* The cards of the video and the architecture picture, in the colours and fonts of the site. */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const fonts = path.join(import.meta.dirname, '../../node_modules/@fontsource-variable');
const font = (name: string, file: string): string =>
  `@font-face { font-family: '${name}'; font-weight: 100 900; src: url(data:font/woff2;base64,${readFileSync(path.join(fonts, file)).toString('base64')}) format('woff2'); }`;
const FONTS = font('Archivo', 'archivo/files/archivo-latin-wght-normal.woff2') + font('Public Sans', 'public-sans/files/public-sans-latin-wght-normal.woff2');

const CSS = `${FONTS}
* { box-sizing: border-box; margin: 0; }
body { width: 100vw; height: 100vh; background: #f1f4f5; color: #17191e; font: 400 38px/1.4 'Public Sans'; display: grid; place-content: center; padding: 60px 150px 190px; }
body.signal { background: #ffd21f; }
h1, h2, .huge { font-family: Archivo; font-weight: 800; letter-spacing: -.025em; line-height: 1.04; }
h1 { font-size: 150px; } h2 { font-size: 76px; }
.huge { font-size: 300px; line-height: .95; }
.mark { width: 120px; height: 120px; border-radius: 26px; background: linear-gradient(#ffd21f 0 0) 32% 50% / 18% 50% no-repeat, linear-gradient(#ffd21f 0 0) 68% 50% / 18% 50% no-repeat, #17191e; margin-bottom: 44px; }
.who { margin-top: 40px; font-size: 44px; font-weight: 600; } .soft { color: #555b66; } .source { margin-top: 44px; font-size: 30px; color: #555b66; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 44px; width: 1560px; margin-top: 56px; }
.card { background: #fff; border: 2px solid #d5dadd; border-radius: 20px; padding: 48px 52px; display: grid; gap: 14px; align-content: start; }
.card strong { font: 800 150px/1 Archivo; letter-spacing: -.03em; } .card h3 { font: 750 54px/1.15 Archivo; }
.card.go { border: 5px solid #0a6148; } .tag { font-size: 32px; font-weight: 700; color: #555b66; } .go .tag { color: #0a6148; }
ul { list-style: none; padding: 0; margin-top: 50px; display: grid; gap: 26px; width: 1500px; }
li { background: #fff; border-left: 14px solid #ffd21f; border-radius: 8px; padding: 26px 38px; font-size: 44px; font-weight: 600; }
.off { opacity: 0; }
.url { margin-top: 48px; font: 750 62px/1.2 Archivo; }
`;
const page = (body: string, kind = '', css = ''): string => `<!doctype html><meta charset="utf-8"><style>${CSS}${css}</style><body class="${kind}">${body}</body>`;

export type Part = 'engine' | 'solver' | 'shared' | 'none';

/** How the parts fit together. `on` marks one part in yellow. */
export function architecture(on: Part = 'none', size: 'video' | 'image' = 'video'): string {
  const box = (x: number, y: number, w: number, h: number, title: string, lines: string[], lit: boolean, kind = ''): string => `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" class="box ${lit ? 'lit' : ''} ${kind}"/>
    <text x="${x + 28}" y="${y + 56}" class="t">${title}</text>
    ${lines.map((l, i) => `<text x="${x + 28}" y="${y + 98 + i * 36}" class="l">${l}</text>`).join('')}`;
  const arrow = (d: string): string => `<path d="${d}" class="a" marker-end="url(#h)"/>`;
  const shared = on === 'shared';
  const svg = `<svg viewBox="0 0 1500 800" width="${size === 'video' ? 1580 : 1410}">
    <defs><marker id="h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="#173f4d"/></marker></defs>
    ${box(10, 90, 390, 164, 'Demo portal', ['The website, with the', 'results page and email'], shared)}
    ${box(10, 330, 390, 164, 'Browser extension', ['Chrome and Edge, only', 'on the demo site'], shared)}
    ${box(530, 192, 390, 196, 'Shared panel', ['Pauses the Drop click', 'and shows the price.', '“Drop anyway” works.'], shared)}
    <rect x="1050" y="90" width="440" height="430" rx="14" class="frame"/>
    <text x="1074" y="136" class="t">Engine</text><text x="1206" y="136" class="l">No AI, no network</text>
    ${box(1074, 160, 392, 158, 'Rules', ['Federal aid rules, each', 'linked to its source'], on === 'engine')}
    ${box(1074, 338, 392, 158, 'Solver', ['Checks every option', 'on every allowed day'], on === 'solver')}
    ${arrow('M400 170 H460 V260 H524')} ${arrow('M400 410 H460 V320 H524')} ${arrow('M920 290 H1044')}
    ${arrow('M205 90 V40 H1270 V84')}
    ${arrow('M205 490 V590')} ${arrow('M400 680 H524')}
    ${box(10, 596, 390, 160, 'Our server', ['Checks the question', 'and the answer'], false)}
    ${box(530, 596, 390, 160, 'GradBuddy', ['Plans the loan before', 'and after the drop'], false)}
    <text x="960" y="668" class="l">The panel never waits for this part.</text><text x="960" y="706" class="l">If GradBuddy is down, only the</text><text x="960" y="744" class="l">debt estimate is missing.</text>
  </svg>`.replace('M205 490 V590', 'M10 170 H-14 V676 H4');
  return page(`<h2>How it works</h2>${svg}`, '', `
    body { padding: ${size === 'video' ? '30px 120px 150px' : '40px 40px'}; justify-items: center; }
    h2 { justify-self: start; font-size: ${size === 'video' ? 60 : 64}px; margin-bottom: 14px; } svg { overflow: visible; }
    .box { fill: #fff; stroke: #173f4d; stroke-width: 2.5; } .lit { fill: #ffd21f; } .frame { fill: #e2eaed; stroke: #173f4d; stroke-width: 2.5; }
    .t { font: 750 34px Archivo; } .l { font: 400 27px 'Public Sans'; } .a { fill: none; stroke: #173f4d; stroke-width: 3.5; }`);
}

export const CARDS = {
  title: page('<div class="mark"></div><h1>Before You Drop</h1><p class="who">Prince Pandey, College/University division</p><p>Cosmo Hacks 2026, solo project</p>', 'signal'),
  fact: page('<p class="huge">2 in 3</p><h2>students dropped at least one class</h2><p class="source">5,900 students in one Texas community college district.<br>McKinney and others, Research in Higher Education, 2019 (ERIC EJ1206551)</p>'),
  tests: page('<h2>Tests run on every push to main</h2><div class="cols"><div class="card"><strong>166</strong><h3>unit tests</h3><p>With worked examples from the Federal Student Aid Handbook</p></div><div class="card"><strong>113</strong><h3>browser tests</h3><p>Desktop, phone size and the real extension</p></div></div>'),
  ai: (second: boolean): string => page(`<h2>How AI was used</h2><div class="cols"><div class="card"><p class="tag">Building it</p><h3>Claude Code wrote the code</h3><p>Also the tests and documents, from instructions Prince planned with Claude. Prince chose the idea, the rules to cover and the design goals.</p></div><div class="card go ${second ? '' : 'off'}"><p class="tag">Inside the tool</p><h3>No AI</h3><p>Fixed rules and fixed text. The same input always gives the same answer.</p></div></div>`),
  limits: (more: 0 | 1 | 2): string => page(`<h2>Limits</h2><ul><li>An estimate, not financial advice</li><li>Works only on the demo site, with made-up students and colleges</li><li class="${more > 0 ? '' : 'off'}">Tried by six people Prince knows, three studying in the US</li><li class="${more > 1 ? '' : 'off'}">Not checked yet by an aid expert</li></ul>`),
  end: page('<div class="mark"></div><h1>Know the price<br>before you drop.</h1><p class="url">before-you-drop.vercel.app</p><p>Code: github.com/princejsps12-ux/before-you-drop</p>', 'signal', 'h1 { font-size: 132px; } .url { margin-top: 40px; } .mark { width: 90px; height: 90px; border-radius: 20px; margin-bottom: 34px; }'),
};

export const caption = (text: string): string => `<!doctype html><meta charset="utf-8"><style>${FONTS}
  body { margin: 0; width: 1920px; display: grid; justify-items: center; background: transparent; }
  p { margin: 0; max-width: 1480px; padding: 16px 34px 18px; border-radius: 14px; background: rgb(23 25 30 / .92); color: #fff; font: 600 42px/1.32 'Public Sans'; text-align: center; text-wrap: balance; }</style><p>${text.replace('Prince Pandey', 'Prince&nbsp;Pandey')}</p>`;
