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
