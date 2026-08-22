import React, { useState, useMemo } from 'react';
import { X, Plus, Trash2, Filter as FilterIcon, RotateCcw } from 'lucide-react';
import { useDSVStore } from '../../store/useDSVStore';
import type { FilterCondition, FilterOperator } from '../../types/xsv.types';

const OPERATORS: { value: FilterOperator; label: string }[] = [
  { value: 'contains', label: 'Contains' },
  { value: 'not-contains', label: 'Does not contain' },
  { value: 'equals', label: 'Equals' },
  { value: 'not-equals', label: 'Does not equal' },
  { value: 'starts-with', label: 'Starts with' },
  { value: 'ends-with', label: 'Ends with' },
  { value: 'greater-than', label: 'Greater than' },
  { value: 'less-than', label: 'Less than' },
  { value: 'is-empty', label: 'Is empty' },
  { value: 'is-not-empty', label: 'Is not empty' },
];

export default function FilterDialog() {
  const { showFilterDialog, setShowFilterDialog, columns, filters, setFilters, applyFilters, clearFilters } = useDSVStore();

  const [localFilters, setLocalFilters] = useState<FilterCondition[]>(filters.length > 0 ? [...filters] : [{ columnIndex: 0, operator: 'contains', value: '' }]);

  if (!showFilterDialog) return null;

  const addFilter = () => {
    setLocalFilters([...localFilters, { columnIndex: 0, operator: 'contains', value: '' }]);
  };

  const removeFilter = (index: number) => {
    const next = localFilters.filter((_, i) => i !== index);
    setLocalFilters(next.length > 0 ? next : [{ columnIndex: 0, operator: 'contains', value: '' }]);
  };

  const updateFilter = (index: number, updates: Partial<FilterCondition>) => {
    const next = [...localFilters];
    next[index] = { ...next[index], ...updates };
    setLocalFilters(next);
  };

  const handleApply = () => {
    const valid = localFilters.filter(f =>
      f.operator === 'is-empty' || f.operator === 'is-not-empty' || f.value.trim() !== ''
    );
    setFilters(valid);
    setTimeout(() => useDSVStore.getState().applyFilters(), 0);
    setShowFilterDialog(false);
  };

  const handleClear = () => {
    clearFilters();
    setLocalFilters([{ columnIndex: 0, operator: 'contains', value: '' }]);
    setShowFilterDialog(false);
  };

  return (
    <div className="dialog-overlay" onClick={() => setShowFilterDialog(false)}>
      <div className="dialog-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 className="dialog-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FilterIcon size={18} />
            Column Filters
          </h2>
          <button className="glass-button icon-only" onClick={() => setShowFilterDialog(false)}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {localFilters.map((filter, i) => (
            <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <select
                className="glass-select"
                value={filter.columnIndex}
                onChange={(e) => updateFilter(i, { columnIndex: Number(e.target.value) })}
                style={{ width: 140 }}
              >
                {columns.map((col, ci) => (
                  <option key={ci} value={ci}>{col.name}</option>
                ))}
              </select>

              <select
                className="glass-select"
                value={filter.operator}
                onChange={(e) => updateFilter(i, { operator: e.target.value as FilterOperator })}
                style={{ width: 150 }}
              >
                {OPERATORS.map(op => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </select>

              {filter.operator !== 'is-empty' && filter.operator !== 'is-not-empty' && (
                <input
                  className="glass-input"
                  value={filter.value}
                  onChange={(e) => updateFilter(i, { value: e.target.value })}
                  placeholder="Value..."
                  style={{ flex: 1 }}
                />
              )}

              <button className="glass-button icon-only sm danger" onClick={() => removeFilter(i)}>
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        <button className="glass-button sm" onClick={addFilter} style={{ marginTop: 10 }}>
          <Plus size={13} /> Add condition
        </button>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
          <button className="glass-button" onClick={handleClear}>
            <RotateCcw size={13} /> Clear All
          </button>
          <button className="glass-button primary" onClick={handleApply}>
            <FilterIcon size={13} /> Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
