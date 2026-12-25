// Native status and radio power use the original Gaia SIM and signal components.
// Other control APIs stay unavailable until the device adapter implements them.
(() => {
  if (!window.VulpesNativeRadioStatus || !['system.localhost','settings.localhost'].includes(location.hostname)) return;
  const requestFrom = task => {
    // Gaia uses DOMRequest callbacks; newer consumers can await the same request.
    const request=Object.assign(new EventTarget(),{readyState:'pending',result:null,error:null});
    const promise=Promise.resolve().then(task);
    request.then=(resolve,reject)=>promise.then(resolve,reject);
    promise.then(result=>{
      request.result=result;request.readyState='done';
      const event=new Event('success');request.dispatchEvent(event);request.onsuccess?.(event);
    },error=>{
      request.error=error;request.readyState='done';
      const event=new Event('error');request.dispatchEvent(event);request.onerror?.(event);
    });
    return request;
  };
  const unsupported = () => requestFrom(()=>{
    throw new DOMException('Not supported by this adapter','RequestNotSupported');
  });
  const emit = (object,type,detail={}) => {
    const event=Object.assign(new Event(type),detail);
    object.dispatchEvent(event);object['on'+type]?.(event);
  };
  const emptyInfo=()=>({connected:false,state:'unknown',type:null,network:null,relSignalStrength:null,roaming:false,emergencyCallsOnly:false});
  const powerChangedAt=[0,0];
  const connections=Array.from({length:2},(_,index)=>Object.assign(new EventTarget(),{
    serviceId:index,iccId:null,radioState:'unknown',voice:emptyInfo(),data:emptyInfo(),
    supportedNetworkTypes:[],networkSelectionMode:'automatic',
    getNetworks:unsupported,selectNetwork:unsupported,selectNetworkAutomatically:unsupported,
    setRadioEnabled(enabled) {
      return requestFrom(async()=>{
        const state=await VulpesCompat.call('platform.radioPower',{slot:index,enabled});
        powerChangedAt[index]=Date.now()/1000;
        const changed=this.radioState!==state.radioState;
        this.radioState=state.radioState;
        if(changed)emit(this,'radiostatechange');
        return null;
      });
    },getCallForwardingOption:unsupported,setCallForwardingOption:unsupported,
    getCallWaitingOption:unsupported,setCallWaitingOption:unsupported,
    getCallingLineIdRestriction:unsupported,setCallingLineIdRestriction:unsupported,
    getVoicePrivacyMode:unsupported,setVoicePrivacyMode:unsupported,
    getRoamingPreference:unsupported,setRoamingPreference:unsupported,
    getPreferredNetworkType:unsupported,setPreferredNetworkType:unsupported,
    exitEmergencyCbMode:unsupported,
  }));
  const cards=new Map();
  const manager=Object.assign(new EventTarget(),{iccIds:[],getIccById:id=>cards.get(id)||null});
  Object.defineProperty(navigator,'mozMobileConnections',{value:connections});
  Object.defineProperty(navigator,'mozIccManager',{value:manager});
  async function refresh() {
    let slots=[],recordedAt=0;
    try { const snapshot=await VulpesCompat.call('platform.snapshot',{});slots=snapshot.radio || [];recordedAt=snapshot.recordedAt || 0; } catch (_) {}
    document.documentElement.toggleAttribute('data-vulpes-radio-unavailable',
      !connections.every((_,index)=>slots[index]?.available && typeof slots[index]?.sim?.present==='boolean'));
    connections.forEach((conn,index)=>{
      const slot=slots[index];
      const previous=conn.iccId;
      // An opaque slot handle is sufficient here; no ICCID/IMSI is requested.
      conn.iccId=slot?.available && slot.sim?.present ? 'tundra-slot-'+index : null;
      const previousRadio=conn.radioState;
      // A cached snapshot must not undo a just-confirmed power command.
      if(recordedAt>=powerChangedAt[index]) conn.radioState=slot?.available ? slot.radioState : 'unknown';
      for(const kind of ['voice','data']) {
        conn[kind]=Object.assign(emptyInfo(),slot?.available ? slot[kind] : {},{
          network:slot?.operator || null,relSignalStrength:slot?.signal ?? null,
        });
      }
      if(previous!==conn.iccId && previous) {
        cards.delete(previous);manager.iccIds=[...cards.keys()];
        emit(manager,'iccundetected',{iccId:previous});
      }
      if(conn.iccId) {
        if(!cards.has(conn.iccId)) {
          const card=Object.assign(new EventTarget(),{cardState:'unknown',iccInfo:null});
          for(const name of ['getCardLock','unlockCardLock','setCardLock','getCardLockRetryCount','readContacts','updateContact',
            'iccOpenChannel','iccExchangeAPDU','iccCloseChannel','sendStkResponse','sendStkMenuSelection','sendStkTimerExpiration','sendStkEventDownload'])card[name]=unsupported;
          card.getServiceState=unsupported;cards.set(conn.iccId,card);
        }
        const card=cards.get(conn.iccId);
        card.cardState=slot.sim.cardState;
        card.iccInfo={iccid:conn.iccId,spn:slot.operator?.longName || '',iccType:'sim'};
        manager.iccIds=[...cards.keys()];
        if(previous!==conn.iccId)emit(manager,'iccdetected',{iccId:conn.iccId});
        emit(card,'cardstatechange');emit(card,'iccinfochange');
      }
      manager.iccIds=[...cards.keys()];
      if(previousRadio!==conn.radioState)emit(conn,'radiostatechange');
      for(const type of ['voicechange','datachange','iccchange'])emit(conn,type);
    });
  }
  document.documentElement.setAttribute('data-vulpes-radio-unavailable','');
  const style=document.createElement('style');
  style.textContent='[data-vulpes-radio-unavailable] #statusbar-mobile-connection{display:none!important}';
  document.documentElement.append(style);
  addEventListener('DOMContentLoaded',()=>{refresh();setInterval(refresh,5000);},{once:true});
})();

// Expose the single native SIM to the original Gaia Settings controllers.
// Other applications retain their existing telephony/message adapters.
(() => {
  if (location.hostname !== 'settings.localhost') return;
  const desktop = window.VulpesPlatform === 'desktop';
  if (desktop) {
    window.VulpesDesktopCarrierPanel = carrierPanel;
  }
  if (!window.VulpesNativeTelephony || window.VulpesNativeRadioStatus) return;
  const {call} = VulpesCompat;
  const read = action => call('platform.mobileSettings', {action});
  const unavailable = () => Promise.reject(new DOMException('Not supported by this adapter', 'NotSupportedError'));
  const icc = Object.assign(new EventTarget(), {cardState:'unknown', iccInfo:null});
  const conn = Object.assign(new EventTarget(), {iccId:null, radioState:'unknown', supportedNetworkTypes:[], voice:{type:null}, data:{type:null}});
  const manager = Object.assign(new EventTarget(), {iccIds:[], getIccById:id => id && id === conn.iccId ? icc : null});
  let fixedDialing, pinEnabled;
  icc.getCardLock = async name => {
    await VulpesMobileSettings.ready;
    const enabled = name === 'fdn' ? fixedDialing : name === 'pin' ? pinEnabled : undefined;
    if (typeof enabled !== 'boolean') return unavailable();
    return {enabled};
  };
  icc.getCardLockRetryCount = async name => {
    const {retries} = await read('sim');
    return {retryCount:retries?.[name] ?? null};
  };
  async function submitPin(command, pin, newPin) {
    const result = await call('platform.mobileSettings', {action:'simPin', command, pin, ...(newPin ? {newPin} : {})});
    await refresh();
    if (!result.accepted) {
      const {retryCount} = await icc.getCardLockRetryCount(command === 'unblock' ? 'puk' : 'pin');
      if (retryCount == null) throw Error('SIM_PIN_FAILED');
      throw Object.assign(new Error('SIM_PIN_FAILED'), {name:'IncorrectPassword', retryCount});
    }
    return {};
  }
  icc.unlockCardLock = options => options.lockType === 'pin' ? submitPin('enter',options.pin) :
    options.lockType === 'puk' ? submitPin('unblock',options.puk,options.newPin) : unavailable();
  icc.setCardLock = options => {
    if (options.lockType !== 'pin') return unavailable();
    if (options.newPin) return submitPin('change', options.pin, options.newPin);
    if (typeof options.enabled !== 'boolean') return unavailable();
    return submitPin(options.enabled ? 'enable':'disable',options.pin);
  };
  icc.getServiceState = () => Promise.resolve(false);
  for (const method of ['readContacts','updateContact']) icc[method] = unavailable;
  // Supplementary services can fail independently of reading the SIM itself.
  // Do not pretend a modem query is a successful preference change.
  conn.getCallingLineIdRestriction = unavailable;
  conn.setCallingLineIdRestriction = unavailable;
  conn.getCallWaitingOption = () => read('calls').then(value => {
    if (!['enabled','disabled'].includes(value.VoiceCallWaiting)) throw Error('RADIO_NOT_READY');
    return value.VoiceCallWaiting === 'enabled';
  });
  conn.setCallWaitingOption = unavailable;
  conn.getVoicePrivacyMode = unavailable; conn.setVoicePrivacyMode = unavailable;
  Object.defineProperty(navigator,'mozMobileConnections',{value:[conn]});
  Object.defineProperty(navigator,'mozIccManager',{value:manager});
  Object.defineProperty(navigator,'mozMobileMessage',{value:{getSmscAddress:() => read('smsc').then(v=>({address:v.address || ''}))}});
  let simRequest = 0, simReadSucceeded = false;
  async function refresh() {
    const revision = ++simRequest;
    const state = await read('sim');
    if (revision !== simRequest) return;
    simReadSucceeded = true;
    const previous = conn.iccId;
    conn.radioState = state.radioEnabled ? 'enabled' : 'disabled';
    conn.dispatchEvent(new Event('radiostatechange'));
    conn.iccId = state.present ? (state.id || 'tundra-slot-0') : null;
    fixedDialing = state.fixedDialing; pinEnabled = state.pinEnabled;
    manager.iccIds = conn.iccId ? [conn.iccId] : [];
    icc.cardState = !state.present ? 'absent' : state.pin === 'none' ? 'ready' : state.pin === 'pin' ? 'pinRequired' : state.pin === 'puk' ? 'pukRequired' : 'unknown';
    icc.iccInfo = {iccid:conn.iccId, spn:state.operator, msisdn:state.numbers?.[0] || '', iccType:'sim', isDisplaySpnRequired:true};
    const carrier = conn.iccId && (state.networkName || state.operator);
    conn.voice.network = carrier ? {longName:carrier} : null;
    icc.iccInfo.isDisplaySpnRequired = !state.networkName;
    conn.dispatchEvent(new Event('voicechange'));
    if (previous !== conn.iccId) manager.dispatchEvent(Object.assign(new Event(conn.iccId ? 'iccdetected' : 'iccundetected'),{iccId:conn.iccId || previous}));
    icc.dispatchEvent(new Event('cardstatechange')); icc.dispatchEvent(new Event('iccinfochange'));
  }
  let messageState, changing = false;
  async function messaging(panel) {
    async function bind(selector, load, save) {
      const field = panel.querySelector(selector);
      if (!field || field.dataset.vulpesBound) return;
      field.dataset.vulpesBound = 'true';
      try {
        let current = await load();
        field.checked = current;
        field.dataset.vulpesSupported = 'true';
        field.disabled = false;
        field.closest('li').removeAttribute('aria-disabled');
        field.addEventListener('change', async event => {
          event.stopImmediatePropagation();
          field.disabled = true;
          try { current = await save(field.checked); }
          catch (error) { window.VulpesGaiaUI?.notice(error.message); }
          finally { field.checked = current; field.disabled = false; }
        }, true);
      } catch (error) { console.warn('Message settings:', error.message); }
    }
    await Promise.all([
      bind('[name="wap.push.enabled"]',
        async () => (await call('settings.get', {key:'wap.push.enabled'})).value === true,
        async enabled => { await call('settings.set', {values:{'wap.push.enabled':enabled}}); return enabled; }),
      bind('#menuItem-cellBroadcast gaia-switch',
        async () => (await read('cellBroadcastStatus')).enabled,
        async enabled => (await call('platform.mobileSettings', {action:'cellBroadcast', enabled})).enabled)
    ]);
    const control=panel.querySelector('[name="ril.sms.requestStatusReport.enabled"]');
    if (!control || control.dataset.vulpesBound) return;
    control.dataset.vulpesBound='true'; control.disabled=true;
    control.addEventListener('change', async event => {
      event.stopImmediatePropagation();
      const desired=control.checked;
      if (changing || typeof messageState !== 'boolean') return;
      changing=true;control.disabled=true;
      try {
        const result=await call('platform.mobileSettings',{action:'deliveryReports',enabled:desired});
        messageState=result.deliveryReports;
        await navigator.mozSettings.createLock().set({'ril.sms.requestStatusReport.enabled':messageState});
      } catch(error) {window.VulpesGaiaUI?.notice('SMS: '+error.message);}
      finally {control.checked=messageState;changing=false;control.disabled=false;}
    },true);
    try {
      const state=await read('messages');
      if (typeof state.deliveryReports !== 'boolean') return;
      messageState=state.deliveryReports;
      control.checked=messageState;
      await navigator.mozSettings.createLock().set({'ril.sms.requestStatusReport.enabled':messageState});
      control.disabled=false;control.closest('li').removeAttribute('aria-disabled');
      control.dataset.vulpesSupported='true';
    } catch(error) {console.warn('Message settings:',error.message);}
  }
  function carrierPanel() {
    let panel, state, flightMode = false, pending = false, generation = 0;
    const flightKey = 'airplaneMode.status';
    const controls = () => [panel.querySelector('#menuItem-enableDataCall gaia-switch'), panel.querySelector('#menuItem-enableDataRoaming gaia-switch')];
    async function sync() {
      if(typeof state?.enabled==='boolean' && typeof state?.roaming==='boolean')
        await navigator.mozSettings.createLock().set({'ril.data.enabled':state.enabled,'ril.data.roaming_enabled':state.roaming});
    }
    function render() {
      const [data,roaming]=controls();
      for(const [control,key] of [[data,'enabled'],[roaming,'roaming']]) {
        control.disabled=pending || typeof state?.[key]!=='boolean';
        control.checked=state?.[key]===true;
        control.closest('li').setAttribute('aria-disabled',String(control.disabled));
      }
      panel.querySelector('.carrier-info').hidden=!state && !flightMode && !desktop;
      panel.querySelector('.carrier-advancedSettings').hidden=!state;
      const description = panel.querySelector('#dataNetwork-desc');
      if (flightMode || desktop) description.setAttribute('data-l10n-id', flightMode ? 'airplaneMode' : 'noSimCard');
      else {
        description.removeAttribute('data-l10n-id');
        description.textContent=[state?.operator,(state?.technology||'').toUpperCase(),state?.status].filter(Boolean).join(' · ');
      }
    }
    async function load(status) {
      const current = ++generation;
      state = null;
      pending = true;
      render();
      try {
        if (status === undefined) {
          const values = await navigator.mozSettings.createLock().get(flightKey);
          status = values[flightKey];
        }
        if (current !== generation) return;
        flightMode = !!status && status !== 'disabled';
        if (flightMode || desktop) return;
        const network = await read('network');
        if (current !== generation) return;
        state = network;
        await sync();
      } catch (error) {
        if (current === generation && error.message !== 'RADIO_NOT_READY') failure(error);
      } finally {
        if (current === generation) { pending = false; render(); }
      }
    }
    const flightChanged = event => load(event.settingValue);
    return {
      onInit(element) {
        panel=element;
        for(const [control,action] of [[controls()[0],'dataEnabled'],[controls()[1],'roaming']]) {
          control.addEventListener('change',async event=>{
            event.stopImmediatePropagation();if(pending || !state || control.disabled)return;
            const current=generation, enabled=control.checked;pending=true;render();
            try {
              const result=await call('platform.mobileSettings',{action,enabled});
              if(current===generation){state=result;await sync();}
            }
            catch(error) {
              if(current===generation) {
                if(error.message==='RADIO_NOT_READY') state=null;
                else failure(error);
              }
            }
            finally {if(current===generation){pending=false;render();}}
          },true);
        }
      },
      onBeforeShow() {
        navigator.mozSettings.addObserver(flightKey, flightChanged);
        return load();
      },
      onBeforeHide() {
        ++generation;
        navigator.mozSettings.removeObserver(flightKey, flightChanged);
      }
    };
  }
  const fr = () => document.documentElement.lang.toLowerCase().startsWith('fr');
  const text = (f,e) => fr()?f:e;
  const navigate = (id,options={}) => require(['modules/settings_service'],service=>service.navigate(id,options));
  function explain(panel,key,message) {
    let row=panel.querySelector('[data-vulpes-note="'+key+'"]');
    if(!row) {row=document.createElement('p');row.className='explanation';row.dataset.vulpesNote=key;(panel.querySelector(':scope > div')||panel).prepend(row);}
    row.textContent=message;
  }
  function failure(error) {
    const messages={
      APN_IN_USE:text('Désactivez les données mobiles avant de modifier ce profil actif.','Turn off mobile data before editing this active profile.'),
      APN_WRITE_FAILED:text('Enregistrement impossible. Le profil précédent a été restauré.','Could not save. The previous profile was restored.'),
      APN_ROLLBACK_FAILED:text('Le profil n’a pas pu être restauré. Vérifiez ses paramètres avant de réactiver les données.','The profile could not be restored. Check its settings before re-enabling data.'),
      RADIO_READBACK_FAILED:text('Le réseau n’a pas confirmé le réglage. Son état va être relu.','The network did not confirm the setting. Its state will be read again.'),
      INVALID_REQUEST:text('Vérifiez les valeurs saisies.','Check the values you entered.')
    };
    window.VulpesGaiaUI?.notice(messages[error.message]||text('Le service réseau n’a pas pu appliquer ce réglage.','The network service could not apply this setting.'));
  }
  function callPanel() {
    let panel,waiting,caller,state,pending=false;
    const modes={default:'CLIR_DEFAULT',enabled:'CLIR_INVOCATION',disabled:'CLIR_SUPPRESSION'};
    function render() {
      waiting.disabled=pending || !['enabled','disabled'].includes(state?.VoiceCallWaiting);
      waiting.checked=state?.VoiceCallWaiting==='enabled';
      waiting.closest('li').dataset.state=waiting.disabled?'unknown':waiting.checked?'on':'off';
      caller.disabled=pending || !Object.hasOwn(modes,state?.HideCallerId);
      caller.value=modes[state?.HideCallerId]||'';
      for(const c of [waiting,caller])c.closest('li').setAttribute('aria-disabled',String(c.disabled));
      explain(panel,'call-state',pending?text('Interrogation du réseau… Cela peut prendre plusieurs secondes.','Querying the network… This may take several seconds.'):text('Le double appel et la présentation du numéro utilisent les réglages de votre opérateur.','Call waiting and caller ID use your carrier’s settings.'));
    }
    async function update(params) {
      if(pending)return;
      pending=true;render();
      try {state=await call('platform.mobileSettings',params);}
      catch(error) {state=null;failure(error);try {state=await read('calls');}catch(_) {}}
      finally {pending=false;render();}
    }
    return {onInit(element){
      panel=element;waiting=panel.querySelector('#menuItem-callWaiting gaia-switch');caller=panel.querySelector('#ril-callerId');caller.removeAttribute('data-setting');
      for(const id of ['menuItem-callWaiting','menuItem-callerId','menuItem-callForwarding','menuItem-callFdn','menuItem-callBarring'])panel.querySelector('#'+id).hidden=false;
      waiting.addEventListener('change',()=>update({action:'setCallWaiting',enabled:waiting.checked}));
      caller.addEventListener('change',()=>update({action:'setCallerId',mode:Object.keys(modes).find(key=>modes[key]===caller.value)}));
      for(const [id,target] of [['menuItem-callForwarding','call-forwarding'],['menuItem-callFdn','call-fdnSettings'],['menuItem-callBarring','call-cbSettings']]) {
        const a=panel.querySelector('#'+id+' a');a.removeAttribute('data-href');a.href='#'+target;
        a.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();navigate(target);},true);
      }
      const voicemail=panel.querySelector('.menuItem-voicemail');voicemail.setAttribute('aria-disabled','true');
      voicemail.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();},true);
      document.l10n.setAttributes(panel.querySelector('#voiceMail-desc'),'unavailable');
      explain(panel,'call-limits',text('Le numéro de messagerie vocale, les numéros autorisés et le blocage des appels ne sont pas encore raccordés.','Voicemail number, fixed dialling and call barring are not connected yet.'));
      render();
    },onBeforeShow(){void update({action:'calls'});}};
  }
  function forwardingPanel() {
    let panel,state,pending=false;
    const rows={
      unconditional:['cfu','call-cf-unconditional-settings','.callForwardingUnconditional'],
      busy:['cfmb','call-cf-mobile-busy-settings','.callForwardingMobileBusy'],
      noReply:['cfnrep','call-cf-no-reply-settings','.callForwardingNoReply'],
      notReachable:['cfnrea','call-cf-not-reachable-settings','.callForwardingNotReachable']
    };
    function render() {
      for(const [reason,[id,,selector]] of Object.entries(rows)) {
        const known=typeof state?.[reason]==='string';
        panel.querySelector(selector).setAttribute('aria-disabled',String(pending||!known));
        const node=panel.querySelector('#'+id+'-desc');
        document.l10n.setAttributes(node,pending?'callSettingsQuery':!known?'callSettingsQueryError':state[reason]?'callForwardingForwardingVoiceToNumber':'callForwardingNotForwarding',state?.[reason]?{number:state[reason]}:{});
      }
    }
    async function load() {
      if(pending)return;
      pending=true;render();
      try {state=await read('forwarding');}catch(error){state=null;failure(error);}
      finally {pending=false;render();}
    }
    return {onInit(element){
      panel=element;
      for(const [reason,[,dialog,selector]] of Object.entries(rows))panel.querySelector(selector).addEventListener('click',async event=>{
        event.preventDefault();event.stopImmediatePropagation();
        if(pending || typeof state?.[reason]!=='string')return;
        const service=await new Promise(resolve=>require(['modules/dialog_service'],resolve));
        const result=await service.show(dialog,{number:state[reason],enabled:!!state[reason]});
        if(result.type!=='submit')return;
        const enabled=!!result.value.enabled;
        const number=enabled?String(result.value.number||'').replace(/[\s()-]/g,''):'';
        pending=true;render();
        try {state=await call('platform.mobileSettings',{action:'setForwarding',reason,enabled,number});}
        catch(error){failure(error);try{state=await read('forwarding');}catch(_){state=null;}}
        finally {pending=false;render();}
      });
    },onBeforeShow(){void load();}};
  }

  function operatorPanel() {
    let panel,select,pending=false,state;
    return {
      onInit(element) {
        panel=element;select=panel.querySelector('.preferred-network-type select');
        // Operator scanning/registration has a different service and remains
        // unavailable; it must not be confused with the radio mode selector.
        panel.querySelector('.auto-select gaia-switch').disabled=true;
        panel.querySelector('.search-btn').disabled=true;
        select.addEventListener('change',async()=>{
          if(pending || !state)return;
          const mode=select.value;pending=true;select.disabled=true;
          try {state=await call('platform.mobileSettings',{action:'setRadioMode',mode});}
          catch(error){failure(error);}
          finally {select.value=state.mode;pending=false;select.disabled=false;}
        });
      },
      async onBeforeShow() {
        select.disabled=true;
        explain(panel,'operator',text('Le type de réseau est réglable. La recherche et la sélection manuelle d’opérateur ne sont pas encore raccordées.','Network type can be changed. Operator scanning and manual selection are not connected yet.'));
        try {
          const [radio,network]=await Promise.all([read('radioMode'),read('network')]);state=radio;
          select.replaceChildren();
          const names={any:text('Automatique','Automatic'),gsm:'2G (GSM)',umts:'3G (UMTS)',lte:'4G (LTE)'};
          for(const mode of radio.available)select.add(new Option(names[mode]||mode,mode));
          select.value=radio.mode;select.disabled=!radio.available.includes(radio.mode);
          panel.querySelector('.auto-select gaia-switch').checked=network.mode==='auto';
        } catch(error){failure(error);}
      }
    };
  }
  function apnSettingsPanel() {
    return {onInit(panel){
      panel.querySelector('gaia-header').addEventListener('action',event=>{
        event.stopImmediatePropagation();navigate('carrier');
      },true);
      for(const anchor of panel.querySelectorAll('[data-apn-type]')) {
        const supported=['default','mms'].includes(anchor.dataset.apnType);
        if(!supported)anchor.setAttribute('aria-disabled','true');
        anchor.addEventListener('click',event=>{
          event.preventDefault();event.stopImmediatePropagation();
          if(supported)navigate('apn-list',{type:anchor.dataset.apnType});
        });
      }
      panel.querySelector('.reset-apn').disabled=true;
    },onBeforeShow(panel){
      explain(panel,'apn',text('Modifiez les profils Internet et MMS existants. Les profils IMS restent gérés par le modem. L’ajout, la suppression et la réinitialisation ne sont pas encore disponibles.','Edit existing Internet and MMS profiles. IMS profiles remain managed by the modem. Adding, deleting and resetting profiles are not available yet.'));
    }};
  }
  function apnListPanel() {
    let panel,type='default';
    return {onInit(element){panel=element;panel.querySelector('.add-apn').disabled=true;panel.querySelector('gaia-header').addEventListener('action',event=>{
        event.stopImmediatePropagation();navigate('apn-settings');
      },true);},
      async onBeforeShow(element,options={}) {
        type=options.type==='mms'?'mms':'default';
        document.l10n.setAttributes(panel.querySelector('h1'),type==='mms'?'messageSettings-header':'dataSettings-header');
        const list=panel.querySelector('.apn-list');list.replaceChildren();
        try {
          const profiles=(await read('apns')).filter(p=>p.type===type);
          const template=await new Promise(resolve=>require(['panels/apn_list/apn_template_factory'],factory=>resolve(factory(type,item=>navigate('apn-editor',{profileId:item.id,type}),()=>{}))));
          for(const profile of profiles) {
            const li=template({id:profile.id,apn:{apn:profile.fields.apn},active:profile.active});
            // This mark reflects an active data context; changing the profile
            // does not activate/deactivate a bearer implicitly.
            const radio=li.querySelector('gaia-radio');radio.setAttribute('aria-readonly','true');
            list.append(li);
          }
          explain(panel,'list',profiles.length?text('Touchez le nom du profil pour le modifier.','Tap a profile name to edit it.'):text('Aucun profil fourni par le modem.','The modem returned no profile.'));
        }catch(error){failure(error);}
      }
    };
  }
  function apnEditorPanel() {
    let panel,profile,pending=false,dirty=new Set();
    const selectors={apn:'.apn',user:'.user',password:'.password',protocol:'.protocol',authtype:'.authtype',mmsc:'.mmsc',mmsproxy:'.mmsproxy'};
    const protocols={ip:'IP',ipv6:'IPV6',dual:'IPV4V6'};
    const auth={none:'none',pap:'pap',chap:'chap',any:'papOrChap'};
    function editable() {
      for(const [key,selector] of Object.entries(selectors))panel.querySelector(selector).disabled=pending || !profile || (['mmsc','mmsproxy'].includes(key)&&profile.type!=='mms');
      panel.querySelector('.ok').disabled=pending || !profile;
    }
    function render() {
      editable();
      for(const [key,selector] of Object.entries(selectors)) {
        const input=panel.querySelector(selector);
        input.disabled=pending || !profile || (['mmsc','mmsproxy'].includes(key)&&profile.type!=='mms');
        const value=profile?.fields[key]||'';
        input.value=key==='password'?'':key==='protocol'?protocols[value]||'notDefined':key==='authtype'?auth[value]||'notDefined':value;
        if(key==='password')input.placeholder=profile?.hasPassword?text('Inchangé','Unchanged'):'';
      }
      panel.querySelector('.ok').disabled=pending || !profile;
    }
    return {onInit(element){
      panel=element;
      for(const input of panel.querySelectorAll('input,select,button'))input.disabled=true;
      for(const [key,selector] of Object.entries(selectors))for(const event of ['input','change'])panel.querySelector(selector).addEventListener(event,()=>dirty.add(key));
      panel.querySelector('.ok').addEventListener('click',async()=>{
        if(pending||!profile)return;
        const fields={};
        for(const key of dirty) {
          const value=panel.querySelector(selectors[key]).value;
          fields[key]=key==='protocol'?Object.keys(protocols).find(k=>protocols[k]===value):key==='authtype'?Object.keys(auth).find(k=>auth[k]===value):value;
          if(fields[key]===undefined){failure({message:'INVALID_REQUEST'});return;}
        }
        if(!dirty.size){navigate('apn-list',{type:profile.type});return;}
        pending=true;editable();
        try {
          profile=await call('platform.mobileSettings',{action:'editApn',id:profile.id,fields});
          dirty.clear();navigate('apn-list',{type:profile.type});
        }catch(error){failure(error);}
        finally {pending=false;editable();}
      });
      panel.querySelector('gaia-header').addEventListener('action',event=>{event.stopImmediatePropagation();if(!pending)navigate('apn-list',{type:profile?.type||'default'});},true);
    },async onBeforeShow(element,options={}) {
      profile=null;dirty.clear();render();
      explain(panel,'fields',text('Les champs grisés ne sont pas gérés par ce modem. Le champ mot de passe vide conserve le secret existant tant que vous ne le modifiez pas.','Greyed-out fields are not handled by this modem. An untouched password field keeps the existing secret.'));
      try {profile=(await read('apns')).find(p=>p.id===options.profileId);if(!profile)throw Error('APN_NOT_FOUND');render();}
      catch(error){failure(error);}
    },onHide(){panel.querySelector('.password').value='';dirty.clear();}};
  }

  let clockState, clockUpdating=false;
  Object.defineProperty(navigator,'mozTime',{value:{set:async date=>{
    try {
      await call('platform.deviceSettings',{action:'setTime',milliseconds:+date});
      dispatchEvent(new Event('moztimechange'));
    } catch(error) {window.VulpesGaiaUI?.notice(error.message);}
  }}});
  async function clock() {
    clockState=await call('platform.deviceSettings',{action:'clock'});
    clockUpdating=true;
    try {await navigator.mozSettings.createLock().set({
      'time.timezone':clockState.timezone, 'time.timezone.user-selected':clockState.timezone,
      'time.clock.automatic-update.available':clockState.automaticAvailable,
      'time.clock.automatic-update.enabled':clockState.automatic,
      'time.timezone.automatic-update.available':false
    });} finally {clockUpdating=false;}
    return clockState;
  }
  navigator.mozSettings.addObserver('time.clock.automatic-update.enabled',async event=>{
    if(clockUpdating || !clockState || event.settingValue===clockState.automatic)return;
    try {
      clockState=await call('platform.deviceSettings',{action:'setAutomatic',enabled:event.settingValue});
      await call('settings.clockChanged',{});
      dispatchEvent(new Event('moztimechange'));
    } catch(error) {
      window.VulpesGaiaUI?.notice(error.message);
      await clock();
    }
  });
  navigator.mozSettings.addObserver('time.timezone',async event=>{
    if(clockUpdating || !clockState || event.settingValue===clockState.timezone)return;
    try {
      clockState=await call('platform.deviceSettings',{action:'setTimezone',timezone:event.settingValue});
      await call('settings.clockChanged',{});
      dispatchEvent(new Event('moztimechange'));
    } catch(error) {
      window.VulpesGaiaUI?.notice(error.message);
      await navigator.mozSettings.createLock().set({'time.timezone':clockState.timezone});
    }
  });
  clock().catch(error=>console.warn('Clock settings:',error.message));
  // The radio socket may appear after Settings. Retry only the initial read,
  // and stop once any request (including a SIM event) has supplied the state.
  async function initialSimRead() {
    for (const delay of [500, 1000, 2000, 4000, 5000, 5000, 5000, 5000]) {
      try { await refresh(); } catch { /* The modem can still be starting. */ }
      if (simReadSucceeded) return;
      await new Promise(resolve => setTimeout(resolve, delay));
      if (simReadSucceeded) return;
    }
    await refresh();
  }
  window.VulpesMobileSettings = {ready:initialSimRead(), refresh, messaging, clock, panels:{call:callPanel,'call-forwarding':forwardingPanel,carrier:carrierPanel,'operator-settings':operatorPanel,'apn-settings':apnSettingsPanel,'apn-list':apnListPanel,'apn-editor':apnEditorPanel}};
  let pinDialogOpen = false, promptedCard;
  addEventListener('panelready', async event => {
    const panel = event.detail?.current;
    if (panel !== '#simpin' && panel !== '#simpin-dialog') promptedCard = null;
    if (panel !== '#sim-manager' && panel !== '#simpin') return;
    try {
      await refresh();
      if (panel !== '#simpin' || !document.querySelector('#simpin.current') || pinDialogOpen) return;
      const method = {pinRequired:'unlock_pin', pukRequired:'unlock_puk'}[icc.cardState];
      if (!method) { promptedCard = null; return; }
      const prompt = conn.iccId + ':' + method;
      if (prompt === promptedCard) return;
      promptedCard = prompt;
      pinDialogOpen = true;
      try {
        const dialogs = await new Promise((resolve,reject) => require(['modules/dialog_service'],resolve,reject));
        if (document.querySelector('#simpin.current')) await dialogs.show('simpin-dialog',{method,cardIndex:0});
      } finally { pinDialogOpen = false; }
    } catch (error) { console.warn('SIM settings:',error.message); }
  });
  addEventListener('vulpes-service-event', event => {
    if (event.detail.type === 'sim-change') refresh().catch(console.warn);
  });
  VulpesMobileSettings.ready.catch(error=>console.warn('SIM settings:',error.message));
})();
