// Geef na muis-/touchbediening de toetsen terug aan de presentatie.
// Tab + pijltjes blijven beschikbaar voor toetsenbordbediening van de sliders.
(() => {
  if (window.parent === window) return;
  const send = keyCode => window.parent.postMessage({
    type: 'trajectory-navigation', keyCode
  }, '*');
  document.addEventListener('pointerup', event => {
    if (event.button !== 0) return;
    // Wacht ook de click/default-focusactie af (onder andere de resetknop).
    setTimeout(() => {
      document.activeElement?.blur();
      send(null);
    }, 0);
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const keys = {PageDown: 34, PageUp: 33, Escape: 27};
    if (!(event.key in keys)) return;
    event.preventDefault();
    document.activeElement?.blur();
    send(keys[event.key]);
  });
})();
