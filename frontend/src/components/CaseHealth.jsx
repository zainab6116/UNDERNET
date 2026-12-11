import CountUp from './CountUp';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

// Each gap is a count of things that still need work. Counts only, no invented score.
const ITEMS = [
  { key: 'relationships', label: 'Links without evidence', tab: 'connections' },
  { key: 'events', label: 'Events without evidence', tab: 'timeline' },
  { key: 'orphans', label: 'Evidence not used anywhere', tab: 'evidence' },
  { key: 'unreviewed', label: 'Evidence not approved', tab: 'reviews' },
  { key: 'noFile', label: 'Evidence with no file', tab: 'evidence' }
];

export default function CaseHealth({ investigationId, onGo }) {
  const { data, isLoading } = useQuery({
    queryKey: ['gaps', investigationId],
    queryFn: () => api.get(`/investigations/${investigationId}/gaps`)
  });
  if (isLoading || !data?.gaps) return null;
  const g = data.gaps;
  const total = g.total ?? 0;

  return (
    <div className="health">
      <div className="health-lead">
        <div className="eyebrow">Case health</div>
        <div className="health-total">{total === 0 ? 'No open gaps' : `${total} open ${total === 1 ? 'gap' : 'gaps'}`}</div>
      </div>
      {ITEMS.map((it) => {
        const n = (g[it.key] || []).length;
        return (
          <button key={it.key} className={`health-item ${n === 0 ? 'ok' : 'warn'}`} onClick={() => onGo(it.tab)} title={`Open ${it.tab}`}>
            <span className="health-n"><CountUp value={n} /></span>
            <span className="health-l">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
