import { useSyncExternalStore } from 'react';

// Hash routing: #/path?query. Works under the GitHub Pages subpath and offline,
// and gives the phone's Back button real history entries.

function parse() {
  const raw = (typeof window !== 'undefined' ? window.location.hash : '').replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { path: '/' + parts.join('/'), parts, query: new URLSearchParams(qs), raw };
}

let current = parse();
const listeners = new Set();

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    current = parse();
    listeners.forEach(l => l());
  });
}

function subscribe(l) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useRoute() {
  return useSyncExternalStore(subscribe, () => current);
}

/** Go to a route like "/lesson/21". `replace` swaps the history entry instead of adding one. */
export function navigate(to, { replace = false } = {}) {
  const hash = '#' + (to.startsWith('/') ? to : '/' + to);
  if (window.location.hash === hash) return;
  if (replace) {
    window.history.replaceState(null, '', hash);
    current = parse();
    listeners.forEach(l => l());
  } else {
    window.location.hash = hash;
  }
}

/** href for <a> elements */
export const href = (to) => '#' + (to.startsWith('/') ? to : '/' + to);

/** Build "/study/quiz?s=21,20&from=/lesson/21" */
export function studyPath(mode, scopeKeys, from) {
  const q = new URLSearchParams();
  q.set('s', scopeKeys.join(','));
  if (from) q.set('from', from);
  return `/study/${mode}?${q.toString()}`;
}
