import test from 'node:test';
import assert from 'node:assert/strict';
import {Connections} from '../host/Connections.sys.mjs';

test('classic Home can request Search while other search commands remain private', t => {
  const previous = globalThis.Services;
  globalThis.Services = {uuid:{generateUUID:()=>'classic-home-port'}};
  t.after(() => { if (previous) globalThis.Services=previous; else delete globalThis.Services; });
  const messages = [];
  const connections = new Connections(actor => actor.app, (...args) => messages.push(args));
  const home = {app:{id:'verticalhome'}};
  const system = {app:{id:'system',origin:'http://system.localhost:8765',manifest:{connections:{'search-results':{}}}},
    manager:{documentURI:{spec:'http://system.localhost:8765/index.html'}}};
  assert.throws(() => connections.connect({app:{id:'gallery'}}, 'search-results', [system.app]), /CONNECTION_DENIED/);
  const [{id}] = connections.connect(home, 'search-results', [system.app]);
  assert.throws(() => connections.send(home,{id,data:{action:'private-window'}}), /CONNECTION_DENIED/);
  connections.send(home,{id,data:{action:'render'}});
  connections.subscribe(system);
  assert.deepEqual(messages.at(-1), [system,'portmessage',{id,data:{action:'render'}}]);
});
