import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

for (const path of ['gaia/apps/settings/js/panels/simcard_manager/simcard_manager.js',
  'overrides/settings.gaiamobile.org/js/panels/simcard_manager/panel.js',
  'assets/webapps/settings.gaiamobile.org/js/panels/simcard_manager/panel.js']) {
  test('voice changes read the current card in each slot: '+path, () => {
    const slots=[new EventTarget(), new EventTarget()];
    let manager;
    const define=(...args)=>{
      if(args.length===1 || args[0]==='panels/simcard_manager/simcard_manager')
        manager=args.at(-1)(()=>({})).prototype;
    };
    vm.runInNewContext(readFileSync(new URL('../'+path,import.meta.url),'utf8'),{
      window:{navigator:{mozMobileConnections:slots}},document:{},define
    });
    const updates=[];
    manager._addVoiceChangeEventOnConns.call({_updateCardStateWithUI:(...args)=>updates.push(args)});
    slots[1].iccId='test-card';slots[1].dispatchEvent(new Event('voicechange'));
    slots[1].iccId=null;slots[1].dispatchEvent(new Event('voicechange'));
    assert.deepEqual(updates,[[1,'test-card'],[1,null]]);
  });
}
