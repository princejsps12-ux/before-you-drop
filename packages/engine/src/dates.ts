/** Calendar dates are plain "YYYY-MM-DD" text. They sort and compare correctly as text. */
export type IsoDate = string;

export interface DateRange {
  /** First day, included. */
  start: IsoDate;
  /** Last day, included. */
  end: IsoDate;
}

const MS_PER_DAY = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Whole days since 1970-01-01. UTC is used so daylight saving can never add or lose a day. */
export const toDay = (date: IsoDate): number => Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY;

export const fromDay = (day: number): IsoDate => new Date(day * MS_PER_DAY).toISOString().slice(0, 10);

export const addDays = (date: IsoDate, days: number): IsoDate => fromDay(toDay(date) + days);

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = toDay(value);
  return Number.isFinite(day) && fromDay(day) === value;
}

export const lengthInDays = ({ start, end }: DateRange): number => toDay(end) - toDay(start) + 1;

/** Every date from start to end, both included. Empty when end is before start. */
export function eachDay({ start, end }: DateRange): IsoDate[] {
  return Array.from({ length: Math.max(0, lengthInDays({ start, end })) }, (_, i) => addDays(start, i));
}

export const within = (date: IsoDate, { start, end }: DateRange): boolean => date >= start && date <= end;

/** "2026-09-14" → "Sep 14, 2026" */
export function niceDate(date: IsoDate): string {
  const [year, month, day] = date.split('-').map(Number);
  return `${MONTHS[(month ?? 1) - 1] ?? ''} ${day ?? ''}, ${year ?? ''}`;
}

/** "2026-09-14" → "Sep 14", for lists where the year is clear. */
export const shortDate = (date: IsoDate): string => niceDate(date).replace(/, \d+$/, '');

/** "2026-09-14" → "Mon, Sep 14, 2026". Words, because 10/09 is a different day in different countries. */
export const dateInWords = (date: IsoDate): string => `${WEEKDAYS[new Date(toDay(date) * MS_PER_DAY).getUTCDay()] ?? ''}, ${niceDate(date)}`;
