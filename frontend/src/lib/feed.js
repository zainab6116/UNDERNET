export const nice = (s) => {
  const t = String(s).replace(/[._]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.round(m / 60)}h ago`;
  return new Date(d).toLocaleDateString();
};

// Colour and icon follow what happened, so lists can be skimmed.
const KINDS = [
  [/remov|delet|archiv|reject|revok/, 'bad', 'minus'],
  [/add|creat|upload|invit|join|link/, 'ok', 'plus'],
  [/approv|final|review|verif/, 'ok', 'check'],
  [/updat|edit|chang|renam|move/, 'info', 'edit']
];
export const kindOf = (t) => {
  const k = KINDS.find(([re]) => re.test(String(t).toLowerCase()));
  return k ? { tone: k[1], icon: k[2] } : { tone: 'neutral', icon: 'dot' };
};
