import test from 'node:test';
import assert from 'node:assert/strict';
import { tundraWifi } from '../host/Tundra.sys.mjs';

test('Wi-Fi bursts share one scan, cache errors, and retry after cooldown', async () => {
  const realNow = Date.now;
  let now = realNow(), starts = 0, release;
  let reply = {result:{networks:[]}};
  let gate = new Promise(resolve => {release = resolve;});
  Date.now = () => now;
  globalThis.Services = {env:{get:key => key==='VULPES_TUNDRA_WIFI'?'1':''}};
  globalThis.ChromeUtils = {importESModule:() => ({Subprocess:{call:async () => {
    starts++;
    let read = false;
    return {stdin:{write:async () => {},close:async () => {}},
      stdout:{readString:async () => {
        await gate;
        if (read) return null;
        read = true;
        return JSON.stringify(reply);
      }},wait:async () => ({exitCode:0})};
  }}})};
  try {
    const burst = Array.from({length:1000}, () => tundraWifi({operation:'scan'}));
    assert.equal(starts, 1);
    release();
    assert.ok((await Promise.all(burst)).every(r => r.networks.length === 0));
    await tundraWifi({operation:'scan'});
    assert.equal(starts, 1);
    await tundraWifi({operation:'known'});
    await tundraWifi({operation:'status'});
    await tundraWifi({operation:'scan'});
    assert.equal(starts, 3, 'read-only status and saved networks preserve the radio scan cache');
    starts -= 2;
    now += 6000;
    reply = {error:'WIFI_UNAVAILABLE'};
    const failures = await Promise.allSettled(Array.from({length:1000}, () => tundraWifi({operation:'scan'})));
    assert.ok(failures.every(r => r.status === 'rejected'));
    assert.equal(starts, 2);
    await assert.rejects(tundraWifi({operation:'scan'}), /WIFI_UNAVAILABLE/);
    assert.equal(starts, 2);
    now += 6000;
    reply = {result:{networks:[]}};
    await tundraWifi({operation:'scan'});
    assert.equal(starts, 3);
    reply = {result:{disconnected:true}};
    await tundraWifi({operation:'disconnect'});
    reply = {result:{networks:[]}};
    await tundraWifi({operation:'scan'});
    assert.equal(starts, 5, 'disconnect invalidates the scan cache');
  } finally { Date.now = realNow; }
});

test('Gaia scans disconnected Wi-Fi every 20 seconds and stops when disabled', async () => {
  const {readFile} = await import('node:fs/promises');
  const vm = await import('node:vm');
  let timer, interval, scans = 0, cleared = 0;
  const observers = {};
  const manager = {connection:{status:'disconnected'}, getNetworks:() => {scans++;}};
  const window = {navigator:{mozSettings:{},mozWifiManager:manager,battery:{addEventListener(){}}},addEventListener(){}};
  const context = vm.createContext({window,console,
    LazyLoader:{load:async () => {}}, Service:{request:async () => {},registerState(){}},
    WifiIcon:class {start(){} update(){}}, WifiWakeLockManager:class {start(){}},
    SettingsListener:{getSettingsLock:() => ({get:() => ({})}),observe:(key,value,cb) => {observers[key]=cb;cb(value);}},
    setInterval:(cb,ms) => {timer=cb;interval=ms;return 123;},clearTimeout:id => {if(id===123) cleared++;}
  });
  vm.runInContext(await readFile(new URL('../overrides/system.gaiamobile.org/js/wifi.js',import.meta.url),'utf8'),context);
  window.Wifi.start();
  assert.equal(interval,20000);
  assert.equal(scans,0);
  timer();assert.equal(scans,1);
  manager.connection.status='connected';timer();assert.equal(scans,1);
  observers['wifi.enabled'](false);assert.equal(cleared,1);
});

test('Native Wi-Fi acknowledges unchanged settings and completes delayed radio changes', async () => {
  const {readFile} = await import('node:fs/promises');
  const vm = await import('node:vm');
  const events = {}, observers = new Map(), changes = [];
  let hardware = false, completeRadio;
  const navigator = {mozSettings:{addObserver:(key,fn)=>observers.set(key,fn)}};
  const call = async (method, params) => {
    if(method==='settings.set') {
      for(const [key,value] of Object.entries(params.values)) observers.get(key)?.({settingValue:value});
      return;
    }
    if(params.operation==='setEnabled') {
      changes.push(params.enabled);
      await new Promise(resolve=>{completeRadio=resolve;});
      hardware=params.enabled;
    }
    return {enabled:hardware,networks:[]};
  };
  const context=vm.createContext({navigator,console,Event,EventTarget,DOMException,
    window:{VulpesNativeWifi:true},location:{hostname:'system.localhost'},
    VulpesCompat:{call,request:x=>x},addEventListener:(name,fn)=>{events[name]=fn;}});
  vm.runInContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'),context);
  let disabled=0,enabled=0;
  navigator.mozWifiManager.ondisabled=()=>disabled++;
  navigator.mozWifiManager.onenabled=()=>enabled++;
  await events.DOMContentLoaded();
  await new Promise(setImmediate);
  assert.equal(disabled,1,'initial same-state acknowledgement releases Gaia controls');
  observers.get('wifi.enabled')({settingValue:false});
  await new Promise(setImmediate);
  assert.equal(disabled,2);
  assert.equal(changes.length,0,'no unnecessary hardware call');
  observers.get('wifi.enabled')({settingValue:true});
  await new Promise(setImmediate);
  assert.equal(navigator.mozWifiManager.enabled,false,'do not announce success before hardware');
  completeRadio();await new Promise(setImmediate);
  assert.equal(enabled,1);
  assert.equal(navigator.mozWifiManager.enabled,true);
});

test('scan without an association does not send Gaia an invalid signal event', async () => {
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  let connected=false, signals=0;
  const navigator={};
  const context=vm.createContext({navigator,console,Event,EventTarget,DOMException,
    window:{VulpesNativeWifi:true},location:{hostname:'settings.localhost'},addEventListener(){},
    VulpesCompat:{request:p=>p,call:async()=>({enabled:true,networks:[
      {ssid:'Test network',id:'/ap/1',signal:80,security:'wpa-psk',connected}
    ]})}});
  vm.runInContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'),context);
  const manager=navigator.mozWifiManager;
  manager.onconnectioninfoupdate=event=>{
    // The original Settings WifiUtils reads event.network.ssid unconditionally.
    assert.equal(event.network.ssid,'Test network');
    assert.equal(event.relSignalStrength,80);signals++;
  };
  assert.equal((await manager.getNetworks()).length,1);
  assert.equal(signals,0);assert.equal(manager.connectionInformation,null);
  connected=true;await manager.getNetworks();
  assert.equal(signals,1);assert.equal(manager.connection.status,'connected');
  connected=false;await manager.getNetworks();assert.equal(signals,1);
});

test('live native association updates Gaia after reconnect without a scan', async () => {
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  let refresh, state={enabled:true,state:'disconnected',networks:[]}, signals=0;
  const events={},navigator={mozSettings:{addObserver(){}}};
  const context=vm.createContext({navigator,console,Event,EventTarget,DOMException,
    window:{VulpesNativeWifi:true},location:{hostname:'system.localhost'},
    document:{hidden:true},setInterval:fn=>{refresh=fn;return 1;},clearInterval(){},
    addEventListener:(name,fn)=>{events[name]=fn;},
    VulpesCompat:{request:p=>p,call:async()=>state}});
  vm.runInContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'),context);
  await events.DOMContentLoaded();
  const manager=navigator.mozWifiManager;
  manager.onconnectioninfoupdate=()=>signals++;
  state={enabled:true,state:'connected',macAddress:'00:11:22:33:44:55',
    network:{ssid:'Test',security:'wpa-psk',signal:72,savedId:'0'},
    connectionInformation:{ipAddress:'192.0.2.3',linkSpeed:72}};
  await refresh();
  assert.equal(manager.connection.status,'connected');
  assert.equal(manager.connectionInformation.ipAddress,'192.0.2.3');
  assert.equal(manager.connectionInformation.relSignalStrength,72);
  assert.equal(manager.macAddress,state.macAddress);
  assert.equal(signals,1);
  state={enabled:false,state:'disabled'};await refresh();
  assert.equal(manager.connection.status,'disconnected');
  assert.equal(manager.connectionInformation,null);
});

test('Gaia signal update tolerates a pending list and SSIDs with selector characters', async () => {
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  let utils,items=[],level;
  const icon={className:'wifi-icon level-0',classList:{add:value=>{level=value;}}};
  const context=vm.createContext({console,define:factory=>{utils=factory(()=>({getWifiManager:()=>({})}));},
    document:{querySelectorAll:selector=>{assert.equal(selector,'li[data-ssid]');return items;}}});
  vm.runInContext(await readFile(new URL('../gaia/apps/settings/js/modules/wifi_utils.js',import.meta.url),'utf8'),context);
  const network={ssid:'Cafe "[wifi]"'};
  assert.doesNotThrow(()=>utils.updateNetworkSignal(network,80));
  assert.doesNotThrow(()=>utils.updateNetworkSignal(null,80));
  items=[{dataset:{ssid:network.ssid},querySelector:()=>icon}];
  utils.updateNetworkSignal(network,80);
  assert.equal(level,'level-4');
});

test('saved networks outside the scan have zero signal and retain security type', async () => {
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  const navigator={};
  const context=vm.createContext({navigator,console,Event,EventTarget,DOMException,
    window:{VulpesNativeWifi:true},location:{hostname:'system.localhost'},addEventListener(){},
    VulpesCompat:{request:p=>p,call:async()=>({networks:[{id:'4',ssid:'Office',security:'unsupported'}]})}});
  vm.runInContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'),context);
  const [network]=await navigator.mozWifiManager.getKnownNetworks();
  assert.equal(network.relSignalStrength,0);
  assert.equal(network.security[0],'WPA-EAP');
  assert.equal(network.savedId,'4');
});

test('association remains visible during a scan and clears after a rejected password', async () => {
  const {readFile} = await import('node:fs/promises');
  const vm = await import('node:vm');
  const navigator = {};
  let rejectConnect;
  const call = async (_, params) => {
    if (params.operation === 'connect') return new Promise((_, reject) => { rejectConnect = reject; });
    return {enabled:true, state:'disconnected', networks:[]};
  };
  const ctx = vm.createContext({navigator, console, Event, EventTarget,
    window:{VulpesNativeWifi:true}, location:{hostname:'settings.localhost'},
    addEventListener(){}, VulpesCompat:{call, request:value=>value}});
  vm.runInContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'),ctx);
  const manager = navigator.mozWifiManager;
  const result = manager.associate({ssid:'Lab', security:['WPA-PSK'], psk:'test'});
  await manager.getNetworks();
  assert.equal(manager.connection.status,'connecting');
  assert.equal(manager.connection.network.ssid,'Lab');
  assert.equal(manager.connection.network.psk,undefined);
  assert.equal(manager.connectionInformation,null);
  rejectConnect(Error('WIFI_CONNECT_FAILED'));
  await assert.rejects(result,/WIFI_CONNECT_FAILED/);
  assert.equal(manager.connection.status,'disconnected');
});

test('a late Wi-Fi broker initializes Gaia after the first status read fails', async () => {
  const {readFile} = await import('node:fs/promises');
  const vm = await import('node:vm');
  let retry, attempts = 0, observers = 0;
  const events = {};
  const navigator = {mozSettings:{addObserver(){ observers++; }}};
  const call = async (_, params) => {
    if (params.operation === 'status' && ++attempts === 1) throw Error('BROKER_READ_FAILED');
    return {enabled:true, state:'disconnected', networks:[]};
  };
  vm.runInNewContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'), {
    navigator, console, Event, EventTarget, window:{VulpesNativeWifi:true},
    location:{hostname:'settings.localhost'}, VulpesCompat:{call, request:value=>value},
    addEventListener:(key,cb)=>{events[key]=cb;}, setTimeout:cb=>{retry=cb;}, setInterval(){}
  });
  await events.DOMContentLoaded();
  assert.equal(observers,0);
  await retry();
  assert.equal(navigator.mozWifiManager.enabled,true);
  assert.equal(observers,1);
});

test('two APs with the same name keep the active AP identifier; a saved network uses its profile ID',async()=>{
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  const inactive={id:'ap-a',ssid:'Campus',security:'open',signal:75};
  const active={id:'ap-b',ssid:'Campus',security:'wpa-psk',signal:40,connected:true,savedId:'profile-b'};
  const state={enabled:true,state:'connected',networks:[inactive,active],network:active};
  const navigator={};let target;
  const call=async(_,p)=>{
    if(p.operation==='known')return {networks:[{id:'profile-b',ssid:'Campus',security:'wpa-psk'}]};
    if(p.operation==='connect')target=p.id;
    return state;
  };
  vm.runInNewContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'),{
    navigator,window:{VulpesNativeWifi:true},location:{hostname:'system.localhost'},Event,EventTarget,
    VulpesCompat:{call,request:p=>p},addEventListener(){}});
  const wifi=navigator.mozWifiManager;
  await wifi.getNetworks();
  assert.equal(wifi.connection.network.vulpesId,'ap-b');
  const [known]=await wifi.getKnownNetworks();await wifi.associate(known);assert.equal(target,'profile-b');
});

test('live Wi-Fi updates distinguish roaming, unknown targets and unchanged polling',async()=>{
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  const events={}, navigator={mozSettings:{addObserver(){}}};
  let state={enabled:true, state:'disconnected', networks:[]}, refresh;
  vm.runInNewContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'),{
    navigator,document:{},window:{VulpesNativeWifi:true},location:{hostname:'system.localhost'},
    Event,EventTarget,console,VulpesCompat:{call:async()=>state,request:p=>p},
    addEventListener:(k,cb)=>{events[k]=cb;},setInterval:cb=>{refresh=cb;},clearInterval(){}});
  await events.DOMContentLoaded();
  const wifi=navigator.mozWifiManager;
  let signals=0, changes=0;
  wifi.onconnectioninfoupdate=()=>signals++;
  wifi.onstatuschange=()=>changes++;
  state={enabled:true,state:'connected',network:{id:'ap1',ssid:'Lab',signal:10,security:'open'}};
  await refresh();
  assert.equal(wifi.connection.network.vulpesId,'ap1');
  await refresh();
  assert.equal(signals,1);
  state.network.id='ap2';
  await refresh();
  assert.equal(changes,2);
  state={enabled:true,state:'connecting'};
  await refresh();
  assert.equal(wifi.connection.status,'connecting');
  assert.equal(wifi.connectionInformation,null);
});


test('a scan started before disabling Wi-Fi cannot overwrite a newer scan cache', async () => {
  const {tundraWifi: wifi} = await import('../host/Tundra.sys.mjs?scan-generation');
  const responses=[];
  globalThis.Services={env:{get:key => key==='VULPES_TUNDRA_WIFI'?'1':''}};
  globalThis.ChromeUtils={importESModule:()=>({Subprocess:{call:async ()=>{
    let read=false;
    const result=new Promise(resolve=>responses.push(resolve));
    return {stdin:{write:async()=>{},close:async()=>{}},stdout:{readString:async()=>{
      if(read)return null;read=true;return JSON.stringify({result:await result});
    }},wait:async()=>({exitCode:0})};
  }}})};
  const stale=wifi({operation:'scan'});
  const off=wifi({operation:'setEnabled',enabled:false});
  responses[1]({enabled:false});await off;
  const fresh=wifi({operation:'scan'});
  assert.equal(responses.length,3);
  responses[2]({enabled:false,networks:[]});await fresh;
  responses[0]({enabled:true,networks:[{ssid:'Old'}]});await stale;
  assert.equal((await wifi({operation:'scan'})).enabled,false);
});

test('status icon resets stale bars and the connecting spinner when telemetry disappears', async () => {
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  const window={};
  vm.runInNewContext(await readFile(new URL('../gaia/apps/system/js/wifi_icon.js',import.meta.url),'utf8'),{
    window,BaseIcon:function(){},navigator:{mozL10n:{setAttributes(){}}}
  });
  const icon=new window.WifiIcon();
  const wifi={connection:{status:'connected'},connectionInformation:null};
  Object.assign(icon,{manager:{wifiManager:wifi},element:{dataset:{level:'4',connecting:'true'}},
    enabled:()=>true,show(){},publish(){}});
  icon.update();
  assert.equal(icon.element.dataset.level,0);
  assert.equal(icon.element.dataset.connecting,undefined);
  for (const [signal,level] of [[-1,0],[NaN,0],[21,1],[99,4]]) {
    wifi.connectionInformation={relSignalStrength:signal};
    icon.update();
    assert.equal(icon.element.dataset.level,level);
  }
});

test('Wi-Fi startup retries early and reports a saved association without scanning', async () => {
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  const events={},timers=[],ops=[];
  const navigator={mozSettings:{addObserver(){}}};
  const ready={enabled:true,state:'connected',network:{ssid:'Test',security:'open'}};
  const call=async(method,params)=>{
    if(method==='platform.wifi'){
      ops.push(params.operation);
      if(ops.length===1)throw Error('WIFI_UNAVAILABLE');
      return ready;
    }
    return {value:true};
  };
  const ctx={navigator,console,Event,EventTarget,DOMException,window:{VulpesNativeWifi:true},
    location:{hostname:'system.localhost'},VulpesCompat:{call,request:x=>x},setInterval(){},
    addEventListener:(key,fn)=>{events[key]=fn;},setTimeout:(fn,delay)=>timers.push({fn,delay})};
  vm.runInNewContext(await readFile(new URL('../host/gaia-wifi.js',import.meta.url),'utf8'),ctx);
  await events.DOMContentLoaded();
  assert.equal(timers[0].delay,500);
  await timers.shift().fn();
  assert.deepEqual(ops,['status','status']);
  assert.equal(navigator.mozWifiManager.connection.network.ssid,'Test');
});
