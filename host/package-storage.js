// DeviceStorage facade for an archived app's own files. IndexedDB enforces origin isolation.
(() => {
  const modes = JSON.parse(atob(document.currentScript.dataset.storage));
  const types = Object.keys(modes);
  let database;
  function open() {
    if (!database) database = new Promise((resolve, reject) => {
      const req = indexedDB.open('vulpes-archive-files', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onerror = () => { database = undefined; reject(req.error); };
      req.onsuccess = () => resolve(req.result);
    });
    return database;
  }
  function request(operation) {
    const req = new EventTarget();
    req.readyState = 'pending';
    req.result = undefined;
    req.error = null;
    req.addEventListener('success', e => req.onsuccess?.(e));
    req.addEventListener('error', e => req.onerror?.(e));
    Promise.resolve().then(operation).then(value => {
      req.result = value;
      req.readyState = 'done';
      req.dispatchEvent(new Event('success'));
    }, error => {
      req.error = error;
      req.readyState = 'done';
      req.dispatchEvent(new Event('error'));
    });
    return req;
  }
  const fail = name => { throw new DOMException(name, name); };
  function path(name) {
    if (typeof name !== 'string') fail('TypeMismatchError');
    const relative = name.replace(/^\/sdcard\//, '');
    if (relative.split('/').some(part => !part || part === '.' || part === '..')) fail('TypeMismatchError');
    return relative;
  }
  function storage(type) {
    if (!Object.hasOwn(modes, type)) return null;
    const mode = modes[type];
    async function run(access, action) {
      if (!(access === 'read' && mode !== 'createonly' ||
            access === 'create' && mode !== 'readonly' || mode === 'readwrite')) fail('SecurityError');
      const db = await open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('files', access === 'read' ? 'readonly' : 'readwrite');
        const op = action(tx.objectStore('files'));
        tx.oncomplete = () => resolve(op.result);
        tx.onabort = () => reject(tx.error || new DOMException('Aborted', 'AbortError'));
      });
    }
    const prefix = type + '/';
    function addNamed(blob, name) {
      return request(async () => {
        const relative = path(name);
        if (!(blob instanceof Blob)) fail('TypeMismatchError');
        await run('create', store => store.add(new File([blob], relative, {type:blob.type}), prefix + relative));
        return '/sdcard/' + relative;
      });
    }
    function enumerate(directory = '', options = {}) {
      if (typeof directory === 'object') { options = directory; directory = ''; }
      const cursor = new EventTarget();
      cursor.addEventListener('success', e => cursor.onsuccess?.(e));
      cursor.addEventListener('error', e => cursor.onerror?.(e));
      let keys, index = 0, pending = false;
      cursor.continue = async () => {
        if (pending || cursor.done) fail('InvalidStateError');
        pending = true;
        try {
          if (!keys) {
            const start = prefix + (directory ? path(directory) + '/' : '');
            keys = await run('read', store => store.getAllKeys(IDBKeyRange.bound(start, start + '\uffff')));
          }
          let file;
          while (!file && index < keys.length) {
            const key = keys[index++];
            file = await run('read', store => store.get(key));
            if (file && options?.since && file.lastModified < Number(options.since)) file = undefined;
          }
          cursor.result = file || null;
          cursor.done = !file;
        } catch (error) { cursor.error = error; cursor.done = true; }
        pending = false;
        cursor.dispatchEvent(new Event(cursor.error ? 'error' : 'success'));
      };
      queueMicrotask(() => cursor.continue());
      return cursor;
    }
    return {
      storageName:'sdcard', storageType:type, default:true, canBeMounted:false,
      available:() => request(async () => { await open(); return 'available'; }),
      addNamed, add:blob => addNamed(blob, blob.name || crypto.randomUUID()),
      get:name => request(async () => {
        const file = await run('read', store => store.get(prefix + path(name)));
        return file || fail('NotFoundError');
      }),
      delete:name => request(async () => {
        const relative = path(name);
        await run('write', store => store.delete(prefix + relative));
        return '/sdcard/' + relative;
      }),
      enumerate,
    };
  }
  if (!types.length || navigator.getDeviceStorage) return;
  navigator.getDeviceStorage = storage;
  navigator.getDeviceStorages = type => {
    const volume = storage(type);
    return volume ? [volume] : [];
  };
})();
