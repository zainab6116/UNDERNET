import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';

const TYPES = ['website', 'document', 'interview', 'dataset', 'other'];
const EMPTY = { title: '', sourceType: 'website', url: '', publisher: '', publishedAt: '', notes: '' };

export default function SourcesTab({ investigationId, canContribute }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const { data, isLoading, error } = useQuery({
    queryKey: ['sources', investigationId],
    queryFn: () => api.get(`/investigations/${investigationId}/sources`)
  });

  const create = useMutation({
    mutationFn: (body) => api.post(`/investigations/${investigationId}/sources`, body),
    onSuccess: () => {
      setForm(EMPTY);
      queryClient.invalidateQueries({ queryKey: ['sources', investigationId] });
    }
  });

  const submit = (e) => {
    e.preventDefault();
    // Only send fields that have a value; backend treats missing as null.
    const body = { title: form.title, sourceType: form.sourceType };
    ['url', 'publisher', 'publishedAt', 'notes'].forEach((k) => {
      if (form[k]) body[k] = form[k];
    });
    create.mutate(body);
  };

  const sources = data?.sources || [];

  return (
    <>
      {canContribute && (
        <div className="panel">
          <div className="panel-head"><h2>Add source</h2></div>
          <form className="form pad" onSubmit={submit}>
            <div className="grid-2">
              <label>Title
                <input value={form.title} onChange={set('title')} required minLength={2} maxLength={300} />
              </label>
              <label>Type
                <select value={form.sourceType} onChange={set('sourceType')}>
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label>URL
                <input type="url" placeholder="https://…" value={form.url} onChange={set('url')} />
              </label>
              <label>Publisher
                <input value={form.publisher} onChange={set('publisher')} maxLength={200} />
              </label>
              <label>Published date
                <input type="date" value={form.publishedAt} onChange={set('publishedAt')} />
              </label>
            </div>
            <label>Notes
              <textarea rows={3} value={form.notes} onChange={set('notes')} maxLength={2000} />
            </label>
            {create.error && <div className="error">{create.error.message}</div>}
            <div><button className="primary" disabled={create.isPending}>Add source</button></div>
          </form>
        </div>
      )}

      <div className="panel" style={{ marginTop: 17 }}>
        <div className="panel-head"><h2>Source registry</h2><span className="tag">{sources.length}</span></div>
        {isLoading && <div className="pad skeleton-list" role="status" aria-label="Loading"><i /><i /><i /></div>}
        {error && <div className="error pad">{error.message}</div>}
        {!isLoading && !error && sources.length === 0 && <div className="pad empty">No sources yet.</div>}
        <div className="list">
          {sources.map((s) => (
            <div key={s.id} className="row">
              <div style={{ minWidth: 0 }}>
                <div className="row-title">
                  {s.url ? <a href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a> : s.title}
                </div>
                <div className="row-meta">
                  {[s.publisher, s.published_at && new Date(s.published_at).toLocaleDateString()]
                    .filter(Boolean).join(' · ') || 'No publisher or date'}
                </div>
                {s.notes && <div className="row-meta">{s.notes}</div>}
              </div>
              <span className="tag">{s.source_type}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
