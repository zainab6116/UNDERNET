import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import CaseHealth from '../components/CaseHealth';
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
  const [tab, setTab] = useState('overview');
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

  if (isLoading) return <div className="muted">Loading…</div>;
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
          <div className="breadcrumb">
            <Link to={`/organizations/${inv.organization_id}`}>← Back to organization</Link>
          </div>
          <h1>{inv.title}</h1>
          <p className="muted">{inv.description || 'No description'}</p>
        </div>
        <div className="head-actions">
          <button className="search-btn" onClick={() => setCmdOpen(true)}>
            <span>Search or jump to…</span><kbd>Ctrl K</kbd>
          </button>
          <span className={`tag ${inv.status === 'active' ? 'active' : ''}`}>{inv.status}</span>
        </div>
      </header>

      <CaseHealth investigationId={investigationId} onGo={setTab} />

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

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

      {cmdOpen && <CommandBar investigationId={investigationId} tabs={TABS} onGo={setTab} onClose={() => setCmdOpen(false)} />}
    </>
  );
}
