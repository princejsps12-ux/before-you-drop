# Before You Drop

[![CI](https://github.com/princejsps12-ux/before-you-drop/actions/workflows/ci.yml/badge.svg)](https://github.com/princejsps12-ux/before-you-drop/actions/workflows/ci.yml)

**A US college student is about to drop a class. We pause the click, show what it could cost in financial aid, and find the cheapest alternative.**

**[Try it live: before-you-drop.vercel.app](https://before-you-drop.vercel.app)**. Pick **Nina** and click **Drop** next to Chemistry. Nothing to install.

![The panel over the Drop button: dropping Chemistry today could cost $2,515, the best option costs $240](docs/images/panel.png)

Built for Cosmo Hacks 2026 (solo, College division). The students and colleges are made up. The rules are real.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm ci
npm run build
npm start
```

Open `http://localhost:3000`. The four students show different things:

| Student | What it shows |
|---|---|
| Nina | One option is far better: a swap costs $240, the next best $1,740 |
| Maya | Dropping five days later is $2,124 cheaper |
| Jordan | After the census date Pell is safe, but next term's loan is still cut |
| Sam | Keeping one online class avoids the full-withdrawal rule completely |

To try the real browser extension, follow [apps/extension](apps/extension/README.md). For the engine alone, run `npm run options -- nina` (add `--today 2026-09-15`, `--all` or `--json`).

## What it does

- **Pauses Drop, never blocks it.** "Drop anyway" always works, even if our code fails.
- **Gives an answer, not only a warning.** It checks every group of classes, on every allowed day, with every late-start class. For Nina that is 1,403 options.
- **Keeps three things apart:** cash lost now, future risk, and loan access lost. A risk is always labelled as a risk, with the assumption behind it.
- **Covers the loan rule that started on 1 July 2026.** Part-time credits now cut the yearly loan limit, and the census date does not protect it.
- **Says what it does not know.** Four points are not settled by official sources. When one changes a result, the page says "Ask your aid office".
- **Shows the effect on student debt,** with a live plan from [GradBuddy](https://gradbuddy.io) before and after. If GradBuddy is down, it says so and shows no number.
- **Writes the email to the aid office,** with the student's dates, amounts and questions.
- **No AI touches a number or a sentence.** The same input always gives the same answer.

## How it is built

```text
packages/engine    the rules and the solver. No network, clock or random calls
packages/panel     the pause and the panel, used by both the portal and the extension
apps/web           the demo portal (Next.js) and our server call to GradBuddy
apps/extension     Manifest V3, no permissions, runs only on the demo portal
e2e                browser tests on desktop, phone and with the real extension
```

```bash
npm run check
```

This runs strict type checks, lint and the unit tests. They include the government's own worked examples, and a second calculator, written separately, that confirms no option beats the solver on 400 random students.

```bash
npx playwright install chromium webkit
```

```bash
npm run build && npm run test:e2e
```

This runs the browser tests: click Drop, choose the better option, drop anyway, GradBuddy down, keyboard only, and automatic accessibility checks.

## Documents

- [docs/RULES.md](docs/RULES.md): every rule, its source, the date checked, and what is unverified
- [docs/EXPLAIN.md](docs/EXPLAIN.md): the whole project in very simple English
- [docs/GRADBUDDY.md](docs/GRADBUDDY.md): how the debt estimate works, and its limits
- [docs/REVIEW.md](docs/REVIEW.md): the self-review and what it changed
- [docs/AI_USE.md](docs/AI_USE.md): how AI was used

## Limits

This is an estimate, not financial advice. School settings must come from the student's own school, and future risk uses the student's own grade guesses. Always check with the financial aid office before dropping. [It does not cover everything](docs/RULES.md#not-covered).

## License

[MIT](LICENSE)
