import Pagination, { usePagination } from '../components/Pagination';
import Loader from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDocumentTitle } from '../lib/ui';
import { api } from '../api/client';

export default function OrganizationsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => api.get('/organizations')
  });
  useDocumentTitle('Organizations');

  const create = useMutation({
    mutationFn: (orgName) => api.post('/organizations', { name: orgName }),
    onSuccess: () => {
      setName('');
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
    }
  });

  const orgs = data?.organizations || [];

  const pg = usePagination(orgs, 8, '');
  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">Workspace</div>
          <h1>Organizations</h1>
          <p className="muted">Each organization has its own private investigations and team.</p>
        </div>
      </header>

      <div className="panel">
        <div className="panel-head"><h2>Create organization</h2></div>
        <form
          className="inline-form"
          onSubmit={(e) => { e.preventDefault(); create.mutate(name); }}
        >
          <input placeholder="Organization name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={100} />
          <button className="primary" disabled={create.isPending}>Create</button>
        </form>
        {create.error && <div className="error pad">{create.error.message}</div>}
      </div>

      <div className="panel" style={{ marginTop: 17 }}>
        <div className="panel-head"><h2>Your organizations</h2></div>
        {isLoading && <Loader />}
        {error && <div className="error pad">{error.message}</div>}
        {!isLoading && !error && orgs.length === 0 && (
          <EmptyState icon="building" title="No organizations yet" text="Each organization has its own private investigations and team." actionLabel="Create your first organization" />
        )}
        <div className="list">
          {pg.slice.map((o) => (
            <Link key={o.id} to={`/organizations/${o.id}`} className="row">
              <div>
                <div className="row-title">{o.name}</div>
                <div className="row-meta">Created {new Date(o.created_at).toLocaleDateString()}</div>
              </div>
              <span className="tag">{o.role}</span>
            </Link>
          ))}
        </div>
        <Pagination pg={pg} />
      </div>
    </>
  );
}
