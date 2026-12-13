export const STUDENT_PLAN_SESSION_KEY = "shiksha-guide-student-plan-v1";

const VALID_DESTINATIONS = new Set(["ca", "us", "uk", "au", "ie", "de", "sg", "my", "ae", "es", "mt"]);
const VALID_CURRENCIES = new Set(["INR", "USD", "GBP", "CAD", "AUD", "EUR"]);
const BUDGET_FIELDS = ["tuition", "living", "travel", "application", "other"];

export function emptyStudentPlan() {
  return {
    goal: "",
    targetIntake: "",
    currency: "INR",
    budget: Object.fromEntries(BUDGET_FIELDS.map((field) => [field, ""])),
    destinations: [],
    completedGuideIds: [],
  };
}

function normalizeStudentPlan(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return emptyStudentPlan();

  const plan = emptyStudentPlan();
  plan.goal = typeof value.goal === "string" ? value.goal.slice(0, 600) : "";
  plan.targetIntake = typeof value.targetIntake === "string" ? value.targetIntake.slice(0, 7) : "";
  plan.currency = VALID_CURRENCIES.has(value.currency) ? value.currency : "INR";

  if (value.budget && typeof value.budget === "object") {
    for (const field of BUDGET_FIELDS) {
      const amount = String(value.budget[field] ?? "");
      const numericAmount = Number(amount);
      plan.budget[field] = amount !== "" && Number.isFinite(numericAmount) && numericAmount >= 0 ? amount : "";
    }
  }

  if (Array.isArray(value.destinations)) {
    plan.destinations = [...new Set(value.destinations.filter((country) => VALID_DESTINATIONS.has(country)))];
  }

  if (Array.isArray(value.completedGuideIds)) {
    plan.completedGuideIds = [...new Set(value.completedGuideIds.filter((id) => typeof id === "string" && /^[a-z0-9-]{1,120}$/.test(id)))];
  }

  return plan;
}

export function readStudentPlan(storage) {
  if (!storage) return emptyStudentPlan();
  try {
    const raw = storage.getItem(STUDENT_PLAN_SESSION_KEY);
    return raw ? normalizeStudentPlan(JSON.parse(raw)) : emptyStudentPlan();
  } catch {
    return emptyStudentPlan();
  }
}

export function saveStudentPlan(storage, value) {
  const plan = normalizeStudentPlan(value);
  if (!storage) return false;
  try {
    storage.setItem(STUDENT_PLAN_SESSION_KEY, JSON.stringify(plan));
    return true;
  } catch {
    return false;
  }
}

export function toggleGuideCompletion(storage, guideId) {
  if (typeof guideId !== "string" || !/^[a-z0-9-]{1,120}$/.test(guideId)) return null;
  const plan = readStudentPlan(storage);
  const completed = !plan.completedGuideIds.includes(guideId);
  plan.completedGuideIds = completed
    ? [...plan.completedGuideIds, guideId]
    : plan.completedGuideIds.filter((id) => id !== guideId);
  saveStudentPlan(storage, plan);
  return { plan, completed };
}

export function isGuideComplete(storage, guideId) {
  return readStudentPlan(storage).completedGuideIds.includes(guideId);
}
