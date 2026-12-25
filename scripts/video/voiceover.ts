/*
 * Makes the voiceover with Kokoro-82M, one script line at a time. It runs on this computer: no account, no key, no cost.
 *
 *   npm run voiceover -- af_heart
 *
 * Each line starts with its caption. Whisper then listens to every line, and the command shows each line that it heard differently.
 * After that, `npm run voice -- --file <the file it prints>` joins the voice to the video. Needs uv and ffmpeg.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cues } from './script.ts';

const PAUSE = 0.2; // The shortest pause between two lines, in seconds.

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** 2515 is "two thousand five hundred fifteen". Works below one million. */
export function numberWords(n: number): string {
  if (n < 20) return ONES[n] ?? '';
  if (n < 100) return `${TENS[Math.floor(n / 10)] ?? ''}${n % 10 ? `-${ONES[n % 10] ?? ''}` : ''}`;
  const [size, name] = n < 1000 ? [100, 'hundred'] : [1000, 'thousand'];
  return `${numberWords(Math.floor(n / size))} ${name}${n % size ? ` ${numberWords(n % size)}` : ''}`;
}
/** The caption as it must be spoken. The voice never sees a digit, so it cannot read one wrongly. */
export const spoken = (text: string): string => text
  .replace(/\$(\d+(?:,\d{3})*)/g, (_, digits: string) => `${numberWords(Number(digits.replaceAll(',', '')))} dollars`)
  .replace(/\d+(?:,\d{3})*/g, (digits) => numberWords(Number(digits.replaceAll(',', ''))))
  .replace('College/University', 'College University')
  .replaceAll('’', "'")
  .replace(/^[a-z]/, (letter) => letter.toUpperCase());

/** Names that Kokoro does not know, with their sounds. Whisper may spell a made-up name in another way. */
const SOUNDS: Record<string, string> = { GradBuddy: '[GradBuddy](/ɡɹˈædbˌʌdi/)' };
const plain = (text: string): string => text.toLowerCase().replaceAll('-', ' ').replace(/[^a-z' ]/g, '').replace(/\s+/g, ' ').trim();

function run(program: string, args: string[], input = ''): string {
  const { status, stdout, stderr, error } = spawnSync(program, args, { encoding: 'utf8', input, maxBuffer: 1 << 28 });
  if (error || status !== 0) stop(`${program} failed: ${error?.message ?? stderr.trim().slice(-1500)}`);
  return stdout;
}
const kokoro = (task: 'say' | 'listen', jobs: object[]): Record<string, string>[] =>
  run('uv', ['run', '--quiet', path.join(import.meta.dirname, 'kokoro_say.py'), task], JSON.stringify(jobs)).trim().split('\n').map((line) => JSON.parse(line) as Record<string, string>);
const note = (file: string): string => file.replace(/\.wav$/, '.txt');
const seconds = (file: string): number => Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));

if (import.meta.main) {
  const voice = process.argv[2] ?? stop('Say which voice, for example: npm run voiceover -- af_heart');
  const folder = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, '../../../before-you-drop-submission/voice'));
  mkdirSync(path.join(folder, 'lines'), { recursive: true });

  const lines = cues().map((cue) => ({ ...cue, say: spoken(cue.text), raw: path.join(folder, 'lines', `${voice}-${cue.id}-raw.wav`), file: path.join(folder, 'lines', `${voice}-${cue.id}.wav`) }));
  // A line with the same words as last time is kept, so only changed lines are made again.
  const changed = lines.filter(({ say, file }) => !existsSync(file) || !existsSync(note(file)) || readFileSync(note(file), 'utf8') !== say);
  console.log(`Made again: ${changed.map(({ id }) => id).join(', ') || 'nothing'}`);
  if (changed.length > 0) kokoro('say', changed.map(({ say, raw }) => ({ voice, file: raw, text: Object.entries(SOUNDS).reduce((text, [word, sound]) => text.replaceAll(word, sound), say) })));
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03';
  for (const { raw, file, say } of changed) {
    run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', `${trim},areverse,${trim},areverse`, '-ar', '48000', '-ac', '1', file]);
    writeFileSync(note(file), say);
  }

  const heard = kokoro('listen', lines.map(({ file }) => ({ file })));
  let free = 0;
  let wrong = 0;
  const starts = lines.map((line, i) => {
    const long = seconds(line.file);
    const at = Math.max(line.from, free);
    free = at + long + PAUSE;
    const same = plain(heard[i]?.['heard'] ?? '') === plain(line.say);
    if (!same) wrong++;
    console.log(`${same ? 'ok   ' : 'CHECK'} ${line.id.padEnd(9)} voice ${long.toFixed(1)} s, caption ${(line.to - line.from).toFixed(1)} s, late ${(at - line.from).toFixed(1)} s${same ? '' : `\n      script: ${line.say}\n      heard:  ${heard[i]?.['heard'] ?? ''}`}`);
    return at;
  });
  const out = path.join(folder, `voiceover-${voice}.wav`);
  run('ffmpeg', ['-v', 'error', '-y', ...lines.flatMap(({ file }) => ['-i', file]),
    '-filter_complex', `${starts.map((at, i) => `[${i}:a]adelay=${Math.round(at * 1000)}:all=1,asetpts=N/SR/TB[a${i}]`).join(';')};${starts.map((_, i) => `[a${i}]`).join('')}amix=inputs=${starts.length}:normalize=0:duration=longest`,
    '-ar', '48000', out]);
  console.log(`Saved ${out} (${seconds(out).toFixed(1)} s). Lines to check by ear: ${wrong}`);
}
