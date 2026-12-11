import Pagination, { usePagination } from '../Pagination';
import Loader from '../Spinner';
import EmptyState from '../EmptyState';
import { IconBadge } from '../IconBadge';

const R_ICON = { approved: ['check', 'ok'], rejected: ['x', 'bad'], pending: ['clock', 'warn'] };
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';

const TARGETS = [
  { type: 'evidence', label: 'Evidence', path: 'evidence', key: 'evidence' },
  { type: 'report', label: 'Report', path: 'reports', key: 'reports' },
  { type: 'timeline_event', label: 'Timeline event', path: 'timeline', key: 'events' }
];
const STAMP = { pending: 'st-un', approved: 'st-ok', rejected: 'st-bad' };
const LABEL = { pending: 'PENDING', approved: 'APPROVED', rejected: 'REJECTED' };

function Decision({ investigationId, review }) {
  const queryClient = useQueryClient();
  const [comments, setComments] = useState('');
  const decide = useMutation({
    mutationFn: (status) =>
      api.post(`/investigations/${investigationId}/reviews/${review.id}/decision`, { status, comments }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', investigationId] });
      queryClient.invalidateQueries({ queryKey: ['reviews-mine'] });
    }
  });
  return (
    <div className="form" style={{ marginTop: 10 }}>
      <label>Your comments (required if you reject)
        <textarea rows={2} value={comments} onChange={(e) => setComments(e.target.value)} maxLength={2000} />
      </label>
      {decide.error && <div className="error">{decide.error.message}</div>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="primary" disabled={decide.isPending} onClick={() => decide.mutate('approved')}>Approve</button>
        <button className="quiet-btn" disabled={decide.isPending} onClick={() => decide.mutate('rejected')}>Reject</button>
      </div>
    </div>
  );
}

export default function ReviewsTab({ investigationId, canContribute }) {
  const queryClient = useQueryClient();
  const [targetType, setTargetType] = useState('evidence');
  const [targetId, setTargetId] = useState('');
  const [reviewerId, setReviewerId] = useState('');
  const target = TARGETS.find((t) => t.type === targetType);

  const reviews = useQuery({ queryKey: ['reviews', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/reviews`) });
  const mine = useQuery({ queryKey: ['reviews-mine'], queryFn: () => api.get('/reviews/mine') });
  const members = useQuery({ queryKey: ['members', investigationId], queryFn: () => api.get(`/investigations/${investigationId}/members`) });
  const targets = useQuery({
    queryKey: ['review-targets', investigationId, targetType],
    queryFn: () => api.get(`/investigations/${investigationId}/${target.path}`)
  });

  const request = useMutation({
    mutationFn: (body) => api.post(`/investigations/${investigationId}/reviews`, body),
    onSuccess: () => { setTargetId(''); queryClient.invalidateQueries({ queryKey: ['reviews', investigationId] }); }
  });

  const myIds = new Set((mine.data?.reviews || []).map((r) => r.id));
  const reviewers = (members.data?.members || []).filter((m) => m.role === 'reviewer');
  const options = targets.data?.[target.key] || [];
  const nameOf = (id) => {
    const o = options.find((x) => x.id === id);
    return o?.title || id?.slice(0, 8);
  };
  const list = reviews.data?.reviews || [];

  const pg = usePagination(list, 10, '');
  return (
    <>
      {canContribute && (
        <div className="panel">
          <div className="panel-head"><h2>Request a review</h2></div>
          <form className="form pad" onSubmit={(e) => { e.preventDefault(); request.mutate({ targetType, targetId, reviewerId }); }}>
            <div className="grid-2">
              <label>What to review
                <select value={targetType} onChange={(e) => { setTargetType(e.target.value); setTargetId(''); }}>
                  {TARGETS.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
                </select>
              </label>
              <label>Item
                <select value={targetId} onChange={(e) => setTargetId(e.target.value)} required>
                  <option value="">Choose…</option>
                  {options.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
                </select>
              </label>
              <label>Reviewer
                <select value={reviewerId} onChange={(e) => setReviewerId(e.target.value)} required>
                  <option value="">Choose…</option>
                  {reviewers.map((m) => <option key={m.user_id} value={m.user_id}>{m.email}</option>)}
                </select>
              </label>
            </div>
            {reviewers.length === 0 && !members.isLoading && (
              <div className="muted small">No reviewers yet. Add a member with the reviewer role first.</div>
            )}
            {request.error && <div className="error">{request.error.message}</div>}
            <div><button className="primary" disabled={request.isPending}>Request review</button></div>
          </form>
        </div>
      )}

      <div className="panel" style={{ marginTop: 17 }}>
        <div className="panel-head"><h2>Review record</h2><span className="tag">{list.length}</span></div>
        {reviews.isLoading && <Loader />}
        {reviews.error && <div className="error pad">{reviews.error.message}</div>}
        {!reviews.isLoading && list.length === 0 && <EmptyState icon="check" tone="ok" title="No reviews yet" text="An approved review is a recorded human decision, not proof." />}
        <div className="list">
          {pg.slice.map((r) => (
            <div key={r.id} className="evidence-item" style={{ padding: '12px 18px' }}>
              <div className="row" style={{ padding: 0 }}>
                <div className="row-lead">
                <IconBadge name={(R_ICON[r.status] || ['dot', 'neutral'])[0]} tone={(R_ICON[r.status] || ['dot', 'neutral'])[1]} />
                <div style={{ minWidth: 0 }}>
                  <div className="row-title">{r.target_type.replace('_', ' ')}: {r.target_type === target.type ? nameOf(r.target_id) : r.target_id.slice(0, 8)}</div>
                  <div className="row-meta">Reviewer: {r.reviewer_email}{r.reviewed_at ? ` · ${new Date(r.reviewed_at).toLocaleDateString()}` : ''}</div>
                  {r.comments && <div className="row-meta">“{r.comments}”</div>}
                </div>
                </div>
                <span className={`stamp ${STAMP[r.status]}`}>{LABEL[r.status]}</span>
              </div>
              {r.status === 'pending' && myIds.has(r.id) && <Decision investigationId={investigationId} review={r} />}
            </div>
          ))}
        </div>
        <Pagination pg={pg} />
      </div>
    </>
  );
}
