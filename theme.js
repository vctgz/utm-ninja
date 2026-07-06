// Runs before first paint: apply a manually chosen theme so there's no flash.
// With no saved choice, color-scheme + light-dark() follow the system.
(() => {
  try {
    const t = localStorage.getItem('utmninja_theme');
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  } catch (_) { /* ignore */ }
})();
