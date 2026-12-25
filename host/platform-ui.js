// Shared Gaia integration: the host adapter supplies hardware capabilities.
(() => {
  const { call } = VulpesCompat;
  const app = location.hostname.split('.')[0];
  const android = window.VulpesPlatform === 'android';
  const host = android ? 'Android' : 'Linux';
  const capabilities = call('platform.capabilities', {});
  const labels = new Map();
  const fr = () => (document.documentElement.lang || navigator.language).startsWith('fr');
  function text(node, french, english) {
    labels.set(node, [french, english]);
    node.textContent = fr() ? french : english;
    return node;
  }
  function translate() {
    for (const [node, pair] of labels) node.textContent = pair[fr() ? 0 : 1];
  }
  new MutationObserver(translate).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  addEventListener('localized', translate);
  function failure(error) {
    if (error.name === 'AbortError' || error.message === 'AbortError') return;
    const messages = {
      NOT_SUPPORTED: [
        'Cette fonction n’est pas disponible sur cet appareil.',
        'This feature is not available on this device.',
      ],
      PANEL_UNAVAILABLE: [
        'Ce panneau n’est pas installé sur ce bureau.',
        'This settings panel is not installed on this desktop.',
      ],
      NOTIFICATIONS_DENIED: [
        'Autorisez les notifications de Vulpes dans les paramètres du système.',
        'Allow Vulpes notifications in system settings.',
      ],
      MEDIA_TOO_LARGE_32_MIB: [
        'Choisissez un fichier de moins de 32 Mio.',
        'Choose a file smaller than 32 MiB.',
      ],
      PICKER_BUSY: ['Terminez la sélection déjà ouverte.', 'Finish the current selection first.'],
      WIFI_UNAVAILABLE: [
        'Le service Wi-Fi est indisponible. Réessayez dans quelques instants.',
        'Wi-Fi is unavailable. Try again shortly.',
      ],
      WIFI_NETWORK_GONE: [
        'Ce réseau n’est plus visible. Actualisez la liste.',
        'This network is no longer visible. Refresh the list.',
      ],
      WIFI_UNSUPPORTED_SECURITY: [
        'Ce mode de sécurité Wi-Fi n’est pas encore pris en charge.',
        'This Wi-Fi security mode is not supported yet.',
      ],
      WIFI_INVALID_PASSWORD: ['Vérifiez le mot de passe Wi-Fi.', 'Check the Wi-Fi password.'],
      WIFI_CONNECT_FAILED: [
        'Connexion impossible. Vérifiez le mot de passe et la portée du réseau.',
        'Connection failed. Check the password and network range.',
      ],
      WIFI_DISCONNECT_FAILED: ['La déconnexion a échoué.', 'Disconnection failed.'],
      RADIO_UNAVAILABLE: [
        'Le service téléphonique est indisponible. Réessayez dans quelques instants.',
        'The phone service is unavailable. Try again shortly.',
      ],
      RADIO_NOT_REGISTERED: ['Le téléphone n’est pas connecté au réseau mobile.',
        'The phone is not registered on a mobile network.'],
      RADIO_NOT_READY: ['Le modem n’est pas encore prêt. Réessayez dans quelques instants.',
        'The modem is not ready yet. Try again shortly.'],
      RADIO_BUSY: ['Une opération téléphonique est déjà en cours.',
        'A phone operation is already in progress.'],
      RADIO_TIMEOUT: ['Le modem ne répond pas. Attendez le retour du réseau avant de réessayer.',
        'The modem is not responding. Wait for the network to recover before trying again.'],
      RADIO_REQUEST_FAILED: ['Le modem a refusé la demande. Vérifiez la SIM et le réseau mobile.',
        'The modem rejected the request. Check the SIM and mobile network.'],
      INVALID_NUMBER: ['Numéro invalide.', 'Invalid phone number.'],
      INVALID_SMS: ['SMS invalide ou trop long.', 'Invalid or oversized SMS.'],
      MULTIPLE_RECIPIENTS_UNSUPPORTED: [
        'Un seul destinataire est pris en charge dans cette Preview.',
        'This Preview supports one recipient at a time.',
      ],
    };
    const message = messages[error.message]?.[fr() ? 0 : 1] ||
      (fr() ? 'Action impossible : ' : 'Unable to complete: ') + error.message;
    window.VulpesGaiaUI.notice(message);
  }

  const run = async (operation, params = {}) => {
    try { return await call('platform.' + operation, params); }
    catch (error) { failure(error); }
  };
  if (app === 'communications') {
    // All Gaia call entry points use the same authorized host operation.
    let dialing = null;
    window.VulpesPlatformDial = number => {
      if (dialing) return dialing;
      const button = document.getElementById('keypad-callbar-call-action');
      const disabled = button?.disabled;
      if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
      dialing = (async () => {
        try {
          return navigator.mozTelephony ? await navigator.mozTelephony.dial(number) :
            await call('platform.dial', {number});
        } catch (error) {
          failure(error);
          throw error;
        } finally {
          dialing = null;
          if (button) { button.disabled = disabled; button.removeAttribute('aria-busy'); }
        }
      })();
      return dialing;
    };
  }
  function button(id, french, english, action) {
    const b = text(document.createElement('button'), french, english);
    b.id = id;
    b.className = 'vulpes-platform-button';
    b.onclick = async () => {
      b.disabled = true;
      try {
        await action();
      } catch (e) {
        failure(e);
      } finally {
        b.disabled = false;
      }
    };
    return b;
  }
  // The system app owns the call screen so Home or closing the dialer cannot
  // remove the only hang-up control. States always come from the host modem.
  function syncCallHistory() {
    let stopped = false;
    addEventListener('pagehide', () => { stopped = true; }, {once:true});
    const refresh = async () => {
      try {
        const db = window.CallLogDBManager;
        if (db && window.CallLog && (!window.CallLog._initialized || window.CallLog.sticky)) {
          const entries = await call('platform.callHistory', {});
          for (const item of entries) {
            const entry = {date:item.date, duration:item.duration, number:item.number,
              type:item.direction === 'incoming' ? 'incoming':'dialing',
              status:item.direction === 'incoming' && item.connectedAt !== null ? 'connected':null,
              serviceId:0, emergency:false, voicemail:false};
            // An import interrupted after its DB commit must not duplicate a call.
            const exists = await new Promise((resolve, reject) => {
              db._newTxn('readonly', db._dbGroupsStore, (error, txn, store) => {
                if (error) return reject(Error(error));
                const r = store.get(db._getGroupId(entry));
                r.onsuccess = () => resolve(r.result?.calls?.some(c => c.date === entry.date));
                r.onerror = () => reject(r.error);
              });
            });
            if (!exists) await new Promise((resolve, reject) => db.add(entry, group => {
              if (typeof group === 'string') return reject(Error(group));
              if (window.CallLog.sticky) window.CallLog.appendGroup(group);
              resolve();
            }));
            await call('platform.ackCallHistory', {ids:[item.id]});
          }
        }
      } catch (error) { console.warn('Call history:', error.message); }
      if (!stopped) setTimeout(refresh, 1500);
    };
    refresh();
  }
  if (app === 'system') addEventListener('homescreenopened', () => run('systemReady'));
  window.addEventListener('click', event => {
    if (app !== 'communications' || !event.target.closest?.('#keypad-callbar-call-action')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const number = document.getElementById('phone-number-view')?.value;
    if (number) {
      if (window.CallHandler) CallHandler.call(number, 0);
      else window.VulpesPlatformDial(number).catch(() => {});
    }
  }, true);
  async function initialize() {
    const caps = await capabilities;
    // Native calls use Gaia's CallscreenWindow and mozTelephony adapter.
    if (app === 'communications' && location.pathname.startsWith('/dialer') && caps.callControl) syncCallHistory();
    if (app === 'homescreen') {
      // The host can attach Gaia before its first non-zero layout. Retry the
      // icon loader once that size becomes available (desktop, Tundra and APK).
      const watched = new WeakSet();
      const icons = new ResizeObserver((entries) => {
        for (const { target: icon, contentRect } of entries) {
          if (contentRect.width > 0 && icon.size === 0 && typeof icon.refresh === 'function') {
            icon.size = -1;
            icon.refresh();
          }
        }
      });
      const watchIcons = () => {
        for (const icon of document.querySelectorAll('gaia-app-icon')) {
          if (watched.has(icon)) continue;
          watched.add(icon);
          icons.observe(icon);
        }
      };
      new MutationObserver(watchIcons).observe(document.body, { childList: true, subtree: true });
      watchIcons();
      let previous, previousEditing,
        scheduled = false;
      const update = () => {
        scheduled = false;
        const panel = document.querySelector('[aria-hidden="false"] > .scrollable');
        if (!panel || !panel.clientHeight) return;
        const bottom = panel.scrollHeight - panel.clientHeight - panel.scrollTop <= 2;
        const editing = document.body.classList.contains('edit-mode');
        if (bottom === previous && editing === previousEditing) return;
        previous = bottom;
        previousEditing = editing;
        call('desktop.homeScroll', { bottom, editing }).catch(console.error);
      };
      const schedule = () => {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(update);
      };
      document.addEventListener('scroll', schedule, { capture: true, passive: true });
      addEventListener('resize', schedule);
      document.addEventListener('visibilitychange', schedule);
      new MutationObserver(schedule).observe(document.body, {attributes:true, attributeFilter:['class']});
      new MutationObserver(schedule).observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['aria-hidden'],
      });
      const resize = new ResizeObserver(schedule);
      for (const panel of document.querySelectorAll('.scrollable, #apps, #pages'))
        resize.observe(panel);
      schedule();
    }
    if (app === 'system') {
      function ringColor(background) {
        const channels = background.slice(1).match(/../g).map(pair => {
          const s = parseInt(pair, 16) / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        const luminance = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
        // Choose the higher contrast between white and Gaia's grey (#657073).
        return (luminance + .05) ** 2 > 1.05 * (.1566 + .05) ? '#657073' : '#ffffff';
      }
      const packageVisibility = new WeakMap();
      function notifyPackage(frame, force = false) {
        const owner = frame.closest('.appWindow');
        const visible = !!owner?.classList.contains('active') && !frame.hidden && !document.hidden &&
          !document.querySelector('#screen.locked, #screen.cards-view, .attentionWindow.active, #screen.screenoff');
        if (!force && packageVisibility.get(frame) === visible) return;
        packageVisibility.set(frame, visible);
        frame.contentWindow?.postMessage({type:'vulpes-app-visibility', visible}, new URL(frame.src).origin);
      }
      const packages = '.appWindow iframe[src^="http://user-"]';
      addEventListener('message', event => {
        if (event.data?.type !== 'vulpes-app-visibility-ready') return;
        const frame = [...document.querySelectorAll(packages)].find(f => f.contentWindow === event.source);
        if (frame && new URL(frame.src).origin === event.origin) notifyPackage(frame, true);
      });
      document.addEventListener('visibilitychange', () => document.querySelectorAll(packages).forEach(f => notifyPackage(f)));
      let previousBackground, previousTrayCover;
      let bootComplete = false;
      let returningHome = false;
      let previous, previousSplash, previousTray, previousRecents, previousDark, previousApp, previousLockscreen, previousBoot, previousKeyboard;
      // Gaia scrolls toward zero as the drawer opens.
      const trayNearOpen = () => {
        const tray = window.UtilityTray?.motion?.el;
        return !!tray && tray.scrollTopMax > 0 && tray.scrollTop <= tray.scrollTopMax * 0.1;
      };
      const navigation = () => {
        document.querySelectorAll(packages).forEach(f => notifyPackage(f));
        const active = document.querySelector('.appWindow.active');
        if (!bootComplete && active && !document.querySelector('#os-logo, #carrier-logo')) bootComplete = true;
        const bootSplash = !bootComplete;
        const powerMenu = !!document.querySelector('#sleep-menu.visible');
        const home = !powerMenu && !!active?.querySelector('iframe[src*="homescreen.localhost"]') &&
          !document.querySelector('#screen.locked, .attentionWindow.active');
        const lockscreen = !powerMenu && !!document.querySelector('#screen.locked, .lockScreenWindow.active') &&
          !document.querySelector('.attentionWindow.active');
        const powerSplash = !!document.getElementById('poweroff-splash');
        const trayCover = !!document.querySelector('#screen.utility-tray, #screen.utility-tray-in-transition');
        const trayOpen = !powerMenu && !lockscreen && trayNearOpen();
        const frame = active?.querySelector('iframe');
        const appId = powerMenu ? 'power-menu' : frame?.src.match(/^http:\/\/([a-z0-9-]+)\.localhost(?=[:/])/)?.[1] || '';
        // Gaia clears cards-view at the start of the return animation.
        if (document.querySelector('#task-manager.to-home')) returningHome = true;
        else if (active || powerMenu || lockscreen || powerSplash) returningHome = false;
        const recents = !powerMenu && !lockscreen && !powerSplash &&
          (returningHome || !!document.querySelector('#task-manager.active, #screen.cards-view'));
        const dark = document.documentElement.dataset.vulpesTheme === 'dark';
        const keyboardVisible = !!document.querySelector('#vulpes-gaia-keyboard:not([hidden])');
        let background = frame?.dataset.navigationColor || (active?.classList.contains('browser') ? 'transparent' : '#000000');
        if (active?.matches('.appWindow.private') || active?.querySelector(':scope > .chrome.private') ||
            frame?.hasAttribute('mozprivatebrowsing')) background = '#392e54';
        if (home || recents || lockscreen) background = 'transparent';
        if (powerMenu) background = '#4d4d4d';
        const ring = home || recents || lockscreen ? '#ffffff' :
          ringColor(background === 'transparent' ? (dark ? '#18232e' : '#f4f4f4') : background);
        if (background === previousBackground && keyboardVisible === previousKeyboard && bootSplash === previousBoot && lockscreen === previousLockscreen && appId === previousApp && recents === previousRecents && dark === previousDark && home === previous && powerSplash === previousSplash && trayOpen === previousTray && trayCover === previousTrayCover) return;
        previousBackground = background;
        previousKeyboard = keyboardVisible;
        previousBoot = bootSplash;
        previousLockscreen = lockscreen;
        previousApp = appId;
        previousRecents = recents;
        previousDark = dark;
        previousTray = trayOpen;
        previousTrayCover = trayCover;
        previous = home;
        previousSplash = powerSplash;
        call('desktop.navigation', { home, powerSplash, trayOpen, trayCover, recents, dark, appId, lockscreen, bootSplash, keyboardVisible, background, ring }).catch(console.error);
      };
      document.addEventListener('scroll', event => {
        if (event.target.id === 'utility-tray-motion' && trayNearOpen() !== previousTray) navigation();
      }, {capture: true, passive: true});
      new MutationObserver(navigation).observe(document.documentElement, { attributes: true, attributeFilter: ['data-vulpes-theme'] });
      new MutationObserver(navigation).observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['class', 'src', 'hidden', 'data-navigation-color'],
      });
      navigation();
    }
    if (app === 'settings') {
      let osVersion = caps.version;
      addEventListener('vulpes-installed-version', ({detail}) => {
        osVersion = detail;
        const field = document.querySelector('#vulpes-system-info [data-component="vulpes"] small');
        if (field) text(field, osVersion, osVersion);
      });
      const add = () => {
        const about = document.querySelector('#about > div');
        if (about && !document.getElementById('vulpes-system-info')) {
          const list = document.createElement('ul');
          list.id = 'vulpes-system-info';
          const row = (key, french, english, value, englishValue = value) => {
            const item = document.createElement('li');
            item.dataset.component = key;
            item.append(
              text(document.createElement('span'), french, english),
              text(
                document.createElement('small'),
                value || 'Non renseigné',
                englishValue || 'Not specified',
              ),
            );
            list.append(item);
          };
          row('vulpes', 'Vulpes OS', 'Vulpes OS', osVersion);
          row('gaia', 'Gaia', 'Gaia', caps.gaia);
          row('gecko', 'Gecko', 'Gecko', caps.gecko);
          if (caps.platform === 'tundra') row('tundra', 'Tundra', 'Tundra', caps.tundra);
          else row('platform', 'Plateforme', 'Platform', caps.platformName || host);
          row(
            'model',
            'Modèle',
            'Model',
            caps.model || (android ? 'Android' : 'Ordinateur'),
            caps.model || (android ? 'Android' : 'Computer'),
          );
          const adapter = caps.adapter;
          const version =
            adapter?.version && adapter.version + (adapter.device ? '-' + adapter.device : '');
          row(
            'adapter',
            caps.platform === 'tundra' ? 'Adaptation matérielle' : 'Adaptateur Vulpes',
            caps.platform === 'tundra' ? 'Hardware adaptation' : 'Vulpes adapter',
            version,
          );
          // Keep the legacy nodes for Gaia's panel controller, without duplicate rows.
          for (const key of ['deviceinfo.product_model', 'deviceinfo.software']) {
            const old = about.querySelector('[data-name="' + key + '"]')?.closest('li');
            if (old) old.style.display = 'none';
          }
          const brand = about.querySelector('.vulpes-brand');
          if (brand) brand.after(list);
          else about.prepend(list);
        }

      };
      new MutationObserver(add).observe(document.body, { childList: true, subtree: true });
      add();
    }
  }
  const loaded =
    document.readyState === 'loading'
      ? new Promise((resolve) => addEventListener('DOMContentLoaded', resolve, { once: true }))
      : Promise.resolve();
  loaded.then(initialize).catch(failure);
})();

// Legacy Gaia apps live in cross-origin frames. Their manifest-authorized
// notifications use the platform bridge; external browser pages keep Gecko's API.
(() => {
  const { call } = VulpesCompat;
  let permission = 'default';
  const instances = new Map();
  class VulpesNotification extends EventTarget {
    constructor(title, options = {}) {
      super();
      Object.assign(this, {
        title: String(title),
        body: options.body || '',
        tag: options.tag || '',
        data: options.data || null,
      });
      call('platform.notification', {
        operation: 'show',
        title: this.title,
        body: this.body,
        tag: this.tag,
        data: this.data,
        icon: options.icon || '', lang: options.lang || '', dir: options.dir || 'auto',
        silent: options.silent === true,
      }).then(
        (id) => {
          this.id = id;
          instances.set(id, this);
          if (this.closed) this.close();
          else this.emit('show');
        },
        (error) => {
          this.error = error;
          this.emit('error');
        },
      );
    }
    emit(type) {
      const event = new Event(type);
      this.dispatchEvent(event);
      this['on' + type]?.(event);
    }
    close() {
      this.closed = true;
      if (this.id != null)
        call('platform.notification', { operation: 'close', id: this.id })
          .then(() => {
            instances.delete(this.id);
            this.emit('close');
          })
          .catch(console.warn);
    }
    static get permission() {
      return permission;
    }
    static async requestPermission(callback) {
      permission = await call('platform.notification', { operation: 'permission' });
      callback?.(permission);
      return permission;
    }
    static async get(filter = {}) {
      const rows = await call('platform.notification', { operation: 'list' });
      return rows
        .filter((row) => !filter.tag || row.tag === filter.tag)
        .map((row) => {
          if (instances.has(row.id)) return instances.get(row.id);
          const n = new EventTarget();
          Object.setPrototypeOf(n, VulpesNotification.prototype);
          Object.assign(n, row);
          instances.set(row.id, n);
          return n;
        });
    }
  }
  Object.defineProperty(window, 'Notification', { value: VulpesNotification, configurable: true });
  call('apps.self', {})
    .then((app) =>
      app.manifest.permissions?.['desktop-notification']
        ? call('platform.notification', { operation: 'query' })
        : 'denied',
    )
    .then(
      (value) => (permission = value),
      () => {},
    );
  addEventListener('vulpes-service-event', ({ detail }) => {
    if (detail.type === 'notification-close') {
      instances.get(detail.data.id)?.emit('close');instances.delete(detail.data.id);
    }
    if (detail.type === 'notification-click') {
      instances.get(detail.data.id)?.emit('click');
      instances.delete(detail.data.id);
    }
  });
})();

// Keep the catalogue open while Gaia reports the result of a confirmed install.
if (location.hostname === 'system.localhost') {
  const desktopTargets = new Map();
  let pending = Promise.resolve();
  addEventListener('vulpes-service-event', ({detail}) => {
    if (detail.type !== 'marketplace-install') return;
    const {id, name, stage, appId} = detail.data;
    const tag = 'marketplace-install-' + id;
    const fr = /^fr(?:-|$)/i.test(document.documentElement.lang || navigator.language);
    const title = name || 'Marketplace';
    const body = stage === 'installed' ? (fr ? 'Application installée. Appuyez pour ouvrir.' : 'App installed. Tap to open.') :
      stage === 'failed' ? (fr ? 'Échec de l’installation.' : 'Installation failed.') :
      (fr ? 'Installation en cours…' : 'Installing…');
    pending = pending.then(async () => {
      if (['android','tundra'].includes(window.VulpesPlatform)) {
        const method = window.VulpesPlatform === 'android' ? 'android.notification' : 'platform.notification';
        await VulpesCompat.call(method,{operation:'show',tag,title,body,silent:stage==='installing',data:{appId}});
      } else {
        if (stage === 'installed') desktopTargets.set(tag,appId);
        const notice = {id:tag,type:'desktop-notification',title,text:body,timestamp:Date.now(),
          mozbehavior:{nosound:true,novibrate:true,noscreen:true}};
        dispatchEvent(new CustomEvent('mozChromeNotificationEvent',{detail:notice}));
      }
    }).catch(console.warn);
  });
  addEventListener('mozContentNotificationEvent',async ({detail}) => {
    if (!detail.id?.startsWith?.('marketplace-install-')) return;
    if (detail.type === 'desktop-notification-close') desktopTargets.delete(detail.id);
    if (detail.type !== 'desktop-notification-click' || !desktopTargets.has(detail.id)) return;
    const id = desktopTargets.get(detail.id);
    window.NotificationScreen.removeNotification(detail.id);
    try {
      const apps = await VulpesCompat.call('apps.list');
      const target = apps.find(app => app.id === id);
      if (target) await VulpesCompat.call('apps.launch',{manifestURL:target.manifestURL});
    } catch (error) { console.warn(error); }
  });
}

// Route the native tray through Gaia's original toast, lockscreen and sound logic.
if (location.hostname === 'system.localhost' && window.VulpesPlatform === 'tundra') {
  const deliver = detail => dispatchEvent(new CustomEvent('mozChromeNotificationEvent',{detail}));
  addEventListener('vulpes-service-event',({detail})=>{
    if (detail.type==='gaia-notification') deliver(detail.data);
  });
  addEventListener('mozContentNotificationEvent',event=>{
    VulpesCompat.call('platform.notificationEvent',event.detail).catch(console.error);
  });
  const restore = setInterval(async()=>{
    if (!window.NotificationScreen?.container) return;
    clearInterval(restore);
    try {
      for (const row of await VulpesCompat.call('platform.notificationEvent',{type:'resend'}))
        deliver({...row,mozbehavior:{...row.mozbehavior,noscreen:true,nosound:true,novibrate:true}});
    } catch(error) {console.error(error);}
  },500);
}

// Sargo OTA uses the existing Gaia About panel and the native signed-update broker.
(async () => {
  if (window.VulpesPlatform !== 'tundra' || !['settings.localhost','system.localhost'].includes(location.hostname)) return;
  const {call} = VulpesCompat;
  const capabilities = await call('platform.capabilities', {});
  if (capabilities.adapter?.device !== 'sargo') return;
  const labels = {
    idle:['Rechercher une mise à jour','Check for updates'],
    checking:['Recherche en cours…','Checking…'],
    available:['Mise à jour disponible','Update available'],
    'up-to-date':['Vulpes est à jour.','Vulpes is up to date.'],
    unreachable:['Serveur de mises à jour injoignable. Vérifiez la connexion.','Update server unreachable. Check your connection.'],
    downloading:['Téléchargement en cours…','Downloading…'],
    downloaded:['Téléchargement vérifié. Prêt à installer.','Download verified. Ready to install.'],
    interrupted:['Téléchargement interrompu. Vous pouvez recommencer.','Download interrupted. You can try again.'],
    'download-failed':['Échec du téléchargement.','Download failed.'],
    'download-space':['Espace insuffisant pour télécharger la mise à jour.','Not enough space to download the update.'],
    installing:['Installation en cours…','Installing…'],
    pending:['Installation terminée. Redémarrez pour essayer la nouvelle version.','Installation complete. Restart to try the new version.'],
    validating:['Vérification du nouveau système…','Checking the new system…'],
    'wallpaper-installed':['Mise à jour installée. Le fond d’écran a changé.','Update installed. The wallpaper has changed.'],
    'wallpaper-failed':['Impossible d’appliquer le fond d’écran. Réessayez.','Could not apply the wallpaper. Try again.'],
    'demo-installed':['Essai réussi. Le paquet a été écrit et vérifié en RAM.','Trial successful. The package was written and verified in RAM.'],
    installed:['Mise à jour réussie.','Update successful.'],
    'rolled-back':['Version précédente restaurée.','Previous version restored.'],
    'startup-failed':['Le nouveau système n’a pas passé les contrôles de démarrage.','The new system failed its startup checks.'],
    'boot-not-confirmed':['Le démarrage de la nouvelle version n’a pas été confirmé.','The new version did not confirm a successful boot.'],
    'battery-low':['Chargez la batterie à 40 % pour installer.','Charge the battery to 40% to install.'],
    'install-space':['Espace insuffisant pour installer la mise à jour.','Not enough space to install the update.'],
    'install-failed':['Échec de l’installation.','Installation failed.'],
    'invalid-image':['Le fichier téléchargé ne correspond pas à la version signée.','The downloaded image does not match the signed release.'],
    'invalid-signature':['Signature de mise à jour invalide.','Invalid update signature.'],
    'invalid-feed':['Catalogue de mises à jour invalide.','Invalid update catalog.'],
    incompatible:['Version incompatible avec ce système.','Update incompatible with this system.'],
    'incompatible-slot':['Les partitions de secours sont incompatibles.','The fallback partitions are incompatible.'],
    'unsafe-slot':['Installation réservée à un système installé dont le démarrage a été validé.','Installation requires a confirmed on-device boot.'],
    unavailable:['Service OTA indisponible sur ce démarrage.','OTA service unavailable on this boot.'],
    retry:['Opération interrompue. Relancez la recherche.','Operation interrupted. Check again.'],
    check:['Rechercher','Check for updates'], download:['Télécharger','Download'],
    install:['Installer','Install'], cancel:['Interrompre','Cancel download'], reboot:['Redémarrer','Restart']
  };
  const settingsKeys = {
    check:'check-update-now', checking:'checking-for-update', 'up-to-date':'no-updates',
    interrupted:'stopped_download_title', 'download-failed':'download-failed', cancel:'cancel'
  };
  const systemKeys = {
    available:'systemUpdateAvailableInfo', downloading:'download_downloading',
    downloaded:'systemUpdateReady', download:'download', install:'install', reboot:'restart',
    'install-space':'not-enough-space', 'download-space':'not-enough-space'
  };
  // Gaia's notification labels and actions live in System's language packs.
  let packLanguage, pack;
  async function t(key) {
    const lang = document.documentElement.lang || navigator.language;
    const fallback = (labels[key] || labels.unavailable)[lang.startsWith('fr') ? 0 : 1];
    if (location.hostname === 'settings.localhost' && settingsKeys[key]) {
      const id = settingsKeys[key];
      const value = await document.l10n?.formatValue(id).catch(()=>null);
      if (value && value !== id) return value;
    }
    const id = systemKeys[key];
    if (!id) return fallback;
    let value;
    if (location.hostname === 'system.localhost') {
      value = navigator.mozL10n?.get(id);
    } else {
      if (packLanguage !== lang) {
        packLanguage = lang;
        const url = new URL('/locales-obj/index.'+encodeURIComponent(lang)+'.json',location.href);
        url.hostname = 'system.localhost';
        pack = fetch(url).then(response=>response.ok ? response.json() : [])
          .then(rows=>new Map(rows.map(row=>[row.$i,row.$v]))).catch(()=>new Map());
      }
      value = (await pack).get(id);
    }
    // The span is the tray's tap hint. Only the title belongs in this label.
    return typeof value === 'string' && value && value !== id ?
      value.split(/<span\b/i)[0].trim() || fallback : fallback;
  }
  if (location.hostname === 'system.localhost') {
    let followingDownload = false;
    async function followDownload(state) {
      if (followingDownload) return;
      followingDownload = true;
      try {
        let lastPercent;
        while (state.status === 'downloading') {
          const percent = state.bytes ? Math.min(100, Math.floor(100 * (state.received || 0) / state.bytes)) : 0;
          if (percent !== lastPercent) {
            await call('platform.notification', {operation:'show', tag:'vulpes-ota', silent:true,
              title:await t('downloading'), body:percent + ' %', data:{otaProgress:percent}});
            lastPercent = percent;
          }
          await new Promise(resolve=>setTimeout(resolve,750));
          state = await call('ota.request',{action:'status'});
        }
        if (['downloaded','interrupted','download-failed','download-space','invalid-image','retry'].includes(state.status)) {
          await call('platform.notification',{operation:'show', tag:'vulpes-ota', silent:true,
            title:await t(state.status), body:state.version || ''});
        } else {
          const rows = await call('platform.notification',{operation:'list'});
          const stale = rows.find(row=>row.tag === 'vulpes-ota' && row.data?.otaProgress != null);
          if (stale) await call('platform.notification',{operation:'close',id:stale.id});
        }
      } catch (error) { console.warn('OTA download notification',error); }
      finally { followingDownload = false; }
    }
    addEventListener('vulpes-service-event',({detail})=>{
      if (detail.type === 'ota-download') followDownload(detail.data);
    });
    const lastCheck = 'vulpes-ota-last-check';
    let timer, running = false, awaitingCheck = false, interval = 86400;
    async function tick() {
      if (running) return;
      running = true;
      let delay = 60000;
      try {
        let result = await call('ota.request',{action:'status'});
        if (result.status === 'downloading') followDownload(result);
        const now = Date.now();
        const last = Number(localStorage.getItem(lastCheck));
        const remaining = last > now ? 0 : last + interval * 1000 - now;
        async function notify() {
          const key = JSON.stringify([result.status,result.version,result.bootId]);
          const storageKey = result.status === 'available' ? 'vulpes-ota-available' : 'vulpes-ota-notice';
          if (localStorage.getItem(storageKey) === key) return;
          await call('platform.notification',{operation:'show',title:await t(result.status),tag:'vulpes-ota',
            body:[result.version,result.reason && await t(result.reason)].filter(Boolean).join(' · ')});
          localStorage.setItem(storageKey,key);
        }
        if (['installed','rolled-back'].includes(result.status)) await notify();
        if (awaitingCheck && result.status !== 'checking') {
          awaitingCheck = false;
          if (['up-to-date','available'].includes(result.status))
            localStorage.setItem(lastCheck,String(now));
          delay = result.status === 'unreachable' ? 300000 : interval * 1000;
        } else if (result.status === 'checking') {
          awaitingCheck = true;
          delay = 3000;
        } else if (remaining <= 0 || result.status === 'unreachable') {
          result = await call('ota.request',{action:'scheduled-check'});
          awaitingCheck = result.status === 'checking';
          delay = awaitingCheck ? 3000 : 3600000;
        } else {
          delay = remaining;
        }
        if (result.status === 'available') await notify();
        if (result.status === 'validating') delay = 3000;
      } catch (error) { console.warn('OTA schedule',error); }
      finally {
        running = false;
        clearTimeout(timer);
        timer = setTimeout(tick, Math.min(delay,2147483647));
      }
    }
    const changeInterval = value => {
      interval = [86400,604800,2592000].includes(Number(value)) ? Number(value) : 86400;
      clearTimeout(timer);
      timer = setTimeout(tick,5000);
    };
    addEventListener('online',()=>{clearTimeout(timer); tick();});
    navigator.mozSettings.addObserver('app.update.interval',event=>changeInterval(event.settingValue));
    const request = navigator.mozSettings.createLock().get('app.update.interval');
    request.onsuccess = () => changeInterval(request.result['app.update.interval']);
    changeInterval(interval);
    return;
  }
  let timer, generation = 0, opening = false;
  async function openRequestedPanel() {
    if (opening || document.hidden || !document.querySelector('section.current') || !window.require) return;
    opening = true;
    try {
      if (await call('ota.openPanel',{})) {
        const service = await new Promise(resolve=>require(['modules/settings_service'],resolve));
        if (!document.querySelector('#about.current')) await new Promise(resolve=>service.navigate('about',{},resolve));
        const button = document.querySelector('#about .check-update-now');
        button?.scrollIntoView({block:'center'});
        button?.focus({preventScroll:true});
        await render();
      }
    } finally { opening = false; }
  }
  addEventListener('vulpes-service-event',({detail})=>{ if (detail.type === 'ota-panel') openRequestedPanel(); });
  for (const name of ['panelready','visibilitychange']) addEventListener(name,openRequestedPanel,true);
  openRequestedPanel();
  let applyingWallpaper;
  async function applyWallpaper({preset,receipt}) {
    const lock = () => navigator.mozSettings.createLock();
    const marker = 'vulpes.ota.wallpaper-receipt';
    if ((await lock().get(marker))[marker] !== receipt) {
      const url = new URL('/resources/'+encodeURIComponent(preset.file),location.href);
      url.hostname = 'wallpaper.localhost';
      const response = await fetch(url);
      if (!response.ok) throw Error('Wallpaper unavailable');
      const blob = await response.blob();
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));
      if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('') !== preset.sha256)
        throw Error('Wallpaper checksum mismatch');
      await lock().set({'wallpaper.image':blob,[marker]:receipt});
    }
    return call('ota.request',{action:'install'});
  }
  async function render(action='status') {
    const button = document.querySelector('#about .check-update-now');
    if (!button || !document.querySelector('#about.current, #about:target') || document.hidden) return;
    if (action === 'apply-wallpaper') action = 'status';
    const id = ++generation;
    clearTimeout(timer);
    let status;
    try { status = await call('ota.request',{action}); } catch { status = {status:'unavailable'}; }
    if (generation !== id || !document.querySelector('#about.current, #about:target') || document.hidden) return;
    if (status.status === 'wallpaper-ready') {
      applyingWallpaper ||= applyWallpaper(status).finally(()=>{ applyingWallpaper = null; });
      try { status = await applyingWallpaper; } catch { status = {status:'wallpaper-failed'}; }
      if (generation !== id) return;
    }
    if (status.installedVersion)
      dispatchEvent(new CustomEvent('vulpes-installed-version',{detail:status.installedVersion}));
    const row = document.querySelector('#about .update-status.description');
    const message = row?.querySelector('.system-update-status');
    if (!message) return;
    const state = status.status;
    if (status.channel) {
      let select = document.getElementById('vulpes-ota-channel');
      if (!select) {
        const item = document.createElement('li');
        const label = document.createElement('p');
        label.id = 'vulpes-ota-channel-label';
        label.textContent = document.documentElement.lang.startsWith('fr') ? 'Canal de mise à jour' : 'Update channel';
        const field = document.createElement('span');
        field.className = 'button icon icon-dialog';
        select = document.createElement('select');
        select.id = 'vulpes-ota-channel';
        for (const [value, name] of [['stable','Stable'], ['preview','Preview'], ['arctic','Arctic']])
          select.add(new Option(name, value));
        select.setAttribute('aria-labelledby', label.id);
        field.append(select);
        item.append(label, field);
        button.closest('li').before(item);
        select.addEventListener('change', () => {
          select.disabled = true;
          render('channel-' + select.value);
        });
      }
      select.value = status.channel;
      select.disabled = ['checking','downloading','installing','validating','pending','wallpaper-ready'].includes(state);
    }
    const next = ({'wallpaper-failed':'apply-wallpaper',available:'download', interrupted:'download','download-failed':'download','download-space':'download',
      'invalid-image':'download', downloading:'cancel',downloaded:'install','battery-low':'install',
      'install-space':'install','install-failed':'install', pending:'reboot'})[state] || 'check';
    const [label,reason,actionLabel] = await Promise.all([
      t(state), status.reason && t(status.reason), t(next === 'apply-wallpaper' ? 'install' : next)
    ]);
    if (generation !== id) return;
    message.id = 'vulpes-ota-status';
    message.setAttribute('role','status');
    row.classList.toggle('visible',state !== 'idle');
    row.classList.remove('checking');
    message.textContent = [label,status.version,reason,state === 'downloading' && status.bytes &&
      Math.floor(100*(status.received||0)/status.bytes)+' %'].filter(Boolean).join(' ');
    button.removeAttribute('data-l10n-id');
    button.dataset.otaAction = next;
    button.dataset.otaState = state;
    button.textContent = actionLabel;
    button.disabled = ['checking','installing','validating'].includes(state);
    if (['checking','installing','validating','downloading'].includes(state))
      timer = setTimeout(()=>render(),800);
  }
  addEventListener('click', event => {
    const button=event.target.closest?.('#about .check-update-now');
    if (!button) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (button.dataset.otaAction==='reboot') navigator.mozPower.reboot();
    else render(button.dataset.otaAction || 'check');
  },true);
  for(const name of ['panelready','hashchange','visibilitychange','localized'])
    addEventListener(name,()=>render(),true);
  render();
})().catch(console.error);
