/**
 * Chart Date Helpers
 * Utilities for filling missing dates in chart data
 */

// Stats dates are UTC days, so ranges are built in UTC to line up with them

/**
 * Generate array of dates for the last N days
 */
export function generateDateRange(days: number): string[] {
  const dates: string[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - i);
    dates.push(date.toISOString().split('T')[0]);
  }

  return dates;
}

/**
 * Generate array of dates between two dates (inclusive)
 */
export function generateDateRangeBetween(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(0, 0, 0, 0);

  const current = new Date(start);
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
}

/**
 * Auto-infer date range from data
 * Returns the range from first to last date in the data
 */
export function inferDateRangeFromData<T extends { date: string }>(data: T[]): string[] {
  if (data.length === 0) return [];

  const dates = data.map((item) => item.date).sort();
  const firstDate = dates[0];
  const lastDate = dates[dates.length - 1];

  return generateDateRangeBetween(firstDate, lastDate);
}

/**
 * Fill missing dates in data array with zero values
 * If days is not specified, auto-infers the range from the data
 */
export function fillMissingDates<T extends { date: string }>(
  data: T[],
  days: number | undefined,
  defaultValue: Partial<T>
): T[] {
  // If no days specified, infer from data
  const dateRange = days !== undefined ? generateDateRange(days) : inferDateRangeFromData(data);

  const dataMap = new Map(data.map((item) => [item.date, item]));

  return dateRange.map((date) => {
    if (dataMap.has(date)) {
      return dataMap.get(date)!;
    }
    return { date, ...defaultValue } as T;
  });
}
