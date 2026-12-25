export class VulpesMarketplaceChild extends JSWindowActorChild {
  handleEvent() {
    const scope={};
    Services.scriptloader.loadSubScript('resource://vulpes/host/marketplace-page.js',scope);
    if (this.refresh) return;
    this.refresh = scope.installMarketplacePage(this.contentWindow,
      url=>this.sendQuery('Marketplace:Download',{url}),
      url=>this.sendQuery('Marketplace:Installed',{url}));
  }
  receiveMessage(message) {
    if (message.name === 'Marketplace:Changed') this.refresh?.();
  }
}
