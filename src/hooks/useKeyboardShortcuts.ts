import { useEffect, useCallback } from 'react';
import { useDSVStore } from '../store/useDSVStore';

export function useKeyboardShortcuts() {
  const {
    activeCell, data, columns, editingCell, selection,
    setActiveCell, setSelection, startEditing, commitEdit, cancelEdit,
    undo, redo, toggleSearch, deleteRows, setCellValues,
    showSearch, setEditValue,
  } = useDSVStore();

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';

    // Global shortcuts
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
      e.preventDefault();
      redo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
      e.preventDefault();
      toggleSearch();
      return;
    }

    // Skip grid navigation if in a modal input or search bar
    if (isInput && !target.closest('[data-grid-cell]')) return;

    if (!activeCell || data.length === 0) return;

    const maxRow = data.length - 1;
    const maxCol = columns.length - 1;

    // ─── Editing mode shortcuts ─────────────────────────────────────
    if (editingCell) {
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelEdit();
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        commitEdit();
        const nextRow = Math.min(activeCell.row + 1, maxRow);
        setActiveCell({ row: nextRow, col: activeCell.col });
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        commitEdit();
        if (e.shiftKey) {
          const prevCol = Math.max(activeCell.col - 1, 0);
          setActiveCell({ row: activeCell.row, col: prevCol });
        } else {
          const nextCol = Math.min(activeCell.col + 1, maxCol);
          setActiveCell({ row: activeCell.row, col: nextCol });
        }
        return;
      }
      return; // Don't handle arrow keys during editing
    }

    // ─── Navigation mode shortcuts ──────────────────────────────────
    switch (e.key) {
      case 'ArrowUp': {
        e.preventDefault();
        const newRow = Math.max(activeCell.row - 1, 0);
        const newPos = { row: newRow, col: activeCell.col };
        setActiveCell(newPos);
        if (e.shiftKey && selection) {
          setSelection({ start: selection.start, end: newPos });
        }
        break;
      }
      case 'ArrowDown': {
        e.preventDefault();
        const newRow = Math.min(activeCell.row + 1, maxRow);
        const newPos = { row: newRow, col: activeCell.col };
        setActiveCell(newPos);
        if (e.shiftKey && selection) {
          setSelection({ start: selection.start, end: newPos });
        }
        break;
      }
      case 'ArrowLeft': {
        e.preventDefault();
        const newCol = Math.max(activeCell.col - 1, 0);
        const newPos = { row: activeCell.row, col: newCol };
        setActiveCell(newPos);
        if (e.shiftKey && selection) {
          setSelection({ start: selection.start, end: newPos });
        }
        break;
      }
      case 'ArrowRight': {
        e.preventDefault();
        const newCol = Math.min(activeCell.col + 1, maxCol);
        const newPos = { row: activeCell.row, col: newCol };
        setActiveCell(newPos);
        if (e.shiftKey && selection) {
          setSelection({ start: selection.start, end: newPos });
        }
        break;
      }
      case 'Enter':
      case 'F2': {
        e.preventDefault();
        startEditing(activeCell);
        break;
      }
      case 'Delete':
      case 'Backspace': {
        if (!e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          if (selection) {
            const changes: { row: number; col: number; value: string }[] = [];
            const r1 = Math.min(selection.start.row, selection.end.row);
            const r2 = Math.max(selection.start.row, selection.end.row);
            const c1 = Math.min(selection.start.col, selection.end.col);
            const c2 = Math.max(selection.start.col, selection.end.col);
            for (let r = r1; r <= r2; r++) {
              for (let c = c1; c <= c2; c++) {
                changes.push({ row: r, col: c, value: '' });
              }
            }
            if (changes.length > 0) setCellValues(changes);
          }
        }
        break;
      }
      case 'Tab': {
        e.preventDefault();
        if (e.shiftKey) {
          const prevCol = Math.max(activeCell.col - 1, 0);
          setActiveCell({ row: activeCell.row, col: prevCol });
        } else {
          const nextCol = Math.min(activeCell.col + 1, maxCol);
          setActiveCell({ row: activeCell.row, col: nextCol });
        }
        break;
      }
      default: {
        // Start typing to edit
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          startEditing(activeCell);
          setEditValue(e.key);
        }
        break;
      }
    }

    // Copy (Ctrl+C)
    if ((e.ctrlKey || e.metaKey) && e.key === 'c' && selection) {
      e.preventDefault();
      const r1 = Math.min(selection.start.row, selection.end.row);
      const r2 = Math.max(selection.start.row, selection.end.row);
      const c1 = Math.min(selection.start.col, selection.end.col);
      const c2 = Math.max(selection.start.col, selection.end.col);

      const lines: string[] = [];
      for (let r = r1; r <= r2; r++) {
        const cells: string[] = [];
        for (let c = c1; c <= c2; c++) {
          cells.push(String(data[r]?.[c] ?? ''));
        }
        lines.push(cells.join('\t'));
      }
      navigator.clipboard.writeText(lines.join('\n'));
    }

    // Paste (Ctrl+V)
    if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
      e.preventDefault();
      navigator.clipboard.readText().then(text => {
        if (!activeCell || !text) return;
        const lines = text.split(/\r?\n/).filter(l => l.length > 0);
        const pasteData = lines.map(l => l.split('\t'));
        const changes: { row: number; col: number; value: string }[] = [];
        for (let r = 0; r < pasteData.length; r++) {
          for (let c = 0; c < pasteData[r].length; c++) {
            changes.push({
              row: activeCell.row + r,
              col: activeCell.col + c,
              value: pasteData[r][c],
            });
          }
        }
        if (changes.length > 0) setCellValues(changes);
      });
    }
  }, [activeCell, data, columns, editingCell, selection, showSearch,
      setActiveCell, setSelection, startEditing, commitEdit, cancelEdit,
      undo, redo, toggleSearch, deleteRows, setCellValues, setEditValue]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}
