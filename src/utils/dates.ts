export { getDailySeed, isToday, getDateString, daysBetween } from './index';

export function addDays(dateInput: string | Date, days: number): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput + 'T00:00:00') : new Date(dateInput);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function toDateString(dateInput: string | Date | number): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput + 'T00:00:00') : new Date(dateInput);
  return d.toISOString().split('T')[0];
}
