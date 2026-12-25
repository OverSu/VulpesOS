// Gaia sees the profile library and, on Sargo, media in the USB download folder.
Cu.importGlobalProperties(['File']);
const TYPES = { pictures: ['image/'], music: ['audio/'], videos: ['video/'] };
const MIME = {
  avif: 'image/avif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  bmp: 'image/bmp',
  aac: 'audio/aac',
  oga: 'audio/ogg',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
  m4v: 'video/mp4',
  mp4: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
  '3gp': 'video/3gpp',
};
const USB_FOLDER = 'Downloads/USB';
const USB_ROOT = '/home/droidian/' + USB_FOLDER;
function mime(name) {
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase();
  return Object.hasOwn(MIME, ext) ? MIME[ext] : 'application/octet-stream';
}
function localFile(path) {
  const file = Cc['@mozilla.org/file/local;1'].createInstance(Ci.nsIFile);
  file.initWithPath(path);
  return file;
}
function isLink(path) {
  try { return localFile(path).isSymlink(); }
  catch (error) {
    if (error.result === Cr.NS_ERROR_FILE_NOT_FOUND || error.result === Cr.NS_ERROR_FILE_TARGET_DOES_NOT_EXIST)
      return false;
    throw error;
  }
}
export class Media {
  constructor(notify) {
    this.notify = notify;
    this.root = PathUtils.join(PathUtils.profileDir, 'vulpes-media');
    this.usb = Services.env.get('VULPES_DEVICE') === 'sargo';
    this.queue = Promise.resolve();
  }
  path(type, name = '') {
    if (typeof name !== 'string') throw new Error('InvalidModificationError');
    name = name.replace(/^\/sdcard\//, '');
    const parts = name ? name.split('/') : [];
    if (
      parts.some((p) => !p || p === '.' || p === '..' || /[\\\x00-\x1f]/.test(p)) ||
      name.startsWith('/') ||
      name.length > 512
    )
      throw new Error('SecurityError');
    const usb = this.usb && (name === USB_FOLDER || name.startsWith(USB_FOLDER + '/'));
    const root = usb ? USB_ROOT : PathUtils.join(this.root, type);
    const path = usb ? PathUtils.join(root, ...parts.slice(2)) : PathUtils.join(root, ...parts);
    let current = usb ? '/' : this.root;
    for (const part of usb ? path.split('/').filter(Boolean) : ['', type, ...parts]) {
      if (part) current = PathUtils.join(current, part);
      if (isLink(current)) throw new Error('SecurityError');
    }
    return { root, path, name, usb };
  }
  async entries(type, directory = '') {
    const base = this.path(type, directory);
    const files = [];
    const walk = async (path, prefix, usb) => {
      let children;
      try { children = await IOUtils.getChildren(path); }
      catch (error) { if (error.name === 'NotFoundError') return; throw error; }
      for (const child of children) {
        const name = prefix + PathUtils.filename(child);
        if (!usb && this.usb && name === USB_FOLDER) continue;
        if (isLink(child)) continue;
        let info;
        try { info = await IOUtils.stat(child); }
        catch (error) { if (error.name === 'NotFoundError') continue; throw error; }
        if (info.type === 'directory') await walk(child, name + '/', usb);
        else if (info.type === 'regular' && (!usb || TYPES[type].some(p => mime(name).startsWith(p)))) {
          files.push({name: '/sdcard/' + name, size: info.size,
            lastModified: info.lastModified, type: mime(name)});
        }
      }
    };
    await walk(base.path, base.name ? base.name + '/' : '', base.usb);
    if (this.usb && !base.usb && (!base.name || USB_FOLDER.startsWith(base.name + '/'))) {
      const shared = this.path(type, USB_FOLDER);
      await walk(shared.path, USB_FOLDER + '/', true);
    }
    return files.sort((a, b) => a.name.localeCompare(b.name));
  }
  async request(app, params) {
    const { type, operation } = params;
    const access = app.manifest.permissions?.['device-storage:' + type]?.access || '';
    if (!TYPES[type] || !access.includes(['add', 'delete'].includes(operation) ? 'write' : 'read'))
      throw new Error('PERMISSION_DENIED');
    if (['add', 'delete'].includes(operation)) {
      const result = this.queue.then(() => this.run(type, params));
      this.queue = result.catch(() => {});
      return result;
    }
    return this.run(type, params);
  }
  async run(type, { operation, name = '', blob, since }) {
    const base = this.path(type, name);
    if (base.usb && operation !== 'enumerate' &&
        !TYPES[type].some(prefix => mime(base.name).startsWith(prefix))) throw new Error('TypeMismatchError');
    if (!base.usb) await IOUtils.makeDirectory(base.root, { ignoreExisting: true });
    if (operation === 'available') return 'available';
    if (operation === 'freeSpace') {
      const f = Cc['@mozilla.org/file/local;1'].createInstance(Ci.nsIFile);
      f.initWithPath(base.root);
      return f.diskSpaceAvailable;
    }
    if (operation === 'usedSpace')
      return (await this.entries(type)).reduce((sum, f) => sum + f.size, 0);
    if (operation === 'enumerate')
      return (await this.entries(type, name))
        .filter((f) => !since || f.lastModified >= since);
    if (operation === 'get') {
      if (!name || !(await IOUtils.exists(base.path))) throw new Error('NotFoundError');
      const stat = await IOUtils.stat(base.path);
      if (stat.type !== 'regular') throw new Error('NotFoundError');
      return {
        blob: await File.createFromFileName(base.path),
        name: '/sdcard/' + base.name,
        lastModified: stat.lastModified,
        type: mime(base.name),
      };
    }
    if (operation === 'add') {
      if (!name || !blob || typeof blob.arrayBuffer !== 'function' || blob.size > 512 * 1024 * 1024)
        throw new Error('InvalidModificationError');
      const mime = blob.type || MIME[base.name.split('.').pop().toLowerCase()] || '';
      if (!TYPES[type].some((prefix) => mime.startsWith(prefix)))
        throw new Error('TypeMismatchError');
      if (await IOUtils.exists(base.path)) throw new Error('NoModificationAllowedError');
      await IOUtils.makeDirectory(PathUtils.parent(base.path), { ignoreExisting: true });
      await IOUtils.write(base.path, new Uint8Array(await blob.arrayBuffer()), {
        noOverwrite: true,
      });
      this.notify({ type, path: '/sdcard/' + base.name, reason: 'created' });
      this.notify({ type, path: '/sdcard/' + base.name, reason: 'modified' });
      return '/sdcard/' + base.name;
    }
    if (operation === 'delete') {
      if (!name) throw new Error('SecurityError');
      if (await IOUtils.exists(base.path)) {
        if ((await IOUtils.stat(base.path)).type !== 'regular') throw new Error('SecurityError');
        await IOUtils.remove(base.path);
        this.notify({ type, path: '/sdcard/' + base.name, reason: 'deleted' });
      }
      return '/sdcard/' + base.name;
    }
    throw new Error('METHOD_NOT_SUPPORTED');
  }
}
