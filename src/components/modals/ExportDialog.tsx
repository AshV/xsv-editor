import React, { useState } from 'react';
import { Download, Clipboard, X, Check } from 'lucide-react';
import { useDSVStore } from '../../store/useDSVStore';
import { serializeData, downloadBlob, copyToClipboard } from '../../utils/serializer';
import type { Delimiter, QuoteStyle, LineEnding } from '../../types/xsv.types';

export default function ExportDialog() {
  const { showExportDialog, setShowExportDialog, data, columns, fileInfo, hasHeader } = useDSVStore();

  const [exportDelimiter, setExportDelimiter] = useState<Delimiter>(',');
  const [customDelim, setCustomDelim] = useState('');
  const [quoteStyle, setQuoteStyle] = useState<QuoteStyle>('minimal');
  const [lineEnding, setLineEnding] = useState<LineEnding>('LF');
  const [filename, setFilename] = useState(fileInfo?.name || 'export.csv');
  const [includeHeader, setIncludeHeader] = useState(hasHeader);
  const [copied, setCopied] = useState(false);

  if (!showExportDialog) return null;

  const getDelimiter = (): string => {
    if (exportDelimiter === 'custom') return customDelim || ',';
    return exportDelimiter;
  };

  const handleDownload = () => {
    const content = serializeData(data, columns, {
      delimiter: getDelimiter(),
      quoteStyle,
      lineEnding,
      includeHeader,
      filename,
    });
    downloadBlob(content, filename);
    setShowExportDialog(false);
  };

  const handleCopy = async () => {
    const content = serializeData(data, columns, {
      delimiter: getDelimiter(),
      quoteStyle,
      lineEnding,
      includeHeader,
      filename,
    });
    const ok = await copyToClipboard(content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="dialog-overlay" onClick={() => setShowExportDialog(false)}>
      <div className="dialog-content" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 className="dialog-title" style={{ margin: 0 }}>Export Data</h2>
          <button className="glass-button icon-only" onClick={() => setShowExportDialog(false)}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Filename */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Filename</label>
            <input className="glass-input" value={filename} onChange={(e) => setFilename(e.target.value)} />
          </div>

          {/* Delimiter */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Delimiter</label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { v: ',', l: 'Comma' }, { v: '\t', l: 'Tab' },
                { v: ';', l: 'Semicolon' }, { v: '|', l: 'Pipe' },
              ].map(d => (
                <button
                  key={d.v}
                  className={`glass-button sm ${exportDelimiter === d.v ? 'primary' : ''}`}
                  onClick={() => setExportDelimiter(d.v as Delimiter)}
                >
                  {d.l}
                </button>
              ))}
              <button
                className={`glass-button sm ${exportDelimiter === 'custom' ? 'primary' : ''}`}
                onClick={() => setExportDelimiter('custom' as Delimiter)}
              >
                Custom
              </button>
            </div>
            {exportDelimiter === 'custom' && (
              <input
                className="glass-input"
                value={customDelim}
                onChange={(e) => setCustomDelim(e.target.value)}
                maxLength={1}
                placeholder="Enter single character..."
                style={{ marginTop: 8, width: 200 }}
              />
            )}
          </div>

          {/* Quoting */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Quoting</label>
            <select className="glass-select" value={quoteStyle} onChange={(e) => setQuoteStyle(e.target.value as QuoteStyle)} style={{ width: '100%' }}>
              <option value="minimal">Minimal (quote when necessary)</option>
              <option value="all">Quote all fields</option>
              <option value="strings-with-special">Quote strings with special characters</option>
            </select>
          </div>

          {/* Line Ending */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Line Ending</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`glass-button sm ${lineEnding === 'LF' ? 'primary' : ''}`} onClick={() => setLineEnding('LF')}>
                LF (Unix/macOS)
              </button>
              <button className={`glass-button sm ${lineEnding === 'CRLF' ? 'primary' : ''}`} onClick={() => setLineEnding('CRLF')}>
                CRLF (Windows)
              </button>
            </div>
          </div>

          {/* Include Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              className={`toggle-switch ${includeHeader ? 'active' : ''}`}
              onClick={() => setIncludeHeader(!includeHeader)}
            />
            <span style={{ fontSize: 13, fontWeight: 500 }}>Include header row</span>
          </div>

          {/* Preview */}
          <div style={{ padding: 12, background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Preview (first 3 rows)</span>
            <pre style={{
              fontSize: 11, fontFamily: 'var(--font-mono)', marginTop: 8,
              color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', wordBreak: 'break-all',
              maxHeight: 100, overflow: 'auto',
            }}>
              {serializeData(data.slice(0, 3), columns, {
                delimiter: getDelimiter(),
                quoteStyle,
                lineEnding,
                includeHeader,
                filename,
              })}
            </pre>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="glass-button" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Clipboard size={14} />}
              {copied ? 'Copied!' : 'Copy to Clipboard'}
            </button>
            <button className="glass-button primary" onClick={handleDownload}>
              <Download size={14} />
              Download
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
