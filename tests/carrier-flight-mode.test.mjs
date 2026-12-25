import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../host/gaia-mobile-settings.js', import.meta.url), 'utf8');

test('Gaia carrier panel ignores superseded modem reads and restores controls after flight mode', async () => {
  const observers = new Map(), nodes = new Map(), reads = [], notices = [];
  const key = 'airplaneMode.status';
  const navigator = {mozSettings: {
    addObserver: (key, fn) => observers.set(key, fn),
    removeObserver: (key, fn) => assert.equal(observers.get(key) === fn && observers.delete(key), true),
    createLock: () => ({get: async () => ({[key]: 'enabled'}), set: async () => {}}),
  }};
  const window = {VulpesNativeTelephony: true, VulpesGaiaUI: {notice: value => notices.push(value)}};
  const call = async (_, {action}) => {
    if (action === 'sim') return {present: false};
    if (action === 'clock') return {};
    assert.equal(action, 'network');
    return new Promise((resolve, reject) => reads.push({resolve, reject}));
  };
  vm.runInNewContext(source, Object.assign(window, {window, navigator, location: {hostname: 'settings.localhost'},
    VulpesCompat: {call}, EventTarget, Event, DOMException, console, addEventListener() {}}));
  const panel = window.VulpesMobileSettings.panels.carrier();
  const element = {querySelector(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {closest() {return this;},
      setAttribute(k,v) {this[k]=v;}, removeAttribute(k) {delete this[k];}, addEventListener() {}});
    return nodes.get(selector);
  }};
  panel.onInit(element);
  await panel.onBeforeShow();
  const data = element.querySelector('#menuItem-enableDataCall gaia-switch');
  const description = element.querySelector('#dataNetwork-desc');
  assert.equal(reads.length, 0);
  assert.equal(data.disabled, true);
  assert.equal(description['data-l10n-id'], 'airplaneMode');
  const change = status => observers.get(key)({settingValue: status});
  const first = change('disabled');
  await change('enabling');
  reads[0].resolve({enabled:true, roaming:false});
  await first;
  assert.equal(data.disabled, true);
  assert.equal(element.querySelector('.carrier-advancedSettings').hidden, true);
  const retry = change('disabled');
  reads[1].reject(Error('RADIO_NOT_READY'));
  await retry;
  assert.equal(data.disabled, true);
  const last = change('disabled');
  reads[2].resolve({enabled:true, roaming:false, operator:'Test', technology:'lte'});
  await last;
  assert.equal(description.textContent, 'Test · LTE');
  assert.equal(description['data-l10n-id'], undefined);
  assert.equal(data.disabled, false);
  assert.equal(data.checked, true);
  panel.onBeforeHide();
  assert.equal(observers.has(key), false);
  assert.deepEqual(notices, []);
});

test('desktop carrier panel follows local airplane mode without a modem', async () => {
  let observe;
  const settings = {
    addObserver(key, callback) { observe = callback; },
    removeObserver() {},
    createLock: () => ({ get: async key => ({[key]: 'disabled'}) }),
  };
  const window = {VulpesPlatform:'desktop'};
  vm.runInNewContext(source, {window, location:{hostname:'settings.localhost'}, navigator:{mozSettings:settings}});
  const nodes = new Map();
  const element = {querySelector(id) {
    if (!nodes.has(id)) nodes.set(id, {closest() {return this;},
      setAttribute(k,v) {this[k]=v;}, addEventListener() {}});
    return nodes.get(id);
  }};
  const panel = window.VulpesDesktopCarrierPanel();
  panel.onInit(element);
  await panel.onBeforeShow();
  const operator = element.querySelector('#dataNetwork-desc');
  assert.equal(operator['data-l10n-id'], 'noSimCard');
  await observe({settingValue:'enabled'});
  assert.equal(operator['data-l10n-id'], 'airplaneMode');
  assert.equal(element.querySelector('#menuItem-enableDataCall gaia-switch').disabled,true);
  await observe({settingValue:'disabled'});
  assert.equal(operator['data-l10n-id'], 'noSimCard');
});

test('Settings recovers when the first SIM read precedes radio startup', async () => {
  const timers = [];
  let reads = 0;
  const navigator = {mozSettings:{addObserver(){}}};
  const window = {VulpesNativeTelephony:true};
  const call = async (_, {action}) => {
    if (action !== 'sim') return {};
    if (++reads === 1) throw Error('RADIO_NOT_READY');
    return {present:true,id:'test-slot',radioEnabled:true,pin:'none',operator:'Test'};
  };
  vm.runInNewContext(source,Object.assign(window,{window,navigator,location:{hostname:'settings.localhost'},
    VulpesCompat:{call}, EventTarget,Event,DOMException,console,addEventListener(){},
    setTimeout(fn,ms){timers.push({fn,ms});}}));
  await new Promise(setImmediate);
  assert.equal(timers[0].ms,500);
  timers.shift().fn();
  await window.VulpesMobileSettings.ready;
  assert.equal(navigator.mozMobileConnections[0].iccId,'test-slot');
  assert.equal(reads,2);
  assert.equal(timers.length,0);
});

test('SIM security prompts only for a required code and never submits a code itself', async () => {
  const events={},shown=[];
  let pin='none';
  const window={VulpesNativeTelephony:true};
  const navigator={mozSettings:{addObserver(){}}};
  const call=async (_, {action})=>{
    if(action==='clock')return {};
    assert.equal(action,'sim');
    return {present:true,id:'test-slot',radioEnabled:true,pin,pinEnabled:true};
  };
  vm.runInNewContext(source,Object.assign(window,{window,navigator,location:{hostname:'settings.localhost'},
    document:{querySelector:()=>({})},VulpesCompat:{call},EventTarget,Event,DOMException,console,
    addEventListener:(name,fn)=>events[name]=fn,
    require:(_,ready)=>ready({show:async (panel,params)=>shown.push([panel,params.method])})}));
  await window.VulpesMobileSettings.ready;
  const open=()=>events.panelready({detail:{current:'#simpin'}});
  await open();pin='pin';await open();await open();pin='puk';await open();
  assert.deepEqual(shown,[['simpin-dialog','unlock_pin'],['simpin-dialog','unlock_puk']]);
});
