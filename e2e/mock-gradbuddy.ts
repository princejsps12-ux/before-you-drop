/*
 * A stand-in for GradBuddy, used only by tests. It answers in the same shape with simple maths.
 * The app labels every answer from it as "Test server". Family income picks the behaviour:
 * 1 = down, 2 = very slow, 3 = nonsense, 4 = ignores our change.
 */
import { createServer } from 'node:http';

interface Body {
  person: { college: string | number; tuition?: number; family_income: number; scholarships?: { name: string; amount: number; is_recurring: boolean }[] };
}

const GROWTH = 0.03;
const YEARS = 2;

const server = createServer((request, response) => {
  if (request.method === 'GET') {
    response.end('ready');
    return;
  }
  let text = '';
  request.on('data', (part: Buffer) => { text += part.toString(); });
  request.on('end', () => {
    const { person } = JSON.parse(text) as Body;
    const send = (status: number, body: unknown): void => {
      response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    };
    if (person.family_income === 1) { send(503, { error: 'down' }); return; }
    if (person.family_income === 2) { setTimeout(() => { send(200, {}); }, 10_000).unref(); return; }
    if (person.family_income === 3) { send(200, { hello: 'world' }); return; }
    if (person.college === 'Nowhere College') {
      send(400, { error: 'unknown', field: 'college', closest: [{ value: '1', label: 'Somewhere College' }] });
      return;
    }
    const ignore = person.family_income === 4;
    const tuition = ignore ? 6000 : (person.tuition ?? 6000);
    const row = (ignore ? undefined : person.scholarships?.[0]) ?? { name: 'Estimated Financial Aid & Scholarships', amount: 8000, is_recurring: true };
    const years = Array.from({ length: YEARS }, (_, y) => {
      const grow = (1 + GROWTH) ** y;
      return { tuition: Math.round(tuition * grow), grants: Math.round(row.amount * grow), need: (tuition + 8000 - row.amount) * grow };
    });
    const borrowed = years.reduce((n, y) => n + y.need, 0);
    send(200, {
      person: { tuition, scholarships: [row], tuition_increase_rate: GROWTH, graduation_time: YEARS, starting_income: 50000 },
      context: { college_name: 'Test College' },
      explanation: { kind: 'plan', title: 'Test plan' },
      result: { total_borrowed: borrowed, total_cost: borrowed * 1.25 },
      headline: { breakdown: { college_years: years } },
      link: { url: `https://gradbuddy.io/undergrad-planner?plan=test-${Math.round(borrowed)}` },
    });
  });
});

server.listen(4010, () => { console.log('Stand-in for GradBuddy on http://localhost:4010'); });
