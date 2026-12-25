// Restore Gaia views without claiming unavailable host APIs are implemented.
(() => {
  const app = location.hostname.split('.')[0];
  const fr = () => (document.documentElement.lang || navigator.language).startsWith('fr');
  const label = (a, b) => fr() ? a : b;
  const labels = new Map();
  function localize(node, french, english, attribute) {
    labels.set(node, {french, english, attribute});
    translate();
  }
  function translate() {
    for (const [node, entry] of labels) {
      const value = label(entry.french, entry.english);
      if (entry.attribute) {
        if (node.getAttribute(entry.attribute) !== value) node.setAttribute(entry.attribute, value);
      } else if (node.textContent !== value) node.textContent = value;
    }
  }
  addEventListener('localized', translate);
  new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});

  function notice(message) {
    document.getElementById('vulpes-gaia-notice')?.remove();
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = '/shared/style/confirm.css';
    if (!document.querySelector('link[href="/shared/style/confirm.css"]')) document.head.append(link);
    // Original Gaia confirmation building block and stylesheet.
    const form = document.createElement('form');
    form.id = 'vulpes-gaia-notice';
    form.setAttribute('role', 'dialog'); form.dataset.type = 'confirm';
    form.setAttribute('aria-modal', 'true');
    const section = document.createElement('section'), p = document.createElement('p');
    p.textContent = message; section.append(p);
    const menu = document.createElement('menu'), close = document.createElement('button');
    close.type = 'submit'; close.textContent = label('Fermer', 'Close');
    menu.append(close); form.append(section, menu);
    const previous = document.activeElement;
    form.onsubmit = event => { event.preventDefault(); form.remove(); previous?.focus(); };
    form.onkeydown = event => { if (event.key === 'Escape') { event.preventDefault(); form.requestSubmit(); } };
    document.body.append(form); close.focus();
  }
  const unavailable = () => label('Cette fonction n’est pas encore disponible sur cette plateforme.',
    'This feature is not available on this platform yet.');
  window.VulpesGaiaUI = {notice};
  async function ready() {
    if (['desktop', 'tundra'].includes(window.VulpesPlatform)) {
      const openWeb = url => new MozActivity({name:'view', data:{type:'url', url}});
      // Some Gaia panels open a legal or help link directly from a button.
      const nativeOpen = window.open;
      window.open = function(url, target, ...rest) {
        if (typeof url === 'string' && navigator.userActivation.isActive) {
          let link;
          try { link = new URL(url, location.href); } catch {}
          if (link && /^https?:$/.test(link.protocol) && link.hostname !== 'localhost' &&
              !link.hostname.endsWith('.localhost') && (!target || target === '_blank')) {
            openWeb(link.href);
            return null;
          }
        }
        return nativeOpen.call(this, url, target, ...rest);
      };
      window.addEventListener('click', event => {
        if (!event.isTrusted || event.defaultPrevented || event.button !== 0) return;
        const link = event.composedPath().find(node => node.matches?.('a[href],area[href]'));
        if (!link || link.hasAttribute('download') || !/^https?:$/.test(link.protocol)) return;
        if (link.hostname === 'localhost' || link.hostname.endsWith('.localhost')) return;
        event.preventDefault();
        openWeb(link.href);
      });
    }
    if (app === 'system') {
      if (window.VulpesPlatform === 'tundra') {
        let session = null;
        const fingerprint = (action, params = {}) =>
          VulpesCompat.call('platform.fingerprint', {action, ...params});
        const locked = () => window.lockScreen?.locked && window.Service?.query('locked');
        function setFingerprintControl(active) {
          const panel = document.getElementById('lockscreen-panel-main');
          const wrapper = document.getElementById('lockscreen-canvas-wrapper');
          if (!panel || !wrapper) return;
          panel.toggleAttribute('data-fingerprint-lock', active);
          if (!active || wrapper.querySelector('#vulpes-lock-fingerprint')) return;
          const control = document.createElement('button');
          control.type = 'button';
          control.id = 'vulpes-lock-fingerprint';
          localize(control, 'Déverrouillage par empreinte', 'Fingerprint unlock', 'aria-label');
          const icon = document.createElement('img');
          const url = new URL('/resources/fingerprint.svg', location.href);
          url.hostname = url.hostname.replace(/^system\./, 'settings.');
          icon.src = url.href;
          icon.alt = '';
          icon.draggable = false;
          control.append(icon);
          control.onclick = () => {
            if (locked()) dispatchEvent(new CustomEvent('lockscreen-notification-request-activate-unlock'));
          };
          const code = document.createElement('button');
          code.type = 'button';
          code.id = 'vulpes-lock-use-code';
          code.hidden = true;
          localize(code, 'Utiliser un code', 'Use passcode');
          code.onclick = control.onclick;
          wrapper.append(code, control);
          const pinKey = 'lockscreen.passcode-lock.enabled';
          let revision = 0;
          navigator.mozSettings.addObserver(pinKey, event => {
            revision++;
            code.hidden = event.settingValue !== true;
          });
          navigator.mozSettings.createLock().get(pinKey).then(result => {
            if (!revision) code.hidden = result[pinKey] !== true;
          });
        }
        function stopReader() {
          // Keep the biometric surface painted until the closing animation ends.
          const previous = session;
          session = null;
          if (previous?.token) fingerprint('cancel', {token:previous.token}).catch(() => {});
        }
        async function startReader() {
          if (session || !locked()) return;
          const trial = session = {};
          try {
            const policy = await fingerprint('status');
            if (session !== trial || !locked()) return;
            setFingerprintControl(policy.enabled === true);
            if (!policy.enabled) return;
            // A previous scan may still be releasing the HAL after screen-off.
            for (let attempt = 0; session === trial && locked(); attempt++) {
              try {
                trial.token = (await fingerprint('verify')).token;
                break;
              } catch (error) {
                if (!String(error).includes('BUSY') || attempt >= 6) throw error;
                await new Promise(resolve => setTimeout(resolve, 500));
              }
            }
            while (session === trial && locked()) {
              const {state} = await fingerprint('status', {token:trial.token, wait:true});
              if (session !== trial || !locked()) break;
              if (state === 'matched') {
                if (!window.ScreenManager.screenEnabled) window.ScreenManager.turnScreenOn(true);
                if (session === trial && locked()) window.lockScreen.unlock(false);
                break;
              }
              if (!['starting','ready'].includes(state)) break;

            }
          } catch {
            // Another wake or unlock attempt can re-arm the reader.
          } finally {
            if (trial.token) await fingerprint('cancel', {token:trial.token}).catch(() => {});
            if (session === trial) session = null;
          }
        }
        // Gaia sets lockScreen.locked in its own listener for this event.
        addEventListener('lockscreen-appopened', () => setTimeout(startReader, 0));
        addEventListener('vulpes-fingerprint-required', () => {
          setFingerprintControl(true);
          startReader();
        });
        addEventListener('lockscreen-request-unlock', stopReader);
        addEventListener('screenchange', () => setTimeout(startReader, 0));
        addEventListener('pagehide', stopReader);
        startReader();
      }
      const shortcuts = document.getElementById('quick-settings');
      if (shortcuts) {
        const panels = new Map([
          ['quick-settings-wifi', 'wifi'], ['quick-settings-bluetooth', 'bluetooth'],
          ['quick-settings-data', 'carrier'], ['quick-settings-airplane-mode', 'root'],
          ['quick-settings-full-app', 'root']
        ]);
        let press, consumed;
        shortcuts.addEventListener('pointerdown', event => {
          consumed = null;
          const button = event.target.closest('a');
          press = event.isPrimary && event.button === 0 && panels.has(button?.id)
            ? {button, id:event.pointerId, x:event.clientX, y:event.clientY, start:event.timeStamp} : null;
        });
        shortcuts.addEventListener('pointermove', event => {
          if (press?.id === event.pointerId &&
              Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) press = null;
        });
        const cancel = () => { press = null; };
        for (const type of ['pointercancel','pointerleave']) shortcuts.addEventListener(type, cancel);
        window.addEventListener('utilitytraywillhide', cancel);
        shortcuts.addEventListener('contextmenu', event => {
          if (press && press.button.contains(event.target)) event.preventDefault();
        });
        shortcuts.addEventListener('pointerup', event => {
          const held = press;
          press = null;
          if (!held || event.pointerId !== held.id || !held.button.contains(event.target) ||
              event.timeStamp - held.start < 550 || window.Service?.query('locked')) return;
          consumed = held.button;
          event.preventDefault();
          UtilityTray.hide();
          new MozActivity({name:'configure', data:{target:'device', section:panels.get(held.button.id)}});
        });
        // The compatibility click following pointerup must not also toggle the radio.
        shortcuts.addEventListener('click', event => {
          if (consumed && event.detail !== 0 && consumed.contains(event.target)) {
            event.preventDefault();
            event.stopImmediatePropagation();
          }
          consumed = null;
        }, true);
      }
      if (window.VulpesPlatform === 'tundra' && window.VulpesNativeTelephony &&
          !window.VulpesNativeRadioStatus && !navigator.mozMobileConnections) {
        const data = document.querySelector('#quick-settings-data');
        const widget = document.querySelector('#cost-control-widget');
        let changingData = false;
        async function refreshShade(toggle = false) {
          if (changingData) return;
          changingData = true;
          try {
            const request = action=>VulpesCompat.call('platform.mobileSettings',action);
            let state = await request({action:'network'});
            if (toggle && typeof state.enabled === 'boolean' && data.dataset.airplaneMode !== 'true')
              state = await request({action:'dataEnabled',enabled:!state.enabled});
            data.toggleAttribute('data-enabled',state.enabled === true);
            data.setAttribute('aria-disabled',String(typeof state.enabled !== 'boolean' || data.dataset.airplaneMode === 'true'));
            navigator.mozL10n.setAttributes(data,'quick-settings-dataButton-'+(state.enabled?'on':'off'),{type:state.technology || ''});
            if (typeof state.enabled === 'boolean')
              await navigator.mozSettings.createLock().set({'ril.data.enabled':state.enabled});
          } catch { data.setAttribute('aria-disabled','true'); }
          finally { changingData = false; }
        }
        if (data && widget) {
          data.style.display = 'block';
          data.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();refreshShade(true);},true);
          addEventListener('utilitytrayshow',()=>{
            refreshShade();
            let frame = widget.querySelector('iframe');
            if (!frame) {
              frame = document.createElement('iframe');
              const url = new URL('/widget.html',location.href);
              url.hostname = 'costcontrol.localhost';
              frame.src = url.href;
              widget.append(frame);
            } else frame.contentWindow.postMessage('refresh-usage',new URL(frame.src).origin);
          });
        }
        let revision = 0;
        let promptedCode;
        const refreshCarrier = async () => {
          const element = document.getElementById('lockscreen-conn-states');
          const current = ++revision;
          if (!element) return;
          const key = 'ril.radio.disabled';
          const request = navigator.mozSettings.createLock().get(key);
          request.onsuccess = async () => {
            if (current !== revision) return;
            const line = document.createElement('span');
            const airplane = Boolean(request.result[key]);
            const status = airplane ? null : await VulpesCompat.call('platform.carrierStatus', {}).catch(() => null);
            if (current !== revision || !element.isConnected) return;
            if (status) {
              if (!status.requiredCode) promptedCode = null;
              else if (status.online && status.requiredCode !== promptedCode && !document.hidden &&
                       !document.querySelector('#screen.locked, .lockScreenWindow.active, .attentionWindow.active')) {
                promptedCode = status.requiredCode;
                new MozActivity({name:'configure', data:{target:'device', section:'simpin'}});
              }
            }
            const noSim = status?.present === false;
            let icon = document.getElementById('vulpes-cellular');
            if (airplane || !status || status.online === false) {
              icon?.remove();
            } else {
              if (!icon) {
                icon = document.createElement('div');
                icon.id = 'vulpes-cellular';
                icon.className = 'sb-icon sb-icon-signal active';
                icon.setAttribute('role','img');
                const badge = document.createElement('small');
                badge.style.cssText = 'position:absolute;right:100%;top:0;font: bold 0.9rem sans-serif;';
                icon.append(badge);
                icon.style.order = String(window.Statusbar.PRIORITIES.indexOf('mobile-connection'));
                document.getElementById('statusbar-icons')?.append(icon);
              }
              const badge = icon.firstElementChild;
              badge.textContent = status.data ? ({lte:'4G',umts:'3G',hspa:'H',edge:'E',gsm:'G'}[status.technology] || '') : '';
              icon.style.marginInlineStart = badge.textContent ? '1.4rem' : '';
              if (noSim) {
                delete icon.dataset.level;
                delete icon.dataset.searching;
                navigator.mozL10n.setAttributes(icon,'statusbarSignalNoSimCard');
              } else {
                const level = Number.isFinite(status.strength) ? Math.min(5,Math.ceil(status.strength / 20)) : 0;
                icon.dataset.level = status.registered ? level : -1;
                icon.dataset.searching = String(status.searching);
                navigator.mozL10n.setAttributes(icon,status.registered ? 'statusbarSignal' :
                  status.searching ? 'statusbarSignalNoneSearching' : 'statusbarEmergencyCallsOnly',
                  {level, operator:status.operator});
              }
            }
            if (airplane) navigator.mozL10n.setAttributes(line, 'airplaneMode');
            else if (noSim) {
              const reason = document.createElement('span');
              navigator.mozL10n.setAttributes(line, 'emergencyCallsOnly');
              navigator.mozL10n.setAttributes(reason, 'emergencyCallsOnly-noSIM');
              element.replaceChildren(line, ' ', reason);
              element.hidden = false;
              return;
            } else line.textContent = status?.operator || '';
            element.replaceChildren(line);
            element.hidden = !airplane && !line.textContent;
          };
        };
        addEventListener('vulpes-service-event', event => {
          if (event.detail.type === 'sim-change') refreshCarrier();
        });
        navigator.mozSettings.addObserver('ril.radio.disabled', refreshCarrier);
        addEventListener('lockscreen-appopened', refreshCarrier);
        addEventListener('lockscreen-appclosed', refreshCarrier);
        addEventListener('screenchange', event => { if (event.detail.screenEnabled) refreshCarrier(); });
        setInterval(() => {
          if (!document.hidden && window.ScreenManager?.screenEnabled) refreshCarrier();
        }, 15000);
        navigator.mozL10n.ready(refreshCarrier);
      }
      // Android reserves the edge swipe for its own shade. A tap on Gaia's
      // status bar provides access without competing with that system gesture.
      if (window.VulpesPlatform === 'android') {
        document.getElementById('statusbar')?.addEventListener('click', () => {
          if (!window.Service?.query('locked')) window.UtilityTray?.show(true);
        });
      }

      // OperatorIcon also owns the date. It must exist even without a modem.
      const startDate = async () => {
        if (!window.BaseIcon || !window.Service || !window.LazyLoader) return false;
        if (document.getElementById('statusbar-operator')) return true;
        await LazyLoader.load(['js/operator_icon.js']);
        const date = new OperatorIcon({mobileConnections:[]});
        date.start();
        setInterval(() => date.update(), 30000);
        for (const name of ['localized', 'moztimechange', 'visibilitychange'])
          addEventListener(name, () => date.update());
        return true;
      };
      const timer = setInterval(() => startDate().then(done => {if(done) clearInterval(timer);}).catch(console.error), 500);
    }
    if (app === 'communications' && location.pathname.startsWith('/contacts')) {
      const restoreImport = () => {
        const list = document.getElementById('import-options');
        if (list && !navigator.mozIccManager && !list.querySelector('[id^="import-sim-option-"]')) {
          // Same structure as SimDomGenerator.generateImportDOM; no fictitious SIM.
          const li = document.createElement('li'), button = document.createElement('button'), error = document.createElement('p');
          li.id = 'import-sim-option-unavailable';li.setAttribute('role','presentation');
          button.className = 'icon icon-sim';button.setAttribute('role','option');button.disabled = true;
          localize(button, 'Carte SIM', 'SIM card');
          error.className = 'error-message';localize(error, 'Cette fonction n’est pas encore disponible sur cette plateforme.', 'This feature is not available on this platform yet.');
          li.append(button,error);list.prepend(li);
        }
        const item = document.getElementById('import-sd-option');
        if (!item) return;
        const button = item.querySelector('button');
        if(button?.hasAttribute('disabled')) button.removeAttribute('disabled');
        if(item.getAttribute('aria-disabled') === 'true') item.setAttribute('aria-disabled','false');
        if(item.classList.contains('disabled')) item.classList.remove('disabled');
        const span = item.querySelector('span');
        if(span && span.dataset.l10nId === 'importMemoryCard') {
          span.removeAttribute('data-l10n-id');localize(span, 'Fichier de contacts', 'Contact file');
        }
        const error = item.querySelector('p');
        if(error && !error.hidden) error.hidden = true;
      };
      new MutationObserver(restoreImport).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','aria-disabled','class']});
      restoreImport();
      // Reuse Gaia's import-from-storage action instead of a floating button.
      document.addEventListener('click', event => {
        if (!event.target.closest('#import-sd-option')) return;
        event.preventDefault(); event.stopImmediatePropagation();
        if (window.VulpesPlatform === 'tundra') {
          VulpesCompat.call('platform.contact',{action:'list'}).then(names=>{
            if (!names.length) {
              notice(label('Placez un fichier vCard (.vcf) dans Téléchargements, puis réessayez.',
                           'Place a vCard (.vcf) file in Downloads, then try again.'));
              return;
            }
            notice(label('Choisissez un fichier de contacts dans Téléchargements.',
                         'Choose a contact file from Downloads.'));
            const form=document.getElementById('vulpes-gaia-notice');
            const select=document.createElement('select');
            select.setAttribute('aria-label',label('Fichier de contacts','Contact file'));
            for(const name of names)select.add(new Option(name,name));
            form.querySelector('section').append(select);
            const submit=document.createElement('button');
            submit.type='button';submit.className='recommend';submit.textContent=label('Importer','Import');
            form.querySelector('menu').append(submit);
            submit.onclick=async()=>{
              submit.disabled=true;
              try {
                await VulpesCompat.call('platform.contact',{action:'import',name:select.value});
                notice(label('Import terminé.','Import complete.'));
              } catch (error) {
                notice(label('Impossible de lire cette vCard.', 'Could not read this vCard.'));
              }
            };
          }).catch(()=>notice(unavailable()));
          return;
        }
        VulpesCompat.call('platform.contact', {}).catch(error => {
          if (error.name !== 'AbortError' && error.message !== 'AbortError') notice(unavailable());
        });
      }, true);
    }

    if (app === 'sms') {
      let mmsAvailable=false;
      VulpesCompat.call('platform.capabilities',{}).then(c=>{mmsAvailable=c.mms===true;}).catch(()=>{});
      // Keep the composer intact until a real MMS transport is available.
      document.addEventListener('click', event => {
        if (mmsAvailable || !event.target.closest('#messages-send-button') || window.Compose?.type !== 'mms') return;
        event.preventDefault(); event.stopImmediatePropagation();
        notice(label('L’envoi de MMS n’est pas encore disponible dans cette version. Votre message et ses pièces jointes sont conservés.',
          'MMS sending is not yet available in this version. Your message and attachments have been kept.'));
      }, true);
    }
    if (app === 'sms' && window.VulpesPlatform === 'android') {
      let composing = false;
      document.addEventListener('click', async event => {
        if (!event.target.closest('#messages-send-button')) return;
        event.preventDefault(); event.stopImmediatePropagation();
        // Android owns final confirmation and delivery. Do not fabricate a sent SMS.
        const view = window.ConversationView;
        view?.assimilateRecipients();
        const numbers = window.Navigation?.isCurrentPanel('composer') ?
          view?.recipients?.numbers : view?.activeThread?.participants;
        const body = window.Compose?.getText?.() || '';
        if (composing || !numbers?.length) return;
        composing = true;
        try {
          const compose = window.Compose;
          const files = compose.getContent().filter(item => typeof item !== 'string');
          const subject = compose.getSubject() || '';
          if (!body && !files.length && !subject) return;
          const attachments = [];
          for (const file of files) {
            if (!(file.blob instanceof Blob)) throw Error('INVALID_ATTACHMENT');
            attachments.push(await window.VulpesSettingsCodec.encode(file.blob));
          }
          await VulpesCompat.call('platform.sms', {number:numbers.join(';'), body, subject, attachments});
        } catch { notice(unavailable()); }
        finally { composing = false; }
      }, true);
    }
    const mediaType = {gallery:'pictures', music:'music', video:'videos'}[app];
    if (mediaType && ['/', '/index.html'].includes(location.pathname)) {
      const addImport = () => {
        const header = document.querySelector('gaia-header');
        if (!header || header.querySelector('[data-vulpes-import]')) return;
        const action = document.createElement('button');
        action.dataset.vulpesImport = ''; action.dataset.icon = 'add';
        localize(action, 'Importer des fichiers', 'Import files', 'aria-label');
        action.onclick = () => VulpesCompat.call('platform.pick',{type:mediaType}).catch(error => {
          if (error.name !== 'AbortError' && error.message !== 'AbortError') notice(unavailable());
        });
        header.append(action);
      };
      new MutationObserver(addImport).observe(document.body,{childList:true,subtree:true});
      addImport();
    }
    if (app !== 'settings') return;
    const capabilities = await VulpesCompat.call('platform.capabilities', {});
    async function batteryText() {
      const level = navigator.battery?.level;
      const known = Number.isFinite(level);
      for (const [selector, id] of [['#battery-desc', 'battery-level-percent'], ['#battery-level', 'battery-current-level']]) {
        const node = document.querySelector(selector);
        if (!node) continue;
        const value = known && document.l10n ? await document.l10n.formatValue(id, {level:Math.round(level * 100)}) : label('Indisponible', 'Unavailable');
        node.removeAttribute('data-l10n-id'); node.removeAttribute('data-l10n-args');
        if (node.textContent !== value) node.textContent = value;
        if (node.hidden) node.hidden = false;
      }
    }
    navigator.battery?.addEventListener('levelchange', batteryText);
    addEventListener('localized', batteryText);
    document.addEventListener('panelready', batteryText);
    batteryText();

    const unsupported = {
      wifi: !navigator.mozWifiManager,
      bluetooth: !navigator.mozBluetooth,
      carrier: !window.VulpesMobileSettings,
      call: !window.VulpesMobileSettings,
      messaging: !navigator.mozMobileConnections?.length,
      'sim-manager': !navigator.mozIccManager,
      simpin: !window.VulpesMobileSettings,
      'wifi-manageCertificates': true,
      'wifi-selectCertificateFile': true,
      hotspot: !window.VulpesWifiSettings,
      downloads: capabilities.platform === 'android',
      'wifi-manageNetworks': !navigator.mozWifiManager,
      'messaging-details': !navigator.mozMobileConnections?.length,
      'operator-settings': !window.VulpesMobileSettings,
      'carrier-detail': !window.VulpesMobileSettings,
      'apn-settings': !window.VulpesMobileSettings,
      'apn-list': !window.VulpesMobileSettings,
      'apn-editor': !window.VulpesMobileSettings,
      'call-forwarding': !window.VulpesMobileSettings,
      'call-cbSettings': true,
      'call-fdnSettings': true,
      'call-fdnList': true,
      'developer-service-workers': true,
      'developer-hud': true,
      'accessibility-screenreader': true,
      crashReports: true,
      improveBrowserOS: true,
      'improveBrowserOS-sendFeedback': true,
      'improveBrowserOS-chooseFeedback': true,
      'full-developer-mode': true,
      findmydevice: true,
      fxa: true,
      fxsync: true,
      addons: true,
      mediaStorage: !navigator.getDeviceStorages,
      applicationStorage: !navigator.getDeviceStorage,
      usbStorage: true,
    };
    function preservePanel(panel) {
      const content = panel.querySelector(':scope > div') || panel;
      if (panel.id === 'usbStorage' && window.VulpesPlatform === 'tundra') {
        const toggle = content.querySelector('.ums-switch');
        let detail = content.querySelector('.ums-switch-desc');
        if (!toggle || !detail || toggle.dataset.mtpBusy) return;
        const request = (operation, params = {}) => VulpesCompat.call('platform.wifi', {operation, ...params});
        const update = async (change) => {
          if (toggle.dataset.mtpBusy) return;
          toggle.dataset.mtpBusy = 'true';
          toggle.disabled = true;
          try {
            const state = change ? await request('mtpPower', {enabled:toggle.checked}) : await request('mtpStatus');
            toggle.checked = state.enabled;
            localize(detail, state.enabled ? 'Dossier partagé : Téléchargements/USB' : 'Désactivé',
              state.enabled ? 'Shared folder: Downloads/USB' : 'Disabled');
          } catch (error) {
            console.warn('Vulpes MTP:', error.message);
            try { toggle.checked = (await request('mtpStatus')).enabled; } catch { toggle.checked = false; }
            localize(detail, 'Échec du transfert USB. Vérifiez le câble et réessayez.',
              'USB file sharing failed. Check the cable and try again.');
          } finally {
            delete toggle.dataset.mtpBusy;
            toggle.disabled = false;
          }
        };
        if (!toggle.dataset.vulpesMtp) {
          // A native details element hides its text behind a disclosure arrow.
          // Keep the Gaia switch label and put its status in the same list row.
          const status = document.createElement('small');
          status.className = 'ums-switch-desc';
          status.setAttribute('role', 'status');
          detail.remove();
          toggle.after(status);
          detail = status;
          toggle.dataset.vulpesMtp = 'true';
          for (const radio of content.querySelectorAll('gaia-radio')) {
            radio.checked = radio.getAttribute('value') === '1';
            radio.disabled = true;
          }
          toggle.addEventListener('change', () => update(true));
        }
        update(false);
        return;
      }
      if (content.querySelector('[data-vulpes-unavailable]')) return;
      if (panel.id === 'findmydevice' && ['desktop','tundra'].includes(window.VulpesPlatform)) {
        const view = panel.querySelector('.findmydevice-settings');
        if (!view || view.dataset.locationTest) return;
        view.dataset.locationTest = 'true';
        view.hidden = false;
        view.querySelector('.findmydevice-enabled').hidden = true;
        const description = view.querySelector('[data-l10n-id="findmydevice-settings-description"]');
        description.removeAttribute('data-l10n-id');
        localize(description, 'Ce test affiche la position uniquement sur cet appareil. La recherche depuis un autre appareil reste à raccorder.',
          'This test displays the location only on this device. Remote lookup is not connected yet.');
        const button = document.createElement('button');
        button.type = 'button';
        localize(button,'Tester la position de cet appareil','Test this device’s location');
        const result = view.querySelector('.findmydevice-tracking');
        result.classList.add('explanation');
        result.setAttribute('aria-live','polite');
        result.before(button);
        let token = 0;
        let locating = false;
        function stop() {
          ++token;
          if (locating) VulpesCompat.call('platform.localPosition',{action:'cancel'}).catch(()=>{});
          locating = false;
          button.disabled = false;
        }
        function clear() {stop();result.textContent = '';}
        document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
        new MutationObserver(()=>{if(!panel.classList.contains('current'))clear();})
          .observe(panel,{attributes:true,attributeFilter:['class']});
        button.onclick = async()=>{
          stop();
          const id = token;
          button.disabled = true;
          result.textContent = label('Recherche de la position…','Finding location…');
          const finish = message=>{
            if(id !== token) return;
            stop();result.textContent = message;
          };
          try {
            const key = 'geolocation.enabled';
            const settings = await navigator.mozSettings.createLock().get(key);
            if(id !== token) return;
            if(settings[key] === false) return finish(label('Activez la géolocalisation dans les paramètres.','Turn on location in Settings.'));
            const allowed = await VulpesCompat.call('platform.locationPermission',{});
            if(id !== token) return;
            if(!allowed) return finish(label('Autorisation de localisation refusée.','Location permission denied.'));
            const timeout = label('Aucune position obtenue. Réessayez à ciel ouvert.', 'No location fix yet. Try again under open sky.');
            locating = true;
            const position = await VulpesCompat.call('platform.localPosition',{action:'read'});
            if (id !== token) return;
            locating = false;
            if (position.state === 'ok') {
              const format = new Intl.NumberFormat(document.documentElement.lang || navigator.language,{maximumFractionDigits:5});
              finish(format.format(position.latitude)+'°, '+format.format(position.longitude)+'° (± '+format.format(Math.ceil(position.accuracy))+' m)');
            } else if (position.state === 'denied') finish(label('Autorisation de localisation refusée.','Location permission denied.'));
            else if (position.state === 'providerDenied') finish(label('Le service de localisation du système a refusé la demande.','The system location service denied the request.'));
            else finish(position.state === 'timeout' ? timeout : label('Position indisponible.','Location unavailable.'));
          } catch {finish(label('La géolocalisation est indisponible.','Location is unavailable.'));}
        };
        return;
      }
      if (['fxa','fxsync'].includes(panel.id) && ['desktop','tundra'].includes(window.VulpesPlatform)) {
        const request = (action,options={})=>VulpesCompat.call('platform.firefoxAccount',{action,...options});
        const isSync = panel.id === 'fxsync';
        const login = panel.querySelector(isSync ? '.fxsync-login' : '#fxa-login');
        const logout = panel.querySelector(isSync ? '.fxsync-logout' : '#fxa-logout');
        const sync = panel.querySelector('.fxsync-sync-now');
        if (!login || login.dataset.vulpesAccount) return;
        login.dataset.vulpesAccount = 'true';
        async function refresh() {
          try {
            const user = await request('status');
            panel.querySelector(isSync ? '.fxsync-logged-out' : '#fxa-logged-out').hidden = !!user.email;
            panel.querySelector(isSync ? '.fxsync-logged-in' : '#fxa-logged-in').hidden = !user.email;
            const email = panel.querySelector(isSync ? '.fxsync-user' : '#fxa-logged-in-text');
            email.removeAttribute('data-l10n-id');
            email.textContent = user.email;
            login.disabled = false;
            if (sync) {
              sync.disabled = !user.verified;
              const last = panel.querySelector('.fxsync-last-sync');
              const timestamp = Date.parse(user.lastSync);
              last.classList.toggle('hidden',!Number.isFinite(timestamp));
              if (Number.isFinite(timestamp)) last.textContent = label('Dernière synchronisation : ','Last sync: ') +
                new Date(timestamp).toLocaleString(document.documentElement.lang || navigator.language);
              panel.querySelector('.fxsync-unverified').hidden = !user.email || user.verified;
              for (const [name,enabled] of Object.entries(user.engines)) {
                const control = panel.querySelector('.fxsync-collections-'+name);
                control.closest('li').hidden = false;
                control.checked = enabled;
                control.disabled = !user.verified;
              }
            }
          } catch { login.disabled = true; }
        }
        const run = (button,task)=>async()=>{
          button.disabled = true;
          try { await task(); } catch(error) { notice(error.message); }
          finally { button.disabled = false; await refresh(); }
        };
        login.onclick = run(login,async()=>{new MozActivity({name:'view',data:{type:'url',url:await request('login')}});});
        logout.onclick = run(logout,async()=>{if(confirm(logout.textContent.trim()+' ?')){await request('logout');dispatchEvent(new Event('vulpes-account-changed'));}});
        if (sync) {
          const status = document.createElement('p');
          status.className = 'explanation';
          status.setAttribute('role','status');
          sync.after(status);
          sync.onclick = run(sync,async()=>{
            status.textContent = label('Synchronisation en cours…','Syncing…');
            try {
              const result = await request('sync');
              const messages = {
                done:label('Synchronisation terminée.','Sync complete.'),
                busy:label('Une synchronisation est déjà en cours.','A sync is already running.'),
                empty:label('Sélectionnez une collection à synchroniser.','Select a collection to sync.'),
                partial:label('Synchronisation partielle.','Some collections could not sync.'),
                failed:label('La synchronisation a échoué.','Sync failed.'),
              };
              const names = (result.missing || []).map(name=>panel.querySelector('.fxsync-collections-'+name+' label')?.textContent.trim() || name);
              status.textContent = [messages[result.state], names.join(', ')].filter(Boolean).join(' ');
            } catch(error) {
              status.textContent = label('La synchronisation a échoué.','Sync failed.');
              throw error;
            }
          });
          for (const name of ['bookmarks','history','passwords']) {
            const control = panel.querySelector('.fxsync-collections-'+name);
            control.addEventListener('change',async()=>{
              try {await request('engine',{name,enabled:control.checked});}
              catch(error){notice(error.message);await refresh();}
            });
          }
          for (const [button,page] of [['tos','terms'],['privacy','privacy']]) {
            panel.querySelector('.fxsync-'+button).onclick = ()=>new MozActivity({name:'view',data:{type:'url',url:'https://accounts.firefox.com/legal/'+page}});
          }
        }
        document.addEventListener('visibilitychange',()=>{if(!document.hidden && panel.classList.contains('current'))refresh();});
        addEventListener('panelready',()=>{if(panel.classList.contains('current'))refresh();});
        refresh();
        return;
      }
      if (panel.id === 'fxa') {
        content.hidden = false;
        content.querySelector('#fxa-login').disabled = true;
        return;
      }
      const explanation = document.createElement('p');
      explanation.className = 'explanation'; explanation.dataset.vulpesUnavailable = '';
      explanation.setAttribute('role', 'status');
      localize(explanation, 'Cette fonction n’est pas encore disponible sur cette plateforme.', 'This feature is not available on this platform yet.');
      const header=content===panel ? panel.querySelector(':scope > gaia-header') : null;
      if(header)header.after(explanation);else content.prepend(explanation);
      const serviceNotes = {
        fxsync: ['La synchronisation nécessite la connexion au compte Mozilla et un adaptateur pour les données Vulpes. Elle n’est pas encore raccordée.', 'Sync requires Mozilla account sign-in and an adapter for Vulpes data. It is not connected yet.'],
        findmydevice: ['La localisation distante nécessite un service Vulpes sécurisé et associé à votre compte. Aucun appareil n’est actuellement suivi.', 'Remote device location requires a secure Vulpes service linked to your account. No device is currently tracked.'],
        addons: ['Ce panneau gérait les extensions des applications Firefox OS, pas les extensions du navigateur Firefox. Leur moteur d’exécution reste à porter.', 'This panel managed Firefox OS app add-ons, not Firefox browser extensions. Their runtime still needs to be ported.'],
        usbStorage: ['Le transfert de fichiers USB n’est pas encore raccordé. La connexion USB de maintenance reste disponible.', 'USB file transfer is not connected yet. The maintenance USB connection remains available.']
      };
      if(serviceNotes[panel.id]) localize(explanation,...serviceNotes[panel.id]);
      if (panel.id === 'wifi-manageCertificates' || panel.id === 'wifi-selectCertificateFile') localize(explanation, 'Les certificats Wi-Fi et les réseaux WPA-Enterprise ne sont pas encore pris en charge par cet adaptateur.', 'Wi-Fi certificates and WPA-Enterprise networks are not supported by this adapter yet.');
      if (panel.id === 'call' && window.VulpesNativeTelephony) {
        localize(explanation, 'Les appels fonctionnent. Le renvoi, le double appel et le masquage du numéro ne sont pas encore configurables ici.', 'Calling is available. Call forwarding, call waiting and caller ID cannot be configured here yet.');
        for (const item of content.querySelectorAll('li[hidden]')) item.hidden = false;
      }
      if(panel.id==='improveBrowserOS') {
        const list=content.querySelector('ul');
        for(const child of [...content.children]) if(child!==list && child!==explanation)child.hidden=true;
        const anchor=list.querySelector('a');anchor.href='https://nnsprod.com/git/oversu/VulpesOS/issues';
        const title=anchor.querySelector('span');title.removeAttribute('data-l10n-id');
        localize(title,'Signaler un problème ou proposer une idée','Report a problem or suggest an idea');
        localize(explanation,'Les retours sont recueillis sur le dépôt Vulpes OS. Aucun rapport n’est envoyé automatiquement.','Feedback is collected on the Vulpes OS repository. No report is sent automatically.');
        anchor.addEventListener('click',event=>{event.preventDefault();new MozActivity({name:'view',data:{type:'url',url:anchor.href}});});
        return;
      }
      for (const control of content.querySelectorAll('button,input,select,gaia-switch,gaia-checkbox,gaia-radio')) {
        control.disabled = true; control.setAttribute('disabled', '');
      }
      for (const anchor of content.querySelectorAll('a')) {
        const href=anchor.getAttribute('href');
        if(href && href!=='#' && href.startsWith('#') && unsupported[href.slice(1)]) continue;
        anchor.setAttribute('aria-disabled', 'true');
        anchor.addEventListener('click', event => {event.preventDefault();event.stopImmediatePropagation();}, true);
      }
    }
    // The panel's original markup is still loaded by SettingsService. Only the
    // unavailable controller is replaced, so it cannot dereference a missing API.
    const install = setInterval(() => {
      if (typeof window.require !== 'function' || !require.defined?.('modules/settings_panel') || !require.defined?.('modules/panel_cache')) return;
      clearInterval(install);
      require(['modules/panel_cache', 'modules/settings_panel', 'modules/dialog_panel'], (cache, SettingsPanel, DialogPanel) => {
        const original = cache.get.bind(cache), panels = new Map();
        cache.get = (id, callback) => {
          const dialog = window.VulpesWifiSettings?.dialogs[id];
          const native = window.VulpesMobileSettings?.panels[id] || window.VulpesWifiSettings?.panels[id] ||
            (id === 'carrier' && window.VulpesDesktopCarrierPanel);
          if(dialog) {
            if(!panels.has(id))panels.set(id,DialogPanel(dialog()));
            callback?.(panels.get(id));return;
          }
          if(native) {
            if(!panels.has(id))panels.set(id,SettingsPanel(native()));
            callback?.(panels.get(id));return;
          }
          if (!unsupported[id]) return original(id, callback);
          if (!panels.has(id)) panels.set(id, SettingsPanel({onInit:preservePanel, onBeforeShow:preservePanel}));
          callback?.(panels.get(id));
        };
      });
    }, 100);
    function restore() {
      const account = document.getElementById('fxa-logged-out');
      if (account && !account.querySelector('[data-vulpes-account]') && (account.hidden || !account.querySelector('#fxa-login')?.disabled)) {
        preservePanel(account.closest('section'));
      }
      batteryText();
      if (window.VulpesMobileSettings) {
        const panel = document.querySelector('#messaging > div');
        if (panel && !panel.querySelector('[data-vulpes-message-limit]')) {
          const p = document.createElement('p'); p.className = 'explanation'; p.dataset.vulpesMessageLimit = '';
          localize(p, 'Les options disponibles dépendent du modem et de la carte SIM.', 'Available options depend on the modem and SIM card.'); panel.prepend(p);
        }
        if (panel) VulpesMobileSettings.messaging(panel);
        for (const control of panel?.querySelectorAll('gaia-switch,select') || []) {
          if (control.dataset.vulpesSupported === 'true') continue;
          if (!control.hasAttribute('disabled')) control.setAttribute('disabled','');
          if (control.disabled !== true) control.disabled = true;
        }
      }
      const clockPanel=document.getElementById('dateTime');
      if(clockPanel?.querySelector('.date-picker') && !navigator.mozTime) {
        for(const control of clockPanel.querySelectorAll('.date-picker,.time-picker,.timezone-picker select')) if(!control.disabled)control.disabled=true;
        if(!clockPanel.querySelector('[data-vulpes-clock-host]')) {
          const row=document.createElement('p');row.className='explanation';row.dataset.vulpesClockHost='';
          localize(row,'La date et le fuseau horaire sont gérés par le système hôte. Le format de l’heure reste réglable ici.', 'Date and timezone are managed by the host system. The time format can still be changed here.');
          clockPanel.querySelector(':scope > div').prepend(row);
        }
      }
      for(const id of ['mediaStorage','applicationStorage']) {
        const content=document.querySelector('#'+id+' > div');
        if(content && !content.querySelector('[data-vulpes-storage-scope]')) {
          const p=document.createElement('p');p.className='explanation';p.dataset.vulpesStorageScope='';
          localize(p,'Espace utilisé par Vulpes et espace libre sur le volume hôte. Les données des autres applications du système ne sont pas incluses.', 'Vulpes storage usage and free space on the host volume. Other host applications are not included.');
          content.prepend(p);
        }
      }
      const root = document.querySelector('#root');
      if (root) for (const id of ['wifi','bluetooth','carrier','call','messaging','sim-manager','simpin',
        'findmydevice','addons','mediaStorage','applicationStorage']) {
        const li = root.querySelector('a[href="#' + id + '"]')?.closest('li');
        if (li?.hidden) li.hidden = false;
        if (li?.hasAttribute('aria-disabled')) li.removeAttribute('aria-disabled');
        const anchor = li?.querySelector('a');
        if (anchor?.hasAttribute('aria-disabled')) anchor.removeAttribute('aria-disabled');
      }
      if (capabilities.platform === 'android' && root && !document.getElementById('vulpes-android-settings')) {
        const ul = document.createElement('ul'), li = document.createElement('li'), a = document.createElement('a');
        a.id = 'vulpes-android-settings'; a.className = 'menu-item'; a.href = '#';
        localize(a, 'Paramètres Android', 'Android settings');
        a.onclick = event => {event.preventDefault();VulpesCompat.call('platform.settings',{panel:'root'}).catch(() => notice(unavailable()));};
        li.append(a); ul.append(li); root.querySelector(':scope > div')?.append(ul);
      }

      if (capabilities.platform === 'android') {
        const keyboard=document.querySelector('#keyboard > div');
        if(keyboard && !document.getElementById('vulpes-keyboard-mode')) {
          const ul=document.createElement('ul'),li=document.createElement('li'),control=document.createElement('gaia-switch'),title=document.createElement('label');
          control.id='vulpes-keyboard-mode';
          localize(title,'Clavier Gaia (expérimental)','Gaia keyboard (experimental)');
          control.append(title);li.append(control);ul.append(li);keyboard.prepend(ul);
          VulpesCompat.call('input.config',{}).then(enabled=>{control.checked=enabled;});
          control.addEventListener('change',()=>navigator.mozSettings.createLock().set({'keyboard.gaia.enabled':control.checked}).catch(console.error));
        }
      }
      if (capabilities.platform === 'android') {
        const homescreens = document.querySelector('#homescreens > div');
        if (homescreens && !document.getElementById('vulpes-default-home')) {
          const ul = document.createElement('ul'), li = document.createElement('li'), a = document.createElement('a');
          a.id = 'vulpes-default-home'; a.className = 'menu-item'; a.href = '#';
          localize(a, 'Accueil Android par défaut', 'Default Android home');
          a.onclick = event => {event.preventDefault();VulpesCompat.call('platform.settings',{panel:'home'}).catch(() => notice(unavailable()));};
          li.append(a);ul.append(li);homescreens.append(ul);
        }
      }
      if (window.VulpesNativeWifi) {
        // WPS remains unavailable; radio power uses the native broker.
        for (const selector of ['#wifi .wps-column', '#wifi .wps-column a']) {
          const n = document.querySelector(selector);
          if(n) {if(n.getAttribute('aria-disabled') !== 'true') n.setAttribute('aria-disabled','true'); if(n.tagName === 'GAIA-SWITCH' && !n.hasAttribute('disabled')) n.setAttribute('disabled','');}
        }
      }
      const legal = document.querySelector('#about-legal > div');
      if (legal && !document.getElementById('vulpes-credits')) {
        const p = document.createElement('p'); p.id = 'vulpes-credits'; p.className = 'explanation';
        localize(p, 'Vulpes OS repose sur Gaia et Gecko de Mozilla et le travail de leurs contributeurs. Capyloon fait partie des projets qui inspirent cette continuité. Les licences et attributions d’origine sont conservées.',
          'Vulpes OS builds on Mozilla Gaia and Gecko and the work of their contributors. Capyloon is among the projects inspiring this continuation. Original licenses and attributions are retained.');
        legal.append(p);
      }
    }
    new MutationObserver(restore).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['hidden','aria-disabled','disabled']});
    restore();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => ready().catch(console.error), {once:true});
  else ready().catch(console.error);
})();
