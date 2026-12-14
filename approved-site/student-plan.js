import {
  emptyStudentPlan,
  isGuideComplete,
  readStudentPlan,
  saveStudentPlan,
  toggleGuideCompletion,
} from "./student-plan-store.js";

const COUNTRY_NAMES = new Map();
const guides = Array.isArray(window.SG_BLOGS) ? window.SG_BLOGS : [];
const countries = [];
for (const guide of guides) {
  if (!guide || typeof guide.country !== "string" || typeof guide.countryName !== "string") continue;
  COUNTRY_NAMES.set(guide.country, guide.countryName);
}
for (const [code, name] of COUNTRY_NAMES) countries.push({ code, name });
countries.sort((a, b) => a.name.localeCompare(b.name));

const form = document.getElementById("student-plan-form");
const countryOptions = document.getElementById("country-options");
const countryFilter = document.getElementById("guide-country-filter");
const guideSearch = document.getElementById("guide-search");
const guideList = document.getElementById("guide-progress-list");
const status = document.getElementById("plan-status");
const currencyField = document.getElementById("budget-currency");
let plan = emptyStudentPlan();
let page = 1;
let progressCountry = "all";

function sessionStorageOrNull() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

let session = sessionStorageOrNull();
let signedIn = false;
plan = readStudentPlan(session);
progressCountry = plan.destinations[0] || "all";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function announceSaved() {
  const saved = saveStudentPlan(session, plan);
  status.textContent = saved
    ? (signedIn ? "Unsaved changes. Choose Save to my account." : "Saved for this browser session only.")
    : "Session storage is unavailable in this browser. Your plan will not be saved.";
}

function formatMoney(value, currency = plan.currency) {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  } catch {
    return `${currency} ${Math.round(value).toLocaleString("en-IN")}`;
  }
}

function updateBudgetTotal() {
  const total = Object.values(plan.budget).reduce((sum, amount) => sum + (Number(amount) || 0), 0);
  document.getElementById("budget-total").textContent = formatMoney(total);
}

function updateOverallProgress() {
  const relevantGuides = plan.destinations.length
    ? guides.filter((guide) => plan.destinations.includes(guide.country))
    : guides;
  const relevantIds = new Set(relevantGuides.map((guide) => guide.id).filter((id) => typeof id === "string"));
  const completed = plan.completedGuideIds.filter((id) => relevantIds.has(id)).length;
  const total = relevantIds.size;
  const percentage = total ? Math.round((completed / total) * 100) : 0;
  document.getElementById("progress-count").textContent = `${completed} complete`;
  document.getElementById("progress-total").textContent = `of ${total} ${total === 1 ? "guide" : "guides"}`;
  const progress = document.querySelector(".plan-progress .progress");
  progress?.setAttribute("aria-valuenow", String(percentage));
  const bar = document.getElementById("progress-bar");
  if (bar) bar.style.width = `${percentage}%`;
}

function renderCountries() {
  countryOptions.innerHTML = countries.map(({ code, name }) => `
    <label class="country-option"><input type="checkbox" name="destination" value="${escapeHtml(code)}" ${plan.destinations.includes(code) ? "checked" : ""}><span>${escapeHtml(name)}</span></label>
  `).join("");

  const available = plan.destinations.length
    ? countries.filter(({ code }) => plan.destinations.includes(code))
    : countries;
  if (progressCountry !== "all" && !available.some(({ code }) => code === progressCountry)) {
    progressCountry = plan.destinations[0] || "all";
  }
  countryFilter.innerHTML = `<option value="all">All destinations</option>${available.map(({ code, name }) => `<option value="${escapeHtml(code)}">${escapeHtml(name)}</option>`).join("")}`;
  countryFilter.value = progressCountry;
}

function filteredGuides() {
  const query = guideSearch.value.trim().toLowerCase();
  return guides.filter((guide) => {
    if (!guide || typeof guide.id !== "string") return false;
    if (progressCountry !== "all" && guide.country !== progressCountry) return false;
    const haystack = `${guide.title || ""} ${guide.intro || ""} ${guide.category || ""}`.toLowerCase();
    return !query || haystack.includes(query);
  });
}

function renderGuides() {
  const matching = filteredGuides();
  const pages = Math.max(1, Math.ceil(matching.length / 8));
  page = Math.min(Math.max(page, 1), pages);
  const visible = matching.slice((page - 1) * 8, page * 8);
  guideList.innerHTML = visible.length ? visible.map((guide) => {
    const complete = isGuideComplete(session, guide.id);
    return `<div class="guide-progress-item">
      <input type="checkbox" data-guide-id="${escapeHtml(guide.id)}" aria-label="Mark ${escapeHtml(guide.title)} as ${complete ? "unread" : "complete"}" ${complete ? "checked" : ""}>
      <div><a href="blogs/${encodeURIComponent(guide.id)}.html">${escapeHtml(guide.title)}</a><small>${escapeHtml(guide.category || "Study planning")} · ${escapeHtml(guide.countryName || "Study abroad")}</small></div>
    </div>`;
  }).join("") : '<p class="empty-guides">No guides match. Try another search or destination.</p>';
  document.getElementById("guide-page-label").textContent = `Page ${page} of ${pages} · ${matching.length} guides`;
  document.getElementById("guide-previous").disabled = page <= 1;
  document.getElementById("guide-next").disabled = page >= pages;
  updateOverallProgress();
}

function fillFields() {
  form.elements.namedItem("goal").value = plan.goal;
  form.elements.namedItem("targetIntake").value = plan.targetIntake;
  currencyField.value = plan.currency;
  for (const [field, amount] of Object.entries(plan.budget)) {
    const input = document.getElementById(`budget-${field}`);
    if (input) input.value = amount;
  }
  renderCountries();
  updateBudgetTotal();
  renderGuides();
}

form.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
  if (target.name === "goal" || target.name === "targetIntake") plan[target.name] = target.value;
  else if (Object.hasOwn(plan.budget, target.name)) plan.budget[target.name] = target.value;
  announceSaved();
  updateBudgetTotal();
});

form.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
  if (target.name === "destination") {
    plan.destinations = [...countryOptions.querySelectorAll('input[name="destination"]:checked')].map((input) => input.value);
    renderCountries();
    renderGuides();
  } else if (target === currencyField) {
    plan.currency = target.value;
    updateBudgetTotal();
  }
  announceSaved();
});

countryFilter.addEventListener("change", () => {
  progressCountry = countryFilter.value;
  page = 1;
  renderGuides();
});

guideSearch.addEventListener("input", () => {
  page = 1;
  renderGuides();
});

guideList.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.matches("[data-guide-id]")) return;
  const updated = toggleGuideCompletion(session, target.dataset.guideId);
  if (!updated) return;
  plan = updated.plan;
  announceSaved();
  renderGuides();
});

document.getElementById("guide-previous").addEventListener("click", () => {
  page -= 1;
  renderGuides();
});
document.getElementById("guide-next").addEventListener("click", () => {
  page += 1;
  renderGuides();
});

document.getElementById("clear-plan").addEventListener("click", () => {
  plan = emptyStudentPlan();
  progressCountry = "all";
  page = 1;
  fillFields();
  announceSaved();
  status.textContent = signedIn ? "Form cleared. Save to replace your account plan." : "This session’s plan has been cleared.";
});

fillFields();
if (!session) status.textContent = "Session storage is unavailable in this browser. Your plan will not be saved.";

// The planner module runs before the catalogue module, which supplies the shared client.
window.addEventListener('sg-plan-ready', async ({detail:db}) => {
  const controls = document.getElementById('plan-account');
  const {data:{session:auth}} = await db.auth.getSession();
  if (!auth) return;
  const user = auth.user.id;
  signedIn = true;
  db.auth.onAuthStateChange((event,current) => {
    if (current?.user.id !== user) location.reload();
  });
  // Keep account content out of shared guest storage, including after logout.
  let draft;
  session = {getItem:()=>draft, setItem:(_,value)=>{draft=value;}};
  saveStudentPlan(session,plan);
  let revision = 0;
  controls.innerHTML = '<button type="button" class="btn" disabled>Save to my account</button>';
  const save = controls.querySelector('button');
  status.textContent = 'Loading your account plan…';
  const initial = draft;
  try {
    const {data,error} = await db.from('hub_study_plans').select('plan,revision').eq('user_id',user).maybeSingle();
    if (error) throw error;
    if (data) {
      if (initial !== draft) {
        status.textContent = 'You edited while loading. Reload to open the saved plan before making changes.';
        return;
      }
      revision = data.revision;
      saveStudentPlan(session,data.plan);
      plan = readStudentPlan(session);
      progressCountry = plan.destinations[0] || 'all';
      fillFields();
      status.textContent = 'Opened your saved account plan.';
    } else status.textContent = 'Choose Save to my account to keep this plan on your other devices.';
    save.disabled = false;
  } catch {
    status.textContent = 'Unable to load the account plan. Reload before saving.';
    return;
  }
  save.onclick = async () => {
    save.disabled = true;
    const snapshot = draft;
    try {
      const table = db.from('hub_study_plans');
      const content = JSON.parse(snapshot);
      const query = revision ? table.update({plan:content,revision:revision+1}).eq('user_id',user).eq('revision',revision)
        : table.insert({user_id:user,plan:content});
      const {data,error} = await query.select('revision').maybeSingle();
      if (error && error.code !== '23505') throw error;
      if (!data) {
        status.textContent = 'Another device saved a newer plan. Copy your changes and reload before editing.';
        return;
      }
      revision = data.revision;
      status.textContent = snapshot === draft ? 'Saved to your account.' : 'You have newer edits. Save again.';
    } catch { status.textContent = 'Could not save. Check your connection and try again.'; }
    save.disabled = false;
  };
},{once:true});
window.addEventListener('pageshow',event=>{ if(event.persisted) location.reload(); });
