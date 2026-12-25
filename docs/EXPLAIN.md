# The project in simple English

Read this to explain every part to a judge.

## The problem in one minute

A student is failing a class and wants to drop it. The website has a "Drop" button. It does not say what happens to the student's money.

Dropping one class can cut a grant, end a scholarship, and reduce next term's loan. The same step a few days later can cost much less. A student may find out only when the bill comes.

**Our tool pauses the click, shows what it could cost, and then finds the cheapest alternative.** The student always decides. "Drop anyway" always works.

## Words to know

| Word | Meaning |
|---|---|
| Credits | The size of a class. Most classes are 3 credits. Full-time is usually 12 |
| Pell Grant | Free money from the government. No need to pay it back |
| Direct Loan | Money from the government that must be paid back |
| Census date | The day a school counts your credits for Pell |
| "W" | A mark on your record. You left the class. It is not a grade |
| SAP | Satisfactory Academic Progress. You must pass enough classes to keep aid |
| Title IV | The legal name for federal student aid |

## The five rules

### 1. Pell Grant: more credits, more money

Pell pays by percentage. 12 credits pay 100%. 9 credits pay 75%.

**Example:** Maya's full award is $7,395 a year, so $3,697.50 a term. She goes from 12 to 9 credits. 75% of $3,697.50 is $2,773.13. She loses **$924.37**.

If she drops **after** the census date, she loses **$0** of Pell. The school already counted her credits.

There is no national census date. Each school chooses.

A class that starts **after** the census date counts only if you go to it at least one day. If you never go, the school must take it out again.

### 2. Direct Loans: a new rule from 1 July 2026

If you study part-time, you can borrow less. The rule looks at the **whole year**, not one term.

**Example:** Maya has 9 credits now and 12 next term. That is 21 out of 24, or 88%. Her $6,500 limit becomes $5,720. She can borrow **$780 less**.

**The surprise:** the census date protects Pell, but it does not protect the next loan payment.

Under 6 credits is "below half-time". Then there is no new loan payment for that term.

### 3. SAP: pass enough classes

Schools check three things:

- **Pace:** did you finish enough of the classes you started?
- **GPA:** are your grades high enough?
- **Maximum time:** can you still finish within 150% of the normal length?

A "W" hurts pace but not GPA. An F hurts both.

### 4. Leaving every class: Return of Title IV Funds

This rule is used **only** when you leave **all** classes. You earn your aid day by day.

- Day 30 of 100: you earned 30%. Some of the rest goes back.
- More than 60% of the term: you earned all of it.

**Example:** Sam wants to leave three classes. Keeping just one means this rule is not used at all. That saves $787.32. Sam also has fewer credits to take again, so the full saving is $1,327.32.

### 5. Refunds and scholarships

The school's refund gets smaller with time, for example 100%, then 50%, then 0%. A scholarship may need 12 credits. Both are school rules, so the student enters them. We never guess them.

## The three buckets

We never mix these:

1. **Cash lost now:** grants and scholarships lost this term, and any change in the tuition bill.
2. **Future risk:** the price of taking missing credits again, and aid that may stop next term.
3. **Loan access lost:** money you can no longer borrow.

**Total cost = bucket 1 + bucket 2.** Loans are not in the total. Borrowing $780 less does not make you $780 poorer, because you would have to pay it back.

**A risk is not a certain cost.** We always call it "at risk" and show what we assumed. In pictures, cash lost now is solid red and risk is striped.

### Maya's numbers, line by line

| | Drop today (Sep 10) | Drop on Sep 15 | Keep every class |
|---|---|---|---|
| Pell | $924.37 lost | $0: credits were locked on Sep 14 | $0 |
| Scholarship now | $600 lost | $0: credits were checked on Sep 14 | $0 |
| Tuition | $240 back | $240 back | $0 |
| **Cash now** | **$1,284.37 lost** | **$240 back** | **$0** |
| Take 3 credits again | $480 at risk | $480 at risk | $480 at risk |
| Next term's scholarship | $600 at risk | $0 | $0 |
| **Future risk** | **$1,080** | **$480** | **$480** |

- **Why does keeping every class cost $480?** Maya expects an F in Chemistry. An F gives no credits, so the 3 credits must be taken again at $160 each. If Maya passes, this is $0.
- **Why is Sep 15 minus $240?** The school still refunds half of the $480 until Sep 18, and no aid is lost any more. So $240 comes back.

### Why there is a Nina

Maya's two best options tie at $240. So we made Nina, with the same school and the same rules. Only the student's facts are different: lower grades, a financial aid warning, and a scholarship that checks credits at the end of the term. Now waiting does not help. The best option costs $240 and the next one costs $1,740.

## The solver: how it finds the best answer

1. **List** every option: keep all, drop any group of classes, swap to a late-start class, or leave everything. It does this for every allowed day.
2. **Price** each one with the rules.
3. **Remove** options that break the student's limits, such as "I need 12 credits".
4. **Rank** the rest, cheapest first. If two cost the same, the one that protects more loan access wins.
5. **Explain** why each one won or lost, in dollars.

Why is the answer the best one? Because we check **all** the options on that list. There is no shortcut that could miss one. The computer does it in less than a second.

## What the student sees

1. **The first page.** It is online at [before-you-drop.vercel.app](https://before-you-drop.vercel.app). "See Nina's story" leads through everything in five steps. Or pick a student and use the demo college portal, which is made up.
2. **The panel.** The click is paused. The panel shows the cost in big numbers, what borrowing the loss could add, the best option, the reasons with links, and three buttons: "See all options", "Drop anyway" and "Cancel".
3. **The results page.** Quick links at the top lead to the best option, the dates, all options, the debt and the email. It shows every option, the price on each date, the questions for the aid office, the debt estimate and an email.

**Dates are always in words**, like Thu, Sep 10, 2026. 10/09 means 9 October in the US and 10 September in many other countries.

**The extension and the "Try without installing" switch use the same code.** The extension can read and change only the demo portal. It stores and sends nothing.

**If our code fails, the drop still goes through.** We would rather show nothing than block a student.

## The debt estimate

GradBuddy is another service. It plans student loans. We ask it for a plan before the drop and after it.

**Example:** dropping Chemistry costs Nina $1,285 now. If Nina borrows that money, GradBuddy says the debt grows by $1,285 and Nina pays back $1,600 more in total. With the best option it is only $297 more. The panel shows the $1,600 in one line, a moment after it opens. It never waits for GradBuddy.

We send only what GradBuddy can really show: lost grants, lost scholarships and tuition. We do not send risks or loan limits. The full method is in [GRADBUDDY.md](GRADBUDDY.md).

## How we know the numbers are right

- **Official examples.** The government publishes worked examples. Our code gives the same answers.
- **Edges.** We test 12 and 11 credits, 6 and 5 credits, the day before, on and after the census date, and the 60% point.
- **A second calculator.** We wrote a separate one just for testing. Both agree on every option for 400 random students.
- **Planted mistakes.** We put 14 bugs into copies of the code on purpose. The tests caught all 14.
- **A real browser.** Tests click through the site on a desktop and a phone size, and with the real extension.

## Where things are

| File | Job |
|---|---|
| `src/money.ts` | Counts in whole cents, so there are no rounding surprises |
| `src/dates.ts` | Counts calendar days |
| `src/sources.ts` | Links to the official pages |
| `src/rules/` | The five rules |
| `src/scenario.ts` | What we need to know about a student and a school |
| `src/validate.ts` | Stops bad input and says what is wrong |
| `src/evaluate.ts` | Prices one option |
| `src/solver.ts` | Finds the best option |
| `src/format.ts` | Turns the result into text |
| `src/students.ts` | Four made-up students |
| `src/explain.ts` | One plain sentence for each result |
| `src/openQuestions.ts` | The five things to ask the aid office |
| `src/email.ts` | The email template |

These are all in `packages/engine`. The other parts:

| Folder | Job |
|---|---|
| `packages/panel` | Pauses the click and draws the panel |
| `apps/web` | The demo portal, and the call to GradBuddy |
| `apps/extension` | The browser extension |
| `e2e` | The browser tests |

## The 10 hardest questions a judge could ask

**1. How do you know the numbers are right?**
The government publishes worked examples, and our code gives the same answers. A second calculator agrees on 400 random students. But the same AI wrote both, and no aid professional has checked the rules yet. Six people tried the site, and we made clear what confused them. They are friends, family and college contacts, not experts. See [FEEDBACK.md](FEEDBACK.md).

**2. Nina's best option uses a class that starts after the census date. Does Pell really count it?**
Yes, if Nina goes to that class at least one day. If not, the school must take those credits out, and Nina loses $775 more. We say this beside the best option and ask about it in the email.

**3. StudentAidGuard already exists. Why do we need this?**
It is a good free tool, and it covers many cases. You have to find it and know what to ask. We start at the Drop button, and we compare every other option and date, not only the one you typed.

**4. Would this work on a real college website today?**
No. It runs only on our demo portal, because the portal gives us the student's details. A real college would have to share its dates, prices and refund rules.

**5. You say $2,515. Will Nina really lose that?**
Not for sure. $1,285 is lost now. $1,230 is only a risk: it depends on grades and on what happens next term. That is why its bar is striped and never called a certain cost. The panel says "Estimated" right beside the number.

**6. Why is the lost loan money not in the total?**
Because a loan must be paid back. Borrowing $780 less does not make you $780 poorer. It can still hurt this term, so we show it on its own line.

**7. Why does keeping a failing class cost money?**
An F gives no credits, so you may need to pay for them again. We count that the same way for every option. That keeps the comparison fair.

**8. Why not use AI to work out the answer?**
AI can give a different answer each time, and it can be wrong with confidence. Money rules need the same answer every time, with a source. AI helped to build the project, and [AI_USE.md](AI_USE.md) says how.

**9. What happens if something breaks, or GradBuddy is down?**
The student's click still works. If we cannot work out a cost, we show no number instead of a wrong one. If GradBuddy is down, only its line is missing.

**10. What do you do with a student's data?**
It stays in the browser tab and is erased when the tab closes. For the debt estimate we send the college, major, degree, state, family income and the changed amounts to GradBuddy, never the name. If you typed your own details, we ask first.

## Say it in 20 seconds

> "Before you drop a class, you should know the price. Nina is about to drop Chemistry. It could cost $2,515. Swapping to a late-start class makes it $240. We pause the click, check every option on every allowed day, and link each federal rule to its official source."
