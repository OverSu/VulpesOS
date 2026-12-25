// The desktop-only adapter for external web pages. A web page is loaded as a
// real top-level browser, never by removing CSP or frame-ancestors protection.
export const Views = {
  entries: new Map(),
  async captureSystem(actor) {
    const context = actor.browsingContext;
    const uri = context?.currentWindowGlobal?.documentURI;
    if (!context || context.parent || uri?.scheme !== 'http' || uri?.host !== 'system.localhost' ||
        uri?.filePath !== '/index.html') {
      throw new Error('SCREENSHOT_NOT_AVAILABLE');
    }
    const doc = context.top.embedderElement?.ownerDocument;
    if (!doc?.defaultView) throw new Error('SCREENSHOT_NOT_AVAILABLE');
    const win = doc.defaultView;
    const bounds = new win.DOMRect(0, 0, win.innerWidth, win.innerHeight);
    const image = await win.browsingContext.currentWindowGlobal.drawSnapshot(bounds, win.devicePixelRatio, 'white');
    const canvas = doc.createElementNS('http://www.w3.org/1999/xhtml', 'canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d').drawImage(image, 0, 0);
    image.close();
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('SCREENSHOT_FAILED')), 'image/png');
    });
  },
  syncContext(entry) {
    const context=entry.browser.browsingContext;
    if (!context || context.id===entry.topContextId) return;
    // Site isolation may replace the top-level context on navigation.
    const contexts=Services.ppmm.sharedData.get('vulpes:host-contexts') || [];
    Services.ppmm.sharedData.set('vulpes:host-contexts',
      [...new Set(contexts.filter(id=>id!==entry.topContextId).concat(context.id))]);
    Services.ppmm.sharedData.flush();
    entry.topContextId=context.id;
    this.configureMobileContext(context);
  },
  configureMobileContext(context) {
    const version = Services.appinfo.platformVersion.split('.')[0] + '.0';
    // Keep the Linux platform token for mobile sites that classify browsers by OS.
    context.customUserAgent = 'Mozilla/5.0 (Linux; VulpesOS; Mobile; rv:' + version +
      ') Gecko/' + version + ' Firefox/' + version;
    context.inRDMPane = true;
    context.touchEventsOverride = 'enabled';
    if (!Services.ppmm.sharedData.get('vulpes:native-touch')) {
      context.setRDMPaneMaxTouchPoints(1);
    }
  },
  remove(id, entry) {
    const contextId = entry.topContextId;
    try {
      entry.browser.removeProgressListener(entry.listener);
    } catch (_) {} // Teardown may have detached its loader.
    if (entry.traySerial) this.trayBackdrop(entry, false).catch(console.warn);
    entry.browser.remove();
    this.entries.delete(id);
    Services.ppmm.sharedData.set(
      'vulpes:host-contexts',
      (Services.ppmm.sharedData.get('vulpes:host-contexts') || []).filter((id) => id !== contextId),
    );
    Services.ppmm.sharedData.flush();
  },
  hideAll() {
    for (const entry of this.entries.values()) {
      entry.browser.style.visibility = 'hidden';
      entry.browser.docShellIsActive = false;
    }
  },
  async catalogueBackdrop(entry) {
    const page = entry.browser.browsingContext?.currentWindowGlobal;
    if (entry.actor.manager.documentPrincipal.originNoSuffix !== 'http://marketplace.localhost:8765' ||
        page?.documentPrincipal.originNoSuffix !== 'https://vulpes-os.org' ||
        !page.documentURI.filePath.startsWith('/marketplace/')) return;
    const doc = entry.browser.ownerDocument;
    const image = await page.drawSnapshot(null, doc.defaultView.devicePixelRatio, 'white');
    try {
      const canvas = doc.createElementNS('http://www.w3.org/1999/xhtml', 'canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext('2d').drawImage(image, 0, 0);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (blob && entry.browser.browsingContext?.currentWindowGlobal === page)
        entry.actor.sendAsyncMessage('Vulpes:CatalogueBackdrop', {contextId:entry.context.id, blob});
    } finally { image.close(); }
  },
  async trayBackdrop(entry, covered) {
    const top = entry.actor.browsingContext.top;
    const owner = top.currentWindowGlobal;
    if (entry.actor.browsingContext !== top || owner?.documentPrincipal.originNoSuffix !== 'http://system.localhost:8765' ||
        owner.documentURI.filePath !== '/index.html') return;
    const system = owner.getActor('Vulpes');
    const serial = entry.traySerial = (entry.traySerial || 0) + 1;
    const contextId = entry.context.id;
    if (!covered) {
      system.sendAsyncMessage('Vulpes:TrayBackdrop', {contextId});
      return;
    }
    const browser = entry.browser;
    const page = browser.browsingContext?.currentWindowGlobal;
    if (!page || !['https','http'].includes(page.documentURI.scheme)) return;
    const rect = browser.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const doc = browser.ownerDocument;
    if (!await system.sendQuery('Vulpes:TrayBackdropTarget', {contextId}) || entry.traySerial !== serial) return;
    const bitmap = await page.drawSnapshot(null, 1, 'white');
    try {
      const canvas = doc.createElementNS('http://www.w3.org/1999/xhtml','canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext('2d').drawImage(bitmap, 0, 0);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (blob && entry.traySerial === serial && browser.isConnected &&
          browser.browsingContext?.currentWindowGlobal === page && top.currentWindowGlobal === owner &&
          doc.documentElement.hasAttribute('tray-cover')) {
        system.sendAsyncMessage('Vulpes:TrayBackdrop', {contextId, blob,
          left:rect.left, top:rect.top, width:rect.width, height:rect.height});
      }
    } finally { bitmap.close(); }
  },
  async layout(entry) {
    const geometry=entry.geometry;
    if (!geometry) return;
    let {left,top,width,height,visible}=geometry;
    let right=left+width,bottom=top+height,toastBottom=0;
    try {
      // A child document can remain visible while its owning Gaia app is hidden.
      // Check every embedding frame in its own process, up to the system app.
      for (let child=entry.actor.browsingContext;child.parent;child=child.parent) {
        const state=await child.parent.currentWindowGlobal.getActor('Vulpes').sendQuery(
          'Vulpes:ViewState',{contextId:child.id});
        visible=visible && state.visible;
        if (!visible) break;
        toastBottom=Math.max(toastBottom,state.toastBottom || 0);
        left=Math.max(left,state.left);top=Math.max(top,state.top);
        right=Math.min(right,state.right);bottom=Math.min(bottom,state.bottom);
      }
    } catch (_) {visible=false;}
    if (entry.geometry!==geometry || !entry.browser.isConnected) return;
    const shell=entry.browser.ownerDocument.defaultView;
    const bounds=shell.document.getElementById('screen').getBoundingClientRect();
    const x=shell.mozInnerScreenX+bounds.left,y=shell.mozInnerScreenY+bounds.top;
    left=Math.max(x,left);top=Math.max(y,top);
    right=Math.min(x+bounds.width,right);bottom=Math.min(y+bounds.height,bottom);
    if (shell.document.documentElement.hasAttribute('tray-cover')) visible = false;
    if (!visible && entry.browser.style.visibility === 'visible')
      this.catalogueBackdrop(entry).catch(error => console.warn('Catalogue backdrop:', error));
    Object.assign(entry.browser.style,{left:(left-x)+'px',top:(top-y)+'px',
      width:Math.max(0,right-left)+'px',height:Math.max(0,bottom-top)+'px',
      clipPath:toastBottom>top ? 'inset('+Math.min(bottom-top,toastBottom-top)+'px 0 0)' : '',
      visibility:visible && right>left && bottom>top?'visible':'hidden'});
    const active = entry.browser.style.visibility === 'visible';
    if (entry.browser.docShellIsActive !== active) entry.browser.docShellIsActive = active;
    // Remote Wayland surfaces need the same layout flush as the Gaia browser.
    entry.browser.getBoundingClientRect();
    entry.browser.frameLoader?.requestUpdatePosition?.();
  },
  prune() {
    for (const [id, entry] of this.entries) {
      this.syncContext(entry);
      if (!BrowsingContext.get(id)?.parent) {
        this.remove(id, entry);
        continue;
      }
      this.layout(entry);
      const document=entry.browser.browsingContext?.currentWindowGlobal;
      const page=document?.documentURI.spec || '';
      // A retry keeps the previous error document until the next navigation commits.
      if (document?.innerWindowId!==entry.previousDocumentId &&
          /^about:(neterror|certerror|tabcrashed)/.test(page) && entry.errorPage!==page) {
        entry.errorPage=page;
        try {entry.actor.sendAsyncMessage('Vulpes:Event',{type:'view',
          data:{contextId:id,type:'error',detail:{type:'other'}}});} catch (_) {}
      }
      // A detached iframe's BrowsingContext can outlive its DOM element.
      // Ask the trusted child actor about actual ownership, not just the BC tree.
      if (entry.checking) continue;
      entry.checking = true;
      entry.actor
        .sendQuery('Vulpes:ViewAlive', { contextId: id })
        .then(
          (alive) => {
            if (!alive && this.entries.get(id) === entry) this.remove(id, entry);
          },
          () => {
            if (this.entries.get(id) === entry) this.remove(id, entry);
          },
        )
        .finally(() => {
          entry.checking = false;
        });
    }
  },
  cleanup(actor) {
    for (const [id, entry] of this.entries)
      if (entry.actor === actor) {
        this.remove(id, entry);
      }
  },
  async request(actor, { contextId, operation, url, geometry, isPrivate }) {
    const context = BrowsingContext.get(contextId);
    if (!context || context.parent !== actor.browsingContext) throw new Error('INVALID_VIEW_OWNER');
    let entry = this.entries.get(contextId);
    if (entry && entry.actor !== actor) throw new Error('INVALID_VIEW_OWNER');
    if (operation === 'cancelTouch') {
      const target = entry ? entry.browser.browsingContext : context;
      return target.currentWindowGlobal
        .getActor('VulpesTouch')
        .sendQuery('Vulpes:CancelTouch', [
          { identifier: 0, offsetX: 0, offsetY: 0, radiiX: 1, radiiY: 1 },
        ]);
    }
    if (operation === 'capture') {
      const target = entry ? entry.browser.browsingContext : context;
      const doc = actor.browsingContext.top.embedderElement.ownerDocument;
      const image = await target.currentWindowGlobal.drawSnapshot(null, doc.defaultView.devicePixelRatio, 'white');
      const canvas = doc.createElementNS('http://www.w3.org/1999/xhtml', 'canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext('2d').drawImage(image, 0, 0);
      image.close();
      return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    }
    if (operation === 'open') {
      const uri = Services.io.newURI(url);
      if (!['http', 'https'].includes(uri.scheme)) throw new Error('URL_SCHEME_DENIED');
      if (!entry) {
        const shell = actor.browsingContext.top.embedderElement.ownerDocument.defaultView;
        const browser = shell.document.createXULElement('browser');
        browser.setAttribute('type', 'content');
        if (isPrivate === true) browser.setAttribute('disableglobalhistory', 'true');
        browser.setAttribute('remote', 'true');
        browser.setAttribute('remoteType', 'web');
        browser.setAttribute('maychangeremoteness', 'true');
        browser.style.cssText =
          'display:block;position:absolute;background:white;visibility:hidden';
        shell.document.getElementById('screen').append(browser);
        browser.suspendMediaWhenInactive = true;
        this.configureMobileContext(browser.browsingContext);
        const contexts = Services.ppmm.sharedData.get('vulpes:host-contexts') || [];
        Services.ppmm.sharedData.set(
          'vulpes:host-contexts',
          contexts.concat(browser.browsingContext.id),
        );
        Services.ppmm.sharedData.flush();
        const emit = (type, detail = {}) => {
          try {
            actor.sendAsyncMessage('Vulpes:Event', {
              type: 'view',
              data: { contextId, type, detail },
            });
          } catch (_) {}
        };
        const listener = {
          QueryInterface: ChromeUtils.generateQI([
            'nsIWebProgressListener',
            'nsISupportsWeakReference',
          ]),
          onLocationChange(progress, request, location) {
            if (!progress.isTopLevel) return;
            if (entry) {
              Views.syncContext(entry);
              if (entry.traySerial) Views.trayBackdrop(entry, false).catch(console.warn);
            }
            if (location.spec === 'about:blank') return; // Initial, uncommitted context.
            emit('locationchange', {
              url: location.spec,
              canGoBack: browser.canGoBack,
              canGoForward: browser.canGoForward,
            });
          },
          onStateChange(progress, request, flags, status) {
            if (!progress.isTopLevel || !(flags & Ci.nsIWebProgressListener.STATE_IS_WINDOW))
              return;
            if (flags & Ci.nsIWebProgressListener.STATE_START) emit('loadstart');
            if (flags & Ci.nsIWebProgressListener.STATE_STOP) {
              emit('loadend', { backgroundColor: 'rgb(255, 255, 255)' });
              emit('titlechange', browser.contentTitle || browser.currentURI.spec);
              const page = browser.browsingContext?.currentWindowGlobal;
              if (page && ['https', 'http'].includes(browser.currentURI.scheme)) {
                page.getActor('WebInput').sendQuery('Vulpes:PageIcon').then(icon => {
                  if (!icon || browser.browsingContext?.currentWindowGlobal !== page) return;
                  const href = new URL(icon.href);
                  if (href.origin === new URL(browser.currentURI.spec).origin)
                    emit('iconchange', {href:href.href, sizes:String(icon.sizes || '')});
                }).catch(() => {});
              }
              // Replacing a navigation cancels the previous request normally.
              if (!Components.isSuccessCode(status) && status !== Cr.NS_BINDING_ABORTED)
                emit('error', { type: 'other', status });
            }
          },
          onProgressChange() {},
          onStatusChange() {},
          onSecurityChange() {},
          onContentBlockingEvent() {},
        };
        browser.addProgressListener(listener);
        entry = {
          actor,
          browser,
          listener,
          context,
          url,
          topContextId: browser.browsingContext.id,
        };
        this.entries.set(contextId, entry);
      }
      entry.url = url;
      entry.errorPage=null;
      entry.previousDocumentId=entry.browser.browsingContext?.currentWindowGlobal?.innerWindowId;
      entry.browser.loadURI(uri, {
        triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
      });
      return null;
    }
    if (!entry) throw new Error('VIEW_NOT_FOUND');
    const browser = entry.browser;
    if (operation === 'geometry') {
      const { left, top, width, height, visible } = geometry || {};
      if (![left, top, width, height].every(Number.isFinite)) throw new Error('INVALID_GEOMETRY');
      entry.geometry={left,top,width,height,visible};
      await this.layout(entry);
      return null;
    }
    if (operation === 'back') {
      if (browser.canGoBack) browser.goBack();
      return null;
    }
    if (operation === 'forward') {
      if (browser.canGoForward) browser.goForward();
      return null;
    }
    if (operation === 'reload') {
      browser.reload();
      return null;
    }
    if (operation === 'stop') {
      browser.stop();
      return null;
    }
    if (operation === 'canGoBack') return browser.canGoBack;
    if (operation === 'canGoForward') return browser.canGoForward;
    if (operation === 'close') {
      this.remove(contextId, entry);
      return null;
    }
    throw new Error('METHOD_NOT_SUPPORTED');
  },
};
