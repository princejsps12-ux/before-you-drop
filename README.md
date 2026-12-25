# Before You Drop

[![CI](https://github.com/princejsps12-ux/before-you-drop/actions/workflows/ci.yml/badge.svg)](https://github.com/princejsps12-ux/before-you-drop/actions/workflows/ci.yml)

**The Drop button does not show the price. We pause the click, show what dropping a class could cost in financial aid, and find the cheapest alternative.**

**[Try it live: before-you-drop.vercel.app](https://before-you-drop.vercel.app)**. Click **See Nina's story**: five steps, under a minute, nothing to install.

**[Watch the video](https://youtu.be/f-2_2RLVH_o)** (2 minutes 49 seconds, with captions).

![Nina's story: her classes, the Drop button, the cost of $2,515, the best option at $240, and the email to the aid office](docs/images/story.gif)

Built for Cosmo Hacks 2026 (solo, College+ division). The students and colleges are made up. The federal rules are real.

## The problem

- **Dropping is common.** In a study of 5,900 students in one Texas community college district, two-thirds dropped at least one course ([Research in Higher Education, 2019](https://eric.ed.gov/?id=EJ1206551)).
- **One class can cut a grant.** Pell pays by credits: 12 credits pay 100%, 9 pay 75% ([FSA Handbook 2026-27](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol7/ch3-pell-grant-enrollment-intensity-and-cost-attendance)). A school may count your credits again until a date it chooses, often called the census date ([same Handbook, Chapter 7](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol7/ch7-initial-calculations-recalculations-and-overawards)).
- **One class can now cut a loan too.** Since 1 July 2026, studying part-time lowers the yearly federal loan limit ([34 CFR 685.203(m)](https://www.ecfr.gov/current/title-34/section-685.203)).
- **The date matters.** For Maya, one of our made-up students, the same drop is estimated at $2,364.37 today and $240 five days later.

A student has to put all of this together at the moment of the click.

### What already exists, and what we add

We looked at these sites on 25 December 2026.

| Tool | What it does well | What we add |
|---|---|---|
| [StudentAidGuard](https://studentaidguard.com/) | Free simulator for six schedule changes, such as a drop or a withdrawal. Shows the change in Pell, loan and SAP warnings, and a next step. Also offers versions for advisors and college portals | We start at the Drop button itself. We price every alternative on every allowed date, count scholarships and refunds, and link each federal rule to its source |
| [UNCW's withdrawal calculator](https://www.uncw.edu/seahawk-life/money-matters/financial-aid/applying-receiving/withdrawals) | A real school's own spreadsheet for students who withdraw, updated every term | We also price dropping one class, swapping it, or waiting for a better date, and show it at the click |

They work for real students today. We are a demo with made-up schools. That is the honest difference in the other direction. We did not check every college's website, so some Drop buttons may warn students already.

## How it works

1. **Pause.** The student clicks Drop. The panel opens before anything happens. "Drop anyway" always works, even if our code fails.
2. **Price.** The engine keeps three things apart: cash lost now, future risk, and loan access lost. A risk is always labelled as a risk, with the assumption behind it.
3. **Compare.** It checks every group of classes, on every allowed day, with every late-start class. For Nina that is 1,403 options.
4. **Explain.** Every amount has a plain reason. Federal rules link to the official text. School and scholarship rules are marked as made up.
5. **Say what depends on the school.** For Nina, $775 of Pell rests on going to the new class. The panel says so beside the best option, and the email asks about it.
6. **Write the email** to the aid office, with the student's dates, amounts and questions.

[GradBuddy](https://gradbuddy.io) adds one more number: what borrowing the lost money could add to the total paid back. The panel never waits for it, and shows no number if it is down.

| Student | What it shows |
|---|---|
| Nina | One option is far better: a swap costs $240, the next best $1,740 |
| Maya | Dropping five days later is $2,124.37 cheaper |
| Jordan | After the census date Pell is safe, but next term's loan is still cut |
| Sam | Keeping one online class avoids the full-withdrawal rule completely |

## Architecture

```mermaid
flowchart LR
  click["Click on Drop"] --> guard["packages/panel<br/>pauses the click, draws the panel"]
  guard --> engine["packages/engine<br/>rules and solver<br/>no network, no clock, no AI"]
  portal["apps/web<br/>demo portal and results page"] --> guard
  ext["apps/extension<br/>Chrome and Edge, only on the demo site"] --> guard
  portal --> engine
  portal --> server["/api/debt<br/>checks input and answer"]
  server --> gb["GradBuddy<br/>loan planner"]
```

The portal and the browser extension run the same panel and the same engine. There is no database and no account.

## Why no AI does the maths

- **The same input must give the same answer.** A student may act on this number. Fixed code can be tested and repeated.
- **Every rule needs a source.** Each federal rule in the code points to its official text.
- **The words are fixed too.** Reasons and the email come from templates, so nothing is made up.

## Tests

- **166 unit tests.** They include the government's own worked examples for Pell, loans, SAP and withdrawals.
- **A second calculator**, written separately, confirms that no option beats the solver on 400 random students.
- **113 browser tests** on desktop, on a phone size and with the real extension: the story, drop anyway, GradBuddy down, keyboard only, dates in other countries, and automatic accessibility checks in light and dark mode.
- **Lighthouse on the live site**, four pages, on mobile and desktop: Performance 99 to 100, Accessibility 100, Best Practices 100, SEO 100.

The unit and browser tests run on every push to `main`. The counts and scores are from 25 December 2026.

## What people told us and what we changed

Six people tried the live site: friends, family and college contacts. It is a small group, and they are not aid experts. None told us that they get a Pell Grant.

- Raghav, MUJ senior studying in the US: "One thing I didn't understand was whether dropping a subject would affect my scholarship directly or only if I go below the required credits." **Now** the panel says that this scholarship needs 12 credits and that dropping leaves 9. It also says that staying at 12 or more does not cost it.
- Rohit, family member living in the US, translated from Hindi: "It was not clear whether the amount shown is the exact loss or an estimate." **Now** "Estimated" is right beside the big number.
- Aditya, friend studying in the US: "this would've actually been helpful during my first semester lol. I think you should also mention that refund policies can differ depending on the university and when you're dropping the class." **Now** the refund line says that refund rules and dates differ by college.

All six people agreed to be quoted by first name. The comments from Ananya, Harsh and Sneha, and the commit that answers all six, are in [docs/FEEDBACK.md](docs/FEEDBACK.md).

## Limits

- **It is an estimate, not financial advice.** Check with the financial aid office before you drop.
- **No aid professional has checked it yet.** The six people who tried it are people we know, and none told us that they get a Pell Grant. [docs/FEEDBACK.md](docs/FEEDBACK.md) has the questions we want to ask an aid office.
- **It works only on our demo portal.** A real college would have to share its dates, prices and refund rules.
- **Future risk uses the student's own grade guesses.**
- [What it does not cover](docs/RULES.md#not-covered), for example state grants and graduate students.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm ci
npm run build
npm start
```

Open `http://localhost:3000`.

| Command | What it does |
|---|---|
| `npm run check` | Type checks, lint and unit tests |
| `npx playwright install chromium webkit`, then `npm run test:e2e` | Browser tests (run `npm run build` first) |
| `npm run options -- nina` | The engine alone, in the terminal. Add `--today 2026-09-15`, `--all` or `--json` |

**The browser extension:** download the zip from the [latest release](https://github.com/princejsps12-ux/before-you-drop/releases/latest) and follow its [four steps](apps/extension/README.md). It runs only on the live demo. We tested it in Chrome 159 and Edge 158 on a Mac.

## AI use

The product uses no AI. It was built with Claude Code, from instructions that the entrant planned with Claude. [docs/AI_USE.md](docs/AI_USE.md) says who did what.

## Credits

- Rules: [Federal Student Aid Handbook](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027), [eCFR](https://www.ecfr.gov/current/title-34) and [studentaid.gov](https://studentaid.gov)
- Debt estimates: [GradBuddy](https://gradbuddy.io)
- Fonts: [Archivo](https://github.com/Omnibus-Type/Archivo) and [Public Sans](https://github.com/uswds/public-sans), both under the SIL Open Font License
- Built with Next.js, React, esbuild, Vitest and Playwright. The video also uses sharp and ffmpeg. Its voice is AI-made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)

More to read: [every rule and its source](docs/RULES.md), [the project in simple English](docs/EXPLAIN.md), [the debt estimate](docs/GRADBUDDY.md), [the self-review](docs/REVIEW.md), [the video script](docs/VIDEO_SCRIPT.md).

[MIT license](LICENSE)
