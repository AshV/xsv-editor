import type { ColumnDef } from '../types/xsv.types';

/**
 * Generate spreadsheet-style column label: A, B, ... Z, AA, AB, ...
 */
export function getColumnLabel(index: number): string {
  let label = '';
  let n = index;
  while (n >= 0) {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

/**
 * Generate default column definitions from a count and optional header row.
 */
export function generateColumns(
  colCount: number,
  headerRow?: string[]
): ColumnDef[] {
  return Array.from({ length: colCount }, (_, i) => ({
    id: `col-${i}`,
    name: headerRow && headerRow[i] ? headerRow[i].trim() : getColumnLabel(i),
    width: 150,
    originalIndex: i,
  }));
}

/**
 * Convert a cell coordinate to a spreadsheet-style reference, e.g. (2, 3) => "D3"
 */
export function getCellRef(row: number, col: number, columns?: ColumnDef[]): string {
  const colLabel = columns ? columns[col]?.name : getColumnLabel(col);
  return `${colLabel} [Row ${row + 1}]`;
}

/**
 * Compute aggregate stats for a set of numerical values.
 */
export function computeStats(values: (string | number | boolean | null)[]): {
  count: number;
  numericCount: number;
  sum: number;
  avg: number;
  min: number;
  max: number;
} {
  const nums: number[] = [];
  for (const v of values) {
    if (v === null || v === '') continue;
    const n = typeof v === 'number' ? v : Number(v);
    if (!isNaN(n)) nums.push(n);
  }

  if (nums.length === 0) {
    return { count: values.length, numericCount: 0, sum: 0, avg: 0, min: 0, max: 0 };
  }

  const sum = nums.reduce((a, b) => a + b, 0);
  return {
    count: values.length,
    numericCount: nums.length,
    sum,
    avg: sum / nums.length,
    min: Math.min(...nums),
    max: Math.max(...nums),
  };
}
