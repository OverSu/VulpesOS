const refreshMarketplace = installMarketplacePage(window,
  url=>browser.runtime.sendMessage({marketplaceDownload:url}),
  url=>browser.runtime.sendMessage({marketplaceInstalled:url}));
if (refreshMarketplace) {
  const port = browser.runtime.connect({name:'marketplace-state'});
  port.onMessage.addListener(refreshMarketplace);
}
