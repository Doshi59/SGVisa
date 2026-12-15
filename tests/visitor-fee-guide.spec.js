import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {visitorFeeGuide} from '../src/visitor-fee-guide.js';
const data=JSON.parse(readFileSync('src/visitor-fee-guide.json'));
test('route notes respect scope, validity and catalogue priority',()=>{
  expect(Object.keys(data)).toHaveLength(34);
  for (const [code,r] of Object.entries(data)){
    const row={id:r.service,country_code:code,title:r.title,purpose:'Tourist / Visitor',active:true,public_visible:true,hub_fee_lines:[]};
    const render=(change={},date=r.checked)=>visitorFeeGuide({...row,...change},date);
    expect(render()).toContain('Official source');
    for (const override of [{purpose:'Student'},{public_visible:false},{active:false},{id:'different'},{hub_fee_lines:[{}]},{hub_fee_lines:null}])
      expect(render(override)).toBe('');
    expect(render({},'2027-03-16')).toBe('');
    if(['MX','MY','CN'].includes(code))expect(render({},'2027-01-01')).toBe('');
  }
});

import {feeReview} from '../src/fees.js';
test('CRM review distinguishes missing fees, unpublished fees and expiring waivers',()=>{
  const line={kind:'government',currency:'INR',amount:0,checked_on:'2026-01-01',public_visible:true,status:'verified',source_url:'https://www.gov.uk/'};
  expect(feeReview([])).toBe('missing');
  expect(feeReview([{...line,kind:'courier'}])).toBe('missing');
  expect(feeReview([{...line,status:'archived'}])).toBe('missing');
  for(const change of [{public_visible:false},{amount:null},{status:'draft'},{checked_on:'2027-01-01'}])
    expect(feeReview([{...line,...change}],'2026-01-02')).toBe('review');
  for(const [date,state] of [['2026-03-17','current'],['2026-03-18','soon'],['2026-04-01','soon'],['2026-04-02','review']])
    expect(feeReview([line],date)).toBe(state);
});
