import type { Delimiter } from '../types/xsv.types';

/**
 * Detects the most likely delimiter used in a DSV text sample.
 * Analyses first N lines and scores each candidate delimiter by consistency.
 */
const CANDIDATE_DELIMITERS: Delimiter[] = [',', '\t', ';', '|'];

export function detectDelimiter(text: string): Delimiter {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0).slice(0, 20);
  if (lines.length === 0) return ',';

  let bestDelimiter: Delimiter = ',';
  let bestScore = -1;

  for (const delim of CANDIDATE_DELIMITERS) {
    const counts = lines.map(line => countDelimiterOccurrences(line, delim));
    const nonZero = counts.filter(c => c > 0);

    if (nonZero.length === 0) continue;

    // Consistency: all lines should have roughly the same count
    const avg = nonZero.reduce((a, b) => a + b, 0) / nonZero.length;
    const variance = nonZero.reduce((sum, c) => sum + Math.pow(c - avg, 2), 0) / nonZero.length;
    const consistency = avg > 0 ? 1 / (1 + variance / avg) : 0;
    const coverage = nonZero.length / lines.length;
    const score = avg * consistency * coverage;

    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delim;
    }
  }

  return bestDelimiter;
}

function countDelimiterOccurrences(line: string, delim: string): number {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes && ch === delim) {
      count++;
    }
  }
  return count;
}

/**
 * Heuristic header detection: headers are typically all-text, unique,
 * and don't look like data rows (which may contain numbers, dates, etc.).
 */
export function detectHasHeader(rows: string[][]): boolean {
  if (rows.length < 2) return false;

  const firstRow = rows[0];
  const secondRow = rows[1];

  // If first row is all strings and second row has some numbers, likely header
  const firstRowAllText = firstRow.every(cell => isNaN(Number(cell)) && cell.trim().length > 0);
  const secondRowHasNumbers = secondRow.some(cell => !isNaN(Number(cell)) && cell.trim().length > 0);

  if (firstRowAllText && secondRowHasNumbers) return true;

  // Check for unique column names
  const uniqueFirst = new Set(firstRow.map(c => c.trim().toLowerCase()));
  if (uniqueFirst.size === firstRow.length && firstRow.length > 1) return true;

  return false;
}

/**
 * Detect text encoding from the BOM (Byte Order Mark).
 */
export function detectEncoding(buffer: ArrayBuffer): 'UTF-8' | 'UTF-16' | 'Latin1' {
  const bytes = new Uint8Array(buffer.slice(0, 4));

  // UTF-8 BOM
  if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) return 'UTF-8';
  // UTF-16 LE BOM
  if (bytes[0] === 0xFF && bytes[1] === 0xFE) return 'UTF-16';
  // UTF-16 BE BOM
  if (bytes[0] === 0xFE && bytes[1] === 0xFF) return 'UTF-16';

  // Heuristic: check for null bytes (common in UTF-16)
  const sample = new Uint8Array(buffer.slice(0, Math.min(1000, buffer.byteLength)));
  const nullCount = sample.filter(b => b === 0).length;
  if (nullCount > sample.length * 0.1) return 'UTF-16';

  // Check for non-ASCII characters outside Latin1 range
  const highBytes = sample.filter(b => b > 0x7F);
  if (highBytes.length > 0) {
    // Try to validate as UTF-8
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(buffer.slice(0, Math.min(10000, buffer.byteLength)));
      return 'UTF-8';
    } catch {
      return 'Latin1';
    }
  }

  return 'UTF-8';
}

export function getDelimiterLabel(delim: Delimiter): string {
  switch (delim) {
    case ',': return 'Comma (,)';
    case '\t': return 'Tab (\\t)';
    case ';': return 'Semicolon (;)';
    case '|': return 'Pipe (|)';
    default: return `Custom (${delim})`;
  }
}
