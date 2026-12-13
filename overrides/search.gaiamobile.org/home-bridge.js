// The local page follows Gaia's language, independently of Gecko's locale.
let welcomeLanguage=navigator.language;
function sendWelcomeLanguage() {
  document.getElementById('vulpes-local-home')?.contentWindow.postMessage({
    type:'vulpes-welcome-language',language:welcomeLanguage
  },location.origin);
}
if(navigator.mozSettings) {
  const request=navigator.mozSettings.createLock().get('language.current');
  request.onsuccess=()=>{welcomeLanguage=request.result['language.current'] || navigator.language;sendWelcomeLanguage();};
  navigator.mozSettings.addObserver('language.current',event=>{
    welcomeLanguage=event.settingValue || navigator.language;sendWelcomeLanguage();
  });
}
// Only the bundled welcome frame may request browser navigation.
addEventListener('message', event => {
  const frame=document.getElementById('vulpes-local-home');
  if(event.source!==frame?.contentWindow || event.origin!==location.origin) return;
  if(event.data?.type==='vulpes-welcome-ready'){sendWelcomeLanguage();return;}
  if(event.data?.type!=='vulpes-welcome-open') return;
  let url;
  try { url=new URL(event.data.url); } catch (_) { return; }
  if(!['http:','https:'].includes(url.protocol)) return;
  new MozActivity({name:'view',data:{type:'url',url:url.href}});
});

// Keep history and the welcome page in a single vertical scroll area.
const welcome = document.getElementById('vulpes-local-home');
let sizeObserver;
function sizeWelcome() {
  sizeObserver?.disconnect();
  const body = welcome.contentDocument?.body;
  if (!body) return;
  body.classList.add('embedded');
  sizeObserver = new ResizeObserver(() => {
    const height = Math.ceil(body.getBoundingClientRect().height);
    if (height > 0) welcome.style.height = height + 'px';
  });
  sizeObserver.observe(body);
}
welcome.addEventListener('load', sizeWelcome);
sizeWelcome();
