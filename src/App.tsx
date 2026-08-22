import React, { useEffect, useCallback } from 'react';
import { useDSVStore } from './store/useDSVStore';
import TopNav from './components/toolbar/TopNav';
import ActionBar from './components/toolbar/ActionBar';
import SearchReplaceBar from './components/toolbar/SearchReplaceBar';
import DataGrid from './components/grid/DataGrid';
import StatusBar from './components/StatusBar';
import EmptyState from './components/EmptyState';
import ExportDialog from './components/modals/ExportDialog';
import FilterDialog from './components/modals/FilterDialog';
import StorageManagerDialog from './components/modals/StorageManagerDialog';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import Papa from 'papaparse';
import { detectDelimiter, detectHasHeader } from './utils/delimiterDetector';
import { generateColumns } from './utils/columnUtils';
import type { Delimiter, Row } from './types/xsv.types';

function App() {
  const { data, theme, isDirty, loadData } = useDSVStore();
  const hasData = data.length > 0;

  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Keyboard shortcuts
  useKeyboardShortcuts();

  // Beforeunload warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // Handle file import via custom event (from TopNav)
  const handleImportEvent = useCallback((e: Event) => {
    const file = (e as CustomEvent).detail as File;
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (!text) return;

      const delimiter = detectDelimiter(text);
      const result = Papa.parse<string[]>(text, {
        delimiter,
        header: false,
        skipEmptyLines: 'greedy',
        dynamicTyping: false,
      });

      const rawData = result.data as string[][];
      if (rawData.length === 0) return;

      const hasHeader = detectHasHeader(rawData);
      const headerRow = hasHeader ? rawData[0] : undefined;
      const dataRows: Row[] = (hasHeader ? rawData.slice(1) : rawData).map(row =>
        row.map(cell => {
          const trimmed = cell.trim();
          const num = Number(trimmed);
          return (trimmed !== '' && !isNaN(num)) ? num : trimmed;
        })
      );

      const colCount = Math.max(...rawData.map(r => r.length));
      const columns = generateColumns(colCount, headerRow);
      const paddedData = dataRows.map(row => {
        while (row.length < colCount) row.push('');
        return row;
      });

      loadData(paddedData, columns, {
        name: file.name,
        size: file.size,
        rowCount: paddedData.length,
        colCount,
      }, delimiter as Delimiter, hasHeader);
    };
    reader.readAsText(file);
  }, [loadData]);

  useEffect(() => {
    window.addEventListener('xsv-import-file', handleImportEvent);
    return () => window.removeEventListener('xsv-import-file', handleImportEvent);
  }, [handleImportEvent]);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100vh',
      position: 'relative', zIndex: 1,
    }}>
      <TopNav />

      {hasData && (
        <>
          <ActionBar />
          <SearchReplaceBar />
        </>
      )}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: hasData ? '8px 0 0' : 0 }}>
        {hasData ? <DataGrid /> : <EmptyState />}
      </div>

      {hasData && <StatusBar />}

      {/* Modals */}
      <ExportDialog />
      <FilterDialog />
      <StorageManagerDialog />
    </div>
  );
}

export default App;
