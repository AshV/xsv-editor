import React, { useState, useCallback, useRef } from 'react';
import { Upload, FileSpreadsheet, Database, Sparkles } from 'lucide-react';
import { useDSVStore } from '../store/useDSVStore';
import { SAMPLE_DATASETS } from '../utils/sampleData';
import { generateColumns } from '../utils/columnUtils';
import { detectDelimiter, detectHasHeader } from '../utils/delimiterDetector';
import Papa from 'papaparse';
import type { Delimiter, Row } from '../types/xsv.types';

export default function EmptyState() {
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadData = useDSVStore(s => s.loadData);

  const processFile = useCallback((file: File) => {
    setLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) { setLoading(false); return; }

      const delimiter = detectDelimiter(text);
      const result = Papa.parse<string[]>(text, {
        delimiter,
        header: false,
        skipEmptyLines: 'greedy',
        dynamicTyping: false,
      });

      const rawData = result.data as string[][];
      if (rawData.length === 0) { setLoading(false); return; }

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

      // Pad short rows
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

      setLoading(false);
    };
    reader.onerror = () => setLoading(false);
    reader.readAsText(file);
  }, [loadData]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleLoadSample = useCallback((index: number) => {
    const sample = SAMPLE_DATASETS[index];
    const delimiter = sample.delimiter as Delimiter;
    const result = Papa.parse<string[]>(sample.data, {
      delimiter,
      header: false,
      skipEmptyLines: 'greedy',
    });
    const rawData = result.data as string[][];
    const headerRow = rawData[0];
    const dataRows: Row[] = rawData.slice(1).map(row =>
      row.map(cell => {
        const trimmed = cell.trim();
        const num = Number(trimmed);
        return (trimmed !== '' && !isNaN(num)) ? num : trimmed;
      })
    );
    const colCount = headerRow.length;
    const columns = generateColumns(colCount, headerRow);

    loadData(dataRows, columns, {
      name: sample.filename,
      size: sample.data.length,
      rowCount: dataRows.length,
      colCount,
    }, delimiter, true);
  }, [loadData]);

  return (
    <div
      className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.tsv,.psv,.txt,.tab"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 48, height: 48, border: '3px solid var(--border-subtle)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Parsing file...</span>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      ) : (
        <>
          <div style={{
            width: 72, height: 72, borderRadius: 'var(--radius-xl)',
            background: 'var(--accent-gradient)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            boxShadow: 'var(--shadow-glow)',
          }}>
            <Upload size={32} color="white" />
          </div>

          <div style={{ textAlign: 'center', maxWidth: 580 }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: '9999px',
              background: 'var(--accent-glow)',
              border: '1px solid var(--border-accent)',
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--accent-primary)',
              marginBottom: 12,
            }}>
              <span>🔒 100% Client-Side Privacy</span>
              <span>•</span>
              <span>No Server Upload</span>
            </div>

            <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.25 }}>
              Free Online CSV Editor &amp; Spreadsheet Viewer
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5 }}>
              Drag &amp; drop any <strong>CSV</strong>, <strong>TSV</strong>, <strong>PSV</strong>, or delimiter-separated text file.<br />
              Auto-detects delimiters, headers, and encoding with spreadsheet-grade speed.
            </p>
          </div>

          <button
            className="glass-button primary"
            style={{ padding: '10px 24px', fontSize: 14, borderRadius: 'var(--radius-md)' }}
            onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
          >
            <FileSpreadsheet size={16} />
            Browse Files (.csv, .tsv, .psv, .txt)
          </button>

          {/* Feature highlights for SEO and user discovery */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            justifyContent: 'center',
            maxWidth: 560,
            marginTop: 4,
          }}>
            {[
              '⚡ Virtualized Large Datasets',
              '🔍 Search & Replace',
              '📊 Sort & Filter',
              '↔️ Add/Delete Rows & Cols',
              '💾 Export to CSV, TSV & JSON',
            ].map((feat, i) => (
              <span
                key={i}
                style={{
                  fontSize: 11,
                  padding: '3px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-glass)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-tertiary)',
                  fontWeight: 500,
                }}
              >
                {feat}
              </span>
            ))}
          </div>

          <div style={{ marginTop: 8, borderTop: '1px solid var(--border-subtle)', paddingTop: 16, width: '100%', maxWidth: 540 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10, textAlign: 'center' }}>
              <Sparkles size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
              Or try a sample dataset
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              {SAMPLE_DATASETS.map((sample, i) => (
                <button
                  key={i}
                  className="glass-button"
                  style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '10px 14px', borderRadius: 'var(--radius-md)', minWidth: 150 }}
                  onClick={(e) => { e.stopPropagation(); handleLoadSample(i); }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
                    <Database size={14} style={{ color: 'var(--accent-primary)' }} />
                    {sample.name}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 400 }}>
                    {sample.description}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
