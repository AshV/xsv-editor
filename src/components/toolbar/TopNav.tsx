import React from 'react';
import {
  Undo2, Redo2, Search, Download, Upload, Sun, Moon,
  FileSpreadsheet, Save, HardDrive,
} from 'lucide-react';
import { useDSVStore } from '../../store/useDSVStore';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TopNav() {
  const {
    fileInfo, isDirty, theme, history, historyIndex,
    undo, redo, toggleTheme, toggleSearch, showSearch,
    setShowExportDialog, setShowStorageDialog, clearData,
  } = useDSVStore();

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Re-use the same logic - clear and re-trigger App flow
    clearData();
    // Small delay to let empty state render, then re-trigger
    setTimeout(() => {
      const event = new CustomEvent('xsv-import-file', { detail: file });
      window.dispatchEvent(event);
    }, 50);
    e.target.value = '';
  };

  return (
    <header className="glass-panel" style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '6px 12px', borderRadius: 0,
      borderBottom: '1px solid var(--border-subtle)',
      borderTop: 'none', borderLeft: 'none', borderRight: 'none',
      position: 'relative', zIndex: 20,
    }}>
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 4 }}>
        <div style={{
          width: 28, height: 28, borderRadius: 'var(--radius-sm)',
          background: 'var(--accent-gradient)', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <FileSpreadsheet size={16} color="white" />
        </div>
        <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: '-0.02em' }}>XSV</span>
      </div>

      <div className="separator" />

      {/* File Info */}
      {fileInfo && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <span style={{ fontWeight: 500, maxWidth: 180 }} className="truncate">
              {fileInfo.name}
            </span>
            {isDirty && (
              <span className="badge warning" style={{ fontSize: 10 }}>Modified</span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--text-tertiary)' }}>
            <span className="mono">{fileInfo.rowCount.toLocaleString()} rows</span>
            <span>·</span>
            <span className="mono">{fileInfo.colCount} cols</span>
            <span>·</span>
            <span className="mono">{formatFileSize(fileInfo.size)}</span>
          </div>
          <div className="separator" />
        </>
      )}

      {/* Undo / Redo */}
      <button className="glass-button icon-only tooltip" data-tooltip="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo}>
        <Undo2 size={15} />
      </button>
      <button className="glass-button icon-only tooltip" data-tooltip="Redo (Ctrl+Y)" onClick={redo} disabled={!canRedo}>
        <Redo2 size={15} />
      </button>

      <div className="separator" />

      {/* Search */}
      <button
        className={`glass-button icon-only tooltip ${showSearch ? 'primary' : ''}`}
        data-tooltip="Search (Ctrl+F)"
        onClick={toggleSearch}
      >
        <Search size={15} />
      </button>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Import */}
      <input ref={fileInputRef} type="file" accept=".csv,.tsv,.psv,.txt,.tab" onChange={handleFileChange} style={{ display: 'none' }} />
      <button className="glass-button tooltip" data-tooltip="Import file" onClick={handleImport}>
        <Upload size={14} />
        Import
      </button>

      {/* Export */}
      {fileInfo && (
        <>
          <button className="glass-button tooltip" data-tooltip="Export data" onClick={() => setShowExportDialog(true)}>
            <Download size={14} />
            Export
          </button>
          <button className="glass-button icon-only tooltip" data-tooltip="Local Storage" onClick={() => setShowStorageDialog(true)}>
            <HardDrive size={14} />
          </button>
        </>
      )}

      <div className="separator" />

      {/* Theme Toggle */}
      <button className="glass-button icon-only tooltip" data-tooltip={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} onClick={toggleTheme}>
        {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
      </button>
    </header>
  );
}
