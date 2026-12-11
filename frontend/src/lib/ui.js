import { useEffect } from 'react';

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const modKey = isMac ? '⌘K' : 'Ctrl K';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · UNDERNET` : 'UNDERNET';
  }, [title]);
}
