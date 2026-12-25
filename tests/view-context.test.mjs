import test from 'node:test';
import assert from 'node:assert/strict';
import {Views} from '../host/Views.sys.mjs';
test('cross-site navigation replaces the allowed input context and removes stale IDs',()=>{
  const data=new Map([['vulpes:host-contexts',[1,2]],['vulpes:native-touch',false]]);let flushed=0,touch;
  globalThis.Services={appinfo:{platformVersion:'161.0.1'},ppmm:{sharedData:{get:k=>data.get(k),set:(k,v)=>data.set(k,v),flush:()=>flushed++}}};
  const entry={topContextId:2,browser:{browsingContext:{id:3,setRDMPaneMaxTouchPoints:n=>touch=n}}};
  Views.syncContext(entry);
  assert.deepEqual(data.get('vulpes:host-contexts'),[1,3]);assert.equal(entry.topContextId,3);
  assert.equal(touch,1);assert.equal(entry.browser.browsingContext.touchEventsOverride,'enabled');
  assert.equal(entry.browser.browsingContext.customUserAgent,'Mozilla/5.0 (Linux; VulpesOS; Mobile; rv:161.0) Gecko/161.0 Firefox/161.0');
  Views.syncContext(entry);assert.equal(flushed,1);
  delete globalThis.Services;
});

test('the external page stays behind the notification tray until the close transition ends',async()=>{
  let covered=false;
  const rect={left:0,top:0,width:360,height:600};
  const document={documentElement:{hasAttribute:()=>covered},getElementById:()=>({getBoundingClientRect:()=>rect})};
  const browser={ownerDocument:{defaultView:{document,mozInnerScreenX:0,mozInnerScreenY:0}},
    style:{visibility:'hidden'},isConnected:true,getBoundingClientRect:()=>rect};
  const entry={geometry:{...rect,visible:true},browser,actor:{browsingContext:{},manager:{documentPrincipal:{originNoSuffix:'http://search.localhost:8765'}}}};
  for (const [tray,visible] of [[false,true],[true,false],[true,false],[false,true]]) {
    covered=tray;
    await Views.layout(entry);
    assert.equal(browser.docShellIsActive,visible);
    assert.equal(browser.style.visibility,visible?'visible':'hidden');
  }
});
