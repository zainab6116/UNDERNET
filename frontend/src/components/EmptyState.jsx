import { Icon } from './IconBadge';

// Move the user to the first text field of the form on the page ("Add source", "Create organization"...).
export function focusForm() {
  const el = document.querySelector('main form input:not([type=file]):not([type=date]):not([type=checkbox]), main form textarea');
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.focus({ preventScroll: true });
}

export default function EmptyState({ icon = 'dot', tone = 'neutral', title, text, actionLabel }) {
  return (
    <div className="empty-state">
      <span className={`es-ico t-${tone}`}><Icon name={icon} size={22} /></span>
      <div className="es-title">{title}</div>
      {text && <p className="es-text">{text}</p>}
      {actionLabel && <button type="button" className="primary es-btn" onClick={focusForm}>{actionLabel}</button>}
    </div>
  );
}
