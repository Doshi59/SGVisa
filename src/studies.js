import studies from './study-data.json' with { type: 'json' };
import { escape as e } from './shared.js';

export const supportsStudy = code => Object.hasOwn(studies,code);
export function studyGuide(code) {
  const s = studies[code];
  if (!s) return '';
  const fields = {tests:'Entry requirements and tests',tuition:'Tuition examples',funds:'Proof of funds',
    health:'Insurance and health checks',work:'Study and work conditions',timing:'Application timing'};
  return '<section class="panel study-route"><h2>'+e(s.name)+' · '+e(s.route)+'</h2>'+
    '<p>For Indian passport holders. Start with your course offer and check the instructions for your place of residence.</p>'+
    '<h3>How to apply</h3><ol>'+s.steps.map(x=>'<li>'+e(x)+'</li>').join('')+'</ol>'+
    Object.entries(fields).map(([key,label])=>'<h3>'+label+'</h3><p>'+e(s[key])+'</p>').join('')+
    '<p>Tuition varies by course and intake. Budget separately for living costs, tests, translations and travel. Check your permit before working.</p>'+
    '<details><summary>Government and university sources</summary><ul>'+
    s.sources.map(url=>'<li><a href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(new URL(url).hostname)+' · '+e(decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop()||'Overview').replace(/[-_]/g,' '))+'</a></li>').join('')+
    '</ul></details></section>';
}
