import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('a bookmark change waits for the initial snapshot and updates only its icon', async () => {
  const window = {};
  vm.runInNewContext(readFileSync(new URL('../gaia/apps/homescreen/js/datastore.js', import.meta.url), 'utf8'), {window});
  const mirror = new window.Datastore('bookmarks_store');
  let finishSnapshot;
  mirror._syncQueue = new Promise(resolve => {finishSnapshot = resolve;});
  let record = {id:'https://example.org/', name:'Renamed'};
  const changes = [];
  mirror.datastore = {get:async () => record};
  mirror.set = item => changes.push(item.name);
  mirror.remove = id => changes.push(id);
  mirror.onChange({operation:'update', id:record.id});
  assert.deepEqual(changes, []);
  finishSnapshot();
  await mirror._syncQueue;
  const id = record.id;
  record = null;
  mirror.onChange({operation:'remove', id});
  await mirror._syncQueue;
  assert.deepEqual(changes, ['Renamed', id]);
});
