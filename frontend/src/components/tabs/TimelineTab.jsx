import Pagination, { usePagination } from '../Pagination';
import Loader from '../Spinner';
import EmptyState from '../EmptyState';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import EvidencePicker from './EvidencePicker';

const EMPTY = { title: '', description: '', occurredAt: '', dateIsApproximate: false, evidenceIds: [] };

export default function TimelineTab({ investigationId, canContribute }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const key = ['timeline', investigationId];
  const base = `/investigations/${investigationId}/timeline`;

  const { data, isLoading, error } = useQuery({ queryKey: key, queryFn: () => api.get(base) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const create = useMutation({ mutationFn: (body) => api.post(base, body), onSuccess: () => { setForm(EMPTY); refresh(); } });
  const remove = useMutation({ mutationFn: (id) => api.del(`${base}/${id}`), onSuccess: refresh });

  const submit = (e) => {
    e.preventDefault();
    const body = { title: form.title, occurredAt: form.occurredAt, dateIsApproximate: form.dateIsApproximate };
    if (form.description) body.description = form.description;
    if (form.evidenceIds.length) body.evidenceIds = form.evidenceIds;
    create.mutate(body);
  };

  const events = [...(data?.events || [])].sort((a, b) => new Date(a.occurred_at) - new Date(b.occurred_at));

  const pg = usePagination(events, 10, '');
  return (
    <>
      {canContribute && (
        <div className="panel">
          <div className="panel-head"><h2>Add event</h2></div>
          <form className="form pad" onSubmit={submit}>
            <div className="grid-2">
              <label>Title
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={2} maxLength={300} />
              </label>
              <label>Date
                <input type="date" value={form.occurredAt} onChange={(e) => setForm({ ...form, occurredAt: e.target.value })} required />
              </label>
            </div>
            <label>Description
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={3000} />
            </label>
            <label className="check">
              <input type="checkbox" checked={form.dateIsApproximate} onChange={(e) => setForm({ ...form, dateIsApproximate: e.target.checked })} />
              Date is approximate
            </label>
            <EvidencePicker investigationId={investigationId} value={form.evidenceIds} onChange={(ids) => setForm({ ...form, evidenceIds: ids })} />
            {create.error && <div className="error">{create.error.message}</div>}
            <div><button className="primary" disabled={create.isPending}>Add event</button></div>
          </form>
        </div>
      )}

      <div className="panel" style={{ marginTop: 17 }}>
        <div className="panel-head">
          <div><h2>Timeline</h2><p className="muted small">Every event should cite its evidence · dashed dot = approximate date</p></div>
          <span className="tag">{events.length}</span>
        </div>
        <div className="pad">
          {isLoading && <Loader />}
          {error && <div className="error">{error.message}</div>}
          {remove.error && <div className="error">{remove.error.message}</div>}
          {!isLoading && !error && events.length === 0 && <EmptyState icon="clock" title="No events yet" text="Place events in order and cite evidence for each one." actionLabel={canContribute ? 'Add an event' : undefined} />}
          <div className="spine">
            {pg.slice.map((ev) => (
              <div key={ev.id} className={`ev ${ev.date_is_approximate ? 'approx' : ''}`}>
                <span className="dt">{new Date(ev.occurred_at).toLocaleDateString()}{ev.date_is_approximate ? ' ~' : ''}</span>
                <div className="row-title">{ev.title}</div>
                {ev.description && <div className="row-meta">{ev.description}</div>}
                <div style={{ marginTop: 8 }}>
                  {ev.evidence?.length > 0
                    ? ev.evidence.map((x) => <span key={x.id} className="chip on">{x.title}</span>)
                    : <span className="stamp st-un">NO EVIDENCE CITED</span>}
                </div>
                {canContribute && (
                  <button className="text-link danger" disabled={remove.isPending}
                    onClick={() => window.confirm('Delete this event?') && remove.mutate(ev.id)}>Delete</button>
                )}
              </div>
            ))}
          </div>
          <Pagination pg={pg} />
        </div>
      </div>
    </>
  );
}
