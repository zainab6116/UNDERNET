import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

const nice = (s) => String(s || '').replace(/[._]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
const dt = (d) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const day = (d) => (d ? new Date(d).toLocaleDateString() : '');

/* ---------- Replay: watch the case being built, step by step ---------- */
function Replay({ investigationId }) {
  const [pos, setPos] = useState(null);
  const q = useQuery({ queryKey: ['replay', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/replay?limit=500`) });
  const events = q.data?.events || [];
  const shown = pos == null ? events.length : pos;
  const visible = events.slice(0, shown);

  return (
    <div className="panel">
      <div className="panel-head">
        <div><h2>Case replay</h2><p className="muted small">Every action on this case, oldest first. Drag to see the case as it was.</p></div>
        <span className="tag">{shown} of {events.length}</span>
      </div>
      {q.isLoading && <div className="pad skeleton-list" role="status" aria-label="Loading"><i /><i /><i /></div>}
      {q.error && <div className="error pad">{q.error.message}</div>}
      {events.length > 0 && (
        <div className="pad">
          <input type="range" min={0} max={events.length} value={shown} onChange={(e) => setPos(Number(e.target.value))} className="scrub" />
          <div className="muted small" style={{ marginTop: 6 }}>
            {shown === 0 ? 'Before anything happened' : `As of ${dt(events[shown - 1].created_at)}`}
          </div>
        </div>
      )}
      {!q.isLoading && events.length === 0 && <div className="pad empty">No recorded activity yet.</div>}
      <div className="list">
        {visible.map((e, i) => (
          <div key={i} className="row" style={{ opacity: i === visible.length - 1 ? 1 : 0.8 }}>
            <div>
              <div className="row-title">{nice(e.event_type)}</div>
              <div className="row-meta">{e.actor_label}{e.details?.title ? ` · ${e.details.title}` : ''}</div>
            </div>
            <span className="muted small">{dt(e.created_at)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Possible duplicates: suggestions only ---------- */
function Duplicates({ investigationId, onGo }) {
  const q = useQuery({ queryKey: ['duplicates', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/duplicates`) });
  const pairs = q.data?.duplicates || [];
  return (
    <div className="panel">
      <div className="panel-head">
        <div><h2>Possible duplicates</h2><p className="muted small">Suggestions only. Nothing is merged or changed.</p></div>
        <span className="tag">{pairs.length}</span>
      </div>
      {q.isLoading && <div className="pad muted">Checking…</div>}
      {q.error && <div className="error pad">{q.error.message}</div>}
      {!q.isLoading && pairs.length === 0 && <div className="pad empty">No likely duplicates found among your entities.</div>}
      <div className="list">
        {pairs.map((p, i) => (
          <div key={i} className="row">
            <div>
              <div className="row-title">{p.a.name} <span className="muted">≈</span> {p.b.name}</div>
              <div className="row-meta">{nice(p.type)} · {p.reason}</div>
            </div>
            <button className="quiet-btn" onClick={() => onGo('connections')}>Review in Connections</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Case file: one printable document ---------- */
function CaseFile({ investigationId }) {
  const [go, setGo] = useState(false);
  const q = useQuery({
    queryKey: ['casefile', investigationId, go],
    queryFn: () => api.get(`/investigations/${investigationId}/casefile`),
    enabled: go,
    staleTime: Infinity
  });
  const f = q.data?.casefile;

  if (!go || !f) {
    return (
      <div className="panel">
        <div className="panel-head"><h2>Case file</h2></div>
        <div className="pad">
          <p className="muted">Create one printable document with the sources, evidence (with file fingerprints), timeline, entities, links, reports and reviews of this case.</p>
          <p className="hint">Creating a case file is recorded in the activity log.</p>
          {q.error && <div className="error" style={{ marginBottom: 12 }}>{q.error.message}</div>}
          <button className="primary" disabled={q.isFetching} onClick={() => setGo(true)}>{q.isFetching ? 'Preparing…' : 'Generate case file'}</button>
        </div>
      </div>
    );
  }

  const Section = ({ title, count, children }) => (
    <section className="cf-sec"><h3>{title} <span>{count}</span></h3>{children}</section>
  );

  return (
    <div className="cf-doc">
      <div className="cf-actions no-print">
        <button className="primary" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <div className="panel pad">
        <div className="eyebrow">UNDERNET · Case file</div>
        <h2 className="cf-title">{f.investigation.title}</h2>
        <p className="muted">{f.investigation.description || 'No description'}</p>
        <p className="muted small">Status: {f.investigation.status} · Generated {dt(f.generatedAt)} by {f.generatedBy}</p>
        <p className="hint">Evidence attached to a link is not proof. Only reviewed and approved items carry a recorded human decision.</p>

        <Section title="Team" count={f.members?.length || 0}>
          {(f.members || []).map((m, i) => <div key={i} className="cf-line">{m.email} <span className="muted">· {m.role}</span></div>)}
        </Section>
        <Section title="Sources" count={f.sources?.length || 0}>
          {(f.sources || []).map((s) => <div key={s.id} className="cf-line">{s.title} <span className="muted">{[s.publisher, day(s.published_at)].filter(Boolean).join(' · ')}</span></div>)}
        </Section>
        <Section title="Evidence" count={f.evidence?.length || 0}>
          {(f.evidence || []).map((e) => (
            <div key={e.id} className="cf-block">
              <div className="cf-line"><b>{e.title}</b> <span className={`stamp ${e.approved ? 'st-ok' : 'st-un'}`}>{e.approved ? 'APPROVED' : 'NOT APPROVED'}</span></div>
              {e.source_title && <div className="muted small">Source: {e.source_title}</div>}
              {(e.versions || []).map((v, i) => (
                <div key={i} className="mono">v{v.version_number} · SHA-256 {v.sha256_hash}</div>
              ))}
              {(!e.versions || e.versions.length === 0) && <div className="muted small">No file uploaded</div>}
            </div>
          ))}
        </Section>
        <Section title="Timeline" count={f.timeline?.length || 0}>
          {(f.timeline || []).map((t) => <div key={t.id} className="cf-line"><span className="mono">{day(t.occurred_at)}</span> {t.title}</div>)}
        </Section>
        <Section title="Entities" count={f.entities?.length || 0}>
          {(f.entities || []).map((n) => <div key={n.id} className="cf-line">{n.name} <span className="muted">· {n.entity_type}</span></div>)}
        </Section>
        <Section title="Links between entities" count={f.relationships?.length || 0}>
          {(f.relationships || []).map((r) => (
            <div key={r.id} className="cf-line">
              {r.source_name || r.from_name || ''} <span className="muted">— {r.relationship_type} →</span> {r.target_name || r.to_name || ''}
            </div>
          ))}
        </Section>
        <Section title="Reports" count={f.reports?.length || 0}>
          {(f.reports || []).map((r) => <div key={r.id} className="cf-line">{r.title} <span className="muted">· {r.status}</span></div>)}
        </Section>
        <Section title="Reviews" count={f.reviews?.length || 0}>
          {(f.reviews || []).map((r) => <div key={r.id} className="cf-line">{nice(r.target_type)} <span className="muted">· {r.status}</span></div>)}
        </Section>
      </div>
    </div>
  );
}

export default function ForensicsTab({ investigationId, onGo }) {
  const [view, setView] = useState('replay');
  const VIEWS = [['replay', 'Case replay'], ['duplicates', 'Possible duplicates'], ['casefile', 'Case file']];
  return (
    <>
      <div className="pills no-print">
        {VIEWS.map(([id, label]) => (
          <button key={id} className={`chip ${view === id ? 'on' : ''}`} onClick={() => setView(id)}>{label}</button>
        ))}
      </div>
      {view === 'replay' && <Replay investigationId={investigationId} />}
      {view === 'duplicates' && <Duplicates investigationId={investigationId} onGo={onGo} />}
      {view === 'casefile' && <CaseFile investigationId={investigationId} />}
    </>
  );
}
