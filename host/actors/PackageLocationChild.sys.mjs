export class PackageLocationChild extends JSWindowActorChild {
  handleEvent() {
    const win = this.contentWindow;
    if (!/^user-[a-f0-9]{24}\.localhost$/.test(this.document.location.hostname) ||
        this.browsingContext.parent !== this.browsingContext.top) return;
    Cu.exportFunction(operation => new win.Promise((resolve,reject) => {
      if (!['Permission','Read','ReadApproximate','Satellites','Cancel'].includes(operation)) { reject(); return; }
      this.sendQuery('Location:'+operation).then(value => resolve(Cu.cloneInto(value,win)), () => reject());
    }), win.navigator, {defineAs:'vulpesPackageLocation'});
  }
}
