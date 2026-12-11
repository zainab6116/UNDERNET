import Pagination, { usePagination } from '../Pagination';
import Loader from '../Spinner';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';

const ROLES = ['investigator', 'reviewer', 'viewer'];
const ROLE_HELP = {
  lead: 'Runs the investigation',
  investigator: 'Adds sources, evidence, events',
  reviewer: 'Approves or rejects items',
  viewer: 'Read only'
};

export default function MembersTab({ investigationId, canEdit }) {
  const queryClient = useQueryClient();
  const key = ['members', investigationId];
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('investigator');
  const base = `/investigations/${investigationId}/members`;

  const members = useQuery({ queryKey: key, queryFn: () => api.get(base) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const add = useMutation({
    mutationFn: (body) => api.post(base, body),
    onSuccess: () => { setEmail(''); refresh(); }
  });
  const change = useMutation({
    mutationFn: ({ userId, role }) => api.patch(`${base}/${userId}`, { role }),
    onSuccess: refresh
  });
  const remove = useMutation({
    mutationFn: (userId) => api.del(`${base}/${userId}`),
    onSuccess: refresh
  });

  const list = members.data?.members || [];
  const err = add.error || change.error || remove.error;

  const pg = usePagination(list, 10, '');
  return (
    <div className="split">
      <div className="panel">
        <div className="panel-head"><h2>Team on this investigation</h2><span className="tag">{list.length}</span></div>
        {members.isLoading && <Loader />}
        {members.error && <div className="error pad">{members.error.message}</div>}
        {err && <div className="error pad">{err.message}</div>}
        <div className="list">
          {pg.slice.map((m) => (
            <div key={m.user_id} className="row">
              <div className="member">
                <div className="avatar">{(m.email || '?')[0].toUpperCase()}</div>
                <div style={{ minWidth: 0 }}>
                  <div className="row-title">{m.email}</div>
                  <div className="row-meta">{ROLE_HELP[m.role]}{m.is_external ? ' · external' : ''}</div>
                </div>
              </div>
              <div className="row-actions">
                {canEdit && m.role !== 'lead' ? (
                  <>
                    <select className="mini-select" value={m.role} onChange={(e) => change.mutate({ userId: m.user_id, role: e.target.value })}>
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <button className="text-link danger" onClick={() => window.confirm(`Remove ${m.email}?`) && remove.mutate(m.user_id)}>Remove</button>
                  </>
                ) : (
                  <span className={`tag ${m.role === 'lead' ? 'active' : ''}`}>{m.role}</span>
                )}
              </div>
            </div>
          ))}
        </div>
        <Pagination pg={pg} />
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Add a team member</h2></div>
        {canEdit ? (
          <form className="form pad" onSubmit={(e) => { e.preventDefault(); add.mutate({ email, role }); }}>
            <label>Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" />
            </label>
            <label>Role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {ROLES.map((r) => <option key={r} value={r}>{r} — {ROLE_HELP[r]}</option>)}
              </select>
            </label>
            <div className="hint">The person must already be a member of your organization.</div>
            <div><button className="primary" disabled={add.isPending}>Add member</button></div>
          </form>
        ) : (
          <div className="pad muted">Only the lead or an organization admin can manage the team.</div>
        )}
      </div>
    </div>
  );
}
