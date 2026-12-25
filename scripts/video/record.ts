/*
 * Films the live site for the demo video, then puts in the zooms, the mouse and the captions.
 *
 *   npm run video                             builds the extension for the live site, then films everything
 *   node scripts/video/record.ts nina close   films only these takes again, after a full run
 *
 * The site is real and live. Each frame is a picture of the real page, so the time a page needs to
 * load looks shorter than it is. Needs ffmpeg. Everything lands in ../before-you-drop-submission,
 * and the table in docs/VIDEO_SCRIPT.md is written again.
 */
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, type BrowserContext, type Locator, type Page } from '@playwright/test';
import sharp, { type OverlayOptions } from 'sharp';
import { architecture, caption, CARDS } from './cards.ts';
import { cues, srt, table, videoSeconds } from './script.ts';

const SITE = 'https://before-you-drop.vercel.app';
const FPS = 30;
const [W, H, DENSITY] = [1920, 1080, 2];
const root = path.join(import.meta.dirname, '../..');
const out = path.join(root, '../before-you-drop-submission/video');
const work = path.join(out, 'work');
const extension = path.join(root, 'apps/extension/release/files');

const list = cues();
const cue = (id: string): { from: number; to: number } => {
  const found = list.find((c) => c.id === id);
  if (!found) throw new Error(`No line "${id}" in the script`);
  return found;
};

/** What the camera sees: the middle of the picture in page pixels, and how close it is. */
interface View { x: number; y: number; zoom: number }
interface Frame { shot: string; view: View; mouse: { x: number; y: number } | null; ring: number; fade: number }
interface Move { from: number; to: number; step: (p: number) => Promise<void> | void }

const smooth = (p: number): number => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const mix = (a: number, b: number, p: number): number => a + (b - a) * p;
const WHOLE: View = { x: W / 2, y: H / 2, zoom: 1 };
const FADE = 10;

/** Films one part of the video. Time only moves when `until` is called. */
class Take {
  readonly frames: Frame[] = [];
  view = { ...WHOLE };
  mouse: { x: number; y: number } | null = null;
  private moves: Move[] = [];
  private stale = true;
  private shot = '';
  private count = 0;
  private ring = 0;
  private fade = 0;
  private hovered: unknown = '';
  readonly page: Page;
  private readonly name: string;
  private readonly start: number;

  constructor(name: string, start: number, page: Page) {
    this.name = name;
    this.start = start;
    this.page = page;
  }

  get now(): number { return this.start + this.frames.length / FPS; }
  refresh(): void { this.stale = true; }
  /** Blends the next picture over the last one. */
  cut(): void { this.stale = true; this.fade = FADE; }

  async card(html: string): Promise<void> {
    await this.page.goto('about:blank'); // The live site only allows its own fonts.
    await this.page.setContent(html);
    await this.page.evaluate('document.fonts.ready');
    this.mouse = null;
    this.view = { ...WHOLE };
    this.cut();
  }

  look(view: View, seconds = 1): void {
    const old = { ...this.view };
    this.add(seconds, (p) => { this.view = { x: mix(old.x, view.x, p), y: mix(old.y, view.y, p), zoom: mix(old.zoom, view.zoom, p) }; });
  }

  /** Moves the mouse. `at` and `down` say where in the target: 0 is its left or top edge, 1 its right or bottom edge. */
  async point(target: Locator, seconds = 1, at = 0.5, down = 0.6): Promise<void> {
    const box = await target.boundingBox();
    if (!box) throw new Error(`Nothing to point at in "${this.name}"`);
    const end = { x: box.x + box.width * at, y: box.y + box.height * down };
    const old = this.mouse ?? { x: end.x + 260, y: end.y + 320 };
    this.add(seconds, async (p) => {
      // A slight curve looks like a hand, not a ruler.
      this.mouse = { x: mix(old.x, end.x, p) + Math.sin(p * Math.PI) * 26, y: mix(old.y, end.y, p) };
      await this.page.mouse.move(this.mouse.x, this.mouse.y);
      const under = await this.page.evaluate(`(() => { let e = document.elementFromPoint(${this.mouse.x}, ${this.mouse.y}); while (e?.shadowRoot) { const i = e.shadowRoot.elementFromPoint(${this.mouse.x}, ${this.mouse.y}); if (!i || i === e) break; e = i; } return e?.closest('a, button, summary')?.textContent ?? ''; })()`);
      if (under !== this.hovered) this.stale = true;
      this.hovered = under;
    });
  }

  /** Scrolls the page, or the text of the panel, by some pixels. */
  scroll(pixels: number, seconds = 1.2, inPanel = false): void {
    const box = inPanel ? '[...document.querySelectorAll("*")].map((e) => e.shadowRoot?.querySelector(".body")).find(Boolean)' : 'document.scrollingElement';
    let from: number | null = null;
    this.add(seconds, async (p) => {
      from ??= Number(await this.page.evaluate(`${box}.scrollTop`));
      await this.page.evaluate(`void (${box}.scrollTop = ${from + pixels * p})`);
      this.stale = true;
    });
  }

  async click(): Promise<void> {
    if (!this.mouse) throw new Error('No mouse to click with');
    await this.page.mouse.click(this.mouse.x, this.mouse.y);
    this.ring = 12;
    this.stale = true;
  }

  async until(time: number): Promise<void> {
    while (this.now < time - 1e-6) {
      for (const move of this.moves) if (this.now >= move.from) await move.step(smooth(Math.min(1, (this.now + 1 / FPS - move.from) / (move.to - move.from))));
      this.moves = this.moves.filter((move) => this.now + 1 / FPS < move.to);
      if (this.stale) await this.snap();
      this.frames.push({ shot: this.shot, view: clamp(this.view), mouse: this.mouse, ring: this.ring, fade: this.fade });
      this.ring = Math.max(0, this.ring - 1);
      this.fade = Math.max(0, this.fade - 1);
    }
  }

  private add(seconds: number, step: Move['step']): void { this.moves.push({ from: this.now, to: this.now + seconds, step }); }

  private async snap(): Promise<void> {
    this.shot = path.join(work, this.name, `${String(this.count++).padStart(4, '0')}.png`);
    // Two dots for each page pixel, so a close view stays sharp. Chromium sometimes fails to take a picture.
    // Trying again is safe: the film counts frames, not real time.
    for (let tries = 1; ; tries++) {
      try {
        await this.page.screenshot({ path: this.shot });
        break;
      } catch (error) {
        if (tries === 3) throw error;
        console.log(`Taking picture ${this.count} of ${this.name} again`);
        await this.page.waitForTimeout(300);
      }
    }
    this.stale = false;
  }
}

function clamp({ x, y, zoom }: View): View {
  const [w, h] = [W / zoom / 2, H / zoom / 2];
  return { x: Math.min(W - w, Math.max(w, x)), y: Math.min(H - h, Math.max(h, y)), zoom };
}

const panel = (page: Page): Locator => page.getByRole('dialog');
const drop = (page: Page): Locator => page.getByRole('button', { name: 'Drop Chemistry' });

async function openNina(page: Page): Promise<void> {
  await page.goto(`${SITE}/students/nina`, { waitUntil: 'networkidle' });
  await page.getByText('The browser extension is on.').waitFor();
}
async function panelReady(page: Page): Promise<void> {
  await panel(page).getByText('$2,515', { exact: true }).waitFor();
  await panel(page).getByText('If borrowed').waitFor();
}
const middle = async (target: Locator): Promise<{ x: number; y: number }> => {
  const box = await target.boundingBox();
  if (!box) throw new Error('Nothing to look at');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const TAKES: { name: string; from: number; film: (t: Take) => Promise<void> }[] = [
  { name: 'open', from: 0, film: async (t) => {
    await t.card(CARDS.title);
    await t.until(cue('fact').from - 0.3);
    await t.card(CARDS.fact);
    await t.until(cue('button').from - 0.2);
    await t.page.goto(SITE, { waitUntil: 'networkidle' });
    t.view = { x: 960, y: 400, zoom: 1.35 };
    t.cut();
  } },
  { name: 'nina', from: cue('nina').from - 0.3, film: async (t) => {
    const { page } = t;
    await openNina(page);
    t.view = { x: 960, y: 440, zoom: 1.35 };
    t.mouse = { x: 1120, y: 860 };
    t.cut();
    await t.until(cue('drop').from + 0.2);
    await t.point(drop(page), 1.5);
    await t.until(cue('drop').to - 0.35);
    await t.click();
    await t.until(cue('drop').to - 0.2);
    await panelReady(page);
    t.refresh();
    t.look({ x: 960, y: 540, zoom: 1.24 }, 0.9);
    await t.until(cue('total').from - 0.2);
    t.look({ x: 960, y: 330, zoom: 2 }, 1.1);
    await t.until(cue('total').from + 1);
    await t.point(panel(page).getByText('Estimated', { exact: true }), 1, 1.15); // Beside the number, not on it.
    await t.until(cue('now').from + 0.3);
    await t.point(panel(page).getByText('$1,285', { exact: true }), 1, 0.8);
    await t.until(cue('risk').from + 0.3);
    await t.point(panel(page).getByText('$1,230', { exact: true }), 1, 0.8);
    await t.until(cue('swap').from - 0.1);
    t.look({ x: 960, y: 650, zoom: 2 }, 1.1);
    await t.until(cue('swap').from + 2.4);
    await t.point(panel(page).getByText('$240', { exact: true }), 1, 3.1);
    await t.until(cue('depends').from + 0.3);
    await t.point(panel(page).locator('.condition').first(), 1, 0.64, 0.85);
    await t.until(cue('pell').from - 0.2);
    const { y } = await middle(panel(page).getByRole('heading', { name: 'Why it costs this much' }));
    t.scroll(y - 260, 1.3, true);
    t.look({ x: 960, y: 420, zoom: 2 }, 1.3);
    await t.until(cue('source').from);
    await t.point(panel(page).getByRole('link', { name: /Pell recalculation/ }).first(), 1.1, 0.4);
    await t.until(cue('source').to - 1.5);
    t.look({ x: 960, y: 540, zoom: 1.24 }, 1);
    await t.point(panel(page).getByRole('button', { name: 'See all options' }), 1.1);
    await t.until(cue('source').to - 0.2);
    await t.click();
    await t.until(cue('source').to - 0.1);
    await page.waitForURL(/results/);
    await page.locator('table.dates').waitFor();
    t.refresh();
  } },
  { name: 'results', from: cue('date').from - 0.3, film: async (t) => {
    const { page } = t;
    await page.goto(`${SITE}/students/nina/results?drop=chem`, { waitUntil: 'networkidle' });
    await page.getByText('+$1,600').waitFor();
    // The same picture and mouse as at the end of the take before, so the join does not show.
    t.view = { x: 960, y: 540, zoom: 1.24 };
    t.mouse = { x: 776, y: 922 };
    await page.mouse.move(t.mouse.x, t.mouse.y);
    await t.until(cue('date').from + 0.1);
    const dates = await middle(page.locator('table.dates'));
    t.scroll(dates.y - 330, 1.4);
    t.look({ x: 960, y: 300, zoom: 1.72 }, 1.4);
    await t.until(cue('later').from + 0.6);
    await t.point(page.locator('table.dates').getByText('$1,740'), 1, 1.12, 0.5);
    await t.until(cue('borrow').from - 0.5);
    const debt = await middle(page.locator('table.debt'));
    t.scroll(debt.y - 330, 1.5);
    t.look({ x: 960, y: 330, zoom: 1.6 }, 1.5);
    await t.until(cue('borrow').from + 3);
    await t.point(page.getByText('+$1,600'), 1, 0.55);
    t.look({ x: 960, y: 350, zoom: 1.75 }, 1.2);
    await t.until(cue('less').from + 0.8);
    await t.point(page.getByText('+$297'), 0.9, 0.55);
    await t.until(cue('email').from - 0.5);
    const email = await page.getByRole('heading', { name: 'Email your aid office' }).boundingBox();
    t.scroll((email?.y ?? 0) - 70, 1.4);
    t.look({ x: 960, y: 0, zoom: 1.6 }, 1.4);
    await t.until(cue('email').from + 1.6);
    t.look({ x: 960, y: 760, zoom: 1.6 }, 4.4);
  } },
  { name: 'cards', from: cue('engine').from - 0.3, film: async (t) => {
    await t.card(architecture());
    await t.until(cue('engine').from + 1.3);
    await t.card(architecture('engine'));
    await t.until(cue('solver').from - 0.1);
    await t.card(architecture('solver'));
    await t.until(cue('shared').from - 0.1);
    await t.card(architecture('shared'));
    await t.until(cue('tests').from - 0.2);
    await t.card(CARDS.tests);
    await t.until(cue('claude').from - 0.3);
    await t.card(CARDS.ai(false));
    await t.until(cue('noai').from - 0.1);
    await t.card(CARDS.ai(true));
    await t.until(cue('estimate').from - 0.3);
    await t.card(CARDS.limits(0));
    await t.until(cue('people').from - 0.1);
    await t.card(CARDS.limits(1));
    await t.until(cue('unchecked').from - 0.1);
    await t.card(CARDS.limits(2));
  } },
  { name: 'close', from: cue('anyway').from - 0.3, film: async (t) => {
    await openNina(t.page);
    await drop(t.page).click();
    await panelReady(t.page);
    t.view = { x: 960, y: 540, zoom: 1.24 };
    t.mouse = { x: 1130, y: 700 };
    t.cut();
    await t.until(cue('anyway').from + 0.2);
    t.look({ x: 960, y: 800, zoom: 1.9 }, 1.1);
    await t.point(panel(t.page).getByRole('button', { name: 'Drop anyway' }), 1.2);
    await t.until(cue('end').from - 0.1);
    await t.card(CARDS.end);
  } },
];
const endOf = (i: number): number => TAKES[i + 1]?.from ?? videoSeconds();

async function film(context: BrowserContext, i: number): Promise<void> {
  const take = TAKES[i];
  if (!take) return;
  await rm(path.join(work, take.name), { recursive: true, force: true });
  await mkdir(path.join(work, take.name), { recursive: true });
  const page = await context.newPage();
  const t = new Take(take.name, Math.round(take.from * FPS) / FPS, page);
  await take.film(t);
  await t.until(Math.round(endOf(i) * FPS) / FPS);
  await writeFile(path.join(work, take.name, 'frames.json'), JSON.stringify(t.frames));
  await page.close();
  console.log(`Filmed ${take.name}: ${t.frames.length} frames`);
}

const framesOf = async (name: string): Promise<Frame[]> => JSON.parse(await readFile(path.join(work, name, 'frames.json'), 'utf8')) as Frame[];

/** Cuts the camera's view out of a page picture. */
async function crop({ shot, view }: Frame): Promise<Buffer> {
  const width = Math.round((W / view.zoom) * DENSITY);
  const height = Math.round((H / view.zoom) * DENSITY);
  const left = Math.min(W * DENSITY - width, Math.max(0, Math.round(view.x * DENSITY - width / 2)));
  const top = Math.min(H * DENSITY - height, Math.max(0, Math.round(view.y * DENSITY - height / 2)));
  return sharp(shot).extract({ left, top, width, height }).resize(W, H, { fit: 'fill' }).removeAlpha().raw().toBuffer();
}

function blend(a: Buffer, b: Buffer, p: number): Buffer {
  const result = Buffer.allocUnsafe(b.length);
  for (let i = 0; i < b.length; i++) result[i] = mix(a[i] ?? 0, b[i] ?? 0, p);
  return result;
}

const arrow = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="46" height="64" viewBox="-2 -2 23 32"><path d="M0 0V22.5L5.4 17.5 8.9 25.6 12.7 24 9.2 16H16.6Z" fill="#17191e" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>');
const ringPicture = (left: number): Buffer => {
  const p = 1 - left / 12;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140"><circle cx="70" cy="70" r="${14 + p * 50}" fill="none" stroke="#ffd21f" stroke-width="9" opacity="${1 - p}"/></svg>`);
};

async function edit(i: number): Promise<void> {
  const take = TAKES[i];
  if (!take) return;
  const frames = await framesOf(take.name);
  const first = Math.round(take.from * FPS);
  let before = i > 0 ? (await framesOf(TAKES[i - 1]?.name ?? '')).at(-1) : undefined;
  let under: Buffer | null = null;
  const ffmpeg = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-threads', '3', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', path.join(work, `${take.name}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = once(ffmpeg, 'close');
  let lastKey = '';
  let picture: Buffer = Buffer.alloc(0);
  for (const [n, f] of frames.entries()) {
    const time = (first + n) / FPS;
    const words = list.find((c) => time >= c.from - 0.05 && time < c.to + 0.2);
    const key = JSON.stringify([f, words?.id]);
    if (key !== lastKey) {
      let base = await crop(f);
      if (f.fade > 0) {
        if (f.fade === FADE) under = before ? await crop(before) : Buffer.alloc(base.length, 255);
        if (under) base = blend(under, base, 1 - f.fade / (FADE + 1));
      }
      const top: OverlayOptions[] = [];
      if (f.mouse) {
        const x = Math.round((f.mouse.x - f.view.x) * f.view.zoom + W / 2);
        const y = Math.round((f.mouse.y - f.view.y) * f.view.zoom + H / 2);
        if (f.ring > 0) top.push({ input: ringPicture(f.ring), left: x - 70, top: y - 70 });
        if (x > 0 && x < W - 46 && y > 0 && y < H - 64) top.push({ input: arrow, left: x - 4, top: y - 4 });
      }
      if (words) {
        const input = path.join(work, 'captions', `${words.id}.png`);
        const { height } = await sharp(input).metadata();
        top.push({ input, left: 0, top: H - 48 - height });
      }
      picture = await sharp(base, { raw: { width: W, height: H, channels: 3 } }).composite(top).removeAlpha().raw().toBuffer();
      lastKey = key;
    }
    before = f;
    if (!ffmpeg.stdin.write(picture)) await once(ffmpeg.stdin, 'drain');
  }
  ffmpeg.stdin.end();
  const [code] = await closed as [number];
  if (code !== 0) throw new Error(`ffmpeg stopped on ${take.name}`);
  console.log(`Edited ${take.name}`);
}

async function makeCaptions(context: BrowserContext): Promise<void> {
  await mkdir(path.join(work, 'captions'), { recursive: true });
  const page = await context.newPage();
  for (const c of list) {
    await page.setContent(caption(c.text));
    await page.evaluate('document.fonts.ready');
    // The dark box is only as wide as its longest line.
    await page.evaluate('{ const p = document.querySelector("p"); const r = document.createRange(); r.selectNodeContents(p); p.style.width = `${Math.ceil(r.getBoundingClientRect().width) + 2}px`; }');
    const file = path.join(work, 'captions', `${c.id}.png`);
    await sharp(await page.locator('body').screenshot({ omitBackground: true })).resize(W).toFile(file);
  }
  await page.close();
}

if (!existsSync(extension)) throw new Error('Build the extension first: npm run release -w @before-you-drop/extension');
await mkdir(work, { recursive: true });
const only = process.argv.slice(2);
const chosen = TAKES.map((_, i) => i).filter((i) => only.length === 0 || only.includes(TAKES[i]?.name ?? ''));

const context = await chromium.launchPersistentContext('', {
  channel: 'chromium', viewport: { width: W, height: H }, deviceScaleFactor: DENSITY, colorScheme: 'light', locale: 'en-US',
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
});
await Promise.all([makeCaptions(context), ...chosen.map((i) => film(context, i))]);
await context.close();
await Promise.all(chosen.map(edit));

await writeFile(path.join(work, 'list.txt'), TAKES.map((t) => `file '${t.name}.mp4'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', path.join(out, 'before-you-drop-silent.mp4')]);
await writeFile(path.join(out, 'before-you-drop.srt'), srt());
const script = path.join(root, 'docs/VIDEO_SCRIPT.md');
const page = await readFile(script, 'utf8');
const marks = /<!-- table -->[^]*<!-- end -->/;
if (!marks.test(page)) throw new Error(`No place for the table in ${script}`);
await writeFile(script, page.replace(marks, () => `<!-- table -->\n${table()}\n<!-- end -->`));
console.log(`Saved the silent video and the captions in ${path.normalize(out)}`);
