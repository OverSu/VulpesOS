import test from 'node:test';
import assert from 'node:assert/strict';
import {readVCards} from '../host/VCard.sys.mjs';
import {Contacts} from '../host/Contacts.sys.mjs';

const wrap = lines => ['BEGIN:VCARD','VERSION:3.0',...lines,'END:VCARD'].join('\r\n');

test('reads structured names without FN and keeps escaped separators', () => {
  const [c]=readVCards(wrap(['N:Martin\\;Durand;Ana;;;']));
  assert.deepEqual(c.name,['Ana Martin;Durand']);
  assert.deepEqual(c.familyName,['Martin;Durand']);
});
test('grouped properties and URI schemes retain numbers, email and their labels', () => {
  const [c]=readVCards(wrap(['FN:Ana','item1.TEL;TYPE=CELL:TEL:+33123','item2.EMAIL;TYPE=WORK:mailto:ana@example.org']));
  assert.deepEqual(c.tel,[{value:'+33123',type:['mobile']}]);
  assert.deepEqual(c.email,[{value:'ana@example.org',type:['work']}]);
});
test('legacy CR lines, UTF-8 BOM and folded names',()=>{
  const [c]=readVCards('\uFEFF'+wrap(['FN:Fran',' çois']).replaceAll('\r\n','\r'));
  assert.deepEqual(c.name,['François']);
});
test('literal backslash followed by n is not a newline',()=>{
  const [c]=readVCards(wrap([String.raw`FN:Ana\\north`]));
  assert.deepEqual(c.name,[String.raw`Ana\north`]);
});
test('truncated and nested cards are rejected before importing any contacts',()=>{
  assert.throws(()=>readVCards(wrap(['FN:Valid'])+'\nBEGIN:VCARD\nFN:Truncated'),/INVALID_VCARD/);
  assert.throws(()=>readVCards('BEGIN:VCARD\nFN:Truncated'),/INVALID_VCARD/);
});
test('batch import writes once, preserves simultaneous saves and can recover from a failed write',async()=>{
  let count=0,fail=true,seq=0;
  globalThis.Services={uuid:{generateUUID:()=>String(++seq)}};
  const events=[];
  const book=new Contacts({async run(_,op){
    if(op==='get')return {};
    if(fail)throw Error('storage full');
    count++;
  }},e=>events.push(e));
  await book.init();
  const app={manifest:{permissions:{contacts:{access:'readwrite'}}}};
  const cards=readVCards([wrap(['FN:One']),wrap(['FN:Two'])].join('\n'));
  await assert.rejects(book.importCards(app,cards),/storage full/);
  assert.equal(book.data.contacts.length,0);
  assert.equal(events.length,0);
  fail=false;
  const [result]=await Promise.all([book.importCards(app,cards),book.request(app,{operation:'save',contact:{name:['Three']}})]);
  assert.deepEqual(result,{count:2});assert.equal(count,2);
  assert.deepEqual(book.data.contacts.map(c=>c.name[0]),['One','Two','Three']);
  assert.equal(events.length,3);
});

for (const [label, lines, field, expected] of [
  ['additional names and titles', ['N:Diaz;Ana;Maria;Dr.;Jr.'], 'name', ['Dr. Ana Maria Diaz Jr.']],
  ['multiple given names and escaped commas', [String.raw`N:Diaz;Ana,Mary\,Jane;;;`], 'givenName', ['Ana','Mary,Jane']],
  ['postal addresses', [String.raw`ADR;TYPE=HOME:;;1 Rue\; Est;Lyon;;69000;France`], 'adr',
    [{streetAddress:'1 Rue; Est',locality:'Lyon',region:'',postalCode:'69000',countryName:'France',type:['home']}]],
  ['web addresses', ['URL;TYPE=WORK:https://example.org'], 'url', [{value:'https://example.org',type:['work']}]],
  ['organisation', ['ORG:Clinic;Research'], 'org', ['Clinic / Research']],
  ['job title', ['TITLE:Surgeon'], 'jobTitle', ['Surgeon']],
  ['notes', [String.raw`NOTE:Main\nOffice`], 'note', ['Main\nOffice']],
  ['nicknames', [String.raw`NICKNAME:Ana,A\,B`], 'nickname', ['Ana','A,B']],
  ['contact groups', ['CATEGORIES:Family,Friends'], 'category', ['Family','Friends']],
  ['preferred phone', ['TEL;TYPE=CELL,PREF:123'], 'tel', [{value:'123',type:['mobile'],pref:true}]],
  ['preferred email', ['EMAIL;PREF=1:a@example.org'], 'email', [{value:'a@example.org',type:['other'],pref:true}]],
]) {
  test('vCard import retains '+label, () => {
    const [card]=readVCards(wrap(['FN:Ana', ...lines].filter(l=>field!=='name'||!l.startsWith('FN:'))));
    assert.deepEqual(card[field],expected);
  });
}

test('quoted vendor parameter with semicolons does not create phone types', () => {
  const [contact] = readVCards(wrap(['TEL;X-LABEL="desk;office";TYPE=WORK:123']));
  assert.deepEqual(contact.tel, [{type:['work'], value:'123'}]);
});
