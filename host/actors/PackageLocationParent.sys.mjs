import {Runtime} from 'resource://vulpes/host/Runtime.sys.mjs';

export class PackageLocationParent extends JSWindowActorParent {
  async receiveMessage({name}) {
    const app = Runtime.identity(this);
    const ctx = this.browsingContext;
    if (!app?.installed || !app.requestsLocation || ctx.parent !== ctx.top ||
        ctx.currentWindowGlobal !== this.manager) return {state:'denied'};
    if (name === 'Location:Cancel') {
      Runtime.platform.locationRequests?.get(this)?.();
      return;
    }
    const visible = async () => {
      if (ctx.currentWindowGlobal !== this.manager || !ctx.isActive ||
          ctx.top.currentWindowGlobal?.documentURI.host !== 'system.localhost') return false;
      const view = await ctx.top.currentWindowGlobal.getActor('Vulpes')
        .sendQuery('Vulpes:ViewState', {contextId:ctx.id});
      return view.visible;
    };
    if (!await visible()) return {state:'inactive'};
    if (name === 'Location:Permission') {
      return Runtime.platform.request(this, app, 'locationPermission', {});
    }
    if (name === 'Location:Satellites') {
      if (app.id !== 'user-56dc127d453e26c5ad0f7047' ||
          Services.env.get('VULPES_DEVICE') !== 'sargo') return {state:'unsupported'};
      const principal = this.manager.documentPrincipal;
      if (Runtime.values['geolocation.enabled'] === false || !Services.prefs.getBoolPref('geo.enabled', true) ||
          Services.perms.testExactPermissionFromPrincipal(principal, 'geo') !== Ci.nsIPermissionManager.ALLOW_ACTION)
        return {state:'denied'};
      try {
        const data = await IOUtils.readJSON('/run/tundra-gnss/satellites.json');
        if (!await visible()) return {state:'denied'};
        const age = Date.now() - data.time;
        return age >= 0 && age < 8000 ? {state:'ok', ...data} : {state:'waiting'};
      } catch { return {state:'waiting'}; }
    }
    if (!['Location:Read','Location:ReadApproximate'].includes(name)) return {state:'denied'};
    const result = await Runtime.platform.request(this, app, 'localPosition', {action:'read', allowApproximate:name === 'Location:ReadApproximate'});
    return await visible() ? result : {state:'inactive'};
  }
  didDestroy() { Runtime.platform.locationRequests?.get(this)?.(); }
}
