// Shared by the source build and the GitHub hosting adapter.
const publicPaths = new Set(['/','/about.html','/contact.html','/services.html','/guides.html','/faqs.html',
  '/study.html','/checklist.html','/visa-guide/','/travel-essentials/','/visa-finder/','/service-catalogue/',
  '/indian-passport-entry/','/ask.html','/blogs.html','/privacy.html']);
const countries = 'AE AG AL AM AR AT AU AZ BA BD BE BF BG BH BJ BN BO BR BS BT BW BZ CA CD CH CI CL CM CN CO CU CY CZ DE DJ DK DZ EE EG ES ET FI FJ FR GA GB GE GN GQ GR HR HU ID IE IL IS IT JO JP KE KG KH KR KW KZ LA LI LK LT LU LV MA MD MM MN MR MT MU MV MW MX MY MZ NA NG NL NO NP NZ OM PA PE PG PH PL PT QA RO RU SA SB SC SE SG SI SK SR ST SZ TC TG TH TJ TM TR TZ UG US UY UZ VE VN ZA ZM'.split(' ');
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const redirect = target => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=${target}"><title>Page moved | Shiksha Guide</title></head><body><main><a href="${target}">Continue to Shiksha Guide</a></main></body></html>`;

function privacy(header,footer) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacy and data use | Shiksha Guide Visa Hub</title>
<meta name="description" content="How Shiksha Guide handles enquiries, saved travel plans and case documents, and how to ask for access, correction or deletion.">
<link rel="stylesheet" href="/visa-hub-nav.css"><script src="/sg-preferences.js"></script>
<style>body{margin:0;color:#162b40;background:#faf9f5;font:16px/1.65 system-ui,sans-serif}main{max-width:46rem;margin:auto;padding:clamp(1.2rem,5vw,4rem) 1.25rem}main a{color:#175475;overflow-wrap:anywhere}h1,h2{line-height:1.16;text-wrap:balance}h1{font-size:clamp(2rem,5vw,3.3rem);margin:0 0 1rem}h2{font-size:1.35rem;margin:2rem 0 .5rem}main p{margin:.4rem 0 1rem}aside{background:#fff1de;padding:1rem;border-left:4px solid #d57424}</style></head>
<body>${header}<main id="main"><h1>Privacy and data use</h1><p>Shiksha Guide, Surat · Updated 18 December 2026</p>
<aside>Use the enquiry form for questions. Leave out passport numbers, identity documents, passwords, payment card details and one-time codes. Ask our team for the secure document process for your case.</aside>
<h2>When you send an enquiry</h2><p>We use your name, email, chosen destination, travel purpose, message and any trip details you choose to share to reply and assess your request. You can browse the guides without opening an account.</p>
<h2>Accounts and case records</h2><p>We use your email for sign-in and account recovery. We record sign-in activity for account security. A verified account can show saved plans and selected updates on linked cases. Our team may keep case notes, applicant details, document checklists, supporting files, appointments and billing records to manage your application.</p>
<h2>Who can see your information</h2><p>Access depends on a team member’s role and case assignment. Case files use private storage. Supabase provides account, database and file services. Website hosting and email providers process the technical information needed to deliver these services. Check the privacy terms of consulates, visa centres and messaging apps before using their services.</p>
<h2>Cookies and saved plans</h2><p>Necessary browser storage supports sign-in, preferences and checklist progress. Optional analytics start only with permission. Use the cookie controls to change your choice. On a shared device, sign out and clear saved browser data. Clearing browser data can remove guest progress but does not delete your account records.</p>
<h2>Retention and your choices</h2><p>How long records are needed depends on the enquiry, active case, follow-up and any accounting or record-keeping obligations. Closing a case does not automatically erase its history.</p>
<p>To request access, a correction, deletion, a retention review or to stop follow-up, email <a href="mailto:chirag@shikshaguide.in">chirag@shikshaguide.in</a> from your registered address. Give a case reference if available. We may need to verify your identity and explain which records must be retained. A parent or guardian should handle enquiries for a child.</p>
<a href="/contact.html">Contact Shiksha Guide</a></main>${footer}</body></html>`;
}

export function preparePages(pages, routes, site='') {
  let origin='';
  if(site){
    const url=new URL(site);
    if(url.protocol!=='https:' || url.username || url.password || url.pathname!=='/' || url.search || url.hash ||
       /(^|\.)(lovable\.app|lovableproject\.com|localhost)$/i.test(url.hostname)) throw Error('Use the final HTTPS origin only');
    origin=url.origin;
  }
  const home=pages['/'];
  const header=home.match(/<header class="nav hubnav"[\s\S]*?<\/header>/)?.[0];
  const footer=home.match(/<footer class="sg-footer">[\s\S]*?<\/footer>/)?.[0];
  if(!header||!footer)throw Error('Missing site navigation');
  pages['/privacy.html']=privacy(header,footer);
  pages['/SG_Visa_Checklist_Editor.html']=redirect('/workspace/');
  for(const name of ['Expanded','Latest','Review']) pages['/SG-Website-'+name+'.html']=redirect('/');
  const urls=[];
  const notes=Object.values(routes).map(r=>r[0]);
  for(const [path,raw] of Object.entries(pages)){
    let html=raw.replace(/<a\b[^>]*href=["']\/?SG_Visa_Checklist_Editor\.html["'][^>]*>[\s\S]*?<\/a>/gi,'')
      .replaceAll('Your original SG document tools.','Document preparation guide')
      .replaceAll('Open the existing comprehensive guide or checklist editor in a separate tab. These tools retain their original rules and content; confirm current requirements before use.','Open the document guide in a separate tab. Confirm current requirements before use.')
      .replaceAll('Open original document guide','Open document guide')
      .replaceAll('<a href="/photo-credits.html">Photo credits</a>','<a href="/privacy.html">Privacy and data use</a>')
      .replaceAll('Confirm current requirements before applying.</div>','Confirm current requirements before applying. <a href="/photo-credits.html" style="color:inherit">Image sources and licences</a></div>');
    if(/SG_Visa_Checklist_Editor|sg-portable-editor-v2/i.test(html)) throw Error('Internal editor reference in '+path);
    if(path==='/blogs.html'&&!html.includes('name="description"'))html=html.replace('</head>','<meta name="description" content="Read practical Shiksha Guide articles about preparing documents, planning your studies and travelling abroad from India."></head>');
    if(path==='/about.html')html=html.replaceAll('About Shiksha Guide | Visa and Travel Guidance | Shiksha Guide','About Shiksha Guide | Visa and Travel Guidance');
    if(path==='/privacy.html'||path==='/blogs.html'){
      const title=html.match(/<title>(.*?)<\/title>/)[1];
      const description=html.match(/name="description" content="([^"]+)"/)[1];
      html=html.replace('</head>','<meta property="og:title" content="'+title+'"><meta property="og:description" content="'+description+'"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'WebPage',name:title,description})+'</script></head>');
    }
    if(path==='/SG_Visa_Document_Guide.html'){
      // The site header replaces the standalone guide's logo and help controls.
      const logo=html.indexOf("$('#brand-logo').src=");
      const contact=html.indexOf("$('#contact-email').href=",logo);
      if(logo>=0 && contact>logo) html=html.slice(0,logo)+html.slice(contact);
      html=html.replaceAll("$('#help-link').href=", "if($('#help-link')) $('#help-link').href=")
        .replace('render({focus:false});document.getElementById',`const startService=DATA.services.find(s=>s.id===new URLSearchParams(location.search).get('service'));
if(startService){state.country=startService.country;state.serviceId=startService.id;state.screen='result'}
render({focus:false});document.getElementById`);
    }
    const code=path.match(/^\/visa-guide\/([a-z]{2})\/$/)?.[1].toUpperCase();
    const [note,source,checked]=routes[code]||[];
    const eligible=code && countries.includes(code) && note?.length>=150 && notes.indexOf(note)===notes.lastIndexOf(note) && /^https:\/\//.test(source);
    if(eligible){
      const summary='<section class="panel" data-route-summary><h2>Visitor entry for Indian passport holders</h2><p>'+esc(note)+'</p><p>Reviewed '+esc(checked)+' · Confirm current conditions with '+esc(new URL(source).hostname)+' before booking.</p><a href="/indian-passport-entry/">Compare entry options</a> · <a href="/travel-essentials/'+code.toLowerCase()+'/">Plan your travel documents</a></section>';
      html=html.replace('</main>',()=>summary+'</main>');
    }
    const indexable=origin && (publicPaths.has(path)||eligible);
    html=html.replace(/<meta (?:name="robots"|property="og:url")[^>]*>|<link rel="canonical"[^>]*>/gi,'');
    const tags=indexable ? '<link rel="canonical" href="'+origin+path+'"><meta property="og:url" content="'+origin+path+'">' :
      '<meta name="robots" content="'+(/^\/(account|workspace|enquire)\//.test(path)?'noindex,nofollow':'noindex,follow')+'">';
    if(indexable){
      if(!html.includes('</head>') || !html.includes('<title>') || !html.includes('name="description"'))throw Error('Incomplete head '+path);
      urls.push(origin+path);
      html=html.replace(/<script type="application\/ld\+json">([^<]*)<\/script>/g,(whole,json)=>{
        const schema=JSON.parse(json);
        if(schema['@type']!=='WebPage') return whole;
        schema.url=origin+path;
        return '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>';
      });
    }
    pages[path]=html.includes('</head>') ? html.replace('</head>',tags+'</head>') : html.replace(/<meta charset="utf-8">/i,'$&'+tags);
    if(!indexable && !pages[path].includes('name="robots"'))throw Error('Missing robots tag '+path);
  }
  return {robots:origin?'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n',
    sitemap: origin?'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.sort().map(url=>'<url><loc>'+esc(url)+'</loc></url>').join('\n')+'\n</urlset>\n':''};
}
