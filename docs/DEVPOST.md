# Text for Devpost

How to use this page:

1. Paste your YouTube link beside **Video** below. It is the only thing still missing.
2. Copy the short fields one by one. Copy the long text in one piece.
3. Check that no square brackets with your name are left before you submit.

## Short fields

**Project name:** Before You Drop

**Tagline:** See what dropping a class could cost in financial aid, before you click Drop. Then see the cheapest option.

**Built with:** typescript, react, next.js, node.js, chrome-extension, gradbuddy, vercel, vitest, playwright, github-actions, claude-code

**Links**

- Live demo: https://before-you-drop.vercel.app
- Code: https://github.com/princejsps12-ux/before-you-drop
- Browser extension: https://github.com/princejsps12-ux/before-you-drop/releases/latest

**Video:** [PRINCE: Paste your YouTube link here.]

**Division:** College/University (the official name is College+)

**Team:** solo, Prince Pandey

**Sponsor track:** GradBuddy

## The long text ("About the project")

Copy everything between the two lines.

---

## Inspiration

While exploring ideas for this hackathon, I learned that dropping a single class can affect a US student's financial aid. It surprised me that such a normal decision could cost so much. I wanted to build something that helps students avoid that.

In a study of 5,900 students in one Texas community college district, two out of three dropped at least one class ([source](https://eric.ed.gov/?id=EJ1206551)). In the US, one dropped class can cut a grant, end a scholarship and lower the next loan. The Drop button does not say that.

## Who it is for

US college students who get financial aid and want to drop a class. It helps at the moment of the click.

## What it does

Nina is a made-up student. Nina is failing Chemistry and clicks **Drop** on a demo college website.

1. **It pauses the click.** Nothing is dropped yet.
2. **It shows the price.** Dropping today could cost **$2,515**. $1,285 is lost now, by the rules. $1,230 is only a risk, and it may never happen. The tool always shows the two parts apart.
3. **It finds the best option.** A swap to a class that starts later costs about **$240**. This is true only if Nina goes to that class and the school counts it. If not, Nina loses $775 more. The tool says so next to the price.
4. **It shows that the date matters.** Five days later, the same drop is $1,740.
5. **It shows the debt.** GradBuddy estimates what borrowing the lost money could add.
6. **It writes an email** to the financial aid office, with the questions to ask.

"Drop anyway" always works. The student decides.

It is a website and a real browser extension. Both work only on my demo college site. The students and colleges are made up. The federal rules are real, and each one links to its official source.

## How GradBuddy helps students decide how to pay

A student who loses aid must find the money somewhere. I ask GradBuddy one question: **if the student borrows it, how much more is there to pay back?**

My server asks the GradBuddy API for a loan plan before the drop. Then it asks again, with only the lost aid and the tuition changed. The difference is the answer.

- **Drop Chemistry today:** $1,285 lost now. If Nina borrows it, about $1,600 more to pay back.
- **Swap to the later class:** $240 to pay now. If Nina borrows it, about $297 more to pay back.

Now Nina can compare three ways: pay from savings, borrow, or choose the cheaper option first. Nina also sees that the drop leaves $780 less to borrow in federal loans this year.

GradBuddy does not know my made-up colleges, so a real college's costs stand in for them. The result is an estimate, not a bill. No student name is ever sent.

## How I built it

I made the decisions and gave the instructions. Claude Code wrote the code.

- **Rules engine.** It prices every choice with the US rules for Pell Grants, federal loans, academic progress and withdrawals. The school's own rules are settings.
- **Solver.** It checks every group of classes, on every allowed day, with every late-start class. For Nina, that is 1,403 options.
- **One shared panel.** The website and the extension run the same code.
- **Website.** Next.js and React on Vercel. There is no database and no account.
- **Tests.** 166 unit tests and 113 browser tests. Some use the government's own worked examples. A second calculator, written separately, confirms the solver's answer for 400 random students.

## How AI was used

- **Inside the tool: no AI.** Fixed rules do the maths, so the same question always gets the same answer.
- **To build it: a lot.** I used Claude Code (Claude Opus 5.6). From instructions I planned with Claude, it wrote the code, the tests and the documents. It also wrote the video script and most of this text, and filmed the website.
- **Before the code.** I also used Claude to explore and compare ideas, plan the work and write the prompts.
- **What I did.** I chose the idea, the rules to cover, the kinds of options, the three kinds of cost, the privacy rules and the tests to ask for. The personal answers are my own. Claude edited them for clarity.
- **The voice in the video.** It is AI-made with Kokoro, a free speech model that ran on my computer.
- **How mistakes were limited.** Each federal rule was compared with the official text. But the same AI wrote the code and the second calculator, so a shared mistake is still possible.

## What people told us and what we changed

Six people tried the live site: my friends, family and college contacts. It is a small group, and they are not aid experts. None told me that they get a Pell Grant.

- Raghav, MUJ senior studying in the US: "One thing I didn't understand was whether dropping a subject would affect my scholarship directly or only if I go below the required credits." **Now** the panel says that this scholarship needs 12 credits and that dropping leaves 9. Staying at 12 or more does not cost it.
- Rohit, family member living in the US, translated from Hindi: "It was not clear whether the amount shown is the exact loss or an estimate." **Now** "Estimated" is right beside the big number.
- Aditya, friend studying in the US: "this would've actually been helpful during my first semester lol. I think you should also mention that refund policies can differ depending on the university and when you're dropping the class." **Now** the refund line says that refund rules and dates differ by college.

All six people agreed to be quoted by first name. Ananya, Harsh and Sneha sent comments too: [all six comments and the changes](https://github.com/princejsps12-ux/before-you-drop/blob/main/docs/FEEDBACK.md)

## Challenges I ran into

The hardest part was understanding the US financial aid system, because I study in India. I had to learn the rules, the credit requirements, and how the drop date changes the cost. Making the calculations reliable took a lot of testing.

Four problems that had to be solved:

- **A risk is not a loss.** At first, a risk could be read as a certain cost. Now money lost now is a solid bar, and a risk is a striped bar.
- **One loss was counted many times.** GradBuddy repeats a yearly amount in every college year. In one test, a single loss looked like $5,397 more to pay back instead of $2,397. Now it counts once.
- **A class that has not started yet.** Nina's best option depends on going to the new class. That warning was hidden in a closed list. Now it is next to the price and in the email.
- **10/09 can be two dates.** It is 9 October in the US and 10 September in many other countries. Now every date has the month in words.

## What I'm proud of

I turned an idea into a working product that doesn't just warn students about losing aid, but also helps them find a better option. Seeing it improve from real feedback was very satisfying.

- The student is never blocked. "Drop anyway" works even when my code fails, and a test checks that.
- The tool says what it does not know, right next to the number.

## What I learned

I learned how financial aid works in the US. I also learned that building with AI is not just about getting code generated. You still have to understand the logic, question the results, test properly, and check that the product solves the real problem.

Three rules that shaped the project:

- There is no national census date. Each school can choose the day after which a drop no longer changes the Pell Grant.
- Since 1 July 2026, studying part-time also lowers the yearly federal loan limit.
- The census date can protect a Pell Grant, but it does not protect the next loan payment.

## Limits

It is an estimate, not financial advice. No aid expert has checked it yet. Six people I know tried it, and none told me that they get a Pell Grant. It does not cover everything, for example state grants and graduate students.

## When it was made

Earlier work: none. I started this project during the hackathon.

The first commit is from 25 December 2026. The event started on 19 December 2026.

## What's next

- Ask an aid expert, and students who get a Pell Grant, to check it. The questions are ready in the repository.
- Connect it to one real college. The college would have to share its dates, prices and refund rules.
- Add state grants and graduate students.

---

## Pictures

They are in `~/Projects/before-you-drop-submission/images`. Upload them in this order. Use `1-home.png` as the thumbnail too.

| File | Caption |
|---|---|
| `1-home.png` | The first page: $2,515 to drop today, about $240 to swap. Nina is a made-up student |
| `2-drop-panel.png` | The click is paused. Solid red is lost now. Striped red is only a risk |
| `3-dates.png` | The date changes the price: the same drop on different days |
| `4-all-options.png` | Every option, cheapest first, with the reason it won or lost |
| `5-debt.png` | What borrowing could add, estimated by GradBuddy |
| `6-architecture.png` | How it works: one engine for the website and the extension |
