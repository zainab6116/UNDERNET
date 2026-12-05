import { useState } from 'react';
import { api } from '../../api/client';

// Download = ask the API for a 60-second signed link, then open it.
// Verify = server re-hashes the stored file and compares with the SHA-256 saved at upload.
export default function VersionActions({ base, v }) {
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');

  const run = async (kind) => {
    setErr(''); setRes(null); setBusy(kind);
    try {
      if (kind === 'dl') {
        const d = await api.get(`${base}/versions/${v.id}/download`);
        window.open(d.download.url, '_blank', 'noopener');
      } else {
        const d = await api.get(`${base}/versions/${v.id}/verify`);
        setRes(d.integrity);
      }
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };

  return (
    <span style={{ display: 'inline-flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
      <button className="text-link" disabled={!!busy} onClick={() => run('dl')}>{busy === 'dl' ? '…' : 'Download'}</button>
      <button className="text-link" disabled={!!busy} onClick={() => run('verify')}>{busy === 'verify' ? 'Checking…' : 'Verify integrity'}</button>
      {res && <span className={`stamp ${res.intact ? 'st-ok' : 'st-bad'}`} title={res.computedHash}>{res.intact ? 'UNCHANGED SINCE UPLOAD' : 'TAMPERED'}</span>}
      {err && <span className="error">{err}</span>}
    </span>
  );
}
