import { z } from 'zod';

export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD');

export const RentMonthSchema = z.coerce.number().int().min(1).max(12);

export const RentYearSchema = z.coerce.number().int().min(2000).max(2100);

export function getMonthName(month: number): string {
  const names = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return names[month - 1] ?? `Month ${month}`;
}

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
