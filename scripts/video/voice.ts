/*
 * Joins a voice recording to the silent video.
 *
 *   npm run voice                      uses ../before-you-drop-submission/video/voice.m4a
 *   npm run voice -- --file other.m4a  uses another recording, or the file from `npm run voiceover`
 *   npm run voice -- --start 3.2       says when "Hi" begins in the recording, in seconds
 *
 * It finds the first word by itself, puts it under the first caption, makes the voice evenly loud,
 * and refuses to make a video that breaks the 2 to 3 minute rule. Needs ffmpeg.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { clock, cues } from './script.ts';

const LONGEST = 178; // Two seconds under three minutes, to be safe.
const folder = path.join(import.meta.dirname, '../../../before-you-drop-submission/video');
const { values } = parseArgs({ options: { file: { type: 'string' }, start: { type: 'string' } } });
const voice = values.file ?? path.join(folder, 'voice.m4a');
const silent = path.join(folder, 'before-you-drop-silent.mp4');
const final = path.join(folder, 'before-you-drop-final.mp4');

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}
function run(program: string, args: string[]): string {
  const { status, stdout, stderr, error } = spawnSync(program, args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (error || status !== 0) stop(`${program} failed: ${error?.message ?? stderr.trim()}`);
  return stdout + stderr;
}
const seconds = (file: string): number => Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));

/** Where the talking starts and ends. Sounds shorter than 0.25 seconds, like a mouse click, do not count. */
function talking(file: string, length: number): { from: number; to: number } {
  const listen = (filter: string): string => run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', `highpass=f=100,${filter}`, '-f', 'null', '-']);
  // "Quiet" is measured from the loudest moment, so soft and loud recordings both work.
  const loudest = Number(/max_volume: (-?[\d.]+) dB/.exec(listen('volumedetect'))?.[1] ?? 0);
  if (loudest < -50) stop('The recording is silent. Is the microphone on?');
  const log = listen(`silencedetect=noise=${loudest - 30}dB:d=0.35`);
  const quiet = [...log.matchAll(/silence_(start|end): (-?[\d.]+)/g)].map(([, kind, at]) => ({ kind, at: Math.max(0, Number(at)) }));
  const parts: { from: number; to: number }[] = [];
  let from: number | null = 0;
  for (const { kind, at } of quiet) {
    if (kind === 'end') from = at;
    else if (from !== null) { parts.push({ from, to: at }); from = null; }
  }
  if (from !== null) parts.push({ from, to: length });
  const loud = parts.filter((part) => part.to - part.from >= 0.25);
  const [first, last] = [loud[0], loud.at(-1)];
  if (!first || !last) stop('No voice found in the recording. Please record again.');
  return { from: first.from, to: last.to };
}

if (!existsSync(silent)) stop(`The silent video is missing: ${silent}`);
if (!existsSync(voice)) stop(`No recording found. Save it as ${voice}`);

const length = seconds(voice);
const heard = talking(voice, length);
const from = values.start === undefined ? heard.from : Number(values.start);
if (!Number.isFinite(from) || from < 0 || from >= length) stop('--start must be a time inside the recording, in seconds, like 3.2');

const firstWord = cues()[0]?.from ?? 0;
const cutAt = Math.max(0, from - 0.15);
const delay = Math.max(0, firstWord - (from - cutAt));
const voiceEnd = delay + (heard.to - cutAt) + 0.8;
const picture = seconds(silent);
const total = Math.max(picture, voiceEnd);
if (voiceEnd > LONGEST) stop(`The talking ends at ${voiceEnd.toFixed(0)} seconds. The video must stay under 3 minutes. Please record again, a little faster.`);

// `adelay` can leave a gap in the time stamps instead of real silence, and some players skip a gap.
// Counting the samples again (asetpts) turns it into silence, so the voice starts at the right moment everywhere.
const clean = `atrim=${cutAt}:${Math.min(length, heard.to + 0.5)},asetpts=PTS-STARTPTS,highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,afade=t=in:d=0.08,adelay=${Math.round(delay * 1000)}:all=1,asetpts=N/SR/TB,apad`;
const longer = total > picture + 0.05; // The last picture stays on the screen until the voice ends.
run('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', voice,
  '-filter_complex', `[1:a]${clean}[a]${longer ? `;[0:v]tpad=stop_mode=clone:stop_duration=${total - picture}[v]` : ''}`,
  '-map', longer ? '[v]' : '0:v', '-map', '[a]', '-t', total.toFixed(3),
  ...(longer ? ['-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p'] : ['-c:v', 'copy']),
  '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-movflags', '+faststart', final]);

const made = seconds(final);
if (made < 120 || made >= 180) stop(`The result is ${made.toFixed(1)} seconds long. It must be between 2 and 3 minutes.`);
console.log(`Your first word is at ${from.toFixed(1)} seconds in the recording. It now starts with the first caption.`);
if (values.start === undefined) console.log(`If that is wrong, listen for your first word and run: npm run voice -- --start ${from.toFixed(1)}   (with the right number)`);
const late = voiceEnd - 0.8 - (cues().at(-1)?.to ?? 0);
if (Math.abs(late) > 4) console.log(`Note: you finished ${Math.abs(late).toFixed(0)} seconds ${late > 0 ? 'after' : 'before'} the last caption. Watch the video and check that the words fit the pictures.`);
console.log(`Saved ${path.normalize(final)} (${clock(made)})`);
