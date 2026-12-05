import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

const TYPE = {
  evidence: { label: 'Evidence', tab: 'evidence' },
  timeline_event: { label: 'Timeline event', tab: 'timeline' },
  entity: { label: 'Entity', tab: 'connections' },
  report: { label: 'Report', tab: 'reports' },
  source: { label: 'Source', tab: 'sources' },
  discussion: { label: 'Think Tank', tab: 'thinktank' }
};

export default function CommandBar({ investigationId, tabs, onGo, onClose }) {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);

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
    .map((t) => ({ key: `tab-${t.id}`, group: 'Go to', label: t.label, tab: t.id }));
  const found = (debounced.length >= 2 ? search.data?.results || [] : []).map((r) => ({
    key: `${r.type}-${r.id}`, group: TYPE[r.type]?.label || r.type, label: r.label, tab: TYPE[r.type]?.tab || 'overview'
  }));
  const items = [...found, ...jumps];

  useEffect(() => { setIdx(0); }, [debounced, items.length]);

  const pick = (it) => { if (it) { onGo(it.tab); onClose(); } };
  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') pick(items[idx]);
  };

  return (
    <div className="cmd-overlay" onMouseDown={onClose}>
      <div className="cmd" onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this investigation, or jump to a tab…" />
        <div className="cmd-list">
          {search.isFetching && <div className="cmd-note">Searching…</div>}
          {debounced.length >= 2 && !search.isFetching && found.length === 0 && <div className="cmd-note">No matches in this investigation.</div>}
          {items.map((it, i) => (
            <div key={it.key} className={`cmd-item ${i === idx ? 'on' : ''}`} onMouseEnter={() => setIdx(i)} onClick={() => pick(it)}>
              <span>{it.label}</span><span className="cmd-group">{it.group}</span>
            </div>
          ))}
        </div>
        <div className="cmd-foot"><span>↑↓ move</span><span>Enter open</span><span>Esc close</span></div>
      </div>
    </div>
  );
}
