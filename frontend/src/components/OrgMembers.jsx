import Loader from './Spinner';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

const ADD_ROLES = ['member', 'admin'];
const HELP = {
  owner: 'Owns the organization',
  admin: 'Manages members and every case',
  member: 'Sees only the cases they are added to'
};

// Organization-level team. Only the owner or an admin can add people.
// The person must already have an UNDERNET account (they sign up first).
export default function OrgMembers({ orgId, myRole }) {
  const queryClient = useQueryClient();
  const base = `/organizations/${orgId}/members`;
  const key = ['org-members', orgId];
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');

  const canManage = ['owner', 'admin'].includes(myRole);
  const isOwner = myRole === 'owner';

  const members = useQuery({ queryKey: key, queryFn: () => api.get(base), enabled: canManage });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const add = useMutation({
    mutationFn: (body) => api.post(base, body),
    onSuccess: () => { setEmail(''); refresh(); }
  });
  const change = useMutation({
    mutationFn: ({ userId, role }) => api.patch(`${base}/${userId}/role`, { role }),
    onSuccess: refresh
  });
  const remove = useMutation({
    mutationFn: (userId) => api.del(`${base}/${userId}`),
    onSuccess: refresh
  });

  if (!canManage) return null;

  const list = (members.data?.members || []).filter((m) => m.status === 'active');
  const err = add.error || change.error || remove.error;

  return (
    <div className="split" style={{ marginTop: 17 }}>
      <div className="panel">
        <div className="panel-head"><h2>Organization team</h2><span className="tag">{list.length}</span></div>
        {members.isLoading && <Loader />}
        {members.error && <div className="error pad">{members.error.message}</div>}
        {err && <div className="error pad">{err.message}</div>}
        <div className="list">
          {list.map((m) => {
            const protectedRow = m.role === 'owner' || (!isOwner && m.role !== 'member');
            return (
              <div key={m.user_id} className="row">
                <div className="member">
                  <div className="avatar">{(m.email || '?')[0].toUpperCase()}</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="row-title">{m.full_name || m.email}</div>
                    <div className="row-meta">{m.email} · {HELP[m.role]}</div>
                  </div>
                </div>
                <div className="row-actions">
                  {isOwner && m.role !== 'owner' && (
                    <select className="mini-select" value={m.role}
                      onChange={(e) => change.mutate({ userId: m.user_id, role: e.target.value })}>
                      {ADD_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  )}
                  {!isOwner && <span className="tag">{m.role}</span>}
                  {isOwner && m.role === 'owner' && <span className="tag active">owner</span>}
                  {!protectedRow && (
                    <button className="text-link"
                      onClick={() => window.confirm(`Remove ${m.email} from the organization?`) && remove.mutate(m.user_id)}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Add to the organization</h2></div>
        <form className="form pad" onSubmit={(e) => { e.preventDefault(); add.mutate({ email, role }); }}>
          <label>Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" />
          </label>
          <label>Role
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {ADD_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <p className="muted small">They must sign up first. To give them access to a case, add them in that case's Members tab.</p>
          {add.error && <div className="error">{add.error.message}</div>}
          <div><button className="primary" disabled={add.isPending}>{add.isPending ? 'Adding…' : 'Add member'}</button></div>
        </form>
      </div>
    </div>
  );
}
