import { useLayoutEffect, useRef, useState } from 'react';

// 24x24 stroke icons, one per section
export const TAB_ICONS = {
  overview: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  sources: <><path d="M4 5c0-1.1 3.6-2 8-2s8 .9 8 2-3.6 2-8 2-8-.9-8-2Z" /><path d="M4 5v7c0 1.1 3.6 2 8 2s8-.9 8-2V5" /><path d="M4 12v7c0 1.1 3.6 2 8 2s8-.9 8-2v-7" /></>,
  evidence: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>,
  timeline: <><path d="M12 3v18" /><circle cx="12" cy="7" r="2" /><circle cx="12" cy="17" r="2" /><path d="M14 7h6M4 17h6" /></>,
  connections: <><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="8" r="2.5" /><circle cx="9" cy="18" r="2.5" /><path d="m8.2 7 7.6.7M7 8.3l1.3 7.3M16.7 10.2l-6 6" /></>,
  reports: <><path d="M5 21V8M12 21V3M19 21v-9" /></>,
  reviews: <><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></>,
  thinktank: <><path d="M21 12a8 8 0 0 1-11.7 7L4 20l1.1-4.3A8 8 0 1 1 21 12Z" /></>,
  forensics: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2M11 8v3l2 1.5" /></>,
  members: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.4c1.8.8 3 2.6 3 5.6" /></>
};

export default function TabBar({ tabs, active, onChange }) {
  const wrap = useRef(null);
  const [ind, setInd] = useState(null);

  // Slide the gradient pill under whichever tab is active.
  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector('[aria-selected="true"]');
      if (el) setInd({ x: el.offsetLeft, w: el.offsetWidth });
      el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [active, tabs]);

  return (
    <div className="tabs-wrap">
      <div className="tabs" role="tablist" aria-label="Investigation sections" ref={wrap}>
        {ind && <span className="tab-ind" style={{ width: ind.w, transform: `translateX(${ind.x}px)` }} />}
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={active === t.id} className={active === t.id ? 'active' : ''} onClick={() => onChange(t.id)}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TAB_ICONS[t.id]}</svg>
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
