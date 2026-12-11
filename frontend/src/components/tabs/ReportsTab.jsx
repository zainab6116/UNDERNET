import Pagination, { usePagination } from '../Pagination';
import Loader from '../Spinner';
import EmptyState from '../EmptyState';
import { IconBadge } from '../IconBadge';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';

export default function ReportsTab({ investigationId, canContribute }) {
  const qc = useQueryClient();
  const base = `/investigations/${investigationId}/reports`;
  const key = ['reports', investigationId];
  const [title, setTitle] = useState('');
  const [open, setOpen] = useState(null);
  const [text, setText] = useState('');
  const [cites, setCites] = useState(null);

  const list = useQuery({ queryKey: key, queryFn: () => api.get(base) });
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const create = useMutation({ mutationFn: (t) => api.post(base, { title: t }), onSuccess: () => { setTitle(''); refresh(); } });
  const save = useMutation({ mutationFn: () => api.patch(`${base}/${open.id}`, { content: text }), onSuccess: refresh });
  const fin = useMutation({ mutationFn: () => api.post(`${base}/${open.id}/finalize`), onSuccess: (d) => { setOpen(d.report); refresh(); } });
  const check = useMutation({
    mutationFn: () => api.post(`/investigations/${investigationId}/citations/resolve`, { text }),
    onSuccess: (d) => setCites(d.citations)
  });

  const pick = async (r) => {
    const d = await api.get(`${base}/${r.id}`);
    setOpen(d.report); setText(d.report.content || ''); setCites(null);
  };
  const locked = open?.status === 'finalized';
  const reports = list.data?.reports || [];

  const pg = usePagination(reports, 8, '');
  return (
    <div className="split">
      <div className="panel">
        <div className="panel-head"><h2>Reports</h2><span className="tag">{reports.length}</span></div>
        {canContribute && (
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); create.mutate(title); }}>
            <input placeholder="New report title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
            <button className="primary" disabled={create.isPending}>Create</button>
          </form>
        )}
        {create.error && <div className="error pad">{create.error.message}</div>}
        {list.isLoading && <Loader />}
        {!list.isLoading && reports.length === 0 && <EmptyState icon="report" title="No reports yet" text="Turn your organised material into a structured report." actionLabel={canContribute ? 'Create a report' : undefined} />}
        <div className="list">
          {pg.slice.map((r) => (
            <div key={r.id} className="row" style={{ cursor: 'pointer' }} onClick={() => pick(r)}>
              <div className="row-lead"><IconBadge name="report" tone={r.status === 'finalized' ? 'ok' : 'warn'} /><div className="row-title">{r.title}</div></div>
              <span className={`stamp ${r.status === 'finalized' ? 'st-ok' : 'st-un'}`}>{r.status === 'finalized' ? 'FINAL' : 'DRAFT'}</span>
            </div>
          ))}
        </div>
        <Pagination pg={pg} />
      </div>

      <div className="panel">
        <div className="panel-head"><h2>{open ? open.title : 'Editor'}</h2></div>
        <div className="pad">
          {!open && <span className="muted">Open a report to edit it. Write [EV-xxxxxxxx] (first 8 characters of an evidence ID) to cite evidence.</span>}
          {open && (
            <>
              <textarea className="report" value={text} onChange={(e) => setText(e.target.value)} readOnly={locked || !canContribute} />
              <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
                <button className="quiet-btn" onClick={() => check.mutate()}>Check citations</button>
                {canContribute && !locked && <button className="primary" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save draft'}</button>}
                {canContribute && !locked && <button className="quiet-btn" disabled={fin.isPending} onClick={() => window.confirm('Finalizing locks this report. Continue?') && fin.mutate()}>Finalize</button>}
              </div>
              {[save, fin, check].map((m, i) => m.error && <div key={i} className="error">{m.error.message}</div>)}
              {cites && cites.length === 0 && <div className="muted small">No [EV-…] citations found in the text.</div>}
              {cites && cites.map((c) => (
                <div key={c.ref} style={{ marginTop: 10 }}>
                  <b>{c.ref}</b>{' '}
                  {c.found ? <><span className="muted">{c.title}</span> <span className={`stamp ${c.review === 'approved' ? 'st-ok' : 'st-un'}`}>{c.review === 'approved' ? 'APPROVED' : 'NOT APPROVED'}</span>
                    <div className="mono">v{c.version ?? '—'} · SHA-256 {c.sha256 || 'no file'}</div></>
                    : <span className="stamp st-bad">NOT FOUND</span>}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
