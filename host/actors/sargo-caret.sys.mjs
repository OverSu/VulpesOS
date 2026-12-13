// The Wayland keyboard can hold widget focus while Gaia keeps the DOM selection.
// Use the editor's range so line wrapping, scrolling and masked text stay native.
export function installSargoCaret(win, {followDocumentFocus = true} = {}) {
  const doc = win.document;
  let caret, pending, keyboardField;
  function paint() {
    pending = false;
    if (caret) { caret.hidden = true; caret.style.display = 'none'; }
    const field = keyboardField?.isConnected ? keyboardField : followDocumentFocus && doc.activeElement;
    if (!keyboardField && !doc.hasFocus()) return;
    if (doc.hidden || !field || field.disabled || field.readOnly ||
        !(field.isContentEditable || field.matches('textarea,input:is([type=text],[type=search],[type=email],[type=url],[type=tel],[type=password],:not([type]))')) ||
        !field.checkVisibility({checkOpacity:true, checkVisibilityCSS:true})) return;
    const selection = field.isContentEditable ? win.getSelection() : field.editor?.selection;
    if (selection?.rangeCount && !selection.isCollapsed) return;
    let range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (field.isContentEditable && range && !field.contains(range.startContainer)) range = null;
    // On first touch Gecko can leave an empty editor without a range until typing.
    if (!range && (field.isContentEditable ? field.textContent : field.value)) return;
    let rect = range?.getClientRects()[0];
    // Before a BR the insertion point is an element boundary. A collapsed
    // Range may have no rectangle there, although the line break has one.
    if (!rect?.height && field.isContentEditable && range) {
      const node = range.startContainer;
      const next = node.childNodes[range.startOffset];
      if (next?.localName === 'br') rect = next.getBoundingClientRect();
      else if (node.nodeType === 1 && node !== field && !node.textContent)
        rect = node.getClientRects()[0];
    }
    const box = field.getBoundingClientRect();
    const style = win.getComputedStyle(field);
    const height = rect?.height || parseFloat(style.fontSize);
    let x = rect?.left;
    if (!rect?.height) {
      // Gecko includes padding in clientLeft for native text controls.
      // Resolve the empty line from its CSS content box, counting padding once.
      const left = box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const right = box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
      const rtl = style.direction === 'rtl';
      const alignRight = style.textAlign === 'right' ||
        (style.textAlign === 'start' && rtl) || (style.textAlign === 'end' && !rtl);
      const indent = parseFloat(style.textIndent) || 0;
      x = style.textAlign === 'center' ? (left + right) / 2 :
        alignRight ? right : left;
      x += (rtl ? -indent : indent) - field.scrollLeft;
    }
    const multiline = field.isContentEditable || field.localName === 'textarea';
    const lineHeight = parseFloat(style.lineHeight) || height;
    const firstLine = box.top + parseFloat(style.borderTopWidth) +
      parseFloat(style.paddingTop) + (lineHeight - height) / 2 - field.scrollTop;
    const y = rect?.height ? rect.top : multiline ? firstLine : box.top + (box.height - height) / 2;
    if (x < box.left - 1 || x > box.right || y + height <= box.top || y >= box.bottom) return;
    if (!caret) {
      caret = doc.createElement('span');
      caret.setAttribute('aria-hidden','true');
      caret.setAttribute('data-vulpes-caret','');
      doc.documentElement.append(caret);
    }
    const color = style.caretColor === 'auto' ? style.color : style.caretColor;
    caret.style.cssText = 'all:initial;position:fixed;pointer-events:none;z-index:2147483647;width:2px;' +
      'left:' + x + 'px;top:' + Math.max(y,box.top) + 'px;height:' +
      (Math.min(y+height,box.bottom)-Math.max(y,box.top)) + 'px;background-color:' + color;
    caret.hidden = false;
  }
  function schedule() {
    if (!pending) { pending = true; win.requestAnimationFrame(paint); }
  }
  for (const event of ['focusin','focusout','input','selectionchange','select','pointerup','scroll','resize','visibilitychange'])
    win.addEventListener(event,schedule,true);
  return field => {
    keyboardField = field;
    schedule();
  };
}
