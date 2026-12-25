// The local page follows Gaia's language, independently of Gecko's locale.
let welcomeLanguage=navigator.language;
function sendWelcomeLanguage() {
  document.getElementById('vulpes-local-home')?.contentWindow.postMessage({
    type:'vulpes-welcome-language',language:welcomeLanguage
  },location.origin);
}
if(navigator.mozSettings) {
  let languageChanged = false;
  const request=navigator.mozSettings.createLock().get('language.current');
  request.onsuccess=()=>{if(languageChanged) return; welcomeLanguage=request.result['language.current'] || navigator.language;sendWelcomeLanguage();};
  navigator.mozSettings.addObserver('language.current',event=>{
    languageChanged = true;
    welcomeLanguage=event.settingValue || navigator.language;sendWelcomeLanguage();
  });
}
function syncWelcomeTheme() {
  const root = document.documentElement;
  const dark = root.dataset.vulpesTheme === 'dark';
  const frame = document.getElementById('vulpes-local-home');
  frame?.contentWindow?.postMessage({type:'vulpes-welcome-theme', dark}, location.origin);
  const privateTab = document.body.classList.contains('private');
  document.querySelector('meta[name="theme-color"]').content =
    privateTab ? '#392e54' : dark ? '#202426' : '#f4f4f4';
}
const themeObserver = new MutationObserver(syncWelcomeTheme);
themeObserver.observe(document.documentElement, {attributes:true, attributeFilter:['data-vulpes-theme']});
themeObserver.observe(document.body, {attributes:true, attributeFilter:['class']});
syncWelcomeTheme();
// Only the bundled welcome frame may request browser navigation.
addEventListener('message', event => {
  const frame=document.getElementById('vulpes-local-home');
  if(event.source!==frame?.contentWindow || event.origin!==location.origin) return;
  if(event.data?.type==='vulpes-welcome-ready'){sendWelcomeLanguage();syncWelcomeTheme();return;}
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
