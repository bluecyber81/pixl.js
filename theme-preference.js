// Runs synchronously in the head so the application and teleported panels share the first paint.
(function (browser) {
  'use strict';
  const key = 'allmiibo.theme';
  const root = browser.document.documentElement;
  const scheme = browser.matchMedia?.('(prefers-color-scheme: dark)');
  const listeners = new Set();
  const isMode = value => value === 'light' || value === 'dark' || value === 'system';

  function readMode() {
    try {
      const saved = browser.localStorage.getItem(key);
      if (isMode(saved)) return saved;
    } catch { /* Private sessions can still choose a theme for this tab. */ }
    return 'system';
  }

  let mode = readMode();
  function apply() {
    const theme = mode === 'system' ? (scheme?.matches ? 'dark' : 'light') : mode;
    if (root.dataset.theme === theme && root.dataset.themePreference === mode) return;
    root.dataset.theme = theme;
    root.dataset.themePreference = mode;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    for (const listener of listeners) listener(mode);
  }

  function setMode(value) {
    if (!isMode(value)) return false;
    mode = value;
    try { browser.localStorage.setItem(key, mode); } catch { /* Preserve the in-memory choice. */ }
    apply();
    return true;
  }

  apply();
  if (scheme?.addEventListener) scheme.addEventListener('change', apply);
  else scheme?.addListener?.(apply);
  browser.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    mode = readMode();
    apply();
  });
  browser.AllmiiboTheme = Object.freeze({
    getMode: () => mode,
    setMode,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  });
})(window);
