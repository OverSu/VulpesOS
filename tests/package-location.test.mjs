import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const script = readFileSync(new URL('../host/package-location.js', import.meta.url), 'utf8');
for (const precise of [true,false]) test(`foreground GPS app requests precision=${precise} after consent`, async () => {
  const calls = [];
  let onVisibility;
  const document = {mozHidden:true, addEventListener(_, fn) { onVisibility = fn; }};
  const navigator = {geolocation:{}, async vulpesPackageLocation(op) {
    calls.push(op);
    return op === 'Permission' ? true : {state:'ok', latitude:12, longitude:34, accuracy:10};
  }};
  runInNewContext(script, {navigator, document, queueMicrotask, setTimeout, clearTimeout, addEventListener() {}});
  const result = new Promise((ok,fail) => navigator.geolocation.getCurrentPosition(ok,fail,{enableHighAccuracy:precise}));
  assert.deepEqual(calls, []);
  document.mozHidden = false;
  onVisibility();
  assert.equal((await result).coords.accuracy, 10);
  assert.deepEqual(calls, ['Permission',precise ? 'Read' : 'ReadApproximate']);
});
test('refusing permission stops a watch without reading a position', async () => {
  const calls = [];
  const navigator = {geolocation:{}, async vulpesPackageLocation(op) { calls.push(op); return false; }};
  runInNewContext(script, {navigator, document:{mozHidden:false,addEventListener(){}},
    queueMicrotask,setTimeout,clearTimeout,addEventListener(){}});
  const err = await new Promise(resolve => navigator.geolocation.watchPosition(assert.fail,resolve));
  assert.equal(err.code, 1);
  assert.deepEqual(calls,['Permission']);
});

test('a foreground transition retries permission without ending the watch', async () => {
  let resume;
  let checks = 0;
  const navigator = {geolocation:{}, async vulpesPackageLocation(op) {
    if (op === 'Permission') return ++checks === 1 ? {state:'inactive'} : true;
    return {state:'ok', latitude:12, longitude:34, accuracy:10};
  }};
  runInNewContext(script, {navigator, document:{mozHidden:false,addEventListener(){}},
    queueMicrotask,setTimeout(fn) { resume = fn; },clearTimeout(){},addEventListener(){}});
  const result = new Promise((ok,fail) => navigator.geolocation.getCurrentPosition(ok,fail));
  await new Promise(resolve => setImmediate(resolve));
  await resume();
  assert.equal((await result).coords.accuracy, 10);
  assert.equal(checks, 2);
});
