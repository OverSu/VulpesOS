// Adapt archived apps' Web Geolocation calls to the Sargo foreground GNSS reader.
(() => {
  const request = navigator.vulpesPackageLocation;
  if (!request || !navigator.geolocation) return;
  const clients = new Map();
  let nextId = 0, running = false, timer;
  function clear(id) {
    clearTimeout(clients.get(id)?.deadline);
    clients.delete(id);
    if (!clients.size) {
      clearTimeout(timer);
      request('Cancel').catch(() => {});
    }
  }
  function armTimeout(id, client) {
    clearTimeout(client.deadline);
    if (!Number.isFinite(client.timeout)) return;
    client.deadline = setTimeout(() => {
      if (!client.watch) clear(id);
      client.timedOut = true;
      client.fail?.({code:3,message:'timeout',PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2,TIMEOUT:3});
    }, client.timeout);
  }
  async function poll() {
    if (running || !clients.size || document.mozHidden) return;
    running = true;
    const batch = [...clients];
    let fix;
    try {
      const permission = await request('Permission');
      if (permission?.state === 'inactive') fix = permission;
      else if (permission !== true) fix = {state:'denied'};
      else if (!document.mozHidden && clients.size) {
        for (const [id, client] of batch) {
          if (clients.has(id)) { client.timedOut = false; armTimeout(id, client); }
        }
        const precise = batch.some(([id, client]) => clients.has(id) && client.precise);
        fix = await request(precise ? 'Read' : 'ReadApproximate');
      } else fix = {state:'cancelled'};
    } catch { fix = {state:'unavailable'}; }
    running = false;
    for (const [id, client] of batch) {
      clearTimeout(client.deadline);
      if (!clients.has(id) || document.mozHidden || ['cancelled','inactive'].includes(fix.state)) continue;
      if (client.timedOut && fix.state !== 'ok') continue;
      if (!client.watch || fix.state === 'denied') clients.delete(id);
      if (fix.state === 'ok') {
        const {latitude,longitude,accuracy,altitude = null} = fix;
        queueMicrotask(() => client.ok({timestamp:fix.timestamp ?? Date.now(),coords:{latitude,longitude,accuracy,altitude,
          altitudeAccuracy:null,heading:null,speed:null}}));
      } else {
        const code = fix.state === 'denied' ? 1 : fix.state === 'timeout' ? 3 : 2;
        queueMicrotask(() => client.fail?.({code,message:fix.state,PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2,TIMEOUT:3}));
      }
    }
    if (clients.size && !document.mozHidden) timer = setTimeout(poll, 3000);
  }
  function add(ok,fail,watch,options) {
    if (typeof ok !== 'function') throw new TypeError('Expected a position callback');
    const id = ++nextId;
    clients.set(id,{ok,fail,watch,precise:Boolean(options?.enableHighAccuracy),timeout:Math.max(0,Number(options?.timeout ?? Infinity))});
    clearTimeout(timer);
    poll();
    return id;
  }
  Object.assign(navigator.geolocation,{
    watchPosition(ok,fail,options) { return add(ok,fail,true,options); },
    getCurrentPosition(ok,fail,options) { add(ok,fail,false,options); },
    clearWatch:clear,
  });
  document.addEventListener('mozvisibilitychange', () => {
    if (document.mozHidden) {
      for (const client of clients.values()) clearTimeout(client.deadline);
      request('Cancel').catch(() => {});
    }
    else poll();
  });
  addEventListener('pagehide', () => { clients.clear(); clearTimeout(timer); request('Cancel').catch(()=>{}); });
})();

// Satellite reception remains useful while GpsCoordinates is waiting for its first position.
if (globalThis.location?.hostname === 'user-56dc127d453e26c5ad0f7047.localhost') {
  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('ion-header-bar, .bar-header');
    if (!header || !navigator.vulpesPackageLocation) return;
    const fr = navigator.language.startsWith('fr');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'button button-clear';
    toggle.style.cssText = 'position:absolute;right:4px;z-index:2';
    toggle.textContent = 'Satellites';
    header.append(toggle);
    const panel = document.createElement('section');
    panel.style.cssText = 'position:absolute;inset:44px 0 0;background:white;color:#222;z-index:3;overflow:auto;padding:16px';
    panel.hidden = true;
    header.parentNode.append(panel);
    let timer, generation = 0;
    async function refresh(seq) {
      if (panel.hidden || document.mozHidden || seq !== generation) return;
      let info;
      try { info = await navigator.vulpesPackageLocation('Satellites'); } catch {}
      if (seq !== generation || panel.hidden || document.mozHidden) return;
      panel.replaceChildren();
      function line(tag, text) {
        const el = document.createElement(tag);
        el.textContent = text;
        panel.append(el);
        return el;
      }
      if (info?.state === 'ok') {
        line('h3', fr ? 'Réception satellite' : 'Satellite reception');
        line('p', (fr ? 'Utilisés pour la position : ' : 'Used for position: ') + (info.used ?? '—'));
        const names = {GP:'GPS', GL:'GLONASS', GA:'Galileo', GB:'BeiDou', BD:'BeiDou', GN:fr?'Multi-constellation':'Multi-GNSS', GQ:'QZSS', GI:'NavIC'};
        for (const group of info.groups) {
          const measured = group.satellites.filter(sat => sat.signal > 0).length;
          line('h4', (names[group.talker] || group.talker) + ' · ' + group.count + (fr?' annoncés':' reported'));
          line('p', measured + (fr?' avec signal':' with signal'));
          for (const sat of group.satellites) {
            const row = line('div', '#' + sat.id + '　' + (sat.signal > 0 ? sat.signal + ' dB-Hz' : (fr?'Signal non mesuré':'No measured signal')));
            if (sat.signal > 0) {
              const meter = document.createElement('meter');
              meter.min = 0;
              meter.max = 65;
              meter.value = sat.signal;
              meter.setAttribute('aria-label', 'C/N₀');
              row.append(' ', meter);
            }
          }
        }
      } else {
        const messages = {denied:fr?'Autorise la localisation pour voir les satellites.':'Allow location access to see satellites.',
          unsupported:fr?'Données satellite indisponibles sur cet appareil.':'Satellite data unavailable on this device.'};
        line('p', messages[info?.state] || (fr?'En attente des mesures du récepteur…':'Waiting for receiver measurements…'));
      }
      timer = setTimeout(() => refresh(seq), 1500);
    }
    function update() {
      clearTimeout(timer);
      refresh(++generation);
    }
    toggle.onclick = () => {
      panel.hidden = !panel.hidden;
      toggle.textContent = panel.hidden ? 'Satellites' : (fr?'Coordonnées':'Coordinates');
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
      update();
    };
    document.addEventListener('mozvisibilitychange', update);
    addEventListener('pagehide', () => { ++generation; clearTimeout(timer); });
  });
}
