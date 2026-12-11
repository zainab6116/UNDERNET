import Loader from '../Spinner';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import VersionActions from './VersionActions';

const STAMP = { pending: 'st-un', approved: 'st-ok', rejected: 'st-bad' };
const day = (d) => (d ? new Date(d).toLocaleDateString() : '');
const fmtSize = (n) => (n == null ? '' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

// Side panel: everything known about one piece of evidence, in one place.
export default function EvidenceInspector({ investigationId, evidence: ev, source, onClose }) {
  const base = `/investigations/${investigationId}/evidence/${ev.id}`;
  const inv = `/investigations/${investigationId}`;

  const versions = useQuery({ queryKey: ['versions', ev.id], queryFn: () => api.get(`${base}/versions`) });
  const reviews = useQuery({ queryKey: ['reviews', investigationId], queryFn: () => api.get(`${inv}/reviews`) });
  const timeline = useQuery({ queryKey: ['timeline', investigationId], queryFn: () => api.get(`${inv}/timeline`) });
  const graph = useQuery({ queryKey: ['graph', investigationId], queryFn: () => api.get(`${inv}/graph`) });

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const files = versions.data?.versions || [];
  const myReviews = (reviews.data?.reviews || []).filter((r) => r.target_type === 'evidence' && r.target_id === ev.id);
  const events = (timeline.data?.events || []).filter((t) => (t.evidence || []).some((x) => x.id === ev.id));
  const nodes = graph.data?.graph?.nodes || [];
  const nameOf = (id) => nodes.find((n) => n.id === id)?.name || '…';
  const links = (graph.data?.graph?.edges || []).filter((e) => (e.evidence || []).some((x) => x.id === ev.id));
  const cite = `[EV-${ev.id.slice(0, 8)}]`;
  const [copied, setCopied] = useState(false);
  const copyCite = async () => {
    try {
      await navigator.clipboard.writeText(cite);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard blocked; the tag is visible to copy by hand */ }
  };
  const approved = myReviews.some((r) => r.status === 'approved');

  return (
    <div className="drawer-overlay no-print" onMouseDown={onClose}>
      <aside className="drawer" onMouseDown={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div style={{ minWidth: 0 }}>
            <div className="eyebrow">Evidence</div>
            <h2>{ev.title}</h2>
          </div>
          <button className="quiet-btn" onClick={onClose}>Close ✕</button>
        </div>

        <div className="drawer-body">
          <div className="d-row">
            <span className={`stamp ${approved ? 'st-ok' : 'st-un'}`}>{approved ? 'APPROVED BY REVIEWER' : 'NOT APPROVED'}</span>
            <button className="text-link" onClick={copyCite} title="Copy citation tag for reports" aria-live="polite">{copied ? `Copied ${cite}` : `Copy citation ${cite}`}</button>
          </div>

          <div className="d-sec">
            <div className="eyebrow">Description</div>
            <p>{ev.description || <span className="muted">No description.</span>}</p>
          </div>

          <div className="d-sec">
            <div className="eyebrow">Source</div>
            {source ? (
              <div>
                <div className="row-title">{source.url ? <a href={source.url} target="_blank" rel="noreferrer noopener">{source.title}</a> : source.title}</div>
                <div className="row-meta">{[source.publisher, day(source.published_at)].filter(Boolean).join(' · ') || 'No publisher or date'}</div>
              </div>
            ) : <span className="muted">No source linked.</span>}
          </div>

          <div className="d-sec">
            <div className="eyebrow">Files · {files.length}</div>
            {versions.isLoading && <Loader inline />}
            {!versions.isLoading && files.length === 0 && <span className="muted">No file uploaded.</span>}
            {files.map((v) => (
              <div key={v.id} className="d-file">
                <div className="d-row"><span className="tag">v{v.version_number}</span><b className="vname">{v.original_filename}</b><span className="muted small">{fmtSize(v.file_size)}</span></div>
                {v.sha256_hash && <div className="mono">SHA-256 {v.sha256_hash}</div>}
                <VersionActions base={base} v={v} />
              </div>
            ))}
          </div>

          <div className="d-sec">
            <div className="eyebrow">Reviews · {myReviews.length}</div>
            {myReviews.length === 0 && <span className="muted">Nobody has been asked to review this yet.</span>}
            {myReviews.map((r) => (
              <div key={r.id} className="d-row">
                <span>{r.reviewer_email}</span>
                <span className={`stamp ${STAMP[r.status]}`}>{r.status.toUpperCase()}</span>
              </div>
            ))}
          </div>

          <div className="d-sec">
            <div className="eyebrow">Cited by timeline events · {events.length}</div>
            {events.length === 0 && <span className="muted">Not used in the timeline.</span>}
            {events.map((t) => <div key={t.id} className="cf-line"><span className="mono">{day(t.occurred_at)}</span> {t.title}</div>)}
          </div>

          <div className="d-sec">
            <div className="eyebrow">Attached to links · {links.length}</div>
            {links.length === 0 && <span className="muted">Not attached to any link.</span>}
            {links.map((e) => <div key={e.id} className="cf-line">{nameOf(e.from_entity_id)} <span className="muted">— {e.relationship_type} →</span> {nameOf(e.to_entity_id)}</div>)}
          </div>
        </div>
      </aside>
    </div>
  );
}
