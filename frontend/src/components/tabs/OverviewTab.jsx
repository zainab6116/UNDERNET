import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import AiBrief from './AiBrief';

const nice = (s) => String(s).replace(/[._]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.round(m / 60)}h ago`;
  return new Date(d).toLocaleDateString();
};
const GAPS = [
  { key: 'relationships', title: 'Links without evidence', tab: 'connections' },
  { key: 'events', title: 'Events without evidence', tab: 'timeline' },
  { key: 'orphans', title: 'Evidence not used anywhere', tab: 'evidence' },
  { key: 'unreviewed', title: 'Evidence not approved', tab: 'reviews' },
  { key: 'noFile', title: 'Evidence with no file', tab: 'evidence' }
];

export default function OverviewTab({ investigationId, access, onGo }) {
  const activity = useQuery({ queryKey: ['activity', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/activity?limit=15`) });
  const gaps = useQuery({ queryKey: ['gaps', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/gaps`) });

  const g = gaps.data?.gaps || {};
  const groups = GAPS.filter((x) => (g[x.key] || []).length > 0);
  const rows = activity.data?.activity || [];

  return (
    <div className="content-grid">
      <div className="panel">
        <div className="panel-head"><div><h2>Recent activity</h2><p className="muted small">A traceable record of what changed</p></div></div>
        {activity.isLoading && <div className="pad skeleton-list" role="status" aria-label="Loading"><i /><i /><i /></div>}
        {activity.error && <div className="error pad">{activity.error.message}</div>}
        {!activity.isLoading && rows.length === 0 && <div className="pad empty">No activity yet.</div>}
        <div className="list">
          {rows.map((a, i) => (
            <div key={i} className="row">
              <div>
                <div className="row-title">{nice(a.event_type)}</div>
                <div className="row-meta">{a.actor_label}{a.details?.title ? ` · ${a.details.title}` : ''}</div>
              </div>
              <span className="muted small">{ago(a.created_at)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="right-col">
        <AiBrief investigationId={investigationId} />
        <div className="panel">
          <div className="panel-head"><div><h2>Gaps to close</h2><p className="muted small">Click a gap to go fix it</p></div>
            {gaps.data && <span className="tag">{g.total ?? 0}</span>}</div>
          {gaps.isLoading && <div className="pad muted">Analysing…</div>}
          {gaps.data && groups.length === 0 && <div className="pad muted">Nothing flagged right now.</div>}
          <div className="pad">
            {groups.map((x) => (
              <div key={x.key} className="gap-group">
                <div className="eyebrow">{x.title} · {g[x.key].length}</div>
                {g[x.key].slice(0, 5).map((it) => (
                  <button key={it.id} className="gap-item gap-btn" onClick={() => onGo(x.tab)}>{it.label || it.title}</button>
                ))}
                {g[x.key].length > 5 && <div className="muted small">+{g[x.key].length - 5} more</div>}
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><h2>Your access</h2></div>
          <div className="pad muted">Org role: <b>{access.orgRole}</b><br />Investigation role: <b>{access.investigationRole || 'none (org admin)'}</b></div>
        </div>
      </div>
    </div>
  );
}
