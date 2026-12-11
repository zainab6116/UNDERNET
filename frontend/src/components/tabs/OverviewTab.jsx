import Pagination, { usePagination } from '../Pagination';
import Loader from '../Spinner';
import EmptyState from '../EmptyState';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import AiBrief from './AiBrief';
import ActivityFeed from '../ActivityFeed';

const GAPS = [
  { key: 'relationships', title: 'Links without evidence', tab: 'connections' },
  { key: 'events', title: 'Events without evidence', tab: 'timeline' },
  { key: 'orphans', title: 'Evidence not used anywhere', tab: 'evidence' },
  { key: 'unreviewed', title: 'Evidence not approved', tab: 'reviews' },
  { key: 'noFile', title: 'Evidence with no file', tab: 'evidence' }
];

export default function OverviewTab({ investigationId, access, onGo }) {
  const activity = useQuery({ queryKey: ['activity', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/activity?limit=50`) });
  const gaps = useQuery({ queryKey: ['gaps', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/gaps`) });

  const g = gaps.data?.gaps || {};
  const groups = GAPS.filter((x) => (g[x.key] || []).length > 0);
  const rows = activity.data?.activity || [];

  const pg = usePagination(rows, 6);
  return (
    <div className="content-grid">
      <div className="panel">
        <div className="panel-head"><div><h2>Recent activity</h2><p className="muted small">A traceable record of what changed</p></div></div>
        {activity.isLoading && <Loader />}
        {activity.error && <div className="error pad">{activity.error.message}</div>}
        {!activity.isLoading && rows.length === 0 && <EmptyState icon="clock" title="No activity yet" text="Changes to this case, like new sources or evidence, will appear here as they happen." />}
        <ActivityFeed rows={pg.slice} />
        <Pagination pg={pg} />
      </div>

      <div className="right-col">
        <AiBrief investigationId={investigationId} />
        <div className="panel">
          <div className="panel-head"><div><h2>Gaps to close</h2><p className="muted small">Click a gap to go fix it</p></div>
            {gaps.data && <span className="tag">{g.total ?? 0}</span>}</div>
          {gaps.isLoading && <Loader label="Analysing" />}
          {gaps.data && groups.length === 0 && <EmptyState icon="check" tone="ok" title="All clear" text="Nothing is flagged right now." />}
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
