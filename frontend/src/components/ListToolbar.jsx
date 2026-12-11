// Search box plus filter chips for long lists. filters: [{ id, label, count }]
export default function ListToolbar({ query, onQuery, placeholder, filters = [], active, onFilter }) {
  return (
    <div className="toolbar">
      <label className="search-field">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
        {query && <button type="button" className="clear" onClick={() => onQuery('')} aria-label="Clear search">×</button>}
      </label>
      {filters.length > 1 && (
        <div className="filter-chips" role="group" aria-label="Filter">
          {filters.map((f) => (
            <button type="button" key={f.id} className={`chip ${active === f.id ? 'on' : ''}`} aria-pressed={active === f.id} onClick={() => onFilter(f.id)}>
              {f.label}<span className="chip-n">{f.count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
