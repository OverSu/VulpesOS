define(['modules/dialog_panel','panels/simpin_dialog/simpin_dialog'],function() {
  'use strict';

  var DialogPanel = require('modules/dialog_panel');
  var SimPinDialog = require('panels/simpin_dialog/simpin_dialog');

  return function ctor_simpin_dialog() {
    var elements = {};
    return DialogPanel({
      onInit: function(panel) {
        this._method = '';
        this._simpinDialog = null;
        elements.panel = panel;
        // Filter before Gaia updates the Done button, including edits from an IME.
        panel.addEventListener('beforeinput', function(event) {
          if (event.target.matches('.sim-code-area input') && event.data &&
              !/[0-9]/.test(event.data) && event.inputType.startsWith('insert')) {
            event.preventDefault();
          }
        });
        panel.addEventListener('paste', function(event) {
          if (!event.target.matches('.sim-code-area input') || !event.clipboardData) return;
          const text = event.clipboardData.getData('text/plain');
          if (!/[^0-9]/.test(text)) return;
          event.preventDefault();
          const digits = text.replace(/[^0-9]/g, '');
          if (digits) panel.ownerDocument.execCommand('insertText', false, digits);
        });
        panel.addEventListener('input', function(event) {
          const field = event.target;
          if (!field.matches('.sim-code-area input') || !/[^0-9]/.test(field.value)) return;
          const digits = text => text.replace(/[^0-9]/g, '');
          const start = digits(field.value.slice(0, field.selectionStart)).length;
          const end = digits(field.value.slice(0, field.selectionEnd)).length;
          field.value = digits(field.value);
          field.setSelectionRange(start, end);
        }, true);
        elements.dialogTitle = panel.querySelector('gaia-header h1');
        elements.dialogDone = panel.querySelector('button[type="submit"]');
        elements.triesLeftMsg = panel.querySelector('.sim-triesLeft');
        elements.errorMsg = panel.querySelector('.sim-errorMsg');
        elements.errorMsgHeader = panel.querySelector('.sim-messageHeader');
        elements.errorMsgBody = panel.querySelector('.sim-messageBody');
        elements.pinArea = panel.querySelector('.sim-pinArea');
        elements.pinInput = elements.pinArea.querySelector('input');
        elements.pukArea = panel.querySelector('.sim-pukArea');
        elements.pukInput = elements.pukArea.querySelector('input');
        elements.newPinArea = panel.querySelector('.sim-newPinArea');
        elements.newPinInput = elements.newPinArea.querySelector('input');
        elements.confirmPinArea = panel.querySelector('.sim-confirmPinArea');
        elements.confirmPinInput =
          elements.confirmPinArea.querySelector('input');
      },
      onBeforeShow: function(panel, options) {
        options.cardIndex = options.cardIndex || 0;
        options.pinOptions = options.pinOptions || {};

        this._method = options.method;
        this._simpinDialog = SimPinDialog(elements);
        this._simpinDialog.init(options);
      },
      onShow: function() {
        if (this._method === 'unlock_puk' || this._method === 'unlock_puk2') {
          elements.pukInput.focus();
        } else {
          elements.pinInput.focus();
        } 
      },
      onSubmit: function() {
        return this._simpinDialog.verify();
      },
      onHide: function() {
        this._simpinDialog.clear();
      }
    });
  };
});
