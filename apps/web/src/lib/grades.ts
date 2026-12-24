export const GRADES = [
  [4, 'A'],
  [3, 'B'],
  [2, 'C'],
  [1, 'D'],
  [0, 'F (failing)'],
] as const;

/** The nearest letter for a number from 0 to 4. */
export const gradeName = (points: number): string => GRADES.find(([value]) => points >= value)?.[1] ?? 'F (failing)';
