/** Prefix formula-leading text so spreadsheet apps treat CSV cells as text. */
export function neutralizeSpreadsheetFormula(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return /^\s*[=+\-@]/.test(value) ? `'${value}` : value;
}

export function neutralizeSpreadsheetFormulas<T extends Record<string, unknown>>(row: T): T {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, neutralizeSpreadsheetFormula(value)]),
  ) as T;
}