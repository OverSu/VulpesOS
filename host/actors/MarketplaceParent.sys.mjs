import { Runtime } from 'resource://vulpes/host/Runtime.sys.mjs';
import { Views } from 'resource://vulpes/host/Views.sys.mjs';
import { packageURL, packageId } from 'resource://vulpes/services/packages.mjs';
export class VulpesMarketplaceParent extends JSWindowActorParent {
  actorCreated() {
    this.onRegistryChange = () => this.sendAsyncMessage('Marketplace:Changed');
    Services.obs.addObserver(this.onRegistryChange,'vulpes-marketplace-changed');
  }
  didDestroy() { Services.obs.removeObserver(this.onRegistryChange,'vulpes-marketplace-changed'); }
  async receiveMessage(message) {
    if(!['Marketplace:Download','Marketplace:Installed'].includes(message.name))return;
    const page=this.manager.documentURI;
    if(!((this.manager.documentPrincipal.originNoSuffix==='https://vulpes-os.org' && page.pathQueryRef.startsWith('/marketplace/')) ||
      (this.manager.documentPrincipal.originNoSuffix==='https://ffapps.danielherr.software' && page.pathQueryRef.startsWith('/app/'))))return;
    const view=[...Views.entries.values()].find(v=>v.browser.browsingContext.top.id===this.browsingContext.top.id);
    if(!view || !Runtime.identity(view.actor))return;
    const id = await packageId(message.data.url);
    const installed = Runtime.apps.some(app => app.installed && app.id === id);
    if (message.name === 'Marketplace:Installed') return installed;
    if (installed) return 'installed';
    if(view.browser.style.visibility!=='visible')return;
    const prepared = await Runtime.packages.prepare(packageURL(message.data.url));
    if (view.browser.style.visibility !== 'visible' ||
        this.manager !== view.browser.browsingContext.currentWindowGlobal) return;
    Runtime.marketplaceDownload = prepared;
    const app=Runtime.apps.find(a=>a.id==='marketplace');
    Runtime.broadcast('launch',{manifestURL:app.manifestURL,origin:app.origin,url:app.origin+'/index.html',timestamp:Date.now()},'system');
  }
}
