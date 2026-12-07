/*
  APP SCREENS
  ===========
  Draws the five places (Home, Log, Progress, Learn, Me), saves logs on this
  phone, and asks engine.js what each log counts toward.
  It contains no NARM rules of its own: those live in rules.js.
*/

const STORAGE_KEY = "pep-tracker:v1:experiences";   // kept so earlier logs are not lost
const SETTINGS_KEY = "mwa:v1:settings";
const R = PEP_RULES;
const E = PEPEngine;

// ---------- Saving on this phone ----------
function loadLogs() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; } }
function saveLogs(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
function loadSettings() { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch { return {}; } }
function saveSettings(s) { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); }
const PRECEPTORS_KEY = "mwa:v1:preceptors";
function loadPreceptors() { try { return JSON.parse(localStorage.getItem(PRECEPTORS_KEY)) || []; } catch { return []; } }
function savePreceptors(list) { localStorage.setItem(PRECEPTORS_KEY, JSON.stringify(list)); }
function engineOptions() {
  const s = loadSettings();
  // Only preceptors the student confirmed as registered carry a registration date into the checks
  const preceptors = loadPreceptors().map(p => ({ id: p.id, registeredSince: p.verifiedRegistered ? p.registeredSince : null }));
  return { plannedSubmissionDate: s.plannedSubmissionDate || undefined, preceptors };
}

// ---------- Helpers ----------
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function today() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function addMonths(dateStr, n) { const d = new Date(dateStr + "T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); }
function addYears(dateStr, n) { return addMonths(dateStr, n * 12); }
function newId() { return crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(); }
function labelOf(group, value) { return ((R.options[group] || []).find(o => o.value === value) || {}).label || value || ""; }
function block(cls, title, text) {
  return `<div class="result ${cls}"><strong>${esc(title)}</strong>${text ? `<p>${esc(text)}</p>` : ""}</div>`;
}
const view = document.getElementById("view");

// ---------- What each kind of log asks ----------
// show(values) decides whether a question appears, based on earlier answers.
const yesNo = [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }];
const supervisedRoles = R.options.role.filter(o => o.value !== "observer");

const KINDS = {
  birth: {
    title: "Birth", icon: "●",
    fields: [
      { name: "date", type: "date", label: "Date of birth" },
      { name: "clientCode", type: "code", label: "Client code" },
      { name: "role", type: "radio", label: "Your role", options: R.options.role },
      { name: "preceptorId", type: "preceptor", label: "Preceptor", optional: true, show: v => v.role === "assistant" || v.role === "primary" },
      { name: "caughtBy", type: "radio", label: "Who caught the baby?", options: R.options.caughtBy, show: v => v.role === "primary" },
      { name: "intendedSetting", type: "radio", label: "Where was the birth planned?", options: R.options.intendedSetting },
      { name: "gaveBirthWhereIntended", type: "radio", row: true, label: "Gave birth where intended?", options: yesNo },
      { name: "actualSetting", type: "radio", label: "Where was the baby born?", options: R.options.actualSetting, show: v => v.gaveBirthWhereIntended === "no" },
      { name: "transferWho", type: "radio", row: true, label: "Transfer", options: R.options.transferWho, show: v => v.gaveBirthWhereIntended === "no" },
      { name: "transferReturned", type: "radio", row: true, label: "Returned to care?", options: yesNo, optional: true,
        show: v => v.gaveBirthWhereIntended === "no" && v.transferWho && v.transferWho !== "none" },
      { name: "transferRole", type: "radio", label: "Your role in the transfer", options: R.options.transferRole, optional: true,
        show: v => v.gaveBirthWhereIntended === "no" && v.transferWho && v.transferWho !== "none" },
      { name: "country", type: "select", label: "Where was the birth?", options: R.options.country },
      { name: "extras", type: "toggles", label: "Anything else?", options: [
        { value: "multiples", label: "Twins (or more)" },
        { value: "bornBeforeArrival", label: "Baby was born before I arrived" },
        { value: "clientIsStudentOrPreceptor", label: "The client is me or my preceptor" }] }
    ]
  },
  prenatal: {
    title: "Prenatal", icon: "◐",
    fields: [
      { name: "date", type: "date", label: "Date of visit" },
      { name: "clientCode", type: "code", label: "Client code" },
      { name: "role", type: "radio", label: "Your role", options: supervisedRoles },
      { name: "preceptorId", type: "preceptor", label: "Preceptor", optional: true, show: v => v.role === "assistant" || v.role === "primary" },
      { name: "prenatalType", type: "radio", row: true, label: "Type of visit", options: R.options.prenatalType },
      { name: "gestationalWeeks", type: "number", label: "Weeks of pregnancy", min: 1, max: 45,
        hint: "Used for Continuity of Care (prenatals across 2 trimesters)" }
    ]
  },
  "newborn-exam": {
    title: "Newborn exam", icon: "◌",
    fields: [
      { name: "date", type: "date", label: "Date of exam" },
      { name: "clientCode", type: "code", label: "Client code" },
      { name: "role", type: "radio", label: "Your role", options: supervisedRoles },
      { name: "preceptorId", type: "preceptor", label: "Preceptor", optional: true, show: v => v.role === "assistant" || v.role === "primary" },
      { name: "hoursAfterBirth", type: "number", label: "Hours after birth", min: 0, max: 200, hint: "A complete exam within 12 hours of birth counts" }
    ]
  },
  postpartum: {
    title: "Postpartum", icon: "◑",
    fields: [
      { name: "date", type: "date", label: "Date of visit" },
      { name: "clientCode", type: "code", label: "Client code" },
      { name: "role", type: "radio", label: "Your role", options: supervisedRoles },
      { name: "preceptorId", type: "preceptor", label: "Preceptor", optional: true, show: v => v.role === "assistant" || v.role === "primary" },
      { name: "within24Hours", type: "radio", row: true, label: "Was this visit 24 hours or less after birth?", options: yesNo },
      { name: "daysAfterBirth", type: "number", label: "Days after birth", min: 1, max: 365,
        show: v => v.within24Hours === "no", hint: "Counts from more than 24 hours up to 6 weeks (42 days)" }
    ]
  }
};

// ---------- Navigation ----------
let logState = { step: "list" };   // list | choose | form | result
let meState = { step: "home" };    // home | preceptor
function route() {
  const tab = (location.hash || "#home").slice(1);
  document.querySelectorAll("nav.tabs a").forEach(a => {
    if (a.getAttribute("href") === "#" + tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  ({ home: renderHome, log: renderLog, progress: renderProgress, learn: renderLearn, me: renderMe }[tab] || renderHome)();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => { logState = { step: "list" }; meState = { step: "home" }; route(); });
// Tapping the tab you are already on goes back to its start
document.querySelectorAll("nav.tabs a").forEach(a => a.addEventListener("click", e => {
  if (a.getAttribute("href") === (location.hash || "#home")) { e.preventDefault(); logState = { step: "list" }; meState = { step: "home" }; route(); }
}));

const disclaimer = () => `<footer>${esc(R.disclaimer)} Rules last checked: ${esc(R.verifiedOn)}.</footer>`;

// ---------- HOME ----------
const PHASE_ORDER = {
  1: ["p1-births", "p1-planned-hospital"],
  2: ["p2-births", "p2-prenatals", "p2-initial-prenatals", "p2-newborn-exams", "p2-postpartums"],
  3: ["p3-births", "p3-prenatals", "p3-initial-prenatals", "p3-newborn-exams", "p3-postpartums",
      "p3-prenatal-before-labor", "p3-coc", "p3-community", "p3-recent"]
};
const NEXT_STEP_TEXT = {
  "births": "Log your next birth", "planned-hospital": "Plan to attend a planned hospital birth",
  "prenatals": "Log your next prenatal", "initial-prenatals": "Log an initial prenatal exam",
  "newborn-exams": "Log your next newborn exam", "postpartums": "Log your next postpartum visit",
  "prenatal-before-labor": "Do a Primary prenatal before the birth", "coc": "Follow a client with full Continuity of Care",
  "community": "Attend a Primary birth at home or a birth center", "recent": "Keep your Primary births recent"
};

function renderHome() {
  const list = loadLogs();
  const s = E.summarize(list, engineOptions());
  const reqs = Object.fromEntries(s.requirements.map(r => [r.id, r]));

  // Things that need attention, newest first
  const attention = [];
  for (const [rec, r] of s.results) {
    const where = `${rec.date} · ${E.normalise(rec.clientCode)} · ${KINDS[rec.kind] ? KINDS[rec.kind].title : rec.kind}`;
    [...r.blockers, ...r.warnings].forEach(m => attention.push({ date: rec.date, cls: r.blockers.length ? "no" : "check", text: m, where }));
    r.checks.forEach(m => attention.push({ date: rec.date, cls: "check", text: m, where }));
  }
  attention.sort((a, b) => b.date.localeCompare(a.date));
  // (Clinical span messages show on Progress, not here: early on every student is "under 2 years".)

  // Next step: first unmet requirement in the furthest phase she has logged
  const phaseOf = { observer: 1, assistant: 2, primary: 3 };
  const phase = Math.max(0, ...list.map(r => phaseOf[r.role] || 0));
  let next = null;
  if (phase) {
    const id = PHASE_ORDER[phase].find(id => (s.progress[id] || 0) < reqs[id].target);
    if (id) next = { req: reqs[id], have: s.progress[id] || 0, text: NEXT_STEP_TEXT[id.replace(/^p\d-/, "")] || "Keep logging" };
  }

  let html = `<h1>Midwifery Wisdom App</h1>`;
  if (!list.length) {
    html += `<div class="card stack"><h2>Welcome</h2><p>Log each clinical experience as it happens. The app shows what it counts toward and warns you about NARM rule mistakes.</p>
      <a class="btn primary" href="#log">Log your first experience</a></div>`;
  } else {
    const snoozed = (loadSettings().attentionHiddenUntil || 0) > Date.now();
    if (attention.length && !snoozed) {
      const [first, ...rest] = attention;
      html += `<div class="card swipe" id="attention"><h2>Needs your attention</h2>${block(first.cls, first.where, first.text)}
        ${rest.length ? `<details><summary>${rest.length} more</summary>${rest.map(a => block(a.cls, a.where, a.text)).join("")}</details>` : ""}
        <p class="muted swipe-hint">‹ Swipe left to hide for 24 hours</p></div>`;
    }
    html += `<div class="card stack"><h2>Next step</h2>`;
    if (next) html += `<p><strong>${esc(next.text)}.</strong><br><span class="muted">${esc(next.req.label)}: ${next.have} of ${next.req.target}</span></p>`;
    else html += `<p>Everything in Phase ${phase} is complete in your logs. Check Progress for the next phase.</p>`;
    html += `<a class="btn primary" href="#log">Log an experience</a></div>`;
    html += `<p class="muted">${list.length} experience${list.length === 1 ? "" : "s"} logged on this phone.</p>`;
  }
  view.innerHTML = html + disclaimer();
  const card = document.getElementById("attention");
  if (card) enableSwipeToHide(card);
}

// Swipe the "Needs your attention" card left to hide it for 24 hours.
const HIDE_FOR_MS = 24 * 60 * 60 * 1000;
function enableSwipeToHide(card) {
  let startX = null, startY = null, dx = 0, swiping = false;
  card.addEventListener("pointerdown", e => { startX = e.clientX; startY = e.clientY; dx = 0; swiping = false; });
  card.addEventListener("pointermove", e => {
    if (startX === null) return;
    dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!swiping && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { swiping = true; card.setPointerCapture(e.pointerId); }
    if (swiping) { card.style.transition = "none"; card.style.transform = `translateX(${Math.min(0, dx)}px)`; card.style.opacity = String(1 + Math.min(0, dx) / 400); }
  });
  const end = () => {
    if (startX === null) return;
    startX = null;
    card.style.transition = "transform .25s ease, opacity .25s ease";
    if (swiping && dx < -card.offsetWidth * 0.3) {
      card.style.transform = "translateX(-110%)"; card.style.opacity = "0";
      const st = loadSettings(); st.attentionHiddenUntil = Date.now() + HIDE_FOR_MS; saveSettings(st);
      setTimeout(() => card.remove(), 250);
    } else { card.style.transform = ""; card.style.opacity = ""; }
  };
  card.addEventListener("pointerup", end);
  card.addEventListener("pointercancel", end);
}

// ---------- LOG ----------
function renderLog() {
  if (logState.step === "choose") return renderChoose();
  if (logState.step === "form") return renderForm(logState.kind, logState.editing);
  if (logState.step === "result") return renderResult();

  const list = loadLogs().slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  let html = `<h1>Log</h1><button class="primary" id="new-log">＋ Log an experience</button>
    <div class="card" style="margin-top:16px"><h2>Your logs</h2>`;
  if (!list.length) html += `<p class="muted">Nothing logged yet.</p>`;
  html += list.map(r => `
    <div class="log-item">
      <button class="log-open" data-edit="${esc(r.id)}"><strong>${esc(KINDS[r.kind] ? KINDS[r.kind].title : r.kind)} · ${esc(r.clientCode)}</strong><br>
        <span class="muted">${esc(r.date)} · ${esc(labelOf("role", r.role))}</span> <span class="edit-mark">Edit ›</span></button>
      <button class="ghost small" data-delete="${esc(r.id)}">Delete</button>
    </div>`).join("");
  html += `<p class="muted">Saved only on this phone, in this browser.</p></div>`;
  view.innerHTML = html + disclaimer();

  document.getElementById("new-log").onclick = () => { logState = { step: "choose" }; renderLog(); };
  view.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => {
    const rec = loadLogs().find(r => r.id === b.dataset.edit);
    if (rec && KINDS[rec.kind]) { logState = { step: "form", kind: rec.kind, editing: rec }; renderLog(); }
  });
  view.querySelectorAll("[data-delete]").forEach(b => b.onclick = () => {
    if (!confirm("Delete this log from this phone?")) return;
    saveLogs(loadLogs().filter(r => r.id !== b.dataset.delete));
    renderLog();
  });
}

function renderChoose() {
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>What are you logging?</h1>
    <div class="big-choice">${Object.entries(KINDS).map(([k, d]) =>
      `<button data-kind="${k}">${d.icon}<br>${esc(d.title)}</button>`).join("")}</div>`;
  document.getElementById("back").onclick = () => { logState = { step: "list" }; renderLog(); };
  view.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => { logState = { step: "form", kind: b.dataset.kind }; renderLog(); });
}

function fieldHtml(f) {
  const opt = o => `${esc(o.label)}${o.hint ? `<br><span class="hint">${esc(o.hint)}</span>` : ""}`;
  let inner = "";
  if (f.type === "date") inner = `<input type="date" name="date" max="${today()}" value="${today()}">`;
  if (f.type === "code") inner = `<input type="text" name="clientCode" list="codes" autocomplete="off" autocapitalize="characters">
      <datalist id="codes">${[...new Set(loadLogs().map(r => E.normalise(r.clientCode)))].map(c => `<option value="${esc(c)}">`).join("")}</datalist>`;
  if (f.type === "number") inner = `<input type="number" inputmode="numeric" name="${f.name}" min="${f.min}" max="${f.max}">`;
  if (f.type === "preceptor") {
    const ps = loadPreceptors();
    inner = ps.length
      ? `<select name="preceptorId"><option value="">Not listed yet</option>${ps.map(p => `<option value="${esc(p.id)}">${esc(p.name)}${p.credentialType ? ` (${esc(p.credentialType)})` : ""}</option>`).join("")}</select>`
      : `<p class="muted">Add your preceptors in Me to link them to your logs.</p>`;
  }
  if (f.type === "select") inner = `<select name="${f.name}">${f.options.map(o => `<option value="${o.value}">${esc(o.label)}</option>`).join("")}</select>`;
  if (f.type === "radio") inner = `<div class="chips${f.row ? " row" : ""}">${f.options.map(o =>
    `<label><input type="radio" name="${f.name}" value="${o.value}"><span>${opt(o)}</span></label>`).join("")}</div>`;
  if (f.type === "toggles") inner = f.options.map(o =>
    `<label class="toggle"><input type="checkbox" name="${o.value}"><span>${esc(o.label)}</span></label>`).join("");
  const hint = f.type === "code" ? "Use the code only. Never a name." : f.hint;
  const head = ["radio", "toggles"].includes(f.type)
    ? `<legend>${esc(f.label)}${hint ? ` <span class="hint">${esc(hint)}</span>` : ""}</legend>`
    : `<label class="q">${esc(f.label)}${hint ? ` <span class="hint">${esc(hint)}</span>` : ""}</label>`;
  return `<fieldset data-field="${f.name}">${head}${inner}</fieldset>`;
}

function formValues(form) {
  const v = {};
  new FormData(form).forEach((val, key) => { v[key] = val; });
  form.querySelectorAll("input[type=checkbox]").forEach(c => { v[c.name] = c.checked; });
  return v;
}

// Turn a saved log back into form answers, so it can be edited.
function recordToValues(rec) {
  const yn = b => b === true ? "yes" : b === false ? "no" : undefined;
  const v = { ...rec };
  if (rec.kind === "birth") {
    v.gaveBirthWhereIntended = rec.intendedSetting ? yn(rec.gaveBirthWhereIntended) : undefined;
    if (rec.transfer) { v.transferWho = rec.transfer.who; v.transferReturned = yn(rec.transfer.returnedToCare); v.transferRole = rec.transfer.studentRole; }
  }
  if (rec.kind === "postpartum") v.within24Hours = yn(rec.within24Hours);
  return v;
}

function renderForm(kind, editing) {
  const def = KINDS[kind];
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${editing ? "Edit" : "Log"} a ${esc(def.title.toLowerCase())}</h1>
    <form class="card" id="log-form" novalidate><p class="error" id="form-error" hidden></p>
    ${def.fields.map(fieldHtml).join("")}<button type="submit" class="primary">Save</button></form>`;
  const form = document.getElementById("log-form");
  const refresh = () => {
    const v = formValues(form);
    def.fields.forEach(f => { form.querySelector(`[data-field="${f.name}"]`).hidden = f.show ? !f.show(v) : false; });
  };
  if (editing) {
    const v = recordToValues(editing);
    form.querySelectorAll("input, select").forEach(el => {
      const val = v[el.name];
      if (val === undefined || val === null) return;
      if (el.type === "radio") el.checked = String(val) === el.value;
      else if (el.type === "checkbox") el.checked = !!val;
      else el.value = val;
    });
  }
  form.addEventListener("change", refresh);
  refresh();
  document.getElementById("back").onclick = () => { logState = { step: editing ? "list" : "choose" }; renderLog(); };

  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = formValues(form);
    const visible = def.fields.filter(f => !f.show || f.show(v));
    const missing = visible.filter(f => !f.optional && f.type !== "toggles" && (v[f.name] === undefined || String(v[f.name]).trim() === ""))
      .map(f => f.label.toLowerCase().replace(/\?$/, ""));
    if (v.date > today()) missing.push("a date that is not in the future");
    visible.filter(f => f.type === "number" && v[f.name] !== "" && v[f.name] !== undefined).forEach(f => {
      const n = Number(v[f.name]);
      if (!(n >= f.min && n <= f.max)) missing.push(`${f.label.toLowerCase()} between ${f.min} and ${f.max}`);
    });
    const err = document.getElementById("form-error");
    if (missing.length) {
      err.textContent = "Please add: " + missing.join(", ") + ".";
      err.hidden = false; err.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const record = buildRecord(kind, v, visible);
    const list = loadLogs();
    if (editing) {
      // Keep the same log (same id and created date); note when it was changed
      Object.assign(record, { id: editing.id, createdAt: editing.createdAt, updatedAt: new Date().toISOString() });
      const i = list.findIndex(r => r.id === editing.id);
      if (i >= 0) list[i] = record; else list.push(record);
    } else list.push(record);
    saveLogs(list);
    logState = { step: "result", record };
    renderLog();
  });
}

// Turn form answers into a saved log. Codes only, never names.
function buildRecord(kind, v, visible) {
  const shown = name => visible.some(f => f.name === name);
  const num = name => (shown(name) && v[name] !== "" && v[name] !== undefined) ? Number(v[name]) : null;
  const yes = name => (shown(name) && v[name]) ? v[name] === "yes" : null;   // skipped = not answered
  const base = { id: newId(), kind, date: v.date, clientCode: E.normalise(v.clientCode), role: v.role,
    preceptorId: shown("preceptorId") ? (v.preceptorId || null) : null, rulesVersion: R.version, createdAt: new Date().toISOString() };
  if (kind === "birth") return { ...base,
    caughtBy: shown("caughtBy") ? v.caughtBy : null,
    intendedSetting: v.intendedSetting,
    gaveBirthWhereIntended: v.gaveBirthWhereIntended === "yes",
    actualSetting: shown("actualSetting") ? v.actualSetting : v.intendedSetting,
    transfer: shown("transferWho") ? { who: v.transferWho, returnedToCare: yes("transferReturned"), studentRole: shown("transferRole") ? (v.transferRole || null) : null } : null,
    country: v.country, multiples: !!v.multiples, bornBeforeArrival: !!v.bornBeforeArrival,
    clientIsStudentOrPreceptor: !!v.clientIsStudentOrPreceptor };
  if (kind === "prenatal") return { ...base, prenatalType: v.prenatalType, gestationalWeeks: num("gestationalWeeks") };
  if (kind === "newborn-exam") return { ...base, hoursAfterBirth: num("hoursAfterBirth") };
  if (kind === "postpartum") return { ...base, within24Hours: v.within24Hours === "yes", daysAfterBirth: num("daysAfterBirth") };
  return base;
}

function renderResult() {
  const list = loadLogs();
  const rec = list.find(r => r.id === logState.record.id) || logState.record;
  const s = E.summarize(list, engineOptions());
  const r = s.results.get(rec);
  let html = `<h1>What this counts toward</h1><div class="card">
    <p class="muted">${esc(KINDS[rec.kind].title)} · ${esc(rec.date)} · ${esc(rec.clientCode)} · ${esc(labelOf("role", rec.role))}</p>`;
  if (r.roleChange) html += block("info", "Counted as Assistant", r.roleChange);
  r.notes.forEach(m => html += block("info", "Note", m));
  if (r.blockers.length) { html += `<div class="group-title">Does not count</div>`; r.blockers.forEach(m => html += block("no", "✗ Does not count", m)); }
  if (r.counts.length) {
    html += `<div class="group-title">Counts toward</div>`;
    r.counts.forEach(({ req, note }) => html += block("yes", `✓ ${req.label}`, `${s.progress[req.id] || 0} of ${req.target} logged. ${note}`.trim()));
  }
  if (r.checks.length) { html += `<div class="group-title">Check with your preceptor</div>`; r.checks.forEach(m => html += block("check", "? Needs checking", m)); }
  if (r.warnings.length) { html += `<div class="group-title">Watch out</div>`; r.warnings.forEach(m => html += block("check", "! Watch out", m)); }
  if (r.later.length) { html += `<div class="group-title">May also count later</div>`; r.later.forEach(m => html += block("info", "Once more is logged", m)); }
  html += `<div class="stack" style="margin-top:16px"><button class="primary" id="again">Log another</button>
    <button class="ghost" id="done" style="width:100%">Done</button></div></div>`;
  view.innerHTML = html + disclaimer();
  document.getElementById("again").onclick = () => { logState = { step: "choose" }; renderLog(); };
  document.getElementById("done").onclick = () => { logState = { step: "list" }; renderLog(); };
}

// ---------- PROGRESS ----------
const PROGRESS_GROUPS = [
  { title: "Phase 1 · Observer", ids: [["p1-births"], ["p1-planned-hospital", "sub"]] },
  { title: "Phase 2 · Assistant", ids: [["p2-births"], ["p2-prenatals"], ["p2-initial-prenatals", "sub"], ["p2-newborn-exams"], ["p2-postpartums"]] },
  { title: "Phase 3 · Primary", ids: [["p3-births"], ["p3-prenatal-before-labor", "sub"], ["p3-coc", "sub"], ["p3-community", "sub"], ["p3-recent", "sub"],
      ["p3-prenatals"], ["p3-initial-prenatals", "sub"], ["p3-newborn-exams"], ["p3-postpartums"]], phase3: true },
  { title: "Phase 4 · Primary", ids: [["p4-births"]] },
  { title: "Across all phases", ids: [["home-births"]], span: true }
];

function renderProgress() {
  const settings = loadSettings();
  const list = loadLogs();
  const s = E.summarize(list, engineOptions());
  const reqs = Object.fromEntries(s.requirements.map(r => [r.id, r]));
  const bar = ([id, sub]) => {
    const req = reqs[id], have = s.progress[id] || 0, done = have >= req.target;
    const pct = Math.min(100, Math.round(have / req.target * 100));
    return `<div class="bar-row${sub ? " sub" : ""}${done ? " done" : ""}">
      <div class="bar-label"><span>${esc(req.label)}</span><span>${done ? `<span class="done-mark">✓</span> ` : ""}${have} of ${req.target}</span></div>
      <div class="bar"><div style="width:${pct}%"></div></div></div>`;
  };

  // Primary births that will pass 3 years within the next 6 months
  const recentReq = reqs["p3-recent"];
  const soon = addMonths(today(), 6);
  const expiring = [...s.results.entries()].filter(([rec, r]) =>
    r.counts.some(c => c.req.id === "p3-recent") && addYears(rec.date, recentReq.withinYears) <= soon).length;

  let html = `<h1>Progress</h1>`;
  for (const g of PROGRESS_GROUPS) {
    html += `<div class="card"><h2>${esc(g.title)}</h2>${g.ids.map(bar).join("")}`;
    if (g.phase3) {
      html += `<h3>Planned Phase 3 submission</h3>
        <input type="date" id="submission" value="${esc(settings.plannedSubmissionDate || "")}">
        <p class="muted">Used for "within 3 years". Leave empty to use today.</p>`;
      if (expiring) html += block("check", "Expiring soon", `${expiring} of your recent Primary birth${expiring === 1 ? "" : "s"} will pass 3 years old within 6 months.`);
    }
    if (g.span) {
      const sp = s.span;
      html += `<h3>Clinical span (Phases 1 to 3)</h3>`;
      html += sp.earliest ? `<p>${esc(sp.earliest)} to ${esc(sp.latest)}: ${sp.years.toFixed(1)} years. <span class="muted">Needs 2 to 10 years.</span></p>`
        : `<p class="muted">Nothing logged yet.</p>`;
      sp.messages.forEach(m => html += block("check", "Watch out", m));
    }
    html += `</div>`;
  }
  view.innerHTML = html + disclaimer();
  const sub = document.getElementById("submission");
  sub.onchange = () => { const st = loadSettings(); st.plannedSubmissionDate = sub.value || null; saveSettings(st); renderProgress(); };
}

// ---------- LEARN and ME (coming next) ----------
function renderLearn() {
  view.innerHTML = `<h1>Learn</h1><div class="card"><p>Study tied to what you log, and Bedside Tools, will live here.</p></div>` + disclaimer();
}
function renderMe() {
  if (meState.step === "preceptor") return renderPreceptorForm(meState.editing);
  const ps = loadPreceptors();
  const logs = loadLogs();
  let html = `<h1>Me</h1><div class="card"><h2>Preceptors</h2>`;
  if (!ps.length) html += `<p class="muted">No preceptors added yet.</p>`;
  html += ps.map(p => {
    const n = logs.filter(r => r.preceptorId === p.id).length;
    const status = p.verifiedRegistered && p.registeredSince
      ? `<span style="color:var(--yes)">✓ Registered since ${esc(p.registeredSince)}</span>`
      : `<span style="color:var(--check)">! Registration not confirmed</span>`;
    return `<div class="log-item"><button class="log-open" data-preceptor="${esc(p.id)}">
      <strong>${esc(p.name)}</strong>${p.credentialType ? ` · ${esc(labelOf("credentialType", p.credentialType))}` : ""}<br>
      <span class="muted">${status} · ${n} log${n === 1 ? "" : "s"}</span> <span class="edit-mark">Edit ›</span></button></div>`;
  }).join("");
  html += `<button class="primary" id="add-preceptor" style="margin-top:12px">＋ Add a preceptor</button></div>
    <div class="card"><p class="muted">Certifications, documents, deadlines and settings will live here too.</p></div>`;
  view.innerHTML = html + disclaimer();
  document.getElementById("add-preceptor").onclick = () => { meState = { step: "preceptor" }; renderMe(); };
  view.querySelectorAll("[data-preceptor]").forEach(b => b.onclick = () => {
    meState = { step: "preceptor", editing: loadPreceptors().find(p => p.id === b.dataset.preceptor) }; renderMe();
  });
}

function renderPreceptorForm(editing) {
  const P = R.preceptorRegistration;
  const p = editing || {};
  const radios = R.options.credentialType.map(o =>
    `<label><input type="radio" name="credentialType" value="${o.value}" ${p.credentialType === o.value ? "checked" : ""}><span>${esc(o.label)}</span></label>`).join("");
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${editing ? "Edit" : "Add a"} preceptor</h1>
    <form class="card" id="p-form" novalidate><p class="error" id="form-error" hidden></p>
      <fieldset><label class="q">Name</label><input type="text" name="name" autocomplete="off" value="${esc(p.name)}"></fieldset>
      <fieldset><legend>Credential</legend><div class="chips">${radios}</div></fieldset>
      <fieldset><label class="q">Credential number <span class="hint">Optional</span></label>
        <input type="text" name="credentialNumber" autocomplete="off" value="${esc(p.credentialNumber)}"></fieldset>
      <fieldset><a class="btn ghost" style="width:100%" href="${esc(P.credentialDirectoryUrl)}" target="_blank" rel="noopener">Check her CPM credential on NARM's site ↗</a>
        <p class="muted">${esc(P.credentialDirectoryNote)}</p></fieldset>
      <fieldset><legend>NARM Registered Preceptor</legend>
        ${block("info", "Before you log with her", P.reminder)}
        <label class="toggle"><input type="checkbox" name="verifiedRegistered" ${p.verifiedRegistered ? "checked" : ""}>
          <span>I verified she is a NARM Registered Preceptor</span></label></fieldset>
      <div id="reg-dates">
        <fieldset><label class="q">Date her registration began</label><input type="date" name="registeredSince" max="${today()}" value="${esc(p.registeredSince)}"></fieldset>
        <fieldset><label class="q">Date I checked</label><input type="date" name="checkedOn" max="${today()}" value="${esc(p.checkedOn || today())}"></fieldset>
      </div>
      <button type="submit" class="primary">Save</button>
      ${editing ? `<button type="button" class="ghost" id="delete" style="width:100%;margin-top:10px">Delete preceptor</button>` : ""}
    </form>`;
  const form = document.getElementById("p-form");
  const refresh = () => { document.getElementById("reg-dates").hidden = !form.verifiedRegistered.checked; };
  form.addEventListener("change", refresh); refresh();
  document.getElementById("back").onclick = () => { meState = { step: "home" }; renderMe(); };

  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = form.name.value.trim();
    const verified = form.verifiedRegistered.checked;
    const missing = [];
    if (!name) missing.push("her name");
    if (verified && !form.registeredSince.value) missing.push("the date her registration began");
    if (verified && !form.checkedOn.value) missing.push("the date you checked");
    const err = document.getElementById("form-error");
    if (missing.length) { err.textContent = "Please add: " + missing.join(", ") + "."; err.hidden = false; return; }
    const record = {
      id: p.id || newId(), name,
      credentialType: (form.querySelector("[name=credentialType]:checked") || {}).value || null,
      credentialNumber: form.credentialNumber.value.trim() || null,
      verifiedRegistered: verified,
      registeredSince: verified ? form.registeredSince.value : null,
      checkedOn: verified ? form.checkedOn.value : null,
      createdAt: p.createdAt || new Date().toISOString(),
      ...(editing ? { updatedAt: new Date().toISOString() } : {})
    };
    const list = loadPreceptors();
    const i = list.findIndex(x => x.id === record.id);
    if (i >= 0) list[i] = record; else list.push(record);
    savePreceptors(list);
    meState = { step: "home" }; renderMe();
  });

  if (editing) document.getElementById("delete").onclick = () => {
    const n = loadLogs().filter(r => r.preceptorId === p.id).length;
    if (!confirm(n ? `${n} log${n === 1 ? " is" : "s are"} linked to her. They will show no preceptor. Delete her?` : "Delete this preceptor?")) return;
    savePreceptors(loadPreceptors().filter(x => x.id !== p.id));
    saveLogs(loadLogs().map(r => r.preceptorId === p.id ? { ...r, preceptorId: null } : r));
    meState = { step: "home" }; renderMe();
  };
}

route();
