import type { DebtAnswer } from '../../../lib/debt.ts';
import { createDebtService, readRequest, settingsFrom } from '../../../server/gradbuddy.ts';

export const dynamic = 'force-dynamic';

const MAX_BODY = 4_000;
let service: ReturnType<typeof createDebtService> | undefined;

const reply = (answer: DebtAnswer, status: number): Response => Response.json(answer, { status, headers: { 'cache-control': 'no-store' } });

export async function POST(request: Request): Promise<Response> {
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return reply({ status: 'badInput', message: 'Only this site can use this address.', suggestions: [] }, 403);
  const text = await request.text();
  if (text.length > MAX_BODY) return reply({ status: 'badInput', message: 'The request is too long.', suggestions: [] }, 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return reply({ status: 'badInput', message: 'The request is not valid JSON.', suggestions: [] }, 400);
  }
  const checked = readRequest(body);
  if (typeof checked === 'string') return reply({ status: 'badInput', message: checked, suggestions: [] }, 400);

  service ??= createDebtService(settingsFrom(process.env));
  const answer = await service(checked);
  return reply(answer, answer.status === 'unavailable' ? 503 : answer.status === 'badInput' ? 400 : 200);
}
