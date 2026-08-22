import React, { useRef, useEffect, useState } from 'react';
import {
  X, ChevronUp, ChevronDown, CaseSensitive, Regex, WholeWord,
  Replace, ReplaceAll,
} from 'lucide-react';
import { useDSVStore } from '../../store/useDSVStore';

export default function SearchReplaceBar() {
  const {
    showSearch, searchOptions, searchMatches, currentMatchIndex,
    setSearchOptions, performSearch, nextMatch, prevMatch,
    replaceCurrentMatch, replaceAllMatches, toggleSearch,
  } = useDSVStore();

  const [replaceText, setReplaceText] = useState('');
  const [showReplace, setShowReplace] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showSearch) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [showSearch]);

  useEffect(() => {
    if (searchOptions.query) {
      performSearch();
    }
  }, [searchOptions.query, searchOptions.caseSensitive, searchOptions.useRegex, searchOptions.wholeWord]);

  if (!showSearch) return null;

  return (
    <div className="glass-panel search-bar" style={{
      display: 'flex', flexDirection: 'column', gap: 6,
      padding: '8px 12px', borderRadius: 0,
      borderBottom: '1px solid var(--border-subtle)',
      borderTop: 'none', borderLeft: 'none', borderRight: 'none',
    }}>
      {/* Search Row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <input
          ref={searchInputRef}
          className="glass-input"
          placeholder="Search..."
          value={searchOptions.query}
          onChange={(e) => setSearchOptions({ query: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.shiftKey ? prevMatch() : nextMatch();
            }
            if (e.key === 'Escape') toggleSearch();
          }}
          style={{ flex: 1, maxWidth: 300 }}
        />

        {/* Toggle buttons */}
        <button
          className={`glass-button icon-only sm ${searchOptions.caseSensitive ? 'primary' : ''}`}
          onClick={() => setSearchOptions({ caseSensitive: !searchOptions.caseSensitive })}
          title="Match case"
        >
          <CaseSensitive size={14} />
        </button>
        <button
          className={`glass-button icon-only sm ${searchOptions.wholeWord ? 'primary' : ''}`}
          onClick={() => setSearchOptions({ wholeWord: !searchOptions.wholeWord })}
          title="Whole word"
        >
          <WholeWord size={14} />
        </button>
        <button
          className={`glass-button icon-only sm ${searchOptions.useRegex ? 'primary' : ''}`}
          onClick={() => setSearchOptions({ useRegex: !searchOptions.useRegex })}
          title="Use regular expression"
        >
          <Regex size={14} />
        </button>

        {/* Match count */}
        <span style={{ fontSize: 11, color: 'var(--text-tertiary)', minWidth: 60, textAlign: 'center' }} className="mono">
          {searchMatches.length > 0
            ? `${currentMatchIndex + 1} / ${searchMatches.length}`
            : searchOptions.query ? 'No matches' : ''}
        </span>

        {/* Navigate */}
        <button className="glass-button icon-only sm" onClick={prevMatch} disabled={searchMatches.length === 0} title="Previous match">
          <ChevronUp size={14} />
        </button>
        <button className="glass-button icon-only sm" onClick={nextMatch} disabled={searchMatches.length === 0} title="Next match">
          <ChevronDown size={14} />
        </button>

        {/* Toggle replace */}
        <button
          className={`glass-button icon-only sm ${showReplace ? 'primary' : ''}`}
          onClick={() => setShowReplace(!showReplace)}
          title="Toggle replace"
        >
          <Replace size={14} />
        </button>

        <button className="glass-button icon-only sm" onClick={toggleSearch} title="Close search">
          <X size={14} />
        </button>
      </div>

      {/* Replace Row */}
      {showReplace && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input
            className="glass-input"
            placeholder="Replace with..."
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') replaceCurrentMatch(replaceText);
            }}
            style={{ flex: 1, maxWidth: 300 }}
          />
          <button
            className="glass-button sm"
            onClick={() => replaceCurrentMatch(replaceText)}
            disabled={searchMatches.length === 0}
          >
            <Replace size={12} />
            Replace
          </button>
          <button
            className="glass-button sm"
            onClick={() => replaceAllMatches(replaceText)}
            disabled={searchMatches.length === 0}
          >
            <ReplaceAll size={12} />
            Replace All
          </button>
        </div>
      )}
    </div>
  );
}
