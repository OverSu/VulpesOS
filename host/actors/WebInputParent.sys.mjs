import {Views} from 'resource://vulpes/host/Views.sys.mjs';
import {Runtime} from 'resource://vulpes/host/Runtime.sys.mjs';

export class WebInputParent extends JSWindowActorParent {
  receiveMessage(message) {
    if (message.name === 'Vulpes:OpenWebTab') {
      const context = this.browsingContext;
      if (context !== context.top || context.currentWindowGlobal !== this.manager) return;
      const entry = [...Views.entries.values()].find(view =>
        view.browser.browsingContext === context && view.browser.docShellIsActive && view.browser.style.visibility === 'visible');
      if (!entry || context.sandboxFlags) return;
      const uri = Services.io.newURI(message.data.url);
      if (!['http', 'https'].includes(uri.scheme)) return;
      Services.scriptSecurityManager.checkLoadURIWithPrincipal(this.manager.documentPrincipal, uri,
        Ci.nsIScriptSecurityManager.STANDARD, this.manager.innerWindowId);
      Runtime.broadcast('activity-view', {source:{name:'view', data:{type:'url', url:uri.spec,
        isPrivate:entry.browser.hasAttribute('disableglobalhistory')}}}, 'system');
      return;
    }
    if (message.name === 'Vulpes:WebActivate') {
      if (Runtime.identity(this) || !Runtime.inputIdentity(this)) return;
      for (const entry of Views.entries.values()) {
        if (entry.browser.browsingContext === this.browsingContext.top &&
            entry.browser.ownerDocument.hasFocus()) {
          entry.browser.focus();
          break;
        }
      }
      return;
    }
    if (message.name === 'Vulpes:WebDismissInput') {
      if (!Runtime.identity(this) && Runtime.inputIdentity(this) && Runtime.input.focus) {
        const owner = Runtime.input.focus.actor;
        if (owner.browsingContext.top === this.browsingContext.top ||
            (Runtime.identity(owner)?.id === 'system' &&
             owner.browsingContext.top.embedderElement.ownerDocument ===
               this.browsingContext.top.embedderElement.ownerDocument)) Runtime.input.hide();
      }
      return;
    }
    if (message.name !== 'Vulpes:InputFocus') throw Error('METHOD_NOT_SUPPORTED');
    if (Runtime.identity(this)) return; // Bundled apps already use VulpesChild.
    Runtime.input.changed(this, message.data);
    if (Runtime.input.focus?.actor === this && Services.ppmm.sharedData.get('vulpes:sargo-caret'))
      this.sendAsyncMessage('Vulpes:ShowWebCaret');
  }
  releaseCaret() {
    if (!this.manager.isClosed) this.sendAsyncMessage('Vulpes:ReleaseCaret');
  }
  didDestroy() { Runtime.input.cleanup(this); }
}
