// Catalogue controls enter the same local confirmation; no privileged page API.
function installMarketplacePage(win, send, isInstalled) {
  if(win.location.origin==='https://ffapps.danielherr.software' && win.location.pathname.startsWith('/app/')) {
    const doc=win.document,button=doc.getElementById('install_button');
    const request=(element,url)=>element.addEventListener('click',event=>{
      if(!event.isTrusted || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey)return;
      event.preventDefault();event.stopImmediatePropagation();send(url.href);
    },true);
    if(button?.dataset.manifest==='manifest.webapp') {
      button.disabled=false;request(button,new URL('manifest.webapp',win.location.href));
    }
    for(const link of doc.querySelectorAll('a[download][href]')) {
      const url=new URL(link.href);
      if(url.origin===win.location.origin && url.pathname.endsWith('.zip'))request(link,url);
    }
    return;
  }
  if(win.location.origin!=='https://vulpes-os.org' || !win.location.pathname.startsWith('/marketplace/'))return;
  const doc=win.document;
  const page = new URL(win.location.href);
  if (page.searchParams.get('mode') === 'app' && !doc.getElementById('vulpes-catalogue-back') &&
      [...page.searchParams.keys()].some(key => !['mode','lang'].includes(key))) {
    const back = doc.createElement('a');
    back.id = 'vulpes-catalogue-back';
    back.href = '/marketplace/?mode=app&lang=' + (doc.documentElement.lang === 'fr' ? 'fr' : 'en');
    back.textContent = doc.documentElement.lang === 'fr' ? '‹ Retour' : '‹ Back';
    back.style.cssText = 'display:block;padding:.75rem 1rem;color:inherit;font:inherit';
    back.addEventListener('click', event => {
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && win.history.length > 1 &&
          doc.referrer.startsWith(win.location.origin + '/marketplace/')) {
        event.preventDefault();
        win.history.back();
      }
    });
    doc.body.prepend(back);
  }
  const updates = [];
  for(const link of doc.querySelectorAll('a[href]')) {
    const url=new URL(link.href);
    if(url.origin!=='https://vulpes-os.org' || url.pathname!=='/marketplace/index.php' || !/^\d{1,10}$/.test(url.searchParams.get('download')||''))continue;
    const french = doc.documentElement.lang === 'fr';
    const label = french ? 'Installer dans Vulpes' : 'Install in Vulpes';
    link.textContent = label;
    let pending = false, installed = false, revision = 0;
    function render() {
      link.textContent = installed ? (french ? 'Application déjà installée' : 'App already installed') : label;
      if (installed) {
        link.setAttribute('aria-disabled','true');
        link.removeAttribute('href');
      } else {
        link.removeAttribute('aria-disabled');
        link.href = url.href;
      }
    }
    if (isInstalled) updates.push(async () => {
      const current = ++revision;
      try {
        const value = await isInstalled(url.href);
        if (revision !== current || typeof value !== 'boolean') return;
        installed = value;
        if (!pending) render();
      } catch (error) { console.warn('Marketplace install state:', error); }
    });
    link.addEventListener('click', async event => {
      if (!event.isTrusted || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      if (pending || installed) return;
      pending = true;
      link.setAttribute('aria-disabled', 'true');
      link.textContent = french ? 'Vérification de l’application…' : 'Checking application…';
      const spinner = doc.createElement('span');
      spinner.setAttribute('aria-hidden', 'true');
      spinner.style.cssText = 'display:inline-block;vertical-align:middle;box-sizing:border-box;width:.9em;height:.9em;margin-inline-start:.5em;border:2px solid currentColor;border-inline-end-color:transparent;border-radius:50%';
      link.append(spinner);
      if (!win.matchMedia('(prefers-reduced-motion: reduce)').matches)
        spinner.animate([{transform:'rotate(0turn)'},{transform:'rotate(1turn)'}],{duration:800,iterations:Infinity});
      try {
        if (await send(url.href) === 'installed') installed = true;
        render();
      } catch (error) {
        const privileged = String(error).includes('PRIVILEGED_APP_UNSUPPORTED');
        link.textContent = privileged ? (french ? 'Application privilégiée incompatible' : 'Privileged app unsupported') :
          (french ? 'Vérification impossible · Réessayer' : 'Check failed · Retry');
      } finally {
        pending = false;
        if (installed) render();
        else link.removeAttribute('aria-disabled');
      }
    });
  }
  if (updates.length) {
    const refresh = () => Promise.all(updates.map(update => update()));
    win.addEventListener('pageshow', refresh);
    refresh();
    return refresh;
  }

}
