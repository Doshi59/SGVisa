import {createClient} from "npm:@supabase/supabase-js@2.49.8";
import {PDFDocument,StandardFonts,rgb} from "npm:pdf-lib@1.17.1";
const url=Deno.env.get("SUPABASE_URL")!;
const admin=createClient(url,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
Deno.serve(async req=>{
 const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Content-Type":"application/json"};
 const res=(status:string,code=200)=>new Response(JSON.stringify({status}),{status:code,headers});
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="POST")return res("Invalid method",405);
 const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)return res("Sign in",401);
 const {data:{user}}=await admin.auth.getUser(token);
 if(!user?.email_confirmed_at||!user.email||user.is_anonymous)return res("Verify your email",403);
 const input=await req.json().catch(()=>null);
 if(!input||!["welcome","copy"].includes(input.mode))return res("Invalid request",400);
 const welcome=input.mode==="welcome",sid=input.service;
 if((sid&&!/^[a-f0-9-]{36}$/i.test(sid))||(!welcome&&!sid))return res("Invalid service",400);
 const secret=Deno.env.get("SG_VISA_MAIL_KEY");
 if(!secret)return res("Email unavailable",503);
 const uid=user.id,log=()=>admin.from("visa_mail_receipts");
 const {count,error:limitError}=await log().select("*",{head:true,count:"exact"}).eq("owner_id",uid).gt("sent_at",new Date(Date.now()-3600000).toISOString());
 if(limitError||count===null||count>=8)return res("Try later",429);
 const key=welcome?"login:"+user.last_sign_in_at:"copy:"+sid+":"+Math.floor(Date.now()/60000);
 const {error}=await log().insert({owner_id:uid,event_key:key});
 if(error)return error.code==="23505"?res("already sent"):res("Try later",503);
 try{
 const base="https://sgvisa.lovable.app";
 let q=admin.from("visa_progress").select("service_id,version_id,checked,applicants").eq("owner_id",uid).order("saved_at",{ascending:false}).limit(1);
 if(sid)q=q.eq("service_id",sid);
 const {data:p,error:pe}=await q.maybeSingle();
 if(pe||(!p&&sid))throw Error();
 let text=(welcome?"Welcome to Shiksha Guide! You’re signed in to the Visa Hub.":"Here is your saved visa checklist.")+"\n\nOpen My Visa Checklists to review or update any saved application.\n"+base+"/account/";
 const attachments=[];
 if(p){
 const {data:s}=await admin.from("hub_services").select("country_code,title").eq("id",p.service_id).eq("active",true).eq("public_visible",true).maybeSingle();
 const {data:v}=await admin.from("hub_service_checklist_versions").select("items,source_url").eq("service_id",p.service_id).eq("id",p.version_id).eq("state","published").gte("updated_at",new Date(Date.now()-7776000000).toISOString()).maybeSingle();
 if(s&&v){
 const country=new Intl.DisplayNames(["en"],{type:"region"}).of(s.country_code);
 const title=country+" - "+s.title;
 const link=base+"/service-catalogue/?country="+s.country_code+"&service="+p.service_id;
 const progress=p.checked.length+" of "+v.items.length+" items reviewed";
 text+="\n\n"+title+"\n"+progress+"\n"+link+"\n\nYour attached PDF is a snapshot. Changes made in the PDF will not sync to your account.";
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 let page:any,y=0;
 function next(){page=pdf.addPage([595,842]);page.drawRectangle({x:0,y:774,width:595,height:68,color:rgb(.09,.16,.26)});page.drawText("SHIKSHA GUIDE   /   VISA HUB",{x:40,y:800,font:bold,size:16,color:rgb(1,.86,.6)});page.drawText("Saved checklist   |   "+new Date().toISOString().slice(0,10)+"   |   Page "+pdf.getPageCount(),{x:40,y:28,size:9,font});y=742}
 function paragraph(raw:string,size=11,strong=false){
 const f=strong?bold:font;
 const safe=raw.replace(/₹/g,"INR ").replace(/[–—]/g,"-").replace(/[^\x20-\x7e]/g," ");
 let line="";
 function draw(){if(y<63)next();page.drawText(line,{x:40,y,font:f,size,color:rgb(.09,.16,.26)});line="";y-=size+6}
 for(const word of safe.split(/\s+/)){if(f.widthOfTextAtSize(line+word,size)>509)draw();for(const ch of word){if(f.widthOfTextAtSize(line+ch,size)>509)draw();line+=ch}line+=" "}if(line.trim())draw();y-=6}
 next();paragraph(title,17,true);paragraph(progress,12,true);
 if(p.applicants){
 const group=familyPlan(p.applicants,s.country_code,s.title);
 paragraph("Applicant plan",14,true);
 for(const t of group.summary)paragraph(t);if(group.source)paragraph(group.source,9);
 if(group.fees.length){
 if(y<178)next();
 for(const [i,[label,amount]] of [["Charge / provider","Amount"],...group.fees].entries()){
 page.drawRectangle({x:40,y:y-8,width:515,height:24,color:i?rgb(.94,.96,.98):rgb(.09,.16,.26)});
 const color=i?rgb(.09,.16,.26):rgb(1,.86,.6);
 page.drawText(label,{x:48,y,font:bold,size:10,color});page.drawText(amount,{x:430,y,font:bold,size:10,color});y-=25;
 }y-=12;
 }
 if(group.docs.length)paragraph("Additional evidence to consider",13,true);
 for(const t of group.docs)paragraph(t);
 if(y<202)next();
 paragraph("Your next steps",13,true);
 group.steps.forEach((t,i)=>paragraph((i+1)+". "+t));
 paragraph("Document checklist",13,true);
 }
 v.items.forEach((item:string,i:number)=>paragraph((p.checked.includes(i)?"[x]  ":"[ ]  ")+item));
 paragraph("Confirm current requirements with the official authority before applying.",10,true);
 if(v.source_url?.startsWith("https://"))paragraph(v.source_url,9);
 attachments.push({filename:"SG-"+s.country_code+"-Visa-Checklist.pdf",content:await pdf.saveAsBase64()});
 }else if(!welcome)throw Error();else text+="\n\nReopen your checklist to review the latest requirements.";
 }else text+="\n\nChoose a service to start your first checklist.\n"+base+"/service-catalogue/";
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json","Idempotency-Key":uid+"-"+key},body:JSON.stringify({from:"Shiksha Guide <chirag@shikshaguide.in>",to:[user.email],subject:welcome?"Welcome to Shiksha Guide Visa Hub":"Your saved visa checklist",text,attachments})});
 if(!response.ok)throw Error();
 return res(attachments.length?"sent with checklist":"sent");
 }catch{await log().delete().eq("owner_id",uid).eq("event_key",key);return res("Could not send",502)}
});
function familyPlan(raw,code,service){
 const ca=code==='CA'&&/^(Visitor visa( renewal)?|Tourist \/ Visitor)$/i.test(service);
 const fields=[
 ['Relationship to you','Choose relationship','Self','Parent','Parent-in-law','Spouse','Child','Sibling','Other'],
 ['Age group','Adult','Minor'],
 ['Occupation','Choose occupation','Employed','Self-employed','Retired','Homemaker','Student','Other'],
 ['Financial support','Choose funding','Own funds','Dependent on spouse','Host / child abroad','Parent or guardian','Other sponsor'],
 ['Travelling with','Choose companion','Both parents','One parent','Another adult','Alone'],['Applying from','Choose location','In India','In destination country','Another country']];
 const pick=(v,i)=>fields[i].slice(1).includes(v)?v:fields[i][1];
 const rows=(Array.isArray(raw)&&raw.length?raw:[[]]).slice(0,20).map(r=>fields.map((_,i)=>pick(r?.[i],i)));
 const count=rows.length,m=rows.filter(r=>r[1]=='Minor').length,a=count-m;
 const summary=[count+(count===1?' applicant':' applicants')+' | Adults '+a+' | Minors '+m],docs=[],fees=[];
 rows.forEach(([rel,age,job,pay,withWho,place],i)=>{
 let who='Applicant '+(i+1)+(rel.startsWith('Choose')?'':' - '+rel)+' / '+age;
 summary.push([who,job,pay,place,...(age=='Minor'?[withWho]:[])].filter(x=>!x.startsWith('Choose ')).join(' / '));
 const add=t=>docs.push('A'+(i+1)+' - '+t);
 if(/Parent/.test(rel))add('For a family visit, prepare proof of relationship, the invitation and host contact and status details.');
 let jobDocs={'Employed':'Employer letter, approved leave and recent pay slips.','Self-employed':'Business registration, income evidence and continuing business commitments.','Retired':'Pension or retirement records, savings and ties at home.','Homemaker':'Household ties and evidence of how the trip will be funded.','Student':'Enrolment letter and school leave or term dates.'}[job];
 if(jobDocs)add(jobDocs);
 if(pay=='Dependent on spouse')add('Marriage certificate, spouse support letter, spouse income and bank evidence. Explain shared travel costs.');
 else if(pay=='Own funds')add('Personal bank statements and evidence of the source of funds.');
 else if(!pay.startsWith('Choose'))add(pay+' - support letter, relationship evidence, sponsor income and bank statements. Specify which costs are covered.');
 if(age=='Minor'){
 add('Birth certificate and passport. Check custody or guardianship documents where applicable.');
 if(withWho!='Both parents')add((withWho=='One parent'?'Check consent from the non-travelling parent':'Check authorisation from parents or guardians')+' and copies of their identification where applicable.');
 }
 });
 if(ca){
 summary.push('SG planning estimate: INR '+(7*a+3*m)+' to '+(8*a+4*m)+' lakh for the group. Adults 7-8 lakh each, minors 3-4 lakh each. Not a fee or an IRCC minimum. Actual funds depend on stay length and accommodation.');
 fees.push(['IRCC visitor applications | CAD 100 x '+count,'CAD '+100*count],['Biometrics if required | per person','CAD 85'],['SG support | INR 7,500 x '+count,'INR '+(7500*count).toLocaleString('en-IN')]);
 summary.push('Before family caps: eligible families applying together may qualify for CAD 500 maximum for applications (5+) and CAD 170 for biometrics (2+). Confirm eligibility and any external charges separately.');
 }
 const visitor=/visitor|tourist|short visit|travel documents for nepal/i.test(service);
 const cleanNum=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:null;
 const spec=raw?.[0]?.[6];
 const costs=[365,1000000,1000000,100000000].map((max,i)=>cleanNum(spec?.[i],max));
 const [days,adult,minor,extra]=costs;
 let source='';
 if(visitor){
 rows[0].push(costs);
 if(days&&(!a||adult!==null)&&(!m||minor!==null)){
 const total=days*(a*adult+m*minor)+(extra||0);
 summary.push('Your trip budget for '+days+' days: INR '+total.toLocaleString('en-IN')+' (daily INR '+(adult||0)+' per adult, '+(minor||0)+' per minor, plus INR '+(extra||0)+' shared costs). Personal estimate only. Confirm proof of funds separately.');
 }
 const rule={
 GB:['UK: Show how you will cover the visit, return journey and costs for dependants. Include evidence of any sponsor support.','https://www.gov.uk/government/publications/visit-guidance/visit-caseworker-guidance-accessible--2'],
 US:['USA: Prepare evidence of how all trip costs will be paid, including any support from another person.','https://travel.state.gov/content/travel/en/us-visas/tourism-visit/visitor.html'],
 AU:['Australia: Prepare a trip budget and recent financial records showing how you or your sponsor can cover the stay.','https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600/tourist-stream-overseas'],
 NZ:['New Zealand: For self-funded visitors allow NZD 1,000 per person per month or NZD 400 if accommodation is prepaid. Group per month: NZD '+count*1000+' or NZD '+count*400+' respectively. Provide separate onward travel evidence.','https://www.immigration.govt.nz/assets/inz/documents/forms-and-guides/inz1018.pdf'],
 NL:['Netherlands: EUR 55 per person per day for self-funded visits.'+(days?' For this group over '+days+' days: EUR '+55*days*count+'.':'')+' Check sponsorship rules if another person pays.','https://www.netherlandsworldwide.nl/visa-the-netherlands/sponsor-invite-short-stay'],
 FR:['France entry reference per traveller: EUR 65 per hotel-booked day and EUR 120 per uncovered day.'+(days?' For '+days+' days per person: EUR '+65*days+' fully hotel-booked or EUR '+120*days+' without hotel bookings.':'')+' For private hosting check the separate accommodation certificate rules.','https://france-visas.gouv.fr/en/votre-arrivee-en-france'],
 CA:['','https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eligibility.html']
 }[code];
 const euro={
 AT:'Reviewed individually. Show the actual costs of the itinerary and who is paying.',
 BE:'EUR 45 daily when staying with a private host or EUR 95 daily for hotels.',
 BG:'EUR 50 daily, with a EUR 500 minimum per stay.',
 HR:'EUR 70 daily. EUR 30 may apply with qualifying guarantees or tourist booking evidence.',
 CY:'Assessed individually. Document the length of stay, accommodation and return arrangements.',
 CZ:'Up to 30 days, CZK 1,565 daily, half for under-18s. For longer stays check the separate formula.',
 DE:45,DK:'DKK 350 daily. Check the amount for your type of accommodation.',EE:70,
 GR:'EUR 50 daily for adults and EUR 25 for minors. Check the EUR 300 short-stay rule for visits of up to five days.',
 FI:'EUR 50 daily plus accommodation and departure costs or tickets. Individual assessment applies.',
 HU:40,IS:'ISK 8,000 daily with an ISK 40,000 entry minimum.',
 IT:'Tourism, 1-5 days: EUR 269.60 solo or EUR 212.81 per person travelling together. For 6-10 days: EUR 44.93 solo or EUR 26.33 each daily. Check the ministry table for longer trips.',
 LV:'EUR 14 daily for up to 30 days. Check the current monthly wage threshold for longer visits.',
 LI:'About CHF 100 daily, or CHF 30 for qualifying students with valid student ID.',
 LT:50,LU:67,MT:48,NO:'Individual assessment. NOK 300 daily with hosting or prepaid accommodation. Without proof, check NOK 1,300 daily solo or NOK 1,000 each for groups.',
 PL:'PLN 300 total up to four days, then PLN 75 per day for the full stay if longer.',
 PT:'EUR 75 per entry plus EUR 40 daily.',
 RO:'EUR 50 daily with a EUR 500 minimum. A separate EUR 30 rate may apply under the invitation procedure.',
 SK:56,SI:'EUR 70 daily, or EUR 35 for a minor accompanied by parents.',
 ES:'10% of the gross national minimum wage per day, with a 90% minimum per stay. Confirm the current wage before calculating.',
 SE:'SEK 700 daily.',CH:'CHF 100 daily or CHF 30 for qualifying students.'
 }[code];
 if(euro){
 const info=typeof euro==='number'?'EUR '+euro+' daily.'+(days?' For '+days+' days per traveller: EUR '+(days*euro)+'.':''):euro;
 summary.push('Entry funds reference per person (June 2026): '+info+' Confirm current exceptions, sponsorship and onward travel costs before departure.');
 source=code==='IT'?'https://www.esteri.it/en/servizi-opportunita/ingressosoggiornoinitalia/mezzi_finanziari/tabella_mezzi_sussistenza/':'https://home-affairs.ec.europa.eu/document/download/9bf9a98f-3bd1-4e14-9b39-c9087a08a32f_en';
 }else if(rule){if(rule[0])summary.push(rule[0]);source=rule[1]}
 else {
 const ref={"AE":["https://gdrfad.gov.ae/en/services/f9e586fe-0642-11ec-0320-0050569629e8","Dubai airport transfers, hotel deposits and inter-emirate travel"],"AG":["https://immigration.gov.ag/visa-services/visa-application-process/","island transfers, accommodation and onward flights"],"AL":["https://punetejashtme.gov.al/en/aplikim-per-vize/","airport transfers, intercity buses and coastal lodging"],"AM":["https://india.mfa.am/en/visaforindians/","","bank statements, employment evidence, return travel"],"AR":["https://eindi.cancilleria.gob.ar/en/01-tourist-visa","domestic flights, long-distance coaches and accommodation"],"AZ":["https://www.evisa.gov.az/en/conditions","Baku transport, regional excursions and lodging"],"BA":["https://www.mvp.gov.ba/en/org_cmd57sdlc000nn43u2rk8pgsd_639131368292498394","","employment evidence, return travel, insurance"],"BD":["https://bdhcdelhi.org/Visa%20Check%20List_24.07.2024.pdf#page=1","","bank statements, hotel costs, host invitation"],"BF":["https://www.visaburkina.bf/en/entry-visas-to-burkina-faso-the-short-term-visa/","local transport, confirmed accommodation and return routing"],"BH":["https://www.bahrain.bh/wps/portal/en/BNP/ServicesCatalogue/GSX-UI-PServiceDetails?psID=1875","","bank statements, income evidence"],"BJ":["https://beninembassy.us/wp-content/uploads/bsk-pdf-manager/E-visa_31.pdf#page=1","airport transfers, local transport and host contributions"],"BN":["https://www.mfa.gov.bn/india-newdelhi/SitePages/consularservices.aspx","airport transport and accommodation outside the capital"],"BO":["https://migracion.gob.bo/sites/default/files/2021-06/REGLAMENTACI%C3%93N%20DE%20LA%20LEY%20N%C2%B0370%20DE%20MIGRACI%C3%93N%20DE%2012%20DE%20MARZO%20DE%202014.pdf#page=8","","accessible funds"],"BR":["https://ec-novadelhi.itamaraty.gov.br/","","sponsor support, lodging"],"BS":["https://mofa.gov.bs/wp-content/uploads/2020/06/Self-Sponsored-Visitor-Visa.pdf#page=1","inter-island fares, resort charges and flight connections"],"BT":["https://bhutan.travel/faqs","ground transport, guides and any applicable sustainable development fee"],"BW":["https://www.gov.bw/visa-applications/visa-application-tourism-visa?page=0","safari deposits, park costs and road transfers"],"BZ":["https://immigration.gov.bz/visa/visa-requirements/","","employment evidence"],"CD":["https://www.ambardc-india.com/get-a-visa","","sponsor support, insurance, host invitation"],"CI":["https://inde.diplomatie.gouv.ci/visa.php?lang=&num=1","airport pickup costs, hotel deposits and regional travel"],"CL":["https://www.consulado.gob.cl/autorizacion-previa-o-visa","","accessible funds"],"CM":["https://www.prc.cm/files/72/a4/53/eb6c71e9b6882b9439f1525141b22821.pdf#page=9","domestic transfers and any accommodation covered by your host"],"CN":["https://www.visaforchina.cn/DEL4_EN/qianzhengyewu/jichuzhishi/banliliucheng/553117983254384655.html","intercity rail, domestic flights and hotel deposits"],"CO":["https://cancilleria.gov.co/en/node/26938","","bank statements, income evidence"],"CU":["https://evisacuba.cu/en/inicio","accommodation, insurance and accessible payment methods during the stay"],"DJ":["https://www.evisa.gouv.dj/applicant-api/index.html","accommodation, guided excursions and ground transport"],"DZ":["https://embnewdelhi.mfa.gov.dz/en/consular-services/civil-status-1/entry-visa-to-algeria-1","","return travel, accessible funds"],"EG":["https://visa2egypt.gov.eg/eVisa/FAQ","domestic trains or flights, tours and accommodation"],"ET":["https://www.evisa.gov.et/information/tourist","connecting flights, hotels and local transfers"],"FJ":["https://www.immigration.gov.fj/visitors-permit","","lodging, accessible funds"],"GA":["https://evisa.dgdi.ga/?lang=en","internal flights, ground transfers and prepaid stays"],"GE":["https://www.evisa.gov.ge/GeoVisa/en/Home/Faq/","","return travel, lodging, insurance"],"GN":["https://www.paf.gov.gn/visa","host accommodation, airport transfers and onward tickets"],"GQ":["https://www.equatorialguinea-evisa.com/tourist-visa.html","","bank statements"],"ID":["https://jakartapusat.imigrasi.go.id/layanan/warga-negara-asing-wna/visa-republik-indonesia/b1-visa-saat-kedatangan-wisata","island transfers, domestic flights and prebooked lodging"],"IE":["https://www.irishimmigration.ie/coming-to-visit-ireland/frequently-asked-questions/","","host invitation"],"IL":["https://embassies.gov.il/india/en/services/foreign-citizens/entry-visa-visiting-or-touring-israel-0","","bank statements, employment evidence"],"JO":["https://moi.gov.jo/EBV4.0/Root_Storage/AR/EB_Info_Page/user_manual_EN.pdf","road transfers, accommodation and attraction passes"],"JP":["https://www.vfsglobal.com/one-pager/japan/india/mumbai/pdf/CL-01-Visitor-Visa-Without-Guarantor.pdf","","bank statements, return travel, income evidence"],"KE":["https://etakenya.go.ke/form/apply/how-to-apply","safari inclusions, park charges and domestic connections"],"KG":["https://www.evisa.e-gov.kg/images/sapar_turism.pdf#page=2","regional transfers, excursions and mountain lodging"],"KH":["https://www.evisa.gov.kh/","intercity travel, accommodation and attraction passes"],"KR":["https://overseas.mofa.go.kr/in-mumbai-en/brd/m_1978/view.do?seq=717617","","employment evidence"],"KW":["https://www.e.gov.kw/sites/kgoEnglish/Pages/Services/MOI/TouristVisitVisa.aspx","host-paid lodging, local transport and return tickets"],"KZ":["https://www.gov.kz/org/mfa-delhi/?lang=en","domestic flights, rail and lodging between cities"],"LA":["https://laoevisa.gov.la/info","rail or river transfers and accommodation"],"LK":["https://eta.gov.lk/slvisa/visainfo/center.jsp?locale=en_US","","return travel, accessible funds"],"MA":["https://www.acces-maroc.ma/assets/docs/Conditions%20utilisation%20eVisa%20-%20An.pdf","","return travel, lodging, accessible funds"],"MD":["https://www.evisa.gov.md/Info/VisaApplicationGuide?c=en-US","local transport, host contributions and onward travel"],"MM":["https://tourism.gov.mm/mm/e-visa","confirmed transport, lodging and accessible payment methods"],"MN":["https://immigration.gov.mn/en/k2-visa-permission/","rural transport, excursions and included meals"],"MR":["https://www.diplomatie.gov.mr/fr/node/50","ground transport, lodging and connecting flights"],"MU":["https://passport.govmu.org/passport/?page_id=587","resort meal plans, airport transfers and excursions"],"MV":["https://www.immigration.gov.mv/visa/tourist-visa","","sponsor support, return travel, accessible funds"],"MW":["https://www.immigration.gov.mw/visa/visa-application-process/","ground transport, accommodation and onward fares"],"MX":["https://embamex.sre.gob.mx/india/en/consulares/visas","","sponsor support"],"MY":["https://www.kln.gov.my/web/ind_new-delhi/requirement_foreigner","domestic flights, road transfers and prepaid hotels"],"MZ":["https://evisa.gov.mz/tourist-visa.html","","return travel, hotel costs, lodging"],"NA":["https://eservices.mhaiss.gov.na/form/FactSheetVisaRequirementstoNamibia.pdf","car rental deposits, fuel and lodge inclusions"],"NG":["https://immigration.gov.ng/info-center/tourism-visa-f5a/","","bank statements, accessible funds"],"NP":["https://indembkathmandu.gov.in/valid-travel-documents","land or air travel, local transport and trekking expenses"],"OM":["https://www.fm.gov.om/en/visitors/entry-visas/","","return travel, hotel costs, insurance"],"PA":["https://www.migracion.gob.pa/wp-content/uploads/2026/03/Solicitud-y-Requesitos-para-Visa-de-Turista-2.pdf#page=1","","employment evidence, sponsor support, accessible funds"],"PE":["https://www.consulado.pe/es/nuevadelhi/tramite/Paginas/Issuance-of-Tourist-Visa.aspx","","how your stay will be funded"],"PG":["https://icsa.gov.pg/travel/entry-requirements","internal flights, local transfers and accommodation"],"PH":["https://manamape.dfa.gov.ph/images/2025/PUBLIC_ADVISORY/PA_AJL-1-2025/Public_Advisory_No._AJL-1-2025_Announcement_on_the_New_PHL_Visa_Policy_for_Indian_Nationals.pdf","","return travel, lodging"],"QA":["https://visitqatar.com/intl-en/plan-your-trip/visas","stopover hotel costs, transit and onward travel"],"RU":["https://evisa.kdmid.ru/Home/Instruction","transport, lodging and usable payment options"],"SA":["https://www.visitsaudi.com/en/campaigns/package-visa","domestic transfers, accommodation and travel insurance"],"SB":["https://immigration.gov.sb/visitor-visa-tourist/","","accessible funds"],"SC":["https://seychelles.govtas.com/en/pages/TA_INTRO","","return travel, lodging, accessible funds"],"SG":["https://new-delhi.mfa.gov.sg/consular-services/visa-information/","accommodation, local transit and onward tickets"],"SR":["https://gov.sr/wp-content/uploads/2025/04/Bekendmaking-2023.05.01.pdf#page=1","","accessible funds"],"ST":["https://www.smf.st/evisa/","","accessible funds"],"SZ":["https://evisa.gov.sz/FAQ","cross-border transport, lodging and park visits"],"TC":["https://passports.gov.tc/bordercontrol/services/visa","island transfers, accommodation and onward connections"],"TG":["https://service-public.gouv.tg/service/62197bd433c0179346497bc5/papiers-citoyennete/demande-dun-visa","local transport, lodging and onward travel"],"TH":["https://newdelhi.thaiembassy.org/en/page/visa","","return travel, accessible funds"],"TJ":["https://mfa.tj/en/newdelhi/view/9867/procedure-of-issuing-of-visa-standard","mountain transfers, guided travel and accommodation"],"TM":["https://india.tmembassy.gov.tm/consular-services/viza-application-of-turkmenistan","tour inclusions, local transfers and host-paid expenses"],"TR":["https://www.mfa.gov.tr/visa-information-for-foreigners.en.mfa?hl=en-US","","hotel costs, accessible funds"],"TZ":["https://www.in.tzembassy.go.tz/services/requirements-for-visa","safari charges, island transfers and park costs"],"UG":["https://immigration.go.ug/index.php/services/tourist-visa","prepaid tours, regional transfers and park visits"],"UY":["https://www.gub.uy/tramites/inicio-solicitud-visas","","hotel costs, host invitation, accessible funds"],"UZ":["https://e-visa.gov.uz/what-you-need-to-know","intercity trains, accommodation and local transport"],"VE":["https://mppre.gob.ve/index.php/descripcion/30","domestic flights, lodging and accessible payment methods"],"VN":["https://evisa.gov.vn/instruction","domestic flights, overnight trains and booked tours"],"ZA":["https://eta.dha.gov.za/eta-landing","internal flights, rental deposits and park visits"],"ZM":["https://www.zambiaimmigration.gov.zm/for-visitors/visa-requirements-by-purpose-of-visit/","park visits, road transfers and onward flights"]}[code];
 if(ref){
 source=ref[0];
 const country=new Intl.DisplayNames(['en'],{type:'region'}).of(code);
 summary.push(country+(ref[1]?' trip planning: budget for '+ref[1]+'. Deduct prepaid or hosted costs only once.':' checklist: review '+ref[2]+' against your selected route.')+' Confirm accepted proof with the issuing authority. No official minimum calculated.');
 }else summary.push('Check financial and sponsor evidence with your destination authority.');
 }
 }
 return {visitor,source,costs,fields,rows,summary,docs,fees,steps:['Confirm the route, filing location and who pays for each traveller.','Collect individual evidence and shared sponsor documents. Check the official list before filing.','Submit each required application, pay applicable fees and follow any biometric or passport instructions.']};
}
