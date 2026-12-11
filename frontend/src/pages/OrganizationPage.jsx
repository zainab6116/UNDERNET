import Pagination, { usePagination } from '../components/Pagination';
import Loader from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import Breadcrumbs from '../components/Breadcrumbs';
import CountUp from '../components/CountUp';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDocumentTitle } from '../lib/ui';
import { api } from '../api/client';
import OrgMembers from '../components/OrgMembers';

export default function OrganizationPage() {
  const { orgId } = useParams();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const org = useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => api.get(`/organizations/${orgId}`)
  });

  const invs = useQuery({
    queryKey: ['investigations', orgId],
    queryFn: () => api.get(`/organizations/${orgId}/investigations`)
  });

  const stats = useQuery({
    queryKey: ['org-stats', orgId],
    queryFn: () => api.get(`/organizations/${orgId}/stats`)
  });
  useDocumentTitle(org.data?.organization?.name);
  const st = stats.data?.stats;

  const create = useMutation({
    mutationFn: (body) => api.post(`/organizations/${orgId}/investigations`, body),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['investigations', orgId] });
    }
  });

  const investigations = invs.data?.investigations || [];

  const pg = usePagination(investigations, 8, '');
  return (
    <>
      <header className="page-head">
        <div>
          <Breadcrumbs items={[{ label: 'Organizations', to: '/organizations' }, { label: org.data?.organization?.name || '…' }]} />
          <h1>{org.data?.organization?.name || 'Organization'}</h1>
        </div>
      </header>

      {st && (
        <div className="stats">
          {[
            ['Active investigations', st.active_investigations, `of ${st.total_investigations} total`],
            ['Evidence items', st.evidence, 'across your cases'],
            ['Entities mapped', st.entities, 'people, orgs, places'],
            ['Pending reviews', st.pending_reviews, `${st.my_pending_reviews} assigned to you`]
          ].map(([label, num, foot]) => (
            <div key={label} className="stat">
              <div className="stat-top">{label}</div>
              <div className="stat-num"><CountUp value={num ?? 0} /></div>
              <div className="stat-foot">{foot}</div>
            </div>
          ))}
        </div>
      )}

      <div className="panel">
        <div className="panel-head"><h2>New investigation</h2></div>
        <form
          className="form pad"
          onSubmit={(e) => { e.preventDefault(); create.mutate({ title, description }); }}
        >
          <input placeholder="Investigation title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
          <input placeholder="Description / objective (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          {create.error && <div className="error">{create.error.message}</div>}
          <div><button className="primary" disabled={create.isPending}>Create investigation</button></div>
        </form>
      </div>

      <div className="panel" style={{ marginTop: 17 }}>
        <div className="panel-head"><h2>Investigations</h2></div>
        {invs.isLoading && <Loader />}
        {invs.error && <div className="error pad">{invs.error.message}</div>}
        {!invs.isLoading && !invs.error && investigations.length === 0 && (
          <EmptyState icon="folder" title="No investigations yet" text="Investigations you create or are invited to will appear here." />
        )}
        <div className="list">
          {pg.slice.map((i) => (
            <Link key={i.id} to={`/investigations/${i.id}`} className="row">
              <div>
                <div className="row-title">{i.title}</div>
                <div className="row-meta">{i.description || 'No description'}</div>
              </div>
              <span className={`tag ${i.status === 'active' ? 'active' : ''}`}>{i.status}</span>
            </Link>
          ))}
        </div>
        <Pagination pg={pg} />
      </div>

      <OrgMembers orgId={orgId} myRole={org.data?.organization?.role} />
    </>
  );
}
