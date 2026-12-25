import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../gaia/apps/homescreen/js/pages.js', import.meta.url), 'utf8');
const bundle = readFileSync(new URL('../assets/webapps/homescreen.gaiamobile.org/gaia_build_defer_index.js', import.meta.url), 'utf8');
const bind = source.slice(source.indexOf('function enableReordering'), source.indexOf('function Pages()')).trim();

test('edit-mode drag and arrow keys persist the visual order across reopening', () => {
  assert.ok(bundle.includes(bind));
  const events = {}, saved = new Map(), cards = ['A','B','C'].map((id,i) => ({
    dataset:{id}, style:{order:i}, closest(){ return this; }, setPointerCapture(){},
  }));
  const document = {addEventListener(){}, createElement:()=>({}), head:{append(){}},
    elementFromPoint:()=>cards[2]};
  const view = {pages:{children:cards, addEventListener:(type,fn)=>{events[type]=fn;}, synchronise(){}}};
  const attach = vm.runInNewContext('('+bind+')', {document,localStorage:{
    getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value),removeItem:key=>saved.delete(key),
  }});
  attach(view);
  const event = {target:cards[0],isPrimary:true,button:0,pointerId:1};
  events.pointerdown(event); events.pointerup(event);
  assert.equal(saved.size,0);
  view.editMode = true;
  events.pointerdown(event); events.pointerup(event);
  assert.deepEqual(JSON.parse(saved.values().next().value), ['B','C','A']);
  events.keydown({target:cards[0],key:'ArrowUp',preventDefault(){},stopPropagation(){}});
  attach(view);
  assert.deepEqual(Array.from(view.pinOrder), ['B','A','C']);
  view.forgetPinOrder('B');
  assert.deepEqual(Array.from(view.pinOrder), ['A','C']);
});

test('Gaia applies stored ranks when rendering existing cards and prepends new pins', () => {
  for (const script of [source, bundle.slice(bundle.indexOf('(function(exports){const PAGES_ICON_SIZE=30;'),
      bundle.indexOf('exports.Pages=Pages;') + 'exports.Pages=Pages;}(window));'.length)]) {
    const window = {};
    vm.runInNewContext(script, {window, setTimeout(){}});
    const render = window.Pages.prototype.updatePinnedPage;
    const rank = url => {
      const card = {style:{}, dataset:{}};
      render.call({pinOrder:['B','A']}, card, {url, pinTime:4000});
      return card.style.order;
    };
    assert.deepEqual(['A','B','C'].sort((a,b)=>rank(a)-rank(b)), ['C','B','A']);
  }
});
