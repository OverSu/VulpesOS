import {Runtime} from 'resource://vulpes/host/Runtime.sys.mjs';

export class PackageMotionParent extends JSWindowActorParent {
  async receiveMessage({name, data}) {
    const ctx = this.browsingContext;
    if (name !== 'Motion:Read' || !Runtime.identity(this)?.installed ||
        ctx.parent !== ctx.top || !ctx.isActive || ctx.currentWindowGlobal !== this.manager) return null;
    const {visible} = await ctx.top.currentWindowGlobal.getActor('Vulpes')
      .sendQuery('Vulpes:ViewState', {contextId: ctx.id});
    if (!visible || !ctx.isActive || ctx.currentWindowGlobal !== this.manager) return null;
    const now = ChromeUtils.now();
    if (this.lastLease === undefined || now - this.lastLease > 1000) {
      await IOUtils.writeUTF8('/run/user/32011/vulpes-motion-request', '1');
      if (data?.compass === true)
        await IOUtils.writeUTF8('/run/user/32011/vulpes-compass-request', '1');
      this.lastLease = now;
    }
    try {
      const sample = await IOUtils.readJSON('/run/tundra/acceleration.json');
      const age = Date.now() - sample.time;
      return age >= 0 && age < 400 && ctx.currentWindowGlobal === this.manager ? sample : null;
    } catch { return null; }
  }
}
