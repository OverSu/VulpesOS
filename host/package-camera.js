// Adapt archived mozCameras callers to the camera granted to this web origin.
(() => {
  if (navigator.mozCameras || !navigator.mediaDevices?.getUserMedia) return;
  const streams = new Set();
  let active = true;
  function releaseAll() {
    for (const stream of streams) stream.release();
  }
  addEventListener('pagehide', () => { active = false; releaseAll(); });
  document.addEventListener('mozvisibilitychange', () => {
    if (document.mozHidden) releaseAll();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });
  addEventListener('pageshow', () => { active = true; });
  let names = ['back'];
  async function refreshNames() {
    try {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      names = devices.length > 1 ? ['back', 'front'] : ['back'];
    } catch { /* Device labels may be hidden until the camera is opened. */ }
  }
  refreshNames();
  async function open(name, config) {
    const facing = (typeof name === 'object' ? name.camera : name) === 'front' ? 'user' : 'environment';
    const video = {facingMode:{ideal:facing}};
    const size = config?.previewSize;
    for (const axis of ['width', 'height'])
      if (Number.isFinite(size?.[axis]) && size[axis] > 0) video[axis] = {ideal:size[axis]};
    const camera = await navigator.mediaDevices.getUserMedia({video, audio:false});
    if (!active || document.hidden || document.mozHidden === true) {
      camera.getTracks().forEach(track => track.stop());
      throw new DOMException('Camera view closed', 'AbortError');
    }
    const track = camera.getVideoTracks()[0];
    const supported = track.getCapabilities?.() || {};
    const settings = track.getSettings();
    const previewSize = {width:settings.width, height:settings.height};
    const configuration = {mode:config?.mode || 'picture', previewSize};
    const hasTorch = supported.torch === true || supported.torch?.includes?.(true);
    camera.capabilities = {flashModes:hasTorch ? ['off', 'torch'] : [], previewSizes:[previewSize], pictureSizes:[previewSize]};
    let mode = 'off';
    Object.defineProperty(camera, 'flashMode', {
      get:() => mode,
      set:value => {
        if (hasTorch) track.applyConstraints({advanced:[{torch:value === 'torch'}]})
          .then(() => { mode = value === 'torch' ? 'torch' : 'off'; }, error => camera.dispatchEvent(new ErrorEvent('error', {error})));
      },
    });
    camera.release = async callback => {
      streams.delete(camera);
      camera.getTracks().forEach(t => t.stop());
      callback?.();
    };
    camera.takePicture = (options = {}, success, failure) => {
      const capture = async () => {
        const view = document.createElement('video');
        view.muted = true;
        view.srcObject = camera;
        try {
          await view.play();
          const canvas = document.createElement('canvas');
          canvas.width = view.videoWidth;
          canvas.height = view.videoHeight;
          canvas.getContext('2d').drawImage(view, 0, 0);
          return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) :
            reject(new DOMException('Camera capture failed', 'OperationError')), 'image/jpeg'));
        } finally { view.pause(); view.srcObject = null; }
      };
      const result = capture();
      if (success || failure) result.then(success, failure);
      return result;
    };
    streams.add(camera);
    refreshNames();
    return {camera, configuration};
  }
  navigator.mozCameras = {
    getListOfCameras:() => names.slice(),
    getCamera(name, config = {}, success, failure) {
      const result = open(name, config);
      if (success || failure) result.then(({camera, configuration}) => success?.(camera, configuration), failure);
      return result;
    },
  };
  if (!('mozSrcObject' in HTMLMediaElement.prototype))
    Object.defineProperty(HTMLMediaElement.prototype, 'mozSrcObject', {
      configurable:true, get() { return this.srcObject; }, set(value) { this.srcObject = value; },
    });
})();
