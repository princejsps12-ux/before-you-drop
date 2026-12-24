# The debt estimate from GradBuddy

GradBuddy plans student loans for a whole degree. We ask it one question: **how much more would this student owe if the lost money had to be borrowed?**

We read the [API description](https://plan.gradbuddy.io/openapi.yaml) and tested the live service on 25 December 2026.

## The method

1. **Get the plan before the drop.** We send the college, major, degree, home state and family income. GradBuddy answers with a plan and its own estimate of yearly grants, in a row named "Estimated Financial Aid & Scholarships".
2. **Send that same row back, with only the loss taken out.** This matters. Scholarships that you send *replace* GradBuddy's estimate. If we sent only the loss, all other grants would disappear and the debt would look far too high.
3. **Change the yearly tuition** by the change in the bill.
4. **Compare** the total borrowed and the total paid back.

The results page does this twice: for the student's idea and for the best option.

The Drop panel shows one line from the same method, for the student's idea: "If borrowed, the $1,285 lost now could add $1,600 to what you repay." The panel opens first and the line follows. If there is no good answer, there is no line.

### A one-time loss must be counted once

GradBuddy repeats a yearly amount in every college year and lets it grow. A drop happens once. So we divide the loss:

```text
yearly part = loss / (1 + (1 + g) + (1 + g)² + ...)     one term for each college year
```

`g` is the yearly growth that GradBuddy reports. The yearly parts then add up to exactly the real loss. Without this step, a test at a four-year university showed $5,397 more to pay back instead of $2,397.

### We check the answer before we show it

An answer is refused, and the page says "Debt estimate unavailable", if:

- GradBuddy did not price exactly the row and tuition we sent
- any other input moved between the two plans
- the yearly totals differ from the real loss by more than rounding
- the plan link does not go to `gradbuddy.io`

## One real result

Nina, a fictional student. Live answers from GradBuddy on 25 December 2026, through our own server.

| | Borrowed in total | Paid back in total |
|---|---|---|
| Before | $11,098 | $12,021 |
| After dropping Chemistry | $12,383 (+$1,285) | $13,621 (+$1,600) |
| After the best option, the swap | $11,338 (+$240) | $12,318 (+$297) |

Nina's cash loss is $1,285, and that is exactly how much the borrowing grew. The extra $315 is interest. These numbers will change when GradBuddy updates its data.

## What we send, and what we do not

| Our result | Sent? | Why |
|---|---|---|
| Pell and scholarships lost this term | Yes, in the grant row | The API can represent it |
| Change in the tuition bill | Yes, in `tuition` | The API can represent it |
| Future risk | **No** | It may never happen. Sending it would turn a risk into a certain debt |
| Loan access lost | **No** | The API has no input for a cut federal loan limit |
| Student's name | **No** | It is not needed |

For the demo students, the question is sent when the panel or the results page opens. If a visitor changes the student's details, the panel sends nothing, and the results page waits until they press "Send and get the estimate".

## Limits

- **It is a scale, not a bill.** GradBuddy plans the whole degree from the first year. It cannot plan from the middle of a term. We spread the loss over the college years, so the interest is approximate.
- **It assumes the loss is borrowed.** A student who pays with savings owes nothing extra.
- **The college is a stand-in.** GradBuddy only knows real colleges and ours are made up. So each student has a real college that supplies costs. The page names it. That college has no link to this project.
- **The cut in federal loan limits is missing.** Real debt could cost more if private loans must fill that gap.
- **Sometimes there is no plan.** GradBuddy may find no loan plan that the student could afford. Then we say that, and show no numbers.
- **Its salary, interest and grant numbers are its own estimates.** We did not check them.
- **The plan links open on a GradBuddy test address** (`uat.gradbuddy.io`). GradBuddy's answer chooses that address. The link holds the plan's costs, grants and salary, but not family income.

## If something goes wrong

The call goes through our server ([`gradbuddy.ts`](../apps/web/src/server/gradbuddy.ts)), never from the browser or the extension.

- Every input is checked first. Unknown fields are dropped.
- Each call stops after 8 seconds.
- The same question is remembered for 10 minutes, in memory only, under a hashed key. The page shows when GradBuddy really answered.
- Failures are never remembered, and an old answer is never used in place of a new one.
- Each running copy of our server makes at most 40 calls a minute. Online, the host may run more than one copy, and each copy has its own memory.
- If GradBuddy is down, everything else on the page still works.

The browser tests use a small stand-in server, so they never load the real one. Its answers are always labelled "Test server. These are not real GradBuddy numbers." The app accepts a stand-in only on the same computer.
