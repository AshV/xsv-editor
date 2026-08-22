import React, { useState } from 'react';
import {
  Plus, Trash2, Columns3, Rows3, Filter, ToggleLeft, ToggleRight,
} from 'lucide-react';
import { useDSVStore } from '../../store/useDSVStore';
import { getDelimiterLabel } from '../../utils/delimiterDetector';
import type { Delimiter } from '../../types/xsv.types';

const DELIMITERS: { value: Delimiter; label: string }[] = [
  { value: ',', label: 'Comma (,)' },
  { value: '\t', label: 'Tab (\\t)' },
  { value: ';', label: 'Semicolon (;)' },
  { value: '|', label: 'Pipe (|)' },
];

export default function ActionBar() {
  const {
    delimiter, hasHeader, activeCell, data, columns, filters,
    setDelimiter, setHasHeader, addRowBelow, addColumnRight,
    deleteRows, deleteColumn, setShowFilterDialog,
  } = useDSVStore();

  const [customDelim, setCustomDelim] = useState('');

  return (
    <div className="glass-panel" style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '4px 12px', borderRadius: 0,
      borderBottom: '1px solid var(--border-subtle)',
      borderTop: 'none', borderLeft: 'none', borderRight: 'none',
      fontSize: 12,
    }}>
      {/* Delimiter Selector */}
      <span style={{ color: 'var(--text-tertiary)', fontWeight: 500, marginRight: 2, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Delimiter</span>
      <select
        className="glass-select"
        value={DELIMITERS.find(d => d.value === delimiter) ? delimiter : 'custom'}
        onChange={(e) => {
          if (e.target.value === 'custom') return;
          setDelimiter(e.target.value as Delimiter);
        }}
        style={{ width: 130 }}
      >
        {DELIMITERS.map(d => (
          <option key={d.value} value={d.value}>{d.label}</option>
        ))}
        <option value="custom">Custom...</option>
      </select>

      {!DELIMITERS.find(d => d.value === delimiter) && (
        <input
          className="glass-input"
          value={customDelim || delimiter}
          onChange={(e) => {
            setCustomDelim(e.target.value);
            if (e.target.value.length === 1) setDelimiter(e.target.value);
          }}
          maxLength={1}
          style={{ width: 40, textAlign: 'center' }}
          placeholder="?"
        />
      )}

      <div className="separator" />

      {/* Header Toggle */}
      <span style={{ color: 'var(--text-tertiary)', fontWeight: 500, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Header</span>
      <button
        className="glass-button icon-only"
        onClick={() => setHasHeader(!hasHeader)}
        style={{ color: hasHeader ? 'var(--accent-primary)' : 'var(--text-tertiary)' }}
        title={hasHeader ? 'Row 1 is header' : 'No header row'}
      >
        {hasHeader ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
      </button>

      <div className="separator" />

      {/* Quick Row/Column Actions */}
      <button
        className="glass-button sm tooltip"
        data-tooltip="Add row"
        onClick={() => addRowBelow(data.length - 1)}
      >
        <Rows3 size={13} />
        <Plus size={11} />
      </button>

      <button
        className="glass-button sm tooltip"
        data-tooltip="Add column"
        onClick={() => addColumnRight(columns.length - 1)}
      >
        <Columns3 size={13} />
        <Plus size={11} />
      </button>

      {activeCell && (
        <>
          <button
            className="glass-button sm danger tooltip"
            data-tooltip="Delete current row"
            onClick={() => deleteRows([activeCell.row])}
          >
            <Rows3 size={13} />
            <Trash2 size={11} />
          </button>

          <button
            className="glass-button sm danger tooltip"
            data-tooltip="Delete current column"
            onClick={() => deleteColumn(activeCell.col)}
          >
            <Columns3 size={13} />
            <Trash2 size={11} />
          </button>
        </>
      )}

      <div className="separator" />

      {/* Filter */}
      <button
        className={`glass-button sm tooltip ${filters.length > 0 ? 'primary' : ''}`}
        data-tooltip="Column filters"
        onClick={() => setShowFilterDialog(true)}
      >
        <Filter size={13} />
        Filters
        {filters.length > 0 && (
          <span className="badge" style={{ marginLeft: 2, padding: '0 5px', fontSize: 10 }}>
            {filters.length}
          </span>
        )}
      </button>
    </div>
  );
}
