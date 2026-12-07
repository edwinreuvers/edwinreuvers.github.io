// Alleen het actieve traject-iframe mag de presentatie de focus teruggeven.
window.addEventListener('message', event => {
  if (event.data?.type !== 'trajectory-navigation') return;
  const frame = document.querySelector('#instellingen .trajectory-frame');
  if (!frame || event.source !== frame.contentWindow ||
      !window.Reveal || !Reveal.getCurrentSlide()?.contains(frame)) return;
  const code = event.data.keyCode;
  if (code !== null && ![34, 33, 27].includes(code)) return;
  document.activeElement?.blur();
  window.focus();
  document.body.tabIndex = -1;
  document.body.focus({preventScroll: true});
  if (code !== null) Reveal.triggerKey(code);
});
