// Expose only the client operations used by Gaia's email worker.
export class VulpesMailChild extends JSWindowActorChild {
  sockets = new Map();
  sequence = 0;

  handleEvent() {
    const win = this.contentWindow;
    if (this.document.location.origin !== 'http://email.localhost:8765' ||
        this.document.location.pathname !== '/index.html' || win.navigator.mozTCPSocket) return;
    const api = Cu.createObjectIn(win.navigator,{defineAs:'mozTCPSocket'});
    Cu.exportFunction((host,port,options) => {
      const id = ++this.sequence;
      const sock = Cu.createObjectIn(win);
      const state = {sock,pending:0,buffered:0};
      this.sockets.set(id,state);
      Cu.waiveXrays(sock).bufferedAmount = 0;
      const command = (operation,params={}) => this.sendAsyncMessage('mail',{id,operation,...params});
      Cu.exportFunction((buffer,offset=0,length=buffer.byteLength-offset) => {
        const bytes = new Uint8Array(buffer,offset,length);
        command('write',{bytes});
        state.pending += length;
        Cu.waiveXrays(sock).bufferedAmount = state.pending + state.buffered;
        return Cu.waiveXrays(sock).bufferedAmount < 65536;
      },sock,{defineAs:'send'});
      Cu.exportFunction(()=>command('close'),sock,{defineAs:'close'});
      Cu.exportFunction(()=>command('upgrade'),sock,{defineAs:'upgradeToSecure'});
      command('open',{host,port:Number(port),secure:!!options?.useSecureTransport});
      return sock;
    },api,{defineAs:'open'});
  }

  receiveMessage({data:{id,type,value}}) {
    const state = this.sockets.get(id);
    if (!state) return;
    const socket = Cu.waiveXrays(state.sock);
    if (type === 'ack' || type === 'drain') {
      state.buffered = type === 'ack' ? value.buffered : 0;
      if (type === 'ack') state.pending -= value.sent;
      const previous = socket.bufferedAmount;
      socket.bufferedAmount = state.pending + state.buffered;
      if (!previous || socket.bufferedAmount) return;
      type = 'drain';
    }
    if (type === 'close') this.sockets.delete(id);
    const handler = socket['on'+type];
    if (typeof handler === 'function')
      Reflect.apply(handler,socket,[Cu.cloneInto({data:type === 'error' ? {name:value} : value},this.contentWindow)]);
  }
}
