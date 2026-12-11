import Loader from './Spinner';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { api } from '../api/client';

const Chevron = () => (
  <svg className="chev-down" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
);

// Closes a popup on outside click or Escape.
function usePopup() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return { open, setOpen, ref };
}

function OrgMenu({ orgs, loading }) {
  const { open, setOpen, ref } = usePopup();
  return (
    <div className="popwrap" ref={ref}>
      <button className="nav-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Your organizations <Chevron />
      </button>
      {open && (
        <div className="menu menu-left" role="menu">
          {loading && <div className="menu-note"><Loader inline /></div>}
          {!loading && orgs.length === 0 && <div className="menu-note">None yet</div>}
          {orgs.map((o) => (
            <NavLink key={o.id} to={`/organizations/${o.id}`} role="menuitem" className="menu-link" onClick={() => setOpen(false)}>
              <span className="org-dot">{(o.name || '?')[0].toUpperCase()}</span>
              <span className="org-name">{o.name}</span>
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

function UserMenu({ email, onLogout }) {
  const { open, setOpen, ref } = usePopup();
  return (
    <div className="popwrap" ref={ref}>
      <button className="user-btn" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen((o) => !o)}>
        <span className="avatar">{(email || '?')[0].toUpperCase()}</span><Chevron />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head"><span className="muted small">Signed in as</span><b>{email}</b></div>
          <button role="menuitem" onClick={onLogout}>Log out</button>
        </div>
      )}
    </div>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const orgs = useQuery({ queryKey: ['organizations'], queryFn: () => api.get('/organizations') });
  const mine = useQuery({ queryKey: ['reviews-mine'], queryFn: () => api.get('/reviews/mine') });
  const orgList = orgs.data?.organizations || [];
  const waiting = (mine.data?.reviews || []).length;

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-in">
          <Link to="/" className="brand" title="UNDERNET">
            <div className="mark">U</div>
            <strong>UNDERNET</strong>
          </Link>

          <nav className="topnav" aria-label="Primary">
            <NavLink to="/organizations" end className="nav-btn">Organizations</NavLink>
            <OrgMenu orgs={orgList} loading={orgs.isLoading} />
          </nav>

          <div className="topbar-right">
            <span className={`pill ${waiting > 0 ? 'warn' : ''}`} title="Reviews assigned to you">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></svg>
              {waiting === 0 ? 'No reviews waiting' : `${waiting} review${waiting === 1 ? '' : 's'} waiting`}
            </span>
            <UserMenu email={user?.email} onLogout={logout} />
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
