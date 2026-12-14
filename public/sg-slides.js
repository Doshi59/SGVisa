(() => {
  const photos = [
    ['airport','Visitor visa','A traveller watching a plane take off'],
    ['sg-study','Study abroad','Graduates walking across campus'],
    ['sg-family','Family visits','A family reunion at the airport'],
    ['sg-business','Business travel','Colleagues meeting in an office'],
    ['sg-work','Work visas','An engineer inspecting equipment'],
    ['sg-residence','Permanent residence','A family moving into their home'],
    ['sg-medical','Medical travel','A patient speaking with a doctor'],
    ['sg-transit','Transit visas','A passenger changing flights'],
    ['sg-passport','Passport & documents','A traveller checking travel documents']
  ];
  const style = document.createElement('style');
  style.textContent = `
    #sg-departure figure{touch-action:pan-y pinch-zoom}
    #sg-departure figcaption{position:absolute;inset:auto 3% 4%;display:flex;align-items:center;gap:6px;padding:7px 9px 7px 16px;background:#101f3bf2;color:white;border-radius:14px;font:600 clamp(12px,1.12vw,17px)/1.25 system-ui;box-shadow:0 6px 18px #04133344}
    #sg-departure figcaption b{color:#f6d394;font:600 12px system-ui;margin-right:5px}
    #sg-departure figcaption span{flex:1}
    #sg-departure figcaption button{color:white;background:transparent;border:1px solid #ffffff5c;border-radius:50%;width:38px;height:38px;min-width:0;min-height:0;padding:0;font:22px Arial;cursor:pointer}
    #sg-departure figcaption button:hover,#sg-departure figcaption button:focus-visible{background:#fff;color:#152344}
    #sg-departure figcaption button:nth-of-type(2){font-size:14px}
    @media(max-width:490px){#sg-departure figcaption{padding:5px 7px 5px 10px;gap:4px}#sg-departure figcaption b{font-size:10px}}
  `;
  document.head.append(style);
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let current, timer, generation = 0;
  function setup() {
    const fig = document.querySelector('#sg-departure figure');
    if (fig === current) return;
    current = fig;
    clearTimeout(timer);
    generation++;
    if (!fig) return;
    fig.setAttribute('aria-label','Visa services');
    fig.setAttribute('aria-roledescription','carousel');
    const bar = document.createElement('figcaption');
    bar.innerHTML = '<b></b><span></span><button aria-label="Previous slide">‹</button><button></button><button aria-label="Next slide">›</button>';
    fig.append(bar);
    const [prev,toggle,next] = bar.querySelectorAll('button');
    let i = 0, paused = reduced.matches, over = false, start;
    function schedule() {
      clearTimeout(timer);
      if (!paused && !over && !document.hidden && fig.isConnected) timer = setTimeout(() => move(1),5500);
    }
    function refresh() {
      bar.querySelector('b').textContent = '0' + (i+1) + ' / 09';
      bar.querySelector('span').setAttribute('aria-live',paused?'polite':'off');
      bar.querySelector('span').textContent = photos[i][1];
      toggle.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');
      toggle.textContent = paused?'▶':'Ⅱ';
      schedule();
    }
    async function move(dir) {
      const id = ++generation;
      const target = (i + dir + photos.length) % photos.length;
      const img = new Image();
      img.src = '/' + photos[target][0] + '.webp';
      img.alt = photos[target][2];
      try { await img.decode(); } catch { if (id === generation) schedule(); return; }
      if (id !== generation || !fig.isConnected) return;
      const old = fig.querySelector('img');
      old.replaceWith(img);
      if (!reduced.matches) {
        const tilt = d => 'translateX('+ d*25 +'%) rotateY('+ d*38 +'deg) translateZ(-120px)';
        old.style.cssText='position:absolute;inset:0;pointer-events:none';
        fig.insertBefore(old,bar);
        const out = old.animate([{opacity:1},{transform:tilt(-dir),opacity:0}],{duration:520,fill:'forwards'});
        out.onfinish = () => old.remove();
        img.animate([{transform:tilt(dir),opacity:0},{opacity:1}],{duration:700,easing:'cubic-bezier(.22,.65,.28,1)'});
      }
      i = target;
      refresh();
    }
    function manual(dir) { paused = true; refresh(); move(dir); }
    prev.onclick = () => manual(-1);
    next.onclick = () => manual(1);
    toggle.onclick = () => { paused = !paused; over = false; refresh(); };
    fig.onkeydown = e => { if (/^Arrow(Left|Right)$/.test(e.key)) manual(e.key==='ArrowLeft'?-1:1); };
    fig.onfocusin = e => { if (e.target.matches(':focus-visible') && !fig.contains(e.relatedTarget)) { paused=true; refresh(); } };
    fig.onmouseenter = () => { over=true; schedule(); };
    fig.onmouseleave = () => { over=false; schedule(); };
    fig.ontouchstart = e => { start = e.touches[0]; };
    fig.ontouchend = e => {
      if (!start) return;
      const dx = start.clientX-e.changedTouches[0].clientX;
      if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(start.clientY-e.changedTouches[0].clientY)) manual(Math.sign(dx));
      start = null;
    };
    fig.reschedule = schedule;
    fig.stopSlides = () => { paused=true; refresh(); };
    refresh();
  }
  document.addEventListener('visibilitychange',()=>current?.reschedule());
  reduced.addEventListener('change',()=>current?.stopSlides());
  new MutationObserver(setup).observe(document.body,{childList:true,subtree:true});
  setup();
})();
