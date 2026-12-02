import { Decimal } from 'decimal.js';

/** This constructor is independent of the library's global configuration. */
export const D = Decimal.clone({
  precision: 128,
  rounding: Decimal.ROUND_HALF_EVEN,
  toExpNeg: -1000,
  toExpPos: 1000,
});
export type Dec = Decimal;
export const DIVISION_PLACES = 36;
export const MAX_LEDGER_EVENTS = 10_000;
const INPUT = /^-?(?:0|[1-9]\d{0,17})(?:\.\d{1,18})?$/;

export class FinancialError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'FinancialError';
    this.code = code;
  }
}

export function decimal(
  value: string,
  field = 'amount',
  sign: 'any' | 'nonnegative' | 'positive' = 'any',
): Dec {
  if (typeof value !== 'string' || !INPUT.test(value)) {
    throw new FinancialError(
      'invalid_decimal',
      `${field} must be a plain decimal with at most 18 integer and 18 fractional digits.`,
    );
  }
  const result = new D(value);
  if (sign === 'nonnegative' && result.isNegative() && !result.isZero()) {
    throw new FinancialError('invalid_sign', `${field} cannot be negative.`);
  }
  if (sign === 'positive' && !result.gt(0)) {
    throw new FinancialError('invalid_sign', `${field} must be strictly positive.`);
  }
  return result.isZero() ? new D(0) : result;
}

export function assertDerived(value: Dec, field = 'derived amount'): Dec {
  if (!value.isFinite() || value.sd() > 128 || value.e > 127 || value.e < -128) {
    throw new FinancialError(
      'derived_precision_exceeded',
      `${field} exceeds the supported 128-digit calculation envelope.`,
    );
  }
  return value.isZero() ? new D(0) : value;
}

function parts(value: Dec): { coefficient: bigint; scale: number } {
  assertDerived(value);
  const [whole, fraction = ''] = value.toFixed().split('.');
  return { coefficient: BigInt(whole + fraction), scale: fraction.length };
}

function fromParts(coefficient: bigint, scale: number): Dec {
  if (coefficient === 0n) return new D(0);
  while (scale > 0 && coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale--;
  }
  const negative = coefficient < 0n;
  const digits = (negative ? -coefficient : coefficient).toString();
  // Check before constructing or operating on a precision-limited Decimal.
  if (digits.length > 128 || digits.length - scale > 128 || digits.length - scale < -127) {
    throw new FinancialError(
      'derived_precision_exceeded',
      'Exact arithmetic exceeds the supported 128-digit calculation envelope.',
    );
  }
  const padded = digits.padStart(scale + 1, '0');
  const text = scale ? `${padded.slice(0, -scale)}.${padded.slice(-scale)}` : padded;
  return assertDerived(new D(`${negative ? '-' : ''}${text}`));
}

export function add(a: Dec, b: Dec): Dec {
  const x = parts(a);
  const y = parts(b);
  const scale = Math.max(x.scale, y.scale);
  const left = x.coefficient * 10n ** BigInt(scale - x.scale);
  const right = y.coefficient * 10n ** BigInt(scale - y.scale);
  return fromParts(left + right, scale);
}

export function sub(a: Dec, b: Dec): Dec {
  return add(a, b.negated());
}

export function sum(values: Iterable<Dec>): Dec {
  let result = new D(0);
  for (const value of values) result = add(result, value);
  return result;
}

export function mul(a: Dec, b: Dec): Dec {
  const x = parts(a);
  const y = parts(b);
  return fromParts(x.coefficient * y.coefficient, x.scale + y.scale);
}

/** Ordinary division rounds once at the documented 36-place half-even boundary. */
export function div(a: Dec, b: Dec): Dec {
  if (b.isZero()) {
    throw new FinancialError('division_by_zero', 'The calculation has a zero denominator.');
  }
  const x = parts(a);
  const y = parts(b);
  let numerator = x.coefficient * 10n ** BigInt(y.scale + DIVISION_PLACES);
  let denominator = y.coefficient * 10n ** BigInt(x.scale);
  const negative = (numerator < 0n) !== (denominator < 0n);
  if (numerator < 0n) numerator = -numerator;
  if (denominator < 0n) denominator = -denominator;

  let quotient = numerator / denominator;
  const twiceRemainder = (numerator % denominator) * 2n;
  if (twiceRemainder > denominator || (twiceRemainder === denominator && quotient % 2n !== 0n)) {
    quotient++;
  }
  return fromParts(negative ? -quotient : quotient, DIVISION_PLACES);
}

function gcd(x: bigint, y: bigint): bigint {
  while (y) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x;
}

export function exactSplit(quantity: Dec, numerator: Dec, denominator: Dec): Dec {
  const q = parts(quantity);
  const n = parts(numerator);
  const d = parts(denominator);
  if (n.scale || d.scale || n.coefficient <= 0n || d.coefficient <= 0n) {
    throw new FinancialError('invalid_split', 'Split numerator and denominator must be positive integers.');
  }

  let dividend = q.coefficient * n.coefficient;
  let divisor = d.coefficient * 10n ** BigInt(q.scale);
  const commonFactor = gcd(dividend, divisor);
  dividend /= commonFactor;
  divisor /= commonFactor;

  let twos = 0;
  let fives = 0;
  while (divisor % 2n === 0n) {
    divisor /= 2n;
    twos++;
  }
  while (divisor % 5n === 0n) {
    divisor /= 5n;
    fives++;
  }
  if (divisor !== 1n) {
    throw new FinancialError(
      'unresolved_split_quantity',
      'The exact split quantity is not a finite decimal; supply evidenced post-split quantity and adjustment records.',
    );
  }
  const scale = Math.max(twos, fives);
  return fromParts(dividend * 2n ** BigInt(scale - twos) * 5n ** BigInt(scale - fives), scale);
}

export function str(value: Dec): string {
  return value.isZero() ? '0' : assertDerived(value).toFixed();
}
