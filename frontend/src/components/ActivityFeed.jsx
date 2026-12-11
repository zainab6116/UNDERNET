import { IconBadge } from './IconBadge';
import { ago, kindOf, nice } from '../lib/feed';

export default function ActivityFeed({ rows, fmt = ago }) {
  return (
    <ol className="feed">
      {rows.map((a, i) => {
        const { tone, icon } = kindOf(a.event_type);
        return (
          <li key={i} className="feed-item" style={{ '--i': i }}>
            <IconBadge name={icon} tone={tone} />
            <div className="feed-body">
              <div className="feed-title">{nice(a.event_type)}</div>
              <div className="feed-meta">{a.actor_label}{a.details?.title ? ` · ${a.details.title}` : ''}</div>
            </div>
            <time className="feed-time" dateTime={a.created_at} title={new Date(a.created_at).toLocaleString()}>{fmt(a.created_at)}</time>
          </li>
        );
      })}
    </ol>
  );
}
