import {escape as e,safeSource} from './shared.js';

export function interactiveChecklist(version,heading) {
  const source=safeSource(version.source_url);
  return '<div class="sg-documents"><p><strong>'+e(heading)+'</strong></p>'+
    '<small>Use the items that apply to your trip. Ticks last while this list stays open on the page.</small>'+
    version.items.map(item=>'<label><input type="checkbox"><span>'+e(item)+'</span></label>').join('')+
    '<p role="status">0 of '+version.items.length+' reviewed</p>'+
    (source?'<a href="'+e(source)+'" target="_blank" rel="noopener noreferrer">Official checklist source ↗</a>':'')+
    '<p><button type="button" data-print-list>Print or save PDF</button></p></div>';
}

if(typeof document!=='undefined'){
  document.addEventListener('change',event=>{
    const list=event.target.closest('.sg-documents');
    if(list) list.querySelector('[role=status]').textContent=list.querySelectorAll('input:checked').length+' of '+list.querySelectorAll('input').length+' reviewed';
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-print-list]');
    if(!button)return;
    const copy=button.closest('.sg-documents').cloneNode(true);
    copy.classList.add('sg-paper');
    copy.querySelectorAll('button,small').forEach(x=>x.remove());
    copy.querySelectorAll('input').forEach(x=>x.replaceWith(x.checked?'[x] ':'[  ] '));
    const link=copy.querySelector('a');
    if(link)link.textContent=link.href;
    copy.prepend('Shiksha Guide · Indian passport holders');
    document.body.append(copy);
    try {window.print()} finally {copy.remove()}
  });
}
