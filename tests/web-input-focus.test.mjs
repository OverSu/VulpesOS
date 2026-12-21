import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../host/actors/WebInputParent.sys.mjs',import.meta.url),'utf8');
function setup({visible=true,bundled=false,foreground=true,sargo=false,installed=false}={}) {
  const top={},calls=[];
  const browser={browsingContext:top,ownerDocument:{hasFocus:()=>foreground},focus:()=>calls.push('focus')};
  const Runtime={identity:()=>installed?{id:'user-test',installed:true}:bundled?{id:'system'}:null,inputIdentity:()=>visible?{id:'system'}:null,input:{changed(actor){ calls.push('input'); if (visible) this.focus={actor}; },cleanup(){}}};
  const Actor=vm.runInNewContext(source.replace(/^import .*;\n/gm,'').replace('export class','class')+';WebInputParent',{
    JSWindowActorParent:class{},Runtime,Views:{entries:new Map([[1,{browser}]])},
    Services:{ppmm:{sharedData:new Map([['vulpes:sargo-caret',sargo]])}}
  });
  const actor=new Actor();actor.browsingContext={top};
  actor.manager={isClosed:false};
  actor.sendAsyncMessage=name=>calls.push(name);
  return {actor,calls};
}
test('only the accepted Sargo web editor gets the caret and can release it',()=>{
  const {actor,calls}=setup({sargo:true});
  actor.receiveMessage({name:'Vulpes:InputFocus',data:{type:'input'}});
  actor.releaseCaret();
  assert.deepEqual(calls,['input','Vulpes:ShowWebCaret','Vulpes:ReleaseCaret']);
  for (const flags of [{sargo:false},{sargo:true,visible:false},{sargo:true,bundled:true}]) {
    const other=setup(flags);
    other.actor.receiveMessage({name:'Vulpes:InputFocus',data:{type:'input'}});
    assert.ok(!other.calls.includes('Vulpes:ShowWebCaret'));
  }
});
test('a visible web view receives focus without giving the page Gaia permissions',()=>{
  const {actor,calls}=setup();actor.receiveMessage({name:'Vulpes:WebActivate'});assert.deepEqual(calls,['focus']);
  assert.throws(()=>actor.receiveMessage({name:'Vulpes:Request'}),/METHOD_NOT_SUPPORTED/);
});
for(const flags of [{visible:false},{bundled:true},{foreground:false}])test('hidden, bundled and background pages cannot steal focus '+JSON.stringify(flags),()=>{
  const {actor,calls}=setup(flags);actor.receiveMessage({name:'Vulpes:WebActivate'});assert.deepEqual(calls,[]);
});

test('Marketplace editors get the Gaia keyboard only in the visible app frame',async()=>{
  for (const visible of [true,false]) {
    const {actor,calls}=setup({installed:true,sargo:true});
    const ctx=actor.browsingContext;
    ctx.id=35; ctx.parent=ctx.top; ctx.isActive=true; ctx.currentWindowGlobal=actor.manager;
    ctx.top.currentWindowGlobal={documentURI:{host:'system.localhost'},getActor:()=>({
      sendQuery:async(name,{contextId})=>{assert.equal(name,'Vulpes:ViewState');assert.equal(contextId,35);return {visible};}
    })};
    await actor.receiveMessage({name:'Vulpes:InputFocus',data:{type:'textarea'}});
    assert.deepEqual(calls,visible?['input','Vulpes:ShowWebCaret']:[]);
  }
});
