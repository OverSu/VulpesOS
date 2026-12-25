// Shared authorization for platform adapters. Identity comes from the host, never the request.
export function authorizePlatform(app, operation, params = {}) {
  const permissions = app.manifest.permissions || {};
  const locationClient = app.id === 'settings' || (app.installed === true && app.requestsLocation === true);
  const writeMedia = (type) =>
    ['pictures', 'music', 'videos'].includes(type) &&
    permissions['device-storage:' + type]?.access?.includes('write');
  const allowed = {
    capabilities: true,
    notificationEvent: app.id === 'system',
    systemReady: app.id === 'system',
    nfc: app.id === 'system' && typeof params.enabled === 'boolean',
    power: app.id === 'system',
    callScreenClosed: app.id === 'callscreen',
    settings: ['settings', 'system', 'costcontrol'].includes(app.id),
    snapshot: ['settings', 'system', 'costcontrol'].includes(app.id),
    wifi: ['settings', 'system'].includes(app.id),
    radioPower: ['system', 'settings'].includes(app.id),
    carrierStatus: ['system','costcontrol'].includes(app.id),
    carrierName: app.id === 'system',
    mobileSettings: app.id === 'settings' || (app.id === 'system' && ['network','dataEnabled','flightMode'].includes(params.action)),
    mobileUsage: app.id === 'costcontrol',
    fingerprint: (app.id === 'settings' && ['start','status','cancel','list','configure','delete'].includes(params.action)) ||
      (app.id === 'system' && ['verify','status','cancel'].includes(params.action)),
    localPosition: locationClient && ['read','cancel'].includes(params.action),
    locationPermission: locationClient,
    firefoxAccount: app.id === 'settings',
    deviceSettings: app.id === 'settings',
    bluetooth: ['settings', 'system', 'bluetooth'].includes(app.id),
    notification: !!permissions['desktop-notification'],
    capture: app.id === 'camera' && writeMedia('pictures'),
    cameraPreview: app.id === 'camera' && writeMedia('pictures'),
    pick: writeMedia(params.type),
    contact: !!permissions.contacts?.access?.includes('write'),
    imei: app.id === 'communications',
    dial: app.id === 'communications' || (app.id === 'emergency-call' && params.emergency === true),
    calls: ['system', 'communications', 'callscreen'].includes(app.id),
    callHistory: app.id === 'communications',
    ackCallHistory: app.id === 'communications',
    hangup: ['system', 'communications', 'callscreen'].includes(app.id),
    answer: ['system', 'communications', 'callscreen'].includes(app.id),
    sms: app.id === 'sms',
    callAudio: ['system','callscreen'].includes(app.id),
    alarms: app.id === 'clock',
  };
  if (!Object.hasOwn(allowed, operation)) throw Error('METHOD_NOT_SUPPORTED');
  if (!allowed[operation]) throw Error('PERMISSION_DENIED');
  if (operation === 'wifi' && ['hotspotStatus','hotspotSave','hotspotPower','usbStatus','usbPower','mtpStatus','mtpPower'].includes(params.operation) && app.id !== 'settings') throw Error('PERMISSION_DENIED');
  if (operation === 'radioPower' && (!Number.isInteger(params.slot) || ![0,1].includes(params.slot) || typeof params.enabled !== 'boolean')) throw Error('INVALID_VALUE');
  if (operation === 'mobileSettings' && !['sim','simPin','smsc','cellBroadcastStatus','calls','messages','deliveryReports','network','dataEnabled','roaming','flightMode','radioMode','setRadioMode','apns','editApn','setCallWaiting','setCallerId','forwarding','setForwarding'].includes(params.action)) throw Error('INVALID_VALUE');
  if (operation === 'mobileSettings' && ['deliveryReports','cellBroadcast','dataEnabled','roaming','flightMode','setCallWaiting','setForwarding'].includes(params.action) && typeof params.enabled !== 'boolean') throw Error('INVALID_VALUE');
  if (operation === 'mobileSettings' && JSON.stringify(params).length > 6144) throw Error('INVALID_VALUE');
  if (operation === 'deviceSettings' && (!['clock','setTime','setTimezone','setAutomatic'].includes(params.action) || JSON.stringify(params).length > 1024)) throw Error('INVALID_VALUE');
  if (operation === 'cameraPreview' &&
      (!['start', 'frame', 'stop', 'focus', 'focusMode', 'zoom', 'picture', 'flash'].includes(params.action) ||
       (params.action === 'start' && !['back', 'front'].includes(params.camera))))
    throw Error('INVALID_VALUE');
  if (operation === 'cameraPreview') {
    if (params.action === 'focusMode' && !['continuous-picture','continuous-video','auto','macro','infinity'].includes(params.mode))
      throw Error('INVALID_VALUE');
    if (params.action === 'flash' && !['off','auto','on','torch'].includes(params.mode))
      throw Error('INVALID_VALUE');
    if (params.action === 'zoom' && (!Number.isFinite(params.zoom) || params.zoom<1 || params.zoom>100))
      throw Error('INVALID_VALUE');
    if (params.action === 'focus' && params.area != null) {
      const a=params.area;
      if (!['left','right','top','bottom'].every(k=>Number.isInteger(a[k]) && Math.abs(a[k])<=1000) ||
          a.left>=a.right || a.top>=a.bottom) throw Error('INVALID_VALUE');
    }
    if (params.action === 'picture' && params.size != null &&
        !['width','height'].every(k=>Number.isInteger(params.size[k]) && params.size[k]>0 && params.size[k]<=20000))
      throw Error('INVALID_VALUE');
  }
  if (operation === 'ackCallHistory' && (!Array.isArray(params.ids) || params.ids.length > 500 || params.ids.some(id => typeof id !== 'string' || !/^\d{1,20}$/.test(id)))) throw Error('INVALID_VALUE');
  if (['wifi', 'bluetooth'].includes(operation) && JSON.stringify(params).length > 4096)
    throw Error('QuotaExceededError');
  if (operation === 'notification' && JSON.stringify(params).length > 65536)
    throw Error('QuotaExceededError');
}
