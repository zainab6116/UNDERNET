import Pagination, { usePagination } from '../Pagination';
import Loader from '../Spinner';
import EmptyState from '../EmptyState';
import ListToolbar from '../ListToolbar';
import { IconBadge } from '../IconBadge';

const srcIcon = (t = '') => /web|url|site|online|social/i.test(t) ? 'globe' : /person|witness|interview|human/i.test(t) ? 'person' : /doc|report|pdf|paper|record|filing/i.test(t) ? 'doc' : /data|database/i.test(t) ? 'db' : 'link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';

const TYPES = ['website', 'document', 'interview', 'dataset', 'other'];
const EMPTY = { title: '', sourceType: 'website', url: '', publisher: '', publishedAt: '', notes: '' };

export default function SourcesTab({ investigationId, canContribute }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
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
  const types = [...new Set(sources.map((s) => s.source_type).filter(Boolean))];
  const needle = q.trim().toLowerCase();
  const shown = sources.filter((s) => (type === 'all' || s.source_type === type)
    && (!needle || [s.title, s.publisher, s.notes, s.url].filter(Boolean).join(' ').toLowerCase().includes(needle)));

  const pg = usePagination(shown, 10, `${q}|${type}`);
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
        {isLoading && <Loader />}
        {error && <div className="error pad">{error.message}</div>}
        {!isLoading && !error && sources.length === 0 && <EmptyState icon="db" tone="info" title="No sources yet" text="Record where your information came from, so every claim can be traced back to it." actionLabel={canContribute ? 'Add a source' : undefined} />}
        {sources.length > 0 && (
          <ListToolbar query={q} onQuery={setQ} placeholder="Search sources" active={type} onFilter={setType}
            filters={[{ id: 'all', label: 'All', count: sources.length }, ...types.map((t) => ({ id: t, label: t, count: sources.filter((s) => s.source_type === t).length }))]} />
        )}
        {sources.length > 0 && shown.length === 0 && <EmptyState icon="search" title="No matches" text="Try a different search or filter." />}
        <div className="list">
          {pg.slice.map((s) => (
            <div key={s.id} className="row">
              <div className="row-lead">
                <IconBadge name={srcIcon(s.source_type)} tone="info" />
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
              </div>
              <span className="tag">{s.source_type}</span>
            </div>
          ))}
        </div>
        <Pagination pg={pg} />
      </div>
    </>
  );
}
