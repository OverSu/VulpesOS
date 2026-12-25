// Legacy apps call vibrate() unconditionally, even on desktops without a motor.
if (typeof navigator.vibrate !== 'function')
  Object.defineProperty(navigator, 'vibrate', {value:() => false, configurable:true});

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

// Archived apps use getSelf() for their own manifest, origin and launch URL.
(() => {
  if (navigator.mozApps || !/^user-[a-f0-9]{24}\.localhost$/.test(location.hostname)) return;
  navigator.mozApps = {
    getSelf() {
      const req = new EventTarget();
      req.readyState = 'pending';
      req.addEventListener('success', e => req.onsuccess?.(e));
      req.addEventListener('error', e => req.onerror?.(e));
      const manifestURL = location.origin + '/manifest.webapp';
      fetch(manifestURL).then(response => {
        if (!response.ok) throw new DOMException('Manifest unavailable', 'NotFoundError');
        return response.json();
      }).then(manifest => {
        req.result = {origin:location.origin, manifestURL, manifest};
        req.readyState = 'done';
        req.dispatchEvent(new Event('success'));
      }, error => {
        req.error = error;
        req.readyState = 'done';
        req.dispatchEvent(new Event('error'));
      });
      return req;
    },
  };
})();

// A system file picker gives the app access to the selected file only.
(() => {
  if (window.MozActivity || !/^user-[a-f0-9]{24}\.localhost$/.test(location.hostname)) return;
  window.MozActivity = class MozActivity extends EventTarget {
    constructor({name, data = {}}) {
      super();
      this.readyState = 'pending';
      this.addEventListener('success', e => this.onsuccess?.(e));
      this.addEventListener('error', e => this.onerror?.(e));
      const finish = (result, error) => {
        if (this.readyState !== 'pending') return;
        this.result = result;
        this.error = error;
        this.readyState = 'done';
        this.dispatchEvent(new Event(error ? 'error' : 'success'));
      };
      if (!['pick', 'record'].includes(name) || !navigator.userActivation.isActive) {
        const reason = ['pick', 'record'].includes(name) ? 'NotAllowedError' : 'NotSupportedError';
        queueMicrotask(() => finish(undefined, new DOMException(name, reason)));
        return;
      }
      const input = document.createElement('input');
      input.type = 'file';
      const aliases = {photos:'image/*', videos:'video/*', audio:'audio/*'};
      input.accept = [].concat(data.type || []).filter(t => typeof t === 'string')
        .map(t => Object.hasOwn(aliases, t) ? aliases[t] : t).join(',');
      if (name === 'record') input.setAttribute('capture', 'environment');
      input.hidden = true;
      document.documentElement.append(input);
      const complete = file => {
        input.remove();
        if (file) finish({blob:file, name:file.name, type:file.type}, null);
        else finish(undefined, new DOMException('Selection cancelled', 'AbortError'));
      };
      input.onchange = () => complete(input.files[0]);
      input.oncancel = () => complete(null);
      try { input.click(); } catch (error) {
        input.remove();
        queueMicrotask(() => finish(undefined, error));
      }
    }
  };
})();
