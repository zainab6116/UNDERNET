// Gold ring spinner. Size is in px.
export function Spinner({ size = 22 }) {
  return <span className="spinner" style={{ '--sz': `${size}px` }} aria-hidden="true" />;
}

// Spinner with a label. `inline` sits in a line of text, `page` fills a content area.
export default function Loader({ label = 'Loading', inline = false, page = false }) {
  return (
    <div className={`loader ${inline ? 'inline' : ''} ${page ? 'page' : ''}`} role="status" aria-live="polite">
      <Spinner size={inline ? 14 : page ? 34 : 26} />
      <span>{label}…</span>
    </div>
  );
}

// First screen while the session is checked: the logo with a ring spinning around it.
export function BootScreen() {
  return (
    <div className="center-screen" role="status" aria-live="polite" aria-label="Loading">
      <div className="boot">
        <span className="boot-ring"><Spinner size={72} /></span>
        <div className="mark">U</div>
      </div>
    </div>
  );
}
