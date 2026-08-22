import React, { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useDSVStore } from '../../store/useDSVStore';
import type { CellPosition, SortDirection } from '../../types/xsv.types';
import {
  ArrowUp, ArrowDown, Plus, Trash2, Copy, Eraser, Pencil,
  ArrowUpDown, ArrowUpAZ, ArrowDownAZ,
} from 'lucide-react';

const ROW_HEIGHT = 36;
const HEADER_HEIGHT = 40;
const INDEX_WIDTH = 60;

export default function DataGrid() {
  const {
    data, columns, activeCell, selection, editingCell, editValue,
    filteredIndices, searchMatches, currentMatchIndex, sortConfig,
    setActiveCell, setSelection, startEditing, setEditValue,
    commitEdit, cancelEdit, setCellValue,
    addRowAbove, addRowBelow, duplicateRow, deleteRows,
    addColumnLeft, addColumnRight, renameColumn, deleteColumn, clearColumn,
    resizeColumn, setSortConfig, applySort,
  } = useDSVStore();

  const parentRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; type: 'row' | 'column'; index: number } | null>(null);
  const [resizing, setResizing] = useState<{ index: number; startX: number; startWidth: number } | null>(null);
  const [renamingCol, setRenamingCol] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Visible rows (with filter support)
  const visibleRowIndices = useMemo(() => {
    if (filteredIndices) return filteredIndices;
    return Array.from({ length: data.length }, (_, i) => i);
  }, [data.length, filteredIndices]);

  // Row virtualizer
  const rowVirtualizer = useVirtualizer({
    count: visibleRowIndices.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  });

  // Total width of all columns
  const totalWidth = useMemo(() => {
    return INDEX_WIDTH + columns.reduce((sum, col) => sum + col.width, 0);
  }, [columns]);

  // Focus edit input when editing starts
  useEffect(() => {
    if (editingCell && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingCell]);

  // Scroll active cell into view
  useEffect(() => {
    if (!activeCell || !parentRef.current) return;
    const visibleIdx = visibleRowIndices.indexOf(activeCell.row);
    if (visibleIdx >= 0) {
      rowVirtualizer.scrollToIndex(visibleIdx, { align: 'auto' });
    }

    // Horizontal scroll
    let left = INDEX_WIDTH;
    for (let i = 0; i < activeCell.col && i < columns.length; i++) {
      left += columns[i].width;
    }
    const right = left + (columns[activeCell.col]?.width ?? 150);
    const viewport = parentRef.current;
    if (left < viewport.scrollLeft + INDEX_WIDTH) {
      viewport.scrollLeft = left - INDEX_WIDTH;
    } else if (right > viewport.scrollLeft + viewport.clientWidth) {
      viewport.scrollLeft = right - viewport.clientWidth + 10;
    }
  }, [activeCell]);

  // Click on cell
  const handleCellClick = useCallback((row: number, col: number, e: React.MouseEvent) => {
    setContextMenu(null);
    const pos: CellPosition = { row, col };
    if (e.shiftKey && activeCell) {
      setSelection({ start: activeCell, end: pos });
    } else {
      setActiveCell(pos);
    }
  }, [activeCell, setActiveCell, setSelection]);

  // Double-click to edit
  const handleCellDoubleClick = useCallback((row: number, col: number) => {
    startEditing({ row, col });
  }, [startEditing]);

  // Context menu
  const handleContextMenu = useCallback((e: React.MouseEvent, type: 'row' | 'column', index: number) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, type, index });
  }, []);

  // Close context menu on click outside
  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    if (contextMenu) {
      window.addEventListener('click', handleClick);
      return () => window.removeEventListener('click', handleClick);
    }
  }, [contextMenu]);

  // Column resize handlers
  const handleResizeStart = useCallback((e: React.MouseEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setResizing({ index, startX: e.clientX, startWidth: columns[index].width });
  }, [columns]);

  useEffect(() => {
    if (!resizing) return;
    const handleMove = (e: MouseEvent) => {
      const delta = e.clientX - resizing.startX;
      resizeColumn(resizing.index, resizing.startWidth + delta);
    };
    const handleUp = () => setResizing(null);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [resizing, resizeColumn]);

  // Sort cycle
  const handleSort = useCallback((colIndex: number) => {
    const currentDir = sortConfig?.columnIndex === colIndex ? sortConfig.direction : 'none';
    const nextDir: SortDirection = currentDir === 'none' ? 'asc' : currentDir === 'asc' ? 'desc' : 'none';
    setSortConfig(nextDir === 'none' ? null : { columnIndex: colIndex, direction: nextDir });
    setTimeout(() => useDSVStore.getState().applySort(), 0);
  }, [sortConfig, setSortConfig]);

  // Check if a cell is in the search matches
  const isSearchMatch = useCallback((row: number, col: number) => {
    return searchMatches.some(m => m.row === row && m.col === col);
  }, [searchMatches]);

  const isCurrentMatch = useCallback((row: number, col: number) => {
    if (currentMatchIndex < 0) return false;
    const m = searchMatches[currentMatchIndex];
    return m && m.row === row && m.col === col;
  }, [searchMatches, currentMatchIndex]);

  // Check if a cell is selected
  const isCellSelected = useCallback((row: number, col: number) => {
    if (!selection) return false;
    const r1 = Math.min(selection.start.row, selection.end.row);
    const r2 = Math.max(selection.start.row, selection.end.row);
    const c1 = Math.min(selection.start.col, selection.end.col);
    const c2 = Math.max(selection.start.col, selection.end.col);
    return row >= r1 && row <= r2 && col >= c1 && col <= c2;
  }, [selection]);

  const isCellActive = useCallback((row: number, col: number) => {
    return activeCell?.row === row && activeCell?.col === col;
  }, [activeCell]);

  const isCellEditing = useCallback((row: number, col: number) => {
    return editingCell?.row === row && editingCell?.col === col;
  }, [editingCell]);

  return (
    <div className="grid-container" style={{ margin: '0 12px' }}>
      <div
        ref={parentRef}
        className="grid-viewport"
        style={{ position: 'relative' }}
      >
        {/* Sticky header */}
        <div style={{
          position: 'sticky', top: 0, zIndex: 10,
          display: 'flex', height: HEADER_HEIGHT,
          minWidth: totalWidth,
        }}>
          {/* Index corner */}
          <div className="grid-header-cell" style={{
            minWidth: INDEX_WIDTH, width: INDEX_WIDTH,
            position: 'sticky', left: 0, zIndex: 11,
            justifyContent: 'center', fontSize: 10,
          }}>
            #
          </div>
          {columns.map((col, i) => (
            <div
              key={col.id}
              className="grid-header-cell"
              style={{ width: col.width, minWidth: col.width }}
              onClick={() => handleSort(i)}
              onContextMenu={(e) => handleContextMenu(e, 'column', i)}
            >
              {renamingCol === i ? (
                <input
                  className="glass-input"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={() => { renameColumn(i, renameValue); setRenamingCol(null); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { renameColumn(i, renameValue); setRenamingCol(null); }
                    if (e.key === 'Escape') setRenamingCol(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  autoFocus
                  style={{ height: 28, fontSize: 12, fontWeight: 600 }}
                />
              ) : (
                <>
                  <span className="truncate" style={{ flex: 1 }}>{col.name}</span>
                  {sortConfig?.columnIndex === i && (
                    sortConfig.direction === 'asc'
                      ? <ArrowUpAZ size={13} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                      : <ArrowDownAZ size={13} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                  )}
                </>
              )}
              <div
                className={`resize-handle ${resizing?.index === i ? 'active' : ''}`}
                onMouseDown={(e) => handleResizeStart(e, i)}
              />
            </div>
          ))}
        </div>

        {/* Virtual rows */}
        <div style={{
          height: rowVirtualizer.getTotalSize(),
          width: totalWidth,
          position: 'relative',
        }}>
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const dataRowIndex = visibleRowIndices[virtualRow.index];
            const row = data[dataRowIndex];
            if (!row) return null;

            return (
              <div
                key={virtualRow.index}
                style={{
                  position: 'absolute',
                  top: virtualRow.start,
                  left: 0,
                  height: ROW_HEIGHT,
                  display: 'flex',
                  width: totalWidth,
                }}
              >
                {/* Index cell */}
                <div
                  className="grid-index-cell"
                  style={{
                    width: INDEX_WIDTH, minWidth: INDEX_WIDTH,
                    position: 'sticky', left: 0, zIndex: 1,
                  }}
                  onContextMenu={(e) => handleContextMenu(e, 'row', dataRowIndex)}
                >
                  {dataRowIndex + 1}
                </div>

                {/* Data cells */}
                {columns.map((col, colIdx) => {
                  const cellValue = colIdx < row.length ? row[colIdx] : '';
                  const active = isCellActive(dataRowIndex, colIdx);
                  const selected = isCellSelected(dataRowIndex, colIdx);
                  const editing = isCellEditing(dataRowIndex, colIdx);
                  const matchHighlight = isSearchMatch(dataRowIndex, colIdx);
                  const currentMatch = isCurrentMatch(dataRowIndex, colIdx);

                  let className = 'grid-cell';
                  if (active) className += ' active';
                  if (selected && !active) className += ' selected';
                  if (currentMatch) className += ' current-match';
                  else if (matchHighlight) className += ' search-match';
                  if (editing) className += ' editing';

                  return (
                    <div
                      key={`${dataRowIndex}-${colIdx}`}
                      className={className}
                      style={{ width: col.width, minWidth: col.width }}
                      onClick={(e) => handleCellClick(dataRowIndex, colIdx, e)}
                      onDoubleClick={() => handleCellDoubleClick(dataRowIndex, colIdx)}
                      data-grid-cell="true"
                    >
                      {editing ? (
                        <input
                          ref={editInputRef}
                          className="grid-cell-input"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={commitEdit}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitEdit();
                            }
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              cancelEdit();
                            }
                            if (e.key === 'Tab') {
                              e.preventDefault();
                              commitEdit();
                            }
                          }}
                        />
                      ) : (
                        <span className="truncate" style={{
                          color: cellValue === '' || cellValue === null
                            ? 'var(--text-tertiary)'
                            : typeof cellValue === 'number'
                              ? 'var(--accent-primary)'
                              : 'var(--text-primary)',
                          fontFamily: typeof cellValue === 'number' ? 'var(--font-mono)' : undefined,
                        }}>
                          {cellValue === '' || cellValue === null ? '' : String(cellValue)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.type === 'row' ? (
            <>
              <button className="context-menu-item" onClick={() => { addRowAbove(contextMenu.index); setContextMenu(null); }}>
                <ArrowUp size={14} /> Insert Row Above
              </button>
              <button className="context-menu-item" onClick={() => { addRowBelow(contextMenu.index); setContextMenu(null); }}>
                <ArrowDown size={14} /> Insert Row Below
              </button>
              <button className="context-menu-item" onClick={() => { duplicateRow(contextMenu.index); setContextMenu(null); }}>
                <Copy size={14} /> Duplicate Row
              </button>
              <div className="context-menu-separator" />
              <button className="context-menu-item danger" onClick={() => { deleteRows([contextMenu.index]); setContextMenu(null); }}>
                <Trash2 size={14} /> Delete Row
              </button>
            </>
          ) : (
            <>
              <button className="context-menu-item" onClick={() => { addColumnLeft(contextMenu.index); setContextMenu(null); }}>
                <Plus size={14} /> Insert Column Left
              </button>
              <button className="context-menu-item" onClick={() => { addColumnRight(contextMenu.index); setContextMenu(null); }}>
                <Plus size={14} /> Insert Column Right
              </button>
              <div className="context-menu-separator" />
              <button className="context-menu-item" onClick={() => {
                setRenamingCol(contextMenu.index);
                setRenameValue(columns[contextMenu.index].name);
                setContextMenu(null);
              }}>
                <Pencil size={14} /> Rename Column
              </button>
              <button className="context-menu-item" onClick={() => { handleSort(contextMenu.index); setContextMenu(null); }}>
                <ArrowUpDown size={14} /> Sort Column
              </button>
              <div className="context-menu-separator" />
              <button className="context-menu-item" onClick={() => { clearColumn(contextMenu.index); setContextMenu(null); }}>
                <Eraser size={14} /> Clear Column
              </button>
              <button className="context-menu-item danger" onClick={() => { deleteColumn(contextMenu.index); setContextMenu(null); }}>
                <Trash2 size={14} /> Delete Column
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
