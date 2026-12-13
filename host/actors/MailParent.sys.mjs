import {Runtime} from 'resource://vulpes/host/Runtime.sys.mjs';

export class VulpesMailParent extends JSWindowActorParent {
  sockets = new Map();

  receiveMessage({data}) {
    const app = Runtime.identity(this);
    if (app?.id !== 'email' || app.installed || this.manager.documentURI.filePath !== '/index.html') return;
    const {id, operation} = data;
    if (!Number.isSafeInteger(id) || id < 1) return;
    const emit = (type, value) => this.sendAsyncMessage('mail-event', {id,type,value});
    let socket = this.sockets.get(id);
    try {
      if (operation === 'open') {
        if (socket || this.sockets.size >= 24) throw Error('ConnectionLimit');
        const {host, port, secure} = data;
        if (typeof host !== 'string' || !host.length || host.length > 253 ||
            !/^[a-z0-9.:-]+$/i.test(host) || typeof secure !== 'boolean' ||
            !(secure ? [465,993,995] : [143,587,110]).includes(port)) throw Error('InvalidEndpoint');
        const win = this.browsingContext.top.embedderElement.ownerDocument.defaultView;
        socket = new win.TCPSocket(host, port, {useSecureTransport:secure, binaryType:'arraybuffer'});
        this.sockets.set(id,socket);
        socket.onopen = () => emit('open');
        socket.ondata = event => emit('data',event.data);
        socket.onerror = event => emit('error',event.name || event.data?.name || 'NetworkError');
        socket.ondrain = () => emit('drain');
        socket.onclose = () => { this.sockets.delete(id); emit('close'); };
      } else if (socket) {
        if (operation === 'write') {
          if (!ArrayBuffer.isView(data.bytes)) throw Error('InvalidBuffer');
          const bytes = data.bytes;
          const writable = socket.send(bytes.buffer,bytes.byteOffset,bytes.byteLength);
          emit('ack',{sent:bytes.byteLength, buffered:writable ? 0 : socket.bufferedAmount});
        } else if (operation === 'upgrade') socket.upgradeToSecure();
        else if (operation === 'close') socket.close();
      }
    } catch (error) {
      emit('error',error.name || 'NetworkError');
      if (socket) socket.close();
      else emit('close');
    }
  }

  didDestroy() {
    for (const socket of this.sockets.values()) {
      socket.onopen = socket.ondata = socket.onerror = socket.ondrain = socket.onclose = null;
      socket.close();
    }
    this.sockets.clear();
  }
}
