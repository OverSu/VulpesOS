import {readVCards} from 'resource://vulpes/host/VCard.sys.mjs';
import {receivedMms} from 'resource://vulpes/services/mms.mjs';
import { authorizePlatform } from 'resource://vulpes/services/platform.mjs';
import {
  tundraCapabilities,
  tundraBluetooth,
  tundraCallAudio,
  tundraHardware,
  tundraRadio,
  tundraMms,
  tundraSnapshot,
  tundraWifi,
} from 'resource://vulpes/host/Tundra.sys.mjs';
import {Notifications, notificationLaunch} from 'resource://vulpes/services/notifications.mjs';
import {CallJournal} from 'resource://vulpes/services/call-journal.mjs';
import {NativeCamera} from 'resource://vulpes/host/NativeCamera.sys.mjs';
import {setTimeout} from 'resource://gre/modules/Timer.sys.mjs';
Cu.importGlobalProperties(['File']);

// Fixed desktop commands only: app requests cannot supply executable paths or arguments.
const PANELS = {
  root: ['kcm_about-distro', ''],
  wifi: ['kcm_networkmanagement', 'wifi'],
  bluetooth: ['kcm_bluetooth', 'bluetooth'],
  data: ['kcm_networkmanagement', 'network'],
  'airplane-mode': ['kcm_networkmanagement', 'network'],
  geolocation: ['kcm_regionandlang', 'privacy'],
  sound: ['kcm_pulseaudio', 'sound'],
  dateTime: ['kcm_clock', 'datetime'],
  screenLock: ['kcm_screenlocker', 'privacy'],
  battery: ['kcm_powerdevilprofilesconfig', 'power'],
  storage: ['kcm_about-distro', 'info-overview'],
  apps: ['kcm_componentchooser', 'applications'],
  notifications: ['kcm_notifications', 'notifications'],
};
function file(path) {
  const f = Cc['@mozilla.org/file/local;1'].createInstance(Ci.nsIFile);
  f.initWithPath(path);
  return f;
}
function installed(path) {
  return file(path).exists();
}
export class Platform {
  constructor(runtime) {
    this.runtime = runtime;
    this.notifications = new Map();
    this.nextId = 1;
    this.cameraWindow = null;
    this.nativeCamera = new NativeCamera(Services.env.get('VULPES_DEVICE') || '');
    this.picking = false;
  }
  async init() {
    this.radioQueue = Promise.resolve();
    if (Services.env.get('VULPES_TUNDRA') === '1') {
      let shown = null;
      const pollBluetooth = async () => {
        try {
          const state = await tundraBluetooth({operation:'status'});
          const pending = state.pairing?.[0];
          const app = this.runtime.apps.find(a=>a.id==='bluetooth');
          if (pending && app && pending.id!==shown) {
            shown=pending.id;
            this.runtime.broadcast('launch',{manifestURL:app.manifestURL,origin:app.origin,
              url:app.origin+'/onpair.html',timestamp:Date.now()},'system');
          }
          if (!pending) shown=null;
        } catch (_) {}
        setTimeout(pollBluetooth,1500);
      };
      pollBluetooth();
    }

    this.notificationPath = PathUtils.join(PathUtils.profileDir,'vulpes-notifications.json');
    let notifications = [];
    try { notifications = await IOUtils.readJSON(this.notificationPath); } catch (_) {}
    this.gaiaNotifications = new Notifications(notifications);
    this.notificationQueue = Promise.resolve();
    this.journalPath = PathUtils.join(PathUtils.profileDir, 'vulpes-call-journal.json');
    let state = {};
    try { state = await IOUtils.readJSON(this.journalPath); } catch (_) {}
    this.journal = new CallJournal(state);
    // oFono paths are reusable across boots. Do not merge an old interrupted
    // session with a new call carrying the same object path.
    this.journal.update([]);
    if (Services.env.get('VULPES_TUNDRA_RADIO') === '1') {
      const poll = async () => {
        try { await this.radio('calls'); } catch (_) {}
        setTimeout(poll, Services.env.get('VULPES_DEVICE') === 'beatles' ? 1000 : 500);
      };
      poll();
      let simRevision = null;
      const inbox = async()=>{
        try { await this.runtime.messages.refreshOutgoing(); }
        catch(error) {console.error('SMS outgoing:',error.message);}
        try {
          const result = await tundraRadio('incomingMessages', Services.env.get('VULPES_DEVICE') === 'sargo' ? {includeSimRevision:true} : {});
          const rows = Array.isArray(result) ? result : result.messages;
          if (result.simRevision && result.simRevision !== simRevision) {
            simRevision = result.simRevision;
            for (const app of ['system','settings']) this.runtime.broadcast('sim-change',{},app);
          }
          const app=this.runtime.apps.find(a=>a.id==='sms');
          for (const row of rows) {
            const message=await this.runtime.messages.receive(row);
            await this.gaiaNotification(app,{operation:'show',title:message.sender,
              body:message.body,tag:'sms-'+message.id,data:{threadId:message.threadId}});
            this.runtime.broadcast('sms-received',message,'sms');
            await tundraRadio('ackMessages',{ids:[row.receipt]});
          }
        } catch(error) {console.error('SMS inbox:',error.message);}
        try {
          const rows=Services.env.get('VULPES_DEVICE') === 'beatles' ? [] : await tundraMms('incoming');
          const app=this.runtime.apps.find(a=>a.id==='sms');
          for(const row of rows) {
            const message=await this.runtime.messages.receive(receivedMms(row));
            await this.gaiaNotification(app,{operation:'show',title:message.sender,body:message.body || 'MMS',tag:'sms-'+message.id,data:{threadId:message.threadId}});
            this.runtime.broadcast('sms-received',message,'sms');
            await tundraMms('ack',{ids:[row.receipt]});
          }
        } catch(error) {console.error('MMS inbox:',error.message);}
        setTimeout(inbox,2000);
      };
      inbox();
    }
  }
  radio(operation, params = {}) {
    const work = this.radioQueue.then(async () => {
      if (operation === 'callHistory') return this.journal.completed.slice();
      const before = JSON.stringify(this.journal.snapshot());
      if (operation === 'ackCallHistory') this.journal.acknowledge(params.ids);
      else {
        const result = await tundraRadio(operation, params);
        if (operation === 'dial') {
          const call = {path:result.path,number:params.number,state:'dialing',direction:'outgoing'};
          this.journal.start(call, Date.now(), 'outgoing');
          // The modem has confirmed this call; do not serve the pre-dial cache.
          this.lastCalls = [...(this.lastCalls || []).filter(c=>c.path!==result.path),call];
          this.lastCallsAt = Date.now();
        }
        if (operation === 'calls') {
          const previous = new Set(this.journal.completed.map(c=>c.id));
          this.journal.update(result); this.lastCalls = result; this.lastCallsAt = Date.now();
          for (const call of this.journal.completed) if (!previous.has(call.id) && call.direction==='incoming' && call.connectedAt===null) {
            const app = this.runtime.apps.find(a=>a.id==='communications');
            if (app) await this.gaiaNotification(app,{operation:'show',
              title:String(this.runtime.values['language.current']).startsWith('fr')?'Appel manqué':'Missed call',
              body:call.number,tag:'missed-call-'+call.id,data:{callId:call.id}});
          }
        }
        if (JSON.stringify(this.journal.snapshot()) !== before) await IOUtils.writeJSON(this.journalPath, this.journal.snapshot(), {tmpPath:this.journalPath+'.tmp', permissions:0o600});
        return result;
      }
      await IOUtils.writeJSON(this.journalPath, this.journal.snapshot(), {tmpPath:this.journalPath+'.tmp', permissions:0o600});
      return null;
    });
    this.radioQueue = work.catch(() => {});
    return work;
  }
  window(actor) {
    return actor.browsingContext.top.embedderElement.ownerDocument.defaultView;
  }
  async mediaPermission(browser, request) {
    const find = (context) => {
      if (context.currentWindowGlobal?.outerWindowId === request.windowID)
        return context.currentWindowGlobal;
      for (const child of context.children) {
        const found = find(child);
        if (found) return found;
      }
      return null;
    };
    const global = find(browser.browsingContext);
    if (!global) return;
    const actor = global.getActor('WebRTC');
    const deny = () =>
      actor.sendAsyncMessage('webrtc:Deny', { callID: request.callID, windowID: request.windowID });
    const app = this.runtime.apps.find(a => a.origin === global.documentPrincipal.originNoSuffix);
    const archiveVisible = async () => {
      const ctx = global.browsingContext;
      if (ctx.currentWindowGlobal !== global || !ctx.isActive || ctx.parent !== ctx.top) return false;
      try {
        const view = await ctx.top.currentWindowGlobal.getActor('Vulpes')
          .sendQuery('Vulpes:ViewState', {contextId:ctx.id});
        return view.visible === true;
      } catch { return false; }
    };
    if (
      !(app?.id === 'camera' || (app?.installed && app.requestsCamera &&
        !request.audioInputDevices?.length && await archiveVisible())) ||
      !request.secure ||
      request.sharingScreen ||
      request.sharingAudio ||
      !(request.videoInputDevices?.length || request.audioInputDevices?.length)
    ) {
      deny();
      return;
    }
    const principal = global.documentPrincipal;
    const video = request.videoInputDevices?.[0], audio = request.audioInputDevices?.[0];
    for (const [device, kind] of [
      [video, 'camera'],
      [audio, 'microphone']
    ]) {
      if (!device) continue;
      let permission = Services.perms.testExactPermissionFromPrincipal(principal, kind);
      if (permission === Ci.nsIPermissionManager.UNKNOWN_ACTION) {
        let decision;
        try {
          decision = await browser.browsingContext.currentWindowGlobal.getActor('Vulpes').sendQuery('Vulpes:MediaPermission', {
            id:Services.uuid.generateUUID().toString(), origin:app.origin, manifestURL:app.manifestURL, kind,
          });
        } catch (_) { deny(); return; }
        permission = decision?.allowed ? Ci.nsIPermissionManager.ALLOW_ACTION : Ci.nsIPermissionManager.DENY_ACTION;
        if (decision?.remember) Services.perms.addFromPrincipal(principal, kind, permission);
      }
      if (permission !== Ci.nsIPermissionManager.ALLOW_ACTION) { deny(); return; }
    }
    if ((app.installed && !await archiveVisible()) || !(await actor.checkOSPermission(!!video, !!audio, false))) { deny(); return; }
    const topPrincipal = browser.browsingContext.currentWindowGlobal.documentPrincipal;
    const devices = [];
    for (const [device, kind] of [[video, 'MediaManagerVideo'], [audio, 'MediaManagerAudio']]) {
      if (!device) continue;
      Services.perms.addFromPrincipal(topPrincipal, kind, Ci.nsIPermissionManager.ALLOW_ACTION, Ci.nsIPermissionManager.EXPIRE_SESSION);
      actor.activateDevicePerm(request.windowID, device.mediaSource, device.rawId);
      devices.push(device.deviceIndex);
    }
    actor.sendAsyncMessage('webrtc:Allow', {
      callID: request.callID,
      windowID: request.windowID,
      devices,
    });
  }
  async request(actor, app, operation, params) {
    authorizePlatform(app, operation, params);
    if ((operation === 'dial' && params.emergency === true && app.id === 'emergency-call') &&
        (Services.env.get('VULPES_DEVICE') !== 'sargo' || !actor.browsingContext.isActive))
      throw Error('NOT_SUPPORTED');
    if (operation === 'fingerprint') {
      if (Services.env.get('VULPES_TUNDRA') !== '1' || Services.env.get('VULPES_DEVICE') !== 'sargo')
        throw Error('NOT_SUPPORTED');
      if (['start','configure','delete'].includes(params.action) && !actor.browsingContext.isActive) throw Error('NOT_ACTIVE');
      if (params.action === 'configure' && params.enabled === true) {
        const settings = this.runtime.values;
        if (settings['lockscreen.passcode-lock.enabled'] !== true ||
            !Object.keys(settings['lockscreen.passcode-lock.digest.value'] || {}).length ||
            !Object.keys(settings['lockscreen.passcode-lock.digest.salt'] || {}).length) {
          throw Error('PASSCODE_REQUIRED');
        }
      }
      const {exchange} = ChromeUtils.importESModule('resource://vulpes/host/UnixControl.sys.mjs');
      const reply = await exchange('/run/tundra-fingerprint/control.sock', params, 4096, params.wait === true ? 25000 : 5000);
      if (reply.error) throw Error(reply.error);
      return reply;
    }
    if (operation === 'localPosition') {
      this.locationRequests ||= new WeakMap();
      this.locationRequests.get(actor)?.();
      if (params.action === 'cancel') return null;
      const global = actor.manager;
      const ctx = actor.browsingContext;
      const allowed = () => ctx.currentWindowGlobal === global && global.documentPrincipal.originNoSuffix === app.origin &&
        ctx.top.currentWindowGlobal?.documentURI.host === 'system.localhost' &&
        this.runtime.values['geolocation.enabled'] !== false && Services.prefs.getBoolPref('geo.enabled',true) &&
        Services.perms.testExactPermissionFromPrincipal(global.documentPrincipal,'geo') === Ci.nsIPermissionManager.ALLOW_ACTION;
      if (!allowed()) return {state:'denied'};
      const win = ctx.top.embedderElement.ownerDocument.defaultView;
      if (Services.env.get('VULPES_TUNDRA') === '1' && Services.env.get('VULPES_DEVICE') === 'sargo') {
        const {Subprocess} = ChromeUtils.importESModule('resource://gre/modules/Subprocess.sys.mjs');
        let child, cancelled = false;
        const cancel = ()=>{cancelled = true; child?.kill();};
        this.locationRequests.set(actor,cancel);
        const timer = win.setTimeout(cancel,140000);
        try {
          const args = ['/etc/tundra/sargo-position.py'];
          if (params.allowApproximate === true) args.push('--allow-approximate');
          child = await Subprocess.call({command:'/usr/bin/python3',arguments:args});
          if (cancelled) {child.kill();return {state:'cancelled'};}
          let output = '';
          for (;;) {
            const chunk = await child.stdout.readString();
            if (!chunk) break;
            output += chunk;
            if (output.length > 1024) {child.kill();return {state:'unavailable'};}
          }
          if (cancelled) return {state:'cancelled'};
          if ((await child.wait()).exitCode) return {state:'unavailable'};
          if (!allowed()) return {state:'denied'};
          const position = JSON.parse(output);
          if (position.state === 'ok' && [position.latitude,position.longitude,position.accuracy].every(Number.isFinite) &&
              Math.abs(position.latitude)<=90 && Math.abs(position.longitude)<=180 && position.accuracy>=0) return position;
          return {state:['timeout','providerDenied'].includes(position.state) ? position.state : 'unavailable'};
        } catch {return {state:'unavailable'};}
        finally {
          win.clearTimeout(timer);
          if (this.locationRequests.get(actor) === cancel) this.locationRequests.delete(actor);
        }
      }
      const geo = win.navigator.geolocation;
      if (!geo) return {state:'unavailable'};
      return new Promise(resolve=>{
        let watch, timer, finished = false;
        const finish = result=>{
          if (finished) return;
          finished = true;
          if (watch !== undefined) geo.clearWatch(watch);
          win.clearTimeout(timer);
          this.locationRequests.delete(actor);
          resolve(result);
        };
        this.locationRequests.set(actor,()=>finish({state:'cancelled'}));
        timer = win.setTimeout(()=>finish({state:'timeout'}),30000);
        try {
          watch = geo.watchPosition(position=>{
            if (!allowed()) return finish({state:'denied'});
            const {latitude,longitude,accuracy} = position.coords;
            finish({state:'ok',latitude,longitude,accuracy});
          },error=>finish({state:error.code === 3 ? 'timeout' : error.code === 1 ? 'providerDenied' : 'unavailable'}),
          {enableHighAccuracy:true, maximumAge:0, timeout:30000});
        } catch { finish({state:'unavailable'}); }
      });
    }
    if (operation === 'locationPermission') {
      const current = actor.manager;
      const principal = current.documentPrincipal;
      const top = actor.browsingContext.top.currentWindowGlobal;
      if (principal.originNoSuffix !== app.origin || top.documentURI.host !== 'system.localhost' ||
          !Services.prefs.getBoolPref('geo.enabled',true)) return false;
      const perms = Ci.nsIPermissionManager;
      const existing = Services.perms.testExactPermissionFromPrincipal(principal,'geo');
      if (existing !== perms.UNKNOWN_ACTION && existing !== perms.PROMPT_ACTION) return existing === perms.ALLOW_ACTION;
      const answer = await top.getActor('Vulpes').sendQuery('Vulpes:MediaPermission',{
        id:Services.uuid.generateUUID().toString(),origin:app.origin,manifestURL:app.manifestURL,kind:'geolocation',
      });
      if (actor.browsingContext.currentWindowGlobal !== current) return false;
      if (answer.allowed || answer.remember) Services.perms.addFromPrincipal(principal,'geo',
        answer.allowed ? perms.ALLOW_ACTION : perms.DENY_ACTION,answer.remember ? perms.EXPIRE_NEVER : perms.EXPIRE_SESSION);
      return answer.allowed;
    }
    if (operation === 'firefoxAccount') {
      const {getFxAccountsSingleton} = ChromeUtils.importESModule('resource://gre/modules/FxAccounts.sys.mjs');
      const accounts = getFxAccountsSingleton();
      const user = await accounts.getSignedInUser();
      const engines = ['bookmarks','history','passwords'];
      if (params.action === 'status') return {
        email:user?.email || '', verified:!!user?.verified,
        lastSync:user ? Services.prefs.getStringPref('services.sync.lastSync','') : '',
        engines:Object.fromEntries(engines.map(name=>[name,Services.prefs.getBoolPref('services.sync.engine.'+name,true)])),
      };
      if (params.action === 'engine' && user?.verified && engines.includes(params.name) && typeof params.enabled === 'boolean') {
        Services.prefs.setBoolPref('services.sync.engine.'+params.name,params.enabled);
        return null;
      }
      if (params.action === 'login') {
        const {FxAccountsConfig} = ChromeUtils.importESModule('resource://gre/modules/FxAccountsConfig.sys.mjs');
        const {EnsureFxAccountsWebChannel} = ChromeUtils.importESModule('resource://gre/modules/FxAccountsWebChannel.sys.mjs');
        await FxAccountsConfig.ensureConfigured();
        EnsureFxAccountsWebChannel();
        return FxAccountsConfig.promiseConnectAccountURI('sync','vulpes-settings');
      }
      if (params.action === 'sync' && user?.verified) {
        const service = Cc['@mozilla.org/weave/service;1'].getService(Ci.nsISupports).wrappedJSObject;
        await service.whenLoaded();
        const weave = service.Weave;
        const selected = weave.Service.engineManager.getEnabled().map(engine=>engine.name).filter(name=>engines.includes(name));
        if (!selected.length) return {state:'empty'};
        if (weave.Service.locked || this.syncPending) return {state:'busy'};
        const completed = new Set();
        const observer = (_subject,_topic,name)=>completed.add(name);
        this.syncPending = true;
        Services.obs.addObserver(observer,'weave:engine:sync:finish');
        try {
          await weave.Service.sync({engines:selected,why:'user'});
          const missing = selected.filter(name=>!completed.has(name) || weave.Status.engines[name]?.startsWith('error.'));
          return {state:missing.length ? (missing.length === selected.length ? 'failed' : 'partial') : 'done',missing};
        } finally {
          Services.obs.removeObserver(observer,'weave:engine:sync:finish');
          this.syncPending = false;
        }
      }
      if (params.action === 'logout') { await accounts.signOut(); return null; }
      throw Error('NOT_SUPPORTED');
    }
    if (operation === 'notificationEvent') return this.gaiaNotificationEvent(params);
    if (operation === 'callScreenClosed') {
      this.runtime.broadcast('callscreen-closed', {}, 'system');
      return null;
    }
    if (Services.env.get('VULPES_TUNDRA') === '1') {
      if (operation === 'contact') return this.deviceContact(app, params);
      if (operation === 'capabilities') return tundraCapabilities(this.runtime.release);
      if (operation === 'cameraPreview') return this.nativeCamera.request(actor, params);
      if (operation === 'snapshot') {
        const snapshot = await tundraSnapshot();
        if (app.id === 'system' && params.light === true) {
          await IOUtils.writeUTF8('/run/user/32011/vulpes-light-request', '1');
          try { snapshot.lux = Number(await IOUtils.readUTF8('/run/tundra/display-lux')); } catch {}
        }
        return snapshot;
      }
      if (operation === 'power') return tundraHardware({operation:'power', action:params.action});
      if (operation === 'wifi') return tundraWifi(params);
      if (operation === 'nfc') return tundraRadio('deviceSettings', {action:'nfcPower', enabled:params.enabled});
      if (operation === 'deviceSettings') return tundraRadio('deviceSettings', params);
      if (operation === 'mobileUsage') {
        const paths = params.type === 'wifi' ? ['/sys/class/net/wlan0'] :
          (await IOUtils.getChildren('/sys/class/net')).filter(path=>/\/rmnet_data\d+$/.test(path));
        if (!paths.length) throw Error('NOT_SUPPORTED');
        let total = 0;
        for (const path of paths) {
          for (const counter of ['rx_bytes','tx_bytes']) {
            const value = (await IOUtils.readUTF8(path + '/statistics/' + counter)).trim();
            if (!/^\d+$/.test(value)) throw Error('COUNTER_UNAVAILABLE');
            total += Number(value);
          }
        }
        return total;
      }
      if (operation === 'carrierStatus') {
        const sim = await tundraRadio('mobileSettings', {action:'sim'});
        if (sim.present === false) return {present:false, operator:''};
        if (sim.pin === 'pin' || sim.pin === 'puk') {
          return {present:sim.present, online:sim.radioEnabled, registered:false, operator:'', requiredCode:sim.pin};
        }
        const network = await tundraRadio('mobileSettings', {action:'network'}).catch(() => ({}));
        const registered = ['registered','roaming'].includes(network.status);
        return {present:sim.present, online:sim.radioEnabled, registered, searching:network.status === 'searching',
          strength:network.strength, technology:network.technology, data:network.enabled && network.attached,
          operator:registered ? network.operator || '' : ''};
      }
      if (operation === 'carrierName') {
        const network = await tundraRadio('mobileSettings', {action:'network'});
        return ['registered', 'roaming'].includes(network.status) ? network.operator || '' : '';
      }
      if (operation === 'mobileSettings') return tundraRadio('mobileSettings', params);
      if (operation === 'bluetooth') return tundraBluetooth(params);
      if (['callHistory','ackCallHistory'].includes(operation)) return this.radio(operation, params);
      if (operation === 'imei') {
        if (!actor.manager.documentURI.filePath.startsWith('/dialer/')) throw Error('PERMISSION_DENIED');
        return tundraRadio('imei', {});
      }
      if (operation === 'dial') return this.radio('dial', params);
      if (operation === 'hangup') return tundraRadio('hangup', params);
      if (operation === 'calls') return Date.now() - this.lastCallsAt < 1500 ? this.lastCalls : this.radio('calls');
      if (operation === 'answer') return tundraRadio('answer', params);
      if (operation === 'callAudio') return tundraCallAudio(params);
      if (operation === 'sms') return tundraRadio('sms', params);
      if (operation === 'notification') return this.gaiaNotification(app,params);
      if (['settings', 'capture', 'alarms', 'notification'].includes(operation))
        throw Error('NOT_SUPPORTED');
    }
    if (Services.env.get('VULPES_TUNDRA_STATUS') === '1') {
      if (operation === 'cameraPreview') return this.nativeCamera.request(actor, params);
      if (operation === 'wifi') return tundraWifi(params);
      const radio = Services.env.get('VULPES_TUNDRA_RADIO') === '1';
      if (radio && operation === 'radioPower') return tundraRadio('radioPower',params);
      if (radio && operation === 'calls' && Date.now()-this.lastCallsAt<1500) return this.lastCalls;
      if (radio && ['calls','dial','callHistory','ackCallHistory'].includes(operation)) return this.radio(operation,params);
      if (radio && ['hangup','answer','sms'].includes(operation)) return tundraRadio(operation,params);
      if (radio && operation === 'callAudio') return tundraCallAudio(params);
      if (operation === 'snapshot') return tundraSnapshot();
      if (operation === 'capabilities') return {
        platform:'tundra', platformName:'Tundra', model:'Nokia 2720 Flip',
        adapter:{version:this.runtime.release.adapters.beatles,device:'beatles'}, tundra:this.runtime.release.tundra,
        version:this.runtime.release.version, gaia:this.runtime.release.gaia,
        gecko:Services.appinfo.platformVersion, hardwareStatus:true,
        radioStatus:true, wifiControl:Services.env.get('VULPES_TUNDRA_WIFI') === '1', camera:Services.env.get('VULPES_TUNDRA_CAMERA') === '1', media:true, contacts:true,
        notifications:true, dial:radio, callControl:radio, sms:radio, mms:false, callAudio:radio, alarms:false,
      };
    }
    if (operation === 'capabilities')
      return {
        platform: 'desktop',
        platformName: Services.appinfo.OS,
        adapter: { version: this.runtime.release.adapters?.desktop, device: 'desktop' },
        version: this.runtime.release.version,
        gaia: this.runtime.release.gaia,
        gecko: Services.appinfo.platformVersion,
        camera: true,
        media: true,
        contacts: true,
        notifications: true,
        dial: false,
        sms: false,
        alarms: installed('/usr/bin/gnome-clocks'),
      };
    if (operation === 'systemReady') return null;
    if (operation === 'settings') return this.settings(params.panel);
    if (operation === 'snapshot')
      return {
        'deviceinfo.platform_version': Services.appinfo.platformVersion,
        'deviceinfo.software': 'Vulpes OS ' + this.runtime.release.version,
      };
    if (operation === 'notification') return this.notification(actor, app, params);
    if (operation === 'pick') return this.pick(actor, app, params.type);
    if (operation === 'capture') return this.capture(actor, app);
    if (operation === 'contact') return this.contact(actor, app);
    if (operation === 'alarms') return this.execute('/usr/bin/gnome-clocks', []);
    throw Error('NOT_SUPPORTED');
  }
  execute(path, args) {
    if (!installed(path)) throw Error('PANEL_UNAVAILABLE');
    const process = Cc['@mozilla.org/process/util;1'].createInstance(Ci.nsIProcess);
    process.init(file(path));
    process.runwAsync(args, args.length);
    return null;
  }
  settings(panel) {
    if (!Object.hasOwn(PANELS, panel)) throw Error('PANEL_UNAVAILABLE');
    // No generic Linux location switch exists; do not open an unrelated control.
    if (panel === 'geolocation') throw Error('NOT_SUPPORTED');
    if (installed('/usr/bin/systemsettings'))
      return this.execute('/usr/bin/systemsettings', panel === 'root' ? [] : [PANELS[panel][0]]);
    if (installed('/usr/bin/gnome-control-center'))
      return this.execute(
        '/usr/bin/gnome-control-center',
        panel === 'root' ? [] : [PANELS[panel][1]],
      );
    throw Error('PANEL_UNAVAILABLE');
  }
  async select(actor, kind, multiple = false) {
    if (this.picking) throw Error('PICKER_BUSY');
    this.picking = true;
    try {
      const picker = Cc['@mozilla.org/filepicker;1'].createInstance(Ci.nsIFilePicker);
      picker.init(
        this.window(actor).browsingContext,
        'Vulpes — Import',
        multiple ? Ci.nsIFilePicker.modeOpenMultiple : Ci.nsIFilePicker.modeOpen,
      );
      const filter = {
        pictures: Ci.nsIFilePicker.filterImages,
        music: Ci.nsIFilePicker.filterAudio,
        videos: Ci.nsIFilePicker.filterVideo,
      }[kind];
      if (filter) picker.appendFilters(filter);
      else picker.appendFilter('vCard', '*.vcf; *.vcard');
      if ((await new Promise((resolve) => picker.open(resolve))) !== Ci.nsIFilePicker.returnOK)
        throw Error('AbortError');
      return multiple
        ? Array.from(picker.files, (entry) => entry.QueryInterface(Ci.nsIFile))
        : [picker.file];
    } finally {
      this.picking = false;
    }
  }
  async pick(actor, app, type) {
    const files = await this.select(actor, type, true);
    const names = [];
    for (const item of files) {
      if (item.fileSize > 32 * 1024 * 1024) throw Error('MEDIA_TOO_LARGE_32_MIB');
      const blob = await File.createFromFileName(item.path);
      const name =
        Services.uuid.generateUUID().toString().replace(/[{}]/g, '') + '/' + item.leafName;
      names.push(await this.runtime.media.request(app, { operation: 'add', type, name, blob }));
    }
    return names;
  }
  async deviceContact(app, params) {
    // Sargo has no microSD slot or desktop file-picker service. Only list
    // ordinary vCards from the user's Downloads folder inside the Gaia UI.
    if (app.id !== 'communications') throw Error('PERMISSION_DENIED');
    const {Downloads} = ChromeUtils.importESModule('resource://gre/modules/Downloads.sys.mjs');
    const dir = file(await Downloads.getPreferredDownloadsDirectory());
    const files = [];
    if (dir.exists() && dir.isDirectory() && !dir.isSymlink()) {
      for (const entry of dir.directoryEntries) {
        const item = entry.QueryInterface(Ci.nsIFile);
        if (/\.(vcf|vcard)$/i.test(item.leafName) && !item.isSymlink() && item.isFile())
          files.push(item);
      }
    }
    if (params.action === 'list') return files.map(item=>item.leafName).sort();
    const selected = files.find(item=>item.leafName === params.name);
    if (params.action !== 'import' || !selected) throw Error('FILE_NOT_FOUND');
    return this.importContactFile(app, selected);
  }
  async contact(actor, app) {
    const [item] = await this.select(actor, 'contact');
    return this.importContactFile(app, item);
  }
  async importContactFile(app, item) {
    if (item.fileSize > 1024 * 1024) throw Error('QuotaExceededError');
    const raw = await IOUtils.readUTF8(item.path);
    const cards = readVCards(raw);
    return this.runtime.contacts.importCards(app, cards);
  }
  async capture(actor, app) {
    if (!app.manifest.permissions?.['device-storage:pictures']?.access?.includes('write'))
      throw Error('PERMISSION_DENIED');
    if (this.cameraWindow && !this.cameraWindow.closed) {
      this.cameraWindow.focus();
      throw Error('PICKER_BUSY');
    }
    return new Promise((resolve, reject) => {
      const options = {
        finish: async (blob) => {
          try {
            const name = 'Photo-' + Date.now() + '.jpg';
            const path = await this.runtime.media.request(app, {
              type: 'pictures',
              operation: 'add',
              name,
              blob,
            });
            resolve([path]);
          } catch (e) {
            reject(e);
            throw e;
          }
        },
        cancel: () => reject(Error('AbortError')),
      };
      this.cameraWindow = this.window(actor).openDialog(
        'chrome://vulpes/content/camera.xhtml',
        'vulpes-camera',
        'chrome,dialog=no,resizable,width=660,height=600',
        options,
      );
    });
  }
  saveNotifications() {
    const rows = this.gaiaNotifications.list();
    const work = this.notificationQueue.then(()=>IOUtils.writeJSON(this.notificationPath,rows,
      {tmpPath:this.notificationPath+'.tmp',permissions:0o600}));
    this.notificationQueue = work.catch(()=>{});
    return work;
  }
  async gaiaNotification(app, p) {
    const principal = Services.scriptSecurityManager.createContentPrincipal(Services.io.newURI(app.origin),{});
    const denied = Services.perms.testExactPermissionFromPrincipal(principal,'desktop-notification') === Ci.nsIPermissionManager.DENY_ACTION;
    // Bundled certified Gaia apps retain their install-time manifest permission.
    const permission = !denied && app.manifest.type === 'certified' ? 'granted' : 'denied';
    if (['query','permission'].includes(p.operation)) return permission;
    if (p.operation === 'list') return this.gaiaNotifications.list(app.id);
    if (p.operation === 'close') {
      const row = this.gaiaNotifications.remove(p.id,app.id);
      await this.saveNotifications();
      this.runtime.broadcast('gaia-notification',{type:'desktop-notification-close',id:row.id},'system');
      return null;
    }
    if (p.operation !== 'show') throw Error('METHOD_NOT_SUPPORTED');
    if (permission !== 'granted') throw Error('NOTIFICATIONS_DENIED');
    const row = this.gaiaNotifications.show(app,p);
    await this.saveNotifications();
    this.runtime.broadcast('gaia-notification',row,'system');
    return row.id;
  }
  async gaiaNotificationEvent(p) {
    if (p.type === 'resend') return this.gaiaNotifications.list();
    if (!['desktop-notification-click','desktop-notification-close','desktop-notification-show'].includes(p.type)) throw Error('INVALID_VALUE');
    const row = this.gaiaNotifications.rows.get(String(p.id));
    if (!row) return null;
    if (p.type === 'desktop-notification-show') return null;
    if (p.type === 'desktop-notification-click') {
      const app = this.runtime.apps.find(app=>app.id===row.owner);
      if (row.owner === 'system' && row.tag.startsWith('marketplace-install-')) {
        const target = this.runtime.apps.find(candidate => candidate.installed && candidate.id === row.data?.appId);
        if (target) this.runtime.broadcast('launch',{...notificationLaunch(target),timestamp:Date.now()},'system');
      } else if (row.owner === 'system' && row.tag === 'vulpes-ota') {
        const settings = this.runtime.apps.find(candidate => candidate.id === 'settings');
        if (settings) {
          this.runtime.otaPanelRequested = true;
          this.runtime.broadcast('launch',{...notificationLaunch(settings),timestamp:Date.now()},'system');
          this.runtime.broadcast('ota-panel',{},'settings');
        }
      } else if (app) {
        this.runtime.broadcast('launch',{...notificationLaunch(app),timestamp:Date.now()},'system');
        this.runtime.broadcast('notification-click',row,app.id);
      }
    } else this.runtime.broadcast('notification-close',row,row.owner);
    this.gaiaNotifications.remove(row.id);
    await this.saveNotifications();
    this.runtime.broadcast('gaia-notification',{type:'desktop-notification-close',id:row.id},'system');
    return null;
  }
  notification(actor, app, p) {
    const principal = Services.scriptSecurityManager.createContentPrincipal(
      Services.io.newURI(app.origin),
      {},
    );
    const permission = () => {
      const value = Services.perms.testExactPermissionFromPrincipal(
        principal,
        'desktop-notification',
      );
      return value === Ci.nsIPermissionManager.ALLOW_ACTION
        ? 'granted'
        : value === Ci.nsIPermissionManager.DENY_ACTION
          ? 'denied'
          : 'default';
    };
    if (p.operation === 'query') return permission();
    if (p.operation === 'permission') {
      if (permission() === 'granted') return 'granted';
      const allowed = Services.prompt.confirm(
        this.window(actor),
        'Vulpes OS',
        `Autoriser les notifications de ${app.manifest.name || app.id} ? / Allow notifications?`,
      );
      Services.perms.addFromPrincipal(
        principal,
        'desktop-notification',
        allowed ? Ci.nsIPermissionManager.ALLOW_ACTION : Ci.nsIPermissionManager.DENY_ACTION,
      );
      return allowed ? 'granted' : 'denied';
    }
    if (p.operation === 'list')
      return [...this.notifications.values()].filter((n) => n.owner === app.id);
    const alerts = Cc['@mozilla.org/alerts-service;1'].getService(Ci.nsIAlertsService);
    if (p.operation === 'close') {
      const n = this.notifications.get(p.id);
      if (!n || n.owner !== app.id) throw Error('PERMISSION_DENIED');
      alerts.closeAlert('vulpes-' + n.id);
      this.notifications.delete(n.id);
      return null;
    }
    if (p.operation !== 'show') throw Error('METHOD_NOT_SUPPORTED');
    if (permission() !== 'granted') throw Error('NOTIFICATIONS_DENIED');
    const old =
      p.tag && [...this.notifications.values()].find((n) => n.owner === app.id && n.tag === p.tag);
    const id = old?.id || this.nextId++;
    const data = { ...p, owner: app.id, id };
    const alert = Cc['@mozilla.org/alert-notification;1'].createInstance(Ci.nsIAlertNotification);
    alert.init(
      'vulpes-' + id,
      '',
      p.title || 'Vulpes OS',
      p.body || '',
      true,
      String(id),
      'auto',
      '',
      '',
      principal,
      false,
      false,
      false,
      [],
    );
    const hostWindow = this.window(actor);
    const observer = {
      observe: (_, topic) => {
        if (topic === 'alertclickcallback') {
          if (hostWindow.closed) return;
          hostWindow.focus();
          this.runtime.broadcast(
            'launch',
            {
              manifestURL: app.manifestURL,
              origin: app.origin,
              url: app.origin + (app.manifest.launch_path || '/index.html'),
              timestamp: Date.now(),
            },
            'system',
          );
          this.runtime.broadcast('notification-click', data, app.id);
        }
        if (topic === 'alertfinished' && this.notifications.get(id) === data)
          this.notifications.delete(id);
      },
    };
    this.notifications.set(id, data);
    try {
      alerts.showAlert(alert, observer);
    } catch (error) {
      this.notifications.delete(id);
      throw error;
    }
    return id;
  }
}
