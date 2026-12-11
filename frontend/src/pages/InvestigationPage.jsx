import Loader from '../components/Spinner';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { modKey, useDocumentTitle } from '../lib/ui';
import CaseHealth from '../components/CaseHealth';
import Breadcrumbs from '../components/Breadcrumbs';
import TabBar from '../components/TabBar';
import CommandBar from '../components/CommandBar';
import OverviewTab from '../components/tabs/OverviewTab';
import SourcesTab from '../components/tabs/SourcesTab';
import EvidenceTab from '../components/tabs/EvidenceTab';
import TimelineTab from '../components/tabs/TimelineTab';
import ConnectionsTab from '../components/tabs/ConnectionsTab';
import ReportsTab from '../components/tabs/ReportsTab';
import ReviewsTab from '../components/tabs/ReviewsTab';
import ThinkTankTab from '../components/tabs/ThinkTankTab';
import MembersTab from '../components/tabs/MembersTab';
import ForensicsTab from '../components/tabs/ForensicsTab';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'sources', label: 'Sources' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'connections', label: 'Connections' },
  { id: 'reports', label: 'Reports' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'thinktank', label: 'Think Tank' },
  { id: 'forensics', label: 'Audit & case file' },
  { id: 'members', label: 'Team' }
];

export default function InvestigationPage() {
  const { investigationId } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview';
  // Tab lives in the URL so links are shareable and Back works.
  const setTab = (id) => setParams(id === 'overview' ? {} : { tab: id }, { replace: false });
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { data, isLoading, error } = useQuery({
    queryKey: ['investigation', investigationId],
    queryFn: () => api.get(`/investigations/${investigationId}`)
  });

  const orgId = data?.investigation?.organization_id;
  const org = useQuery({ queryKey: ['organization', orgId], queryFn: () => api.get(`/organizations/${orgId}`), enabled: !!orgId });

  useDocumentTitle(data?.investigation?.title);

  if (isLoading) {
    return (
      <Loader page label="Loading investigation" />
    );
  }
  if (error) return <div className="error">{error.message}</div>;

  const inv = data.investigation;
  const access = data.access;
  // The backend still enforces permissions; this only hides forms the user can't use.
  const canContribute = access.canContribute !== false && inv.status === 'active';
  const props = { investigationId, canContribute };

  return (
    <>
      <header className="page-head">
        <div>
          <Breadcrumbs items={[
            { label: 'Organizations', to: '/organizations' },
            { label: org.data?.organization?.name || '…', to: `/organizations/${inv.organization_id}` },
            { label: inv.title }
          ]} />
          <h1>{inv.title}</h1>
          <p className="muted">{inv.description || 'No description'}</p>
        </div>
        <div className="head-actions">
          <button className="search-btn" onClick={() => setCmdOpen(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg><span>Search this case</span><kbd>{modKey}</kbd>
          </button>
          <span className={`tag status-${inv.status}`}>{inv.status}</span>
        </div>
      </header>

      <CaseHealth investigationId={investigationId} onGo={setTab} />

      <TabBar tabs={TABS} active={tab} onChange={setTab} />

      <div key={tab} className="tab-panel" role="tabpanel">

      {tab === 'overview' && <OverviewTab investigationId={investigationId} access={access} onGo={setTab} />}
      {tab === 'sources' && <SourcesTab {...props} />}
      {tab === 'evidence' && <EvidenceTab {...props} />}
      {tab === 'timeline' && <TimelineTab {...props} />}
      {tab === 'connections' && <ConnectionsTab {...props} />}
      {tab === 'reports' && <ReportsTab {...props} />}
      {tab === 'reviews' && <ReviewsTab {...props} />}
      {tab === 'thinktank' && <ThinkTankTab {...props} />}
      {tab === 'forensics' && <ForensicsTab investigationId={investigationId} onGo={setTab} />}
      {tab === 'members' && <MembersTab investigationId={investigationId} canEdit={!!access.canEdit} />}

      </div>

      {cmdOpen && <CommandBar investigationId={investigationId} tabs={TABS} onGo={setTab} onClose={() => setCmdOpen(false)} />}
    </>
  );
}
