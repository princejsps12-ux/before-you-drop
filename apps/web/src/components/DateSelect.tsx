import { dateInWords, eachDay, type DateRange, type IsoDate } from '@before-you-drop/engine';
import type { SelectHTMLAttributes } from 'react';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * A list of the days in a term, always in words. The browser's own date field follows the device,
 * so 10/09/2026 is September for some people and October for others.
 */
export function DateSelect({ term, none, ...select }: { term: DateRange; none?: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  const months = new Map<string, IsoDate[]>();
  for (const day of eachDay(term)) {
    const month = day.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), day]);
  }
  return (
    <select {...select}>
      {none !== undefined && <option value="">{none}</option>}
      {[...months].map(([month, days]) => (
        <optgroup key={month} label={`${MONTHS[Number(month.slice(5)) - 1] ?? ''} ${month.slice(0, 4)}`}>
          {days.map((day) => <option key={day} value={day}>{dateInWords(day)}</option>)}
        </optgroup>
      ))}
    </select>
  );
}
