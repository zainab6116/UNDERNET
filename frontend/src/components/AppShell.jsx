import { Link, NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { api } from '../api/client';
import { modKey } from '../lib/ui';

const HUES = ['#e4dfd0', '#e6b86b', '#73c9a4', '#87aef4', '#c9a0e6', '#e19a8a'];
const hue = (s = '') => HUES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];

const BuildingIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16" /><path d="M14 10h5a1 1 0 0 1 1 1v10" /><path d="M8 8h2M8 12h2M8 16h2M17 14h1M17 18h1" /><path d="M3 21h18" />
  </svg>
);
const CheckIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="9" />
  </svg>
);

export default function AppShell() {
  const { user, logout } = useAuth();
  const initial = (user?.email || '?')[0].toUpperCase();

  const orgs = useQuery({ queryKey: ['organizations'], queryFn: () => api.get('/organizations') });
  const mine = useQuery({ queryKey: ['reviews-mine'], queryFn: () => api.get('/reviews/mine') });
  const orgList = orgs.data?.organizations || [];
  const waiting = (mine.data?.reviews || []).length;

  return (
    <div className="app">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <div className="mark">U</div>
          <strong>UNDERNET</strong>
        </Link>

        <div className="side-sec">
          <div className="nav-label">Workspace</div>
          <nav className="nav">
            <NavLink to="/organizations" end><BuildingIcon /> All organizations</NavLink>
          </nav>
        </div>

        <div className="side-sec side-orgs">
          <div className="nav-label">Your organizations</div>
          <nav className="nav">
            {orgs.isLoading && <div className="side-note">Loading…</div>}
            {!orgs.isLoading && orgList.length === 0 && <div className="side-note">None yet</div>}
            {orgList.map((o) => (
              <NavLink key={o.id} to={`/organizations/${o.id}`} className="org-link">
                <span className="org-dot" style={{ background: `${hue(o.name)}22`, color: hue(o.name), borderColor: `${hue(o.name)}55` }}>
                  {(o.name || '?')[0].toUpperCase()}
                </span>
                <span className="org-name">{o.name}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="side-card">
            <div className="side-card-row"><CheckIcon /><span>{waiting === 0 ? 'No reviews waiting' : `${waiting} review${waiting === 1 ? '' : 's'} waiting for you`}</span></div>
            <div className="side-card-row dim"><kbd>{modKey}</kbd><span>Search inside a case</span></div>
          </div>
          <div className="profile">
            <div className="avatar">{initial}</div>
            <div className="profile-text">
              <b>{user?.email}</b>
              <button className="text-link" onClick={logout}>Log out</button>
            </div>
          </div>
        </div>
      </aside>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
