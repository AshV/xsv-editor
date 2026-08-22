import React, { useMemo } from 'react';
import { useDSVStore } from '../store/useDSVStore';
import { getColumnLabel, computeStats } from '../utils/columnUtils';

export default function StatusBar() {
  const { data, columns, activeCell, selection, filteredIndices } = useDSVStore();

  // Cell reference
  const cellRef = useMemo(() => {
    if (!activeCell) return '';
    const colName = activeCell.col < columns.length ? columns[activeCell.col].name : getColumnLabel(activeCell.col);
    return `${colName} · Row ${activeCell.row + 1}`;
  }, [activeCell, columns]);

  // Selection stats
  const stats = useMemo(() => {
    if (!selection || !data.length) return null;

    const r1 = Math.min(selection.start.row, selection.end.row);
    const r2 = Math.max(selection.start.row, selection.end.row);
    const c1 = Math.min(selection.start.col, selection.end.col);
    const c2 = Math.max(selection.start.col, selection.end.col);

    const values: (string | number | boolean | null)[] = [];
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        if (r < data.length && c < data[r].length) {
          values.push(data[r][c]);
        }
      }
    }

    const count = (r2 - r1 + 1) * (c2 - c1 + 1);
    if (count <= 1) return null;

    const result = computeStats(values);
    return { ...result, selectedCount: count };
  }, [selection, data]);

  if (data.length === 0) return null;

  return (
    <div className="status-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {cellRef && (
          <span className="status-bar-item" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {cellRef}
          </span>
        )}
        {filteredIndices && (
          <span className="badge warning" style={{ fontSize: 10 }}>
            Filtered: {filteredIndices.length} / {data.length}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {stats && stats.selectedCount > 1 && (
          <>
            <span className="status-bar-item">
              <span style={{ color: 'var(--text-tertiary)' }}>Count:</span> {stats.selectedCount}
            </span>
            {stats.numericCount > 0 && (
              <>
                <span className="status-bar-item">
                  <span style={{ color: 'var(--text-tertiary)' }}>Sum:</span> {stats.sum.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
                <span className="status-bar-item">
                  <span style={{ color: 'var(--text-tertiary)' }}>Avg:</span> {stats.avg.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
                <span className="status-bar-item">
                  <span style={{ color: 'var(--text-tertiary)' }}>Min:</span> {stats.min.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
                <span className="status-bar-item">
                  <span style={{ color: 'var(--text-tertiary)' }}>Max:</span> {stats.max.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
