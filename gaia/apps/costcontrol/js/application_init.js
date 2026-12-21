/* global CostControlApp */
'use strict';

if (window.VulpesPlatform === 'tundra' && window.VulpesNativeTelephony && !window.VulpesNativeRadioStatus) {
  // Sargo has live interface counters, but no per-app or billing-cycle history.
  const main = document.getElementById('main');
  const panel = document.getElementById('datausage-tab');
  LazyLoader.load([panel], function showUsage() {
    const value = document.getElementById('mobileOverview');
    const label = panel.querySelector('#mobileItem .data-origin-label');
    for (const id of ['mobileOverview','wifiOverview']) {
      const row = document.getElementById(id).closest('label');
      row.parentElement.replaceWith(row);
    }
    main.classList.remove('non-ready');
    panel.hidden = false;
    panel.removeAttribute('data-viewport');
    for (const selector of ['#splash_section','.settings-button','#tabs','#graphic-area','#app-usage-header','#app-usage-no-data','#app-usage-list']) {
      main.ownerDocument.querySelector(selector)?.setAttribute('hidden','');
    }
    label.removeAttribute('data-l10n-id');
    async function refresh() {
      if (document.hidden) return;
      const language = navigator.mozL10n?.language?.code || navigator.language;
      const fr = language.startsWith('fr');
      const format = bytes => new Intl.NumberFormat(language,{style:'unit',unit:'megabyte',maximumFractionDigits:1}).format(bytes / 1000000);
      const wifi = document.getElementById('wifiOverview');
      const wifiLabel = panel.querySelector('#wifiItem .data-origin-label');
      wifiLabel.removeAttribute('data-l10n-id');
      wifiLabel.textContent = fr ? 'Wi-Fi depuis le démarrage' : 'Wi-Fi since startup';
      try { wifi.textContent = format(await VulpesCompat.call('platform.mobileUsage',{type:'wifi'})); }
      catch { wifi.textContent = '—'; }
      try {
        const state = await VulpesCompat.call('platform.carrierStatus',{});
        if (state.present === false) {
          label.textContent = navigator.mozL10n.get('no-sim3');
          value.textContent = '';
          return;
        }
        label.textContent = fr ? 'Données mobiles depuis le démarrage' : 'Mobile data since startup';
        const bytes = await VulpesCompat.call('platform.mobileUsage',{});
        value.textContent = format(bytes);
      } catch {
        label.textContent = fr ? 'Compteur indisponible' : 'Usage unavailable';
        value.textContent = '—';
      }
    }
    refresh();
    document.addEventListener('visibilitychange',refresh);
    const timer = setInterval(refresh,15000);
    addEventListener('pagehide',()=>clearInterval(timer),{once:true});
  });
} else {
  CostControlApp.init();
}

