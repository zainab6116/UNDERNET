import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

// Toggle chips for citing evidence. value = array of evidence IDs.
export default function EvidencePicker({ investigationId, value, onChange }) {
  const { data } = useQuery({
    queryKey: ['evidence', investigationId],
    queryFn: () => api.get(`/investigations/${investigationId}/evidence`)
  });
  const items = (data?.evidence || []).filter((e) => e.status !== 'archived');

  if (!items.length) return <div className="muted small">No evidence yet. Add some in the Evidence tab to cite it here.</div>;

  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 8 }}>Cite evidence ({value.length} selected)</div>
      {items.map((e) => (
        <button type="button" key={e.id} role="checkbox" aria-checked={value.includes(e.id)}
          className={`chip ${value.includes(e.id) ? 'on' : ''}`} onClick={() => toggle(e.id)}>
          {e.title}
        </button>
      ))}
    </div>
  );
}
