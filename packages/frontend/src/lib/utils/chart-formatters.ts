/**
 * Chart Formatting Utilities
 *
 * Shared formatters for charts to ensure consistent formatting across the application.
 */

/**
 * Format a date string (YYYY-MM-DD) to a human-readable format
 * @param dateStr - Date string in YYYY-MM-DD format
 * @param format - Format type: 'short' (e.g., 'Jan 15'), 'medium' (e.g., 'Jan 15, 2025'), 'long' (e.g., 'January 15, 2025')
 */
export function formatChartDate(
  dateStr: string,
  format: 'short' | 'medium' | 'long' = 'short'
): string {
  const date = new Date(dateStr + 'T00:00:00'); // Add time to avoid timezone issues

  const options: Intl.DateTimeFormatOptions = {
    month: format === 'long' ? 'long' : 'short',
    day: 'numeric',
    ...(format === 'medium' || format === 'long' ? { year: 'numeric' } : {}),
  };

  return date.toLocaleDateString('en-US', options);
}

/**
 * Format a value with a unit (e.g., "67 requests", "1.2 GB")
 * @param value - The numeric value
 * @param unit - The unit to append (e.g., 'requests', 'GB')
 * @param singular - Optional singular form of the unit (defaults to removing 's' from unit)
 */
export function formatValueWithUnit(value: number, unit: string, singular?: string): string {
  const formattedValue = typeof value === 'number' ? value.toLocaleString() : value;

  // Handle singular/plural
  if (value === 1) {
    const singularUnit = singular || unit.replace(/s$/, '');
    return `${formattedValue} ${singularUnit}`;
  }

  return `${formattedValue} ${unit}`;
}
