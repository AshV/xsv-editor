// ─── Core Cell & Data Types ───────────────────────────────────────────────────

export type CellValue = string | number | boolean | null;

export type Row = CellValue[];

export interface ColumnDef {
  id: string;
  name: string;
  width: number;
  originalIndex: number;
}

// ─── Delimiter & Encoding ─────────────────────────────────────────────────────

export type Delimiter = ',' | '\t' | ';' | '|' | string;

export type Encoding = 'UTF-8' | 'UTF-16' | 'Latin1';

export type LineEnding = 'LF' | 'CRLF';

export type QuoteStyle = 'minimal' | 'all' | 'strings-with-special';

// ─── Parsing ──────────────────────────────────────────────────────────────────

export interface ParseOptions {
  delimiter: Delimiter;
  hasHeader: boolean;
  encoding: Encoding;
}

export interface ParseResult {
  data: Row[];
  columns: ColumnDef[];
  delimiter: Delimiter;
  hasHeader: boolean;
  encoding: Encoding;
  rowCount: number;
  colCount: number;
}

// ─── Worker Messages ──────────────────────────────────────────────────────────

export interface WorkerParseRequest {
  type: 'parse';
  file: File | string;
  options?: Partial<ParseOptions>;
}

export interface WorkerParseResponse {
  type: 'parse-result';
  result: ParseResult;
}

export interface WorkerErrorResponse {
  type: 'error';
  message: string;
}

export type WorkerMessage = WorkerParseRequest;
export type WorkerResponse = WorkerParseResponse | WorkerErrorResponse;

// ─── Export ───────────────────────────────────────────────────────────────────

export interface ExportOptions {
  delimiter: Delimiter;
  quoteStyle: QuoteStyle;
  lineEnding: LineEnding;
  includeHeader: boolean;
  filename: string;
}

// ─── Selection ────────────────────────────────────────────────────────────────

export interface CellPosition {
  row: number;
  col: number;
}

export interface CellRange {
  start: CellPosition;
  end: CellPosition;
}

// ─── Sorting ──────────────────────────────────────────────────────────────────

export type SortDirection = 'asc' | 'desc' | 'none';

export interface SortConfig {
  columnIndex: number;
  direction: SortDirection;
}

// ─── Filtering ────────────────────────────────────────────────────────────────

export type FilterOperator =
  | 'contains'
  | 'not-contains'
  | 'equals'
  | 'not-equals'
  | 'starts-with'
  | 'ends-with'
  | 'greater-than'
  | 'less-than'
  | 'is-empty'
  | 'is-not-empty';

export interface FilterCondition {
  columnIndex: number;
  operator: FilterOperator;
  value: string;
}

// ─── Search & Replace ─────────────────────────────────────────────────────────

export interface SearchOptions {
  query: string;
  caseSensitive: boolean;
  useRegex: boolean;
  wholeWord: boolean;
}

export interface SearchMatch {
  row: number;
  col: number;
}

// ─── History / Command Pattern ────────────────────────────────────────────────

export interface HistoryCommand {
  id: string;
  label: string;
  timestamp: number;
  execute: () => void;
  undo: () => void;
}

// ─── Local Storage ────────────────────────────────────────────────────────────

export interface StorageSnapshot {
  id: string;
  name: string;
  timestamp: number;
  data: Row[];
  columns: ColumnDef[];
  delimiter: Delimiter;
  hasHeader: boolean;
  rowCount: number;
  colCount: number;
}

// ─── UI State ─────────────────────────────────────────────────────────────────

export type Theme = 'light' | 'dark';

export interface FileInfo {
  name: string;
  size: number;
  rowCount: number;
  colCount: number;
}
