import React, { useState, useMemo } from 'react';
import { X, Save, Trash2, RotateCcw, HardDrive, Clock } from 'lucide-react';
import { useDSVStore } from '../../store/useDSVStore';
import type { StorageSnapshot, Row } from '../../types/xsv.types';
import { generateColumns } from '../../utils/columnUtils';

const STORAGE_KEY = 'xsv-editor-snapshots';

function getSnapshots(): StorageSnapshot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveSnapshots(snapshots: StorageSnapshot[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots));
}

function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleString();
}

export default function StorageManagerDialog() {
  const { showStorageDialog, setShowStorageDialog, data, columns, delimiter, hasHeader, fileInfo, loadData } = useDSVStore();
  const [snapshots, setSnapshots] = useState<StorageSnapshot[]>(getSnapshots);
  const [saveName, setSaveName] = useState(fileInfo?.name || 'Untitled');

  if (!showStorageDialog) return null;

  const handleSave = () => {
    const snapshot: StorageSnapshot = {
      id: `snap-${Date.now()}`,
      name: saveName,
      timestamp: Date.now(),
      data: data.map(row => [...row]),
      columns: columns.map(c => ({ ...c })),
      delimiter,
      hasHeader,
      rowCount: data.length,
      colCount: columns.length,
    };
    const updated = [snapshot, ...snapshots].slice(0, 20); // Keep max 20
    saveSnapshots(updated);
    setSnapshots(updated);
    setSaveName('');
  };

  const handleRestore = (snapshot: StorageSnapshot) => {
    loadData(
      snapshot.data as Row[],
      snapshot.columns,
      {
        name: snapshot.name,
        size: 0,
        rowCount: snapshot.rowCount,
        colCount: snapshot.colCount,
      },
      snapshot.delimiter,
      snapshot.hasHeader,
    );
    setShowStorageDialog(false);
  };

  const handleDelete = (id: string) => {
    const updated = snapshots.filter(s => s.id !== id);
    saveSnapshots(updated);
    setSnapshots(updated);
  };

  const handleClearAll = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSnapshots([]);
  };

  return (
    <div className="dialog-overlay" onClick={() => setShowStorageDialog(false)}>
      <div className="dialog-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 className="dialog-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <HardDrive size={18} />
            Local Storage
          </h2>
          <button className="glass-button icon-only" onClick={() => setShowStorageDialog(false)}>
            <X size={16} />
          </button>
        </div>

        {/* Save current */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          <input
            className="glass-input"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="Snapshot name..."
            style={{ flex: 1 }}
          />
          <button className="glass-button primary" onClick={handleSave} disabled={!saveName.trim()}>
            <Save size={14} /> Save
          </button>
        </div>

        {/* Saved snapshots */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
          {snapshots.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-tertiary)', fontSize: 13 }}>
              No saved snapshots
            </div>
          ) : (
            snapshots.map(snap => (
              <div key={snap.id} className="glass-surface" style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                borderRadius: 'var(--radius-md)', cursor: 'pointer',
              }}
              onClick={() => handleRestore(snap)}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{snap.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', display: 'flex', gap: 8, marginTop: 2 }}>
                    <span className="mono">{snap.rowCount} rows × {snap.colCount} cols</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <Clock size={10} /> {formatTimestamp(snap.timestamp)}
                    </span>
                  </div>
                </div>
                <button className="glass-button icon-only sm danger" onClick={(e) => { e.stopPropagation(); handleDelete(snap.id); }}>
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>

        {snapshots.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <button className="glass-button sm danger" onClick={handleClearAll}>
              <RotateCcw size={12} /> Clear All
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
