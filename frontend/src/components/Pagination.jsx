import { useEffect, useState } from 'react';

// Client-side paging. Pass resetKey (e.g. search text + filter) to jump back to page 1 when it changes.
export function usePagination(items, size = 10, resetKey = '') {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, pages);

  useEffect(() => { setPage(1); }, [resetKey]);
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);

  return { slice: items.slice((current - 1) * size, current * size), page: current, setPage, pages, total: items.length, size };
}

// 1 … 4 5 6 … 12
function windowOf(page, pages) {
  const keep = new Set([1, pages, page - 1, page, page + 1]);
  const out = [];
  let last = 0;
  [...keep].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b).forEach((n) => {
    if (n - last > 1) out.push('gap-' + n);
    out.push(n);
    last = n;
  });
  return out;
}

const Arrow = ({ dir }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dir === 'prev' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} /></svg>
);

export default function Pagination({ pg }) {
  const { page, pages, total, size, setPage } = pg;
  if (total <= size) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);

  return (
    <nav className="pager" aria-label="Pagination">
      <span className="pager-info">Showing <b>{from}–{to}</b> of <b>{total}</b></span>
      <div className="pager-btns">
        <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><Arrow dir="prev" /></button>
        {windowOf(page, pages).map((n) => (typeof n === 'string'
          ? <span key={n} className="pager-gap" aria-hidden="true">…</span>
          : <button type="button" key={n} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => setPage(n)}>{n}</button>))}
        <button type="button" disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Next page"><Arrow dir="next" /></button>
      </div>
    </nav>
  );
}
