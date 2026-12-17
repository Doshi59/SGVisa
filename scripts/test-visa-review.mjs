import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visitorFeeGuide} from '../src/visitor-fee-guide.js';
import fees from '../src/visitor-fee-guide.json' with {type:'json'};
import studies from '../src/study-data.json' with {type:'json'};
import drafts from '../src/visitor-drafts.json' with {type:'json'};
import {suggestedChecklist} from '../src/checklist-drafts.js';
import {routeNotes} from '../src/route-notes.js';
import {serviceCards} from '../src/services.js';

const visitor = code => ({
  id:fees[code]?.service, title:fees[code]?.title || 'Visitor visa', country_code:code,
  purpose:'Tourist / Visitor', active:true, public_visible:true, allow_visitor_note:true, hub_fee_lines:[]
});
const day = '2026-12-18';
test('product and post determine the amount and expiry', () => {
  const bh = visitorFeeGuide(visitor('BH'),day);
  assert.match(bh,/BHD 44/);
  assert.match(bh,/1875/);
  assert.doesNotMatch(bh,/1871|BHD 9/);
  const mx = visitorFeeGuide(visitor('MX'),day);
  assert.match(mx,/New Delhi · INR 5,257/);
  assert.match(mx,/Mumbai · INR 5,245/);
  assert.match(visitorFeeGuide(visitor('CN'),'2027-01-01'),/INR 2,900/);
  for(const code of ['MX','MY']) assert.equal(visitorFeeGuide(visitor(code),'2027-01-01'),'');
  assert.match(visitorFeeGuide(visitor('SA'),day),/package/);
  assert.deepEqual(Object.keys(fees).filter(k=>!fees[k].charges.length).sort(),['BR','KR','MA','RU','SA','TR','ZA']);
});
test('a hidden, mismatched or occupied service cannot render an editorial fee', () => {
  for(const change of [{id:'other'},{purpose:'Student'},{title:'Other'},{active:false},{public_visible:false},
    {allow_visitor_note:false},{allow_visitor_note:undefined},{hub_fee_lines:null},{hub_fee_lines:[{status:'draft'}]}])
    assert.equal(visitorFeeGuide({...visitor('MX'),...change},day),'');
});
test('study preparation applies to initial applications and never replaces the published record', () => {
  for(const [country_code,study] of Object.entries(studies)){
    const row={id:'s',country_code,purpose:'Student',title:country_code==='US'?'F-1 student visa':'Student visa'};
    assert.deepEqual(routeNotes(row).items,study.steps);
    assert.equal(routeNotes({...row,title:'Study permit extension'}),undefined);
    assert.doesNotMatch(serviceCards([row],[]),/Before you file/);
    const version = {service_id:'s',items:['Example'],source_url:'https://example.test'};
    const rendered = serviceCards([row],[version]);
    assert.match(rendered,/Before you file/);
    assert.match(rendered,/0 of 1 reviewed/);
    if(country_code==='IT')assert.match(rendered,/mandatory video interview/);
    assert.deepEqual(version.items,['Example']);
  }
});
test('visitor notes are time limited and tied to precise service names',()=>{
  const de = {...visitor('DE'),title:'Schengen visitor visa'};
  assert.match(routeNotes(de,day).items.join(' '),/EUR 30,000/);
  assert.equal(routeNotes(de,'2027-03-16'),undefined);
  assert.equal(routeNotes({...de,title:'Visitor visa'},day),undefined);
});
test('drafts need an exact service match and cannot populate an unpublished checklist',()=>{
  for(const [code,draft] of Object.entries(drafts)){
    const row=visitor(code);
    assert.ok(draft.items.every(item => item.trim().length > 0 && item.length <= 240));
    assert.match(draft.source_url,/^https:\/\//);
    assert.equal(suggestedChecklist(row),draft);
    assert.equal(suggestedChecklist({...row,purpose:'Business'}),undefined);
    assert.ok(!serviceCards([row],[]).includes(draft.items[0]));
  }
  for(const [purpose,title] of [['Family / Dependent','Dependent visa'],['Work','Open work permit'],['Work','Post-graduation work permit']])
    assert.match(suggestedChecklist({country_code:'CA',purpose,title}).source_url,/^https:\/\/www.canada.ca\//);
});
import holds from '../src/visitor-review-questions.json' with {type:'json'};
test('each visitor gap has one draft or one unresolved question',()=>{
  const expected = 'AG AL BA BD BF BJ BN BO BS BW BZ CD CI CL CM CO CU CY DJ DZ ET GA GN GQ IL KG MD MM MN MR MW MZ NA NG PA PE PG SB SR ST SZ TC TG TJ TM UG UY VE ZM'.split(' ');
  assert.equal(Object.keys(drafts).length,49);
  assert.deepEqual([...Object.keys(drafts),...Object.keys(holds)].sort(),expected);
  for(const code in holds){
    assert.ok(holds[code].length>20);
    assert.equal(suggestedChecklist(visitor(code)),undefined);
  }
});

test('Australia offshore guidance is suggested only for the matching visitor service', () => {
  const row = visitor('AU');
  const draft = suggestedChecklist(row);
  assert.match(draft.source_url, /tourist-stream-overseas$/);
  assert.match(draft.items[0], /offshore/);
  assert.equal(suggestedChecklist({...row, purpose:'Work'}), undefined);
  assert.equal(suggestedChecklist({...row, title:'Business visitor'}), undefined);
});

import {reviewQueue} from '../src/services.js';
test('staff review distinguishes suggestions, saved drafts and holds without exposing them publicly',()=>{
  const a={...visitor('AU'),id:'a'}, b={...visitor('XX'),id:'b',official_source_url:'https://example.test'}, c={...visitor('MN'),id:'c'};
  const versions=[{service_id:'c',state:'draft',source_url:'javascript:alert(1)'}];
  const html=reviewQueue([a,b,c],versions);
  for(const name of ['Suggestions to verify','Saved drafts','Research needed']) assert.ok(html.includes(name+' (1)'));
  assert.ok(html.includes('example.test'));
  assert.ok(!html.includes('javascript:'));
  assert.equal(reviewQueue([a,{...b,public_visible:false}],[{service_id:'a',state:'published'}]),'');
  assert.ok(!serviceCards([visitor('CL')],[]).includes(drafts.CL.items[0]));
});

import research from '../src/visitor-research.json' with {type:'json'};
import {researchPanel} from '../src/services.js';
test('all research holds have sourced evidence separate from public content and other products',()=>{
  assert.deepEqual(Object.keys(research).sort(),Object.keys(holds).sort());
  for(const [code,r] of Object.entries(research)){
    const row=visitor(code);
    assert.ok(r.items.length>=3 && r.items.every(x=>x.length<=240));
    assert.ok(researchPanel(row).includes('Review supporting source'));
    assert.equal(researchPanel({...row,purpose:'Student'}),'');
    assert.ok(!serviceCards([row],[]).includes(r.items[0]));
  }
});

import { serviceCatalogue } from '../src/services.js';
test('supplementary evidence stays in the editor and applies to the exact visitor product',()=>{
  const row={...visitor('UY'),id:'uy'};
  const render=r=>serviceCatalogue([r],{purposeOptions:()=>'',countryOptions:()=>''},[{country_code:'UY',visible:true}],[]);
  assert.match(render(row),/medios.presidencia.gub.uy/);
  assert.doesNotMatch(render({...row,purpose:'Student'}),/Additional reference/);
  assert.doesNotMatch(serviceCards([{...row,allow_visitor_note:false}],[]),/Additional reference/);
  assert.deepEqual(Object.keys(holds).sort(),[]);
});
test('December fee update distinguishes currencies, route conditions and proof of funds',()=>{
  const date='2026-12-17';
  for (const code of ['BF','BJ','CD','CI','NG','PA','SR','UY','MR','BO','CL']){
    const row=visitor(code);
    assert.ok(visitorFeeGuide(row,date).includes(fees[code].charges[0]));
    assert.equal(visitorFeeGuide(row,'2026-12-16'),'');
    assert.equal(visitorFeeGuide({...row,allow_visitor_note:false},date),'');
    assert.equal(visitorFeeGuide({...row,hub_fee_lines:[{status:'archived'}]},date),'');
  }
  assert.doesNotMatch(visitorFeeGuide(visitor('PA'),date),/PAB 500/);
  assert.match(visitorFeeGuide(visitor('CY'),date),/633/);
  assert.equal(fees.PE,undefined);
});

test('Chile separates exemption and filing, Bolivia uses national rules',()=>{
  assert.match(drafts.CL.items.join(' '),/Gujarat residents use Mumbai/);
  assert.match(drafts.BO.source_url,/migracion.gov.bo|migracion.gob.bo/);
  assert.match(drafts.BO.items.join(' '),/reciprocity/);
  const html=visitorFeeGuide(visitor('CL'),'2026-12-17');
  assert.match(html,/USD 42/);
  assert.match(html,/USD 76/);
  assert.match(html,/exemption/);
});

import {checkNewPassword} from '../src/password-check.js';
test('new password form rejects obvious patterns without contacting an outside service',()=>{
  for(const value of ['123456789012','Password12345!','welcome123456','hellohellohello','abc','example-user-39284'])
    assert.throws(()=>checkNewPassword(value,'example-user@example.invalid'));
  assert.doesNotThrow(()=>checkNewPassword('Clock forest atlas 49!','example-user@example.invalid'));
});
