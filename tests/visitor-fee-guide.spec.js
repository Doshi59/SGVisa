import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {visitorFeeGuide} from '../src/visitor-fee-guide.js';
const data=JSON.parse(readFileSync('src/visitor-fee-guide.json'));
test('route notes respect scope, validity and catalogue priority',()=>{
  expect(Object.keys(data)).toHaveLength(64);
  expect(data.CL.charges).toEqual(["Single entry · USD 42","Multiple entries · USD 76"]);
  for (const [code,r] of Object.entries(data)){
    const row={id:r.service,country_code:code,title:r.title,purpose:'Tourist / Visitor',active:true,public_visible:true,allow_visitor_note:true,hub_fee_lines:[]};
    const render=(change={},date=r.checked)=>visitorFeeGuide({...row,...change},date);
    expect(render()).toContain('Official source');
    for (const override of [{allow_visitor_note:false},{allow_visitor_note:undefined},{purpose:'Student'},{public_visible:false},{active:false},{id:'different'},{hub_fee_lines:[{}]},{hub_fee_lines:null}])
      expect(render(override)).toBe('');
    expect(render({},'2027-03-16')).toBe('');
    if(['MX','MY','CN'].includes(code))expect(render({},'2027-01-01')).toBe('');
  }
});
