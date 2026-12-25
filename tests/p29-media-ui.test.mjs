import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');

for (const path of ['gaia/shared/js/gesture_detector.js',
  'assets/webapps/gallery.gaiamobile.org/js/frame_scripts.js',
  'assets/webapps/gallery.gaiamobile.org/gaia_build_defer_open.js']) {
  test('Gallery pinch tracks the finger distance on '+path, () => {
    const source=read(path);
    const detector=source.match(/var GestureDetector\s*=[\s\S]*?return GD;\s*\}\(\)\);/)[0];
    const GD=vm.runInNewContext(detector+';GestureDetector',{console});
    const gd=new GD({}, {scaleThreshold:2});
    const scales=[];
    gd.emitEvent=(name,data)=>{if(name==='transform')scales.push(data.relative.scale);};
    const touch=(id,x)=>({identifier:id,screenX:x,clientX:x,screenY:0,clientY:0});
    const first=touch(1,0),second=touch(2,100);
    const event=(type,touches,changed)=>gd.handleEvent({type,touches,changedTouches:[changed],timeStamp:1,target:{}});
    event('touchstart',[first],first);
    event('touchstart',[first,second],second);
    for(const x of [101,110,125,100]){
      const moved=touch(2,x);event('touchmove',[first,moved],moved);
    }
    assert.deepEqual(scales,[1.1,125/110,0.8]);
    if(path.includes('assets/'))assert.match(source,/new GestureDetector\((frames|frame.container),\s*\{scaleThreshold:\s*2\}/);
  });
}

test('reusing the tone picker replaces sections and only cancels the current request',async()=>{
  const picker=read('gaia/apps/ringtones/js/pick.js');
  assert.ok(read('assets/webapps/ringtones.gaiamobile.org/gaia_build_defer_pick.js').endsWith(picker));
  const sections=[], cancel=[],ready=[];
  const nodes={'list-parent':{replaceChildren:()=>sections.splice(0)},header:new EventTarget(),set:new EventTarget()};
  let open;
  const body={dataset:{}}, tones={list:async()=>[],toneTypes:['ringtone','alerttone']};
  function ToneList(name){sections.push(name);}
  ToneList.prototype.add=()=>{};
  const ctx={window:{builtInRingtones:tones,customRingtones:tones,sdCardRingtones:tones},
    navigator:{mozSetMessageHandler:(_,fn)=>open=fn,mozL10n:{once:fn=>ready.push(fn)}},
    document:{body,getElementById:id=>nodes[id],querySelector:()=>body},AbortController,ToneList,
    TonePlayer:class {stop(){} }};
  vm.runInNewContext(picker,ctx);
  for(const type of ['ringtone','alerttone','ringtone']){
    open({source:{data:{type}},postError:()=>cancel.push(type)});
    if(type==='ringtone')while(ready.length)ready.shift()();
  }
  await new Promise(setImmediate);
  assert.equal(sections.length,4);assert.equal(new Set(sections).size,4);
  nodes.header.dispatchEvent(new Event('action'));assert.deepEqual(cancel,['ringtone']);
});

test('the three media apps open with the Gaia status bar',()=>{
  for(const app of ['camera','gallery','video']){
    for(const dir of ['gaia/apps/'+app,'assets/webapps/'+app+'.gaiamobile.org'])
      assert.equal(JSON.parse(read(dir+'/manifest.webapp')).fullscreen,false);
  }
});
