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
 let q=admin.from("visa_progress").select("service_id,version_id,checked").eq("owner_id",uid).order("saved_at",{ascending:false}).limit(1);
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