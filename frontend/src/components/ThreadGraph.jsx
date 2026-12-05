// Decorative evidence graph. It shows the product's one rule:
// a solid line has evidence attached, a dashed line is only suspected.
const NODES = [
  { id: 'a', x: 92, y: 96, c: '#e4dfd0', t: 'M. Okafor' },
  { id: 'b', x: 262, y: 54, c: '#e6b86b', t: 'Brightwater Holdings' },
  { id: 'c', x: 430, y: 112, c: '#e6b86b', t: 'Larkin Ltd' },
  { id: 'd', x: 168, y: 232, c: '#73c9a4', t: '14 Mar transfer' },
  { id: 'e', x: 352, y: 262, c: '#87aef4', t: 'Dock 9 warehouse' },
  { id: 'f', x: 462, y: 238, c: '#e4dfd0', t: 'J. Ferreira' }
];
const EDGES = [
  ['a', 'b', 'director of', true],
  ['b', 'c', 'owns', false],
  ['a', 'd', 'authorised', true],
  ['d', 'e', 'paid into', true],
  ['c', 'f', 'met', false],
  ['e', 'f', 'leases to', true]
];
const at = (id) => NODES.find((n) => n.id === id);

export default function ThreadGraph({ labels = true, className = '' }) {
  return (
    <svg className={`tg ${className}`} viewBox="0 0 540 320" role="img" aria-label="Example graph: solid lines have evidence attached, dashed lines are suspected links">
      {EDGES.map(([f, t, label, ok], i) => {
        const a = at(f), b = at(t);
        return (
          <g key={i} className={ok ? 'tg-edge tg-solid' : 'tg-edge tg-dash'} style={{ '--i': i }}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} pathLength="1" stroke={ok ? '#73c9a4' : '#e6b86b'} strokeWidth="1.6" strokeDasharray={ok ? undefined : '6 5'} />
            {labels && <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 7} textAnchor="middle" fill="#8a8f98" fontSize="10.5">{label}</text>}
          </g>
        );
      })}
      {NODES.map((n, i) => (
        <g key={n.id} className="tg-node" style={{ '--i': i }}>
          <circle cx={n.x} cy={n.y} r="10" fill={n.c} />
          {labels && <text x={n.x} y={n.y + 26} textAnchor="middle" fill="#ece7db" fontSize="12">{n.t}</text>}
        </g>
      ))}
    </svg>
  );
}
