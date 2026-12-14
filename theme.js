(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'portfolio-theme';
  let override;
  function read() {
    try {
      const value = localStorage.getItem(key);
      override = ['light', 'dark'].includes(value) ? value : null;
    } catch { /* Keep the current tab usable with blocked storage. */ }
  }
  function apply() {
    const dark = override ? override === 'dark' : system.matches;
    const changed = root.classList.contains('night') !== dark;
    root.classList.toggle('night', dark);
    const button = document.querySelector('button.theme');
    if (button) {
      const target = dark ? 'light' : 'dark';
      button.setAttribute('aria-label', 'Switch to ' + target + ' theme');
      button.title = (override ? 'Custom theme' : 'Following system') + ' · Switch to ' + target;
      button.querySelector('span').textContent = dark ? 'Light' : 'Dark';
    }
    if (changed) window.dispatchEvent(new Event('themechange'));
  }
  function sync() { read(); apply(); }
  sync();
  system.addEventListener('change', apply);
  window.addEventListener('storage', e => { if (!e.key || e.key === key) sync(); });
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelector('button.theme').addEventListener('click', () => {
      const next = root.classList.contains('night') ? 'light' : 'dark';
      // Choosing the current system colour restores automatic switching.
      override = (next === 'dark') === system.matches ? null : next;
      try {
        if (override) localStorage.setItem(key, override);
        else localStorage.removeItem(key);
      } catch {}
      apply();
    });
  });
})();
