(() => {
  const codes = ['ca','us','uk','au','ie','de','sg','my','ae','es'];
  const names = ['Canada','United States','United Kingdom','Australia','Ireland','Germany','Singapore','Malaysia','United Arab Emirates','Spain'];
  const colors = ['#983040','#234584','#493573','#135c61','#196447','#58422b','#982944','#224e80','#14554c','#953f25'];
  const iso = c => c==='uk'?'gb':c;
  const base = '/staging-destination-media/';
  const flag = c => (['ca','uk','us','ae'].includes(c)?base+'flags/':'/assets/')+iso(c)+'.svg';
  const name = c => names[codes.indexOf(c)];
  const path = location.pathname.includes('faq')?'/faqs.html':'/guides.html';
  const param = new URLSearchParams(location.search).get('destination');
  const current = codes.includes(param)?param:null;
  const link = (c,route=path) => route+'?destination='+c;
  const photo = c => '<img alt="" class="sg-view" src="'+base+'photos/'+iso(c)+'.jpg">';
  const label = c => '<span class="sg-place"><img alt="" src="'+flag(c)+'">'+name(c)+'</span>';
  const css = document.createElement('style');
  css.textContent = `
    .sg-atlas{padding:26px 0;width:min(92%,1200px);margin:auto}.sg-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}
    .sg-tile,.sg-cover,.sg-banner{position:relative;overflow:hidden;isolation:isolate;background:#182541;border-radius:16px;display:flex;align-items:end;color:white!important;text-decoration:none}
    .sg-tile{aspect-ratio:1.4;box-shadow:0 6px 15px #1427431a}
    .sg-view,.sg-tile:after,.sg-cover:after,.sg-banner:after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;transition:transform .4s}
    .sg-tile:after,.sg-cover:after,.sg-banner:after{content:"";background:linear-gradient(transparent 15%,#06152bed);z-index:-1}
    .sg-tile:hover .sg-view,.sg-cover:hover .sg-view{transform:scale(1.05)}
    .sg-place{display:flex;flex-direction:column;gap:7px;padding:15px;font:700 17px/1.16 system-ui;text-align:left;color:#fff}
    .sg-place img{width:32px;height:21px;object-fit:cover;box-shadow:0 1px 5px #0004;border-radius:3px}
    .sg-banner{margin:24px auto;background:var(--tone);min-height:265px;padding:30px;border-bottom:6px solid var(--tone)}
    .sg-banner:after{background:linear-gradient(90deg,var(--tone),transparent 95%),linear-gradient(transparent,#081631bb)}
    .sg-banner h1{font:700 clamp(30px,4vw,52px)/1.12 system-ui;color:white;margin:10px 0;letter-spacing:-.04em}
    .sg-banner .sg-place{padding:0}.sg-banner a{display:inline-block;color:white;text-decoration:underline;font-weight:600;margin-right:18px;line-height:2}
    .sg-cover{height:146px;border-radius:0}.sg-reading{display:block;color:inherit;text-decoration:none}
    .sg-credits{margin:20px auto;font-size:13px}.sg-credits summary{cursor:pointer}.sg-credits figcaption{display:block;padding:6px 0}
    .sg-credits small{display:block}.sg-credits a{text-decoration:underline}
    @media(max-width:900px){.sg-grid{grid-template-columns:repeat(3,1fr)}}
    @media(max-width:620px){.sg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.sg-place{font-size:15px;padding:12px}.sg-tile{aspect-ratio:1.24}.sg-banner{padding:20px}.sg-atlas{padding:18px 0}.sg-tile{min-height:148px}}
  `;
  document.head.append(css);
  const main=document.querySelector('main');
  const intro=main?.querySelector('.pagehead');
  if(!intro)return;
  main.querySelector('.ask-cta')?.remove();
  const tabs=main.querySelector('.resource-tabs');
  if(current){
    const topic=path.includes('faq')?'FAQs':'guides';
    const heading=name(current)+' '+topic;
    document.title=heading+' for Indian passport holders | Shiksha Guide';
    intro.outerHTML='<div class="shell"><section class="sg-banner" style="--tone:'+colors[codes.indexOf(current)]+'">'+photo(current)+'<div>'+label(current)+'<h1>'+heading+'</h1><a href="'+path+'">All destinations</a><a href="/visa-guide/'+iso(current)+'/">Visa guidance</a><a href="/travel-essentials/'+iso(current)+'/">Travel checklist</a></div></section></div>';
    tabs.querySelectorAll('a,button').forEach((el,i)=>{const url=link(current,i?'/faqs.html':'/guides.html');if(el.tagName==='A')el.href=url;else el.onclick=()=>location.assign(url)});
  }else{
    intro.querySelector('h1').textContent='Explore by country';
    const p=intro.querySelector('p'); if(p)p.textContent='Choose a country for articles, visa guidance and answers for Indian passport holders.';
    tabs.insertAdjacentHTML('afterend','<div class="shell sg-atlas"><div class="sg-grid">'+codes.map(c=>'<a class="sg-tile" href="'+link(c)+'">'+photo(c)+label(c)+'</a>').join('')+'</div></div>');
  }
  const select=main.querySelector('#blog-country,#faq-country');
  if(select)select.onchange=()=>location.assign(select.value==='all'?path:codes.includes(select.value)?link(select.value):select.value==='schengen'?'/visa-finder/':'/visa-guide/'+select.value+'/');
  const list=main.querySelector('#library-results');
  function paint(){
    for(const card of list.querySelectorAll('button.blog-card')){
      const c=card.dataset.country;
      if(!codes.includes(c))continue;
      const box=document.createElement('article');
      box.className=card.className;box.dataset.country=c;
      box.innerHTML='<a class="sg-cover" href="'+link(c)+'">'+photo(c)+label(c)+'</a>';
      const read=document.createElement('a');
      read.className='sg-reading';
      read.href=card.getAttribute('onclick')?.match(/openGuide\('([\w-]+)'/)?.[1] ? '/blogs/'+card.getAttribute('onclick').split("'")[1]+'.html' : card.getAttribute('href');
      const entry=window.SG_BLOGS?.find(article=>read.href.endsWith('/'+article.id+'.html'));
      if(entry?.words){const time=document.createElement('small');time.textContent=Math.max(1,Math.ceil(entry.words/220))+' min read';read.append(time)}
      read.append(card.querySelector('.cardbody'));
      box.append(read);card.replaceWith(box);
    }
  }
  if(list){new MutationObserver(paint).observe(list,{childList:true,subtree:true});paint()}
  const questions=main.querySelector('#question-results');
  if(questions&&typeof FAQ_LIBRARY!=='undefined'){
    const category=document.createElement('select');
    category.setAttribute('aria-label','Question category');
    for(const topic of ['All question categories',...new Set(FAQ_LIBRARY.map(row=>row.topic).filter(Boolean))])category.add(new Option(topic,topic));
    main.querySelector('.faq-filters')?.append(category);
    const byQuestion=new Map(FAQ_LIBRARY.map(row=>[row.question,row.topic]));
    const filter=()=>{
      let visible=0;
      const nodes=[...questions.querySelectorAll('.resource-question')];
      for(const box of nodes){
        const topic=byQuestion.get(box.querySelector('summary span')?.textContent);
        box.hidden=category.selectedIndex>0&&topic!==category.value;
        if(!box.hidden)visible++;
      }
      const count=questions.querySelector('.question-result-label');
      if(count)count.textContent=visible+' questions';
    };
    category.onchange=filter;
    new MutationObserver(filter).observe(questions,{childList:true});
    filter();
  }
  main.insertAdjacentHTML('beforeend','<div class="shell sg-credits"><a href="/contact.html">Still have questions? Contact us</a></div>');
})();
