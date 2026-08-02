/**
 * Pure date helpers shared by the availability calendar and the booking modal.
 * All dates are treated as local calendar days — the iCal feed carries DATE
 * values, so time-of-day never participates in comparisons.
 */

/** Local midnight for the given date, so day comparisons ignore time-of-day. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** `YYYY-MM-DD` in local time. Never use toISOString() — it shifts to UTC. */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** `'1'`–`'12'`, matching the `booking.calendar.months.*` translation keys. */
export function monthKey(date: Date): string {
  return String(date.getMonth() + 1);
}

export function isSameDate(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function nightsBetween(checkIn: Date, checkOut: Date): number {
  const days = (startOfDay(checkOut).getTime() - startOfDay(checkIn).getTime()) / 86_400_000;
  return Math.round(days);
}
