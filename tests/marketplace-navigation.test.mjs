import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../gaia/apps/marketplace/marketplace.js',import.meta.url),'utf8');
function element(){return Object.assign(new EventTarget(),{style:{},hidden:false,textContent:''});}
async function setup(online=true) {
  const network=new EventTarget(),navigator={language:"en",onLine:online};
  const nodes=Object.fromEntries(['catalogue','message','message-title','message-actions','confirm','open','browse','install','cancel','status','title','question','permissions'].map(id=>[id,element()]));
  let poll,download=null; const calls=[];
  const context={window:{VulpesPlatform:'desktop'},document:{getElementById:id=>nodes[id]},navigator,console,
    addEventListener:network.addEventListener.bind(network),setInterval:fn=>poll=fn,VulpesCompat:{call:async method=>{
      calls.push(method);
      if(method==='locale.current')return 'en';
      if(method==='marketplace.poll'){const url=download;download=null;return url;}
    }}};
  await vm.runInNewContext(source,context);
  return {nodes,poll,calls,setLanguage(value){navigator.language=value;network.dispatchEvent(new Event("languagechange"));},setOnline(value){navigator.onLine=value;network.dispatchEvent(new Event(value?"online":"offline"));},setDownload:()=>download={name:'Test',bytes:1024,token:'test'}};
}
test('closing the Android web view exposes a way back to the catalogue, not a blank frame',async()=>{
  const {nodes:n}=await setup();
  n.catalogue.dispatchEvent(new Event('mozbrowserclose'));
  assert.equal(n.message.hidden,false);assert.equal(n.catalogue.style.visibility,'hidden');
  assert.match(n.status.textContent,/reopen/);
  n.browse.onclick();
  assert.equal(n.message.hidden,true);assert.equal(n.catalogue.style.visibility,'visible');
  assert.match(n.catalogue.src,/mode=app&lang=en/);
});
test('a close notification cannot erase an installation confirmation',async()=>{
  const f=await setup();f.setDownload();await f.poll();
  f.nodes.catalogue.dispatchEvent(new Event('mozbrowserclose'));
  assert.equal(f.nodes.confirm.hidden,false);
});

test('offline catalogue hides its action and reconnects when the network returns',async()=>{
  const f=await setup(false), n=f.nodes;
  assert.equal(n.browse.hidden,true);
  assert.equal(n.catalogue.src,undefined);
  assert.equal(n['message-title'].textContent,'Offline');
  assert.equal(n['message-actions'].hidden,true);
  f.setOnline(true);
  assert.equal(n.browse.hidden,false);
  assert.equal(n.catalogue.style.visibility,'visible');
  f.setOnline(false);
  assert.equal(n.browse.hidden,true);
  assert.equal(n.message.hidden,false);
});

test('reopening a closed catalogue navigates the frame again',async()=>{
  const {nodes:n}=await setup();
  n.catalogue.dispatchEvent(new Event('mozbrowserclose'));
  n.catalogue.src='about:blank';
  n.browse.onclick();
  assert.match(n.catalogue.src,/mode=app&lang=en/);
});

test('losing connectivity while confirming and cancelling dismisses the dialog',async()=>{
  const f=await setup();f.setDownload();await f.poll();
  f.setOnline(false);
  f.nodes.cancel.onclick();
  assert.equal(f.nodes.confirm.hidden,true);
  assert.equal(f.nodes.message.hidden,false);
});

test('the English download confirmation uses MiB',async()=>{
  const f=await setup();f.setDownload();await f.poll();
  assert.match(f.nodes.question.textContent,/MiB/);
});

test('changing language before installation completes does not leave the catalogue in the old language',async()=>{
  const f=await setup();f.setDownload();await f.poll();f.setLanguage('fr');
  f.nodes.cancel.onclick();
  assert.match(f.nodes.catalogue.src,/lang=fr/);
});

test('catalogue Back returns to the previous filter and provides a home link for direct entries',()=>{
  const script=readFileSync(new URL('../host/marketplace-page.js',import.meta.url),'utf8');
  function page(query,referrer=''){
    let link,back=0;
    const doc={documentElement:{lang:'fr'},referrer,body:{prepend:a=>{link=a;}},
      getElementById:()=>link,createElement:()=>Object.assign(new EventTarget(),{style:{}}),querySelectorAll:()=>[]};
    const context={URL,win:{document:doc,location:new URL('https://vulpes-os.org/marketplace/?'+query),
      history:{length:2,back:()=>back++}}};
    vm.runInNewContext(script+';installMarketplacePage(win,()=>{});installMarketplacePage(win,()=>{});',context);
    link?.dispatchEvent(new Event('click',{cancelable:true}));
    return {link,back};
  }
  assert.equal(page('mode=app&lang=fr').link,undefined);
  assert.equal(page('app=2&lang=fr').link,undefined);
  assert.equal(page('mode=app&app=2','https://vulpes-os.org/marketplace/?q=maps').back,1);
  const direct=page('mode=app&app=2');
  assert.equal(direct.back,0);
  assert.equal(direct.link.href,'/marketplace/?mode=app&lang=fr');
});

test('both decisions return to the same listing, only Install commits the package', async()=>{
  for (const accept of [false,true]) {
    const f=await setup();
    f.nodes.catalogue.src='https://vulpes-os.org/marketplace/?app=4';
    f.setDownload();await f.poll();
    if(accept) f.nodes.confirm.dispatchEvent(new Event('submit',{cancelable:true}));
    else f.nodes.cancel.onclick();
    assert.equal(f.nodes.confirm.hidden,true);
    assert.equal(f.nodes.message.hidden,true);
    assert.equal(f.nodes.catalogue.style.visibility,'visible');
    assert.match(f.nodes.catalogue.src,/app=4$/);
    assert.equal(f.calls.includes('marketplace.install'),accept);
  }
});

test('verification indicator follows the label and does not depend on a font',async()=>{
  const script=readFileSync(new URL('../host/marketplace-page.js',import.meta.url),'utf8');
  let click,spinner,finish;
  const link={href:'https://vulpes-os.org/marketplace/index.php?download=1',
    addEventListener:(_,fn)=>click=fn,setAttribute(){},removeAttribute(){},append(node){spinner=node;}};
  const doc={documentElement:{lang:'fr'},querySelectorAll:()=>[link],
    createElement:()=>({style:{},setAttribute(){},animate(){}})};
  const win={location:new URL('https://vulpes-os.org/marketplace/'),document:doc,matchMedia:()=>({matches:false})};
  vm.runInNewContext(script+';installMarketplacePage(win,send);',{win,URL,send:()=>new Promise(r=>finish=r)});
  const pending=click({isTrusted:true,button:0,preventDefault(){}});
  assert.equal(link.textContent,'Vérification de l’application…');
  assert.equal(spinner.textContent,undefined);
  assert.match(spinner.style.cssText,/border-radius:50%/);
  finish();await pending;assert.equal(link.textContent,'Installer dans Vulpes');
});

test('installed listing is disabled until the package is removed',async()=>{
  const script=readFileSync(new URL('../host/marketplace-page.js',import.meta.url),'utf8');
  let installed=true, downloads=0, click;
  const url='https://vulpes-os.org/marketplace/index.php?download=1&lang=fr';
  const link={href:url,addEventListener:(_,fn)=>click=fn,setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];}};
  const doc={documentElement:{lang:'fr'},querySelectorAll:()=>[link]};
  const win={location:new URL('https://vulpes-os.org/marketplace/'),document:doc,addEventListener(){}};
  const refresh=vm.runInNewContext(script+';installMarketplacePage(win,send,status);',{win,URL,
    send:()=>downloads++,status:async()=>installed});
  await refresh();
  assert.equal(link.textContent,'Application déjà installée');
  assert.equal(link.href,undefined);
  await click({isTrusted:true,button:0,preventDefault(){}});
  assert.equal(downloads,0);
  installed=false;await refresh();
  assert.equal(link.textContent,'Installer dans Vulpes');
  assert.equal(link.href,url);
});
