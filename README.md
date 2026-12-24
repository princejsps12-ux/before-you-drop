# Before You Drop

[![CI](https://github.com/princejsps12-ux/before-you-drop/actions/workflows/ci.yml/badge.svg)](https://github.com/princejsps12-ux/before-you-drop/actions/workflows/ci.yml)

**A US college student is about to drop a class. We show what it really costs in financial aid, and find the cheapest alternative.**

Built for Cosmo Hacks 2026 (solo, College division). This is **Phase 1: the rules engine and solver**. The web app and browser extension come next.

## See it work

Needs [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm ci
npm run options -- maya
```

```text
YOUR IDEA: Drop Chemistry today
  TOTAL COST (1 + 2)                               $2,364.37
  3. Loan access lost (not in the total)                $780
  The date matters: the same step on Sep 15, 2026 costs $240. Waiting saves $2,124.37.

BEST OPTION: Swap Chemistry for Psychology (late start) on Sep 10, 2026
  TOTAL COST (1 + 2)                                    $240
  3. Loan access lost (not in the total)                  $0
```

(Shortened. The command prints every line, the ranking, the reasons and the sources.)

Maya is fictional, and so are the other two students:

| Command | What it shows |
|---|---|
| `npm run options -- maya` | Dropping five days later is $2,124 cheaper, and a late-start class also protects loans |
| `npm run options -- jordan` | After the census date Pell is safe, but next term's loan is still cut |
| `npm run options -- sam` | Keeping one online class avoids the full-withdrawal rule completely |

Add `--today 2026-09-15` to try another date, `--all` for every option, or `--json` for data.

## What makes it different

- **It gives an answer, not only a warning.** It checks every group of classes, on every allowed day, with every late-start class. For Maya that is 1,403 options.
- **It keeps three things apart:** cash lost now, future risk, and loan access lost. Borrowing less is not the same as losing money, so loans are never in the total.
- **It covers the loan rule that started on 1 July 2026.** Part-time credits now cut the yearly loan limit, and the census date does not protect it.
- **Every result has an amount, a plain-English reason and an official source.**
- **No AI touches a number.** The same input always gives the same answer.

## How it is built

```text
packages/engine/
  src/rules/        five rule files, one per topic
  src/evaluate.ts   prices one option in three buckets
  src/solver.ts     lists, filters and ranks every option
  src/validate.ts   refuses input it cannot price
  src/students.ts   three fictional students
  bin/options.ts    the command
  test/             official examples, boundaries, separate checker
apps/web, apps/extension   empty until Phase 2
```

The engine has no runtime dependencies. Lint rules block network, clock and random calls inside it.

```bash
npm run check
```

This runs strict type checks, lint and all tests. The tests include the government's own worked examples and a second calculator, written separately, that confirms no option beats the solver on 400 random students.

## Documents

- [docs/RULES.md](docs/RULES.md): every rule, its source, the date checked, and what is unverified
- [docs/EXPLAIN.md](docs/EXPLAIN.md): the whole project in very simple English
- [docs/REVIEW.md](docs/REVIEW.md): the self-review and what it changed
- [docs/AI_USE.md](docs/AI_USE.md): how AI was used

## Limits

This is an estimate, not financial advice. School settings must come from the student's own school, and future risk uses the student's own grade guesses. Always check with the financial aid office before dropping. [Phase 1 does not cover everything](docs/RULES.md#not-covered-in-phase-1).

## License

[MIT](LICENSE)
