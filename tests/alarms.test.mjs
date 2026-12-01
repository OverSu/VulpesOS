import test from 'node:test';
import assert from 'node:assert/strict';
import { Alarms } from '../host/Alarms.sys.mjs';

let saved;
const storage = {
  load: async () => saved && structuredClone(saved),
  save: async (state) => {
    saved = structuredClone(state);
  },
};
const app = {
  id: 'clock',
  origin: 'http://clock.localhost:8765',
  manifest: { permissions: { alarms: {} }, messages: [{ alarm: '/onring.html' }] },
};
const events = [];
const actor = {
  manager: { documentURI: { spec: app.origin + '/onring.html' } },
  sendAsyncMessage: (_name, event) => events.push(event),
};
const launched = [];
const create = async () => {
  const alarms = new Alarms(
    () => app,
    (id) => launched.push(id),
    storage,
    () => 1,
  );
  await alarms.init();
  return alarms;
};
let alarms = await create();
const date = Date.now() + 60_000;
const request = {
  operation: 'add',
  date,
  respectTimezone: 'honorTimezone',
  data: { label: 'Wake up' },
  local: [2026, 8, 23, 9, 0, 0, 0],
};
const id = await alarms.request(actor, app, request);
alarms = await create();
assert.equal((await alarms.request(actor, app, { operation: 'getAll' }))[0].id, id);
assert.throws(() => alarms.request(actor, { ...app, manifest: {} }, request), /PERMISSION_DENIED/);
await alarms.request(actor, app, { operation: 'subscribe' });
alarms.state.records[0].date = Date.now() - 100;
await alarms.tick();
assert.equal(events[0].data.id, id);
assert.equal(saved.pending.length, 0);
assert.equal(saved.records.length, 0);
assert.equal(launched.length, 0);
const pending = await alarms.request(actor, app, { ...request, date: Date.now() - 100 });
alarms.cleanup(actor);
await alarms.tick();
assert.deepEqual(launched, ['clock']);
alarms = await create();
await alarms.request(actor, app, { operation: 'subscribe' });
assert.equal(events.at(-1).data.id, pending);
assert.equal(saved.pending.length, 0);
console.log(
  'PASS: shared alarms persist, enforce permissions and deliver queued events after restart.',
);

const isolated = async () => {
  let fail = false;
  let stored;
  const a = new Alarms(() => app, () => {}, {
    load: async () => null,
    save: async state => {
      if (fail) throw Error('disk full');
      stored = structuredClone(state);
    },
  }, () => {});
  await a.init();
  return {a, fail: value => { fail=value; }, stored: () => stored};
};
test('failed add cannot create a ringing alarm',async()=>{
  const {a,fail}=await isolated();fail(true);
  await assert.rejects(a.request(actor,app,request),/disk full/);
  assert.equal(a.state.records.length,0);
});
test('failed deletion retains a scheduled alarm',async()=>{
  const {a,fail}=await isolated();
  const id=await a.request(actor,app,request);fail(true);
  await assert.rejects(a.request(actor,app,{operation:'remove',id}),/disk full/);
  assert.equal(a.state.records[0].id,id);
});
test('failed transition to pending keeps alarm scheduled for retry',async()=>{
  const {a,fail,stored}=await isolated();
  await a.request(actor,app,{...request,date:Date.now()-100});fail(true);
  await assert.rejects(a.tick(),/disk full/);
  assert.equal(a.state.records.length,1);
  fail(false);await a.tick();assert.equal(stored().pending.length,1);
});
test('cancel queued alarm before delivery',async()=>{
  const {a,stored}=await isolated();
  const id=await a.request(actor,app,{...request,date:Date.now()-100});
  await a.tick();await a.request(actor,app,{operation:'remove',id});
  assert.equal(stored().pending.length,0);
});
test('reject dates outside the supported calendar range',async()=>{
  const {a}=await isolated();
  await assert.rejects(a.request(actor,app,{...request,date:Number.MAX_VALUE}),/InvalidStateError/);
  await assert.rejects(a.request(actor,app,{...request,respectTimezone:'ignoreTimezone',local:[1e12,1,1,0,0,0,0]}),/InvalidStateError/);
});
test('retry failed delivery acknowledgement without ringing twice',async()=>{
  const {a, fail, stored}=await isolated();
  await a.request(actor,app,{...request,date:Date.now()-100});
  await a.tick();
  a.listeners.set(actor,app.id);
  fail(true);
  await assert.rejects(a.tick(),/disk full/);
  fail(false);
  const deliveries=events.length;
  await a.tick();
  assert.equal(stored().pending.length,0,'retry acknowledgement after storage recovers');
  assert.equal(events.length,deliveries);
});
test('retry launch after clock is set back',async()=>{
  const launches=[];
  const {a}=await isolated();
  a.launch=id=>launches.push(id);
  await a.request(actor,app,{...request,date:Date.now()-100});
  a.lastLaunch.set(app.id,Date.now()+3600000);
  await a.tick();
  assert.deepEqual(launches,[app.id],'a backwards clock adjustment does not suppress delivery');
});
test('stop idle alarm timer until a new alarm is scheduled',async()=>{
  let active=0;
  const a=new Alarms(()=>app,()=>{}, {load:async()=>null,save:async()=>{}},
    ()=>{active++;return 7;}, id=>{assert.equal(id,7);active--;});
  await a.init();
  assert.equal(active,0,'no periodic wakeup with an empty alarm store');
  const id=await a.request(actor,app,request);
  assert.equal(active,1);
  await a.request(actor,app,{operation:'remove',id});
  assert.equal(active,0);
  await a.request(actor,app,request);
  assert.equal(active,1,'scheduler restarts when needed');
});
