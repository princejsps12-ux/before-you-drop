# How AI was used

This page is meant to be complete and honest.

## In the product: none

The tool does not call any AI. Every dollar, date, ranking and sentence comes from fixed code and fixed text templates. That includes the email to the aid office. The engine has no network access. The debt estimate comes from the GradBuddy service, not from us.

## In building it: a lot

All four phases were built with **Claude Code** (Anthropic, model Claude Opus 5.6) on 25 December 2026. Phase 1 is the engine. Phase 2 is the portal, the extension, the debt estimate and the email. Phase 3 is the fixes, the guided story, the design polish, the extension release and the documents for judges. Phase 4 is the demo video, the pictures and the text for Devpost.

**Prince Pandey (the entrant)** chose the idea, the rules to cover, the project structure, the kinds of options, the three-bucket idea, the tests to require and the quality bar. For Phase 2 the entrant also chose the pages, the panel and its buttons, the privacy rules and the GradBuddy comparison. For Phase 3 the entrant found the confusing date and the missing name, asked for the check of the late-start Pell rule, and chose the story's steps and the order of the README. For Phase 4 the entrant chose the order, the length and the first line of the video, the pictures to take, and what the Devpost text must cover. Prince gave all of this to the AI as written instructions.

Prince also used Claude to explore and compare ideas, plan the work and write the prompts.

**The AI** did the following from those instructions:

- searched for and read the official sources, and wrote `docs/RULES.md`
- designed and wrote the code, the tests and the command
- made up the four fictional students and three schools
- designed the look of the portal and the panel, and drew the extension icons
- worked out the GradBuddy method and tested it on the live service
- opened the app, looked at screenshots, reviewed its own work and fixed what it found
- put the portal online, after Prince asked for it, and tested the live site
- read the sites of other tools, and wrote the fair comparison in the README
- wrote the documents, this page included. The comments in `docs/FEEDBACK.md` are not from AI. Six real people sent them to Prince
- made the six changes that answer those comments, from Prince's instructions
- wrote the video script and the Devpost text, filmed the live site with a program, and made the captions, cards and pictures
- made the Git commits, which name the AI as co-author

**The voice in the video** is AI-made with Kokoro-82M, a free speech model that ran on Prince's computer. It is not Prince's voice.

The licences were read on 25 December 2026, before anything was installed. All of them allow commercial use:

| Part | Licence | Link |
|---|---|---|
| Kokoro-82M, the model | Apache 2.0 | [Model page](https://huggingface.co/hexgrad/Kokoro-82M) |
| Its voices, in the same repository | Apache 2.0 | [Voice list](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) |
| `kokoro`, the package | Apache 2.0 | [Licence](https://github.com/hexgrad/kokoro/blob/main/LICENSE) |
| `misaki`, which turns text into sounds | Apache 2.0 | [Licence](https://github.com/hexgrad/misaki/blob/main/LICENSE) |
| `espeak-ng`, a helper for unknown words | GPL 3.0. It covers the program, which is not part of this project | [Licence](https://github.com/espeak-ng/espeak-ng/blob/master/COPYING) |
| Whisper, which checked the spoken words | MIT | [Licence](https://github.com/openai/whisper/blob/main/LICENSE) |

The makers of Kokoro say that part of its training audio came from other companies' speech tools. They do not say which voice used it.

**The personal answers** are in [DEVPOST.md](DEVPOST.md). In Prince's words: "The personal answers are my own. Claude edited them for clarity."

## How AI mistakes were limited

- Each federal rule was compared with the official text before it was coded. Search summaries were not trusted on their own.
- The government's own worked examples are tests.
- A second calculator checks the solver. The same AI wrote both, so a shared misunderstanding of a rule is still possible.
- Points that official sources do not settle are marked "Unverified" in `docs/RULES.md`.

## What has not been done

- No financial aid professional has checked the rules.
- No real student data was used, and no real school's settings were tested.
- Six people have tried it, but none told us that they get a Pell Grant. No person who uses a screen reader has told us that they tried it. Accessibility was checked with an automatic tool and with keyboard tests.
