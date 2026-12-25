'use strict';
const { Runtime } = ChromeUtils.importESModule('resource://vulpes/host/Runtime.sys.mjs');
const { Views } = ChromeUtils.importESModule('resource://vulpes/host/Views.sys.mjs');
const fullscreenHost = Services.env.get('VULPES_FULLSCREEN') === '1';
const keypadHost = Services.env.get('VULPES_KEYPAD') === '1';
if (keypadHost) document.documentElement.setAttribute('keypad', '');
if (fullscreenHost) {
  // Set native window decoration before the Wayland surface is mapped.
  document.documentElement.setAttribute('hidechrome', 'true');
  document.documentElement.setAttribute('home-active', '');
}
window.addEventListener('load', async () => {
  try {
    // Gecko must keep script-opened web destinations inside the standalone host.
    Services.prefs.setIntPref('browser.link.open_newwindow', 1);
    Services.prefs.setIntPref('browser.link.open_newwindow.restriction', 0);
    if (keypadHost) window.resizeTo(240, 320);
    if (fullscreenHost) {
      window.fullScreen = true;
      let last = '', stableSince = performance.now();
      const deadline = performance.now() + 5000;
      while (performance.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 50));
        const size = `${innerWidth}x${innerHeight}@${devicePixelRatio}`;
        if (size !== last) { last = size; stableSince = performance.now(); }
        if (window.fullScreen && innerWidth > 0 && innerHeight > 0 && performance.now() - stableSince >= 500) break;
      }
    }
    window.vulpesStartup = {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,fullscreen:window.fullScreen};
    await Runtime.init();
    if (keypadHost) ChromeUtils.registerWindowActor('Keypad', {
      parent: {esModuleURI:'resource://vulpes/host/actors/KeypadParent.sys.mjs'},
      child: {esModuleURI:'resource://vulpes/host/actors/KeypadChild.sys.mjs'},
      allFrames:true, safeForUntrustedWebProcess:true,
      matches:['http://*/*', 'https://*/*', 'about:blank', 'about:neterror?*', 'about:certerror?*', 'about:httpsonlyerror?*'],
    });
    Services.ppmm.sharedData.set('vulpes:sargo-caret', Services.env.get('VULPES_DEVICE') === 'sargo');
    Services.ppmm.sharedData.set('vulpes:native-input',Services.env.get('VULPES_TUNDRA')==='1' || Services.env.get('VULPES_TEST_INPUT')==='1');
    Services.ppmm.sharedData.flush();
    if (Services.env.get('VULPES_TUNDRA') === '1') {
      let session, sequence = 0, stopped = false;
      addEventListener('unload', () => { stopped = true; });
      const pollKeys = async () => {
        try {
          const state = await IOUtils.readJSON('/run/tundra-buttons/events.json');
          if (state.session !== session) {
            session = state.session;
            // Keep events already present when the poller first sees a new
            // service session. Setting the sequence to the file's final
            // value silently dropped the first physical key presses after a
            // Gecko reload.
            const first = state.events?.[0]?.id;
            sequence = Number.isInteger(first) ? first - 1 : 0;
          }
          else if (Date.now()/1000-state.recordedAt < 5) {
            for (const event of state.events) if (event.id > sequence) {
              if (event.type === 'screen-wake-request' || event.type === 'screen-wake-recovered') {
                if (Date.now() / 1000 - event.at < 5)
                  Runtime.broadcast('screen-wake-recovered', {}, 'system');
              } else if (event.type === 'power-supply') {
                if (Date.now() / 1000 - event.at < 5)
                  Runtime.broadcast('power-supply', {attached:event.attached}, 'system');
              } else {
                Runtime.broadcast('hardware-key', {type:event.type}, 'system');
              }
              sequence = event.id;
            }
          }
        } catch (_) { /* Service may still be starting. */ }
        if (!stopped) setTimeout(pollKeys, 80);
      };
      pollKeys();
    }
    ChromeUtils.registerWindowActor('Vulpes', {
      parent: { esModuleURI: 'resource://vulpes/host/actors/VulpesParent.sys.mjs' },
      child: {
        esModuleURI: 'resource://vulpes/host/actors/VulpesChild.sys.mjs',
        events: { DOMDocElementInserted: { capture: true }, 'vulpes-address-focus':{capture:true,wantUntrusted:true}, focusin:{capture:true}, pointerdown:{capture:true}, click:{capture:true} },
      },
      allFrames: true,
      safeForUntrustedWebProcess: true,
      matches: Runtime.apps.filter(app=>!app.installed).map((app) => 'http://' + Services.io.newURI(app.origin).host + '/*'),
    });
    if (Services.env.get('VULPES_DEVICE') === 'sargo' && Services.env.get('VULPES_TUNDRA') === '1') {
      ChromeUtils.registerWindowActor('PackageMotion', {
        parent: {esModuleURI: 'resource://vulpes/host/actors/PackageMotionParent.sys.mjs'},
        child: {esModuleURI: 'resource://vulpes/host/actors/PackageMotionChild.sys.mjs',
          events: {pageshow: {capture: true}, pagehide: {capture: true}}},
        matches: ['http://*.localhost/*'], allFrames: true, safeForUntrustedWebProcess: true,
      });
      ChromeUtils.registerWindowActor('PackageLocation', {
        parent:{esModuleURI:'resource://vulpes/host/actors/PackageLocationParent.sys.mjs'},
        child:{esModuleURI:'resource://vulpes/host/actors/PackageLocationChild.sys.mjs',
          events:{DOMDocElementInserted:{capture:true}}},
        matches:['http://*.localhost/*'], allFrames:true, safeForUntrustedWebProcess:true,
      });
    }
    ChromeUtils.registerWindowActor('VulpesMail', {
      parent:{esModuleURI:'resource://vulpes/host/actors/MailParent.sys.mjs'},
      child:{esModuleURI:'resource://vulpes/host/actors/MailChild.sys.mjs',events:{DOMDocElementInserted:{capture:true}}},
      allFrames:true,safeForUntrustedWebProcess:true,matches:['http://email.localhost/index.html*'],
    });
    ChromeUtils.registerWindowActor('WebInput', {
      parent:{esModuleURI:'resource://vulpes/host/actors/WebInputParent.sys.mjs'},
      child:{esModuleURI:'resource://vulpes/host/actors/WebInputChild.sys.mjs',
        events:{focusin:{capture:true},pointerdown:{capture:true},mousedown:{capture:true},click:{capture:false}}},
      allFrames:true,safeForUntrustedWebProcess:true,matches:['http://*/*','https://*/*'],
    });
    ChromeUtils.registerWindowActor('VulpesMarketplace', {
      parent:{esModuleURI:'resource://vulpes/host/actors/MarketplaceParent.sys.mjs'},
      child:{esModuleURI:'resource://vulpes/host/actors/MarketplaceChild.sys.mjs',events:{DOMContentLoaded:{capture:true}}},
      allFrames:true,safeForUntrustedWebProcess:true,matches:['https://vulpes-os.org/marketplace/*','https://ffapps.danielherr.software/app/*']
    });
    ChromeUtils.registerWindowActor('VulpesTouch', {
      child: {
        esModuleURI: 'resource://vulpes/host/actors/TouchChild.sys.mjs',
        events: { DOMDocElementInserted: { capture: true } },
      },
      allFrames: true,
      safeForUntrustedWebProcess: true,
    });
    const browser = document.createXULElement('browser');
    browser.id = 'system';
    browser.fxrPermissionPrompt = (request) => Runtime.platform.mediaPermission(browser, request);
    browser.setAttribute('type', 'content');
    browser.setAttribute('remote', 'true');
    browser.setAttribute('remoteType', 'web');
    browser.setAttribute('maychangeremoteness', 'true');
    const sargoViewport = Services.env.get('VULPES_DEVICE') === 'sargo';
    document.documentElement.toggleAttribute('sargo-viewport', sargoViewport);
    browser.style.cssText = sargoViewport ? 'display:block;width:100%;height:100%' : 'display:block;width:480px;height:800px';
    document.getElementById('screen').append(browser);
    let keypadVolumeDown = false;
    let keypadScreenshotHeld = false;
    if (keypadHost) window.addEventListener('blur', () => { keypadVolumeDown = keypadScreenshotHeld = false; });
    if (keypadHost) for (const type of ['keydown','keyup']) window.addEventListener(type, event => {
      const direction = event.key === 'AudioVolumeUp' ? 'up' : event.key === 'AudioVolumeDown' ? 'down' : null;
      if (event.isTrusted && event.key === 'F4' && type === 'keyup') keypadScreenshotHeld = false;
      if (!event.isTrusted || !direction) return;
      if (direction === 'down') keypadVolumeDown = type === 'keydown';
      event.preventDefault(); event.stopImmediatePropagation();
      if (!event.repeat) Runtime.broadcast('hardware-key', {
        type:'volume-'+direction+'-button-'+(type === 'keydown' ? 'press' : 'release')
      }, 'system');
    }, true);
    if (keypadHost) window.addEventListener('keydown', event => {
      if (!event.isTrusted || event.ctrlKey || event.altKey || event.metaKey || event.key === 'Shift') return;
      event.preventDefault(); event.stopPropagation();
      if (event.key === 'F4' && (keypadVolumeDown || keypadScreenshotHeld)) {
        if (!keypadScreenshotHeld && !event.repeat) Runtime.broadcast('keypad-screenshot', {}, 'system');
        keypadScreenshotHeld = true;
        return;
      }
      browser.browsingContext.currentWindowGlobal?.getActor('Keypad').sendAsyncMessage('Vulpes:Navigate',
        {key:event.key,code:event.code,keyCode:event.keyCode,repeat:event.repeat});
    }, true);
    // A standalone compositor owns the whole display; desktop windows retain
    // their existing phone dimensions unless the launcher requests fullscreen.
    {
      const screen = document.getElementById('screen');
      const homeBar = document.getElementById('home-bar');
      if (!keypadHost && Services.env.get('VULPES_TUNDRA') !== '1') {
        // A sleeping Gaia screen is inert. Handle wake in the desktop window.
        const wake = () => {
          if (screen.inert) Runtime.broadcast('screen-on', {}, 'system');
        };
        window.addEventListener('activate', wake);
        window.addEventListener('pointerdown', wake, true);
        window.addEventListener('keydown', wake, true);
      }
      let lastGeometry;
      const resize = () => {
        const landscape = window.innerWidth > window.innerHeight;
        const overlay = keypadHost || document.documentElement.matches('[boot-splash], [power-splash], [home-active]:not([keyboard-visible], [recents]), [lock-surface]');
        const width = Math.max(1, window.innerWidth - (landscape && !overlay ? 44 : 0));
        const height = Math.max(1, window.innerHeight - (!landscape && !overlay ? 44 : 0));
        const geometry = [width, height, landscape, window.innerWidth].join('/');
        if (geometry === lastGeometry && browser.getBoundingClientRect().width > 0) return;
        lastGeometry = geometry;
        if (!sargoViewport) {
          screen.style.width = width + 'px';
          screen.style.height = height + 'px';
          browser.style.width = width + 'px';
          browser.style.height = height + 'px';
          homeBar.style.width = landscape ? '44px' : window.innerWidth + 'px';
        }
        // Flush the embedder's layout before notifying the remote document.
        // On Wayland its initial viewport can otherwise remain 0x0 until an
        // unrelated chrome layout query, leaving Gaia and video unpainted.
        browser.getBoundingClientRect();
        browser.frameLoader?.requestUpdatePosition?.();

      };
      let resizeFrame = 0;
      window.addEventListener('resize', () => {
        if (!resizeFrame) resizeFrame = window.requestAnimationFrame(() => { resizeFrame = 0; resize(); });
      });
      window.setHomeSurface = (home, powerSplash, trayOpen, recents, dark, appId, lockscreen, bootSplash, keyboardVisible, background, ring) => {
        const style = document.documentElement.style;
        style.setProperty('--nav-background', background === 'transparent' || /^#[0-9a-f]{6}$/i.test(background) ? background : '#000');
        style.setProperty('--nav-ring', /^#[0-9a-f]{6}$/i.test(ring) ? ring : '#fff');
        document.documentElement.removeAttribute('awaiting-gaia');
        document.documentElement.toggleAttribute('boot-splash', bootSplash);
        document.documentElement.toggleAttribute('recents', recents);
        document.documentElement.toggleAttribute('dark-surface', dark);
        document.documentElement.toggleAttribute('lock-surface', lockscreen);
        document.documentElement.dataset.navApp = lockscreen || recents || home ? '' : appId;
        document.documentElement.toggleAttribute('tray-open', trayOpen);
        document.documentElement.toggleAttribute('power-splash', powerSplash);
        document.documentElement.toggleAttribute('home-active', home);
        document.documentElement.toggleAttribute('keyboard-visible', keyboardVisible);
        if (keyboardVisible) {
          const label = Runtime.values['language.current']?.startsWith('fr') ? 'Masquer le clavier' : 'Hide keyboard';
          const button = document.getElementById('hide-keyboard');
          button.title = label;
          button.setAttribute('aria-label', label);
        }
        resize();
      };
      window.setHomeScrollBottom = (bottom, editing) => {
        document.documentElement.toggleAttribute('home-editing', editing);
        document.documentElement.toggleAttribute('home-at-bottom', bottom);
      };
      if (Services.env.get('VULPES_FULLSCREEN') === '1') window.fullScreen = true;
      resize();
    }

    // Unlike a Firefox tab, this browser has no tab manager to activate it.
    // Wayland otherwise leaves its documents hidden and CSS animations paused.
    const activate = () => {
      if (Services.env.get('VULPES_FULLSCREEN') === '1') window.browsingContext.isActive = true;
      browser.docShellIsActive = true;
    };
    browser.addEventListener('XULFrameLoaderCreated', activate);
    browser.addEventListener('DidChangeBrowserRemoteness', activate);
    browser.addProgressListener(
      {
        QueryInterface: ChromeUtils.generateQI([
          'nsIWebProgressListener',
          'nsISupportsWeakReference',
        ]),
        onLocationChange: activate,
        onStateChange: activate,
      },
      Ci.nsIWebProgress.NOTIFY_LOCATION | Ci.nsIWebProgress.NOTIFY_STATE_WINDOW,
    );
    activate();
    window.addEventListener('activate', activate);
    window.addEventListener('sizemodechange', activate);
    window.addEventListener('MozAfterPaint', activate, { once: true });
    // The fullscreen widget is mapped asynchronously under Wayland.
    if (Services.env.get('VULPES_FULLSCREEN') === '1') window.setTimeout(activate, 1000);
    const nativeTouch = Services.env.get('VULPES_NATIVE_TOUCH') === '1';
    Services.ppmm.sharedData.set('vulpes:native-touch', nativeTouch);
    if (!nativeTouch) {
      browser.browsingContext.inRDMPane = true;
      browser.browsingContext.setRDMPaneMaxTouchPoints(1);
      browser.browsingContext.touchEventsOverride = 'enabled';
    }
    Services.ppmm.sharedData.set('vulpes:host-contexts', [browser.browsingContext.id]);
    Services.ppmm.sharedData.flush();
    browser.loadURI(
      Services.io.newURI(Runtime.apps.find((app) => app.id === 'system').origin + '/index.html'),
      {
        triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
      },
    );
    window.hostReady = true;
    // Standalone windows have no SessionStore to release extension startup.
    // Firefox exposes this notification for embedders (e.g. Firefox Reality).
    Services.obs.notifyObservers(null, 'extensions-late-startup');
    const pruneTimer = setInterval(() => Views.prune(), 1000);
    window.addEventListener('unload', () => clearInterval(pruneTimer), { once: true });
    const hideKeyboard = document.getElementById('hide-keyboard');
    hideKeyboard.addEventListener('pointerdown', event => event.preventDefault());
    hideKeyboard.addEventListener('click', () => Runtime.input.hide());
    const home = document.getElementById('home');
    let holdTimer,
      held = false;
    home.title = 'Accueil · maintenir pour les applications ouvertes (Ctrl+Espace)';
    home.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !Runtime.power.screenEnabled) return;
      held = false;
      home.setPointerCapture(event.pointerId);
      holdTimer = setTimeout(() => {
        if (!Runtime.power.screenEnabled) return;
        held = true;
        Views.hideAll();
        Runtime.broadcast('holdhome', {}, 'system');
      }, 650);
    });
    const cancel = () => clearTimeout(holdTimer);
    home.addEventListener('contextmenu', event => event.preventDefault());
    home.addEventListener('pointerup', cancel);
    home.addEventListener('pointercancel', cancel);
    home.addEventListener('click', () => {
      if (!held && Runtime.power.screenEnabled) {Views.hideAll();Runtime.broadcast('home', {}, 'system');}
      held = false;
    });
    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey && event.code === 'Space') {
        event.preventDefault();
        Views.hideAll();
        Runtime.broadcast('holdhome', {}, 'system');
      }
    });
    dump('VULPES CURRENT HOST ' + Services.appinfo.platformVersion + '\n');
  } catch (error) {
    console.error(error);
    dump('VULPES HOST ERROR ' + error + '\n' + error.stack + '\n');
  }
});
