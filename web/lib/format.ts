import { UNIT } from './chain.ts';

const number = (value: bigint) => Number(value) / Number(UNIT);

export const dollars = (value: bigint, digits = 2) =>
  number(value).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

export const shares = (value: bigint) =>
  number(value).toLocaleString('en-US', { maximumFractionDigits: 4 });

export const percent = (bps: number, digits = 0) => `${(bps / 100).toFixed(digits)}%`;

/** Parse what a person typed into 7-decimal units. Undefined when it is not a number. */
export function parseAmount(text: string): bigint | undefined {
  const clean = text.replaceAll(',', '').trim();
  const match = /^(\d*)(?:\.(\d{0,7})\d*)?$/.exec(clean);
  if (!match || (!match[1] && !match[2]) || match[1].length > 12) return undefined;
  return BigInt(match[1] || 0) * UNIT + BigInt((match[2] ?? '').padEnd(7, '0'));
}

/** Units back into an input field, without grouping. */
export function amountText(value: bigint, digits = 7): string {
  const fraction = (value % UNIT).toString().padStart(7, '0').slice(0, digits).replace(/0+$/, '');
  return `${value / UNIT}${fraction && `.${fraction}`}`;
}

export const when = (seconds: number | bigint, options: Intl.DateTimeFormatOptions = {}) =>
  new Date(Number(seconds) * 1000).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    ...options,
  });

export function duration(seconds: number): string {
  const minutes = Math.max(0, Math.ceil(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
  const days = Math.floor(hours / 24);
  return hours % 24 ? `${days} days ${hours % 24} h` : `${days} days`;
}

export const shortAddress = (address: string) => `${address.slice(0, 4)}…${address.slice(-4)}`;
