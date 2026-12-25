// Shared editing operations for the desktop actor and Android content bridge.
// DOM Range.toString() omits BRs. The keyboard needs one offset per line break.
function editableSegments(root) {
  const walker = root.ownerDocument.createTreeWalker(root, 5); // elements and text
  const parts = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeType === 3) parts.push({node, text:node.data});
    else if (node.localName === 'br' && node.getAttribute('type') !== '_moz')
      parts.push({node, text:'\n'});
  }
  return parts;
}
function editableText(root) {
  return editableSegments(root).map(part => part.text).join('');
}
function editablePoint(root, index) {
  for (const {node, text} of editableSegments(root)) {
    if (index <= text.length) {
      if (node.nodeType === 3) return [node, index];
      return [node.parentNode, Array.prototype.indexOf.call(node.parentNode.childNodes, node) + index];
    }
    index -= text.length;
  }
  return [root, root.childNodes.length];
}
export class InputEditor {
  constructor(win) { this.contentWindow=win; this.document=win.document; this.editing=false; }
  focus(element) { this.inputElement=element; }
  state() {
    const e=this.inputElement;
    const text=e.isContentEditable ? editableText(e) : e.value;
    const selection=this.contentWindow.getSelection();
    let start=e.selectionStart ?? text.length, end=e.selectionEnd ?? start;
    if(e.isContentEditable && selection.rangeCount && e.contains(selection.anchorNode) && e.contains(selection.focusNode)) {
      const range=this.document.createRange();range.selectNodeContents(e);
      range.setEnd(selection.anchorNode,selection.anchorOffset);start=editableText(range.cloneContents()).length;
      range.setEnd(selection.focusNode,selection.focusOffset);end=editableText(range.cloneContents()).length;
      [start,end]=[Math.min(start,end),Math.max(start,end)];
    }
    const recipient = e.classList.contains('recipient');
    const multiline = e.isContentEditable && e.getAttribute('aria-multiline') === 'true';
    return {type:e.isContentEditable?'contenteditable':e.localName,inputType:e.type || (recipient ? 'tel' : multiline ? 'textarea' : 'text'),
      inputMode:e.inputMode || (e.getAttribute('x-inputmode') === '-moz-sms' ? '-moz-sms' : e.classList.contains('recipient') ? 'tel' : ''),
      text:e.type==='password'?'':text,selectionStart:start,selectionEnd:end};
  }
  edit(p) {
    const e=this.inputElement,win=this.contentWindow;
    if(!e?.isConnected || this.document.hidden) throw Error('INPUT_CONTEXT_EXPIRED');
    this.editing=true;
    try {e.focus();} finally {this.editing=false;}
    // A touch can focus a new contenteditable while Gecko retains the previous
    // field's selection. execCommand follows that selection, not activeElement.
    if(e.isContentEditable) {
      const selection=win.getSelection();
      if(!e.contains(selection.anchorNode) || !e.contains(selection.focusNode)) {
        const range=this.document.createRange();
        range.selectNodeContents(e);range.collapse(false);
        selection.removeAllRanges();selection.addRange(range);
      }
    }
    if(p.operation==='key') {
      let key=typeof p.key==='object'?p.key.key:p.key;
      if(key===8 || key==='Backspace') this.document.execCommand('delete');
      else if(key===13 || key==='Enter') {
        // Software Enter edits the field or submits its form. Synthetic keyboard
        // events enter native key-binding IPC on the standalone Wayland host.
        if(e.isContentEditable || e.localName==='textarea') this.document.execCommand('insertLineBreak');
        else if(e.localName==='input' && e.form) e.form.requestSubmit();
      } else {
        const text=typeof key==='string'?key:String.fromCodePoint(p.charCode || key);
        if(text.length>16) throw Error('INVALID_VALUE');
        this.document.execCommand('insertText',false,text);
      }
    } else if(['selection','replace'].includes(p.operation)) {
      const state=this.state();
      const start=p.operation==='selection'?p.start:state.selectionStart+(p.offset||0);
      const length=p.length||0;
      if(!Number.isInteger(start)||!Number.isInteger(length)||start<0||length<0||start+length>(e.isContentEditable ? state.text.length : e.value.length)) throw Error('INVALID_VALUE');
      if(e.isContentEditable) {
        const range=this.document.createRange();
        range.setStart(...editablePoint(e,start));range.setEnd(...editablePoint(e,start+length));
        win.getSelection().removeAllRanges();win.getSelection().addRange(range);
      } else e.setSelectionRange(start,start+length);
      if(p.operation==='replace') {
        if(typeof p.text!=='string'||p.text.length>4096) throw Error('INVALID_VALUE');
        this.document.execCommand('insertText',false,p.text);
      }
    } else throw Error('METHOD_NOT_SUPPORTED');
    return this.state();
  }
}
