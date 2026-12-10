import { CURRENCY_SYMBOL } from '../constants/defaults';

/**
 * Converts a Ringgit Malaysia decimal value (e.g. 12.50) to integer sen (1250).
 */
export function rmToSen(rm: number): number {
  if (!Number.isFinite(rm)) {
    throw new Error(`Invalid MYR amount: ${rm}`);
  }
  return Math.round(rm * 100);
}

/**
 * Parses a user-entered MYR string (e.g. "RM 1,234.50", "45.5", "100") to integer sen.
 * Returns null if invalid.
 */
export function parseMYRInput(input: string): number | null {
  const cleaned = input.replace(/RM/gi, '').replace(/,/g, '').trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [ringgitPart = '0', senPart = ''] = unsigned.split('.');
  const paddedSen = senPart.padEnd(2, '0');
  const totalSen = Number.parseInt(ringgitPart, 10) * 100 + Number.parseInt(paddedSen, 10);
  if (!Number.isSafeInteger(totalSen)) return null;
  return negative ? -totalSen : totalSen;
}

export function senToRm(sen: number): number {
  return sen / 100;
}

export function formatMYR(sen: number, options?: { showSign?: boolean; compact?: boolean }): string {
  const isNegative = sen < 0;
  const absRm = Math.abs(sen) / 100;
  const formatted = new Intl.NumberFormat('en-MY', {
    minimumFractionDigits: options?.compact && absRm % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(absRm);

  const prefix = isNegative ? '-' : options?.showSign && sen > 0 ? '+' : '';
  return `${prefix}${CURRENCY_SYMBOL} ${formatted}`;
}

export function sumSen(values: readonly number[]): number {
  let total = 0;
  for (const v of values) {
    total += Math.trunc(v);
  }
  return total;
}

export function budgetUtilizationPercent(spentSen: number, limitSen: number): number {
  if (limitSen <= 0) return spentSen > 0 ? 100 : 0;
  return Math.round((spentSen * 100) / limitSen);
}
