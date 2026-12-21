export class PackageMotionChild extends JSWindowActorChild {
  handleEvent(event) {
    if (event.target !== this.document || !/^user-[a-f0-9]{24}\.localhost$/.test(this.document.location.hostname) ||
        this.browsingContext.parent !== this.browsingContext.top) return;
    this.generation = (this.generation || 0) + 1;
    this.contentWindow.clearTimeout(this.timer);
    if (event.type === 'pageshow') this.poll(this.generation);
  }

  async poll(generation) {
    const win = this.contentWindow;
    let delay = 1000;
    if (!this.document.hidden && Services.els.hasListenersFor(win, 'devicemotion')) {
      try {
        const sample = await this.sendQuery('Motion:Read');
        if (generation !== this.generation) return;
        if (sample) {
          delay = 40;
          if (!this.document.hidden && sample.stamp !== this.lastStamp) {
            const {x, y, z} = sample;
            const delta = (Number(sample.stamp) - Number(this.lastStamp)) / 1e6;
            // Pedometer+ derives its sample window from the interval in ms.
            const interval = delta > 0 && delta < 1000 ? delta : 40;
            win.dispatchEvent(new win.DeviceMotionEvent('devicemotion', {
              accelerationIncludingGravity: {x, y, z}, interval,
            }));
            this.lastStamp = sample.stamp;
          }
        }
      } catch {
        // Navigation can destroy the actor while the parent checks visibility.
      }
    }
    if (generation === this.generation)
      this.timer = win.setTimeout(() => this.poll(generation), delay);
  }

  didDestroy() { this.generation++; }
}
