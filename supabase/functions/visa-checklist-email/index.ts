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
 if(rule){if(rule[0])summary.push(rule[0]);source=rule[1]}
 else summary.push('Plan for accommodation, daily expenses and onward travel. Verify financial evidence and sponsor rules with the destination authority. No official minimum calculated.');
 }
 return {visitor,source,costs,fields,rows,summary,docs,fees,steps:['Confirm the route, filing location and who pays for each traveller.','Collect individual evidence and shared sponsor documents. Check the official list before filing.','Submit each required application, pay applicable fees and follow any biometric or passport instructions.']};
}
