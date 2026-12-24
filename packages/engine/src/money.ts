/**
 * Money is always a whole number of cents. Percentages are applied with whole-number
 * arithmetic, so results never pick up floating-point noise such as 0.1 + 0.2.
 */
export type Cents = number;

export const dollars = (amount: number): Cents => Math.round(amount * 100);

/** value × numerator ÷ denominator, rounded half up to a whole number. Inputs must be ≥ 0. */
export function mulDiv(value: number, numerator: number, denominator: number): number {
  if (denominator <= 0) throw new RangeError('denominator must be positive');
  const product = value * numerator;
  if (value < 0 || numerator < 0 || !Number.isSafeInteger(product)) {
    throw new RangeError('mulDiv needs non-negative whole numbers in the safe range');
  }
  const remainder = product % denominator;
  return (product - remainder) / denominator + (remainder * 2 >= denominator ? 1 : 0);
}

/** Nearest whole percent, .5 rounds up (87.5% becomes 88%), never above 100. */
export const wholePercent = (part: number, whole: number): number =>
  Math.min(100, mulDiv(part, 100, whole));

export const roundToDollar = (cents: Cents): Cents => mulDiv(cents, 1, 100) * 100;

export const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/** 92438 → "$924.38", 90000 → "$900", -5000 → "-$50" */
export function usd(cents: Cents): string {
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100).toLocaleString('en-US');
  const rest = abs % 100;
  return `${cents < 0 ? '-' : ''}$${whole}${rest === 0 ? '' : `.${String(rest).padStart(2, '0')}`}`;
}

/** "$5" when it costs the student, "$5 back" when the student comes out ahead. */
export const cost = (cents: Cents): string => (cents < 0 ? `${usd(-cents)} back` : usd(cents));
