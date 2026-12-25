import {InputEditor} from 'resource://vulpes/services/input-editor.mjs';
import {frameUnobscured} from 'resource://vulpes/services/view-visibility.mjs';
import {requestMediaPermission} from 'resource://vulpes/services/media-permission.mjs';
import {installSargoCaret} from './sargo-caret.sys.mjs';
export class VulpesChild extends JSWindowActorChild {
  handleEvent(event) {
    // A touch on the welcome search field may be the start of a scroll.
    // Gecko sends focus/click after a tap, and cancels the pointer on a pan.
    if (event.type === 'pointerdown' && event.pointerType === 'touch' &&
        this.document.location.hostname === 'search.localhost' &&
        this.document.location.pathname === '/home/index.html') return;
    if (event.type === 'vulpes-address-focus' &&
        (this.browsingContext.parent || this.document.location.origin !== 'http://system.localhost:8765' ||
         this.document.hidden || event.target !== this.document.activeElement ||
         !event.target.matches?.('#rocketbar.active #rocketbar-input'))) return;
    if(['focusin','pointerdown','click','vulpes-address-focus'].includes(event.type)) {
      if(this._editor?.editing) return;
      if(!Services.cpmm.sharedData.get('vulpes:native-input')) return;
      let element=event.target;
      if(element?.isContentEditable) element=element.closest('[contenteditable=true]') || element;
      const editable=element?.isContentEditable || (['input','textarea'].includes(element?.localName) && !['button','submit','range','checkbox','radio','date','time','datetime-local','file'].includes(element.type));
      if(!editable || element.disabled || element.readOnly) {
        // Dismissing on pointerdown moves buttons before pointerup and loses
        // the click. Composer actions may also explicitly retain the editor.
        if(event.type==='click' && !element?.closest?.('[data-vulpes-keep-input]'))
          this.sendAsyncMessage('Vulpes:InputFocus',null);
        return;
      }
      if (event.isTrusted && event.type === 'pointerdown' && !this.document.hasFocus()) {
        this.sendAsyncMessage('Vulpes:ActivateInput');
      }
      this.editor.focus(element);
      this.setCaretField?.(element);
      this.sendAsyncMessage('Vulpes:InputFocus',this.inputState());
      return;
    }
    if (event.type !== 'DOMDocElementInserted') return;
    const win = this.contentWindow;
    if (Services.cpmm.sharedData.get('vulpes:sargo-caret')) this.setCaretField = installSargoCaret(win);
    const request = (data) =>
      new win.Promise((resolve, reject) => {
        try {
          this.sendQuery('Vulpes:Request', Cu.cloneInto(data, {})).then(
            (value) => resolve(Cu.cloneInto(value, win)),
            () => reject(new win.DOMException('The host connection closed', 'AbortError')),
          );
        } catch (_) {
          reject(new win.DOMException('Invalid message', 'DataCloneError'));
        }
      });
    Cu.exportFunction(request, win.navigator, { defineAs: 'vulpesRequest' });
    Cu.exportFunction(
      (frame, data) => {
        const native = Cu.unwaiveXrays(frame);
        if (native.ownerDocument !== this.document || native.localName !== 'iframe')
          throw new win.DOMException('Invalid view', 'SecurityError');
        const params = Cu.cloneInto(data, {});
        params.contextId = native.browsingContext.id;
        if (params.operation === 'geometry') {
          const bounds = native.getBoundingClientRect();
          const left = Math.max(0, bounds.left);
          let top = Math.max(0, bounds.top);
          let bottom = Math.min(win.innerHeight, bounds.bottom);
          if (this.document.location.hostname === 'system.localhost') {
            // The native surface sits above Gaia. Leave the confirmation banner
            // exposed without hiding the part of the page above it.
            const banner = this.document.querySelector('#screen > gaia-toast.banner');
            if (banner?.checkVisibility({checkOpacity:true, checkVisibilityCSS:true})) {
              const footer = banner.getBoundingClientRect();
              if (footer.bottom > top && footer.right > left && footer.left < bounds.right)
                bottom = Math.min(bottom, footer.top);
            }
            const bar = this.document.getElementById('statusbar');
            if (bar?.checkVisibility({checkOpacity:true, checkVisibilityCSS:true})) {
              const header = bar.getBoundingClientRect();
              if (header.top <= top && header.width > 0) top = Math.max(top, header.bottom);
            }
          }
          // Gaia's collapsing toolbar can scroll the iframe above the viewport.
          // Hit-test and position the native view within the same visible rectangle.
          const rect = {left, top, width: Math.min(win.innerWidth, bounds.right) - left,
                        height: bottom - top};
          const unobscured = frameUnobscured(this.document, native, rect);
          params.geometry = {
            left: rect.left + win.mozInnerScreenX,
            top: rect.top + win.mozInnerScreenY,
            width: rect.width,
            height: rect.height,
            visible:
              unobscured &&
              native.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
          };
        }
        return request(Cu.cloneInto({ version: 1, id: 0, method: 'views.request', params }, win));
      },
      win.navigator,
      { defineAs: 'vulpesFrameRequest', allowCrossOriginArguments: true },
    );
    Cu.exportFunction(
      (id) => {
        for (const frame of this.document.querySelectorAll('iframe'))
          if (frame.browsingContext?.id === id) return frame;
        return null;
      },
      win.navigator,
      { defineAs: 'vulpesFrameForContext' },
    );
  }
  get editor() { return this._editor ||= new InputEditor(this.contentWindow); }
  inputState() { return this.editor.state(); }
  edit(params) { return this.editor.edit(params); }
  receiveMessage(message) {
    if (message.name === 'Vulpes:ReleaseCaret') {
      this.setCaretField?.(null);
      return;
    }
    if (message.name === 'Vulpes:MediaPermission') {
      if (this.document.location.hostname !== 'system.localhost' || this.browsingContext.parent)
        throw new Error('Invalid permission UI');
      return requestMediaPermission(this.contentWindow, message.data, value => Cu.cloneInto(value, this.contentWindow));
    }
    if(message.name==='Vulpes:Edit') return this.edit(message.data);
    if (message.name === 'Vulpes:ViewState') {
      const frame = Array.from(this.document.querySelectorAll('iframe')).find(
        f => f.browsingContext?.id === message.data.contextId);
      if (!frame?.isConnected) return {visible:false};
      const win = this.contentWindow, rect = frame.getBoundingClientRect();
      // App chrome (the status bar and browser controls) legitimately covers
      // the corners of a mozbrowser iframe. Requiring every corner to hit the
      // iframe hid the external browser completely, leaving a white page for
      // sites such as YouTube. The centre plus one side sample is sufficient
      // to prove that the content viewport is visible.
      const samples = [[.5,.5],[.05,.5],[.95,.5],[.5,.05],[.5,.95]];
      const hits = samples.reduce((count,[x,y]) => count +
        (this.document.elementFromPoint(rect.left+rect.width*x,rect.top+rect.height*y)===frame ? 1 : 0), 0);
      const visible = !this.document.hidden && frame.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) &&
        hits >= 2;
      let toastBottom = 0;
      let top = Math.max(0,rect.top);
      // Gaia's status bar belongs above all app content, including native web views.
      if (this.document.location.hostname === 'system.localhost') {
        const toast = this.document.querySelector('#notification-toaster.displayed');
        if (toast) toastBottom = toast.getBoundingClientRect().bottom + win.mozInnerScreenY;
        const bar=this.document.getElementById('statusbar');
        if (bar?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) {
          const r=bar.getBoundingClientRect();
          if (r.width>0 && r.bottom>top && r.top<=top) top=r.bottom;
        }
      }
      return {visible,toastBottom,left:Math.max(0,rect.left)+win.mozInnerScreenX,
        top:top+win.mozInnerScreenY,right:Math.min(win.innerWidth,rect.right)+win.mozInnerScreenX,
        bottom:Math.min(win.innerHeight,rect.bottom)+win.mozInnerScreenY};
    }
    if (message.name === 'Vulpes:TrayBackdropTarget') {
      return !this.browsingContext.parent && this.document.location.origin === 'http://system.localhost:8765' &&
        Array.from(this.document.querySelectorAll('#screen:not(.locked) .appWindow.active > .browser-container > iframe'))
          .some(frame => frame.browsingContext?.id === message.data.contextId);
    }
    if (message.name === 'Vulpes:TrayBackdrop') {
      if (this.browsingContext.parent || this.document.location.origin !== 'http://system.localhost:8765') return;
      const {contextId, blob, left, top, width, height} = message.data;
      if (this.trayBackdrop?.contextId === contextId) {
        this.trayBackdrop.image.remove();
        this.contentWindow.URL.revokeObjectURL(this.trayBackdrop.url);
        this.trayBackdrop = null;
      }
      if (!blob || !this.document.querySelector('#screen:is(.utility-tray,.utility-tray-in-transition):not(.locked)')) return;
      const frame = Array.from(this.document.querySelectorAll('.appWindow.active > .browser-container > iframe'))
        .find(node => node.browsingContext?.id === contextId);
      if (!frame) return;
      const bounds = frame.parentElement.getBoundingClientRect();
      const image = this.document.createElement('img');
      image.className = 'vulpes-tray-backdrop';
      image.alt = '';
      Object.assign(image.style,{position:'absolute',pointerEvents:'none',left:(left-bounds.left)+'px',
        top:(top-bounds.top)+'px',width:width+'px',height:height+'px'});
      const url = this.contentWindow.URL.createObjectURL(blob);
      image.src = url;
      frame.after(image);
      this.trayBackdrop = {contextId, image, url};
      return;
    }
    if (message.name === 'Vulpes:CatalogueBackdrop') {
      const frame = this.document.getElementById('catalogue');
      if (this.document.location.hostname !== 'marketplace.localhost' ||
          !frame || frame.browsingContext?.id !== message.data.contextId) return;
      const urls = this.contentWindow.URL;
      const url = urls.createObjectURL(message.data.blob);
      frame.style.background = 'center / 100% 100% no-repeat url("' + url + '")';
      if (this.catalogueBackdropURL) urls.revokeObjectURL(this.catalogueBackdropURL);
      this.catalogueBackdropURL = url;
      return;
    }
    if (message.name === 'Vulpes:ViewAlive') {
      return Array.from(this.document.querySelectorAll('iframe')).some(
        (frame) => frame.isConnected && frame.browsingContext?.id === message.data.contextId,
      );
    }
    if (message.name !== 'Vulpes:Event') return;
    const win = this.contentWindow;
    win.dispatchEvent(
      new win.CustomEvent('vulpes-service-event', { detail: Cu.cloneInto(message.data, win) }),
    );
  }
}
