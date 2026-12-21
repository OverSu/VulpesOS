/* global FxAccountsIACHelper, FxaMenu */

'use strict';

require(['shared/lazy_loader'], function(LazyLoader) {
  LazyLoader.load([
    '/shared/js/fxa_iac_client.js',
    '/shared/js/text_normalizer.js',
    'js/firefox_accounts/menu.js'
  ], function fxa_menu_loaded() {
    FxaMenu.init(FxAccountsIACHelper);
  });
});
