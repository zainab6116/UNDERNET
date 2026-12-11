import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import VersionActions from './VersionActions';
import EvidenceInspector from './EvidenceInspector';

const EMPTY = { title: '', description: '', sourceId: '' };
const fmtSize = (n) => (n == null ? '' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

function Versions({ investigationId, evidence, canContribute }) {
  const queryClient = useQueryClient();
  const base = `/investigations/${investigationId}/evidence/${evidence.id}`;
  const key = ['versions', evidence.id];
  const versions = useQuery({ queryKey: key, queryFn: () => api.get(`${base}/versions`) });
  const upload = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append('file', file);
      return api.upload(`${base}/files`, fd);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key })
  });

  const list = versions.data?.versions || [];
  return (
    <div className="versions">
      {versions.isLoading && <div className="muted small">Loading files…</div>}
      {versions.error && <div className="error">{versions.error.message}</div>}
      {!versions.isLoading && list.length === 0 && <div className="muted small">No files uploaded yet.</div>}
      {list.map((v) => (
        <div key={v.id} className="version-row">
          <span className="tag">v{v.version_number}</span>
          <span className="vname">{v.original_filename}</span>
          <span className="muted small">{fmtSize(v.file_size ?? v.size_bytes)}</span>
          <VersionActions base={base} v={v} />
        </div>
      ))}
      {canContribute && (
        <label className="upload">
          {upload.isPending ? 'Uploading…' : '+ Upload file (new version)'}
          <input
            type="file"
            hidden
            disabled={upload.isPending}
            onChange={(e) => { if (e.target.files[0]) upload.mutate(e.target.files[0]); e.target.value = ''; }}
          />
        </label>
      )}
      {upload.error && <div className="error">{upload.error.message}</div>}
    </div>
  );
}

export default function EvidenceTab({ investigationId, canContribute }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(null);
  const [inspect, setInspect] = useState(null);
  const key = ['evidence', investigationId];

  const evidence = useQuery({ queryKey: key, queryFn: () => api.get(`/investigations/${investigationId}/evidence`) });
  const sources = useQuery({ queryKey: ['sources', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/sources`) });

  const create = useMutation({
    mutationFn: (body) => api.post(`/investigations/${investigationId}/evidence`, body),
    onSuccess: () => { setForm(EMPTY); queryClient.invalidateQueries({ queryKey: key }); }
  });
  const archive = useMutation({
    mutationFn: (id) => api.patch(`/investigations/${investigationId}/evidence/${id}/archive`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key })
  });

  const submit = (e) => {
    e.preventDefault();
    const body = { title: form.title };
    if (form.description) body.description = form.description;
    if (form.sourceId) body.sourceId = form.sourceId;
    create.mutate(body);
  };

  const items = evidence.data?.evidence || [];
  const sourceName = (id) => (sources.data?.sources || []).find((s) => s.id === id)?.title;

  return (
    <>
      {canContribute && (
        <div className="panel">
          <div className="panel-head"><h2>Add evidence</h2></div>
          <form className="form pad" onSubmit={submit}>
            <div className="grid-2">
              <label>Title
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={2} maxLength={300} />
              </label>
              <label>Linked source (optional)
                <select value={form.sourceId} onChange={(e) => setForm({ ...form, sourceId: e.target.value })}>
                  <option value="">— none —</option>
                  {(sources.data?.sources || []).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
              </label>
            </div>
            <label>Description
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={5000} />
            </label>
            {create.error && <div className="error">{create.error.message}</div>}
            <div><button className="primary" disabled={create.isPending}>Add evidence</button></div>
          </form>
        </div>
      )}

      <div className="panel" style={{ marginTop: 17 }}>
        <div className="panel-head"><h2>Evidence library</h2><span className="tag">{items.length}</span></div>
        {evidence.isLoading && <div className="pad skeleton-list" role="status" aria-label="Loading"><i /><i /><i /></div>}
        {evidence.error && <div className="error pad">{evidence.error.message}</div>}
        {archive.error && <div className="error pad">{archive.error.message}</div>}
        {!evidence.isLoading && !evidence.error && items.length === 0 && <div className="pad empty">No evidence yet. Add a record, then attach files to it.</div>}
        <div className="list">
          {items.map((ev) => (
            <div key={ev.id} className="evidence-item">
              <div className="row" style={{ cursor: 'pointer' }} onClick={() => setOpen(open === ev.id ? null : ev.id)}>
                <div style={{ minWidth: 0 }}>
                  <div className="row-title">{ev.title}</div>
                  <div className="row-meta">
                    {ev.description || 'No description'}
                    {ev.source_id && sourceName(ev.source_id) ? ` · Source: ${sourceName(ev.source_id)}` : ''}
                  </div>
                </div>
                <div className="row-actions">
                  <button className="text-link" onClick={(e) => { e.stopPropagation(); setInspect(ev); }}>Inspect</button>
                  {(ev.archived_at || ev.status === 'archived') && <span className="tag">archived</span>}
                  <span className="muted small">{open === ev.id ? '▾' : '▸'}</span>
                </div>
              </div>
              {open === ev.id && (
                <div className="evidence-detail">
                  <Versions investigationId={investigationId} evidence={ev} canContribute={canContribute} />
                  {canContribute && !(ev.archived_at || ev.status === 'archived') && (
                    <button className="text-link" disabled={archive.isPending}
                      onClick={() => window.confirm('Archive this evidence?') && archive.mutate(ev.id)}>
                      Archive evidence
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      {inspect && (
        <EvidenceInspector
          investigationId={investigationId}
          evidence={inspect}
          source={(sources.data?.sources || []).find((x) => x.id === inspect.source_id)}
          onClose={() => setInspect(null)}
        />
      )}
    </>
  );
}
