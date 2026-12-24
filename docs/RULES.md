# Rules and sources

Every rule was read in an official source before it was coded. **All sources were checked on 25 December 2026**, for the 2026-27 award year (1 July 2026 to 30 June 2027).

Status words:

- **Verified**: the official text says this, and we test it.
- **School setting**: federal rules let each school choose. The value is an input, never a fixed fact.
- **Unverified**: official sources do not settle it. We say what we assume.

"Handbook" means the [2026-27 Federal Student Aid Handbook](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027).

## 1. Pell Grant by enrollment intensity

Code: [`pell.ts`](../packages/engine/src/rules/pell.ts)

| Rule | Status | Source |
|---|---|---|
| Intensity = credits ÷ full-time credits, rounded to the nearest whole percent, at most 100% | Verified | [Handbook Vol. 7, Ch. 3](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol7/ch3-pell-grant-enrollment-intensity-and-cost-attendance) |
| Term payment = scheduled award × intensity ÷ terms | Verified for standard terms with at least 30 weeks of teaching in the year | [Handbook Vol. 7, Ch. 4](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol7/ch4-calculating-annual-awards-using-pell-grant-formulas), [34 CFR 690.63](https://www.ecfr.gov/current/title-34/section-690.63) |
| Pell has no half-time cutoff. 5 credits still pay 42% | Verified | Handbook Vol. 7, Ch. 3 chart |
| Below half-time, the award is first capped at a smaller cost of attendance | Verified. The dollar cap is a school setting | Handbook Vol. 7, Ch. 4, Example 5 |
| A class the student never attended must be taken out | Verified | [Handbook Vol. 7, Ch. 7](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol7/ch7-initial-calculations-recalculations-and-overawards), [34 CFR 690.80(b)](https://www.ecfr.gov/current/title-34/section-690.80) |
| After all classes begin, recalculating is the school's choice. It may set a date for this. The Handbook calls it the "Pell recalculation date". Many colleges call it the census date, and so do we | Verified. Policy and date are **school settings** | Same |
| With several such dates, the one for the latest class attended applies, and earlier drops then count | Verified | Handbook Vol. 7, Ch. 7, Example 2 |
| A class that has not begun by the census date counts only if the student later attends it at least one day. If the student never starts it, the school must recalculate without it, even if it still charges tuition | Verified. The Handbook's example is 12 credits with a 3-credit class after the add/drop date that is never started: Pell is paid at 75% | Handbook Vol. 7, Ch. 7, "Before a Student Begins Attendance in All Classes" and "Tuition and Fee Charges and Recalculation"; 34 CFR 690.80(b)(2)(ii) |
| Which census date applies to such a class: one date for the term, one for each part of term, or the add/drop date of the last class | Verified as a choice. **School setting** | Handbook Vol. 7, Ch. 7, Example 2 and the text after Example 4 |
| 2026-27 maximum Pell is $7,395 and minimum is $740 | Verified. Used only to check inputs | [Department letter, 30 Jan 2026, updated 18 Feb 2026](https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2026-01-30/2026-27-federal-pell-grant-maximum-and-minimum-award-amounts) |
| Only courses that count toward the student's degree count for federal aid | Verified. We cannot check a degree plan, so a swap shows a warning | [Handbook Vol. 1, Ch. 1](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol1/ch1-school-determined-requirements) |

**Good to know:** the federal rules do not set a national census date. Many people think they do.

## 2. Direct Loan cut for part-time enrollment

Code: [`directLoan.ts`](../packages/engine/src/rules/directLoan.ts)

| Rule | Status | Source |
|---|---|---|
| For enrollment from 1 July 2026, the yearly loan limit is cut in proportion to credits | Verified | [34 CFR 685.203(m)](https://www.ecfr.gov/current/title-34/section-685.203), [Final Rule, 1 May 2026](https://www.federalregister.gov/documents/2026/05/01/2026-08556/reimagining-and-improving-student-education-federal-student-loan-program-final-regulations) |
| Percent = credits in the **academic year** ÷ full-time credits for that year, rounded to a whole percent | Verified | [Handbook Vol. 8, Ch. 4](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits) |
| The cut is applied to the limit, not to the amount asked for. The student gets the smaller of the two | Verified | [Department FAQ, July 2026](https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf), question 15 |
| Money already paid does not have to be sent back after a later drop. The next payment is cut instead | Verified. A school **may** also adjust the earlier payment, and we do not model that choice | FAQ questions 13 and 17; Handbook Vol. 8, Ch. 4, Example 4 |
| The census date does not protect later loan payments | Verified: the credits used are those on record when each payment is decided | FAQ questions 12, 13 and 16 |
| Below half-time in a term means no new loan payment for that term | Verified | [Handbook Vol. 8, Ch. 1](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch1-student-and-parent-eligibility-direct-loans) |
| A reduced loan may be split evenly or by credits | Verified. **School setting** | Handbook Vol. 8, Ch. 4, Examples 8 to 11 |
| Undergraduate yearly limits | Verified | Handbook Vol. 8, Ch. 4, Tables 1A and 1B |
| Dropping below half-time starts the six-month grace period on existing loans | Verified. Shown as a warning | [studentaid.gov](https://studentaid.gov/understand-aid/types/loans/subsidized-unsubsidized) |

## 3. Satisfactory Academic Progress (SAP)

Code: [`sap.ts`](../packages/engine/src/rules/sap.ts)

| Rule | Status | Source |
|---|---|---|
| A school must check pace, GPA and maximum timeframe | Verified | [34 CFR 668.34](https://www.ecfr.gov/current/title-34/section-668.34) |
| Pace = completed credits ÷ attempted credits | Verified. The minimum is a **school setting** | Same, (a)(5)(ii) |
| The minimum GPA | **School setting**. Federal rules require a "C" or the school's graduation standard after two academic years | Same, (a)(4) |
| Maximum timeframe is at most 150% of the program length. The student fails when finishing in time becomes impossible | Verified | [Handbook Vol. 1, Ch. 1](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol1/ch1-school-determined-requirements) |
| A "W" after the add/drop period counts as attempted | Verified | Same |
| A warning term with aid is allowed only if the school checks every term | Verified. **School setting** | 34 CFR 668.34(c) |

## 4. Return of Title IV Funds

Code: [`returnOfFunds.ts`](../packages/engine/src/rules/returnOfFunds.ts). Used **only** when the student leaves every class.

| Rule | Status | Source |
|---|---|---|
| Earned share = days completed ÷ days in the period. The withdrawal day counts | Verified | [34 CFR 668.22(e), (f)](https://www.ecfr.gov/current/title-34/section-668.22), [Handbook case studies](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol5/ch3-return-title-iv-r2t4-funds-case-studies-part-1) |
| More than 60% done earns 100%. Exactly 60% earns 60% | Verified | Same |
| Rounded to one decimal of a percent, except that anything above 60% is not rounded down | Verified | [Handbook Vol. 5, Ch. 1](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol5/ch1-general-requirements-withdrawals-and-return-title-iv-funds) |
| Breaks of five or more days in a row are left out | Verified | 34 CFR 668.22(f)(2) |
| Days in a part of term the student never began are left out (from 1 July 2026) | Verified | [Handbook Vol. 5, Ch. 2](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol5/ch2-steps-return-title-iv-aid-calculation-part-1), Example 11 |
| School returns the smaller of unearned aid and unearned charges. Order: unsubsidized, subsidized, Pell, other grants | Verified | 34 CFR 668.22(g), (i) |
| Student repays only grants above 50% protection, and nothing if that is $50 or less. Loans follow normal loan terms | Verified | 34 CFR 668.22(h) |
| A tuition refund does not change the aid earned | Verified | Handbook Vol. 5, Ch. 1 |

## 5. Refunds and scholarships

Code: [`tuition.ts`](../packages/engine/src/rules/tuition.ts), [`scholarship.ts`](../packages/engine/src/rules/scholarship.ts)

These are contracts between the student and the school or donor. **Everything here is a school setting**: prices, refund dates, minimum credits and check dates.

## Points to ask the aid office: what we assume and why

Official sources do not settle the first four. The fifth depends on the school. When one of them changes a result, the panel, the results page and the email all show it under "Ask your aid office".

1. **Loans after a full withdrawal, if the student comes back next term.** The Handbook says to recompute the limit and take off money already paid, but gives no worked example. We count 0 credits for the term left and take off only the loan money the student kept.
2. **A drop on the census date itself.** We count it as before the deadline, so it reduces Pell. The Handbook says "up to" the date. Schools may decide this differently.
3. **Swapping a class after the refund period.** We assume the school keeps the non-refunded part and also charges for the new class. Some schools waive this for even swaps.
4. **Next year's Pell.** When next term is in a new award year, we assume the same Pell award. The real award is not known yet.
5. **A late-start class after the census date.** The rule is clear that its credits count only once the student attends it. Which census date applies is the school's choice, and a school may hold back that part of Pell until the class begins. We assume the student attends and the school counts it. The amount that rests on this is shown beside the best option. For Nina it is $775.

## Not covered

Quarter and clock-hour programs, graduate students, state grants, TEACH and Parent PLUS, loan origination fees (enter the amount after fees), students whose loan limit is already prorated in a final short term, the Pell lifetime limit, classes that end before the drop date, and housing refunds.

The tool refuses two kinds of input with a clear message: more than 8 classes or 3 late-start classes, and a flat full-time tuition that is lower than the price just below full-time.

## Official examples used as tests

| Example | Test file |
|---|---|
| Handbook Vol. 7, Ch. 3 chart (1 to 12 credits) and Ch. 4, Examples 4 and 5 | [`pell.test.ts`](../packages/engine/test/pell.test.ts) |
| Handbook Vol. 7, Ch. 7, Examples 1, 2 and 3, and the example under "Tuition and Fee Charges and Recalculation" | `pell.test.ts` |
| Handbook Vol. 8, Ch. 4, Examples 3 to 11, and FAQ questions 15 and 17 | [`directLoan.test.ts`](../packages/engine/test/directLoan.test.ts) |
| Handbook Vol. 1, Ch. 1, Example 7 | [`sap.test.ts`](../packages/engine/test/sap.test.ts) |
| Handbook Vol. 5, Ch. 3, Case Studies 1, 2 and 3, and Ch. 2, Example 11 | [`returnOfFunds.test.ts`](../packages/engine/test/returnOfFunds.test.ts) |
