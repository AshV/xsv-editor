import type { Row, ColumnDef, ExportOptions, CellValue } from '../types/xsv.types';

/**
 * Serialize data rows back to DSV text with configurable options.
 */
export function serializeData(
  data: Row[],
  columns: ColumnDef[],
  options: ExportOptions
): string {
  const { delimiter, quoteStyle, lineEnding, includeHeader } = options;
  const eol = lineEnding === 'CRLF' ? '\r\n' : '\n';
  const lines: string[] = [];

  if (includeHeader) {
    const headerLine = columns.map(col => quoteField(col.name, delimiter, quoteStyle)).join(delimiter);
    lines.push(headerLine);
  }

  for (const row of data) {
    const fields = columns.map((_, i) => {
      const val = i < row.length ? row[i] : '';
      return quoteField(cellToString(val), delimiter, quoteStyle);
    });
    lines.push(fields.join(delimiter));
  }

  return lines.join(eol);
}

function cellToString(value: CellValue): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

function quoteField(value: string, delimiter: string, quoteStyle: string): string {
  switch (quoteStyle) {
    case 'all':
      return `"${value.replace(/"/g, '""')}"`;

    case 'strings-with-special': {
      const needsQuoting = value.includes(delimiter) ||
        value.includes('"') ||
        value.includes('\n') ||
        value.includes('\r');
      if (needsQuoting) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }

    case 'minimal':
    default: {
      const needsQuoting = value.includes(delimiter) ||
        value.includes('"') ||
        value.includes('\n') ||
        value.includes('\r');
      if (needsQuoting) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }
  }
}

/**
 * Trigger a file download from serialized text.
 */
export function downloadBlob(content: string, filename: string, mimeType: string = 'text/csv'): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Copy text to the system clipboard.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  }
}
