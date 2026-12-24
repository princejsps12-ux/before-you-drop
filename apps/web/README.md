# Website and demo college portal

The Before You Drop website, built with Next.js. It contains a made-up college portal that shows what happens when a student clicks **Drop**.

| Page | What it does |
|---|---|
| `/` | What the project is, the button to Nina's story, and four fictional students |
| `/story` | Nina's story: a guided path from her classes to the panel, in five steps |
| `/story/email` | Its last step: the results page, at the email |
| `/students/nina` | Classes with Drop buttons. Edit the student's details and today's date |
| `/students/nina/results` | Every option, prices by date, open questions, debt estimate, email |
| `/api/debt` | Our server asks GradBuddy. See [docs/GRADBUDDY.md](../../docs/GRADBUDDY.md) |

It is online at [before-you-drop.vercel.app](https://before-you-drop.vercel.app). Vercel publishes every push to `main`.

To work on it, run `npm run dev` in the project folder and open `http://localhost:3000`.

- No money maths lives here. It comes from [`packages/engine`](../../packages/engine).
- `node scripts/pictures.ts` in the project folder makes the share image, the icon and the README pictures from the running site. It needs ffmpeg.
- The panel comes from [`packages/panel`](../../packages/panel). The extension uses the same code.
- Changes stay in the browser tab and are erased when it closes. There is no database, account or tracking. The host, Vercel, keeps its normal access logs.
