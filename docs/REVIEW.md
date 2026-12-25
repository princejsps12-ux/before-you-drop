# Self-review

## After Phase 4: six people tried it

Friends, family and college contacts tried the live site. Our own reviews had missed all of these points.

| What was unclear | What changed |
|---|---|
| Is the scholarship lost because of the drop, or because of too few credits? | The panel gives the minimum, the credits left, and says that staying at the minimum is safe |
| Aid words such as "census date" had no explanation | "What these words mean" explains five of them |
| Is $2,515 exact or an estimate? | "Estimated" is right beside it |
| Refund rules are not the same everywhere | The refund line says so |
| How the US credit system works | One line on the student pages, and an easier way to Nina's story |
| What to do next | "Next: ask your aid office before you decide", with a link to the email |

No rule and no amount changed. The comments, in their own words, are in [FEEDBACK.md](FEEDBACK.md).

Still open: no aid professional and no screen reader user has told us what they think. None of the six told us that they get a Pell Grant.

## Phase 4: every claim checked again

The README, the video script and the Devpost text were compared with the app and with the sources. These statements were wrong or too strong.

| What it said | What is true, and what it says now |
|---|---|
| "The Drop button never shows the price" | We did not check every college. The site, the share image, the README and the video now all say "does not" |
| The study was about "Texas community colleges" | It was about one community college district in Texas |
| Going from 12 to 9 credits "before the census date cuts Pell to 75%" | 9 credits do pay 75%. Whether a drop still counts is the school's choice. These are now two separate facts |
| "Every amount" links to an official rule | Only the federal rules do. School and scholarship rules are made up, and marked so |
| The extension has "no permissions" | It asks for nothing extra, but it can read and change the demo portal. The documents now say that |
| The extension is "for Chrome and Edge" | It had only been tested in Chromium. It was now tested in Chrome 159 and Edge 158, and it works in both |
| UNCW has calculators for withdrawing "and for academic progress" | It has a withdrawal calculator. Its page on academic progress has rules, but no calculator |
| 10/09 "means September in the US" | It was the wrong way round. In the US it means 9 October |
| "Most students find out too late" | We have no source for that, so it is gone |

## Phase 3: fixes, design and a strict code review

The whole repository was read again as a strict senior engineer would. No scores this time: judges give those.

| What was weak | What changed |
|---|---|
| The demo date looked like 10/09/2026 on some devices, which can mean October | Every date is in words, like Thu, Sep 10, 2026. A test opens the page as a visitor from four countries |
| $775 of Nina's Pell rests on starting the new class. This was hidden in a closed list | It is beside the best option, in the questions and in the email. The Handbook's own example is now a test. The rule was already right, so no amount changed |
| The first page was called "Demo College Portal" | The product name comes first. The college is a separate portal that says it is fictional |
| The first test of the new quick links failed on a phone: "Best option" jumped to the wrong card | Fixed, and the test stays |
| On a phone, showing the best option scrolled the whole panel and hid its title | Only the text scrolls now, and a test checks the title |
| The same small helpers existed twice, for money, dates, lists and made-up sources. One function was very long | Each helper exists once, in the engine. The warnings are a function of their own |
| Two style names did nothing | Removed |

### Still weak, and known

- At the end of Phase 3, no aid professional, student or screen reader user had tried it. Six people have tried it since then.
- It works only on our demo portal.
- `evaluate.ts` still has one long function. It follows the three buckets from top to bottom, and splitting it more would hide that order.

## Phase 2: portal, extension, debt estimate and email

The five judging points again, with the same target. The scores are the builder's own opinion, made with AI help. They are not a judge's scores.

| Point | What was weak at first | What changed | Own score |
|---|---|---|---|
| Creativity | Maya's two best options tied, so the big moment was weak | Nina's best option is $1,500 ahead of the next one. The panel shows cash as solid and risk as striped, so the difference is visible at once | 9.5 |
| Functionality | Changing the idea on the results page waited for the server | The page answers at once. All main paths are tested in a real browser, GradBuddy being down included | 9.5 |
| Technical quality | In a first trial with GradBuddy, a one-time loss was counted in every college year, which more than doubled the extra repayment | The loss is divided so that it counts once, and every answer is checked before it is shown. The portal and the extension share one panel and one guard | 9.5 |
| Impact | Risks could be read as certain costs. Open rule questions were only in the documents | Each risk shows its assumption. Open questions are in the panel, on the page and in the email | 9 |
| Presentation | Screenshots showed three mistakes that the tests had missed: the panel stuck in a corner, prices by date cut off on phones, and an unreadable table note | All three are fixed. The first two now have tests. The portal is online, so judges need only a link | 9.5 |

### Still weak, and known

Impact stays below the target, because the builder cannot fix the cause alone. It needs an aid professional and students who get aid.

- It works only on our demo portal. A real college site would need its own connection.
- At the end of Phase 2, no aid professional, real student or screen reader user had tried it.
- The debt estimate leaves out the cut in federal loan limits, because GradBuddy cannot represent it.

## Phase 1: rules engine and solver

The work was reviewed against the five judging points. The target was 9.5 out of 10 for each. The scores are the builder's own opinion, made with AI help. They are not a judge's scores.

| Point | What was weak at first | What changed | Own score |
|---|---|---|---|
| Creativity | The best insight, that the date changes the price, was at the bottom of the report | It is now next to the student's idea, with a price calendar | 9.5 |
| Functionality | A rare flat-tuition price crashed with an unclear message. Ideas past the deadline looked possible | Both now give a clear message. `--today` was added to try other dates | 9.5 |
| Technical quality | A test that passes the first time proves little | 14 bugs were planted in copies of the code. The tests caught all 14. The largest input size was reduced so it stays fast | 9.5 |
| Impact | Jordan was told Pell was safe because of "full-time", which was the wrong reason. Swaps did not say the new class must count toward the degree | The reason is correct, the warning is there, and a cut in loan access is stated clearly | 9.5 |
| Presentation | Sources filled the middle of the report. "Waiting saves money" could mislead a student who is ill | Sources moved to the end. The report says waiting only works if the student really keeps attending | 9.5 for a command-line phase |

### Still weak after Phase 1

- There was no visual interface. Phase 2 added it.
- Real schools' settings must be typed in. Nothing reads them automatically.
- At the end of Phase 1, no aid professional and no real student had tried it.
