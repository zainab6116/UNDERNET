import Loader from '../Spinner';
import EmptyState from '../EmptyState';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import EvidencePicker from './EvidencePicker';

// Shortest chain between two entities, ignoring link direction (breadth-first search).
function findPath(from, to, edges) {
  if (!from || !to || from === to) return null;
  const adj = {};
  edges.forEach((e) => {
    (adj[e.from_entity_id] = adj[e.from_entity_id] || []).push({ to: e.to_entity_id, edge: e });
    (adj[e.to_entity_id] = adj[e.to_entity_id] || []).push({ to: e.from_entity_id, edge: e });
  });
  const seen = new Set([from]);
  const queue = [{ id: from, hops: [] }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.id === to) return cur.hops;
    for (const n of adj[cur.id] || []) {
      if (seen.has(n.to)) continue;
      seen.add(n.to);
      queue.push({ id: n.to, hops: [...cur.hops, { from: cur.id, to: n.to, edge: n.edge }] });
    }
  }
  return [];
}

const TYPES = ['person', 'organization', 'event', 'location', 'other'];
const COL = { person: '#e4dfd0', organization: '#e6b86b', event: '#73c9a4', location: '#87aef4', other: '#8494a9' };

export default function ConnectionsTab({ investigationId, canContribute }) {
  const qc = useQueryClient();
  const base = `/investigations/${investigationId}`;
  const key = ['graph', investigationId];
  const [sel, setSel] = useState(null);
  const [pf, setPf] = useState({ from: '', to: '' });
  const [ent, setEnt] = useState({ name: '', entityType: 'person' });
  const [rel, setRel] = useState({ fromEntityId: '', toEntityId: '', relationshipType: '', evidenceIds: [] });

  const g = useQuery({ queryKey: key, queryFn: () => api.get(`${base}/graph`) });
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const addEnt = useMutation({ mutationFn: (b) => api.post(`${base}/entities`, b), onSuccess: () => { setEnt({ ...ent, name: '' }); refresh(); } });
  const addRel = useMutation({ mutationFn: (b) => api.post(`${base}/relationships`, b), onSuccess: () => { setRel({ ...rel, relationshipType: '', evidenceIds: [] }); refresh(); } });

  const nodes = g.data?.graph?.nodes || [];
  const edges = g.data?.graph?.edges || [];
  const pos = {};
  nodes.forEach((n, i) => {
    const a = (2 * Math.PI * i) / Math.max(nodes.length, 1) - Math.PI / 2;
    pos[n.id] = { x: 300 + 190 * Math.cos(a), y: 170 + 115 * Math.sin(a) };
  });
  const nameOf = (id) => nodes.find((x) => x.id === id)?.name;
  const node = nodes.find((x) => x.id === sel);
  const route = findPath(pf.from, pf.to, edges);
  const onPath = new Set((route || []).map((h) => h.edge.id));
  const weak = (route || []).filter((h) => h.edge.status !== 'evidence_linked').length;
  const rels = edges.filter((e) => e.from_entity_id === sel || e.to_entity_id === sel);

  return (
    <div className="split">
      <div>
        <div className="panel">
          <div className="panel-head">
            <div><h2>Connections</h2><p className="muted small">Solid = evidence attached · dashed = suspected, not established</p></div>
            <span className="tag">{nodes.length}</span>
          </div>
          {g.isLoading && <Loader />}
          {g.error && <div className="error pad">{g.error.message}</div>}
          {!g.isLoading && !g.error && nodes.length === 0 && <EmptyState icon="link" tone="info" title="No entities yet" text="Add people, organizations or places, then link them together." actionLabel={canContribute ? 'Add the first entity' : undefined} />}
          {nodes.length > 0 && (
            <div className="graph">
              <svg viewBox="0 0 600 340">
                {edges.map((e) => {
                  const a = pos[e.from_entity_id], b = pos[e.to_entity_id];
                  if (!a || !b) return null;
                  const ok = e.status === 'evidence_linked';
                  return (
                    <g key={e.id}>
                      {onPath.has(e.id) && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e4dfd0" strokeWidth="7" opacity=".28" strokeLinecap="round" />}
                      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ok ? '#73c9a4' : '#e6b86b'} strokeWidth="1.5" strokeDasharray={ok ? undefined : '6 5'} />
                      <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 5} textAnchor="middle" fill="#8494a9" fontSize="10">{e.relationship_type}</text>
                    </g>
                  );
                })}
                {nodes.map((n) => (
                  <g key={n.id} className="gnode" tabIndex={0} onClick={() => setSel(n.id)} onKeyDown={(ev) => ev.key === 'Enter' && setSel(n.id)}>
                    <circle cx={pos[n.id].x} cy={pos[n.id].y} r={n.id === sel ? 15 : 11} fill={COL[n.entity_type] || COL.other} />
                    <text x={pos[n.id].x} y={pos[n.id].y + 27} textAnchor="middle" fill="#e8eef6" fontSize="11">{n.name}</text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </div>

        {nodes.length >= 2 && (
          <div className="panel" style={{ marginTop: 17 }}>
            <div className="panel-head"><div><h2>Path finder</h2><p className="muted small">Find the shortest chain between two entities</p></div></div>
            <div className="pad">
              <div className="grid-2">
                <select value={pf.from} onChange={(e) => setPf({ ...pf, from: e.target.value })}><option value="">From…</option>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
                <select value={pf.to} onChange={(e) => setPf({ ...pf, to: e.target.value })}><option value="">To…</option>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
              </div>
              {pf.from && pf.to && pf.from === pf.to && <p className="muted">Pick two different entities.</p>}
              {route && route.length === 0 && <p className="muted">No chain found with the links recorded so far. That does not mean none exists.</p>}
              {route && route.length > 0 && (
                <div className="path">
                  <p style={{ margin: '14px 0 8px' }}><b>{route.length} {route.length === 1 ? 'step' : 'steps'}</b> <span className="muted">· {route.length - weak} with evidence attached, {weak} suspected</span></p>
                  {route.map((h, i) => (
                    <div key={i} className="path-hop">
                      <b>{nameOf(h.from)}</b>
                      <span className="muted"> — {h.edge.relationship_type} → </span>
                      <b>{nameOf(h.to)}</b>
                      {h.edge.status === 'evidence_linked' ? <span className="stamp st-ok">EVIDENCE ATTACHED</span> : <span className="stamp st-un">SUSPECTED</span>}
                    </div>
                  ))}
                  {weak > 0 && <p className="hint">A chain is only as strong as its weakest link. Suspected steps still need evidence.</p>}
                </div>
              )}
            </div>
          </div>
        )}

        {canContribute && (
          <div className="panel" style={{ marginTop: 17 }}>
            <div className="panel-head"><h2>Add to the map</h2></div>
            <form className="form pad" onSubmit={(e) => { e.preventDefault(); addEnt.mutate(ent); }}>
              <div className="grid-2">
                <input placeholder="Entity name" value={ent.name} onChange={(e) => setEnt({ ...ent, name: e.target.value })} required minLength={2} maxLength={200} />
                <select value={ent.entityType} onChange={(e) => setEnt({ ...ent, entityType: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
              </div>
              {addEnt.error && <div className="error">{addEnt.error.message}</div>}
              <div><button className="primary" disabled={addEnt.isPending}>Add entity</button></div>
            </form>
            {nodes.length >= 2 && (
              <form className="form pad" style={{ borderTop: '1px solid var(--line)' }} onSubmit={(e) => { e.preventDefault(); addRel.mutate(rel); }}>
                <div className="grid-2">
                  <select value={rel.fromEntityId} onChange={(e) => setRel({ ...rel, fromEntityId: e.target.value })} required><option value="">From…</option>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
                  <select value={rel.toEntityId} onChange={(e) => setRel({ ...rel, toEntityId: e.target.value })} required><option value="">To…</option>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
                </div>
                <input placeholder="Relationship (e.g. director of)" value={rel.relationshipType} onChange={(e) => setRel({ ...rel, relationshipType: e.target.value })} required minLength={2} />
                <EvidencePicker investigationId={investigationId} value={rel.evidenceIds} onChange={(ids) => setRel({ ...rel, evidenceIds: ids })} />
                {addRel.error && <div className="error">{addRel.error.message}</div>}
                <div><button className="primary" disabled={addRel.isPending}>Add relationship</button></div>
              </form>
            )}
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-head"><h2>{node ? node.name : 'Details'}</h2>{node && <span className="tag">{node.entity_type}</span>}</div>
        <div className="pad">
          {!node && <span className="muted">Select a node to see its relationships.</span>}
          {node && rels.length === 0 && <span className="muted">No relationships yet.</span>}
          {rels.map((e) => (
            <div key={e.id} style={{ marginBottom: 14 }}>
              <b>{nameOf(e.from_entity_id === sel ? e.to_entity_id : e.from_entity_id)}</b> <span className="muted">· {e.relationship_type}</span><br />
              {e.status === 'evidence_linked' ? <span className="stamp st-ok">EVIDENCE ATTACHED</span> : <span className="stamp st-un">SUSPECTED</span>}
              {e.evidence?.length > 0 && <div className="mono">{e.evidence.map((x) => x.title).join(' · ')}</div>}
            </div>
          ))}
          <p className="muted small">Evidence attached means a source is linked, not that a claim is proven.</p>
        </div>
      </div>
    </div>
  );
}
