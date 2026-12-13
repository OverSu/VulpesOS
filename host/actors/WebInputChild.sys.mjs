import {InputEditor} from 'resource://vulpes/services/input-editor.mjs';
import {installSargoCaret} from './sargo-caret.sys.mjs';

// Web pages may edit their focused field, but receive no Gaia service bridge.
export class WebInputChild extends JSWindowActorChild {
  handleEvent(event) {
    // A touch on the welcome search field may be the start of a scroll.
    // Gecko sends focus/click after a tap, and cancels the pointer on a pan.
    if (event.type === 'pointerdown' && event.pointerType === 'touch' &&
        this.document.location.hostname === 'search.localhost' &&
        this.document.location.pathname === '/home/index.html') return;
    if (this.editor?.editing) return;
    const contexts = Services.cpmm.sharedData.get('vulpes:host-contexts') || [];
    if (!contexts.includes(this.browsingContext.top.id)) return;
    if (event.type === 'click' && event.isTrusted && !event.defaultPrevented && event.button === 0 &&
        this.browsingContext === this.browsingContext.top && !this.document.sandboxFlags) {
      const link = event.composedPath().find(node => node.matches?.('a[href],area[href]'));
      const target = link?.getAttribute('target') ?? this.document.querySelector('base[target]')?.target;
      if (target?.toLowerCase() === '_blank' && link && !link.hasAttribute('download') &&
          ['http:', 'https:'].includes(link.protocol)) {
        event.preventDefault();
        this.sendAsyncMessage('Vulpes:OpenWebTab', {url:link.href});
      }
    }
    if (!Services.cpmm.sharedData.get('vulpes:native-input')) return;
    // Standalone web views have no Firefox tabbrowser to focus their embedder.
    // Keep Gecko's picker focus checks intact by activating only a touched view.
    if (event.isTrusted && ['pointerdown','mousedown','click'].includes(event.type))
      this.sendAsyncMessage('Vulpes:WebActivate', null);
    let element = event.composedPath()[0];
    if (element?.isContentEditable) element = element.closest('[contenteditable=true]') || element;
    const editable = element?.isContentEditable || element?.localName === 'textarea' ||
      (element?.localName === 'input' && ['text','search','email','url','tel','password','number'].includes(element.type));
    if (!editable || element.disabled || element.readOnly) {
      if (event.type === 'click' && event.isTrusted) this.sendAsyncMessage('Vulpes:WebDismissInput', null);
      return;
    }
    this.editor ||= new InputEditor(this.contentWindow);
    this.editor.focus(element);
    this.sendAsyncMessage('Vulpes:InputFocus', this.editor.state());
  }
  receiveMessage(message) {
    if (message.name === 'Vulpes:ShowWebCaret') {
      if (this.editor?.inputElement && Services.cpmm.sharedData.get('vulpes:sargo-caret')) {
        this.setCaretField ||= installSargoCaret(this.contentWindow, {followDocumentFocus:false});
        this.setCaretField(this.editor.inputElement);
      }
      return;
    }
    if (message.name === 'Vulpes:ReleaseCaret') {
      this.setCaretField?.(null);
      return;
    }
    if (message.name === 'Vulpes:PageIcon') {
      const doc = this.document;
      const origin = doc.location.origin;
      const candidates = [...doc.querySelectorAll('link[rel~="icon" i][href]')]
        .map(link => ({href:link.href, sizes:link.getAttribute('sizes') || ''}));
      candidates.push({href:origin + '/favicon.ico', sizes:''});
      return (async () => {
        for (const candidate of candidates.slice(0, 12)) {
          let url;
          try { url = new URL(candidate.href); } catch { continue; }
          if (url.origin !== origin || !['https:', 'http:'].includes(url.protocol)) continue;
          const image = doc.createElement('img');
          image.src = url.href;
          try { await image.decode(); } catch { continue; }
          if (image.naturalWidth) return {href:url.href, sizes:candidate.sizes};
        }
        return null;
      })();
    }
    if (message.name !== 'Vulpes:Edit' || !this.editor) throw Error('INPUT_CONTEXT_EXPIRED');
    return this.editor.edit(message.data);
  }
}
