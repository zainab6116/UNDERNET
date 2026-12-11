import Pagination, { usePagination } from '../Pagination';
import Loader from '../Spinner';
import EmptyState from '../EmptyState';
import { IconBadge } from '../IconBadge';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';

const when = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

function Thread({ investigationId, id, canContribute }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const key = ['discussion', id];
  const thread = useQuery({ queryKey: key, queryFn: () => api.get(`/investigations/${investigationId}/discussions/${id}`) });
  const reply = useMutation({
    mutationFn: (b) => api.post(`/investigations/${investigationId}/discussions/${id}/posts`, { body: b }),
    onSuccess: () => {
      setBody('');
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: ['discussions', investigationId] });
    }
  });

  if (thread.isLoading) return <Loader />;
  if (thread.error) return <div className="error pad">{thread.error.message}</div>;
  const { discussion, posts } = thread.data;

  return (
    <>
      <div className="panel-head">
        <div><h2>{discussion.title}</h2><p className="muted small">Started by {discussion.created_by_email}</p></div>
      </div>
      <div className="thread">
        {posts.map((p) => (
          <div key={p.id} className="post">
            <div className="avatar">{(p.author_email || '?')[0].toUpperCase()}</div>
            <div className="post-body">
              <div className="post-meta"><b>{p.author_email}</b><span>{when(p.created_at)}</span></div>
              <div className="post-text">{p.body}</div>
            </div>
          </div>
        ))}
      </div>
      {canContribute && (
        <form className="form pad" onSubmit={(e) => { e.preventDefault(); reply.mutate(body); }}>
          <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} required maxLength={5000} placeholder="Add an observation, a question or a lead…" />
          {reply.error && <div className="error">{reply.error.message}</div>}
          <div><button className="primary" disabled={reply.isPending}>Post reply</button></div>
        </form>
      )}
    </>
  );
}

export default function ThinkTankTab({ investigationId, canContribute }) {
  const queryClient = useQueryClient();
  const [openId, setOpenId] = useState(null);
  const [form, setForm] = useState({ title: '', body: '' });
  const [showNew, setShowNew] = useState(false);

  const list = useQuery({ queryKey: ['discussions', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/discussions`) });
  const create = useMutation({
    mutationFn: (b) => api.post(`/investigations/${investigationId}/discussions`, b),
    onSuccess: (res) => {
      setForm({ title: '', body: '' });
      setShowNew(false);
      queryClient.invalidateQueries({ queryKey: ['discussions', investigationId] });
      if (res?.discussion?.id) setOpenId(res.discussion.id);
    }
  });

  const items = list.data?.discussions || [];

  const pg = usePagination(items, 8, '');
  return (
    <div className="split">
      <div className="panel">
        <div className="panel-head">
          <div><h2>Think Tank</h2><p className="muted small">Theories and leads. Not facts until backed by evidence.</p></div>
          {canContribute && <button className="quiet-btn" onClick={() => setShowNew(!showNew)}>{showNew ? 'Cancel' : '+ New topic'}</button>}
        </div>
        {showNew && (
          <form className="form pad" onSubmit={(e) => { e.preventDefault(); create.mutate(form); }}>
            <label>Topic
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={2} maxLength={200} />
            </label>
            <label>Your first message
              <textarea rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required maxLength={5000} />
            </label>
            {create.error && <div className="error">{create.error.message}</div>}
            <div><button className="primary" disabled={create.isPending}>Start discussion</button></div>
          </form>
        )}
        {list.isLoading && <Loader />}
        {list.error && <div className="error pad">{list.error.message}</div>}
        {!list.isLoading && items.length === 0 && <EmptyState icon="chat" tone="info" title="No discussions yet" text="Start one to share a theory with your team." actionLabel={canContribute ? 'Start a discussion' : undefined} />}
        <div className="list">
          {pg.slice.map((d) => (
            <div key={d.id} className={`row topic ${openId === d.id ? 'sel' : ''}`} style={{ cursor: 'pointer' }} onClick={() => setOpenId(d.id)}>
              <div className="row-lead">
                <IconBadge name="chat" tone="info" />
                <div style={{ minWidth: 0 }}>
                  <div className="row-title">{d.title}</div>
                  <div className="row-meta">{d.created_by_email} · last activity {when(d.last_post_at || d.created_at)}</div>
                </div>
              </div>
              <span className="tag">{d.post_count} {d.post_count === 1 ? 'post' : 'posts'}</span>
            </div>
          ))}
        </div>
        <Pagination pg={pg} />
      </div>

      <div className="panel">
        {openId ? <Thread key={openId} investigationId={investigationId} id={openId} canContribute={canContribute} />
          : <div className="pad muted">Pick a topic to read the conversation.</div>}
      </div>
    </div>
  );
}
