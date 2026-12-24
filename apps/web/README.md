# Demo college portal

A made-up college website, built with Next.js. It shows what happens when a student clicks **Drop**.

| Page | What it does |
|---|---|
| `/` | Pick one of four fictional students |
| `/students/nina` | Classes with Drop buttons. Edit the student's details and today's date |
| `/students/nina/results` | Every option, prices by date, open questions, debt estimate, email |
| `/api/debt` | Our server asks GradBuddy. See [docs/GRADBUDDY.md](../../docs/GRADBUDDY.md) |

Run `npm run dev` in the project folder and open `http://localhost:3000`.

- No money maths lives here. It comes from [`packages/engine`](../../packages/engine).
- The panel comes from [`packages/panel`](../../packages/panel). The extension uses the same code.
- Changes stay in the browser tab and are erased when it closes. There is no database, account or tracking.
