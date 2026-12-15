(() => {
  const key = 'sg-privacy-v1';
  const read = () => { try { return localStorage.getItem(key); } catch { return null; } };
  let choice = read();
  const gpc = navigator.globalPrivacyControl === true;
  window.sgAnalyticsAllowed = () => choice === 'optional' && !gpc;
  function signal(type) {
    (window.dataLayer ||= []).push(['consent',type,{analytics_storage:window.sgAnalyticsAllowed() ? 'granted' : 'denied'}]);
  }
  signal('default');
  document.addEventListener('DOMContentLoaded', () => {
    const host = document.createElement('div');
    const ui = host.attachShadow({mode:'open'});
    ui.innerHTML = `<style>
      :host{position:fixed;left:14px;bottom:max(14px,env(safe-area-inset-bottom));z-index:99999;font:14px/1.45 system-ui;color:#162848}
      section{background:white;border:1px solid #d6dce4;box-shadow:0 8px 42px #00184230;border-radius:16px;padding:16px;max-width:min(345px,calc(100vw - 64px));max-height:70vh;overflow:auto}
      p{margin:6px 0 12px}strong{font-size:16px}div{display:flex;gap:8px}
      button{background:#152646;color:white;font:600 13px system-ui;border:1px solid #152646;border-radius:9px;min-height:42px;flex:1;cursor:pointer}
      button:focus-visible{outline:3px solid #be852d;outline-offset:2px}
      #prefs{border-radius:50%;width:42px;background:white;color:#152646;border-color:#d6dce4;box-shadow:0 2px 12px #11234426}
      svg{vertical-align:middle}
      </style><button id="prefs" title="Cookie settings" aria-label="Cookie settings" hidden><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2A10 10 0 1 0 22 12Q17 13 17 8Q12 8 13 2Z"/><path stroke-linecap="round" stroke-width="3" d="M7 11h.1M12 16h.1M12 10h.1"/></svg></button>
      <section aria-label="Cookie preferences"><strong>Cookies and privacy</strong>
      <p>We use browser storage for sign-in, saved checklists and your preferences. ${gpc?'Your browser privacy signal keeps optional analytics off.':'May we also collect usage statistics to improve our guides?'}</p>
      <div><button>Essential only</button>${gpc?'':'<button>Accept optional</button>'}</div></section>`;
    document.body.append(host);
    const panel = ui.querySelector('section'), settings = ui.querySelector('#prefs');
    function show(open) { panel.hidden = !open; settings.hidden = open; }
    show(!['essential','optional'].includes(choice));
    settings.onclick = () => { show(true); ui.querySelector('div button').focus(); };
    ui.querySelectorAll('div button').forEach((button,i) => button.onclick = () => {
      choice = i ? 'optional' : 'essential';
      try { localStorage.setItem(key, choice); } catch {}
      signal('update');
      show(false);
      settings.focus({preventScroll:true});
    });
    window.addEventListener('storage', event => {
      if (event.key !== null && event.key !== key) return;
      choice = read();
      signal('update');
      show(!choice);
    });
  });
})();

(() => {
 const root=document.documentElement;
 try { root.classList.toggle('dark',localStorage.getItem('sg-hub-dark')==='true'); } catch {}
 document.addEventListener('click',event=>{
   if(!event.target.closest('.sg-theme'))return;
   const dark=root.classList.toggle('dark');
   try{localStorage.setItem('sg-hub-dark',String(dark))}catch{}
 });
})();

document.addEventListener('click',event=>{
  for(const disclosure of document.querySelectorAll('.sg-navgroup details[open]')){
    if(!disclosure.contains(event.target))disclosure.open=false;
  }
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
    const disclosure=document.querySelector('.sg-navgroup details[open]');
    if(disclosure){disclosure.open=false;disclosure.querySelector('summary').focus()}
  }
});
