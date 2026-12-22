import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';

/** true while the media query matches (e.g. '(min-width: 768px)') */
export function useMediaQuery(query) {
  const subscribe = useCallback((cb) => {
    const mq = window.matchMedia(query);
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** Tablet and up: master–detail layouts, rail or sidebar instead of the bottom bar */
export const WIDE_QUERY = '(min-width: 768px)';

/** useState that survives reloads (JSON in localStorage) */
export function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw);
    } catch { /* ignore */ }
    return typeof initial === 'function' ? initial() : initial;
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  }, [key, value]);
  return [value, setValue];
}

/** useState for a plain-string localStorage value limited to `allowed` (keys shared with older code) */
export function useRawSetting(key, allowed, fallback) {
  const [value, setValue] = useState(() => {
    try {
      const v = localStorage.getItem(key);
      return allowed.includes(v) ? v : fallback;
    } catch {
      return fallback;
    }
  });
  const set = useCallback((v) => {
    setValue(v);
    try { localStorage.setItem(key, v); } catch { /* storage unavailable */ }
  }, [key]);
  return [value, set];
}

/* ── PWA install ── */

let deferredPrompt = null;
const installListeners = new Set();
const notify = () => installListeners.forEach(l => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

const isStandalone = () => typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
const isIos = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

/**
 * { installed, canPrompt, ios, install() }
 * canPrompt: Chrome/Edge/Android offered an install prompt.
 * ios: Safari has no prompt — show the "Share → Add to Home Screen" hint instead.
 */
export function useInstall() {
  const snap = useSyncExternalStore(
    (cb) => { installListeners.add(cb); return () => installListeners.delete(cb); },
    () => (deferredPrompt ? 1 : 0),
    () => 0,
  );
  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    notify();
    return outcome === 'accepted';
  }, []);
  return { installed: isStandalone(), canPrompt: snap === 1, ios: isIos() && !isStandalone(), install };
}
