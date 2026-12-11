import Loader from './Spinner';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { TAB_ICONS } from './TabBar';

const TYPE = {
  evidence: { label: 'Evidence', tab: 'evidence' },
  timeline_event: { label: 'Timeline event', tab: 'timeline' },
  entity: { label: 'Entity', tab: 'connections' },
  report: { label: 'Report', tab: 'reports' },
  source: { label: 'Source', tab: 'sources' },
  discussion: { label: 'Think Tank', tab: 'thinktank' }
};

// Bold the part of a label that matches what was typed.
function Highlight({ text, q }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

export default function CommandBar({ investigationId, tabs, onGo, onClose }) {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const search = useQuery({
    queryKey: ['search', investigationId, debounced],
    queryFn: () => api.get(`/investigations/${investigationId}/search?q=${encodeURIComponent(debounced)}`),
    enabled: debounced.length >= 2
  });

  const jumps = tabs
    .filter((t) => !q || t.label.toLowerCase().includes(q.toLowerCase()))
    .map((t) => ({ key: `tab-${t.id}`, section: 'Jump to', label: t.label, tab: t.id, hint: 'Tab' }));
  const found = (debounced.length >= 2 ? search.data?.results || [] : []).map((r) => ({
    key: `${r.type}-${r.id}`, section: 'Results', label: r.label, tab: TYPE[r.type]?.tab || 'overview', hint: TYPE[r.type]?.label || r.type
  }));
  const items = [...found, ...jumps];

  useEffect(() => { setIdx(0); }, [debounced, items.length]);
  useEffect(() => { listRef.current?.querySelector('.cmd-item.on')?.scrollIntoView({ block: 'nearest' }); }, [idx]);

  const pick = (it) => { if (it) { onGo(it.tab); onClose(); } };
  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') pick(items[idx]);
  };

  return (
    <div className="cmd-overlay" onMouseDown={onClose}>
      <div className="cmd" role="dialog" aria-modal="true" aria-label="Search this investigation" onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <div className="cmd-search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search evidence, events, entities, or jump to a tab" aria-label="Search" />
          <kbd>Esc</kbd>
        </div>

        <div className="cmd-list" ref={listRef}>
          {search.isFetching && <div className="cmd-note"><Loader inline label="Searching" /></div>}
          {debounced.length >= 2 && !search.isFetching && found.length === 0 && <div className="cmd-note">No matches for “{debounced}” in this investigation.</div>}
          {items.length === 0 && debounced.length < 2 && <div className="cmd-note">Nothing matches. Type at least 2 characters to search the case.</div>}
          {items.map((it, i) => (
            <div key={it.key}>
              {(i === 0 || items[i - 1].section !== it.section) && <div className="cmd-section">{it.section}</div>}
              <div className={`cmd-item ${i === idx ? 'on' : ''}`} role="option" aria-selected={i === idx} onMouseEnter={() => setIdx(i)} onClick={() => pick(it)}>
                <span className="cmd-ico">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TAB_ICONS[it.tab]}</svg>
                </span>
                <span className="cmd-label"><Highlight text={it.label} q={it.section === 'Results' ? debounced : q.trim()} /></span>
                <span className="cmd-hint">{it.hint}</span>
                {i === idx && <kbd className="cmd-enter">↵</kbd>}
              </div>
            </div>
          ))}
        </div>

        <div className="cmd-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
