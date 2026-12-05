import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

// SIMULATED: no AI model is called. Fixed rules turn the case's own counts into a short brief.
export default function AiBrief({ investigationId }) {
  const [show, setShow] = useState(false);
  const inv = `/investigations/${investigationId}`;
  const enabled = show;
  const evidence = useQuery({ queryKey: ['evidence', investigationId], queryFn: () => api.get(`${inv}/evidence`), enabled });
  const timeline = useQuery({ queryKey: ['timeline', investigationId], queryFn: () => api.get(`${inv}/timeline`), enabled });
  const graph = useQuery({ queryKey: ['graph', investigationId], queryFn: () => api.get(`${inv}/graph`), enabled });
  const gaps = useQuery({ queryKey: ['gaps', investigationId], queryFn: () => api.get(`${inv}/gaps`), enabled });

  const ready = show && [evidence, timeline, graph, gaps].every((q) => q.data);
  let brief = null;

  if (ready) {
    const ev = evidence.data.evidence || [];
    const events = [...(timeline.data.events || [])].sort((a, b) => new Date(a.occurred_at) - new Date(b.occurred_at));
    const nodes = graph.data.graph?.nodes || [];
    const edges = graph.data.graph?.edges || [];
    const g = gaps.data.gaps || {};
    const suspected = edges.filter((e) => e.status !== 'evidence_linked');
    const degree = {};
    edges.forEach((e) => {
      degree[e.from_entity_id] = (degree[e.from_entity_id] || 0) + 1;
      degree[e.to_entity_id] = (degree[e.to_entity_id] || 0) + 1;
    });
    const hubs = nodes.map((n) => ({ ...n, d: degree[n.id] || 0 })).filter((n) => n.d > 0).sort((a, b) => b.d - a.d).slice(0, 3);
    const span = events.length >= 2
      ? `${new Date(events[0].occurred_at).toLocaleDateString()} to ${new Date(events[events.length - 1].occurred_at).toLocaleDateString()}`
      : null;

    const next = [];
    if ((g.relationships || []).length) next.push(`Find evidence for ${g.relationships.length} link(s) that currently have none.`);
    if ((g.events || []).length) next.push(`Cite evidence for ${g.events.length} timeline event(s).`);
    if ((g.unreviewed || []).length) next.push(`Ask a reviewer to check ${g.unreviewed.length} evidence item(s).`);
    if ((g.noFile || []).length) next.push(`Upload files for ${g.noFile.length} evidence record(s).`);
    if ((g.orphans || []).length) next.push(`Decide where ${g.orphans.length} unused evidence item(s) belong.`);

    brief = {
      text: `This case holds ${ev.length} evidence record(s), ${events.length} timeline event(s) and ${nodes.length} entit${nodes.length === 1 ? 'y' : 'ies'} joined by ${edges.length} link(s).` +
        (span ? ` Recorded events run from ${span}.` : '') +
        ` ${edges.length - suspected.length} link(s) have evidence attached and ${suspected.length} are still suspected.`,
      hubs,
      next
    };
  }

  return (
    <div className="panel">
      <div className="panel-head">
        <div><h2>Case brief</h2><p className="muted small">Quick summary of what the case contains</p></div>
        <span className="stamp st-un">SIMULATED</span>
      </div>
      <div className="pad">
        {!show && (
          <>
            <p className="muted small" style={{ marginTop: 0 }}>Not an AI model. This brief is written by fixed rules from your own case data. It states counts, never conclusions.</p>
            <button className="quiet-btn" onClick={() => setShow(true)}>Generate brief</button>
          </>
        )}
        {show && !ready && <span className="muted">Reading the case…</span>}
        {brief && (
          <div className="brief">
            <p>{brief.text}</p>
            {brief.hubs.length > 0 && (
              <>
                <div className="eyebrow">Most connected</div>
                {brief.hubs.map((h) => <div key={h.id} className="cf-line">{h.name} <span className="muted">· {h.d} link{h.d === 1 ? '' : 's'}</span></div>)}
              </>
            )}
            <div className="eyebrow" style={{ marginTop: 12 }}>Suggested next checks</div>
            {brief.next.length === 0 ? <div className="muted">No open gaps to close.</div> : brief.next.map((n, i) => <div key={i} className="cf-line">• {n}</div>)}
            <p className="hint" style={{ marginTop: 12 }}>Simulated summary. Being connected or counted is not proof. Verify with sources.</p>
            <button className="text-link" onClick={() => setShow(false)}>Hide</button>
          </div>
        )}
      </div>
    </div>
  );
}
