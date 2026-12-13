define(function(require) {
  'use strict';

  var SettingsPanel = require('modules/settings_panel');
  var ScreenLock = require('panels/screen_lock/screen_lock');

  var DialogService = require('modules/dialog_service');

  function addFingerprintControls(panel, lifecycle) {
    var request = navigator.mozSettings.createLock().get('deviceinfo.hardware');
    request.onsuccess = function() {
      if (request.result['deviceinfo.hardware'] !== 'Tundra / Sargo') {
        return;
      }

      var list = panel.querySelector('ul');
      function addRow() {
        var row = document.createElement('li');
        row.className = 'lockscreen-enabled';
        list.appendChild(row);
        return row;
      }

      var toggle = document.createElement('gaia-switch');
      toggle.setAttribute('disabled', '');
      toggle.setAttribute('aria-disabled', 'true');
      var label = document.createElement('label');
      label.setAttribute('data-l10n-id', 'vulpes-fingerprint-lock');
      toggle.appendChild(label);
      addRow().appendChild(toggle);

      var row = addRow();
      var button = document.createElement('button');
      button.setAttribute('data-l10n-id', 'vulpes-fingerprint-configure');
      row.appendChild(button);
      var names = document.createElement('div');
      row.appendChild(names);
      var draft = localStorage.getItem('vulpes.fingerprint.draftName') || '';
      function call(action, params) {
        return VulpesCompat.call('platform.fingerprint', Object.assign({action: action}, params));
      }
      const pinKey = 'lockscreen.passcode-lock.enabled';
      async function hasCode() {
        const result = await navigator.mozSettings.createLock().get(pinKey);
        return result[pinKey] === true;
      }
      async function createCode() {
        const result = await DialogService.show('screenLock-passcode', {mode: 'create'});
        return result.type === 'submit' && await hasCode();
      }
      const setupCode = document.createElement('button');
      setupCode.setAttribute('data-l10n-id', 'new-passcode');
      setupCode.hidden = true;
      row.insertBefore(setupCode, names);
      setupCode.onclick = createCode;
      function refresh() {
        return call('list').then(async function(result) {
          const secured = result.enabled && await hasCode();
          setupCode.hidden = !result.enabled || secured;
          for (const selector of ['.passcode-enable', '.lockscreen-enable']) {
            panel.querySelector(selector).toggleAttribute('disabled', secured);
          }
          names.replaceChildren();
          for (const record of result.records) {
            const remove = document.createElement('button');
            remove.type = 'button';
            document.l10n.setAttributes(remove, 'vulpes-fingerprint-delete', {name: record.name});
            remove.onclick = async function() {
              const reply = await DialogService.confirm({
                id: 'vulpes-fingerprint-delete-confirm', args: {name: record.name}
              }, {submitButton: {id: 'delete', style: 'danger'}, cancelButton: 'cancel'});
              if (reply.type !== 'submit') return;
              try {
                await call('delete', {id: record.id});
              } catch {
                await DialogService.alert('vulpes-fingerprint-delete-failed');
              }
              await refresh();
            };
            names.appendChild(remove);
          }
          toggle.checked = result.enabled;
          toggle.toggleAttribute('disabled', !result.names.length);
          toggle.setAttribute('aria-disabled', String(!result.names.length));
        });
      }
      toggle.addEventListener('change', async function() {
        toggle.setAttribute('disabled', '');
        try {
          const enable = toggle.checked;
          if (enable && !await hasCode() && !await createCode()) return;
          await call('configure', {enabled: enable});
        } finally {
          await refresh();
        }
      });
      navigator.mozSettings.addObserver(pinKey, () => refresh().catch(console.error));
      refresh().catch(function() {});

      async function capture(value) {
        var view = document.createElement('form');
        view.setAttribute('role', 'dialog');
        view.dataset.type = 'confirm';
        view.innerHTML = '<section><h1></h1><p><img width="72" height="72" alt="" ' +
          'src="/resources/fingerprint.svg"><span role="status" aria-live="polite"></span>' +
          '<progress hidden></progress></p></section><menu><button type="button"></button></menu>';
        view.querySelector('h1').textContent = value;
        var message = view.querySelector('[role=status]');
        var meter = view.querySelector('progress');
        var close = view.querySelector('button');
        close.setAttribute('data-l10n-id', 'cancel');
        panel.appendChild(view);
        button.disabled = true;
        var token;
        var finished = false;
        var removed = false;
        function dismiss() {
          if (removed) return;
          removed = true;
          if (!finished && token) call('cancel', {token: token}).catch(function() {});
          view.remove();
          button.disabled = false;
          lifecycle.close = null;
          document.removeEventListener('visibilitychange', onVisibility);
        }
        function onVisibility() {
          if (document.hidden) dismiss();
        }
        close.onclick = dismiss;
        lifecycle.close = dismiss;
        document.addEventListener('visibilitychange', onVisibility);
        function show(id, args) {
          document.l10n.setAttributes(message, 'vulpes-fingerprint-' + id, args);
        }
        show('starting');
        try {
          var result = await call('start', {name: value});
          token = result.token;
          if (removed) {
            await call('cancel', {token: token});
            return;
          }
          while (!removed) {
            result = await call('status', {token: token});
            if (removed) return;
            if (result.state === 'complete') {
              finished = true;
              show('complete');
              await refresh();
              draft = value;
              localStorage.removeItem('vulpes.fingerprint.draftName');
              break;
            }
            if (result.state === 'ready') show('touch');
            if (result.state === 'reading') {
              if (meter.hidden) meter.max = result.remaining + 1;
              meter.hidden = false;
              meter.value = meter.max - result.remaining;
              show(result.remaining ? 'remaining' : 'finishing', {n:result.remaining});
            }
            if (['failed','cancelled','cancelling'].includes(result.state)) throw Error(result.state);
            await new Promise(function(resolve) { setTimeout(resolve, 350); });
          }
        } catch (error) {
          if (removed) return;
          if (token && !finished) call('cancel', {token:token}).catch(function() {});
          show(String(error).includes('LIMIT') ? 'limit' : 'failed');
        }
        if (!removed) close.setAttribute('data-l10n-id', 'done');
      }
      button.onclick = function() {
        DialogService.prompt('vulpes-fingerprint-name-help', {
          title: 'vulpes-fingerprint-configure',
          defaultValue: draft,
          focusInputOnOpen: true,
          submitButton: { id: 'done', style: 'recommend' }
        }).then(function(result) {
          if (result.type !== 'submit') return;
          var value = result.value.trim();
          if (value) capture(value);
        });
      };
    };
  }

  return function ctor_screenlock() {
    var screenLock = ScreenLock();
    var lifecycle = {};

    return SettingsPanel({
      onInit: function(panel) {
        var elements = {
          panel: panel,
          lockscreenEnable: panel.querySelector('.lockscreen-enable'),
          passcodeEnable: panel.querySelector('.passcode-enable'),
          passcodeEditButton: panel.querySelector('.passcode-edit')
        };
        screenLock.onInit(elements);
        addFingerprintControls(panel, lifecycle);
      },
      onBeforeHide: function() {
        if (lifecycle.close) lifecycle.close();
      }
    });
  };
});
