import { Link } from 'react-router-dom';

const Sep = () => (
  <svg className="crumb-sep" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
);
const Home = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17" /><path d="M15 9h4a1 1 0 0 1 1 1v11M3 21h18M9 7h2M9 11h2M9 15h2" />
  </svg>
);

// items: [{ label, to? }]. The last item is the current page.
export default function Breadcrumbs({ items }) {
  return (
    <nav className="crumb-trail breadcrumb" aria-label="Breadcrumb">
      <ol>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${i}-${it.label}`}>
              {i > 0 && <Sep />}
              {last || !it.to
                ? <span className="crumb cur" aria-current={last ? 'page' : undefined} title={it.label}>{it.label}</span>
                : <Link className="crumb" to={it.to}>{i === 0 && <Home />}{it.label}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
