const MONTHS_EN = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

export function formatMaritimeUtc(date: Date = new Date()): string {
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = MONTHS_EN[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const mins = String(date.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} · ${hours}:${mins} UTC`;
}
