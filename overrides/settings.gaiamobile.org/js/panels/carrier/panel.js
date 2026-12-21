define(function(require) {
  'use strict';
  var SettingsPanel = require('modules/settings_panel');
  return function() {
    var adapter = window.VulpesMobileSettings?.panels.carrier || window.VulpesDesktopCarrierPanel;
    if (adapter) return SettingsPanel(adapter());
    return SettingsPanel({onInit: function() {
      return new Promise(function(resolve, reject) {
        require(['panels/carrier/carrier'], function(carrier) {
          try { carrier.init(); resolve(); } catch (error) { reject(error); }
        }, reject);
      });
    }});
  };
});
