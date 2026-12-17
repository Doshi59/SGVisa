import references from './visitor-fee-guide.json' with {type:'json'};
import {escape as e,safeSource} from './shared.js';

// An editorial route note never replaces a published catalogue tariff.
export function visitorFeeGuide(service, date) {
  const ref=references[service.country_code];
  if(service.allow_visitor_note !== true || !ref || service.id!==ref.service || service.title!==ref.title ||
     service.purpose!=='Tourist / Visitor' || !service.active || !service.public_visible ||
     !Array.isArray(service.hub_fee_lines) || service.hub_fee_lines.length ||
     date<ref.checked || date>ref.until || !ref.sources.every(safeSource))return '';
  const links=ref.sources.map((url,i)=>'<a href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+
    e((service.country_code==='MX' ? (i===0?'New Delhi · ':'Mumbai · ') : '') + new URL(url).hostname)+'</a>').join(' · ');
  return '<section class="visitor-tariff" aria-label="Visitor fee guidance"><strong>'+
    (ref.charges.length?'Visitor fees for Indian passport holders':'How to check your fee')+'</strong>'+
    '<p>'+e(ref.conditions)+'</p>'+
    (ref.charges.length?'<ul>'+ref.charges.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'')+
    '<small>Official source · '+links+' · Reviewed '+e(ref.checked)+'</small></section>';
}

const questions = {
  "71392ccf-b51b-4e28-bbc2-9bcbc8f82948": [
    "MZ",
    "Visitor visa",
    "Which entry point will you use, and are you applying online or through a consulate?"
  ],
  "c90f6baf-a24a-44fc-8cfd-77356b66fbad": [
    "MN",
    "Visitor visa",
    "How many days will you stay, and will you travel independently or with a host?"
  ],
  "f4a249ab-f8a5-45f1-aeea-9fe4dcac8e27": [
    "CI",
    "Visitor visa",
    "Which consulate or airport will handle your application and biometrics?"
  ],
  "390edc94-5989-4575-a0ce-f0a50ab39c0c": [
    "CL",
    "Visitor visa",
    "Where do you live, and do you hold a US visa or Green Card? Give the visa type and expiry month only."
  ],
  "9e480efe-7958-4c5f-bea5-35f3caba59b8": [
    "CD",
    "Visitor visa",
    "Where will you file, how long will you stay and who will host you?"
  ],
  "9be90c9e-4661-4f98-ab0d-956fc772a71d": [
    "BF",
    "Visitor visa",
    "Which entry date, length of stay and number of entries do you need?"
  ],
  "11529296-f9ad-443b-907b-35a741b3ec2c": [
    "PA",
    "Visitor visa",
    "Do you hold a foreign visa or residence permit? Give the issuing country and whether you have used it."
  ],
  "55c2d077-9c0c-4e08-a2d1-df9a3248172b": [
    "MM",
    "Visitor visa",
    "Which crossing and date do you plan to use? Confirm that the route is open before paying."
  ],
  "a5519b21-8114-4cee-b41f-8e95fe7cb34c": [
    "TM",
    "Visitor visa",
    "State your planned duration and whether you need ordinary or urgent processing."
  ],
  "affe0f26-018b-49d2-93c3-3c1805f348bf": [
    "CO",
    "Visitor visa",
    "Are you applying independently or by invitation? Include your filing country and any residence permit country."
  ],
  "979be03d-7711-4ffc-9b53-806dc725b7a8": [
    "DJ",
    "Visitor visa",
    "Give your arrival point, departure date and whether the visit is transit or tourism."
  ],
  "8d18b7f8-1367-4c6d-ac77-da8d778ced30": [
    "BS",
    "Visitor visa",
    "Where will you apply and do you need single or multiple entry?"
  ],
  "88e55275-e8f6-44ca-9d5b-54edb895e303": [
    "AL",
    "Visitor visa",
    "Give the filing country and any previously used US, UK or Schengen visa category."
  ],
  "95a91859-582a-421d-9aed-58f2a1e224d8": [
    "SR",
    "Visitor visa",
    "Confirm the visa route for an Indian passport before purchasing an entry voucher. Include the purpose and duration."
  ],
  "f75f902f-f1a3-4133-b984-96a9b99de13b": [
    "SZ",
    "Visitor visa",
    "Give your entry point, visit length and number of entries."
  ],
  "6e7a5296-c9bd-4d3a-aba0-0d1fff72a0b0": [
    "BO",
    "Visitor visa",
    "Which consulate will receive the application and where do you currently reside?"
  ],
  "f7eb0fef-5a1a-4478-b959-ba5c2a0d0089": [
    "BJ",
    "Visitor visa",
    "Which travel dates and how many entries should the eVisa cover?"
  ],
  "1ccaa24e-3ebb-4fd7-af84-3af22978b600": [
    "CU",
    "Visitor visa",
    "Which airline and departure country are you using? Check whether your booking already includes the tourist visa."
  ],
  "536b84e6-5c5f-45a8-b514-32253ad5d0d5": [
    "ST",
    "Visitor visa",
    "Give your trip length, arrival point and any foreign residence permit country."
  ],
  "013b59c0-afe1-4e83-8213-4ef9700957ca": [
    "UY",
    "Visitor visa",
    "Do you have a chip passport and a current multiple-entry visa? Give the issuing country and first entry point."
  ],
  "2685569a-200c-4fb1-b05c-fbf73fbffb97": [
    "VE",
    "Visitor visa",
    "Which consulate will receive your application and where will you stay?"
  ],
  "b87ca324-8d9a-46fe-9057-473182249db4": [
    "CA",
    "Dependent visa",
    "Specify whether the accompanying traveller needs a visitor visa, study permit or work permit. Include the age group and filing country."
  ],
  "1cc53673-3d65-442f-97a7-3f4b3e7053ae": [
    "PE",
    "Visitor visa",
    "Confirm the current cash amount with the New Delhi embassy before attending. Its tourist visa pages list different amounts."
  ],
  "52e08878-7f67-4efd-8b1a-e70a1a2e0069": [
    "KG",
    "Visitor visa",
    "Will you travel independently or with an inviting organisation? Include the border crossing and trip length."
  ],
  "8f5bf489-106d-45e5-a69b-cbcbd7a275e7": [
    "NG",
    "Visitor visa",
    "Which visa category and processing channel will you use? Include the intended arrival date."
  ],
  "58424e76-a66a-40cc-bb8a-01e2bd9f5cfd": [
    "MR",
    "Visitor visa",
    "Confirm the eVisa approval steps and payment location before boarding. Include the entry point and dates."
  ],
  "504350c4-0d73-4104-bbbc-89f9bf8434f4": [
    "AU",
    "Visitor visa",
    "Are you applying inside or outside Australia? Include the visitor stream and filing country."
  ],
  "3de26e83-0762-4a2e-b716-6c65e97c0748": [
    "TG",
    "Visitor visa",
    "State the crossing, intended dates and whether you need to re-enter."
  ],
  "976d7c76-2259-4e77-9b07-ca6f00b7f862": [
    "GN",
    "Visitor visa",
    "Is this a first visit or an extension? Include the duration and intended entry point."
  ],
  "b4c6aea7-8b90-4418-8cb2-43d7e029e724": [
    "BA",
    "Visitor visa",
    "Where will you apply, and do you hold a valid foreign visa or residence permit? Give the issuing country only."
  ]
};

export function feeQuestion(row) {
  const ref=references[row.country_code];
  const currentDate=new Date(Date.now()+19800000).toISOString().slice(0,10);
  if(ref && ref.service===row.id && ref.title===row.title && row.allow_visitor_note===true &&
     row.purpose==='Tourist / Visitor' && row.active && row.public_visible &&
     Array.isArray(row.hub_fee_lines) && !row.hub_fee_lines.length && currentDate>ref.until){
    const message = row.country_code==='MX' ? 'Confirm the current monthly amount with your filing office in New Delhi or Mumbai before paying.' :
      row.country_code==='MY' ? 'Check the visa required for your arrival date. The previous waiver ended on 31 December 2026.' :
      'Please confirm the current fee for your travel dates and filing office before payment.';
    return '<p><strong>Fee review due</strong> · '+e(message)+'</p>';
  }
  const q=questions[row.id];
  if(!q || !row.public_visible || !row.active || row.country_code!==q[0] || row.title!==q[1] ||
     row.purpose!==(q[0]==='CA'?'Family / Dependent':'Tourist / Visitor') ||
     !Array.isArray(row.hub_fee_lines) || row.hub_fee_lines.length) return '';
  return '<p><strong>For a fee check</strong> · '+e(q[2])+' Please omit document numbers and copies.</p>';
}

// Use the same reviewed prompt when a visitor follows a fee enquiry link.
export function filingPrompt(code, purpose, title) {
  if (purpose !== 'Tourist / Visitor' || !code || !title) return '';
  const ref=references[code];
  if(ref?.title===title && ref.charges.length===0 && new Date(Date.now()+19800000).toISOString().slice(0,10)<=ref.until)
    return ref.conditions;
  const q=Object.values(questions).find(([c,t])=>code===c && t===title);
  return q?.[2] || '';
}
