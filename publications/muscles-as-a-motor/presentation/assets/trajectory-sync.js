// Reveal synchroniseert slides/fragments, maar geen inputs in geneste iframes.
// Deel alleen de drie regelaars, binnen dezelfde presentatie (ook receiver-previews).
(() => {
  const controls=['cf','mle','fts'].map(id=>document.getElementById(id));
  let deck=location.pathname;
  try { deck=window.parent.location.pathname; } catch (_) {}
  const key=`muscle-trajectory:${deck}`;
  let channel=null;
  try { channel=new BroadcastChannel(key); } catch (_) {}
  const values=()=>controls.map(input=>Number(input.value));
  function apply(state) {
    if(!Array.isArray(state)||state.length!==controls.length)return;
    if(!state.every((v,i)=>typeof v==='number' && Number.isFinite(v) && v>=Number(controls[i].min) && v<=Number(controls[i].max)))return;
    if(state.every((v,i)=>v===Number(controls[i].value)))return;
    state.forEach((v,i)=>{controls[i].value=v;});
    redraw(); // Niet opnieuw uitzenden: voorkomt feedback tussen vensters.
  }
  function send(message) { if(channel)channel.postMessage(message); }
  function publish() {
    const message={type:'state',values:values()};
    send(message);
    // Fallback voor browsers zonder BroadcastChannel; events gaan alleen naar andere documenten.
    try { localStorage.setItem(key,JSON.stringify(message)); } catch (_) {}
  }
  function receive(message) {
    if(message?.type==='state')apply(message.values);
    // Alleen de echte presentatie beantwoordt een nieuwe preview, niet de andere previews.
    if(message?.type==='request' && window.parent===window.top)send({type:'state',values:values()});
  }
  if(channel)channel.addEventListener('message',event=>receive(event.data));
  window.addEventListener('storage',event=>{
    if(event.key!==key||!event.newValue)return;
    try { receive(JSON.parse(event.newValue)); } catch (_) {}
  });
  controls.forEach(input=>input.addEventListener('input',publish));
  document.getElementById('reset').addEventListener('click',publish);
  // De hoofdpresentatie start met de HTML-defaults; een nieuwe preview neemt haar waarden over.
  if(window.parent!==window.top) {
    try { const saved=JSON.parse(localStorage.getItem(key));if(saved)receive(saved); } catch (_) {}
    send({type:'request'});
  } else publish();
  window.addEventListener('pagehide',()=>{if(channel)channel.close();});
})();
