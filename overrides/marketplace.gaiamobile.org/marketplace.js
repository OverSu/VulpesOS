(async()=>{
  const frame=document.getElementById('catalogue'),message=document.getElementById('message'),dialog=document.getElementById('confirm');
  let busy=false,prepared=null,language=await VulpesCompat.call('locale.current');
  const fr=()=>/^fr(?:-|$)/i.test(language);
  const text=(f,e)=>fr()?f:e;
  function labels(){document.getElementById('browse').textContent=text('Ouvrir le catalogue','Open catalogue');document.getElementById('install').textContent=text('Installer','Install');document.getElementById('cancel').textContent=text('Annuler','Cancel');}
  const browseButton=document.getElementById('browse');
  let connectionMessage=false, languageChanged=false;
  function showConnectionMessage(){
    connectionMessage=true;
    browseButton.hidden=navigator.onLine===false;
    browseButton.textContent=text('Réessayer','Retry');
    if (browseButton.hidden) {
      status(text('Hors connexion','Offline'),
        text('Le catalogue se rouvrira dès que vous serez en ligne.','The catalogue will reopen when you’re back online.'));
    } else {
      status(text('Catalogue inaccessible','Catalogue unavailable'),
        text('Vérifiez votre connexion Internet, puis réessayez.','Check your Internet connection and try again.'));
    }
  }
  function loadFailed(){if(busy)return;catalogueUrl='';showConnectionMessage();}
  frame.addEventListener('mozbrowsererror',loadFailed);
  frame.addEventListener('mozbrowserclose',()=>{
    if(busy)return;
    catalogueUrl='';
    if(navigator.onLine===false){showConnectionMessage();return;}
    labels();browseButton.hidden=false;
    status(text('Catalogue fermé','Catalogue closed'),
      text('Vous pouvez rouvrir le Marketplace.','You can reopen the Marketplace.'));
  });
  let catalogueUrl='';
  function browse(reload=false){labels();dialog.hidden=true;
    if(navigator.onLine===false){showConnectionMessage();return;}
    connectionMessage=false;browseButton.hidden=false;message.hidden=true;dialog.hidden=true;frame.style.visibility='visible';const next='https://vulpes-os.org/marketplace/?mode=app&lang='+(fr()?'fr':'en');if(reload||catalogueUrl!==next){catalogueUrl=next;frame.src=next;}}
  function status(title, description){
    document.getElementById('message-title').textContent=title;
    document.getElementById('status').textContent=description;
    document.getElementById('message-actions').hidden=browseButton.hidden;
    frame.style.visibility='hidden';
    message.hidden=false;
  }
  function confirmInstall(value){
    if(busy)return;busy=true;prepared=value;
      document.getElementById('title').textContent=prepared.name;
      document.getElementById('question').textContent=text('Installer cette application archivée ?','Install this archived application?')+' ('+(prepared.bytes/1048576).toFixed(1)+text(' Mio)',' MiB)');
      document.getElementById('permissions').textContent=text('Elle sera exécutée comme une application web, sans accès aux fonctions système. Certains anciens services peuvent ne plus fonctionner.','It will run as a web application without system access. Some old services may no longer work.');
      if (prepared.permissions?.length) {
        const description = document.getElementById('permissions');
        description.textContent += ' ' + text('Permissions demandées : ', 'Requested permissions: ') + prepared.permissions.join(', ') + '.';
        if (prepared.permissions.some(name => name.startsWith('device-storage:')))
          description.textContent += ' ' + text('Les fichiers sont propres à cette application.', 'Files are private to this application.');
      }
      frame.style.visibility='hidden';message.hidden=true;dialog.hidden=false;
  }
  function returnToListing(){
    dialog.hidden=true;message.hidden=true;frame.style.visibility='visible';
    if(languageChanged){languageChanged=false;browse(true);}
    if(window.VulpesPlatform==='android') VulpesCompat.call('marketplace.resume').catch(console.error);
  }
  dialog.addEventListener('submit',async event=>{event.preventDefault();if(!prepared)return;const token=prepared.token;prepared=null;returnToListing();
    try {await VulpesCompat.call('marketplace.install',{token});}
    catch(error){console.warn('Marketplace install:',error.message);}finally{busy=false;}
  });
  document.getElementById('cancel').onclick=()=>{
    if(!prepared)return;
    prepared=null;busy=false;VulpesCompat.call('marketplace.cancel').catch(console.error);
    returnToListing();
    if(navigator.onLine===false)showConnectionMessage();
  };
  document.getElementById('browse').onclick=()=>browse(true);
  addEventListener('languagechange',()=>{language=navigator.language;if(busy)languageChanged=true;else browse(true);});
  function connectionChanged(){
    browseButton.hidden=navigator.onLine===false;
    if(busy)return;
    if(browseButton.hidden){catalogueUrl='';showConnectionMessage();}
    else if(connectionMessage)browse(true);
  }
  addEventListener('offline',connectionChanged);
  addEventListener('online',connectionChanged);
  browse();
  setInterval(async()=>{if(busy)return;try{const item=await VulpesCompat.call('marketplace.poll');if(item)confirmInstall(item);}catch(error){console.error(error);}},750);
})();
