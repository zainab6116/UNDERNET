import { useEffect, useRef, useState } from 'react';

// Counts from the previous value to the new one. Jumps straight there for reduced-motion users.
export default function CountUp({ value, ms = 800 }) {
  const n = Number(value) || 0;
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(n); prev.current = n; return undefined; }
    const from = prev.current;
    const t0 = performance.now();
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(from + (n - from) * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick); else prev.current = n;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n, ms]);
  return <>{v}</>;
}
