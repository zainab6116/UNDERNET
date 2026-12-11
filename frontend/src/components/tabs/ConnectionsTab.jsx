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

// Put connected entities next to each other on the circle so fewer lines cross.
function orderNodes(nodes, edges) {
  const adj = {};
  nodes.forEach((n) => { adj[n.id] = new Set(); });
  edges.forEach((e) => {
    if (adj[e.from_entity_id] && adj[e.to_entity_id]) { adj[e.from_entity_id].add(e.to_entity_id); adj[e.to_entity_id].add(e.from_entity_id); }
  });
  const deg = (id) => adj[id].size;
  const left = new Set(nodes.map((n) => n.id));
  const out = [];
  while (left.size) {
    let cur = [...left].sort((a, b) => deg(b) - deg(a))[0];
    while (cur) {
      left.delete(cur);
      out.push(cur);
      cur = [...adj[cur]].filter((id) => left.has(id)).sort((a, b) => deg(b) - deg(a))[0];
    }
  }
  return out.map((id) => nodes.find((n) => n.id === id));
}
const short = (s = '') => (s.length > 26 ? `${s.slice(0, 25)}…` : s);

const TYPES = ['person', 'organization', 'event', 'location', 'other'];
const COL = { person: '#e4dfd0', organization: '#e6b86b', event: '#73c9a4', location: '#87aef4', other: '#8494a9' };

export default function ConnectionsTab({ investigationId, canContribute }) {
  const qc = useQueryClient();
  const base = `/investigations/${investigationId}`;
  const key = ['graph', investigationId];
  const [sel, setSel] = useState(null);
  const [hovNode, setHovNode] = useState(null);
  const [hovEdge, setHovEdge] = useState(null);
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
  const R = nodes.length <= 4 ? 140 : nodes.length <= 8 ? 175 : 205;
  orderNodes(nodes, edges).forEach((n, i, arr) => {
    const a = (2 * Math.PI * i) / Math.max(arr.length, 1) - Math.PI / 2;
    pos[n.id] = { x: 380 + R * Math.cos(a), y: 250 + R * Math.sin(a), a };
  });
  const focus = hovNode || sel;
  const touches = (e, id) => e.from_entity_id === id || e.to_entity_id === id;
  const near = new Set();
  if (focus) edges.forEach((e) => { if (touches(e, focus)) { near.add(e.from_entity_id); near.add(e.to_entity_id); } });
  const nameOf = (id) => nodes.find((x) => x.id === id)?.name;
  const node = nodes.find((x) => x.id === sel);
  const route = findPath(pf.from, pf.to, edges);
  const onPath = new Set((route || []).map((h) => h.edge.id));
  const weak = (route || []).filter((h) => h.edge.status !== 'evidence_linked').length;
  const rels = edges.filter((e) => e.from_entity_id === sel || e.to_entity_id === sel);

  // Place every relationship label so that none overlaps another label, a node or a node name.
  const boxes = [];
  const hit = (b) => boxes.some((o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
  nodes.forEach((n) => {
    const q = pos[n.id]; if (!q) return;
    const c = Math.cos(q.a), sn = Math.sin(q.a);
    const anchor = c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle';
    const w = short(n.name).length * 6.8 + 4;
    const r = n.id === sel ? 15 : 11;
    const lx = anchor === 'middle' ? q.x - w / 2 : anchor === 'start' ? q.x + r + 9 : q.x - r - 9 - w;
    const ly = anchor === 'middle' ? (sn > 0 ? q.y + r + 5 : q.y - r - 17) : q.y - 8;
    boxes.push({ x: q.x - r - 3, y: q.y - r - 3, w: 2 * r + 6, h: 2 * r + 6 }, { x: lx, y: ly, w, h: 16 });
  });
  const labelAt = {};
  const lblEdges = edges.filter((e) => pos[e.from_entity_id] && pos[e.to_entity_id]);
  const isLit = (e) => onPath.has(e.id) || hovEdge === e.id || (focus && touches(e, focus));
  [...lblEdges].sort((x, y) => Number(isLit(y)) - Number(isLit(x))).forEach((e) => {
    const a = pos[e.from_entity_id], b = pos[e.to_entity_id];
    const w = e.relationship_type.length * 5.9 + 8, h = 15;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    let best = null;
    for (const t of [0.5, 0.4, 0.6, 0.32, 0.68, 0.25, 0.75]) {
      for (const off of [0, 11, -11, 20, -20]) {
        const cx = a.x + dx * t + nx * off, cy = a.y + dy * t + ny * off;
        const bx = { x: cx - w / 2, y: cy - h / 2, w, h };
        if (!hit(bx)) { best = { cx, cy, bx }; break; }
      }
      if (best) break;
    }
    if (!best) { const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; best = { cx, cy, bx: { x: cx - w / 2, y: cy - h / 2, w, h } }; }
    boxes.push(best.bx);
    labelAt[e.id] = best;
  });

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
              <svg viewBox="0 0 760 500" onMouseLeave={() => { setHovNode(null); setHovEdge(null); }}>
                {edges.map((e) => {
                  const a = pos[e.from_entity_id], b = pos[e.to_entity_id];
                  if (!a || !b) return null;
                  const ok = e.status === 'evidence_linked';
                  const lit = onPath.has(e.id) || hovEdge === e.id || (focus && touches(e, focus));
                  const dim = focus && !lit;
                  return (
                    <g key={e.id} opacity={dim ? 0.15 : 1} style={{ transition: 'opacity .15s' }}>
                      {onPath.has(e.id) && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e4dfd0" strokeWidth="7" opacity=".28" strokeLinecap="round" />}
                      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ok ? '#73c9a4' : '#e6b86b'} strokeWidth={lit ? 2.2 : 1.5} strokeDasharray={ok ? undefined : '6 5'} />
                      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="14" onMouseEnter={() => setHovEdge(e.id)} onMouseLeave={() => setHovEdge(null)} />
                    </g>
                  );
                })}
                {lblEdges.map((e) => {
                  const p = labelAt[e.id]; if (!p) return null;
                  const lit = isLit(e);
                  const dim = focus && !lit;
                  return (
                    <text key={`l${e.id}`} x={p.cx} y={p.cy + 3.5} textAnchor="middle" fill={lit ? '#f0c75e' : '#9aa6b6'} fontSize="10.5" stroke="#0f0f12" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" pointerEvents="none" opacity={dim ? 0.2 : 1} style={{ transition: 'opacity .15s' }}>{e.relationship_type}</text>
                  );
                })}
                {nodes.map((n) => {
                  const q = pos[n.id];
                  const c = Math.cos(q.a), sn = Math.sin(q.a);
                  const anchor = c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle';
                  const r = n.id === sel ? 15 : 11;
                  const lx = q.x + (anchor === 'middle' ? 0 : (r + 9) * Math.sign(c));
                  const ly = anchor === 'middle' ? q.y + (sn > 0 ? r + 17 : -(r + 8)) : q.y + 4;
                  const dim = focus && n.id !== focus && !near.has(n.id);
                  return (
                    <g key={n.id} className="gnode" tabIndex={0} opacity={dim ? 0.35 : 1} style={{ transition: 'opacity .15s' }}
                      onClick={() => setSel(n.id)} onKeyDown={(ev) => ev.key === 'Enter' && setSel(n.id)}
                      onMouseEnter={() => setHovNode(n.id)} onMouseLeave={() => setHovNode(null)} onFocus={() => setHovNode(n.id)} onBlur={() => setHovNode(null)}>
                      <title>{n.name}</title>
                      <circle cx={q.x} cy={q.y} r={r + 8} fill="transparent" />
                      <circle cx={q.x} cy={q.y} r={r} fill={COL[n.entity_type] || COL.other} />
                      <text x={lx} y={ly} textAnchor={anchor} fill="#e8eef6" fontSize="12" stroke="#0f0f12" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke">{short(n.name)}</text>
                    </g>
                  );
                })}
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
