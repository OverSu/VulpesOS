import assert from 'node:assert/strict';
import {Activities, isGaiaActivity} from '../services/activities.mjs';
const apps=[{id:'settings',origin:'http://settings.localhost'},{id:'wallpaper',origin:'http://wallpaper.localhost',manifest:{activities:{pick:{href:'/pick.html'}}}},{id:'ringtones',origin:'http://ringtones.localhost',manifest:{activities:{pick:{href:'/pick.html'}}}}];
const caller={app:apps[0],manager:{documentURI:{spec:'http://settings.localhost/#display'}}};
const picker={app:apps[1]}, stranger={app:apps[2]};
const events=[],launches=[];
const broker=new Activities({identity:p=>p.app,apps:()=>apps,launch:(...a)=>launches.push(a),notify:(...a)=>events.push(a),uuid:()=> 'request-1'});
const pending=broker.start(caller,{name:'pick',data:{type:'image/*'}});
assert.equal(events.length,0);
broker.subscribe(picker);assert.equal(events.length,1);
assert.throws(()=>broker.finish(stranger,{id:'request-1',result:{}}),/PERMISSION_DENIED/);
assert.throws(()=>broker.start(caller,{name:'pick',data:{type:'image/*'}}),/ACTIVITY_BUSY/);
broker.finish(picker,{id:'request-1',result:{blob:{__vulpesBlobV1:true,type:'image/png',base64:'YWJj'}}});
assert.equal((await pending).blob.base64,'YWJj');assert.equal(launches.at(-1)[1],'http://settings.localhost/#display');
const cancelled=broker.start(caller,{name:'pick',data:{type:'image/*'}});
broker.subscribe(picker);broker.cleanup(picker);await assert.rejects(cancelled,/ACTIVITY_CANCELLED/);
assert.throws(()=>broker.start({app:{id:'untrusted'}},{name:'pick',data:{type:'image/*'}}),/PERMISSION_DENIED/);
assert.throws(()=>broker.provider({name:'pick',data:{type:'video/mp4'}}),/ACTIVITY_NOT_SUPPORTED/);
const abandoned = broker.start(caller,{name:'pick',data:{type:'image/*'}});
assert.throws(()=>broker.cancel(stranger),/PERMISSION_DENIED/);
broker.cancel({app:{id:'system'}});
await assert.rejects(abandoned,/ACTIVITY_CANCELLED/);
const reopened = broker.start(caller,{name:'pick',data:{type:'image/*'}});
broker.subscribe(picker);
broker.finish(picker,{id:'request-1',result:{reopened:true}});
assert.equal((await reopened).reopened,true);
console.log('Activity routing, result ownership, cancellation and return navigation: OK');
const phone={id:'communications',origin:'http://communications.localhost',manifest:{activities:{
  pick:{href:'/contacts/index.html?pick',filters:{type:{value:['webcontacts/tel']}}},
  dial:{href:'/dialer/index.html#keyboard-view',filters:{type:'webtelephony/number'},disposition:'window'},
  open:[{href:'/contacts/views/details/details.html',filters:{type:'webcontacts/contact'}},
    {href:'/contacts/views/vcard_load/vcard_load.html',filters:{type:'text/vcard'}}],
}}};
const sms={id:'sms',origin:'http://sms.localhost',manifest:{activities:{new:{href:'/index.html#/activity-new',filters:{type:'websms/sms'},returnValue:true}}}};
apps.push(phone,sms);
const smsPeer={app:sms,manager:{documentURI:{spec:'http://sms.localhost/index.html#composer'}}};
const phonePeer={app:phone};
const choose=broker.start(smsPeer,{name:'pick',data:{type:'webcontacts/tel'}});
assert.equal(new URL(launches.at(-1)[1]).searchParams.has('pick'),true);
broker.subscribe(phonePeer);
broker.finish(phonePeer,{id:'request-1',result:{number:'5550199',name:'Test'}});
assert.equal((await choose).number,'5550199');
assert.equal(launches.at(-1)[1],'http://sms.localhost/index.html#composer');
const dial=broker.start(smsPeer,{name:'dial',data:{type:'webtelephony/number',number:'5550199'}});
broker.subscribe(phonePeer);await dial;
assert.equal(broker.pending.size,0,'dial only opens the keypad, with no stale activity left behind');
const draft=broker.start(phonePeer,{name:'new',data:{type:'websms/sms',target:'5550199'}});
assert.equal(new URL(launches.at(-1)[1]).hash,'','activity handler chooses the composer after startup');
broker.subscribe(smsPeer);
assert.equal(events.at(-1)[2].source.data.target,'5550199');
broker.finish(smsPeer,{id:'request-1',result:null});await draft;
assert.equal(broker.route({name:'open',data:{type:'webcontacts/contact'}}).url.pathname,'/contacts/views/details/details.html');
assert.throws(()=>broker.route({name:'open',data:{type:'url'}}),/ACTIVITY_NOT_SUPPORTED/);
console.log('Contacts/SMS picker, contact details, SMS draft and dialer routing: OK');

let serial=0;
const nested=new Activities({identity:p=>p.app,apps:()=>apps,launch:(...a)=>launches.push(a),notify:(...a)=>events.push(a),uuid:()=>String(++serial)});
const contactsPeer={app:phone,manager:{documentURI:{spec:'http://communications.localhost/contacts/index.html'}}};
nested.subscribe(contactsPeer);
const nestedDraft=nested.start(contactsPeer,{name:'new',data:{type:'websms/sms',target:'5550199'}});
nested.subscribe(smsPeer);
const nestedPicker=nested.start(smsPeer,{name:'pick',data:{type:'webcontacts/tel'}});
assert.equal(launches.at(-1)[2].reload,undefined,'reuse the address book without destroying the outer SMS activity');
assert.equal(events.at(-1)[0],contactsPeer);
nested.finish(contactsPeer,{id:'2',result:{number:'5550199'}});
assert.equal((await nestedPicker).number,'5550199');
assert.equal(nested.pending.size,1);
nested.finish(smsPeer,{id:'1',result:null});await nestedDraft;
assert.equal(nested.pending.size,0);

const gallery={id:'gallery',origin:'http://gallery.localhost',manifest:{activities:{pick:{href:'/index.html#pick',filters:{type:['image/jpeg']},returnValue:true}}}};
apps.push(gallery);
const normalGallery={app:gallery,manager:{documentURI:{spec:'http://gallery.localhost/index.html'}}};
nested.subscribe(normalGallery);
const photo=nested.start(contactsPeer,{name:'pick',data:{type:'image/jpeg'}});
assert.equal(launches.at(-1)[2].reload,true,'normal Gallery must reload in picker mode');
assert.equal(new URL(launches.at(-1)[1]).hash,'#pick');
const galleryPicker={app:gallery,manager:{documentURI:{spec:launches.at(-1)[1]}}};
nested.subscribe(galleryPicker);
const photoRequest=events.at(-1)[2].id;
assert.throws(()=>nested.finish(normalGallery,{id:photoRequest,result:{}}),/PERMISSION_DENIED/);
nested.finish(galleryPicker,{id:photoRequest,result:{blob:new Blob(['image'])}});
assert.equal(await (await photo).blob.text(),'image');

const music={id:'music',origin:'http://music.localhost',manifestURL:'http://music.localhost/manifest.webapp',manifest:{activities:{pick:{href:'/pick.html',filters:{type:['audio/*']}}}}};
const video={id:'video',origin:'http://video.localhost',manifestURL:'http://video.localhost/manifest.webapp',manifest:{activities:{pick:{href:'/index.html#pick',filters:{type:['video/*']}}}}};
apps.push(music,video);
for(const app of apps) app.manifestURL ||= app.origin+'/manifest.webapp';
gallery.manifest.activities.pick.filters.type.push('image/*');
phone.manifest.activities.pick.filters.type.value.push('text/vcard');
let menu;
const chooser=new Activities({identity:p=>p.app,apps:()=>apps,launch:(...a)=>launches.push(a),notify:(...a)=>events.push(a),uuid:()=>String(++serial),choose:data=>{menu=data;}});
const attachment={name:'pick',data:{type:['image/*','audio/*','video/*','text/vcard']}};
const attach=chooser.start(smsPeer,attachment);
assert.deepEqual(menu.choices.map(c=>c.manifest),[gallery,music,video,phone].map(a=>a.manifestURL));
assert.throws(()=>chooser.select(smsPeer,{id:menu.id,value:0}),/PERMISSION_DENIED/);
assert.throws(()=>chooser.select({app:{id:'system'}},{id:menu.id,value:99}),/INVALID_ACTIVITY_CHOICE/);
chooser.select({app:{id:'system'}},{id:menu.id,value:'0'});
const peer={app:gallery,manager:{documentURI:{spec:launches.at(-1)[1]}}};
chooser.subscribe(peer);
chooser.finish(peer,{id:events.at(-1)[2].id,result:{blob:new Blob(['picked']),name:'photo.jpg'}});
assert.equal((await attach).name,'photo.jpg');
const cancelChoice=chooser.start(smsPeer,attachment);
chooser.select({app:{id:'system'}},{id:menu.id,value:-1});await assert.rejects(cancelChoice,/ACTIVITY_CANCELLED/);
const closed=chooser.start(smsPeer,attachment);chooser.cleanup(smsPeer);await assert.rejects(closed,/ACTIVITY_CANCELLED/);
console.log('SMS attachment chooser: four original providers, ownership, cancellation and result: OK');

const tones={id:'ringtones',origin:'http://ringtones.localhost',manifest:{activities:{configure:{href:'/manage.html',filters:{target:{required:true,pattern:'ringtone'}},disposition:'inline'}}}};
apps[2].manifest.activities.configure=tones.manifest.activities.configure;
assert.equal(isGaiaActivity({name:'configure',data:{target:'ringtone'}}),true);
assert.equal(broker.route({name:'configure',data:{target:'ringtone'}}).url.pathname,'/manage.html');
assert.throws(()=>broker.route({name:'configure',data:{target:'other'}}),/ACTIVITY_NOT_SUPPORTED/);
apps[0].manifest={launch_path:'/index.html'};
const keyboardPeer={app:{id:'keyboard'}};
const configure={name:'moz_configure_window',data:{target:'device'}};
assert.equal(isGaiaActivity(configure),true);
await broker.start(keyboardPeer,configure);
assert.equal(launches.at(-1)[0].id,'settings');
assert.equal(broker.pending.size,0);
assert.throws(()=>broker.start({app:{id:'untrusted'}},configure),/PERMISSION_DENIED/);
console.log('Keyboard returns to Settings without a pending activity: OK');

// Gallery shares use the same chooser and ownership checks as Gaia pickers.
sms.manifest.activities.share={href:'/index.html#/activity-share',filters:{type:['image/*'],number:{max:5}},disposition:'inline',returnValue:true};
const email={id:'email',origin:'http://email.localhost',manifest:{activities:{share:{href:'/index.html',filters:{type:['image/*']},disposition:'window'}}}};
apps.push(email);
let choice;
const sharing=new Activities({identity:p=>p.app,apps:()=>apps,launch:(...a)=>launches.push(a),notify:(...a)=>events.push(a),uuid:()=>String(++serial),choose:v=>{choice=v;}});
const blob={__vulpesBlobV1:true,type:'image/jpeg',base64:'YWJj'};
const shared=sharing.start(normalGallery,{name:'share',data:{type:'image/jpeg',blobs:[blob],filenames:['photo.jpg']}});
assert.equal(choice.choices.length,2);
assert.throws(()=>sharing.select(normalGallery,{id:choice.id,value:0}),/PERMISSION_DENIED/);
sharing.select({app:{id:'system'}},{id:choice.id,value:0});
assert.equal(new URL(launches.at(-1)[1]).hash,'');
sharing.subscribe(smsPeer);
const delivered=events.at(-1)[2];
assert.equal(delivered.source.data.blobs[0],blob);
sharing.finish(smsPeer,{id:delivered.id,result:null});await shared;
assert.throws(()=>sharing.route({name:'share',data:{type:'image/jpeg',blobs:Array(6).fill(blob)}},gallery,'sms'),/ACTIVITY_NOT_SUPPORTED/);
assert.throws(()=>sharing.start({app:{id:'untrusted'}},{name:'share',data:{type:'image/jpeg'}}),/PERMISSION_DENIED/);
assert.equal(isGaiaActivity({name:'share'}),true);
console.log('Gallery share chooser, MIME matching, provider limits and cancellation: OK');

const camera = {id:'camera',origin:'http://camera.localhost',manifest:{
  launch_path:'/index.html',activities:{record:{filters:{type:['photos','videos']},disposition:'window'}}
}};
apps.push(camera);
const recording = {name:'record',data:{type:'videos'}};
assert.ok(isGaiaActivity(recording));
const openedCamera = broker.start({app:{id:'video'}},recording);
assert.equal(new URL(launches.at(-1)[1]).hash,'#record');
broker.subscribe({app:camera});
await openedCamera;
assert.deepEqual(events.at(-1)[2].source,recording);

const imageSource={name:'open',data:{type:'image/jpeg',blob:{__vulpesBlobV1:true,type:'image/jpeg',base64:'/9j/2Q=='},allowSave:true,filename:'sms-attachments/photo.jpg'}};
const galleryViewer={id:'gallery',origin:'http://gallery.localhost',manifest:{activities:{open:{href:'/open.html',filters:{type:['image/jpeg']},returnValue:true}}}};
const viewerBroker=new Activities({identity:p=>p.app,apps:()=>[sms,galleryViewer],launch:()=>{},notify:()=>{},uuid:()=>'image'});
assert.equal(isGaiaActivity(imageSource),true);
assert.equal(viewerBroker.route(imageSource,sms).url.pathname,'/open.html');
assert.equal(isGaiaActivity({name:'open',data:{type:'image/jpeg'}}),false);

const bookmarkManifest=JSON.parse((await import('node:fs')).readFileSync(
  new URL('../assets/webapps/bookmark.gaiamobile.org/manifest.webapp',import.meta.url)));
const bookmarkApp={id:'bookmark',origin:'http://bookmark.localhost',manifest:bookmarkManifest};
apps.push(bookmarkApp);
for (const [action,page] of [['save-bookmark','save'],['remove-bookmark','remove']]) {
  const request={name:action,data:{type:'url',url:'https://example.org/'}};
  assert.equal(isGaiaActivity(request),true);
  assert.equal(isGaiaActivity({...request,data:{type:'url',url:'javascript:void(0)'}}),false);
  const home={app:{id:'homescreen',origin:'http://homescreen.localhost'},manager:{documentURI:{spec:'http://homescreen.localhost/'}}};
  const result=broker.start(home,request);
  assert.equal(new URL(launches.at(-1)[1]).pathname,'/'+page+'.html');
  const dialog={app:bookmarkApp,manager:{documentURI:{spec:launches.at(-1)[1]}}};
  broker.subscribe(dialog);
  broker.finish(dialog,{id:'request-1',result:'done'});
  assert.equal(await result,'done');
  broker.cleanup(dialog);
}
