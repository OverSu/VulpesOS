import { Runtime } from 'resource://vulpes/host/Runtime.sys.mjs';
export class VulpesParent extends JSWindowActorParent {
  receiveMessage(message) {
    if (message.name === 'Vulpes:ActivateInput') {
      const app = Runtime.identity(this);
      const browser = this.browsingContext.top.embedderElement;
      if (app && app.id !== 'keyboard' && browser?.id === 'system' &&
          browser.ownerDocument.hasFocus() && this.browsingContext.isActive) {
        browser.focus({preventScroll:true});
      }
      return;
    }
    if(message.name==='Vulpes:InputFocus') {Runtime.input.changed(this,message.data);return;}
    if (message.name !== 'Vulpes:Request') throw new Error('Unknown host message');
    return Runtime.request(this, message.data);
  }
  releaseCaret() {
    if (!this.manager.isClosed) this.sendAsyncMessage('Vulpes:ReleaseCaret');
  }
  didDestroy() {
    Runtime.cleanup(this);
  }
}
