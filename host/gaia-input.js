// Keep Gaia's keyboard and layouts; replace its retired Gecko input-method API.
(() => {
  function start() {
  // Android emits focus only when enabled. Install the keyboard API before Gaia's
  // startup scripts, without waiting for the asynchronous preference handshake.
  const keyboardSettings = location.hostname === 'keyboard.localhost' &&
    location.pathname.endsWith('settings.html');
  if ((!keyboardSettings && !window.VulpesNativeInput && window.VulpesPlatform !== 'android') ||
      window.__vulpesInputInstalled) return;
  window.__vulpesInputInstalled=true;
  const app=location.hostname.split('.')[0], {call}=VulpesCompat;
  if (app==='keyboard') {
    const manifestURL = location.origin + '/manifest.webapp';
    const dynamicKey = 'keyboard.dynamic-inputs';
    const enabledKey = 'keyboard.enabled-layouts';
    let catalogue;
    function layouts() {
      return catalogue ||= fetch('/js/settings/layouts.json').then(response => {
        if (!response.ok) throw Error('Keyboard catalogue unavailable');
        return response.json();
      }).catch(error => { catalogue = null; throw error; });
    }
    function registerLayout(id, add) {
      return navigator.locks.request(dynamicKey, async () => {
        const layout = (await layouts()).find(item => item.id === id && !item.preloaded);
        if (!layout) throw Error('Unknown installable keyboard layout');
        const entries = (await call('settings.get', {key:dynamicKey})).value || {};
        const inputs = entries[manifestURL] ||= {};
        if (add) inputs[id] = {name:layout.name, description:layout.name,
          launch_path:'/index.html#' + id, types:layout.types};
        else delete inputs[id];
        await call('settings.set', {values:{[dynamicKey]:entries}});
      });
    }
    if (keyboardSettings) {
      Object.defineProperty(navigator,'mozInputMethod',{value:{
        addInput:id => registerLayout(id,true), removeInput:id => registerLayout(id,false)
      }});
      return;
    }
    let viewport, pendingState;
    // The keyboard iframe is short even when the phone is in portrait mode.
    // Gaia's scale must follow the containing screen, not that iframe's aspect ratio.
    addEventListener('message', event => {
      if (event.source !== parent || event.origin !== 'http://system.localhost:8765' ||
          event.data?.type !== 'vulpes-keyboard-viewport') return;
      const {width,height} = event.data;
      if (!Number.isFinite(width) || !Number.isFinite(height) || width<=0 || height<=0) return;
      if (viewport?.width===width && viewport?.height===height) return;
      viewport={width,height};
      dispatchEvent(new Event('resize'));
      if(pendingState!==undefined) {setState(pendingState);pendingState=undefined;}
    });
    const ready = () => {
      ViewManager.prototype.screenInPortraitMode = function() {
        return viewport ? viewport.width<=viewport.height :
          this.cachedWindowWidth<=this.cachedWindowHeight;
      };
      parent.postMessage({type:'vulpes-keyboard-ready'},'http://system.localhost:8765');
    };
    if(document.readyState==='loading')addEventListener('DOMContentLoaded',ready,{once:true});else ready();
    const defaultLayout = location.hash.slice(1) || 'en';
    const selectedKey = 'vulpes.keyboard.last-layout';
    let choices = [defaultLayout,'emoji'];
    let revision = 0;
    async function refreshLayouts() {
      const current = ++revision;
      const [catalog, enabled, dynamic, selectedSetting] = await Promise.all([
        layouts(), call('settings.get',{key:enabledKey}), call('settings.get',{key:dynamicKey}),
        call('settings.get',{key:selectedKey})
      ]);
      if (current !== revision) return;
      const installed = dynamic.value?.[manifestURL] || {};
      const configured = enabled.value?.[manifestURL];
      const legacy = enabled.value?.['app://keyboard.gaiamobile.org/manifest.webapp'] || {};
      const available = catalog.filter(item => item.id !== 'emoji' &&
        (item.preloaded || Object.hasOwn(installed,item.id)) &&
        (configured ? configured[item.id] : legacy[item.id])).map(item => item.id);
      if (!configured && !available.includes(defaultLayout)) available.unshift(defaultLayout);
      if (!available.length) available.push(defaultLayout);
      choices = [...available,'emoji'];
      const saved = selectedSetting.value;
      const selected = available.includes(saved) ? saved :
        available.includes(defaultLayout) ? defaultLayout : available[0];
      if (location.hash !== '#emoji') location.replace('#' + selected);
    }
    for (const key of [enabledKey,dynamicKey])
      navigator.mozSettings.addObserver(key, () => refreshLayouts().catch(console.error));
    refreshLayouts().catch(console.error);
    const switchLayout = () => {
      const id = choices[(choices.indexOf(location.hash.slice(1)) + 1) % choices.length];
      ++revision;
      if (id !== 'emoji') call('settings.set',{values:{[selectedKey]:id}}).catch(console.error);
      location.replace('#' + id);
    };
    const ime=Object.assign(new EventTarget(),{inputcontext:null,mgmt:{
      supportsSwitching:()=>true,
      hide:()=>call('input.request',{operation:'hide'}),
      next:switchLayout,showAll:switchLayout
    }});
    const setState=state=>{
      if(!viewport) {pendingState=state;return;}
      if (!state) ime.inputcontext=null;
      else {
        // Gaia calls its digits-only password keypad “digit”. HTML uses “numeric”.
        const keyboardState = value => value.inputType === 'password' && value.inputMode === 'numeric'
          ? {...value, inputMode:'digit'} : value;
        const ctx=Object.assign(new EventTarget(),keyboardState(state));
        const edit=(operation,params={})=>call('input.request',{operation,id:ctx.id,...params}).then(next=>{
          Object.assign(ctx,keyboardState(next));
          ctx.dispatchEvent(new CustomEvent('selectionchange',{detail:{ownAction:true}}));
          ctx.dispatchEvent(new CustomEvent('surroundingtextchange',{detail:{ownAction:true}}));
          return next;
        });
        ctx.getText=(offset=0,length)=>Promise.resolve(ctx.text.slice(offset,length===undefined?undefined:offset+length));
        ctx.sendKey=(key,charCode)=>edit('key',{key, charCode:charCode||0});
        ctx.setSelectionRange=(start,length)=>edit('selection',{start,length});
        ctx.replaceSurroundingText=(text,offset,length)=>edit('replace',{text,offset,length});
        ctx.setComposition=()=>Promise.resolve();
        ctx.endComposition=text=>edit('replace',{text:text||'',offset:0,length:0});
        ime.inputcontext=ctx;
      }
      ime.dispatchEvent(new Event('inputcontextchange'));
    };
    Object.defineProperty(navigator,'mozInputMethod',{value:ime});
    let focusReceived=false;
    addEventListener('vulpes-service-event',({detail})=>{
      if(detail.type==='input-focus') {focusReceived=true;setState(detail.data);}
    });
    // A focus event can arrive while the initial state request is in flight.
    // Its older snapshot must not clear or reopen the newer input context.
    call('input.request',{operation:'state'}).then(state=>{
      if(!focusReceived)setState(state);
    }).catch(console.error);
    window.resizeTo=(_width,height)=>call('input.request',{operation:'height',height}).catch(console.error);
  }
  if(app==='system') {
    let frame, height=0;
    const sendViewport=()=>frame?.contentWindow.postMessage({
      type:'vulpes-keyboard-viewport',width:innerWidth,height:innerHeight
    },'http://keyboard.localhost:8765');
    addEventListener('resize',sendViewport);
    addEventListener('message',event=>{
      if(event.source===frame?.contentWindow && event.origin==='http://keyboard.localhost:8765' &&
          event.data?.type==='vulpes-keyboard-ready') sendViewport();
    });
    let resizeSequence=0;
    const resize=next=>{
      if(next===height) return;
      height=next;
      const sequence=++resizeSequence, pending=[];
      if(frame) {frame.style.height=height+'px';frame.hidden=!height;}
      dispatchEvent(new CustomEvent(height?'keyboardchange':'keyboardhide',{
        detail:{height,waitUntil:promise=>pending.push(Promise.resolve(promise))}
      }));
      // AppWindowManager waits for this completion before opening the next app.
      // A refocus while layout settles must not complete an obsolete hide.
      if(!height) Promise.allSettled(pending).then(()=>{
        if(sequence===resizeSequence && !height)
          dispatchEvent(new CustomEvent('keyboardhidden'));
      });
    };
    const attach=setInterval(()=>{
      if(!window.Service) return;
      clearInterval(attach);
      const hide=()=>call('input.request',{operation:'hide'});
      const provider=window.inputWindowManager || {name:'InputWindowManager'};
      provider.getHeight=()=>height;
      provider.hideInputWindow=hide;
      provider.hideInputWindowImmediately=hide;
      Service.registerState('getHeight',provider);
      // KeyboardManager is disabled with the host input API, so its original
      // InputWindowManager may never exist. Register the replacement explicitly.
      if(!window.inputWindowManager) {
        Service.register('hideInputWindow',provider);
        Service.register('hideInputWindowImmediately',provider);
      }
    },100);
    addEventListener('vulpes-service-event',({detail})=>{
      if(detail.type==='input-height') {if(frame && !frame.hidden) resize(detail.data.height);return;}
      if(detail.type!=='input-focus') return;
      if(!detail.data) {resize(0);return;}
      if(!frame) {
        frame=document.createElement('iframe');frame.id='vulpes-gaia-keyboard';
        frame.title='Keyboard';frame.style.cssText='position:fixed;bottom:0;left:0;width:100%;border:0;z-index:10000;background:#ddd';
        frame.addEventListener('load',sendViewport);
        frame.src='http://keyboard.localhost:8765/index.html#'+
          ((document.documentElement.lang || navigator.language).startsWith('fr')?'fr':'en');
        document.body.append(frame);
      }
      frame.hidden=false;
      resize(height || 260);
    });
    for(const type of ['home','lockscreen-appopened','appwillclose','activityrequesting'])
      addEventListener(type,()=>call('input.request',{operation:'hide'}).catch(console.error));
  }
  }
  addEventListener('vulpes-input-configured',start);
  start();
})();
