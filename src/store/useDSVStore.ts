import { create } from 'zustand';
import type {
  Row, ColumnDef, Delimiter, CellPosition, CellRange,
  SortConfig, FilterCondition, SearchOptions, SearchMatch,
  Theme, FileInfo, CellValue,
} from '../types/xsv.types';
import { generateColumns } from '../utils/columnUtils';

// ─── History Entry ────────────────────────────────────────────────────────────
interface HistoryEntry {
  label: string;
  data: Row[];
  columns: ColumnDef[];
}

// ─── Store Shape ──────────────────────────────────────────────────────────────
interface DSVState {
  // Data
  data: Row[];
  columns: ColumnDef[];
  originalData: Row[];

  // File info
  fileInfo: FileInfo | null;
  delimiter: Delimiter;
  hasHeader: boolean;
  isDirty: boolean;

  // Selection
  activeCell: CellPosition | null;
  selection: CellRange | null;
  editingCell: CellPosition | null;
  editValue: string;

  // Sort & Filter
  sortConfig: SortConfig | null;
  filters: FilterCondition[];
  filteredIndices: number[] | null;

  // Search
  searchOptions: SearchOptions;
  searchMatches: SearchMatch[];
  currentMatchIndex: number;
  showSearch: boolean;

  // History
  history: HistoryEntry[];
  historyIndex: number;

  // UI
  theme: Theme;
  isLoading: boolean;
  showExportDialog: boolean;
  showFilterDialog: boolean;
  showStorageDialog: boolean;
  showSettingsDialog: boolean;

  // Actions - Data loading
  loadData: (data: Row[], columns: ColumnDef[], fileInfo: FileInfo | null, delimiter: Delimiter, hasHeader: boolean) => void;
  clearData: () => void;

  // Actions - Cell editing
  setActiveCell: (pos: CellPosition | null) => void;
  setSelection: (range: CellRange | null) => void;
  startEditing: (pos: CellPosition) => void;
  setEditValue: (value: string) => void;
  commitEdit: () => void;
  cancelEdit: () => void;
  setCellValue: (row: number, col: number, value: CellValue) => void;
  setCellValues: (changes: { row: number; col: number; value: CellValue }[]) => void;

  // Actions - Row CRUD
  addRowAbove: (index: number) => void;
  addRowBelow: (index: number) => void;
  duplicateRow: (index: number) => void;
  deleteRows: (indices: number[]) => void;

  // Actions - Column CRUD
  addColumnLeft: (index: number) => void;
  addColumnRight: (index: number) => void;
  renameColumn: (index: number, name: string) => void;
  deleteColumn: (index: number) => void;
  clearColumn: (index: number) => void;
  resizeColumn: (index: number, width: number) => void;
  reorderColumns: (fromIndex: number, toIndex: number) => void;

  // Actions - Sort & Filter
  setSortConfig: (config: SortConfig | null) => void;
  setFilters: (filters: FilterCondition[]) => void;
  clearFilters: () => void;
  applySort: () => void;
  applyFilters: () => void;

  // Actions - Search
  setSearchOptions: (options: Partial<SearchOptions>) => void;
  performSearch: () => void;
  nextMatch: () => void;
  prevMatch: () => void;
  replaceCurrentMatch: (replacement: string) => void;
  replaceAllMatches: (replacement: string) => void;
  toggleSearch: () => void;

  // Actions - History
  undo: () => void;
  redo: () => void;
  pushHistory: (label: string) => void;

  // Actions - Settings
  setDelimiter: (delimiter: Delimiter) => void;
  setHasHeader: (hasHeader: boolean) => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;

  // Actions - Dialogs
  setShowExportDialog: (show: boolean) => void;
  setShowFilterDialog: (show: boolean) => void;
  setShowStorageDialog: (show: boolean) => void;
  setShowSettingsDialog: (show: boolean) => void;
}

const MAX_HISTORY = 100;

function cloneData(data: Row[]): Row[] {
  return data.map(row => [...row]);
}

function cloneColumns(columns: ColumnDef[]): ColumnDef[] {
  return columns.map(col => ({ ...col }));
}

export const useDSVStore = create<DSVState>((set, get) => ({
  // ─── Initial State ────────────────────────────────────────────────────
  data: [],
  columns: [],
  originalData: [],
  fileInfo: null,
  delimiter: ',',
  hasHeader: true,
  isDirty: false,
  activeCell: null,
  selection: null,
  editingCell: null,
  editValue: '',
  sortConfig: null,
  filters: [],
  filteredIndices: null,
  searchOptions: { query: '', caseSensitive: false, useRegex: false, wholeWord: false },
  searchMatches: [],
  currentMatchIndex: -1,
  showSearch: false,
  history: [],
  historyIndex: -1,
  theme: (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light',
  isLoading: false,
  showExportDialog: false,
  showFilterDialog: false,
  showStorageDialog: false,
  showSettingsDialog: false,

  // ─── Data Loading ─────────────────────────────────────────────────────
  loadData: (data, columns, fileInfo, delimiter, hasHeader) => {
    set({
      data: cloneData(data),
      columns: cloneColumns(columns),
      originalData: cloneData(data),
      fileInfo,
      delimiter,
      hasHeader,
      isDirty: false,
      activeCell: null,
      selection: null,
      editingCell: null,
      editValue: '',
      sortConfig: null,
      filters: [],
      filteredIndices: null,
      searchMatches: [],
      currentMatchIndex: -1,
      history: [{ label: 'Initial load', data: cloneData(data), columns: cloneColumns(columns) }],
      historyIndex: 0,
    });
  },

  clearData: () => {
    set({
      data: [],
      columns: [],
      originalData: [],
      fileInfo: null,
      isDirty: false,
      activeCell: null,
      selection: null,
      editingCell: null,
      history: [],
      historyIndex: -1,
      sortConfig: null,
      filters: [],
      filteredIndices: null,
      searchMatches: [],
      currentMatchIndex: -1,
    });
  },

  // ─── Cell Editing ─────────────────────────────────────────────────────
  setActiveCell: (pos) => set({ activeCell: pos, selection: pos ? { start: pos, end: pos } : null }),

  setSelection: (range) => set({ selection: range }),

  startEditing: (pos) => {
    const { data } = get();
    const value = pos.row < data.length && pos.col < data[pos.row].length
      ? String(data[pos.row][pos.col] ?? '')
      : '';
    set({ editingCell: pos, editValue: value });
  },

  setEditValue: (value) => set({ editValue: value }),

  commitEdit: () => {
    const { editingCell, editValue, data, columns } = get();
    if (!editingCell) return;

    const { row, col } = editingCell;
    const oldValue = row < data.length && col < data[row].length ? data[row][col] : '';
    if (String(oldValue ?? '') === editValue) {
      set({ editingCell: null, editValue: '' });
      return;
    }

    get().pushHistory('Edit cell');
    const newData = cloneData(data);
    // Ensure row exists
    while (newData.length <= row) {
      newData.push(new Array(columns.length).fill(''));
    }
    // Ensure col exists
    while (newData[row].length <= col) {
      newData[row].push('');
    }

    // Try to preserve number type
    const num = Number(editValue);
    newData[row][col] = editValue === '' ? '' : (!isNaN(num) && editValue.trim() !== '' ? num : editValue);

    set({ data: newData, editingCell: null, editValue: '', isDirty: true });
  },

  cancelEdit: () => set({ editingCell: null, editValue: '' }),

  setCellValue: (row, col, value) => {
    const { data, columns } = get();
    get().pushHistory('Set cell');
    const newData = cloneData(data);
    while (newData.length <= row) newData.push(new Array(columns.length).fill(''));
    while (newData[row].length <= col) newData[row].push('');
    newData[row][col] = value;
    set({ data: newData, isDirty: true });
  },

  setCellValues: (changes) => {
    const { data, columns } = get();
    get().pushHistory('Set cells');
    const newData = cloneData(data);
    for (const { row, col, value } of changes) {
      while (newData.length <= row) newData.push(new Array(columns.length).fill(''));
      while (newData[row].length <= col) newData[row].push('');
      newData[row][col] = value;
    }
    set({ data: newData, isDirty: true });
  },

  // ─── Row CRUD ─────────────────────────────────────────────────────────
  addRowAbove: (index) => {
    const { data, columns } = get();
    get().pushHistory('Add row above');
    const newRow: Row = new Array(columns.length).fill('');
    const newData = [...data];
    newData.splice(index, 0, newRow);
    set({ data: newData, isDirty: true, fileInfo: get().fileInfo ? { ...get().fileInfo!, rowCount: newData.length } : null });
  },

  addRowBelow: (index) => {
    const { data, columns } = get();
    get().pushHistory('Add row below');
    const newRow: Row = new Array(columns.length).fill('');
    const newData = [...data];
    newData.splice(index + 1, 0, newRow);
    set({ data: newData, isDirty: true, fileInfo: get().fileInfo ? { ...get().fileInfo!, rowCount: newData.length } : null });
  },

  duplicateRow: (index) => {
    const { data } = get();
    if (index < 0 || index >= data.length) return;
    get().pushHistory('Duplicate row');
    const newData = [...data];
    newData.splice(index + 1, 0, [...data[index]]);
    set({ data: newData, isDirty: true, fileInfo: get().fileInfo ? { ...get().fileInfo!, rowCount: newData.length } : null });
  },

  deleteRows: (indices) => {
    const { data } = get();
    if (indices.length === 0) return;
    get().pushHistory('Delete rows');
    const indexSet = new Set(indices);
    const newData = data.filter((_, i) => !indexSet.has(i));
    set({ data: newData, isDirty: true, activeCell: null, selection: null, fileInfo: get().fileInfo ? { ...get().fileInfo!, rowCount: newData.length } : null });
  },

  // ─── Column CRUD ──────────────────────────────────────────────────────
  addColumnLeft: (index) => {
    const { data, columns } = get();
    get().pushHistory('Add column left');
    const newCol: ColumnDef = {
      id: `col-${Date.now()}`,
      name: `Column ${columns.length + 1}`,
      width: 150,
      originalIndex: columns.length,
    };
    const newColumns = [...columns];
    newColumns.splice(index, 0, newCol);
    const newData = data.map(row => {
      const newRow = [...row];
      newRow.splice(index, 0, '');
      return newRow;
    });
    set({ data: newData, columns: newColumns, isDirty: true, fileInfo: get().fileInfo ? { ...get().fileInfo!, colCount: newColumns.length } : null });
  },

  addColumnRight: (index) => {
    const { data, columns } = get();
    get().pushHistory('Add column right');
    const newCol: ColumnDef = {
      id: `col-${Date.now()}`,
      name: `Column ${columns.length + 1}`,
      width: 150,
      originalIndex: columns.length,
    };
    const newColumns = [...columns];
    newColumns.splice(index + 1, 0, newCol);
    const newData = data.map(row => {
      const newRow = [...row];
      newRow.splice(index + 1, 0, '');
      return newRow;
    });
    set({ data: newData, columns: newColumns, isDirty: true, fileInfo: get().fileInfo ? { ...get().fileInfo!, colCount: newColumns.length } : null });
  },

  renameColumn: (index, name) => {
    const { columns } = get();
    get().pushHistory('Rename column');
    const newColumns = cloneColumns(columns);
    newColumns[index].name = name;
    set({ columns: newColumns, isDirty: true });
  },

  deleteColumn: (index) => {
    const { data, columns } = get();
    if (columns.length <= 1) return;
    get().pushHistory('Delete column');
    const newColumns = columns.filter((_, i) => i !== index);
    const newData = data.map(row => row.filter((_, i) => i !== index));
    set({ data: newData, columns: newColumns, isDirty: true, fileInfo: get().fileInfo ? { ...get().fileInfo!, colCount: newColumns.length } : null });
  },

  clearColumn: (index) => {
    const { data } = get();
    get().pushHistory('Clear column');
    const newData = data.map(row => {
      const newRow = [...row];
      if (index < newRow.length) newRow[index] = '';
      return newRow;
    });
    set({ data: newData, isDirty: true });
  },

  resizeColumn: (index, width) => {
    const { columns } = get();
    const newColumns = cloneColumns(columns);
    newColumns[index].width = Math.max(60, width);
    set({ columns: newColumns });
  },

  reorderColumns: (fromIndex, toIndex) => {
    const { data, columns } = get();
    if (fromIndex === toIndex) return;
    get().pushHistory('Reorder columns');

    const newColumns = [...columns];
    const [moved] = newColumns.splice(fromIndex, 1);
    newColumns.splice(toIndex, 0, moved);

    const newData = data.map(row => {
      const newRow = new Array(row.length);
      const temp = [...row];
      const [movedVal] = temp.splice(fromIndex, 1);
      temp.splice(toIndex, 0, movedVal);
      for (let i = 0; i < temp.length; i++) newRow[i] = temp[i];
      return newRow;
    });

    set({ data: newData, columns: newColumns, isDirty: true });
  },

  // ─── Sort ─────────────────────────────────────────────────────────────
  setSortConfig: (config) => set({ sortConfig: config }),

  applySort: () => {
    const { data, sortConfig, originalData } = get();
    if (!sortConfig || sortConfig.direction === 'none') {
      set({ data: cloneData(originalData), sortConfig: null });
      return;
    }

    get().pushHistory('Sort');
    const { columnIndex, direction } = sortConfig;
    const newData = cloneData(data);
    newData.sort((a, b) => {
      const valA = columnIndex < a.length ? a[columnIndex] : '';
      const valB = columnIndex < b.length ? b[columnIndex] : '';

      const numA = Number(valA);
      const numB = Number(valB);
      const bothNumeric = !isNaN(numA) && !isNaN(numB) && String(valA).trim() !== '' && String(valB).trim() !== '';

      let cmp: number;
      if (bothNumeric) {
        cmp = numA - numB;
      } else {
        cmp = String(valA ?? '').localeCompare(String(valB ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      }

      return direction === 'desc' ? -cmp : cmp;
    });

    set({ data: newData, isDirty: true });
  },

  // ─── Filter ───────────────────────────────────────────────────────────
  setFilters: (filters) => set({ filters }),

  clearFilters: () => set({ filters: [], filteredIndices: null }),

  applyFilters: () => {
    const { data, filters } = get();
    if (filters.length === 0) {
      set({ filteredIndices: null });
      return;
    }

    const indices: number[] = [];
    for (let i = 0; i < data.length; i++) {
      let pass = true;
      for (const filter of filters) {
        const cellVal = String(data[i][filter.columnIndex] ?? '');
        if (!matchFilter(cellVal, filter)) {
          pass = false;
          break;
        }
      }
      if (pass) indices.push(i);
    }
    set({ filteredIndices: indices });
  },

  // ─── Search ───────────────────────────────────────────────────────────
  setSearchOptions: (options) => {
    set(state => ({ searchOptions: { ...state.searchOptions, ...options } }));
  },

  performSearch: () => {
    const { data, searchOptions } = get();
    const { query, caseSensitive, useRegex, wholeWord } = searchOptions;

    if (!query) {
      set({ searchMatches: [], currentMatchIndex: -1 });
      return;
    }

    let pattern: RegExp;
    try {
      let src = useRegex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (wholeWord) src = `\\b${src}\\b`;
      pattern = new RegExp(src, caseSensitive ? 'g' : 'gi');
    } catch {
      set({ searchMatches: [], currentMatchIndex: -1 });
      return;
    }

    const matches: SearchMatch[] = [];
    for (let r = 0; r < data.length; r++) {
      for (let c = 0; c < data[r].length; c++) {
        const val = String(data[r][c] ?? '');
        if (pattern.test(val)) {
          matches.push({ row: r, col: c });
        }
        pattern.lastIndex = 0;
      }
    }

    set({ searchMatches: matches, currentMatchIndex: matches.length > 0 ? 0 : -1 });
  },

  nextMatch: () => {
    const { searchMatches, currentMatchIndex } = get();
    if (searchMatches.length === 0) return;
    const next = (currentMatchIndex + 1) % searchMatches.length;
    set({ currentMatchIndex: next, activeCell: searchMatches[next] });
  },

  prevMatch: () => {
    const { searchMatches, currentMatchIndex } = get();
    if (searchMatches.length === 0) return;
    const prev = (currentMatchIndex - 1 + searchMatches.length) % searchMatches.length;
    set({ currentMatchIndex: prev, activeCell: searchMatches[prev] });
  },

  replaceCurrentMatch: (replacement) => {
    const { searchMatches, currentMatchIndex, data, searchOptions } = get();
    if (currentMatchIndex < 0 || currentMatchIndex >= searchMatches.length) return;

    get().pushHistory('Replace');
    const match = searchMatches[currentMatchIndex];
    const newData = cloneData(data);
    const cellVal = String(newData[match.row][match.col] ?? '');

    const { query, caseSensitive, useRegex, wholeWord } = searchOptions;
    let src = useRegex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (wholeWord) src = `\\b${src}\\b`;
    const pattern = new RegExp(src, caseSensitive ? '' : 'i');
    newData[match.row][match.col] = cellVal.replace(pattern, replacement);

    set({ data: newData, isDirty: true });
    // Re-search after replace
    setTimeout(() => get().performSearch(), 0);
  },

  replaceAllMatches: (replacement) => {
    const { searchMatches, data, searchOptions } = get();
    if (searchMatches.length === 0) return;

    get().pushHistory('Replace all');
    const newData = cloneData(data);
    const { query, caseSensitive, useRegex, wholeWord } = searchOptions;
    let src = useRegex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (wholeWord) src = `\\b${src}\\b`;
    const pattern = new RegExp(src, caseSensitive ? 'g' : 'gi');

    for (const match of searchMatches) {
      const cellVal = String(newData[match.row][match.col] ?? '');
      newData[match.row][match.col] = cellVal.replace(pattern, replacement);
    }

    set({ data: newData, isDirty: true, searchMatches: [], currentMatchIndex: -1 });
  },

  toggleSearch: () => {
    set(state => {
      if (state.showSearch) {
        return { showSearch: false, searchMatches: [], currentMatchIndex: -1, searchOptions: { ...state.searchOptions, query: '' } };
      }
      return { showSearch: true };
    });
  },

  // ─── History ──────────────────────────────────────────────────────────
  pushHistory: (label) => {
    const { data, columns, history, historyIndex } = get();
    // Truncate future history
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ label, data: cloneData(data), columns: cloneColumns(columns) });
    // Cap history
    if (newHistory.length > MAX_HISTORY) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    set({
      data: cloneData(prev.data),
      columns: cloneColumns(prev.columns),
      historyIndex: historyIndex - 1,
      isDirty: true,
      editingCell: null,
    });
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    set({
      data: cloneData(next.data),
      columns: cloneColumns(next.columns),
      historyIndex: historyIndex + 1,
      isDirty: true,
      editingCell: null,
    });
  },

  // ─── Settings ─────────────────────────────────────────────────────────
  setDelimiter: (delimiter) => set({ delimiter }),
  setHasHeader: (hasHeader) => set({ hasHeader }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set(state => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

  // ─── Dialogs ──────────────────────────────────────────────────────────
  setShowExportDialog: (show) => set({ showExportDialog: show }),
  setShowFilterDialog: (show) => set({ showFilterDialog: show }),
  setShowStorageDialog: (show) => set({ showStorageDialog: show }),
  setShowSettingsDialog: (show) => set({ showSettingsDialog: show }),
}));

// ─── Filter Helper ────────────────────────────────────────────────────────────
function matchFilter(cellVal: string, filter: FilterCondition): boolean {
  const val = cellVal.toLowerCase();
  const target = filter.value.toLowerCase();

  switch (filter.operator) {
    case 'contains': return val.includes(target);
    case 'not-contains': return !val.includes(target);
    case 'equals': return val === target;
    case 'not-equals': return val !== target;
    case 'starts-with': return val.startsWith(target);
    case 'ends-with': return val.endsWith(target);
    case 'greater-than': return Number(cellVal) > Number(filter.value);
    case 'less-than': return Number(cellVal) < Number(filter.value);
    case 'is-empty': return cellVal.trim() === '';
    case 'is-not-empty': return cellVal.trim() !== '';
    default: return true;
  }
}
