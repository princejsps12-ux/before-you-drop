# How AI was used

This page is meant to be complete and honest.

## In the product: none

The tool does not call any AI. Every dollar, date, ranking and sentence comes from fixed code and fixed text templates. The engine has no network access.

## In building it: a lot

Phase 1 was built with **Claude Code** (Anthropic, model Claude Opus 5.6) on 25 December 2026.

**Prince Pandey (the entrant)** chose the idea, the rules to cover, the project structure, the kinds of options, the three-bucket idea, the tests to require and the quality bar, and gave these to the AI as written instructions.

**The AI** did the following from those instructions:

- searched for and read the official sources, and wrote `docs/RULES.md`
- designed and wrote the code, the tests and the command
- made up the three fictional students and schools
- reviewed its own work and fixed what it found
- wrote the documents, this page included
- made the Git commits, which name the AI as co-author

## How AI mistakes were limited

- Each rule was compared with the official text before it was coded. Search summaries were not trusted on their own.
- The government's own worked examples are tests.
- A second calculator checks the solver. The same AI wrote both, so a shared misunderstanding of a rule is still possible.
- Points that official sources do not settle are marked "Unverified" in `docs/RULES.md`.

## What has not been done

- No financial aid professional has checked the rules.
- No real student data was used, and no real school's settings were tested.
