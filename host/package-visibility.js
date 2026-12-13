// Installed Firefox OS games used the prefixed Page Visibility API.
(() => {
  if (parent === window) return;
  const system = 'http://system.localhost:' + location.port;
  let foreground = false, hidden = true;
  Object.defineProperty(document, 'mozHidden', {get: () => hidden});
  Object.defineProperty(document, 'mozVisibilityState', {get: () => hidden ? 'hidden' : 'visible'});
  function update() {
    const next = !foreground || document.hidden;
    if (next === hidden) return;
    hidden = next;
    document.dispatchEvent(new Event('mozvisibilitychange', {bubbles:true}));
  }
  addEventListener('message', event => {
    if (event.source !== parent || event.origin !== system ||
        event.data?.type !== 'vulpes-app-visibility' || typeof event.data.visible !== 'boolean') return;
    foreground = event.data.visible;
    update();
  });
  document.addEventListener('visibilitychange', update);
  parent.postMessage({type:'vulpes-app-visibility-ready'}, system);
})();
