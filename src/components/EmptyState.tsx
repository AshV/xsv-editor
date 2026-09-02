import React, { useState, useCallback, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Database,
  Sparkles,
  ShieldCheck,
  Zap,
  Search,
  SlidersHorizontal,
  Download,
  Layers,
  ChevronDown,
  ChevronUp,
  Keyboard,
  FileText,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { useDSVStore } from '../store/useDSVStore';
import { SAMPLE_DATASETS } from '../utils/sampleData';
import { generateColumns } from '../utils/columnUtils';
import { detectDelimiter, detectHasHeader } from '../utils/delimiterDetector';
import Papa from 'papaparse';
import type { Delimiter, Row } from '../types/xsv.types';

const FAQ_DATA = [
  {
    q: 'What is XSV Editor?',
    a: 'XSV Editor is a free, modern online CSV editor and spreadsheet viewer. It allows you to open, view, edit, sort, filter, search & replace, and export CSV, TSV, PSV, and custom delimiter-separated value files directly in your web browser with 100% client-side privacy.',
  },
  {
    q: 'How do I edit a CSV file online without Excel?',
    a: 'Simply open XSV Editor in any web browser and drag and drop your CSV file onto the screen. You can edit cells immediately, add/remove rows and columns, sort data, find and replace values, and export the file in CSV, TSV, or JSON format — no software installation or subscription required.',
  },
  {
    q: 'Is XSV Editor safe and private for sensitive data?',
    a: 'Yes, 100%. XSV Editor operates entirely client-side inside your browser\'s JavaScript engine. Your files are parsed and edited locally in device memory. No file data is ever uploaded to external servers, APIs, or cloud storage.',
  },
  {
    q: 'Can I edit large CSV files with XSV Editor?',
    a: 'Yes. XSV Editor utilizes a high-performance virtualized grid powered by TanStack Virtual, rendering only the visible viewport cells. This allows smooth 60fps scrolling and editing even on files with tens of thousands of rows.',
  },
  {
    q: 'What file formats and delimiters are supported?',
    a: 'XSV Editor supports CSV (comma-separated), TSV (tab-separated), PSV (pipe-separated), Semicolon-separated, and custom delimiter-separated text files. It automatically detects delimiters, headers, and UTF-8 encoding.',
  },
  {
    q: 'Can I convert CSV to JSON, TSV, or other formats?',
    a: 'Yes. Once your CSV or delimiter-separated file is loaded, you can click the Export button to export and convert your data to formatted CSV, TSV (Tab-separated), JSON (JavaScript Object Notation array), or PSV.',
  },
  {
    q: 'Is XSV Editor completely free to use?',
    a: 'Yes, XSV Editor is 100% free and open-source under the MIT license. There are no limits, subscriptions, sign-ups, or paywalls.',
  },
];

const FEATURES_DATA = [
  {
    icon: <Zap size={20} />,
    title: 'High-Performance Virtual Grid',
    desc: 'Render and navigate datasets with tens of thousands of rows smoothly at 60fps with TanStack Virtual viewport rendering.',
  },
  {
    icon: <Lock size={20} />,
    title: '100% Client-Side Privacy',
    desc: 'All file parsing, editing, and transformations occur locally in your browser. Zero data is ever sent to any remote server.',
  },
  {
    icon: <Layers size={20} />,
    title: 'Universal Delimiter Engine',
    desc: 'Automatic detection and custom support for Comma (,), Tab (\\t), Pipe (|), Semicolon (;), and custom DSV delimiters.',
  },
  {
    icon: <Search size={20} />,
    title: 'Regex Search & Replace',
    desc: 'Find and replace cell content instantly across all rows and columns with live match count and regex pattern support.',
  },
  {
    icon: <SlidersHorizontal size={20} />,
    title: 'Sorting, Filtering & Columns',
    desc: 'Sort ascending/descending, apply multi-condition row filters, rename headers, and insert, duplicate, or delete columns.',
  },
  {
    icon: <Download size={20} />,
    title: 'Multi-Format Conversions',
    desc: 'Export your edited data to CSV, TSV, PSV, or formatted JSON array with custom quoting and header configurations.',
  },
];

const HOW_TO_STEPS = [
  {
    num: '1',
    title: 'Open or Drop File',
    desc: 'Drop your .csv, .tsv, .psv, or .txt file directly onto the drop zone or click Browse Files. Auto-detects delimiters and headers.',
  },
  {
    num: '2',
    title: 'Edit & Restructure',
    desc: 'Click any cell to edit inline or use Arrow and Tab keys to navigate. Right-click headers to add, delete, or rename columns.',
  },
  {
    num: '3',
    title: 'Search, Sort & Filter',
    desc: 'Press Ctrl+F to find and batch-replace values. Click headers to sort, or open the Filter dialog to filter rows by condition.',
  },
  {
    num: '4',
    title: 'Export Clean Data',
    desc: 'Click the Export button in the top navigation to download clean data as CSV, TSV, JSON array, or PSV format.',
  },
];

const SHORTCUTS_DATA = [
  { key: 'Ctrl + F', action: 'Open Search & Replace bar' },
  { key: 'Ctrl + Z', action: 'Undo last edit' },
  { key: 'Ctrl + Y', action: 'Redo last undone edit' },
  { key: 'Enter / F2', action: 'Edit selected cell' },
  { key: 'Arrow Keys', action: 'Navigate between cells' },
  { key: 'Tab / Shift+Tab', action: 'Move to next/previous cell' },
  { key: 'Escape', action: 'Cancel editing / close modal' },
  { key: 'Delete / Backspace', action: 'Clear cell contents' },
];

export default function EmptyState() {
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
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

  const toggleFaq = (index: number) => {
    setOpenFaq(prev => (prev === index ? null : index));
  };

  return (
    <div className="landing-scroll-container">
      <div className="landing-content">
        {/* ===== HERO & DROP ZONE ===== */}
        <div
          className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{ margin: '20px 0 0', width: '100%' }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.psv,.txt,.tab"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '40px 0' }}>
              <div style={{ width: 48, height: 48, border: '3px solid var(--border-subtle)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Parsing file locally...</span>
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

              <div style={{ textAlign: 'center', maxWidth: 640 }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 14px',
                  borderRadius: '9999px',
                  background: 'var(--accent-glow)',
                  border: '1px solid var(--border-accent)',
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--accent-primary)',
                  marginBottom: 12,
                }}>
                  <ShieldCheck size={14} />
                  <span>100% Client-Side Privacy</span>
                  <span>•</span>
                  <span>Zero Server Uploads</span>
                </div>

                <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 10, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.25 }}>
                  Free Online CSV Editor &amp; Spreadsheet Viewer
                </h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
                  Drag &amp; drop any <strong>CSV</strong>, <strong>TSV</strong>, <strong>PSV</strong>, or delimiter-separated text file.<br />
                  Auto-detects delimiters, headers, and encoding with instant spreadsheet-grade speed.
                </p>
              </div>

              <button
                className="glass-button primary"
                style={{ padding: '12px 28px', fontSize: 14, borderRadius: 'var(--radius-md)', fontWeight: 600 }}
                onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
              >
                <FileSpreadsheet size={18} />
                Browse Files (.csv, .tsv, .psv, .txt)
              </button>

              {/* Feature highlights chips */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                justifyContent: 'center',
                maxWidth: 620,
                marginTop: 4,
              }}>
                {[
                  '⚡ Virtualized 100k+ Rows',
                  '🔍 Regex Search & Replace',
                  '📊 Column Sort & Multi-Filter',
                  '↔️ Add/Delete Rows & Cols',
                  '💾 Export CSV, TSV & JSON',
                  '⌨️ Excel Keyboard Shortcuts',
                ].map((feat, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 11,
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-glass)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                      fontWeight: 500,
                    }}
                  >
                    {feat}
                  </span>
                ))}
              </div>

              {/* Sample Datasets */}
              <div style={{ marginTop: 8, borderTop: '1px solid var(--border-subtle)', paddingTop: 16, width: '100%', maxWidth: 560 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10, textAlign: 'center' }}>
                  <Sparkles size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
                  Or try an instant sample dataset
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

        {/* ===== FEATURES SECTION ===== */}
        <section aria-labelledby="features-heading">
          <div className="landing-section-header">
            <span className="landing-section-badge">Capabilities</span>
            <h2 id="features-heading" className="landing-section-title">
              Why Choose XSV Editor for CSV &amp; Tabular Data?
            </h2>
            <p className="landing-section-desc">
              Designed for developers, data analysts, and researchers who need a lightning-fast, private, and zero-install online spreadsheet editor.
            </p>
          </div>

          <div className="features-grid">
            {FEATURES_DATA.map((feat, i) => (
              <div key={i} className="feature-card">
                <div className="feature-icon-wrapper">
                  {feat.icon}
                </div>
                <h3 className="feature-title">{feat.title}</h3>
                <p className="feature-desc">{feat.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===== HOW TO EDIT CSV SECTION ===== */}
        <section aria-labelledby="howto-heading">
          <div className="landing-section-header">
            <span className="landing-section-badge">Step-by-Step Guide</span>
            <h2 id="howto-heading" className="landing-section-title">
              How to Edit CSV Files Online in 4 Simple Steps
            </h2>
            <p className="landing-section-desc">
              Edit, clean, format, and convert delimiter-separated files instantly without installing heavy spreadsheet software.
            </p>
          </div>

          <div className="howto-grid">
            {HOW_TO_STEPS.map((step, i) => (
              <div key={i} className="howto-step-card">
                <div className="step-number">{step.num}</div>
                <h3 className="step-title">{step.title}</h3>
                <p className="step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===== SUPPORTED FORMATS TABLE ===== */}
        <section aria-labelledby="formats-heading">
          <div className="landing-section-header">
            <span className="landing-section-badge">Format Reference</span>
            <h2 id="formats-heading" className="landing-section-title">
              Supported File Types &amp; Delimiters
            </h2>
            <p className="landing-section-desc">
              Automatic delimiter detection with flexible quoting and encoding handling.
            </p>
          </div>

          <div className="formats-table-wrapper">
            <table className="formats-table">
              <thead>
                <tr>
                  <th>Format</th>
                  <th>Delimiter</th>
                  <th>File Extension</th>
                  <th>Use Case</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong style={{ color: 'var(--text-primary)' }}>Comma-Separated Values (CSV)</strong></td>
                  <td><code>,</code> (Comma)</td>
                  <td><code>.csv</code></td>
                  <td>Standard spreadsheet export for Excel, Google Sheets, databases, and CRM data.</td>
                </tr>
                <tr>
                  <td><strong style={{ color: 'var(--text-primary)' }}>Tab-Separated Values (TSV)</strong></td>
                  <td><code>\t</code> (Tab)</td>
                  <td><code>.tsv, .tab</code></td>
                  <td>Common in bioinformatics, machine learning pipelines, and bulk database dumps.</td>
                </tr>
                <tr>
                  <td><strong style={{ color: 'var(--text-primary)' }}>Pipe-Separated Values (PSV)</strong></td>
                  <td><code>|</code> (Pipe)</td>
                  <td><code>.psv, .txt</code></td>
                  <td>Data warehousing and log aggregation where values contain natural commas.</td>
                </tr>
                <tr>
                  <td><strong style={{ color: 'var(--text-primary)' }}>Semicolon-Separated Values</strong></td>
                  <td><code>;</code> (Semicolon)</td>
                  <td><code>.csv, .txt</code></td>
                  <td>European regional exports where comma is used as decimal separator.</td>
                </tr>
                <tr>
                  <td><strong style={{ color: 'var(--text-primary)' }}>Custom Delimiter (DSV)</strong></td>
                  <td>User defined (<code>^</code>, <code>~</code>, etc.)</td>
                  <td><code>.txt, .dat</code></td>
                  <td>Legacy systems and custom formatted mainframe flat files.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* ===== KEYBOARD SHORTCUTS ===== */}
        <section aria-labelledby="shortcuts-heading">
          <div className="landing-section-header">
            <span className="landing-section-badge">Productivity</span>
            <h2 id="shortcuts-heading" className="landing-section-title">
              Spreadsheet Keyboard Shortcuts
            </h2>
            <p className="landing-section-desc">
              Work at the speed of thought with standard spreadsheet navigation hotkeys.
            </p>
          </div>

          <div className="shortcuts-grid">
            {SHORTCUTS_DATA.map((item, i) => (
              <div key={i} className="shortcut-item">
                <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{item.action}</span>
                <kbd>{item.key}</kbd>
              </div>
            ))}
          </div>
        </section>

        {/* ===== INTERACTIVE FAQ SECTION ===== */}
        <section aria-labelledby="faq-heading">
          <div className="landing-section-header">
            <span className="landing-section-badge">FAQ</span>
            <h2 id="faq-heading" className="landing-section-title">
              Frequently Asked Questions
            </h2>
            <p className="landing-section-desc">
              Everything you need to know about XSV Editor, client-side privacy, and supported features.
            </p>
          </div>

          <div className="faq-list">
            {FAQ_DATA.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={index} className="faq-item">
                  <button
                    className="faq-question-btn"
                    onClick={() => toggleFaq(index)}
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp size={18} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                    ) : (
                      <ChevronDown size={18} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                    )}
                  </button>
                  {isOpen && (
                    <div className="faq-answer">
                      <p>{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ===== LANDING FOOTER ===== */}
        <footer className="landing-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
            <span>
              Created with ❤️ by{' '}
              <a href="https://www.ashishvishwakarma.com" target="_blank" rel="noopener noreferrer">
                Ashish Vishwakarma <ExternalLink size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />
              </a>
            </span>
            <span>•</span>
            <a href="https://github.com/AshV/xsv-editor" target="_blank" rel="noopener noreferrer">
              GitHub Repository
            </a>
            <span>•</span>
            <span>MIT License (100% Free &amp; Open Source)</span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
            XSV Editor — The fast, privacy-first online CSV editor, TSV editor, and spreadsheet viewer.
          </p>
        </footer>
      </div>
    </div>
  );
}

