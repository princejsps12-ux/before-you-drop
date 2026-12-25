# Video script

The video is **2 minutes 49 seconds** long. The rule is 2 to 3 minutes. The words are written to be said slowly, about 150 words a minute.

## The script

<!-- table -->
| Time | On the screen | Say this |
|---|---|---|
| 0:01 to 0:07 | **Hello.** Title card: name, division, project | This is Before You Drop, by Prince Pandey, in the College/University division. |
| 0:08 to 0:18 | **The problem.** Fact card with its source, then the first page of the live site | In a study of one Texas college district, two out of three students dropped a class.<br>But the Drop button does not show the price. |
| 0:19 to 0:32 | **Nina clicks Drop.** Live site with the real extension on. The mouse clicks Drop on Chemistry | This is Nina. Nina is made up, but the federal aid rules are real.<br>Nina is failing Chemistry, and clicks Drop.<br>The browser extension pauses the click. Nothing is dropped yet. |
| 0:32 to 1:08 | **$2,515 or $240.** The panel. Zoom on $2,515, the two bars, then the best option | Dropping today could cost $2,515.<br>The solid bar is $1,285. By the rules, that is lost now.<br>The striped bar is $1,230. That is only a risk. It may never happen.<br>The best option is a swap to a class that starts later, for about $240.<br>But Nina must go to it, and the school must count it. If not, Nina loses $775 more. |
| 1:09 to 1:19 | **Why.** The panel scrolls to the reasons. Zoom on the official source links | Why? With fewer credits, the Pell Grant gets smaller.<br>Each federal rule links to its official source. The school’s own rules are made up. |
| 1:19 to 1:28 | **The date changes the price.** Results page. Zoom on the price by date | The date matters too.<br>Five days later, the same drop is $1,740, because Pell is already locked. |
| 1:29 to 1:44 | **Debt, from GradBuddy.** The debt table. Zoom on +$1,600 and +$297 | What if Nina borrows the lost money? GradBuddy estimates $1,600 more to pay back.<br>With the swap, it is only $297 more. This helps students decide how to pay. |
| 1:44 to 1:50 | **The email.** The email to the aid office, slow scroll | Then the tool writes an email to the aid office, with the questions to ask. |
| 1:51 to 2:13 | **How it works.** Architecture card, then the test numbers | How does it work? A rules engine prices every choice.<br>A solver checks them all. For Nina, that is 1,403 options.<br>The website and the extension share the same code.<br>166 unit tests and 113 browser tests pass. Some use official government examples. |
| 2:13 to 2:23 | **How AI was used.** AI card | Claude Code wrote the code, from instructions that Prince planned with Claude.<br>But the tool itself uses no AI. Fixed rules do the maths. |
| 2:23 to 2:39 | **Limits.** Limits card | It is an estimate, not financial advice. It works only on the demo site.<br>Six people tried it, three of them studying in the US, and Prince fixed what confused them.<br>No aid expert has checked it yet. |
| 2:40 to 2:47 | **The last line.** The panel again, zoom on “Drop anyway”, then the closing card with the link | Nina can still drop anyway. The student decides.<br>But before you drop a class, know the price. Thank you. |
<!-- end -->

The words and times come from [`scripts/video/script.ts`](../scripts/video/script.ts). The captions use the same file.

## What is certain, and what is only a risk

Know this table well. A judge may ask.

| Amount | Certain or a risk? |
|---|---|
| $1,285 | **Lost now, by the rules in the demo.** $775 of Pell and $750 of scholarship are lost, and $240 of tuition comes back |
| $1,230 | **Only a risk.** $480 to take the credits again, and $750 of next term's scholarship. It may never happen |
| $2,515 | Both together. So we say "could cost", never "will cost" |
| $240 | **True only if** Nina goes to the new class and the school counts it. If not, Nina loses $775 more |
| $1,740 | The same drop five days later. $510 is lost now, and $1,230 is only a risk |
| $1,600 and $297 | **An estimate from GradBuddy**, if Nina borrows the lost money |
| 2 out of 3 students | A fact from one study of 5,900 students in one Texas community college district ([source](https://eric.ed.gov/?id=EJ1206551)). It is not a number for the whole country |

Nina, the college and the scholarship are made up. The Pell rule is real.

## The voice

The voice is AI-made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), with its American English voice "Heart". It is not Prince's voice, so it never says "I" or "my". It runs on your computer. It needs no account and costs nothing. The licences are in [AI_USE.md](AI_USE.md).

To make it again, you need [uv](https://docs.astral.sh/uv/) and [ffmpeg](https://ffmpeg.org). Run these two commands:

```bash
npm run voiceover -- af_heart
```

```bash
npm run voice -- --file ../before-you-drop-submission/voice/voiceover-af_heart.wav
```

- **The first command** makes the lines that changed. It speaks each line at normal speed and starts it with its caption. Numbers are written as words first. Then Whisper, a speech-to-text tool, listens to every line, and the command shows each line that it heard differently.
- **The second command** joins the voice to the silent video. The result is `before-you-drop-final.mp4`, the video for Devpost.

You can use your own voice too. Save a recording as `voice.m4a` in the `video` folder and run `npm run voice`. Then change the sentences about the voice in this file, in AI_USE.md, in DEVPOST.md and on YouTube.

## Put it on YouTube

1. Upload `before-you-drop-final.mp4`. Choose **Public**, so every judge can open it. Use the title "Before You Drop" and this description:

```text
See what dropping a class could cost in financial aid, before you click Drop. Then see the cheapest option.

Live demo: https://before-you-drop.vercel.app
Code: https://github.com/princejsps12-ux/before-you-drop

The students and colleges are made up. The results are estimates, not financial advice.
The voiceover is AI-generated with Kokoro. Claude Code wrote the code, from instructions that Prince planned with Claude. The tool itself uses no AI.
Made by Prince Pandey for Cosmo Hacks 2026.
```

2. Add `before-you-drop.srt` as English subtitles. The captions are already in the picture, but this file also helps screen readers and translation.
3. Open the link in a private browser window. If it plays there, judges can see it.

## If something changes before you submit

The video says "No aid expert has checked it yet." If an aid expert does check it, that line is no longer true. The number of people and the number of tests can change too. Change the line in `scripts/video/script.ts`, film again with `npm run video`, and then make the voice again.

## How it was filmed

`npm run video` opens the live site in a real browser with the real extension, and films it. It takes about a minute and needs [ffmpeg](https://ffmpeg.org).

- The site, the panel and the numbers are real. The GradBuddy amounts are its live answer.
- A program moves the mouse. The zooms, captions and cards are added afterwards.
- The program takes a picture of the page for each frame, so loading looks shorter than it is.
- There is no music. The voice is AI-made with Kokoro.
