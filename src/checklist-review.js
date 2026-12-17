import { directory, escape as e, safeSource } from './shared.js';
import { loadCatalogue, loadServiceChecklists, researchLinks } from './services.js';
import { suggestedChecklist } from './checklist-drafts.js';

export function proposals(rows, versions) {
  const reserved = new Set(versions.filter(v => v.state !== 'archived').map(v => v.service_id));
  const choices = [];
  for (const { id, country_code, title, purpose, active, public_visible } of rows) {
    if (!active || !public_visible || reserved.has(id) || (country_code === 'AU' && purpose !== 'Student')) continue;
    const suggestion = suggestedChecklist({ country_code, title, purpose });
    if (!suggestion || !safeSource(suggestion.source_url)) continue;
    const country = directory.find(d => d.code === country_code)?.name || country_code;
    const extra = purpose === 'Tourist / Visitor' && title === 'Visitor visa' && researchLinks[country_code];
    choices.push({
      label: country + ' · ' + title,
      sources: [...new Set([suggestion.source_url, extra].filter(url => url && safeSource(url)))],
      payload: { id, country_code, title, purpose, items: suggestion.items, source_url: suggestion.source_url }
    });
  }
  return choices.sort((a,b) => a.label.localeCompare(b.label));
}

function card({ label, sources, payload }, index) {
  return '<details class="panel"><summary><strong>' + e(label) + '</strong> · ' + payload.items.length +
    ' items</summary><ol>' + payload.items.map(item => '<li>' + e(item) + '</li>').join('') +
    '</ol><p>' + sources.map(url => '<a target="_blank" rel="noopener noreferrer" href="' + e(url) +
    '">Check ' + e(new URL(url).hostname) + '</a>').join(' · ') +
    '</p><label><input type="checkbox" value="' + index + '"> I verified the sources and wording for ' +
    e(label) + '.</label></details>';
}

export async function mountReview(root, db, role, notice = '') {
  if (role !== 'super_admin') {
    root.textContent = 'Only the verified owner can review these checklists.';
    return;
  }
  try {
    const rows = await loadCatalogue(db);
    if (!rows?.length) throw new Error('Catalogue unavailable');
    const versions = await loadServiceChecklists(db, rows.map(r => r.id));
    const choices = proposals(rows, versions);
    root.innerHTML = '<h1>Review missing checklists</h1><p role="status">' + e(notice) + '</p>' +
      '<p>' + choices.length + ' proposals available. Open each checklist and check its scope against the linked sources. Existing drafts and published lists stay in the catalogue editor.</p>' +
      '<label class="field">Find a country or service<input type="search"></label>' +
      '<p data-count aria-live="polite"></p><div class="stack" data-cards>' + choices.map(card).join('') + '</div>' +
      '<section class="panel"><h2>Selected for publication</h2><p>Selections stay checked when you filter the list. Leaving this page clears them.</p>' +
      '<ul data-summary></ul><button type="button" class="primary" disabled>Review selection</button></section>';
    const search = root.querySelector('input[type=search]');
    const cards = [...root.querySelectorAll('details')];
    const count = root.querySelector('[data-count]');
    const button = root.querySelector('button');
    const status = root.querySelector('[role=status]');
    let selected = [], confirming = false, saving = false;
    function update() {
      if (saving) return;
      const term = search.value.toLowerCase().trim();
      cards.forEach((el,i) => { el.hidden = !choices[i].label.toLowerCase().includes(term); });
      selected = [...root.querySelectorAll('input:checked')].map(box => choices[Number(box.value)]);
      count.textContent = cards.filter(el => !el.hidden).length + ' shown · ' + selected.length + ' selected';
      root.querySelector('[data-summary]').innerHTML = selected.map(c => '<li>' + e(c.label) + '</li>').join('');
      confirming = false;
      button.textContent = 'Review selection (' + selected.length + ')';
      button.disabled = !selected.length || selected.length > 60;
    }
    root.oninput = update;
    update();
    button.onclick = async () => {
      if (saving || !selected.length) return;
      if (!confirming) {
        confirming = true;
        button.textContent = 'Confirm and publish ' + selected.length + ' to the public website';
        return;
      }
      saving = true;
      button.disabled = true;
      root.querySelectorAll('input').forEach(el => { el.disabled = true; });
      button.textContent = 'Publishing…';
      try {
        const { data, error } = await db.rpc('hub_publish_checked_lists', { p_lists: selected.map(c => c.payload) });
        if (error || data !== selected.length) throw new Error('Check result');
        await mountReview(root, db, role, 'Published ' + data + ' checklists. The remaining proposals are below.');
        root.scrollIntoView();
      } catch {
        button.textContent = 'Publication unconfirmed. Reload before trying again.';
        status.textContent = button.textContent;
      }
    };
  } catch {
    root.textContent = notice + ' Could not load the catalogue. Reload to check its current status.';
  }
}
