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
// Births and visits only: study or simulation entries never count toward NARM numbers or the clinical span
function clinicalLogs() { return loadLogs().filter(r => r.kind !== "study"); }
function saveLogs(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
function loadSettings() { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch { return {}; } }
function saveSettings(s) { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); }
const PRECEPTORS_KEY = "mwa:v1:preceptors";
function loadPreceptors() { try { return JSON.parse(localStorage.getItem(PRECEPTORS_KEY)) || []; } catch { return []; } }
function savePreceptors(list) { localStorage.setItem(PRECEPTORS_KEY, JSON.stringify(list)); }
// Trainings and continuing education (Me tab)
// { required: { cpr: { completedOn, expiresOn, front, back }, nrp: {...} },
//   courses: [{ id, domain, name, completedOn, hours, culturalAwareness, certificate }] }
// front / back / certificate are photo records: { key, fileName, fileType, fileAddedOn } (file kept in the phone's file store)
const TRAININGS_KEY = "mwa:v1:trainings";
const OLD_CERTS_KEY = "mwa:v1:certifications";   // earlier version of this screen
function loadTrainings() {
  try { const t = JSON.parse(localStorage.getItem(TRAININGS_KEY)); if (t) return { required: t.required || {}, courses: t.courses || [], birthWork: t.birthWork || {}, otherTrainings: t.otherTrainings || [] }; } catch {}
  return migrateOldCerts();
}
function saveTrainings(t) { localStorage.setItem(TRAININGS_KEY, JSON.stringify(t)); }
// Moves trainings logged in the earlier version (17 topics) into the new layout. Nothing is lost.
function migrateOldCerts() {
  let old; try { old = JSON.parse(localStorage.getItem(OLD_CERTS_KEY)) || []; } catch { old = []; }
  const T = R.trainings, t = { required: {}, courses: [], birthWork: {}, otherTrainings: [] };
  for (const topic of old) {
    const entries = Array.isArray(topic.entries) ? topic.entries
      : (topic.trainedOn || topic.expiresOn || topic.photo) ? [{ id: "e-" + topic.id, source: "", trainedOn: topic.trainedOn, expiresOn: topic.expiresOn, photo: topic.photo ? { ...topic.photo, key: "cert:" + topic.id } : null }] : [];
    if (topic.id === "cpr" || topic.id === "nrp") {
      const newest = [...entries].sort((x, y) => String(y.expiresOn || y.trainedOn || "").localeCompare(String(x.expiresOn || x.trainedOn || "")))[0];
      if (newest) t.required[topic.id] = { completedOn: newest.trainedOn || null, expiresOn: newest.expiresOn || null, front: newest.photo || null, back: null };
      continue;
    }
    const domain = T.oldTopicToDomain[topic.id] || "professional";
    const topicName = topic.custom ? topic.label : T.oldTopicLabels[topic.id] || topic.id;
    for (const e of entries) t.courses.push({
      id: e.id || crypto.randomUUID(), domain,
      name: e.source ? `${e.source} (${topicName})` : topicName,
      completedOn: e.trainedOn || null, hours: null, culturalAwareness: topic.id === "cultural",
      certificate: e.photo || null, createdAt: new Date().toISOString()
    });
  }
  if (old.length) { saveTrainings(t); localStorage.removeItem(OLD_CERTS_KEY); }
  return t;
}
function addDays(date, n) { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function expiryStatus(expiresOn) {
  if (!expiresOn) return null;
  if (expiresOn < today()) return { cls: "no", text: R.trainings.expiredMessage };
  if (expiresOn <= addDays(today(), R.trainings.reminderDays)) return { cls: "check", text: R.trainings.expiringMessage };
  return null;
}
function latestCulturalCourse(t) {
  return t.courses.filter(c => c.culturalAwareness && c.completedOn).map(c => c.completedOn).sort().pop() || null;
}
function certAttention() {
  const T = R.trainings, t = loadTrainings(), out = [];
  T.required.forEach(r => {
    const rec = t.required[r.id] || {}, st = expiryStatus(rec.expiresOn);
    if (st) out.push({ cls: st.cls, where: `${r.label} · ${st.cls === "no" ? "expired" : "expires"} ${rec.expiresOn}`, text: st.text });
  });
  out.sort((a, b) => (a.cls === "no" ? 0 : 1) - (b.cls === "no" ? 0 : 1));   // expired first
  const submission = loadSettings().plannedSubmissionDate || today();
  const ca = T.culturalAwareness, last = latestCulturalCourse(t);
  if (last && addDays(last, Math.round(ca.years * 365.25)) < submission)
    out.push({ cls: "check", where: `Cultural awareness course · ${last}`, text: ca.message });
  return out;
}
const CHECKINS_KEY = "mwa:v1:checkins";
function loadCheckins() { try { return JSON.parse(localStorage.getItem(CHECKINS_KEY)) || []; } catch { return []; } }
function saveCheckins(list) { localStorage.setItem(CHECKINS_KEY, JSON.stringify(list)); }

// Attached files (work agreements) are kept in the phone's browser database, not sent anywhere.
function filesDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("mwa-files", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function fileOp(mode, fn) {
  const db = await filesDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", mode);
    const req = fn(tx.objectStore("files"));
    tx.oncomplete = () => resolve(req && req.result);
    tx.onerror = () => reject(tx.error);
  });
}
const putFile = (key, value) => fileOp("readwrite", st => st.put(value, key));
const getFile = key => fileOp("readonly", st => st.get(key));
const deleteFile = key => fileOp("readwrite", st => st.delete(key));

function engineOptions() {
  const s = loadSettings();
  // Only preceptors the student confirmed as registered carry a registration date into the checks
  const preceptors = loadPreceptors().map(p => ({ id: p.id, registeredSince: p.verifiedRegistered ? p.registeredSince : null }));
  return { plannedSubmissionDate: s.plannedSubmissionDate || undefined, preceptors, phase4Only: primaryOnlyLog() };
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
      { name: "birthTime", type: "time", label: "Time of birth" },
      { name: "clientCode", type: "code", label: "Client code" },
      { name: "role", type: "radio", label: "Your role", options: R.options.role },
      { name: "observerCapacity", type: "radio", label: "You were there as", options: R.options.observerCapacity, show: v => v.role === "observer" },
      { name: "observerOther", type: "text", label: "Describe your role", hint: "A few words", maxlength: 40,
        show: v => v.role === "observer" && v.observerCapacity === "other" },
      { name: "preceptorId", type: "preceptor", label: "Preceptor", optional: true, show: v => v.role === "assistant" || v.role === "primary" },
      { name: "assistTasks", type: "toggles", label: "What did you help with?", hint: "Tick any", options: R.options.assistTasks["birth"], show: v => v.role === "assistant" },
      { name: "primaryTasks", type: "toggles", label: "Key skills you performed", hint: "Tick any", options: R.options.primaryTasks["birth"], show: v => v.role === "primary" },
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
      { name: "assistTasks", type: "toggles", label: "What did you help with?", hint: "Tick any", options: R.options.assistTasks["prenatal"], show: v => v.role === "assistant" },
      { name: "primaryTasks", type: "toggles", label: "Key skills you performed", hint: "Tick any", options: R.options.primaryTasks["prenatal"], show: v => v.role === "primary" },
      { name: "prenatalType", type: "radio", row: true, label: "Type of visit", options: R.options.prenatalType },
      { name: "gestationalWeeks", type: "number", label: "Weeks of pregnancy", min: 1, max: 45,
        hint: "Used for Continuity of Care (prenatals across 2 trimesters)" }
    ]
  },
  "newborn-exam": {
    title: "Newborn exam", icon: "◌",
    fields: [
      { name: "date", type: "date", label: "Date of exam" },
      { name: "examTime", type: "time", label: "Time of exam" },
      { name: "clientCode", type: "code", label: "Client code" },
      { name: "role", type: "radio", label: "Your role", options: supervisedRoles },
      { name: "preceptorId", type: "preceptor", label: "Preceptor", optional: true, show: v => v.role === "assistant" || v.role === "primary" },
      { name: "assistTasks", type: "toggles", label: "What did you help with?", hint: "Tick any", options: R.options.assistTasks["newborn-exam"], show: v => v.role === "assistant" },
      { name: "primaryTasks", type: "toggles", label: "Key skills you performed", hint: "Tick any", options: R.options.primaryTasks["newborn-exam"], show: v => v.role === "primary" },
      // Taken from her birth log for this client code when there is one with a time (Tiney, Dec 8 2026)
      { name: "birthDate", type: "date", label: "Baby's birth date", show: v => !loggedBirthFor(v.clientCode) },
      { name: "birthTime", type: "time", label: "Baby's birth time", hint: "A complete exam within 12 hours of birth counts", show: v => !loggedBirthFor(v.clientCode) }
    ]
  },
  postpartum: {
    title: "Postpartum", icon: "◑",
    fields: [
      { name: "date", type: "date", label: "Date of visit" },
      { name: "clientCode", type: "code", label: "Client code" },
      { name: "role", type: "radio", label: "Your role", options: supervisedRoles },
      { name: "preceptorId", type: "preceptor", label: "Preceptor", optional: true, show: v => v.role === "assistant" || v.role === "primary" },
      { name: "assistTasks", type: "toggles", label: "What did you help with?", hint: "Tick any", options: R.options.assistTasks["postpartum"], show: v => v.role === "assistant" },
      { name: "primaryTasks", type: "toggles", label: "Key skills you performed", hint: "Tick any", options: R.options.primaryTasks["postpartum"], show: v => v.role === "primary" },
      { name: "within24Hours", type: "radio", row: true, label: "Was this visit 24 hours or less after birth?", options: yesNo },
      { name: "daysAfterBirth", type: "number", label: "Days after birth", min: 1, max: 365,
        show: v => v.within24Hours === "no", hint: "Counts from more than 24 hours up to 6 weeks (42 days)" }
    ]
  },
  study: {
    title: "Study or simulation", icon: "✎",
    fields: [
      { name: "date", type: "date", label: "Date" },
      { name: "studyType", type: "radio", row: true, label: "What was it?", options: R.options.studyType },
      { name: "preceptorId", type: "preceptor", label: "Preceptor", optional: true,
        hint: "Optional. Adds these items to \"Go over with a preceptor\"" }
    ]
  }
};

// ---------- Life cycles (Tiney, Dec 9 2026): six, independent, chosen on the welcome screen and in Me ----------
// settings.lifeCycles = ["exploring", "apprenticing", ...]. Each part of the app shows only when one of its life cycles is on.
const LIFE_CYCLES = [
  { id: "exploring", name: "Exploring", line: "I'm learning about midwifery and choosing a path." },
  { id: "apprenticing", name: "Apprenticing", line: "I'm a student logging births with a preceptor." },
  { id: "credentialing", name: "Credentialing", line: "I'm applying and testing for my CPM and/or state license." },
  { id: "practicing", name: "Practicing", line: "I'm a midwife with my own clients." },
  { id: "precepting", name: "Precepting", line: "I'm a NARM Registered Preceptor teaching students.", soon: true },
  { id: "founding", name: "Founding", line: "I'm starting a birth center or practice.", soon: true }
];
const SHOWS = {
  births: ["apprenticing"],                                   // logging, phase counts, Form 201, filled forms
  preceptors: ["apprenticing"],                               // preceptors and quarterly evaluations
  trainings: ["apprenticing", "credentialing", "practicing"], // CPR, NRP and all trainings
  application: ["credentialing"],                             // My NARM application uploads
  narmForms: ["apprenticing", "credentialing"],               // "All NARM forms" printing
  myPath: ["exploring"],
  birthWork: ["exploring"],
  schools: ["exploring"],                                     // "School comparisons" worksheet (Log)                                   // doula and childbirth education trainings (Me)
  primaryLog: ["credentialing"],
  applying: ["credentialing"],                                // Log: the Applying and Testing checklists (Tiney, Dec 9 2026)                              // Log: Primary-only logging when Apprenticing is off (Tiney, Dec 9 2026)                                // "Documents, deadlines and settings" note on Me (Tiney, Dec 9 2026)
  dueTracker: ["practicing"],
  practice: ["practicing"],
  studyCard: ["exploring", "apprenticing", "credentialing"],   // Learn: "Study tied to what you log"
  founding: ["founding"],                                     // Home letter; Learn business courses replace the study box (Tiney, Dec 10 2026)
  referenceCard: ["practicing", "precepting"],                        // Learn: "Reference Materials" instead (Tiney, Dec 10 2026)                                   // Me: practice size, preceptor eligibility, credentials; Progress: My practice (Dec 10 2026)                                 // Log: due date tracker (Tiney, Dec 10 2026)
  reading: ["exploring", "apprenticing", "credentialing", "practicing", "precepting", "founding"]   // reading log (Log) and reading lists (Progress)
};
function lifeCycles() { return loadSettings().lifeCycles || []; }
function shows(part) { const on = lifeCycles(); return SHOWS[part].some(c => on.includes(c)); }
// Credentialing without Apprenticing logs Primary only (Phase 4 births and their COC visits), plus study and simulation (Tiney, Dec 9 2026).
function primaryOnlyLog() { return !shows("births") && shows("primaryLog"); }
// Precepting needs Practicing on and Apprenticing off (Tiney, Dec 9 2026).
function preceptingBlock(picked) {
  if (picked.includes("apprenticing")) return "Not available while you're Apprenticing.";
  if (!picked.includes("practicing")) return "Must be a practicing midwife to be a preceptor.";
  return "";
}
function cyclePickerHtml(picked) {
  const block = preceptingBlock(picked);
  return `<div class="chips cycles">${LIFE_CYCLES.map(c => {
    const off = c.id === "precepting" && block;
    return `<label class="${off ? "disabled" : ""}"><input type="checkbox" name="cycle" value="${c.id}" ${picked.includes(c.id) && !off ? "checked" : ""} ${off ? "disabled" : ""}>
      <span><strong>${esc(c.name)}</strong>${c.soon ? ` <span class="soon">Coming soon</span>` : ""}<br><span class="muted">${esc(c.line)}</span>
      ${off ? `<br><span class="muted"><em>${esc(block)}</em></span>` : ""}</span></label>`;
  }).join("")}</div>`;
}
// Redraws the picker as she ticks (so Precepting greys out or opens) and returns a function giving the ticks.
function wireCyclePicker(holder, onChange) {
  const picked = () => [...holder.querySelectorAll('input[name="cycle"]:checked')].map(i => i.value);
  holder.addEventListener("change", () => {
    const raw = picked();
    const dropped = raw.includes("precepting") && !!preceptingBlock(raw);
    const p = raw.filter(id => id !== "precepting" || !dropped);
    holder.innerHTML = cyclePickerHtml(p);
    if (onChange) onChange(p, dropped);
  });
  return picked;
}
const CYCLE_QUESTION = `<h2>Where are you in your midwifery journey?</h2><p class="muted">Tick all that apply. You can change these anytime in Me.</p>`;

// Asked once of students who passed the welcome screen before life cycles existed.
function renderCyclesAsk() {
  view.innerHTML = `<h1 class="brand-title"><img src="logo.png" alt="Midwifery Wisdom Collective logo">Midwifery Wisdom App</h1>
    <div class="card">${CYCLE_QUESTION}<div id="cycle-picker">${cyclePickerHtml([])}</div>
    <p class="error" id="cycle-error" hidden>Tick at least one.</p></div>
    <button class="primary" id="cycles-ok">Save</button>`;
  const picked = wireCyclePicker(document.getElementById("cycle-picker"));
  document.getElementById("cycles-ok").onclick = () => {
    const p = picked(); if (!p.length) { document.getElementById("cycle-error").hidden = false; return; }
    const st = loadSettings(); st.lifeCycles = p; saveSettings(st); route();
  };
}

// ---------- Navigation ----------
let logState = { step: "list" };   // list | choose | form | result
let meState = { step: "home" };    // home | preceptor (detail) | preceptorForm | checkin | required | course
let nextProgState = null;
let nextLogState = null;           // set before going to #log to open a screen there (e.g. "Log this" from the due date calculator)          // set before going to #progress to open a screen there
function route() {
  if (!loadSettings().welcomedOn) return renderWelcome();
  if (!loadSettings().lifeCycles) return renderCyclesAsk();
  const tab = (location.hash || "#home").slice(1);
  document.querySelectorAll("nav.tabs a").forEach(a => {
    if (a.getAttribute("href") === "#" + tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  ({ home: renderHome, log: renderLog, progress: renderProgress, learn: renderLearn, me: renderMe }[tab] || renderHome)();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => {
  logState = nextLogState || { step: "list" }; nextLogState = null;
  learnState = { step: "home" };
  progState = nextProgState || { step: "home" }; nextProgState = null;
  if (!(location.hash === "#me" && meState.step === "checkin")) meState = { step: "home" };
  route();
});
// Tapping the tab you are already on goes back to its start
document.querySelectorAll("nav.tabs a").forEach(a => a.addEventListener("click", e => {
  if (a.getAttribute("href") === (location.hash || "#home")) { e.preventDefault(); logState = { step: "list" }; learnState = { step: "home" }; meState = { step: "home" }; progState = { step: "home" }; route(); }
}));

const disclaimer = () => `<footer>${esc(R.disclaimer)} Rules last checked: ${esc(R.verifiedOn)}.</footer>`;

// ---------- WELCOME (shown once, the first time the app is opened) ----------
// Wording approved by Tiney, Dec 8 2026. Add a line about the app's own password once that exists.
function renderWelcome() {
  view.innerHTML = `<img class="welcome-logo" src="logo.png" alt="Midwifery Wisdom Collective logo"><h1>Welcome to the Midwifery Wisdom App</h1>
    <div class="card"><p>Log your clinical experiences as they happen, see what each one counts toward, and catch NARM rule mistakes early.</p></div>
    <div class="card"><h2>Your clients' privacy (HIPAA)</h2><ul class="plain">
      <li>This app is your personal study and tracking record. It isn't a medical record or a charting system.</li>
      <li>Never enter a client's name, initials, address, town or phone number. Give each client a code instead.</li>
      <li>Dates of visits and births are saved, because your NARM paperwork depends on them.</li>
      <li>Please protect your phone with a passcode.</li></ul></div>
    <div class="card"><h2>About this app</h2><ul class="plain">
      <li>Not affiliated with or endorsed by NARM.</li>
      <li>A study and tracking companion, not a midwifery education program. It never signs or verifies anything. Your preceptor still signs NARM's forms.</li></ul></div>
    <div class="card">${CYCLE_QUESTION}<div id="cycle-picker">${cyclePickerHtml([])}</div>
    <p class="error" id="cycle-error" hidden>Tick at least one.</p></div>
    <button class="primary" id="welcome-ok">I understand, let's start</button>`;
  const picked = wireCyclePicker(document.getElementById("cycle-picker"));
  document.getElementById("welcome-ok").onclick = () => {
    const p = picked(); if (!p.length) { const e = document.getElementById("cycle-error"); e.hidden = false; e.scrollIntoView({ block: "center" }); return; }
    const st = loadSettings(); st.welcomedOn = today(); st.lifeCycles = p; saveSettings(st);
    route();
  };
}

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

// ---------- Quarterly evaluation meeting (Tiney, Dec 8 2026) ----------
// Due 3 months after she added the preceptor, then 3 months after each meeting. "We met" on Home and
// "We went over these today" (Form 201 review on Progress) both count as the meeting (settings.f201Meetings).
function quarterlyInfo(p) {
  const met = (loadSettings().f201Meetings || {})[p.id];
  const since = met || (p.createdAt || "").slice(0, 10) || today();
  return { met, since, due: addMonths(since, JOURNAL.quarterMonths) };
}
function quarterlyDue() {
  return loadPreceptors().filter(p => !p.endedOn).map(p => ({ p, ...quarterlyInfo(p) })).filter(x => x.due <= today());
}
function markMet(preceptorId) {
  const s2 = loadSettings(); s2.f201Meetings = { ...(s2.f201Meetings || {}), [preceptorId]: today() }; saveSettings(s2);
}
function startQuarterlyCheckin(preceptorId) {
  meState = { step: "checkin", preceptorId, type: "quarterly", date: today(), returnTo: "preceptor" };
  if (location.hash === "#me") renderMe(); else location.hash = "#me";
}
// After a meeting: offer her private quarterly check-in.
const checkinOfferHtml = p => block("yes", "Meeting saved", `Your next quarterly evaluation with ${esc(p.name)} is due on ${esc(addMonths(today(), JOURNAL.quarterMonths))}.
  Would you like to do your private quarterly check-in now?`) + `<div class="stack"><button class="primary" data-q-checkin="${esc(p.id)}">Start my check-in</button>
  <button class="ghost" data-q-later style="width:100%">Not now</button></div>`;
let homeCheckinOffer = null;   // preceptor id just marked "We met" on Home
function quarterlyHtml() {
  const due = quarterlyDue();
  const offer = homeCheckinOffer && loadPreceptors().find(p => p.id === homeCheckinOffer);
  if (!due.length && !offer) return "";
  let html = `<div class="card stack"><h2>Quarterly evaluation</h2>`;
  if (offer) html += checkinOfferHtml(offer);
  html += due.map(({ p, met, since }) => `<div class="stack"><p><strong>Time for your quarterly evaluation with ${esc(p.name)}.</strong><br>
      <span class="muted">Look over the skills you've done since ${met ? `your last meeting on ${esc(since)}` : `you added her on ${esc(since)}`}, then schedule a meeting with her.</span></p>
      <button class="ghost" data-q-skills="${esc(p.id)}" style="width:100%">See skills to go over ›</button>
      <button class="primary" data-q-met="${esc(p.id)}">We met</button></div>`).join("");
  return html + `</div>`;
}
function wireQuarterly(rerender) {
  view.querySelectorAll("[data-q-skills]").forEach(b => b.onclick = () => { nextProgState = { step: "review", who: b.dataset.qSkills }; location.hash = "#progress"; });
  view.querySelectorAll("[data-q-met]").forEach(b => b.onclick = () => { markMet(b.dataset.qMet); homeCheckinOffer = b.dataset.qMet; rerender(); });
  view.querySelectorAll("[data-q-checkin]").forEach(b => b.onclick = () => { homeCheckinOffer = null; startQuarterlyCheckin(b.dataset.qCheckin); });
  view.querySelectorAll("[data-q-later]").forEach(b => b.onclick = () => { homeCheckinOffer = null; rerender(); });
}

function renderHome() {
  if (!shows("births")) return renderSimpleHome();
  const list = clinicalLogs();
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
  if (shows("trainings")) attention.unshift(...certAttention());
  // (Clinical span messages show on Progress, not here: early on every student is "under 2 years".)

  // Next step: first unmet requirement in the furthest phase she has logged
  const phaseOf = { observer: 1, assistant: 2, primary: 3 };
  const phase = Math.max(0, ...list.map(r => phaseOf[r.role] || 0));
  let next = null;
  if (phase) {
    const id = PHASE_ORDER[phase].find(id => (s.progress[id] || 0) < reqs[id].target);
    if (id) next = { req: reqs[id], have: s.progress[id] || 0, text: NEXT_STEP_TEXT[id.replace(/^p\d-/, "")] || "Keep logging" };
  }

  let html = `<h1 class="brand-title"><img src="logo.png" alt="Midwifery Wisdom Collective logo">Midwifery Wisdom App</h1>`;
  const snoozed = (loadSettings().attentionHiddenUntil || 0) > Date.now();
  if (attention.length && !snoozed) {
    const [first, ...rest] = attention;
    html += `<div class="card swipe" id="attention"><h2>Needs your attention</h2>${block(first.cls, first.where, first.text)}
      ${rest.length ? `<details><summary>${rest.length} more</summary>${rest.map(a => block(a.cls, a.where, a.text)).join("")}</details>` : ""}
      <p class="muted swipe-hint">‹ Swipe left to hide for 24 hours</p></div>`;
  }
  html += credentialRemindersHtml();
  if (!list.length) {
    html += `<div class="card stack"><h2>Welcome</h2><p>Log each clinical experience as it happens. The app shows what it counts toward and warns you about NARM rule mistakes.</p>
      <a class="btn primary" href="#log">Log your first experience</a></div>`;
  } else {
    html += `<div class="card stack next"><h2>Next step</h2>`;
    if (next) html += `<p><strong>${esc(next.text)}.</strong><br><span class="muted">${esc(next.req.label)}: ${next.have} of ${next.req.target}</span></p>`;
    else html += `<p>Everything in Phase ${phase} is complete in your logs. Check Progress for the next phase.</p>`;
    html += `<a class="btn primary" href="#log">Log an experience</a></div>`;
    html += `<p class="muted">${list.length} experience${list.length === 1 ? "" : "s"} logged on this phone.</p>`;
  }
  html += quarterlyHtml();
  html += readyForSkillHtml();
  html += foundingLetterHtml();
  view.innerHTML = html + disclaimer();
  wireQuarterly(renderHome);
  const card = document.getElementById("attention");
  if (card) enableSwipeToHide(card);
  wireCredentialReminders(renderHome);
}

// Home for someone not Apprenticing: training reminders (if Trainings shows) and where to go.
// Founding (Tiney, Dec 10 2026). Founding alone: the letter is the Welcome card; with other life cycles it is its own card under theirs.
function foundingLetterHtml() {
  if (!shows("founding")) return "";
  const F = R.founding;
  return `<div class="card stack" id="founding-welcome"><h2>${esc(F.letterTitle)}</h2>${F.letter.map(p => `<p>${p}</p>`).join("")}
    <a class="btn primary" href="${esc(F.vipUrl)}" target="_blank" rel="noopener">${esc(F.vipLabel)}</a></div>`;
}
function businessCoursesHtml() {
  const F = R.founding;
  return `<div class="card stack" id="business-courses"><h2>${esc(F.coursesTitle)}</h2>
    ${F.courses.map(c => `<p><strong>${esc(c.name)}</strong><br>${esc(c.text)}</p>`).join("")}
    <a class="btn primary" href="${esc(F.vipUrl)}" target="_blank" rel="noopener">${esc(F.vipLabel)}</a></div>`;
}
function renderSimpleHome() {
  const attention = shows("trainings") ? certAttention() : [];
  const names = LIFE_CYCLES.filter(c => lifeCycles().includes(c.id)).map(c => c.name);
  let html = `<h1 class="brand-title"><img src="logo.png" alt="Midwifery Wisdom Collective logo">Midwifery Wisdom App</h1>`;
  const snoozed = (loadSettings().attentionHiddenUntil || 0) > Date.now();
  if (attention.length && !snoozed) {
    const [first, ...rest] = attention;
    html += `<div class="card swipe" id="attention"><h2>Needs your attention</h2>${block(first.cls, first.where, first.text)}
      ${rest.length ? `<details><summary>${rest.length} more</summary>${rest.map(a => block(a.cls, a.where, a.text)).join("")}</details>` : ""}
      <p class="muted swipe-hint">‹ Swipe left to hide for 24 hours</p></div>`;
  }
  html += credentialRemindersHtml();
  html += shows("dueTracker")
    ? `<div class="card stack"><h2>Welcome</h2><p>Keep your clients' due dates, your practice size and your credentials in one place.</p>
      <button class="primary" id="home-add-due" type="button">＋ Add a due date</button></div>`   // Practicing (Tiney, Dec 10 2026)
    : shows("applying")   // Credentialing (wording approved by Tiney, Dec 10 2026)
    ? `<div class="card stack"><h2>Welcome</h2><p>You've done the hard work of your clinicals. Now you're turning it into your credential. Applying, testing, finishing Phase 4 and licensing can feel like a lot of paperwork and waiting, but each step brings you closer to practicing as a midwife. You're almost there.</p>
      <p>Start in Log. Tick each step of Applying, Testing, Phase 4 and Licensing as you finish it, and log your Phase 4 births. Progress shows how far along you are in each part. Keep your signed scans in Me → NARM application.</p>
      <a class="btn primary" href="#log">Go to Log</a></div>`
    : shows("myPath")   // Exploring (wording by Tiney, Dec 10 2026)
    ? `<div class="card stack"><h2>Welcome</h2><p>You're exploring midwifery: learning what it is, where it's practiced, and which path to becoming a midwife fits your life. Take your time; there's no wrong order.</p>
      <p>Start in Log with <strong>My midwifery pathway</strong>. Answer a few questions about what you envision, and get recommendations. Plus compare schools side by side, track the books you've read and the birth work trainings you've attended. When you've chosen a pathway, Progress shows your next steps.</p>
      <a class="btn primary" href="#log">Go to Log</a></div>`
    : lifeCycles().every(c => c === "founding") ? ""   // Founding alone: the letter is the Welcome
    : `<div class="card stack"><h2>Welcome</h2><p class="muted">You're ${esc(names.join(", "))}.</p>
    <p>Browse the Midwifery Wisdom Library in Learn.</p><a class="btn primary" href="#learn">Go to Learn</a></div>`;
  // Precepting companion card, under the Practicing welcome, no button (wording approved by Tiney, Dec 10 2026).
  if (lifeCycles().includes("precepting") && !preceptingBlock(lifeCycles()))
    html += `<div class="card stack" id="precepting-welcome"><h2>Precepting</h2><p><strong>Thank you for teaching the next generation of midwives.</strong> Precepting tools are coming soon: follow each of your students and their progress (with their permission), prepare their quarterly evaluations, and get reminders for your NARM preceptor registration renewal.</p></div>`;
  html += foundingLetterHtml();
  view.innerHTML = html + disclaimer();
  const card = document.getElementById("attention");
  if (card) enableSwipeToHide(card);
  wireCredentialReminders(renderSimpleHome);
  const addDue = document.getElementById("home-add-due");
  if (addDue) addDue.onclick = () => { nextLogState = { step: "dueAdd" }; location.hash = "#log"; };
}

// Swipe the "Needs your attention" card left to hide it for 24 hours.
const HIDE_FOR_MS = 24 * 60 * 60 * 1000;
function enableSwipeToHide(card, onHide = () => { const st = loadSettings(); st.attentionHiddenUntil = Date.now() + HIDE_FOR_MS; saveSettings(st); }) {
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
      onHide();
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
  if (logState.step === "f201") return renderF201Today();
  if (logState.step === "school") return renderSchoolForm(logState.schoolId);
  if (logState.step === "dueAdd") return renderDueAdd(logState.picks);
  const primaryOnly = primaryOnlyLog();
  if (!shows("births") && !primaryOnly) {
    const kept = loadLogs().length;
    view.innerHTML = `<h1>Log</h1>${shows("dueTracker") ? dueCardHtml() : ""}${shows("myPath") ? myPathHtml() : ""}${shows("schools") ? schoolsCardHtml() : ""}${shows("reading") ? readingCardHtml() : shows("myPath") || shows("dueTracker") ? "" : `<div class="card"><p>Nothing to log yet for the life cycles you've chosen.</p>
      <p class="muted">You can change your life cycles anytime in Me.</p></div>`}
      ${kept ? `<p class="muted">Your ${kept} earlier log${kept === 1 ? " is" : "s are"} kept. Turn Apprenticing on in Me to see ${kept === 1 ? "it" : "them"}.</p>` : ""}` + disclaimer();
    wireReadingCard(); wireSchoolsCard(); if (shows("myPath")) wireMyPath(); wireDueCard();
    return;
  }

  const list = loadLogs().slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .filter(r => !primaryOnly || r.kind === "study" || r.role === "primary");
  const note = logState.note; logState.note = null;
  let html = `<h1>Log</h1>${note ? block("yes", "✓ Form 201", note) : ""}${shows("dueTracker") ? dueCardHtml() : ""}${shows("myPath") ? myPathHtml() : ""}<button class="primary" id="new-log">＋ Log an experience</button>
    <div class="card" style="margin-top:16px"><details class="library" data-logcard="logs" ${logCardsOpen.has("logs") ? "open" : ""}><summary>Experience <span class="muted">(${list.length})</span></summary>`;
  const logItem = r => `
    <div class="log-item">
      <div class="log-main"><button class="log-open" data-edit="${esc(r.id)}"><strong>${esc(KINDS[r.kind] ? KINDS[r.kind].title : r.kind)}${r.clientCode ? ` · ${esc(r.clientCode)}` : ""}</strong><br>
        <span class="muted">${esc(r.date)} · ${esc(r.kind === "study" ? labelOf("studyType", r.studyType) : labelOf("role", r.role))}</span></button>
        <div class="log-links">${KINDS[r.kind] ? `<button class="link-btn" data-f201="${esc(r.id)}">Form 201 ›</button>` : ""}
          <button class="link-btn delete-link" data-delete="${esc(r.id)}">Delete</button></div></div>
      <button class="ghost small" data-edit="${esc(r.id)}">Edit</button>
    </div>`;
  // One tab per role, then study and simulation (Tiney, Dec 9 2026). Counts are entries logged, not NARM totals.
  const allTabs = [["observer", "Observer"], ["assistant", "Assistant"], ["primary", "Primary"], ["study", "Study and simulation"]];
  const tabs = primaryOnly ? allTabs.filter(([id]) => id === "primary" || id === "study") : allTabs;
  const tabOf = r => r.kind === "study" ? "study" : (["observer", "assistant", "primary"].includes(r.role) ? r.role : "study");
  html += tabs.map(([id, name]) => {
    const items = list.filter(r => tabOf(r) === id);
    return `<details class="domain" data-logcard="role-${id}" ${logCardsOpen.has("role-" + id) ? "open" : ""}><summary>${name}<span class="f-count">${items.length}</span></summary>
      ${items.length ? items.map(logItem).join("") : `<p class="muted">Nothing logged yet.</p>`}</details>`;
  }).join("");
  html += `<p class="muted">Saved only on this phone, in this browser.</p></details></div>`;
  if (shows("applying")) html += CHECKLISTS.map(checklistCardHtml).join("");
  if (shows("schools")) html += schoolsCardHtml();
  if (shows("reading")) html += readingCardHtml();
  view.innerHTML = html + disclaimer();
  wireReadingCard(); wireSchoolsCard(); wireChecklistCards(); if (shows("myPath")) wireMyPath(); wireDueCard();

  document.getElementById("new-log").onclick = () => askHighSchool(() => { logState = { step: "choose" }; renderLog(); });
  view.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => {
    const rec = loadLogs().find(r => r.id === b.dataset.edit);
    if (rec && KINDS[rec.kind]) { logState = { step: "form", kind: rec.kind, editing: rec }; renderLog(); }
  });
  view.querySelectorAll("[data-f201]").forEach(b => b.onclick = () => {
    const rec = loadLogs().find(r => r.id === b.dataset.f201);
    if (rec) { logState = { step: "f201", record: rec, col: f201DefaultCol(rec), from: "list" }; renderLog(); window.scrollTo(0, 0); }
  });
  view.querySelectorAll("[data-delete]").forEach(b => b.onclick = () => {
    const rec = loadLogs().find(r => r.id === b.dataset.delete);
    if (!rec) return;
    const what = rec.clientCode ? `log ${rec.clientCode}` : `this ${KINDS[rec.kind] ? KINDS[rec.kind].title.toLowerCase() : ""} log`;
    if (!confirm(`Are you sure you want to delete ${what}?\n\n${KINDS[rec.kind] ? KINDS[rec.kind].title : rec.kind} · ${rec.date}\n\nThis can't be undone.`)) return;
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
  if (f.type === "date") inner = `<input type="date" name="${f.name}" max="${today()}" value="${today()}">`;
  if (f.type === "time") inner = `<input type="time" name="${f.name}">`;
  if (f.type === "code") inner = `<input type="text" name="clientCode" list="codes" autocomplete="off" autocapitalize="characters">
      <datalist id="codes">${[...new Set(clinicalLogs().map(r => E.normalise(r.clientCode)))].map(c => `<option value="${esc(c)}">`).join("")}</datalist>`;
  if (f.type === "text") inner = `<input type="text" name="${f.name}" maxlength="${f.maxlength || 60}" autocomplete="off">`;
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
  [...(rec.assistTasks || []), ...(rec.primaryTasks || [])].forEach(t => { v[t] = true; });
  if (rec.kind === "birth") {
    v.gaveBirthWhereIntended = rec.intendedSetting ? yn(rec.gaveBirthWhereIntended) : undefined;
    if (rec.transfer) { v.transferWho = rec.transfer.who; v.transferReturned = yn(rec.transfer.returnedToCare); v.transferRole = rec.transfer.studentRole; }
  }
  if (rec.kind === "postpartum") v.within24Hours = yn(rec.within24Hours);
  return v;
}

function renderForm(kind, editing) {
  let def = KINDS[kind];
  // Primary-only logging: "Your role" offers Primary alone, already chosen (Tiney, Dec 9 2026).
  if (primaryOnlyLog() && !editing) def = { ...def, fields: def.fields.map(f => f.name === "role" ? { ...f, options: f.options.filter(o => o.value === "primary") } : f) };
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
  if (primaryOnlyLog() && !editing) { const p = form.querySelector('input[name="role"][value="primary"]'); if (p) p.checked = true; }
  form.addEventListener("change", refresh);
  form.addEventListener("input", e => { if (e.target.name === "clientCode") refresh(); });
  form.addEventListener("focusin", e => { if (e.target.name === "clientCode") clientCodeTip(e.target); });
  refresh();
  document.getElementById("back").onclick = () => { logState = { step: editing ? "list" : "choose" }; renderLog(); };

  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = formValues(form);
    const visible = def.fields.filter(f => !f.show || f.show(v));
    const missing = visible.filter(f => !f.optional && f.type !== "toggles" && (v[f.name] === undefined || String(v[f.name]).trim() === ""))
      .map(f => f.label.toLowerCase().replace(/\?$/, ""));
    if (v.date > today()) missing.push("a date that is not in the future");
    const nbBirth = kind === "newborn-exam" && (loggedBirthFor(v.clientCode) || { date: v.birthDate, birthTime: v.birthTime });
    if (nbBirth && nbBirth.date && nbBirth.birthTime && v.examTime && hoursBetween(nbBirth.date, nbBirth.birthTime, v.date, v.examTime) < 0)
      missing.push("an exam date and time after the baby's birth");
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
    logState = record.kind === "study" ? { step: "f201", record, col: f201DefaultCol(record), from: "list" } : { step: "result", record };
    renderLog(); window.scrollTo(0, 0);
  });
}

// The birth she logged for this client code, if it has a time of birth
// One-time tip the first time she taps into a client code box (Tiney, Dec 8 2026).
function clientCodeTip(input) {
  const st = loadSettings();
  if (st.clientCodeTipSeen) return;
  st.clientCodeTipSeen = today(); saveSettings(st);
  input.blur();
  const box = document.createElement("div");
  box.className = "popup";
  box.innerHTML = `<div class="card" role="dialog" aria-modal="true"><p>Midwifery Wisdom highly recommends you use the automatically assigned client record number from your midwife's EHR program to log clients.</p>
    <button class="primary" type="button">OK</button></div>`;
  document.body.appendChild(box);
  box.querySelector("button").onclick = () => { box.remove(); input.focus(); };
}

// Before a log under Apprenticing: asked until she answers Yes (settings.highSchoolDone). "No" shows NARM's
// requirement and lets her carry on; she's asked again next time (Tiney, Dec 9 2026).
function askHighSchool(go) {
  if (loadSettings().highSchoolDone || !shows("births")) return go();
  const H = R.highSchool, box = document.createElement("div");
  box.className = "popup";
  box.innerHTML = `<div class="card" role="dialog" aria-modal="true"><p><strong>${esc(H.question)}</strong></p>
    <div class="hs-answer"><button class="primary" type="button" data-hs="yes">${esc(H.yes)}</button><button class="ghost" type="button" data-hs="no">${esc(H.no)}</button></div></div>`;
  document.body.appendChild(box);
  box.querySelector("[data-hs=yes]").onclick = () => { const st = loadSettings(); st.highSchoolDone = today(); saveSettings(st); box.remove(); go(); };
  box.querySelector("[data-hs=no]").onclick = () => {
    box.querySelector(".card").innerHTML = `<p>${esc(H.noNote)}</p><button class="primary" type="button">${esc(H.continueLabel)}</button>`;
    box.querySelector("button").onclick = () => { box.remove(); go(); };
  };
}

function loggedBirthFor(code) {
  const c = E.normalise(code);
  return c ? loadLogs().find(r => r.kind === "birth" && E.normalise(r.clientCode) === c && r.birthTime) : null;
}

// Hours from one date and time to another (newborn exams: birth to exam)
function hoursBetween(d1, t1, d2, t2) {
  if (!d1 || !t1 || !d2 || !t2) return null;
  return Math.round((new Date(`${d2}T${t2}:00Z`) - new Date(`${d1}T${t1}:00Z`)) / 36e5 * 10) / 10;
}

// Turn form answers into a saved log. Codes only, never names.
function buildRecord(kind, v, visible) {
  const shown = name => visible.some(f => f.name === name);
  const num = name => (shown(name) && v[name] !== "" && v[name] !== undefined) ? Number(v[name]) : null;
  const yes = name => (shown(name) && v[name]) ? v[name] === "yes" : null;   // skipped = not answered
  const base = { id: newId(), kind, date: v.date, clientCode: E.normalise(v.clientCode), role: v.role,
    preceptorId: shown("preceptorId") ? (v.preceptorId || null) : null,
    assistTasks: shown("assistTasks") ? (R.options.assistTasks[kind] || []).filter(o => v[o.value]).map(o => o.value) : null,
    primaryTasks: shown("primaryTasks") ? (R.options.primaryTasks[kind] || []).filter(o => v[o.value]).map(o => o.value) : null,
    rulesVersion: R.version, createdAt: new Date().toISOString() };
  if (kind === "birth") return { ...base, birthTime: v.birthTime,
    observerCapacity: shown("observerCapacity") ? v.observerCapacity : null,
    observerOther: shown("observerOther") ? String(v.observerOther).trim() : null,
    caughtBy: shown("caughtBy") ? v.caughtBy : null,
    intendedSetting: v.intendedSetting,
    gaveBirthWhereIntended: v.gaveBirthWhereIntended === "yes",
    actualSetting: shown("actualSetting") ? v.actualSetting : v.intendedSetting,
    transfer: shown("transferWho") ? { who: v.transferWho, returnedToCare: yes("transferReturned"), studentRole: shown("transferRole") ? (v.transferRole || null) : null } : null,
    country: v.country, multiples: !!v.multiples, bornBeforeArrival: !!v.bornBeforeArrival,
    clientIsStudentOrPreceptor: !!v.clientIsStudentOrPreceptor };
  if (kind === "prenatal") return { ...base, prenatalType: v.prenatalType, gestationalWeeks: num("gestationalWeeks") };
  if (kind === "newborn-exam") {
    const b = loggedBirthFor(v.clientCode), bd = b ? b.date : v.birthDate, bt = b ? b.birthTime : v.birthTime;
    return { ...base, examTime: v.examTime, birthDate: bd, birthTime: bt, hoursAfterBirth: hoursBetween(bd, bt, v.date, v.examTime) };
  }
  if (kind === "postpartum") return { ...base, within24Hours: v.within24Hours === "yes", daysAfterBirth: num("daysAfterBirth") };
  if (kind === "study") return { id: base.id, kind, date: v.date, studyType: v.studyType, preceptorId: v.preceptorId || null,
    rulesVersion: R.version, createdAt: base.createdAt };
  return base;
}

function renderResult() {
  const list = clinicalLogs();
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
  const preceptor = rec.preceptorId && loadPreceptors().find(p => p.id === rec.preceptorId);
  const alreadyChecked = preceptor && loadCheckins().some(c => c.logId === rec.id);
  const dated = logState.f201Saved;
  html += `<div class="stack" style="margin-top:16px">
    ${dated ? block("yes", "✓ Form 201", `${dated} item${dated === 1 ? "" : "s"} dated from this visit.`) : ""}
    <button class="primary" id="f201-today">${dated ? "Date more Form 201 skills" : "Anything new today? Date your Form 201 skills"}</button>
    ${preceptor && !alreadyChecked ? `<button class="ghost" id="checkin" style="width:100%">Quick private check-in about ${esc(preceptor.name)}</button>` : ""}
    <button class="ghost" id="again" style="width:100%">Log another</button>
    <button class="ghost" id="done" style="width:100%">Done</button></div></div>`;
  view.innerHTML = html + disclaimer();
  if (preceptor && !alreadyChecked) document.getElementById("checkin").onclick = () => {
    meState = { step: "checkin", preceptorId: preceptor.id, type: "experience", logId: rec.id, date: rec.date, returnTo: "log" };
    location.hash = "#me";
  };
  document.getElementById("f201-today").onclick = () => {
    logState = { step: "f201", record: rec, col: f201DefaultCol(rec) };
    renderLog();
  };
  document.getElementById("again").onclick = () => { logState = { step: "choose" }; renderLog(); };
  document.getElementById("done").onclick = () => { logState = { step: "list" }; renderLog(); };
}

// ---------- PROGRESS ----------
const PROGRESS_GROUPS = [
  { title: "Phase 1 · Observer", ids: [["p1-births"], ["p1-planned-hospital", "sub"]], form: "110" },
  { title: "Phase 2 · Assistant", form: "111", ids: [["p2-births"], ["p2-prenatals"], ["p2-initial-prenatals", "sub"], ["p2-newborn-exams"], ["p2-postpartums"]] },
  { title: "Phase 3 · Primary", form: ["112", "200"], ids: [["p3-births"], ["p3-prenatal-before-labor", "sub"], ["p3-coc", "sub"], ["p3-community", "sub"], ["p3-recent", "sub"],
      ["p3-prenatals"], ["p3-initial-prenatals", "sub"], ["p3-newborn-exams"], ["p3-postpartums"]], phase3: true },
  { title: "Phase 4 · Primary", form: "113", ids: [["p4-births"]] },
  { title: "Across all phases", form: "102", ids: [["home-births"]], span: true }
];

function renderProgress() {
  if (progState.step === "review") return renderF201Review();
  if (progState.step === "form") return renderFormPicker(progState.formId);
  const list = clinicalLogs();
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

  const births = shows("births"), narmForms = shows("narmForms");
  let html = `<h1>Progress</h1>`;
  if (shows("myPath")) html += decisionsMadeHtml();
  if (shows("practice")) html += practiceProgressHtml() + eligibilityCardHtml();   // eligibility moved here from Me (Tiney, Dec 10 2026)
  if (shows("applying")) html += checklistProgressHtml();
  if (!births && !narmForms && !shows("myPath") && !shows("reading") && !shows("practice")) html += `<div class="card"><p>Nothing to track yet for the life cycles you've chosen.</p><p class="muted">You can change your life cycles anytime in Me.</p></div>`;
  if (births || narmForms) html += `<div class="card" id="phases"><h2>Clinical experience</h2>`;
  // Credentialing without Apprenticing sees only Phase 4, with its Form 113 button (Tiney, Dec 9 2026).
  const groups = births ? PROGRESS_GROUPS : primaryOnlyLog() ? PROGRESS_GROUPS.filter(g => g.form === "113") : [];
  for (const g of groups) {
    // The clinical span counts as one more item to complete: done when it sits within NARM's 2 to 10 years
    const spanOk = g.span && s.span.earliest && s.span.years >= R.clinicalSpan.minYears && s.span.years <= R.clinicalSpan.maxYears;
    const doneN = g.ids.filter(([id]) => (s.progress[id] || 0) >= reqs[id].target).length + (spanOk ? 1 : 0);
    const totalN = g.ids.length + (g.span ? 1 : 0);
    html += `<details class="domain" data-group="${esc(g.title)}" ${phasesOpen.has(g.title) ? "open" : ""}>
      <summary>${esc(g.title)}<span class="f-count">${doneN} of ${totalN} complete</span></summary>${g.ids.map(bar).join("")}`;
    if (g.phase3) {
      // The planned Phase 3 submission date is set in the Applying stage (not built yet); until then "within 3 years" uses today.
      if (expiring) html += block("check", "Expiring soon", `${expiring} of your recent Primary birth${expiring === 1 ? "" : "s"} will pass 3 years old within 6 months.`);
    }
    if (g.form) for (const f of [].concat(g.form)) html += `<button class="ghost" data-form="${esc(f)}" style="width:100%;margin-top:12px">Fill ${esc(R.forms[f].title)}${f === "200" ? " (Continuity of Care)" : ""} ›</button>`;
    if (g.span) {
      const sp = s.span;
      html += `<div class="bar-label" style="margin-top:10px"><span>Clinical span (Phases 1 to 3)</span></div>`;
      html += spanBarHtml(sp);
      html += sp.earliest ? `<p>${esc(sp.earliest)} to ${esc(sp.latest)}: ${sp.years.toFixed(1)} years. <span class="muted">Needs ${R.clinicalSpan.minYears} to ${R.clinicalSpan.maxYears} years.</span></p>`
        : "";
      sp.messages.forEach(m => html += block("check", "Watch out", m));
    }
    html += `</details>`;
  }
  const allForms = "All NARM forms";
  if (narmForms) html += `<details class="domain" data-group="${allForms}" ${phasesOpen.has(allForms) ? "open" : ""}><summary>${allForms}</summary>
    <p class="muted">Blank forms to print. The forms the app fills in are inside each phase above.</p>
    <ul class="plain">${R.blankForms.map(f => `<li><a href="${esc(f.file)}" target="_blank" rel="noopener">${esc(f.title)}: ${esc(f.name)} ›</a></li>`).join("")}</ul>
    ${births ? "" : `<button class="ghost" data-f201-ref style="width:100%;margin-top:12px">Print my dates on Form 201 (reference copy) ›</button>`}
    <button class="primary" id="print-all" style="width:100%;margin-top:12px">Print every form (one PDF)</button>
    <p class="error" id="print-all-error" hidden></p>
    <p class="muted">Every NARM form in one file: ${R.printAllOrder.map(id => (R.forms[id] || R.blankForms.find(f => f.id === id)).title.replace("Form ", "")).join(", ")}. The forms the app fills in use what you picked on each form's screen (or the first ones in date order if you haven't picked).</p>
  </details>`;
  if (births || narmForms) html += `</div>`;
  if (births) html += f201CardHtml();
  if (shows("reading")) html += readingProgressHtml();   // Reading always last on Progress (Tiney, Dec 10 2026)
  view.innerHTML = html + disclaimer();
  foldCards(view.querySelectorAll("#phases, #f201, #eligibility"), progCardsOpen);
  wireEligibility();
  view.querySelectorAll("#phases > details.card-fold > details, #reading-progress > details").forEach(d => d.ontoggle = () => {
    if (d.open) phasesOpen.add(d.dataset.group); else phasesOpen.delete(d.dataset.group);
  });
  wireReadingProgress();
  if (births) {
    wireF201(document.getElementById("f201"));
    document.getElementById("f201-review").onclick = () => { progState = { step: "review" }; renderProgress(); window.scrollTo(0, 0); };
  }
  view.querySelectorAll("[data-form]").forEach(b => b.onclick = () => { progState = { step: "form", formId: b.dataset.form }; renderProgress(); window.scrollTo(0, 0); });
  view.querySelectorAll("[data-f201-ref]").forEach(b => b.onclick = f201ReferenceConfirm);
  if (narmForms) document.getElementById("print-all").onclick = async e => {
    const btn = e.currentTarget, err = document.getElementById("print-all-error");
    btn.disabled = true; btn.textContent = "Making your forms…"; err.hidden = true;
    try { downloadPdf(await allFormsPdf(), `NARM-forms-${today()}.pdf`); }
    catch (ex) { err.textContent = "Sorry, the forms couldn't be made. Please try again."; err.hidden = false; }
    btn.disabled = false; btn.textContent = "Print every form (one PDF)";
  };
}

// ---------- My midwifery pathway (Exploring; Tiney, Dec 9 2026; on Log, renamed from "My path") ----------
// Three choices in any order, each showing its result. settings.myPath = { setting, state, styles: [] }.
const myPathOpen = new Set();
const myPath = () => loadSettings().myPath || { styles: [] };
function saveMyPath(m) { const st = loadSettings(); st.myPath = m; saveSettings(st); }
function myPathHtml() {
  const P = R.myPath, m = myPath();
  const setting = P.setting.options.find(o => o.id === m.setting);
  const styles = m.styles || [];
  const fill = t => esc(t).replace(/\[state\]/g, esc(m.state || ""));
  const ranked = P.learning.paths.map((p, i) => ({ p, i, hit: p.matches.filter(x => styles.includes(x)) }))
    .filter(r => r.hit.length).sort((a, b) => b.hit.length - a.hit.length || a.i - b.i);
  const shortOf = (p, id) => (p.matchNote && p.matchNote[id]) || P.learning.styles.find(s => s.id === id).short;
  const part = (key, title, status, body) => `<details class="domain" data-path="${key}" ${myPathOpen.has(key) ? "open" : ""}>
    <summary>${esc(title)}<span class="f-count">${status ? `<span class="done-mark">✓</span> ${esc(status)}` : "Not done yet"}</span></summary>${body}</details>`;
  let html = `<div class="card" id="my-path"><details class="card-fold" id="my-path-fold" ${myPathOpen.has("card") ? "open" : ""}><summary><h2>My midwifery pathway</h2></summary>`;
  html += part("setting", P.setting.question, setting && setting.label.replace(/ \(.*\)$/, ""), `
    <div class="chips">${P.setting.options.map(o => `<label><input type="radio" name="path-setting" value="${o.id}" ${o.id === m.setting ? "checked" : ""}><span>${esc(o.label)}</span></label>`).join("")}</div>
    ${setting ? `<div class="path-result"><p>${esc(setting.text)}</p><p class="muted"><em>${esc(P.setting.note)}</em></p></div>` : ""}`);
  html += part("state", P.state.question, m.state, `
    <select id="path-state" aria-label="State"><option value="">Choose a state</option>${P.state.states.map(st => `<option ${st === m.state ? "selected" : ""}>${esc(st)}</option>`).join("")}</select>
    ${m.state ? `<div class="path-result"><p>${fill(P.state.intro)}</p><ul class="plain">${P.state.checks.map(([b, t]) => `<li><strong>${esc(b)}:</strong> ${esc(t)}</li>`).join("")}</ul>
      ${P.mapUrl ? `<p><a href="${esc(P.mapUrl)}" target="_blank" rel="noopener">${fill(P.state.link)}</a></p>` : `<p class="muted">The Midwifery Wisdom state map is coming soon.</p>`}
      <p class="muted"><em>${esc(P.state.note)}</em></p></div>` : ""}`);
  html += part("learning", P.learning.question, styles.length ? `${styles.length} ticked` : "", `
    <p class="muted">${esc(P.learning.intro)}</p>
    <div class="chips">${P.learning.styles.map(st => `<label><input type="checkbox" name="path-style" value="${st.id}" ${styles.includes(st.id) ? "checked" : ""}><span>${esc(st.label)}</span></label>`).join("")}</div>
    ${ranked.length ? `<div class="path-result"><h3>${esc(P.learning.resultsTitle)}</h3>${ranked.map(({ p, hit }) => `<div class="path-option"><p><strong>${esc(p.title)}</strong></p><p>${esc(p.text)}</p>
      <p class="muted">Matches you: ${esc(hit.map(id => shortOf(p, id)).join(", "))}.</p></div>`).join("")}
      <p class="muted"><em>${esc(P.learning.note)}</em></p></div>` : ""}`);
  const Q = P.readiness, ready = m.readiness || {};
  const answered = Q.items.filter(i => ready[i.id]).length, readyN = Q.items.filter(i => ready[i.id] === Q.answers[0]).length;
  html += part("readiness", Q.question, answered ? `${readyN} of ${Q.items.length} ready` : "", `
    <p class="muted">${esc(Q.intro)}</p>
    ${Q.items.map(i => `<fieldset class="ready-item"><span class="q">${esc(i.label)}</span><div class="chips row">${Q.answers.map(ans =>
      `<label><input type="radio" name="ready-${i.id}" value="${esc(ans)}" data-ready="${i.id}" ${ready[i.id] === ans ? "checked" : ""}><span>${esc(ans)}</span></label>`).join("")}</div></fieldset>`).join("")}`);
  const C = P.community;
  html += part("community", C.question, m.joinedOn ? `Joined ${m.joinedOn}` : "", `
    <p>${esc(C.text)}</p><p><a href="${esc(C.url)}" target="_blank" rel="noopener">${esc(C.linkLabel)}</a></p>
    <div class="chips"><label><input type="checkbox" id="path-joined" ${m.joinedOn ? "checked" : ""}><span>${esc(C.joinedLabel)}${m.joinedOn ? ` <span class="muted">on ${esc(m.joinedOn)}</span>` : ""}</span></label></div>`);
  // Last: the pathway she has chosen (one only). Its next steps show in Decisions Made on Progress.
  const D = P.chosen, chosen = P.learning.paths.find(p => p.id === m.chosen);
  html += part("chosen", D.question, chosen && chosen.short, `
    <div class="chips">${P.learning.paths.map(p => `<label><input type="radio" name="path-chosen" value="${p.id}" ${p.id === m.chosen ? "checked" : ""}><span>${esc(p.title)}</span></label>`).join("")}</div>
    ${chosen ? `<p class="muted">${esc(D.seeProgress)}</p>` : ""}`);
  return html + `</details></div>`;
}
// Progress → "Decisions made" (Exploring): only her chosen pathway and its next steps (Tiney, Dec 9 2026).
function decisionsMadeHtml() {
  const P = R.myPath, m = myPath(), chosen = P.learning.paths.find(p => p.id === m.chosen);
  const steps = chosen && P.chosen.nextSteps[chosen.id];
  return `<div class="card" id="decisions-made"><h2>Decisions made</h2>${chosen ? `<p class="muted">${esc(P.chosen.question)}</p><p><strong>${esc(chosen.title)}</strong></p>
    <div class="path-result"><h3>Next steps</h3><ol class="plain-steps">${steps.map(t => `<li>${esc(t)}</li>`).join("")}</ol></div>` : `<p>${esc(P.chosen.none)}</p>`}</div>`;
}
function wireMyPath() {
  const card = document.getElementById("my-path"); if (!card) return;
  const redraw = () => { const y = window.scrollY; renderLog(); window.scrollTo(0, y); };
  card.querySelectorAll('input[name="path-chosen"]').forEach(r => r.onchange = () => { const m = myPath(); m.chosen = r.value; saveMyPath(m); redraw(); });
  document.getElementById("my-path-fold").ontoggle = e => { if (e.target.open) myPathOpen.add("card"); else myPathOpen.delete("card"); };
  card.querySelectorAll("details[data-path]").forEach(d => d.ontoggle = () => { if (d.open) myPathOpen.add(d.dataset.path); else myPathOpen.delete(d.dataset.path); });
  card.querySelectorAll('input[name="path-setting"]').forEach(r => r.onchange = () => { const m = myPath(); m.setting = r.value; saveMyPath(m); redraw(); });
  card.querySelectorAll("input[data-ready]").forEach(r => r.onchange = () => { const m = myPath(); m.readiness = { ...(m.readiness || {}), [r.dataset.ready]: r.value }; saveMyPath(m); redraw(); });
  card.querySelector("#path-joined").onchange = e => { const m = myPath(); if (e.target.checked) m.joinedOn = today(); else delete m.joinedOn; saveMyPath(m); redraw(); };
  card.querySelector("#path-state").onchange = e => { const m = myPath(); m.state = e.target.value; saveMyPath(m); redraw(); };
  card.querySelectorAll('input[name="path-style"]').forEach(c => c.onchange = () => {
    const m = myPath(); m.styles = [...card.querySelectorAll('input[name="path-style"]:checked')].map(i => i.value); saveMyPath(m); redraw();
  });
}

// Form 201 reference copy: NARM's rule first, then her dates on a stamped copy plus a clean blank Form 201.
function f201ReferenceConfirm() {
  const C = R.form201Reference;
  const box = document.createElement("div");
  box.className = "popup";
  box.innerHTML = `<div class="card stack" role="dialog" aria-modal="true"><h2>Before you print</h2><p>${esc(C.warning)}</p>
    <p class="error" hidden></p>
    <button class="primary" type="button" data-ok>I understand, print the reference copy</button>
    <button class="ghost" type="button" data-cancel style="width:100%">Cancel</button></div>`;
  document.body.appendChild(box);
  box.querySelector("[data-cancel]").onclick = () => box.remove();
  box.querySelector("[data-ok]").onclick = async e => {
    const btn = e.currentTarget, err = box.querySelector(".error");
    btn.disabled = true; btn.textContent = "Making your reference copy…";
    try { downloadPdf(await f201ReferencePdf(), `Form201-REFERENCE-COPY-${today()}.pdf`); box.remove(); }
    catch (ex) { err.textContent = "Sorry, it couldn't be made. Please try again."; err.hidden = false; btn.disabled = false; btn.textContent = "I understand, print the reference copy"; }
  };
}
async function f201ReferencePdf() {
  const C = R.form201Reference;
  const { PDFDocument, StandardFonts, rgb, degrees } = await loadPdfLib();
  const blank = await (await fetch(C.file)).arrayBuffer();
  const pos = await (await fetch(C.positions)).json();
  const pdf = await PDFDocument.load(blank, { ignoreEncryption: true });
  const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pages = pdf.getPages();
  const data = loadF201();
  for (const [id, d] of Object.entries(data)) {
    const at = pos[id]; if (!at) continue;
    const [pi, top, bottom, kx] = at, page = pages[pi], H = page.getHeight();
    [["k", kx], ["s", kx + C.skillOffset]].forEach(([c, x]) => {
      if (d[c]) page.drawText(usDate(d[c]), { x: x + 4, y: H - (top + bottom) / 2 - C.dateSize * 0.35, size: C.dateSize, font, color: rgb(0, 0, 0) });
    });
  }
  const red = rgb(0.75, 0.1, 0.1);
  for (const page of pages) {
    const { width: W, height: H } = page.getSize();
    const top = `${C.stamp}. ${C.stampNote}`;
    let size = 9; while (size > 6 && bold.widthOfTextAtSize(top, size) > W - 40) size -= 0.5;
    page.drawText(top, { x: (W - bold.widthOfTextAtSize(top, size)) / 2, y: H - 18, size, font: bold, color: red });
    const big = 34, wBig = bold.widthOfTextAtSize(C.stamp, big);
    page.drawText(C.stamp, { x: W / 2 - wBig / 2 * Math.SQRT1_2, y: H / 2 - wBig / 2 * Math.SQRT1_2, size: big, font: bold, color: red, opacity: 0.18, rotate: degrees(45) });
  }
  // A clean blank Form 201 after the reference copy, for the preceptor to date and initial by hand.
  const clean = await PDFDocument.load(blank, { ignoreEncryption: true });
  (await pdf.copyPages(clean, clean.getPageIndices())).forEach(pg => pdf.addPage(pg));
  return pdf.save();
}

// Every NARM form in one PDF: filled forms with her picks, then the blank ones.
async function allFormsPdf() {
  const { PDFDocument } = await loadPdfLib();
  const out = await PDFDocument.create();
  for (const id of R.printAllOrder) {
    let bytes;
    if (R.forms[id]) { const P = formPicks(id); bytes = await fillForm(id, P.rows, P.detailRecs); }
    else bytes = await (await fetch(R.blankForms.find(f => f.id === id).file)).arrayBuffer();
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    (await out.copyPages(doc, doc.getPageIndices())).forEach(pg => out.addPage(pg));
  }
  return out.save();
}
function downloadPdf(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// ---------- FORM GENERATION: NARM forms filled from her logs ----------
// She picks which logs go on each table (first eligible ones ticked, always in date order); the app types them onto
// its copy of NARM's blank form and downloads the whole form. Logs outside NARM's 10-year span (counted back from her
// latest Phase 1 to 3 clinical) are greyed out and can't be picked.
// Never typed: her name, email, phone (until accounts exist), any part of an SSN, any initials or signatures.
const usDate = d => { const [y, m, dd] = d.split("-"); return `${m}/${dd}/${y}`; };
const shortDate = d => { const [y, m, dd] = d.split("-"); return `${m}/${dd}/${y.slice(2)}`; };
const observerRoleText = rec => rec.observerCapacity === "other" ? (rec.observerOther || "") : rec.observerCapacity ? labelOf("observerCapacity", rec.observerCapacity) : "";
const siteCode = v => R.siteCodes[v] || R.otherSiteCode;
const yn = b => b ? "Y" : "N";

// Logs that count toward a requirement, in date order, marked when outside the 10-year window.
function formCandidates(reqId, exclude) {
  const list = clinicalLogs();
  const s = E.summarize(list, engineOptions());
  const outside = new Set(s.span.outsideWindow);
  return [...s.results.entries()]
    .filter(([rec, r]) => r.counts.some(c => c.req.id === reqId) && !(exclude && E.matches(exclude, rec)))
    .map(([rec, r]) => ({ rec, outside: outside.has(rec), reqs: new Set(r.counts.map(c => c.req.id)) }))
    .sort((a, b) => a.rec.date.localeCompare(b.rec.date) || (a.rec.createdAt || "").localeCompare(b.rec.createdAt || ""));
}

// "Skills demonstrated" / "performed": the Form 201 groups dated from this log; if none, the tasks she ticked.
function skillsText(rec) {
  const data = loadF201();
  const dated = new Set(Object.entries(data).filter(([, d]) => d.kLog === rec.id || d.sLog === rec.id).map(([id]) => id));
  const groups = dated.size ? F201L.groups.filter(g => g.items.some(i => dated.has(i))).map(g => g.name) : [];
  if (groups.length) return groups.join(", ");
  const all = [...Object.values(R.options.assistTasks), ...Object.values(R.options.primaryTasks)].flat();
  const labels = [...(rec.assistTasks || []), ...(rec.primaryTasks || [])].map(t => (all.find(o => o.value === t) || {}).label).filter(Boolean);
  // "Assisted with timekeeping, charting, vitals" reads better and fits the narrow column
  const lead = "Assisted with ";
  return labels.length > 1 && labels.every(l => l.startsWith(lead)) ? lead + labels.map(l => l.slice(lead.length)).join(", ") : labels.join(", ");
}

// Every visit logged for this client, in any role, goes with the birth (Tiney, Dec 8 2026).
function clientVisits(rec) {
  const code = E.normalise(rec.clientCode);
  const same = clinicalLogs().filter(r => r !== rec && E.normalise(r.clientCode) === code);
  const pren = same.filter(r => r.kind === "prenatal" && r.date < rec.date);
  return {
    initial: pren.some(r => r.prenatalType === "initial"),
    visits: pren.length,
    newborn: same.some(r => r.kind === "newborn-exam" && r.date >= rec.date),
    pp: same.filter(r => r.kind === "postpartum" && r.date >= rec.date).length,
    transport: !!(rec.transfer && rec.transfer.who && rec.transfer.who !== "none")
  };
}

// Form 200: her visits as Primary for this client (the ones that make it Continuity of Care), in date order.
function cocVisits(rec) {
  const code = E.normalise(rec.clientCode);
  const s = E.summarize(clinicalLogs(), engineOptions());
  const mine = [...s.results.entries()].filter(([r, x]) => r !== rec && E.normalise(r.clientCode) === code && x.effectiveRole === "primary").map(([r]) => r)
    .sort((a, b) => (a.date + (a.examTime || "")).localeCompare(b.date + (b.examTime || "")));
  return {
    prenatals: mine.filter(r => r.kind === "prenatal" && r.date < rec.date),
    newborns: mine.filter(r => r.kind === "newborn-exam" && r.date >= rec.date),
    postpartums: mine.filter(r => r.kind === "postpartum" && r.date >= rec.date)
  };
}
// Five prenatals for the detail page: all of them if 5 or fewer, else first, last and 3 spread in between.
function fivePrenatals(list) {
  if (list.length <= 5) return list;
  return [0, 1, 2, 3, 4].map(k => list[Math.round(k * (list.length - 1) / 4)]);
}

// What goes in each cell, per form and table.
const FORM_CELLS = {
  "110": {
    births: rec => ({ clientCode: rec.clientCode, date: usDate(rec.date), planned: siteCode(rec.intendedSetting),
      actual: siteCode(rec.actualSetting || rec.intendedSetting), role: observerRoleText(rec) })
  },
  "111": {
    births: rec => { const v = clientVisits(rec);
      return { clientCode: rec.clientCode, initial: yn(v.initial), visits: String(v.visits), site: siteCode(rec.actualSetting || rec.intendedSetting),
        date: shortDate(rec.date), newborn: yn(v.newborn), pp: String(v.pp), transport: yn(v.transport), skills: skillsText(rec),
        _sum: { initial: v.initial ? 1 : 0, visits: v.visits, newborn: v.newborn ? 1 : 0, pp: v.pp, transport: v.transport ? 1 : 0 } }; },
    prenatals: rec => ({ clientCode: rec.clientCode, date: usDate(rec.date), initial: yn(rec.prenatalType === "initial"), skills: skillsText(rec) }),
    newborns: rec => ({ clientCode: rec.clientCode, date: usDate(rec.date), skills: skillsText(rec) }),
    postpartums: rec => ({ clientCode: rec.clientCode, date: usDate(rec.date), skills: skillsText(rec) })
  },
  "112": {
    births: (rec, item) => ({ ...FORM_CELLS["111"].births(rec), _ooh: item.reqs.has("p3-community") ? 1 : 0 }),
    initials: rec => ({ clientCode: rec.clientCode, date: usDate(rec.date), skills: skillsText(rec) }),
    prenatals: rec => ({ clientCode: rec.clientCode, date: usDate(rec.date) }),
    newborns: rec => ({ clientCode: rec.clientCode, birth: rec.birthDate ? `${shortDate(rec.birthDate)} ${rec.birthTime || ""}`.trim() : "",
      date: shortDate(rec.date), time: rec.examTime || "", skills: skillsText(rec) }),
    postpartums: rec => ({ clientCode: rec.clientCode, date: usDate(rec.date) })
  },
  "113": {
    births: rec => FORM_CELLS["111"].births(rec)
  },
  "200": {
    births: rec => { const v = cocVisits(rec), pn = v.prenatals;
      return { clientCode: rec.clientCode, visits: String(pn.length), first: pn.length ? shortDate(pn[0].date) : "",
        last: pn.length ? shortDate(pn[pn.length - 1].date) : "", site: siteCode(rec.actualSetting || rec.intendedSetting),
        date: shortDate(rec.date), newborn: yn(v.newborns.length), pp: String(v.postpartums.length) }; }
  }
};
// Form 200 pages 2 and 3: chart details of one COC birth.
function cocDetail(rec) {
  const v = cocVisits(rec), at = (d, t) => usDate(d) + (t ? ` at ${t}` : "");
  const nb = v.newborns[0], pp = v.postpartums;
  return {
    clientCode: rec.clientCode,
    prenatals: fivePrenatals(v.prenatals).map(p => usDate(p.date) + (typeof p.gestationalWeeks === "number" ? ` · ${p.gestationalWeeks} weeks` : "")),
    birth: at(rec.date, rec.birthTime), site: siteCode(rec.actualSetting || rec.intendedSetting), tasks: skillsText(rec),
    newborn: nb ? at(nb.date, nb.examTime) : "", pp1: pp[0] ? usDate(pp[0].date) : "", pp2: pp[1] ? usDate(pp[1].date) : ""
  };
}

// Form 102: every birth she logged, by the role it counts as and where the baby was born.
function birthTotals() {
  const s = E.summarize(clinicalLogs(), engineOptions());
  const roles = ["observer", "assistant", "primary", "primaryUK"], cols = ["home", "birth-center", "hospital", "abroad"];
  const grid = Object.fromEntries(roles.map(r => [r, Object.fromEntries(cols.map(c => [c, 0]))]));
  const transports = Object.fromEntries(roles.map(r => [r, 0]));
  const dates = [];
  for (const [rec, r] of s.results) {
    if (rec.kind !== "birth") continue;
    const role = r.effectiveRole === "primary" ? "primary" : r.effectiveRole === "assistant" ? "assistant" : "observer";
    let where = r.setting || rec.actualSetting || rec.intendedSetting;
    if (!["home", "birth-center", "hospital"].includes(where)) where = rec.intendedSetting;
    if (rec.country === "elsewhere") where = "abroad";
    if (grid[role][where] === undefined) where = "home";
    grid[role][where]++;
    if (r.outcome === "intrapartum-transport") transports[role]++;
    dates.push(rec.date);
  }
  dates.sort();
  return { roles, cols, grid, transports, first: dates[0], last: dates[dates.length - 1],
    rowTotal: r => cols.reduce((n, c) => n + grid[r][c], 0), total: roles.reduce((n, r) => n + cols.reduce((m, c) => m + grid[r][c], 0), 0) };
}

function pickerLine(formId, t, rec) {
  const site = v => labelOf("actualSetting", v);
  if (formId === "110") {
    const role = observerRoleText(rec);
    return `${esc(site(rec.intendedSetting))}${rec.actualSetting && rec.actualSetting !== rec.intendedSetting ? ` → born ${esc(site(rec.actualSetting).toLowerCase())}` : ""}
      · ${role ? esc(role) : "Your role isn't recorded: edit this log to add it"}`;
  }
  const p = loadPreceptors().find(x => x.id === rec.preceptorId);
  const bits = [];
  if (t.key === "prenatals") bits.push(labelOf("prenatalType", rec.prenatalType));
  if (t.key === "births") bits.push(site(rec.actualSetting || rec.intendedSetting));
  bits.push(p ? esc(p.name) : "No preceptor linked");
  return bits.join(" · ");
}

// What goes on a form: her saved picks (settings.formPicks), or the first eligible ones in date order.
// Saved so "Print every form" uses the same picks she made on each form's screen.
function formPicks(formId) {
  const F = R.forms[formId], saved = (loadSettings().formPicks || {})[formId] || {};
  const tables = F.tables.map(t => {
    // Phase 4 only (Credentialing without Apprenticing): Form 113 takes every Phase 4 birth, not those after the first 20.
    const p4only = t.after && primaryOnlyLog();
    let items = formCandidates(p4only ? R.phase4.id : t.from, t.exclude);
    if (t.after && !p4only) items = items.filter(b => !b.outside).slice(t.after);   // e.g. Phase 4: Primary births after the first 20
    const ok = items.filter(b => !b.outside).map(b => b.rec.id);
    const picked = new Set(saved[t.key] ? saved[t.key].filter(id => ok.includes(id)).slice(0, t.rows) : ok.slice(0, t.rows));
    return { t, items, picked };
  });
  const rows = Object.fromEntries(tables.map(({ t, items, picked }) => [t.key, items.filter(b => picked.has(b.rec.id) && !b.outside)]));
  let onPage1 = [], detail = new Set(), detailRecs = [];
  if (F.details) {
    onPage1 = rows[tables[0].t.key].map(b => b.rec);
    const ids = onPage1.map(r => r.id);
    detail = new Set(saved._detail ? saved._detail.filter(id => ids.includes(id)).slice(0, F.details.count) : ids.slice(0, F.details.count));
    detailRecs = onPage1.filter(r => detail.has(r.id));
  }
  return { tables, rows, onPage1, detail, detailRecs };
}
function saveFormPicks(formId, tables, detail) {
  const st = loadSettings();
  st.formPicks = { ...(st.formPicks || {}), [formId]: { ...Object.fromEntries(tables.map(x => [x.t.key, [...x.picked]])), ...(detail ? { _detail: [...detail] } : {}) } };
  saveSettings(st);
}

function renderFormPicker(formId) {
  const F = R.forms[formId];
  const P = formPicks(formId), tables = P.tables;
  let html = `<button class="back" id="back">‹ Back</button><h1>Fill ${esc(F.title)}</h1>
    <div class="card"><p>NARM's ${esc(F.name)} form (${esc(F.version)}). ${F.summary ? "Every birth you've logged, in any role, is counted." : "Pick what goes on it; everything is listed in date order."}</p></div>`;
  if (F.summary) {
    const b = birthTotals(), lab = { observer: "Observed", assistant: "Assistant", primary: "Primary", primaryUK: "Primary (UK, CNM/CM only)" };
    html += `<div class="card"><h2>Births by role and place</h2><table class="f102"><tr><th></th><th>Home</th><th>Birth center</th><th>Hospital</th><th>Out of country</th><th>Total</th></tr>
      ${b.roles.map(r => `<tr><th>${lab[r]}</th>${b.cols.map(c => `<td>${b.grid[r][c]}</td>`).join("")}<td>${b.rowTotal(r)}</td></tr>`).join("")}
      <tr><th colspan="5">All births attended</th><td>${b.total}</td></tr></table>
      <p class="muted">Transports: ${b.transports.observer} observed, ${b.transports.assistant} as Assistant, ${b.transports.primary} as Primary.</p>
      ${b.first ? `<p class="muted">From ${esc(b.first)} to ${esc(b.last)}.</p>` : ""}</div>`;
  }
  for (const { t, items, picked } of tables) {
    const full = picked.size >= t.rows;
    html += `<div class="card"><h2>${esc(t.label)}</h2><p class="muted">Up to ${t.rows}. ${picked.size} picked.</p>`;
    if (!items.length) html += `<p class="muted">Nothing logged yet that counts here.</p>`;
    html += items.map(({ rec, outside }) => `<label class="toggle f110-row${outside ? " out" : ""}"><input type="checkbox" data-table="${t.key}" data-pick="${esc(rec.id)}"
        ${picked.has(rec.id) ? "checked" : ""} ${outside || (full && !picked.has(rec.id)) ? "disabled" : ""}>
      <span><strong>${esc(rec.date)} · ${esc(rec.clientCode)}</strong><br><span class="muted">${pickerLine(formId, t, rec)}</span>
      ${outside ? `<br><span class="muted">Outside the 10-year window</span>` : ""}</span></label>`).join("");
    const chosen = items.filter(b => picked.has(b.rec.id)).map(b => b.rec);
    if (t.minInitial && chosen.length && chosen.filter(r => r.prenatalType === "initial").length < t.minInitial)
      html += block("check", "Watch out", `NARM needs at least ${t.minInitial} initial prenatal exams on this form.`);
    if (t.maxTransports && chosen.filter(r => clientVisits(r).transport).length > t.maxTransports)
      html += block("check", "Watch out", `NARM allows no more than ${t.maxTransports} transports on this form.`);
    if (t.noTransports && chosen.some(r => clientVisits(r).transport))
      html += block("check", "Watch out", "NARM doesn't accept transports as Continuity of Care births. Untick any birth that was a transport.");
    if (t.minOutOfHospital && chosen.length) {
      const ooh = items.filter(b => picked.has(b.rec.id) && b.reqs.has("p3-community")).length;
      if (ooh < t.minOutOfHospital) html += block("check", "Watch out", `${ooh} out-of-hospital birth${ooh === 1 ? "" : "s"} picked. NARM needs at least ${t.minOutOfHospital} on this form.`);
    }
    html += `</div>`;
  }
  if (F.details) {
    const D = F.details, onPage1 = P.onPage1, det = P.detail;
    const full = det.size >= D.count;
    html += `<div class="card"><h2>${esc(D.label)}</h2><p class="muted">Pick ${D.count} of the births above for the chart details. ${det.size} picked.</p>`;
    if (!onPage1.length) html += `<p class="muted">Pick births above first.</p>`;
    html += onPage1.map(r => `<label class="toggle f110-row"><input type="checkbox" data-detail="${esc(r.id)}" ${det.has(r.id) ? "checked" : ""} ${full && !det.has(r.id) ? "disabled" : ""}>
      <span><strong>${esc(r.date)} · ${esc(r.clientCode)}</strong></span></label>`).join("");
    html += `</div>`;
  }
  const any = F.summary ? true : tables.some(x => x.picked.size);
  html += `<div class="card"><button class="primary" id="make-form" ${any ? "" : "disabled"}>Make my ${esc(F.title)} (PDF)</button>
      <p class="error" id="form-error" hidden></p>
      <p class="muted">The whole form is included, filled in where the app can. Left for you and your preceptors to fill in by hand: your name, email and phone, the last four digits of your Social Security number, every initial and signature${formId === "110" ? ", and page 2 (your witnesses)" : formId === "102" ? ", and the death rows (with a separate sheet if needed)" : formId === "200" ? ", and the arrival and departure times at each birth (from the chart)" : ", and anything the app doesn't know"}.</p></div>`;
  view.innerHTML = html + disclaimer();
  document.getElementById("back").onclick = () => { progState = { step: "home" }; renderProgress(); };
  view.querySelectorAll("[data-pick]").forEach(c => c.onchange = () => {
    const set = tables.find(x => x.t.key === c.dataset.table).picked;
    if (c.checked) set.add(c.dataset.pick); else set.delete(c.dataset.pick);
    saveFormPicks(formId, tables, F.details && P.detail);
    const y = window.scrollY; renderFormPicker(formId); window.scrollTo(0, y);
  });
  view.querySelectorAll("[data-detail]").forEach(c => c.onchange = () => {
    if (c.checked) P.detail.add(c.dataset.detail); else P.detail.delete(c.dataset.detail);
    saveFormPicks(formId, tables, P.detail);
    const y = window.scrollY; renderFormPicker(formId); window.scrollTo(0, y);
  });
  document.getElementById("make-form").onclick = async e => {
    const btn = e.currentTarget, err = document.getElementById("form-error");
    btn.disabled = true; btn.textContent = "Making your form…"; err.hidden = true;
    try {
      downloadPdf(await fillForm(formId, P.rows, P.detailRecs), `Form${formId}-filled-${today()}.pdf`);
    } catch (ex) {
      err.textContent = "Sorry, the form couldn't be made. Please try again.";
      err.hidden = false;
    }
    btn.disabled = false; btn.textContent = `Make my ${F.title} (PDF)`;
  };
}

// The PDF tool is loaded only when she makes a form, so the app stays quick to open.
function loadPdfLib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  return new Promise((ok, fail) => {
    const sc = document.createElement("script");
    sc.src = "vendor/pdf-lib.min.js"; sc.onload = () => ok(window.PDFLib); sc.onerror = fail;
    document.head.appendChild(sc);
  });
}

async function fillForm(formId, rowsByTable, detailRecs = []) {
  const F = R.forms[formId], T = R.formText;
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const pdf = await PDFDocument.load(await (await fetch(F.file)).arrayBuffer(), { ignoreEncryption: true });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();
  const H = pages[0].getHeight();
  // One line if it fits (shrinking down to 7pt), else two lines, else shortened with "…".
  const draw = (page, raw, x, top, w, h) => {
    const text = String(raw).replace(/\s+/g, " ").trim();
    if (!text) return;
    const put = (t, size, lineTop) => page.drawText(t, { x, y: H - lineTop - size * 0.78, size, font, color: rgb(0, 0, 0) });
    const tall = h >= 2 * T.fontSize * 1.15 + 2;   // room for 2+ lines at full size: wrap before shrinking
    for (let size = T.fontSize; size >= (tall ? T.fontSize : 7); size -= 0.5)
      if (font.widthOfTextAtSize(text, size) <= w) return put(text, size, top + (h - size) / 2);
    const lines = (size, n) => {
      const words = text.split(" "), out = [""];
      for (const wd of words) {
        const tryLine = out[out.length - 1] ? out[out.length - 1] + " " + wd : wd;
        if (font.widthOfTextAtSize(tryLine, size) <= w) out[out.length - 1] = tryLine;
        else if (out.length < n) out.push(wd);
        else return null;
      }
      return out;
    };
    const maxLines = Math.max(1, Math.floor(h / (T.minFontSize * 1.15)));
    for (let size = tall ? T.fontSize : 7.5; size >= T.minFontSize; size -= 0.5) {
      const n = Math.min(maxLines, Math.floor((h - 2) / (size * 1.15)));
      const ls = n > 1 && lines(size, n);
      if (ls) { const start = top + (h - ls.length * size * 1.15) / 2; ls.forEach((l, i) => put(l, size, start + i * size * 1.15)); return; }
    }
    let t = text, size = T.minFontSize;
    while (t.length > 1 && font.widthOfTextAtSize(t + "…", size) > w) t = t.slice(0, -1);
    put(t + "…", size, top + (h - size) / 2);
  };

  const preceptorIds = [];
  for (const t of F.tables) {
    const page = pages[t.page], items = (rowsByTable[t.key] || []).slice(0, t.rows);
    const sums = {};
    let ooh = 0;
    items.forEach((item, i) => {
      const rec = item.rec;
      if (rec.preceptorId && !preceptorIds.includes(rec.preceptorId)) preceptorIds.push(rec.preceptorId);
      const cells = FORM_CELLS[formId][t.key](rec, item);
      Object.entries(cells._sum || {}).forEach(([k, n]) => sums[k] = (sums[k] || 0) + n);
      ooh += cells._ooh || 0;
      const right = t.rowsPerSide && i >= t.rowsPerSide;
      const cols = right ? t.rightColumns : t.columns, row = right ? i - t.rowsPerSide : i;
      for (const [k, c] of Object.entries(cols)) if (cells[k]) draw(page, cells[k], c.x, t.firstRowTop + row * t.rowHeight, c.w, t.rowHeight);
    });
    if (t.totals && items.length) t.totals.columns.forEach(k => draw(page, String(sums[k] || 0), t.columns[k].x, t.totals.top, t.columns[k].w, t.rowHeight));
    if (t.outOfHospital && items.length) draw(page, String(ooh), t.outOfHospital.x, t.outOfHospital.top, t.outOfHospital.w, t.rowHeight);
  }

  if (F.summary) {
    const S = F.summary, page = pages[S.page], b = birthTotals(), h = S.rowHeight, w = S.cellWidth;
    const cell = (v, x, top) => draw(page, String(v), x + 4, top, w - 8, h);
    for (const r of b.roles) {
      for (const c of b.cols) cell(b.grid[r][c], S.births.cols[c], S.births.rows[r]);
      cell(b.rowTotal(r), S.births.cols.total, S.births.rows[r]);
    }
    cell(b.total, S.births.grandTotal.x, S.births.grandTotal.top);
    for (const r of b.roles) cell(b.transports[r], S.transports.cols[r], S.transports.top);
    cell(b.roles.reduce((n, r) => n + b.transports[r], 0), S.transports.cols.total, S.transports.top);
    if (b.first) {
      const [fy, fm] = b.first.split("-"), [ly, lm] = b.last.split("-"), D = S.dates;
      [[fm, D.fromMonth], [fy, D.fromYear], [lm, D.toMonth], [ly, D.toYear]].forEach(([v, d]) => draw(page, v, d.x, d.top, d.w, 12));
    }
  }
  if (F.details) {
    const D = F.details;
    detailRecs.slice(0, D.count).forEach((rec, i) => {
      const page = pages[D.pages[i]], x = D.x[i], d = cocDetail(rec), rw = D.rows;
      const put = (v, [top, h]) => draw(page, v, x, top, D.w, h);
      ["clientCode", "birth", "site", "tasks", "newborn", "pp1", "pp2"].forEach(k => put(d[k], rw[k]));
      d.prenatals.forEach((v, j) => put(v, rw.prenatals[j]));
    });
  }
  if (F.preceptorList) {
    const L = F.preceptorList, page = pages[L.page], ps = loadPreceptors();
    preceptorIds.slice(0, L.rows).forEach((id, i) => {
      const p = ps.find(x => x.id === id); if (!p) return;
      const c = p.contact || {};
      const place = [c.address, [c.city, c.state].filter(Boolean).join(", "), c.zip].filter(Boolean).join(" ");
      const lines = [p.name + (p.credentialType ? ` (${p.credentialType})` : ""), place, [c.phone, c.email].filter(Boolean).join(" · ")].filter(Boolean);
      const top = L.firstRowTop + i * L.rowHeight + 6;
      lines.forEach((l, j) => draw(pages[L.page], l, L.x, top + j * 12, L.w, 12));
    });
  }
  if (F.perPreceptorPage !== undefined && preceptorIds.length > 1) {
    // One blank copy of the preceptor's own page for each preceptor, placed right after the first.
    const copies = await pdf.copyPages(pdf, Array(preceptorIds.length - 1).fill(F.perPreceptorPage));
    copies.forEach((pg, i) => pdf.insertPage(F.perPreceptorPage + 1 + i, pg));
  }
  return pdf.save();
}

// Clinical span as a slide rule: green between NARM's 2 and 10 years, red below or above.
function spanBarHtml(sp) {
  const { minYears: lo, maxYears: hi } = R.clinicalSpan, top = hi + 2;
  const years = sp.earliest ? sp.years : 0;
  const pct = v => Math.min(100, v / top * 100);
  const ok = sp.earliest && years >= lo && years <= hi;
  return `<div class="span-rule" role="img" aria-label="${years.toFixed(1)} years; needs ${lo} to ${hi}">
      <div class="span-track"><div class="span-zone" style="left:${pct(lo)}%;width:${pct(hi) - pct(lo)}%"></div>
        ${sp.earliest ? `<div class="span-fill ${ok ? "ok" : "out"}" style="width:${Math.max(2, pct(years))}%"></div>` : ""}</div>
      <div class="span-ticks"><span style="left:${pct(lo)}%">${lo} yrs</span><span style="left:${pct(hi)}%">${hi} yrs</span></div>
    </div>`;
}
let progState = { step: "home" };   // home | review
const phasesOpen = new Set();   // keeps phases open when she comes back to Progress

// ---------- FORM 201: Knowledge → Skill cue (on Home) ----------
// Items with a Knowledge date and no Skill date yet, grouped the way "Anything new today?" groups them.
function readyForSkillHtml() {
  const data = loadF201();
  const groupOf = {};
  F201L.groups.forEach(g => g.items.forEach(i => groupOf[i] = g.name));
  const byGroup = new Map();
  for (const item of F201.items) {
    const d = data[item.id];
    if (!d || !d.k || d.s) continue;
    const g = groupOf[item.id] || "Other";
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(item);
  }
  if (!byGroup.size) return "";
  const groups = [...byGroup].sort((a, b) => b[1].length - a[1].length);
  const total = groups.reduce((n, [, l]) => n + l.length, 0);
  const preview = groups.slice(0, 3).map(([g, l]) => `${esc(g)} (${l.length})`).join(" · ") + (groups.length > 3 ? " · …" : "");
  return `<div class="card"><h2>Ready to practice as a skill</h2>
    <p>${total} item${total === 1 ? "" : "s"} you've learned but haven't done yet</p>
    <details class="ready"><summary>${preview} ›</summary>
      ${groups.map(([g, l]) => `<details class="domain"><summary>${esc(g)}<span class="f-count">${l.length} item${l.length === 1 ? "" : "s"}</span></summary>
        ${l.map(i => `<div class="f-item"><span class="f-chain">${esc(f201Chain(i.id))}</span>
          <div><span class="f-num">${esc(i.id)}${i.sim ? "*" : ""}</span> ${esc(i.label)}</div>
          <div class="hint">Knowledge · ${esc(data[i.id].k)}</div></div>`).join("")}</details>`).join("")}
    </details></div>`;
}

// ---------- FORM 201: "Anything new today?" (after a log) ----------
// Offers the Form 201 items that fit this visit and are not dated yet in the chosen column.
// Ticked items get the visit's date and a link back to the log entry.
const F201L = R.form201Log;
function f201VisitTypes(rec) {
  if (rec.kind === "prenatal") return rec.prenatalType === "initial" ? ["initial", "prenatal"] : ["prenatal"];
  return [rec.kind];
}
function f201BundleKey(rec) { return rec.kind === "prenatal" && rec.prenatalType === "initial" ? "initial" : rec.kind; }
// Knowledge for Observer and Assistant, Skill for Primary (a birth the preceptor caught counts as Assistant)
function f201DefaultCol(rec) {
  if (rec.kind === "study") return rec.studyType === "simulation" ? "s" : "k";
  const list = clinicalLogs(), mine = list.find(x => x.id === rec.id);
  const r = mine && E.summarize(list, engineOptions()).results.get(mine);
  const role = r && r.roleChange ? "assistant" : rec.role;
  return R.form201Log.columnByRole[role] || "k";
}
function f201ByDayItem(rec) {
  if (rec.kind !== "postpartum") return null;
  const day = rec.within24Hours === "yes" ? 1 : Number(rec.daysAfterBirth);
  const hit = F201L.postpartumDays.find(([a, b]) => day >= a && day <= b);
  return hit ? hit[2] : null;
}
function f201Chain(id) {
  const parts = [];
  for (let p = F201.byId[id].parent; p; p = p.parent) parts.unshift(p.label);
  return parts.join(" › ");
}
function renderF201Today() {
  if (logState.record.kind === "study") return renderF201Search();
  const st = logState, rec = st.record, col = st.col;
  const colLabel = c => R.form201.columns.find(x => x.id === c).label;
  const data = loadF201();
  const isNew = id => !(data[id] && data[id][col]);
  const types = f201VisitTypes(rec), bundle = f201BundleKey(rec);
  const fits = F201L.groups.filter(g => g.types.some(t => types.includes(t)));
  const dayItem = f201ByDayItem(rec);
  if (!st.sel) { st.sel = new Set(dayItem && isNew(dayItem) ? [dayItem] : []); st.open = new Set(); st.picked = new Set(); }
  const sel = st.sel;
  const fresh = ids => ids.filter(isNew);
  const skill = fits.filter(g => g.kind === "group" && fresh(g.items).length);
  const unusual = fits.filter(g => (g.kind === "complication" || g.kind === "complaint") && fresh([...g.items, ...(g.also || []).flat()]).length);
  const bundleGroups = skill.filter(g => (g.bundles || []).includes(bundle));
  const bundleIds = [...new Set(bundleGroups.flatMap(g => fresh(g.items)))];
  const allIn = ids => ids.length && ids.every(i => sel.has(i));

  const itemRow = id => `<label class="f-pick"><input type="checkbox" data-item="${esc(id)}" ${sel.has(id) ? "checked" : ""}>
    <span><span class="f-chain">${esc(f201Chain(id))}</span><span class="f-num">${esc(id)}${F201.byId[id].sim ? "*" : ""}</span> ${esc(F201.byId[id].label)}</span></label>`;
  const itemsHtml = g => g.subs
    ? g.subs.map(([name, ids]) => fresh(ids).length ? `<div class="f-sub">${esc(name)}</div>${fresh(ids).map(itemRow).join("")}` : "").join("")
    : fresh(g.items).map(itemRow).join("");
  const key = g => g.kind + ":" + g.name;

  let html = `<button class="back" id="back">‹ Back</button><h1>Anything new today?</h1>
    <div class="card"><p class="muted">${esc(KINDS[rec.kind].title)} · ${esc(rec.date)} · ${esc(rec.clientCode)} · ${esc(labelOf("role", rec.role))}</p>
    <span class="q">Date these in the column</span>
    <div class="chips row">${R.form201.columns.map(c => `<label><input type="radio" name="f201col" value="${c.id}" ${c.id === col ? "checked" : ""}><span>${esc(c.label)}</span></label>`).join("")}</div>
    <p class="hint">Observer and Assistant visits usually go in Knowledge; Primary visits in Skill. Only items not yet dated in ${esc(colLabel(col))} are shown.</p></div>`;

  if (dayItem && isNew(dayItem)) html += `<div class="card"><h2>Visit timing</h2>${itemRow(dayItem)}</div>`;
  if (bundleIds.length) html += `<div class="card"><button class="${allIn(bundleIds) ? "primary" : "ghost"}" id="bundle" style="width:100%">
      ${allIn(bundleIds) ? "✓ " : ""}${esc(F201L.bundles[bundle])} <span class="hint">(${bundleIds.length} items)</span></button>
      <p class="hint" style="margin-top:8px">One tap ticks every routine group below. Open a group to untick items.</p></div>`;
  if (skill.length) html += `<div class="card"><h2>What did you do?</h2>${skill.map((g, i) => {
    const ids = fresh(g.items);
    return `<div class="f-group"><label class="toggle"><input type="checkbox" data-group="${i}" ${allIn(ids) ? "checked" : ""}>
      <span><strong>${esc(g.name)}</strong> <span class="hint">${ids.filter(x => sel.has(x)).length} of ${ids.length}</span></span></label>
      <details data-key="${esc(key(g))}" ${st.open.has(key(g)) ? "open" : ""}><summary>See items</summary>${itemsHtml(g)}</details></div>`;
  }).join("")}</div>`;
  if (unusual.length) {
    const part = (kind, title) => {
      const list = unusual.filter(g => g.kind === kind);
      if (!list.length) return "";
      return `<details class="domain" data-key="${kind}s" ${st.open.has(kind + "s") ? "open" : ""}><summary>${title}<span class="f-count">${list.length} to choose from</span></summary>
        ${list.map(g => {
          const on = st.picked.has(key(g));
          const also = [...new Set((g.also || []).flat())].filter(isNew).filter(x => !g.items.includes(x));
          return `<div class="f-group"><label class="toggle"><input type="checkbox" data-pick="${esc(key(g))}" ${on ? "checked" : ""}><span>${esc(g.name)}</span></label>
            ${on ? `<div class="f-picked">${fresh(g.items).map(itemRow).join("")}${also.length ? `<div class="f-sub">Also check</div>${also.map(itemRow).join("")}` : ""}</div>` : ""}</div>`;
        }).join("")}</details>`;
    };
    html += `<div class="card"><h2>Anything unusual?</h2><p class="hint">Tick what came up, then tick the items you did.</p>
      ${part("complication", "Complications")}${part("complaint", "Common complaints")}</div>`;
  }
  if (!dayItem && !bundleIds.length && !skill.length && !unusual.length)
    html += `<div class="card"><p>Everything for this kind of visit is already dated in ${esc(colLabel(col))}.</p></div>`;
  html += `<div class="stack"><button class="primary" id="f201-save" ${sel.size ? "" : "disabled"}>Save ${sel.size} date${sel.size === 1 ? "" : "s"}</button>
    <button class="ghost" id="f201-skip" style="width:100%">Not now</button></div>`;
  view.innerHTML = html + disclaimer();

  const keepScroll = () => { const y = window.scrollY; renderF201Today(); window.scrollTo(0, y); };
  const backToResult = saved => {
    if (st.from === "list") logState = { step: "list", note: saved ? `${saved} item${saved === 1 ? "" : "s"} dated from your ${KINDS[rec.kind].title.toLowerCase()} log of ${rec.date}.` : null };
    else logState = { step: "result", record: rec, f201Saved: saved || logState.f201Saved };
    renderLog(); window.scrollTo(0, 0);
  };
  document.getElementById("back").onclick = () => backToResult();
  document.getElementById("f201-skip").onclick = () => backToResult();
  view.querySelectorAll('input[name="f201col"]').forEach(r => r.onchange = () => { st.col = r.value; st.sel = null; keepScroll(); });
  view.querySelectorAll("details[data-key]").forEach(d => d.ontoggle = () => { if (d.open) st.open.add(d.dataset.key); else st.open.delete(d.dataset.key); });
  view.querySelectorAll("input[data-item]").forEach(b => b.onchange = () => { if (b.checked) sel.add(b.dataset.item); else sel.delete(b.dataset.item); keepScroll(); });
  view.querySelectorAll("input[data-group]").forEach(b => b.onchange = () => {
    const ids = fresh(skill[+b.dataset.group].items); ids.forEach(i => b.checked ? sel.add(i) : sel.delete(i)); keepScroll();
  });
  view.querySelectorAll("input[data-pick]").forEach(b => b.onchange = () => {
    if (b.checked) st.picked.add(b.dataset.pick); else st.picked.delete(b.dataset.pick); keepScroll();
  });
  const bb = document.getElementById("bundle");
  if (bb) bb.onclick = () => { const on = allIn(bundleIds); bundleIds.forEach(i => on ? sel.delete(i) : sel.add(i)); keepScroll(); };
  document.getElementById("f201-save").onclick = () => {
    const d = loadF201();
    sel.forEach(id => { const e = d[id] || {}; e[col] = rec.date; e[col + "Log"] = rec.id; d[id] = e; });
    saveF201(d);
    backToResult(sel.size);
  };
}

// ---------- FORM 201: "Go over with a preceptor" (on Progress) ----------
// Each preceptor initials only what she supervised, so dates are sorted by the preceptor on the linked log.
// Dates typed by hand, or from a log with no preceptor, go under "Not linked to a preceptor".
const F201_NONE = "none";
function f201Entries() {
  const data = loadF201();
  const logs = Object.fromEntries(loadLogs().map(r => [r.id, r]));
  const out = [];
  for (const item of F201.items) {
    const d = data[item.id];
    if (!d) continue;
    for (const c of R.form201.columns) {
      if (!d[c.id]) continue;
      const log = logs[d[c.id + "Log"]];
      out.push({ id: item.id, col: c, date: d[c.id], log, preceptorId: (log && log.preceptorId) || F201_NONE });
    }
  }
  return out;
}
function renderF201Review() {
  const settings = loadSettings();
  const meetings = settings.f201Meetings || {};
  const ps = loadPreceptors();
  const who = [...ps.map(p => ({ id: p.id, name: p.name })), { id: F201_NONE, name: "Not linked to a preceptor" }];
  const st = progState;
  if (!st.who) st.who = who[0].id;
  const last = meetings[st.who] || "";
  const name = (who.find(w => w.id === st.who) || who[who.length - 1]).name;
  const entries = f201Entries().filter(e => e.preceptorId === st.who && (!last || e.date > last));

  let html = `<button class="back" id="back">‹ Back</button><h1>Go over with a preceptor</h1>
    <div class="card"><span class="q">Preceptor</span>
    <div class="chips">${who.map(w => `<label><input type="radio" name="who" value="${esc(w.id)}" ${w.id === st.who ? "checked" : ""}><span>${esc(w.name)}</span></label>`).join("")}</div>
    <p class="muted" style="margin-top:12px">${last ? `Last meeting: ${esc(last)}. Showing what you dated after that.` : "No meeting marked yet. Showing everything you've dated."}</p></div>`;
  html += `<div class="card"><h2>${entries.length} to go over</h2>`;
  if (!entries.length) html += `<p class="muted">Nothing new${last ? " since your last meeting" : ""}.</p>`;
  let section = null;
  for (const e of entries) {
    const root = F201.byId[e.id.split(".")[0]];
    if (root !== section) { section = root; html += `<h3>${esc(root.id)} ${esc(root.label)}</h3>`; }
    const item = F201.byId[e.id];
    html += `<div class="f-item"><span class="f-chain">${esc(f201Chain(e.id))}</span>
      <div><span class="f-num">${esc(e.id)}${item.sim ? "*" : ""}</span> ${esc(item.label)}</div>
      <div class="hint">${esc(e.col.label)} · ${esc(e.date)}${e.log ? ` · from your ${esc(KINDS[e.log.kind].title.toLowerCase())} log` : ""}</div></div>`;
  }
  const offerP = st.offer && ps.find(p => p.id === st.who);
  if (offerP) html += `</div><div class="card">${checkinOfferHtml(offerP)}`;
  html += `</div><div class="stack"><button class="primary" id="met">We went over these today</button>
    ${last ? `<button class="ghost" id="show-all" style="width:100%">Show everything for ${esc(name)}</button>` : ""}</div>`;
  view.innerHTML = html + disclaimer();

  document.getElementById("back").onclick = () => { progState = { step: "home" }; renderProgress(); };
  view.querySelectorAll('input[name="who"]').forEach(r => r.onchange = () => { st.who = r.value; st.offer = false; renderF201Review(); });
  document.getElementById("met").onclick = () => {
    markMet(st.who); st.offer = st.who !== F201_NONE;
    renderF201Review(); window.scrollTo(0, 0);
  };
  view.querySelectorAll("[data-q-checkin]").forEach(b => b.onclick = () => startQuarterlyCheckin(b.dataset.qCheckin));
  view.querySelectorAll("[data-q-later]").forEach(b => b.onclick = () => { st.offer = false; renderF201Review(); });
  const all = document.getElementById("show-all");
  if (all) all.onclick = () => {
    if (!confirm(`Clear the last meeting date for ${name} and show everything?`)) return;
    const s2 = loadSettings(); delete (s2.f201Meetings || {})[st.who]; saveSettings(s2); renderF201Review();
  };
}

// Study or simulation: search all Form 201 items and tick what she studied or practiced.
function renderF201Search() {
  const st = logState, rec = st.record, col = st.col;
  const data = loadF201();
  const isNew = id => !(data[id] && data[id][col]);
  if (!st.sel) { st.sel = new Set(); st.q = ""; }
  const sel = st.sel;
  const leaves = F201.items.filter(i => !i.kids.length);
  const sim = rec.studyType === "simulation";
  const row = i => `<label class="f-pick"><input type="checkbox" data-item="${esc(i.id)}" ${sel.has(i.id) ? "checked" : ""}>
    <span><span class="f-chain">${esc(f201Chain(i.id))}</span><span class="f-num">${esc(i.id)}${i.sim ? "*" : ""}</span> ${esc(i.label)}
    ${sim && col === "s" && !i.sim ? `<span class="f-warn">NARM allows simulation only for * items</span>` : ""}</span></label>`;
  const results = () => {
    const words = st.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length || st.q.trim().length < 2) return `<p class="hint">Type at least 2 letters, for example "breech" or "suturing".</p>`;
    const hits = leaves.filter(i => isNew(i.id) && !sel.has(i.id) && words.every(w => (i.id + " " + i.label + " " + f201Chain(i.id)).toLowerCase().includes(w)));
    if (!hits.length) return `<p class="hint">No undated items match.</p>`;
    return hits.slice(0, 40).map(row).join("") + (hits.length > 40 ? `<p class="hint">${hits.length - 40} more. Type more to narrow it down.</p>` : "");
  };
  const picked = [...sel].map(id => F201.byId[id]);

  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>What did you ${sim ? "practice" : "study"}?</h1>
    <div class="card"><p class="muted">${esc(labelOf("studyType", rec.studyType))} · ${esc(rec.date)}</p>
    <span class="q">Date these in the column</span>
    <div class="chips row">${R.form201.columns.map(c => `<label><input type="radio" name="f201col" value="${c.id}" ${c.id === col ? "checked" : ""}><span>${esc(c.label)}</span></label>`).join("")}</div></div>
    ${picked.length ? `<div class="card"><h2>Ticked (${picked.length})</h2>${picked.map(row).join("")}</div>` : ""}
    <div class="card"><h2>Search Form 201</h2><input type="text" id="f201-q" placeholder="Search by word or number" autocomplete="off" value="${esc(st.q)}">
      <div id="f201-results" style="margin-top:8px">${results()}</div></div>
    <div class="stack"><button class="primary" id="f201-save" ${sel.size ? "" : "disabled"}>Save ${sel.size} date${sel.size === 1 ? "" : "s"}</button>
      <button class="ghost" id="f201-skip" style="width:100%">Not now</button></div>` + disclaimer();

  const wireBoxes = root => root.querySelectorAll("input[data-item]").forEach(b => b.onchange = () => {
    if (b.checked) sel.add(b.dataset.item); else sel.delete(b.dataset.item);
    const y = window.scrollY; renderF201Search(); window.scrollTo(0, y);
  });
  wireBoxes(view);
  const q = document.getElementById("f201-q");
  q.oninput = () => { st.q = q.value; const box = document.getElementById("f201-results"); box.innerHTML = results(); wireBoxes(box); };
  const leave = saved => { logState = { step: "list", note: saved ? `${saved} item${saved === 1 ? "" : "s"} dated from your ${labelOf("studyType", rec.studyType).toLowerCase()} on ${rec.date}.` : null }; renderLog(); window.scrollTo(0, 0); };
  document.getElementById("back").onclick = () => leave();
  document.getElementById("f201-skip").onclick = () => leave();
  view.querySelectorAll('input[name="f201col"]').forEach(r => r.onchange = () => { st.col = r.value; st.sel = null; renderF201Search(); });
  document.getElementById("f201-save").onclick = () => {
    const d = loadF201();
    sel.forEach(id => { const e = d[id] || {}; e[col] = rec.date; e[col + "Log"] = rec.id; d[id] = e; });
    saveF201(d); leave(sel.size);
  };
}

// ---------- FORM 201 (on Progress) ----------
// Her own dates for each Form 201 item, in two columns: Knowledge and Skill.
// Saved as { "IV.D.8.a": { k: "2026-12-08", s: "2027-01-15" } }.
const F201_KEY = "mwa:v1:form201";
function loadF201() { try { return JSON.parse(localStorage.getItem(F201_KEY)) || {}; } catch { return {}; } }
function saveF201(d) { localStorage.setItem(F201_KEY, JSON.stringify(d)); }

// Builds the tree once: a number with numbers under it is a heading.
const F201 = (() => {
  const items = R.form201.items.map(([id, label, sim]) => ({ id, label, sim: sim === "*", kids: [] }));
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const roots = [];
  for (const i of items) {
    const cut = i.id.lastIndexOf(".");
    i.parent = cut > 0 ? byId[i.id.slice(0, cut)] : null;
    (i.parent ? i.parent.kids : roots).push(i);
  }
  const leaves = n => n.kids.length ? n.kids.flatMap(leaves) : [n];
  return { items, byId, roots, leaves };
})();
const f201Open = new Set();   // keeps drop-downs open when she comes back to Progress

function f201Count(n, data) {
  const L = F201.leaves(n);
  const k = L.filter(i => data[i.id]?.k).length, s = L.filter(i => data[i.id]?.s).length;
  return `Knowledge ${k} · Skill ${s} · of ${L.length}`;
}
function f201NodeHtml(n, data) {
  if (!n.kids.length) {
    const d = data[n.id] || {};
    return `<div class="f-item" data-item="${esc(n.id)}">
      <div class="f-label"><span class="f-num">${esc(n.id)}${n.sim ? "*" : ""}</span> ${esc(n.label)}</div>
      <div class="f-dates">${R.form201.columns.map(c =>
        `<label><span>${esc(c.label)}</span><input type="date" data-col="${c.id}" value="${esc(d[c.id] || "")}">${f201From(d[c.id + "Log"])}</label>`).join("")}</div>
    </div>`;
  }
  const open = f201Open.has(n.id);
  return `<details class="domain f201" data-node="${esc(n.id)}" ${open ? "open" : ""}>
    <summary><span class="f-num">${esc(n.id)}</span> ${esc(n.label)}<span class="f-count" data-count="${esc(n.id)}">${f201Count(n, data)}</span></summary>
    <div class="f-kids">${open ? n.kids.map(k => f201NodeHtml(k, data)).join("") : ""}</div>
  </details>`;
}
// "From your Prenatal log", when the date came from "Anything new today?"
function f201From(logId) {
  if (!logId) return "";
  const r = loadLogs().find(x => x.id === logId);
  return r ? `<span class="f-from">From your ${esc(KINDS[r.kind].title.toLowerCase())} log</span>` : "";
}
function f201CardHtml() {
  const data = loadF201();
  return `<div class="card" id="f201"><h2>Form 201 skills</h2>
    <p class="muted">Your own dates. Your preceptor still initials and dates the paper Form 201. ${esc(R.form201.simNote)}</p>
    <button class="ghost" id="f201-review" style="width:100%;margin-bottom:8px">Go over with a preceptor ›</button>
    <button class="ghost" data-f201-ref style="width:100%;margin-bottom:8px">Print my dates on Form 201 (reference copy) ›</button>
    ${F201.roots.map(n => f201NodeHtml(n, data)).join("")}</div>`;
}
// Fills a drop-down only when it is opened (645 items would be slow to draw all at once).
function wireF201(root) {
  root.querySelectorAll("details.f201:not([data-wired])").forEach(det => {
    det.dataset.wired = "1";
    det.ontoggle = e => {
      if (e.target !== det) return;
      const n = F201.byId[det.dataset.node];
      if (det.open) {
        f201Open.add(n.id);
        const box = det.querySelector(":scope > .f-kids");
        if (!box.children.length) { const data = loadF201(); box.innerHTML = n.kids.map(k => f201NodeHtml(k, data)).join(""); }
        wireF201(box);
      } else f201Open.delete(n.id);
    };
  });
  root.querySelectorAll(".f-item input[type=date]:not([data-wired])").forEach(inp => {
    inp.dataset.wired = "1";
    inp.onchange = () => {
      const id = inp.closest(".f-item").dataset.item, col = inp.dataset.col;
      const data = loadF201();
      const rec = data[id] || {};
      if (inp.value) rec[col] = inp.value; else delete rec[col];
      delete rec[col + "Log"];   // typed by hand: no longer tied to a logged visit
      const from = inp.closest("label").querySelector(".f-from"); if (from) from.remove();
      if (rec.k || rec.s) data[id] = rec; else delete data[id];
      saveF201(data);
      for (let p = F201.byId[id].parent; p; p = p.parent) {
        const el = document.querySelector(`[data-count="${CSS.escape(p.id)}"]`);
        if (el) el.textContent = f201Count(p, data);
      }
    };
  });
}

// ---------- Reading: one "Read" mark per book, shared by every list it appears on ----------
// Key = the full title, lowercased, letters and numbers only, so the same book matches across lists.
function bookKey(title) { return String(title).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""); }
function booksRead() { return loadSettings().booksRead || {}; }
function setBookRead(title, read) {
  const s = loadSettings(); s.booksRead = s.booksRead || {};
  if (read) s.booksRead[bookKey(title)] = true; else delete s.booksRead[bookKey(title)];
  saveSettings(s);
}
// One library (Tiney, Dec 9 2026): ★ = Midwifery Wisdom top pick (Tiney changed it from every Masterlist book, Dec 10 2026), ● = on NARM's exam list; a book on both gets both.
function bookMarks(b) {
  if (b.mine) return "";
  return (b.topPick ? ` <span class="star" title="Midwifery Wisdom top pick">★</span>` : "")
    + (b.narm ? ` <span class="narm-mark" title="NARM exam list">●</span>` : "");
}
const MARKS_LEGEND = "★ Midwifery Wisdom top pick · ● NARM exam list";
function bookItemHtml(b, read) {
  const k = bookKey(b.title);
  return `<li class="book" data-search="${esc((b.title + " " + b.authors).toLowerCase())}">
    <div class="book-text"><strong>${esc(b.title)}</strong>${bookMarks(b)}
      <div class="muted">${esc(b.authors)}${b.edition ? ` · ${esc(b.edition)}` : ""}</div></div>
    <label class="book-read"><input type="checkbox" data-book="${esc(b.title)}" ${read[k] ? "checked" : ""}> Read</label></li>`;
}

const logCardsOpen = new Set();   // Log's drop-downs start closed (Tiney, Dec 9 2026); remembered while the app is open
// ---------- Reading (Tiney, Dec 9 2026) ----------
// Log: a search box over the library where she marks books Read, or adds a book that isn't there (settings.myBooks).
// Progress: each section's list for her life cycles, with a bar and ✓ (see only). Learn: the library to browse.
function myBooks() { return loadSettings().myBooks || []; }
function readingSections() { const on = lifeCycles(); return R.readingLists.mwcLibrary.sections.filter(sec => [].concat(sec.lifeCycle).some(c => on.includes(c))); }
function allBooks() { return [...R.readingLists.mwcLibrary.books, ...myBooks().map(b => ({ ...b, mine: true }))]; }
function readCount() { const read = booksRead(); return new Set(allBooks().map(b => bookKey(b.title)).filter(k => read[k])).size; }
function readingCardHtml() {
  const read = booksRead(), byTitle = (a, b) => a.title.localeCompare(b.title);
  const all = allBooks().sort(byTitle);
  return `<div class="card" id="reading-card"><details class="library" data-logcard="reading" ${logCardsOpen.has("reading") ? "open" : ""}><summary>Reading <span class="muted" id="read-count">(${readCount()} read)</span></summary>
    <p class="muted">Find a book you've read and tick Read. Your reading lists are in Progress.</p>
    <input type="search" id="read-search" placeholder="Search by title or author" aria-label="Search for a book">
    <ul class="plain books" id="read-results">${all.map(b => bookItemHtml(b, read)).join("")}</ul>
    <p class="muted" id="read-none" hidden>No books match.</p>
    <button class="ghost" id="add-book-open" style="width:100%;margin-top:8px">Can't find it? Add a book ›</button>
    <div id="add-book" hidden><label>Title<input type="text" id="add-book-title"></label><label>Author(s)<input type="text" id="add-book-authors"></label>
      <p class="error" id="add-book-error" hidden></p><button class="primary" id="add-book-save">Save as read</button></div>
  </details></div>`;
}
function wireReadingCard() {
  view.querySelectorAll("details[data-logcard]").forEach(d => d.ontoggle = () => { if (d.open) logCardsOpen.add(d.dataset.logcard); else logCardsOpen.delete(d.dataset.logcard); });
  const card = document.getElementById("reading-card"); if (!card) return;
  const search = card.querySelector("#read-search"), results = card.querySelector("#read-results");
  const filter = () => {
    const q = search.value.trim().toLowerCase(); let shown = 0;
    results.querySelectorAll(".book").forEach(li => { const on = q.length >= 2 && li.dataset.search.includes(q); li.hidden = !on; if (on) shown++; });
    card.querySelector("#read-none").hidden = q.length < 2 || shown > 0;
  };
  search.addEventListener("input", filter); filter();
  results.addEventListener("change", e => {
    const box = e.target.closest("input[data-book]"); if (!box) return;
    setBookRead(box.dataset.book, box.checked);
    card.querySelector("#read-count").textContent = `(${readCount()} read)`;
  });
  card.querySelector("#add-book-open").onclick = () => {
    card.querySelector("#add-book").hidden = false;
    card.querySelector("#add-book-title").value = search.value.trim(); card.querySelector("#add-book-title").focus();
  };
  card.querySelector("#add-book-save").onclick = () => {
    const title = card.querySelector("#add-book-title").value.trim(), authors = card.querySelector("#add-book-authors").value.trim();
    const err = card.querySelector("#add-book-error");
    if (!title) { err.textContent = "Type the book's title."; err.hidden = false; return; }
    const known = allBooks().some(b => bookKey(b.title) === bookKey(title));
    if (!known) { const st = loadSettings(); st.myBooks = [...(st.myBooks || []), { title, authors, addedOn: today() }]; saveSettings(st); }
    setBookRead(title, true);
    search.value = title;
    const y = window.scrollY; renderLog(); window.scrollTo(0, y);
    const s2 = document.getElementById("read-search"); if (s2) { s2.value = title; s2.dispatchEvent(new Event("input")); }
  };
}
// ---------- School comparisons (Exploring, Log; Tiney, Dec 9 2026) ----------
// She types the schools she's considering; the same questions for each, side by side. settings.schools.
function loadSchools() { return loadSettings().schools || []; }
function saveSchools(list) { const st = loadSettings(); st.schools = list; saveSettings(st); }
// ---------- Credentialing checklists: Applying and Testing (Tiney, Dec 9 2026) ----------
// NARM's steps (rules.js → applying, testing). Each tick saves today's date, which she can change.
// settings[key] = { stepId: "YYYY-MM-DD" }; a step with "parts" has a date per part.
const CHECKLISTS = ["applying", "testing", "phase4Steps", "licensing"];
function checklistDone(step, d) { return step.doneWhen ? step.doneWhen.some(id => d[id]) : !!d[step.id]; }
function checklistCardHtml(key) {
  const A = R[key], d = loadSettings()[key] || {};
  const done = A.steps.filter(st => checklistDone(st, d)).length;
  const gate = A.gate ? d[A.gate.id] : "yes";
  const gateHtml = A.gate ? `<p><strong>${esc(A.gate.question)}</strong></p><div class="choice-row gate-row">${["yes", "no"].map(v =>
      `<label class="toggle"><input type="radio" name="gate-${key}" data-gate="${v}" ${gate === v ? "checked" : ""}><span>${v === "yes" ? "Yes" : "No"}</span></label>`).join("")}</div>` : "";
  const count = gate === "no" ? "not planning" : gate === "yes" ? `${done} of ${A.steps.length} done` : "not answered yet";
  const row = (id, label, future) => `<div class="apply-row"><label class="toggle"><input type="checkbox" data-check="${id}" ${d[id] ? "checked" : ""}><span>${esc(label)}</span></label>
      ${d[id] ? `<input type="date" data-check-date="${id}" value="${esc(d[id])}" ${future ? "" : `max="${today()}"`} aria-label="Date for ${esc(label)}">` : ""}</div>`;
  return `<div class="card checklist-card${gate === "no" ? " greyed" : ""}" data-checklist="${key}"><details class="library" data-logcard="${key}" ${logCardsOpen.has(key) ? "open" : ""}><summary>${esc(A.title)} <span class="muted">(${count})</span></summary>
    ${gateHtml}${gate === "no" ? `<p class="muted">${esc(A.gate.noText)}</p>` : ""}
    ${gate !== "yes" ? "</details></div>" : `<ol class="apply-steps">${A.steps.map(st => `<li>${st.parts ? `<strong>${esc(st.label)}</strong>${st.parts.map(p => row(p.id, p.label, p.future)).join("")}` : row(st.id, st.label, st.future)}
      ${st.hint ? `<p class="muted">${esc(st.hint)}</p>` : ""}
      ${st.dateNote && d[st.id] ? `<p class="muted">${esc(st.dateNote)}</p>` : ""}
      ${st.print ? `<button class="ghost" data-print-all type="button" style="width:100%;margin-top:8px">Print every form (one PDF)</button>
        <p class="error" data-print-error hidden></p><p class="muted">Fill each form first on Progress, inside its phase.</p>` : ""}</li>`).join("")}</ol>
    ${A.source ? `<p class="muted">From NARM's application (${esc(A.source)}).</p>` : ""}</details></div>`}`;
}
// Progress: one bar per Credentialing checklist; the ticks and dates stay in Log (Tiney, Dec 9 2026).
function checklistProgressHtml() {
  const st = loadSettings();
  return `<div class="card" id="credentialing-progress"><h2>Credentialing</h2>${CHECKLISTS.map(key => {
    const A = R[key], d = st[key] || {}, total = A.steps.length, have = A.steps.filter(x => checklistDone(x, d)).length, done = have >= total;
    if (A.gate && d[A.gate.id] === "no") return `<div class="bar-row greyed"><div class="bar-label"><span>${esc(A.title)}</span><span>Not planning a state license</span></div><div class="bar"><div style="width:0"></div></div></div>`;
    return `<div class="bar-row${done ? " done" : ""}"><div class="bar-label"><span>${esc(A.title)}</span><span>${done ? `<span class="done-mark">✓</span> ` : ""}${have} of ${total} done</span></div>
      <div class="bar"><div style="width:${Math.round(have / total * 100)}%"></div></div></div>`;
  }).join("")}<p class="muted">Tick each step in Log.</p></div>`;
}
function wireChecklistCards() {
  document.querySelectorAll(".checklist-card").forEach(card => {
    const key = card.dataset.checklist;
    const save = (id, val) => { const st = loadSettings(); st[key] = st[key] || {}; if (val) st[key][id] = val; else delete st[key][id]; saveSettings(st); };
    const redraw = () => { const y = window.scrollY; renderLog(); window.scrollTo(0, y); };
    card.querySelectorAll("[data-check]").forEach(b => b.onchange = () => { save(b.dataset.check, b.checked ? today() : null); redraw(); });
    card.querySelectorAll("[data-gate]").forEach(b => b.onchange = () => { save(R[key].gate.id, b.dataset.gate); logCardsOpen.add(key); redraw(); });
    card.querySelectorAll("[data-check-date]").forEach(i => i.onchange = () => { if (i.value) { save(i.dataset.checkDate, i.value); redraw(); } });
    card.querySelectorAll("[data-print-all]").forEach(btn => btn.onclick = async () => {
      const err = btn.parentElement.querySelector("[data-print-error]");
      btn.disabled = true; btn.textContent = "Making your forms…"; err.hidden = true;
      try { downloadPdf(await allFormsPdf(), `NARM-forms-${today()}.pdf`); }
      catch (ex) { err.textContent = "Sorry, the forms couldn't be made. Please try again."; err.hidden = false; }
      btn.disabled = false; btn.textContent = "Print every form (one PDF)";
    });
  });
}

function schoolsCardHtml() {
  const F = R.schoolComparison.fields, list = loadSchools();
  const table = list.length ? `<div class="compare-wrap"><table class="compare"><thead><tr><th></th>${list.map(sc =>
      `<th><button class="link-btn" data-school="${esc(sc.id)}">${esc(sc.name)} ›</button></th>`).join("")}</tr></thead>
    <tbody>${F.map(f => `<tr><th>${esc(f.label)}</th>${list.map(sc => `<td>${esc(sc[f.id] || "–")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
    : `<p class="muted">Add the schools and programs you're looking at, and compare them side by side.</p>`;
  return `<div class="card"><details class="library" data-logcard="schools" ${logCardsOpen.has("schools") ? "open" : ""}><summary>School comparisons <span class="muted">(${list.length})</span></summary>
    ${table}<button class="ghost" id="add-school" style="width:100%;margin-top:12px">＋ Add a school</button></details></div>`;
}
function wireSchoolsCard() {
  const add = document.getElementById("add-school"); if (!add) return;
  const d = add.closest("details"); d.ontoggle = () => { if (d.open) logCardsOpen.add("schools"); else logCardsOpen.delete("schools"); };
  add.onclick = () => { logState = { step: "school" }; renderLog(); window.scrollTo(0, 0); };
  view.querySelectorAll("[data-school]").forEach(b => b.onclick = () => { logState = { step: "school", schoolId: b.dataset.school }; renderLog(); window.scrollTo(0, 0); });
}
function renderSchoolForm(id) {
  const F = R.schoolComparison.fields, existing = id ? loadSchools().find(sc => sc.id === id) : null;
  if (id && !existing) { logState = { step: "list" }; return renderLog(); }
  const sc = existing || {};
  const back = () => { logState = { step: "list" }; logCardsOpen.add("schools"); renderLog(); };
  const field = f => f.type === "choice"
    ? `<fieldset><span class="q">${esc(f.label)}</span><div class="chips">${f.options.map(o => `<label><input type="radio" name="${f.id}" value="${esc(o)}" ${sc[f.id] === o ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div></fieldset>`
    : `<fieldset><label class="q" for="${f.id}">${esc(f.label)}</label><input type="${f.type === "date" ? "date" : "text"}" id="${f.id}" value="${esc(sc[f.id] || "")}" ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ""} autocomplete="off"></fieldset>`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${existing ? esc(existing.name) : "Add a school"}</h1>
    <form id="school-form" class="card" novalidate><p class="error" id="form-error" hidden></p>
      <fieldset><label class="q" for="name">School or program name</label><input type="text" id="name" value="${esc(sc.name || "")}" autocomplete="off"></fieldset>
      ${F.map(field).join("")}
      <button class="primary" type="submit">Save</button>
      ${existing ? `<button type="button" class="ghost" id="delete" style="width:100%;margin-top:10px">Delete this school</button>` : ""}
    </form>` + disclaimer();
  document.getElementById("back").onclick = back;
  document.getElementById("school-form").onsubmit = e => {
    e.preventDefault();
    const name = document.getElementById("name").value.trim();
    if (!name) { const err = document.getElementById("form-error"); err.textContent = "Please add the school or program name."; err.hidden = false; return; }
    const rec = { ...(existing || { id: crypto.randomUUID(), addedOn: today() }), name };
    for (const f of F) rec[f.id] = f.type === "choice" ? ((view.querySelector(`input[name="${f.id}"]:checked`) || {}).value || "") : document.getElementById(f.id).value.trim();
    const list = loadSchools().filter(x => x.id !== rec.id); list.push(rec); saveSchools(list);
    back();
  };
  const del = document.getElementById("delete");
  if (del) del.onclick = () => { if (!confirm(`Delete ${existing.name} from your comparison?`)) return; saveSchools(loadSchools().filter(x => x.id !== existing.id)); back(); };
}

// Progress: her sections' lists, each with a bar and a ✓ beside books she's read, then books she added herself.
function readingProgressHtml() {
  const lib = R.readingLists.mwcLibrary, read = booksRead(), byTitle = (a, b) => a.title.localeCompare(b.title);
  let html = `<div class="card" id="reading-progress"><h2>Reading</h2><p class="muted">${MARKS_LEGEND}</p>`;
  const tabs = readingSections().map(sec => ({ id: sec.id, name: sec.name, books: lib.books.filter(b => b.section === sec.id || (b.alsoIn || []).includes(sec.id)) }));
  html += tabs.map(sec => {
    const books = sec.books.slice().sort(byTitle);
    const have = books.filter(b => read[bookKey(b.title)]).length, total = books.length, key = "read-" + sec.id;
    return `<div class="bar-row read-bar${have >= total ? " done" : ""}"><div class="bar"><div style="width:${Math.round(have / total * 100)}%"></div></div></div>
      <details class="domain" data-group="${key}" ${phasesOpen.has(key) ? "open" : ""}><summary>${esc(sec.name)}<span class="f-count">${have >= total ? `<span class="done-mark">✓</span> ` : ""}${have} of ${total} read</span></summary>
      <ul class="plain books">${books.map(b => bookItemHtml(b, read)).join("")}</ul></details>`;
  }).join("");
  // Every book she added stays listed (unticking one by mistake doesn't make it vanish); the count is the ones read.
  const mine = myBooks().slice().sort(byTitle);
  if (mine.length) html += `<details class="domain" data-group="read-mine" ${phasesOpen.has("read-mine") ? "open" : ""}><summary>Other books I've read<span class="f-count">${mine.filter(b => read[bookKey(b.title)]).length}</span></summary>
    <ul class="plain books">${mine.map(b => bookItemHtml(b, read)).join("")}</ul></details>`;
  html += `</div>`;
  return html;
}
function wireReadingProgress() {
  const card = document.getElementById("reading-progress"); if (!card) return;
  card.addEventListener("change", e => {
    const box = e.target.closest("input[data-book]"); if (!box) return;
    setBookRead(box.dataset.book, box.checked);
    const y = window.scrollY; renderProgress(); window.scrollTo(0, y);
  });
}

// ---------- LEARN ----------
let bedsideOpen = false;   // Bedside Tools starts closed; stays open while she uses the app (Tiney, Dec 10 2026)
function renderLearn() {
  if (learnState.step === "edd") return renderDueDateTool();
  if (["apgar", "latch", "bishop", "silverman"].includes(learnState.step)) return renderScoreTool(learnState.step);
  if (learnState.step === "epds") return renderEpdsTool();
  if (learnState.step === "weight") return renderWeightTool();
  if (learnState.step === "intake") return renderIntakeTool();
  if (learnState.step === "cchd") return renderCchdTool();
  if (learnState.step === "ballard") return renderBallardTool();
  if (learnState.step === "jaundice") return renderJaundiceTool();
  if (learnState.step === "pe") return renderPreeclampsiaTool();
  if (learnState.step === "ebl") return renderBloodLossTool();
  if (learnState.step === "hem") return renderHemorrhageTool();
  if (learnState.step === "ctx") return renderContractionTimer();
  if (learnState.step === "fht") return renderFhtTool();
  if (learnState.step === "labor") return renderLaborTool();
  const lib = R.readingLists.mwcLibrary, read = booksRead();
  const byTitle = (a, b) => a.title.localeCompare(b.title);
  const topics = [...new Set(lib.books.map(b => b.topic))].sort((a, b) => a.localeCompare(b));
  view.innerHTML = `<h1>Learn</h1>
    ${shows("studyCard") ? `<div class="card"><h2>Study tied to what you log</h2><p class="muted">Coming soon.</p></div>` : ""}
    ${shows("referenceCard") ? `<div class="card"><h2>Reference Materials</h2><p class="muted">Coming soon.</p></div>` : ""}
    ${shows("founding") ? businessCoursesHtml() : ""}
    <div class="card"><details class="card-fold" id="bedside" ${bedsideOpen ? "open" : ""}><summary><h2>Digital Tools</h2></summary><div class="stack"><h3 class="tool-group">Maternal</h3><button class="ghost" id="open-edd" type="button">${esc(R.dueDate.title)} ›</button><button class="ghost" id="open-epds" type="button">${esc(R.epds.title)} ›</button><button class="ghost" id="open-latch" type="button">${esc(R.latch.title)} ›</button><button class="ghost" id="open-pe" type="button">${esc(R.preeclampsia.title)} ›</button><button class="ghost" id="open-hem" type="button">${esc(R.hemorrhage.title)} ›</button><button class="ghost" id="open-fht" type="button">${esc(R.fht.title)} ›</button><h3 class="tool-group">Labor &amp; birth</h3><button class="ghost" id="open-bishop" type="button">${esc(R.bishop.title)} ›</button><button class="ghost" id="open-ctx" type="button">${esc(R.contractions.title)} ›</button><button class="ghost" id="open-labor" type="button">${esc(R.labor.title)} ›</button><button class="ghost" id="open-ebl" type="button">${esc(R.bloodLoss.title)} ›</button><h3 class="tool-group">Neonatal</h3><button class="ghost" id="open-apgar" type="button">${esc(R.apgar.title)} ›</button><button class="ghost" id="open-silverman" type="button">${esc(R.silverman.title)} ›</button><button class="ghost" id="open-ballard" type="button">${esc(R.ballard.title)} ›</button><button class="ghost" id="open-weight" type="button">${esc(R.weightLoss.title)} ›</button><button class="ghost" id="open-intake" type="button">${esc(R.intake.title)} ›</button><button class="ghost" id="open-cchd" type="button">${esc(R.cchd.title)} ›</button><button class="ghost" id="open-jaundice" type="button">${esc(R.jaundice.title)} ›</button><p class="muted">More tools coming soon.</p></div></details></div>
    <div class="card" id="lib-card"><details class="library"><summary>${esc(lib.title)}</summary>
      <p class="muted">${lib.books.length} books in ${topics.length} topics. ${MARKS_LEGEND}</p>
      <input type="search" id="lib-search" placeholder="Search by title or author" aria-label="Search the library">
      <div id="lib-topics">${topics.map(t => {
        const books = lib.books.filter(b => b.topic === t).sort(byTitle);
        return `<details class="domain"><summary>${esc(t)} <span class="muted">(${books.length})</span></summary>
          <ul class="plain books">${books.map(b => bookItemHtml(b, read)).join("")}</ul></details>`;
      }).join("")}</div>
      <ul class="plain books" id="lib-results" hidden>${[...lib.books].sort(byTitle).map(b => bookItemHtml(b, read)).join("")}</ul>
      <p class="muted" id="lib-none" hidden>No books match.</p>
    </details></div>` + disclaimer();
  view.querySelector("#bedside").ontoggle = e => { bedsideOpen = e.target.open; };
  view.querySelector("#open-edd").onclick = () => { learnState = { step: "edd" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-apgar").onclick = () => { learnState = { step: "apgar" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-ctx").onclick = () => { learnState = { step: "ctx" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-labor").onclick = () => { labDraft = null; labEditId = null; learnState = { step: "labor" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-fht").onclick = () => { learnState = { step: "fht" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-hem").onclick = () => { learnState = { step: "hem" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-ebl").onclick = () => { learnState = { step: "ebl" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-pe").onclick = () => { learnState = { step: "pe" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-jaundice").onclick = () => { learnState = { step: "jaundice" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-cchd").onclick = () => { learnState = { step: "cchd" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-ballard").onclick = () => { learnState = { step: "ballard" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-silverman").onclick = () => { learnState = { step: "silverman" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-weight").onclick = () => { learnState = { step: "weight" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-intake").onclick = () => { learnState = { step: "intake" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-bishop").onclick = () => { learnState = { step: "bishop" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-latch").onclick = () => { learnState = { step: "latch" }; renderLearn(); window.scrollTo(0, 0); };
  view.querySelector("#open-epds").onclick = () => { learnState = { step: "epds" }; renderLearn(); window.scrollTo(0, 0); };
  const search = view.querySelector("#lib-search"), results = view.querySelector("#lib-results");
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    view.querySelector("#lib-topics").hidden = !!q;
    results.hidden = !q;
    let shown = 0;
    results.querySelectorAll(".book").forEach(li => { const on = !!q && li.dataset.search.includes(q); li.hidden = !on; if (on) shown++; });
    view.querySelector("#lib-none").hidden = !q || shown > 0;
  });
  view.querySelector("#lib-card").addEventListener("change", e => {
    const box = e.target.closest("input[data-book]"); if (!box) return;
    setBookRead(box.dataset.book, box.checked);
    view.querySelectorAll("input[data-book]").forEach(other => { if (other.dataset.book === box.dataset.book) other.checked = box.checked; });
  });
}
// ---------- Bedside Tools: due date calculator (Tiney, Dec 10 2026) ----------
// Advisory only (rules.js → dueDate). Inputs live in memory only; nothing is saved unless she taps "Log this".
let learnState = { step: "home" };
let eddInput = { naegele: true, nichols: true, cons: {} };
const DD = () => R.dueDate;
// Calendar month add that clamps to the month's last day (May 31 + 9 months → Feb 28/29).
function addMonthsClamped(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1)), last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, last)); return t.toISOString().slice(0, 10);
}
function daysBetween(a, b) { return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5); }
function niceDate(s) { return new Date(s + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }); }
function gaText(days) { return days < 0 ? "Not pregnant yet by this date" : `${Math.floor(days / 7)}w ${days % 7}d`; }
function gaToday(edd) { return daysBetween(addDays(edd, -DD().gestationDays), today()); }
function eddResults(inp) {
  const D = DD(), out = [], notes = [];
  const cycleAdj = inp.cons.cycle && inp.cycleLen ? Number(inp.cycleLen) - D.standardCycle : 0;
  const adjText = cycleAdj ? ` Moved ${Math.abs(cycleAdj)} day${Math.abs(cycleAdj) === 1 ? "" : "s"} ${cycleAdj > 0 ? "later" : "earlier"} for a ${inp.cycleLen}-day cycle.` : "";
  // Bleeding mistaken for a period: its first day is assessed as a second possible LMP (Tiney, Dec 10 2026).
  const lmpRows = (lmp, tag, extraNote) => {
    const rows = [];
    if (inp.naegele) rows.push({ id: "naegele" + tag, label: D.naegele.label + (tag ? " (bleeding date as LMP)" : ""), edd: addDays(addDays(addMonthsClamped(lmp, D.naegele.months), D.naegele.days), cycleAdj), notes: [extraNote, D.naegele.source + "." + adjText] });
    if (inp.nichols && inp.firstBaby) {
      const first = inp.firstBaby === "yes";
      rows.push({ id: "nichols" + tag, label: D.nichols.label + (tag ? " (bleeding date as LMP)" : ""), edd: addDays(addDays(addMonthsClamped(lmp, D.nichols.months), first ? D.nichols.firstBabyDays : D.nichols.laterBabyDays), cycleAdj),
        notes: [extraNote, `${first ? "Primip" : "Multip"}: LMP + 1 year − 2 months − ${first ? "14" : "18"} days.${adjText}`] });
    }
    return rows;
  };
  if (inp.lmp) out.push(...lmpRows(inp.lmp, "", ""));
  if (inp.cons.bleeding && inp.bleedDate) out.push(...lmpRows(inp.bleedDate, "Bleed", `Using the first day of the bleeding, ${niceDate(inp.bleedDate)}, as the LMP.`));
  if (inp.cons.ovulation && inp.ovulation) out.push({ id: "ovulation", label: "Ovulation day", edd: addDays(inp.ovulation, D.conceptionToDue), notes: [`Ovulation + ${D.conceptionToDue} days.`] });
  const lmpRes = out.find(r => r.id === "naegele") || out.find(r => r.id === "nichols");
  const vsLmp = edd => { if (!lmpRes) return ""; const d = daysBetween(lmpRes.edd, edd); return d === 0 ? `Same as ${lmpRes.label}.` : `${Math.abs(d)} day${Math.abs(d) === 1 ? "" : "s"} ${d > 0 ? "later" : "earlier"} than ${lmpRes.label}.`; };
  if (inp.usDate && inp.usWeeks !== undefined && inp.usWeeks !== "") {
    const ga = Number(inp.usWeeks) * 7 + Number(inp.usDays || 0), edd = addDays(inp.usDate, D.gestationDays - ga);
    const n = [`Scan on ${niceDate(inp.usDate)} at ${gaText(ga)}.`];
    if (lmpRes) {
      const diff = Math.abs(daysBetween(lmpRes.edd, edd)), t = D.ultrasoundRedating.find(x => ga <= x.untilDays);
      n.push(vsLmp(edd), `For a scan ${t.range}, ACOG's guideline suggests changing the due date when the difference is more than ${t.days} days. ${diff > t.days ? "This difference is more than that." : "This difference is within that."} (${D.ultrasoundSource})`);
    }
    out.push({ id: "ultrasound", label: "Ultrasound", edd, notes: n });
  }
  if (inp.conception) out.push({ id: "conception", label: "Conception date", edd: addDays(inp.conception, D.conceptionToDue), notes: [`Conception + ${D.conceptionToDue} days.`, vsLmp(addDays(inp.conception, D.conceptionToDue)), D.conceptionNote].filter(Boolean) });
  if (inp.fundal) {
    const cm = Number(inp.fundal), on = inp.fundalDate || today(), edd = addDays(on, D.gestationDays - Math.round(cm * 7)), n = [`${cm} cm on ${niceDate(on)}.`, D.fundal.note];
    if (lmpRes) {
      const lmpWeeks = daysBetween(addDays(lmpRes.edd, -D.gestationDays), on) / 7;
      if (lmpWeeks >= D.fundal.fromWeeks && lmpWeeks <= D.fundal.toWeeks && Math.abs(cm - lmpWeeks) > D.fundal.flagCm)
        n.push(`Flag: ${cm} cm is more than ${D.fundal.flagCm} cm from ${Math.floor(lmpWeeks)} weeks by ${lmpRes.label}.`);
    }
    out.push({ id: "fundal", label: "Fundal height", edd, notes: n, flag: n.some(t => t.startsWith("Flag")) });
  }
  const rel = D.considerations.filter(c => c.kind === "reliability" && inp.cons[c.id]);
  if (rel.length && inp.lmp) notes.push(`${rel.map(c => c.label).join("; ")}. ${D.reliabilityNote}`);
  if (inp.cons.age40) notes.push(D.age40Note);
  return { out, notes };
}
function renderDueDateTool() {
  const D = DD(), inp = eddInput, cons = inp.cons;
  // Each consideration's extra box sits below its tick, outside the tick's chip, with its own label (spacing fix, Tiney, Dec 10 2026).
  const extra = (label, input) => `<div class="cons-extra"><span class="q">${esc(label)}</span>${input}</div>`;
  const consRow = c => `<label><input type="checkbox" data-cons="${c.id}" ${cons[c.id] ? "checked" : ""}><span>${esc(c.label)}</span></label>
    ${c.id === "cycle" && cons.cycle ? extra("Usual cycle length (days)", `<input type="number" data-in="cycleLen" inputmode="numeric" min="18" max="60" value="${esc(inp.cycleLen || "")}" aria-label="Usual cycle length in days">`) : ""}
    ${c.id === "ovulation" && cons.ovulation ? extra("Day of ovulation", `<input type="date" data-in="ovulation" max="${today()}" value="${esc(inp.ovulation || "")}" aria-label="Day of ovulation">`) : ""}
    ${c.id === "bleeding" && cons.bleeding ? extra("First day of the bleeding", `<input type="date" data-in="bleedDate" max="${today()}" value="${esc(inp.bleedDate || "")}" aria-label="First day of the bleeding">`) : ""}`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(D.title)}</h1><p class="muted">${esc(D.intro)}</p>
    <div class="card stack" id="edd-form">
      <h2>Last menstrual period</h2>
      <label>First day of the client's last period<input type="date" data-in="lmp" max="${today()}" value="${esc(inp.lmp || "")}"></label>
      <div class="chips">
        <label><input type="checkbox" data-in="naegele" ${inp.naegele ? "checked" : ""}><span>${esc(D.naegele.label)}</span></label>
        <label><input type="checkbox" data-in="nichols" ${inp.nichols ? "checked" : ""}><span>${esc(D.nichols.label)}</span></label>
      </div>
      ${inp.nichols ? `<fieldset><span class="q">Primip or multip?</span><div class="chips row">${["yes", "no"].map(v => `<label><input type="radio" name="firstBaby" data-in="firstBaby" value="${v}" ${inp.firstBaby === v ? "checked" : ""}><span>${v === "yes" ? "Primip" : "Multip"}</span></label>`).join("")}</div></fieldset>` : ""}
      <details class="domain" ${Object.values(cons).some(Boolean) ? "open" : ""}><summary>Considerations</summary><div class="chips">${D.considerations.map(consRow).join("")}</div></details>
    </div>
    <div class="card stack">
      <h2>Outside assessment</h2>
      <fieldset><span class="q">Ultrasound</span>
        <label>Date of the scan<input type="date" data-in="usDate" max="${today()}" value="${esc(inp.usDate || "")}"></label>
        <div class="row2"><label>Weeks at the scan<input type="number" data-in="usWeeks" inputmode="numeric" min="4" max="42" value="${esc(inp.usWeeks ?? "")}"></label>
        <label>Days<input type="number" data-in="usDays" inputmode="numeric" min="0" max="6" value="${esc(inp.usDays ?? "")}"></label></div></fieldset>
      <label>Known conception date<input type="date" data-in="conception" max="${today()}" value="${esc(inp.conception || "")}"></label>
      <fieldset><span class="q">Fundal height</span>
        <div class="row2"><label>Centimeters<input type="number" data-in="fundal" inputmode="decimal" min="10" max="45" step="0.5" value="${esc(inp.fundal || "")}"></label>
        <label>Date measured<input type="date" data-in="fundalDate" max="${today()}" value="${esc(inp.fundalDate || today())}"></label></div></fieldset>
    </div>
    <div class="card" id="edd-results"></div>
    <p class="muted small-link">${esc(D.ownership)}</p>
    <button class="ghost" id="edd-clear" type="button" style="width:100%">Clear</button>` + disclaimer();
  const drawResults = () => {
    const { out, notes } = eddResults(eddInput), box = document.getElementById("edd-results");
    box.innerHTML = `<h2>Due dates</h2>${out.length ? out.map(r => `<div class="edd-row${r.flag ? " flag" : ""}"><p><strong>${esc(r.label)}</strong><br>
      <span class="edd-date">${esc(niceDate(r.edd))}</span> <span class="muted">· today ${esc(gaText(gaToday(r.edd)))}</span></p>
      ${r.notes.filter(Boolean).map(t => `<p class="muted edd-note">${esc(t)}</p>`).join("")}</div>`).join("") : `<p class="muted">Enter a date above to see due dates.</p>`}
      ${notes.map(t => `<p class="note">${esc(t)}</p>`).join("")}
      ${out.length && shows("dueTracker") ? `<button class="primary" id="edd-log" type="button">Log this</button>` : ""}`;
    const log = document.getElementById("edd-log");
    if (log) log.onclick = () => { nextLogState = { step: "dueAdd", picks: out.map(r => ({ id: r.id, label: r.label, edd: r.edd })) }; location.hash = "#log"; };
  };
  const form = view;
  form.querySelectorAll("[data-in]").forEach(el => el.addEventListener(el.type === "checkbox" || el.type === "radio" ? "change" : "input", () => {
    const k = el.dataset.in;
    eddInput[k] = el.type === "checkbox" ? el.checked : el.value;
    if (el.type === "checkbox" || el.type === "radio") { const y = window.scrollY; renderDueDateTool(); window.scrollTo(0, y); } else drawResults();
  }));
  form.querySelectorAll("[data-cons]").forEach(el => el.onchange = () => { eddInput.cons[el.dataset.cons] = el.checked; const y = window.scrollY; renderDueDateTool(); window.scrollTo(0, y); });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("edd-clear").onclick = () => { eddInput = { naegele: true, nichols: true, cons: {} }; renderDueDateTool(); };
  drawResults();
}

// ---------- Bedside Tools: APGAR score (Tiney, Dec 10 2026) ----------
// Reference while charting: tap 0, 1 or 2 for each sign at 1, 5 and 10 minutes; totals add up. Kept in memory only.
// Shared by APGAR and LATCH (Tiney, Dec 10 2026): each sign lists what earns 0, 1 and 2, with a tap box per column; totals add up.
const scoreInput = { apgar: {}, latch: {}, bishop: {}, silverman: {} };   // { apgar: { "pulse-5": 2 }, latch: { "latch-score": 1 } }; memory only
const scoreColumns = T => T.minutes ? T.minutes.map(m => ({ id: String(m), label: `${m} min` })) : T.columns;
function renderScoreTool(key) {
  const T = R[key], cols = scoreColumns(T), inp = scoreInput[key], n = cols.length;
  const totals = () => cols.map(c => {
    const vals = T.signs.map(s => inp[`${s.id}-${c.id}`]), done = vals.filter(v => v !== undefined).length;
    const sum = vals.reduce((a, v) => a + (v ?? 0), 0);
    if (T.adjustments) {   // Bishop: adjustments and what the total means (Tiney, Dec 10 2026)
      const adj = T.adjustments.reduce((a, j) => a + (j.count ? (+inp[`adj-${j.id}`] || 0) : (inp[`adj-${j.id}`] ? 1 : 0)) * j.points, 0);
      const total = sum + adj, band = done === T.signs.length ? T.bands.find(b => total >= b.min && total <= b.max) : null;
      return `<div class="apgar-total"><span class="muted">${esc(c.label)}</span><strong>${done ? total : "–"}</strong>
        ${done && adj ? `<span class="muted small">${sum} ${adj > 0 ? "+" : "−"} ${Math.abs(adj)} adjustments</span>` : ""}
        ${done && done < T.signs.length ? `<span class="muted small">${done} of ${T.signs.length}</span>` : ""}</div>
        ${band ? `<p class="score-band"><strong>${esc(band.title)}</strong> ${esc(band.text)}</p>` : ""}`;
    }
    const band = T.bands && done === T.signs.length ? T.bands.find(b => sum >= b.min && sum <= b.max) : null;   // Silverman-Andersen
    return `<div class="apgar-total"><span class="muted">${esc(c.label)}</span><strong>${done ? sum : "–"}</strong>${done && done < T.signs.length ? `<span class="muted small">${done} of ${T.signs.length}</span>` : ""}${band ? `<span class="small score-band-mini">${esc(band.title)}</span>` : ""}</div>`; }).join("");
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(T.title)}</h1><p class="muted">${esc(T.intro)}</p>
    ${T.signs.map(s => `<div class="card apgar-sign"><h2>${esc(s.name)}</h2>${s.desc ? `<p class="muted">${esc(s.desc)}</p>` : ""}
      <div class="apgar-grid" style="grid-template-columns: 1fr repeat(${n}, 52px)"><span></span>${cols.map(c => `<span class="apgar-head">${esc(c.label)}</span>`).join("")}
      ${s.ratings.map((r, v) => `<span class="apgar-desc"><strong>${v}</strong> ${esc(r)}</span>${cols.map(c =>
        `<label class="apgar-cell"><input type="radio" name="sc-${s.id}-${c.id}" value="${v}" data-key="${s.id}-${c.id}" ${inp[`${s.id}-${c.id}`] === v ? "checked" : ""} aria-label="${esc(s.name)}, ${esc(c.label)}, ${v}"><span>${v}</span></label>`).join("")}`).join("")}
      </div></div>`).join("")}
    ${T.adjustments ? `<div class="card stack"><h2>Adjustments</h2><div class="chips">${T.adjustments.map(j => j.count
      ? `<label class="adj-count"><span>${esc(j.label)}</span><input type="number" min="0" max="15" inputmode="numeric" data-adj="${j.id}" value="${esc(inp[`adj-${j.id}`] ?? "")}" aria-label="${esc(j.label)}"></label>`
      : `<label><input type="checkbox" data-adj="${j.id}" ${inp[`adj-${j.id}`] ? "checked" : ""}><span>${esc(j.label)} (${j.points > 0 ? "+" : "−"}${Math.abs(j.points)})</span></label>`).join("")}</div></div>` : ""}
    <div class="card"><h2>Total</h2><div class="apgar-totals" id="score-totals" style="grid-template-columns: repeat(${n}, 1fr)">${totals()}</div></div>
    ${T.source ? [].concat(T.source).map(x => `<p class="muted small-link">${esc(x)}</p>`).join("") : ""}
    <button class="ghost" id="score-clear" type="button">Clear</button>`;
  view.querySelectorAll(".apgar-cell input").forEach(i => i.onchange = () => {
    inp[i.dataset.key] = +i.value;
    document.getElementById("score-totals").innerHTML = totals();
  });
  view.querySelectorAll("[data-adj]").forEach(i => i.oninput = i.onchange = () => {
    inp[`adj-${i.dataset.adj}`] = i.type === "checkbox" ? i.checked : i.value;
    document.getElementById("score-totals").innerHTML = totals();
  });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("score-clear").onclick = () => { scoreInput[key] = {}; renderScoreTool(key); };
}

// ---------- Bedside Tools: newborn weight loss % (Tiney, Dec 10 2026) ----------
let weightInput = { unit: "lb" };   // memory only
function renderWeightTool() {
  const W = R.weightLoss, inp = weightInput, lb = inp.unit === "lb";
  const fields = (id, label) => `<fieldset><span class="q">${esc(label)}</span>${lb
    ? `<div class="row2"><label>Pounds<input type="number" inputmode="numeric" min="0" max="20" data-w="${id}Lb" value="${esc(inp[id + "Lb"] ?? "")}"></label>
       <label>Ounces<input type="number" inputmode="decimal" min="0" max="15.9" step="0.1" data-w="${id}Oz" value="${esc(inp[id + "Oz"] ?? "")}"></label></div>`
    : `<label>Grams<input type="number" inputmode="numeric" min="0" max="9000" data-w="${id}G" value="${esc(inp[id + "G"] ?? "")}"></label>`}</fieldset>`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(W.title)}</h1><p class="muted">${esc(W.intro)}</p>
    <div class="card stack">
      <div class="chips row">${[["lb", "lb + oz"], ["g", "Grams"]].map(([v, t]) => `<label><input type="radio" name="w-unit" value="${v}" ${inp.unit === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
      ${fields("birth", "Birth weight")}${fields("now", "Today's weight")}
    </div>
    <div class="card" id="w-result"></div>
    ${[].concat(R.weightLoss.source || []).map(x => `<p class="muted small-link">${esc(x)}</p>`).join("")}
    <button class="ghost" id="w-clear" type="button">Clear</button>`;
  const grams = id => {
    if (lb) { const l = inp[id + "Lb"], o = inp[id + "Oz"]; if ((l ?? "") === "" && (o ?? "") === "") return null; return ((+l || 0) * 16 + (+o || 0)) * W.gramsPerOunce; }
    const g = inp[id + "G"]; return (g ?? "") === "" ? null : +g;
  };
  const fmt = g => {
    if (!lb) return `${Math.round(g)} g`;
    const oz = Math.round(g / W.gramsPerOunce * 10) / 10, l = Math.floor(oz / 16), o = Math.round((oz - l * 16) * 10) / 10;
    return `${l ? `${l} lb ` : ""}${o} oz`;
  };
  const draw = () => {
    const b = grams("birth"), n = grams("now"), box = document.getElementById("w-result");
    if (!b || n === null) { box.innerHTML = `<h2>Result</h2><p class="muted">Enter both weights.</p>`; return; }
    const diff = b - n, pct = diff / b * 100, p1 = Math.round(Math.abs(pct) * 10) / 10;
    if (diff < 0) { box.innerHTML = `<h2>Result</h2><p class="epds-total">+${p1}%</p><p>Gained ${fmt(-diff)} since birth.</p>`; return; }
    const band = W.bands.find(x => (x.minExclusive ? p1 > x.min : p1 >= x.min) && (x.maxExclusive ? p1 < x.max : p1 <= x.max));
    box.innerHTML = `<h2>Result</h2><p class="epds-total">${p1}% <span class="muted">lost</span></p><p class="muted">${fmt(diff)} below birth weight.</p>
      ${band ? `<p><strong>${esc(band.title)}</strong> ${esc(band.text)}</p>` : ""}`;
  };
  view.querySelectorAll("[data-w]").forEach(i => i.oninput = () => { inp[i.dataset.w] = i.value; draw(); });
  view.querySelectorAll('input[name="w-unit"]').forEach(r => r.onchange = () => {
    // Switching converts what she typed, so nothing is lost (lb + oz ↔ grams).
    const conv = {};
    ["birth", "now"].forEach(id => { const g = grams(id); if (g === null) return;
      if (r.value === "g") conv[id + "G"] = String(Math.round(g));
      else { const oz = g / W.gramsPerOunce; conv[id + "Lb"] = String(Math.floor(oz / 16)); conv[id + "Oz"] = String(Math.round((oz % 16) * 10) / 10); } });
    weightInput = { unit: r.value, ...conv }; renderWeightTool();
  });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("w-clear").onclick = () => { weightInput = { unit: inp.unit }; renderWeightTool(); };
  draw();
}

// ---------- Bedside Tools: CCHD screening (Tiney, Dec 10 2026; AAP 2025 algorithm) ----------
let cchdInput = {};   // memory only
function cchdResult(rh, ft, repeat) {
  const C = R.cchd, diff = Math.abs(rh - ft);
  if (rh >= C.passAtOrAbove && ft >= C.passAtOrAbove && diff <= C.maxDifference) return "pass";
  if (repeat || rh <= C.failAtOrBelow || ft <= C.failAtOrBelow) return "fail";
  return "repeat";
}
function renderCchdTool() {
  const C = R.cchd, inp = cchdInput;
  const pair = (n, label) => `<div class="card stack" id="cchd-${n}"><h2>${esc(label)}</h2><div class="row2">
      <label>Right hand %<input type="number" inputmode="numeric" min="50" max="100" data-c="rh${n}" value="${esc(inp["rh" + n] ?? "")}"></label>
      <label>Foot %<input type="number" inputmode="numeric" min="50" max="100" data-c="ft${n}" value="${esc(inp["ft" + n] ?? "")}"></label></div>
      <div id="cchd-res${n}"></div></div>`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(C.title)}</h1><p class="muted">${esc(C.intro)}</p>
    <div class="card stack"><h2>1. Baby's age</h2>
      <div class="row2"><label>Date of birth<input type="date" data-c="bDate" max="${today()}" value="${esc(inp.bDate || "")}"></label>
      <label>Time of birth<input type="time" data-c="bTime" value="${esc(inp.bTime || "")}"></label></div>
      <p id="cchd-age" class="muted"></p></div>
    <div class="card stack"><h2>2. Place the sensor</h2><ul class="cchd-steps">${C.placement.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>
    ${pair(1, "3. Readings")}
    <div id="cchd-repeat"></div>
    <p><a href="${esc(C.linkUrl)}" target="_blank" rel="noopener" class="small-link">${esc(C.linkLabel)}</a></p>
    <button class="ghost" id="cchd-clear" type="button">Clear</button>`;
  const num = k => (inp[k] ?? "") === "" ? null : +inp[k];
  const resHtml = r => `<p class="cchd-result cchd-${r}"><strong>${esc(C.results[r].title)}</strong> ${esc(C.results[r].text)}</p>`;
  const draw = () => {
    const ageBox = document.getElementById("cchd-age");
    if (inp.bDate && inp.bTime) {
      const born = new Date(`${inp.bDate}T${inp.bTime}`), hrs = (Date.now() - born) / 36e5;
      const ready = new Date(born.getTime() + C.minHours * 36e5);
      ageBox.innerHTML = hrs >= C.minHours ? `The baby is <strong>${Math.floor(hrs)} hours</strong> old. Ready to screen.`
        : hrs < 0 ? "That time is in the future." : `The baby is <strong>${Math.floor(hrs)} hours</strong> old. Screen at 24 hours or later: from ${esc(ready.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))}.`;
    } else ageBox.textContent = "Enter the date and time of birth to work out the baby's age.";
    const rh1 = num("rh1"), ft1 = num("ft1"), res1 = document.getElementById("cchd-res1"), rep = document.getElementById("cchd-repeat");
    const r1 = rh1 !== null && ft1 !== null ? cchdResult(rh1, ft1, false) : null;
    res1.innerHTML = r1 ? resHtml(r1) : "";
    if (r1 === "repeat") {
      if (!document.getElementById("cchd-2")) { rep.innerHTML = pair(2, "4. Repeat readings (1 hour later)"); wire(rep); }
      const rh2 = num("rh2"), ft2 = num("ft2");
      document.getElementById("cchd-res2").innerHTML = rh2 !== null && ft2 !== null ? resHtml(cchdResult(rh2, ft2, true)) : "";
    } else rep.innerHTML = "";
  };
  const wire = root => root.querySelectorAll("[data-c]").forEach(i => i.oninput = i.onchange = () => { inp[i.dataset.c] = i.value; draw(); });
  wire(view);
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("cchd-clear").onclick = () => { cchdInput = {}; renderCchdTool(); };
  draw();
}

// ---------- Digital Tools: newborn jaundice assessment (Tiney, Dec 11 2026; AAP 2022) ----------
let jaundiceInput = {};   // memory only
function jaundiceLine(weeks, hours) {
  const L = R.jaundice.lines[String(Math.min(40, weeks))];
  return L[Math.min(L.length, Math.max(1, hours)) - 1];
}
// Returns { key, line, below } for a baby of `weeks` with a TSB of `tsb` at `hours` completed hours of age.
function jaundiceResult(weeks, hours, tsb) {
  const line = jaundiceLine(weeks, hours), below = Math.round((line - tsb) * 10) / 10;
  const key = below <= 0 ? "refer" : below < 2 ? "close" : below < 3.5 ? "m2" : below < 5.5 ? "m35" : below < 7 ? "m55" : "m7";
  return { key, line, below };
}
function renderJaundiceTool() {
  const J = R.jaundice, inp = jaundiceInput;
  const weekBtn = w => `<label><input type="radio" name="j-weeks" value="${w}" ${String(inp.weeks) === String(w) ? "checked" : ""}><span>${w === 40 ? "40+" : w}</span></label>`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(J.title)}</h1><p class="muted">${esc(J.intro)}</p>
    <div class="card"><details class="card-fold" open><summary><h2>${esc(J.riskTitle)}</h2></summary><ul class="cchd-steps">${J.risks.map(t => `<li>${esc(t)}</li>`).join("")}</ul></details></div>
    <div class="card"><details class="card-fold" open><summary><h2>${esc(J.visualTitle)}</h2></summary><ul class="cchd-steps">${J.visual.map(t => `<li>${esc(t)}</li>`).join("")}</ul></details></div>
    <div class="card stack"><h2>Baby's age and lab result</h2>
      <div class="row2"><label>Date of birth<input type="date" data-j="bDate" max="${today()}" value="${esc(inp.bDate || "")}"></label>
      <label>Time of birth<input type="time" data-j="bTime" value="${esc(inp.bTime || "")}"></label></div>
      <div class="row2"><label>Date of lab draw<input type="date" data-j="lDate" max="${today()}" value="${esc(inp.lDate || "")}"></label>
      <label>Time of lab draw<input type="time" data-j="lTime" value="${esc(inp.lTime || "")}"></label></div>
      <p id="j-age" class="muted"></p>
      <p><strong>Weeks at delivery</strong></p><div class="chips row four">${[37, 38, 39, 40].map(weekBtn).join("")}</div>
      <label>Total serum bilirubin (mg/dL)<input type="number" inputmode="decimal" step="0.1" min="0" max="40" data-j="tsb" value="${esc(inp.tsb ?? "")}"></label></div>
    <div class="card stack" id="j-result"></div>
    <p><a href="${esc(J.linkUrl)}" target="_blank" rel="noopener" class="small-link">${esc(J.linkLabel)}</a></p>
    <button class="ghost" id="j-clear" type="button">Clear</button>`;
  const draw = () => {
    const ageBox = document.getElementById("j-age"), box = document.getElementById("j-result");
    let hours = null;
    if (inp.bDate && inp.bTime && inp.lDate && inp.lTime) {
      const h = (new Date(`${inp.lDate}T${inp.lTime}`) - new Date(`${inp.bDate}T${inp.bTime}`)) / 36e5;
      if (h < 0) ageBox.textContent = "The lab draw is before the birth. Check the dates and times.";
      else if (h > J.maxHours) ageBox.textContent = "This tool covers babies up to 14 days old.";
      else { hours = Math.floor(h); ageBox.innerHTML = `The baby was <strong>${hours} hours</strong> old at the lab draw.`; }
    } else ageBox.textContent = "Enter the date and time of birth and of the lab draw to work out the baby's age.";
    const tsb = (inp.tsb ?? "") === "" ? null : +inp.tsb;
    if (hours === null || !inp.weeks || tsb === null) { box.innerHTML = `<h2>Result</h2><p class="muted">Fill in the baby's age, weeks at delivery and bilirubin to see the result.</p>`; return; }
    const r = jaundiceResult(+inp.weeks, hours, tsb), T = J.results[r.key];
    const cls = r.key === "refer" ? "fail" : r.key === "close" ? "repeat" : "pass";
    const head = `<p style="margin:0"><strong>${esc(T.title)}</strong> ${esc(r.key === "m55" || r.key === "m7" ? (hours < 72 ? T.under72 : T.over72) : T.text)}</p>`;
    const extra = r.key === "close" ? `<ul class="cchd-steps" style="margin-top:6px"><li>${esc(T.under24)}</li><li>${esc(T.over24)}</li></ul>` : "";
    const where = r.key === "refer" ? `${tsb.toFixed(1)} is at or above the referral threshold of ${r.line.toFixed(1)}.` : `${tsb.toFixed(1)} is ${r.below.toFixed(1)} below the referral threshold of ${r.line.toFixed(1)}.`;
    box.innerHTML = `<h2>Result</h2><div class="cchd-result cchd-${cls}">${head}${extra}</div>
      <p class="muted">${esc(where)} Referral threshold for a ${inp.weeks === "40" ? "40+" : inp.weeks}-week baby at ${hours} hours.</p>`;
  };
  view.querySelectorAll("[data-j]").forEach(i => i.oninput = i.onchange = () => { inp[i.dataset.j] = i.value; draw(); });
  view.querySelectorAll('input[name="j-weeks"]').forEach(i => i.onchange = () => { inp.weeks = i.value; draw(); });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("j-clear").onclick = () => { jaundiceInput = {}; renderJaundiceTool(); };
  draw();
}

// ---------- Digital Tools: hemorrhage risk (Tiney, Dec 11 2026; MWC blood volume worksheet) ----------
let hemInput = { unit: "us" };   // memory only
function renderHemorrhageTool() {
  const H = R.hemorrhage, inp = hemInput, us = inp.unit === "us";
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(H.title)}</h1><p class="muted">${esc(H.intro)}</p>
    <div class="card stack">
      <div class="chips row">${[["us", "lb"], ["metric", "kg"]].map(([v, t]) => `<label><input type="radio" name="h-unit" value="${v}" ${inp.unit === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
      <label>Weight at term (${us ? "pounds" : "kilograms"})<input type="number" inputmode="decimal" min="30" max="500" step="0.1" id="h-weight" value="${esc(inp.weight ?? "")}"></label>
    </div>
    <div class="card stack" id="h-result"></div>
    <div class="card"><details class="card-fold" open><summary><h2>${esc(H.toleranceTitle)}</h2></summary>
      <p class="muted">${esc(H.toleranceIntro)}</p><ul class="cchd-steps">${H.tolerance.map(t => `<li>${esc(t)}</li>`).join("")}</ul></details></div>
    <p class="muted small-link">${esc(H.ownership)}</p>
    ${[].concat(R.hemorrhage.source || []).map(x => `<p class="muted small-link">${esc(x)}</p>`).join("")}
    <button class="ghost" id="h-clear" type="button">Clear</button>`;
  const draw = () => {
    const out = document.getElementById("h-result"), w = (inp.weight ?? "") === "" ? null : +inp.weight;
    if (!w) { out.innerHTML = `<h2>Result</h2><p class="muted">Enter the weight at term.</p>`; return; }
    const kg = us ? w / H.lbPerKg : w, tbv = Math.round(kg * H.mlPerKg), ml = p => Math.round(tbv * p / 100).toLocaleString();
    out.innerHTML = `<h2>Result</h2>
      <p>Total blood volume: <strong>${tbv.toLocaleString()} mL</strong></p>
      <p class="muted">${us ? `${w} lb ÷ ${H.lbPerKg} = ${Math.round(kg * 10) / 10} kg. ` : ""}Weight in kg × ${H.mlPerKg}.</p>
      <p class="cchd-result cchd-repeat"><strong>${esc(H.transferLabel)}:</strong> ${ml(H.transferPct)} mL</p>
      <p class="cchd-result cchd-fail"><strong>${esc(H.transfusionLabel)}:</strong> ${ml(H.transfusionPct)} mL</p>`;
  };
  document.getElementById("h-weight").oninput = e => { inp.weight = e.target.value; draw(); };
  view.querySelectorAll('input[name="h-unit"]').forEach(r => r.onchange = () => {
    // Switching converts what's typed.
    const w = (inp.weight ?? "") === "" ? null : +inp.weight;
    hemInput = { unit: r.value, weight: w === null ? "" : String(Math.round((r.value === "metric" ? w / H.lbPerKg : w * H.lbPerKg) * 10) / 10) };
    renderHemorrhageTool();
  });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("h-clear").onclick = () => { hemInput = { unit: inp.unit }; renderHemorrhageTool(); };
  draw();
}

// ---------- Digital Tools: New Ballard Score (Tiney, Dec 11 2026; Ballard et al. 1991) ----------
// Original line drawings for the New Ballard Score neuromuscular signs (drawn for Midwifery Wisdom; not copied from the article).
function ballardSvg(sign, score) {
  const W = 84, H = 60, rad = d => d * Math.PI / 180;
  const pt = (p, len, deg) => [p[0] + len * Math.cos(rad(deg)), p[1] - len * Math.sin(rad(deg))];   // deg: 0 = right, 90 = up
  const line = (a, b, cls = "") => `<path class="${cls}" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}"/>`;
  const poly = (pts, cls = "") => `<path class="${cls}" d="M${pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L")}"/>`;
  const limb = (start, l1, a1, l2, bend) => { const k = pt(start, l1, a1), f = pt(k, l2, a1 + bend); return poly([start, k, f]); };
  const arc = (c, r, d1, d2) => { const a = pt(c, r, d1), b = pt(c, r, d2), big = Math.abs(d2 - d1) > 180 ? 1 : 0, sw = d2 > d1 ? 0 : 1;
    return `<path class="arc" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} A${r} ${r} 0 ${big} ${sw} ${b[0].toFixed(1)} ${b[1].toFixed(1)}"/>`; };
  const arrow = (a, b) => { const ang = Math.atan2(a[1] - b[1], b[0] - a[0]) * 180 / Math.PI;
    return line(a, b, "arw") + poly([pt(b, 5, ang + 150), b, pt(b, 5, ang - 150)], "arw"); };
  let g = "";
  // Side-lying baby (head left): used for popliteal angle and heel to ear
  const sideBody = () => `<circle cx="12" cy="42" r="7"/><ellipse cx="33" cy="43" rx="14" ry="7"/>`;
  // Top-view baby (head up): used for arm recoil and scarf sign
  const topBody = (mid) => `<circle cx="42" cy="12" r="7"/><rect x="33" y="19" width="18" height="30" rx="9"/>${mid ? '<path class="mid" d="M42 20 L42 48"/>' : ""}`;
  if (sign === "posture") {
    // Lying on the back, head left. Score 0: arms and legs straight; legs then arms flex more with each score.
    const legA = [8, 22, 40, 55, 62][score], legB = [0, 35, 75, 110, 130][score];
    const armA = [28, 28, 32, 45, 60][score], armB = [0, 0, 0, 60, 120][score];
    g = `<circle cx="12" cy="30" r="7"/><ellipse cx="33" cy="30" rx="13" ry="7"/>`
      + limb([44, 27], 14, legA, 13, -legB) + limb([44, 33], 14, -legA, 13, legB)
      + limb([26, 24], 11, armA, 10, armB) + limb([26, 36], 11, -armA, 10, -armB);
  } else if (sign === "square") {
    // Forearm upright, hand bent toward it. The angle between hand and forearm is scored.
    const deg = [120, 90, 60, 45, 30, 0][score + 1], wrist = [34, 12];
    const hand = deg ? pt(wrist, 22, -90 + deg) : [wrist[0] + 3, wrist[1] + 22];
    g = line([34, 56], wrist) + (deg ? line(wrist, hand) : poly([wrist, [wrist[0] + 3, wrist[1]], hand]))
      + (deg > 0 ? arc(wrist, 9, -90, -90 + deg) : "");
  } else if (sign === "recoil") {
    // Arms after release: elbow angle. 180° = stays straight; under 90° = snaps back into flexion.
    const deg = [180, 160, 125, 100, 70][score];
    g = topBody(false) + limb([34, 23], 13, 235, 13, 180 - deg) + limb([50, 23], 13, -55, 13, -(180 - deg));
  } else if (sign === "popliteal") {
    // Thigh held down along the belly; the angle behind the knee is scored.
    const deg = [180, 160, 140, 120, 100, 90, 70][score + 1], hip = [46, 38], thigh = 165, knee = pt(hip, 18, thigh);
    const foot = pt(knee, 15, thigh - (180 - deg));
    g = sideBody() + poly([hip, knee, foot]) + arc(knee, 6, thigh - (180 - deg), thigh - 180);
  } else if (sign === "scarf") {
    // One arm drawn across the chest; where the elbow lands against the midline is scored.
    const ex = [66, 57, 49, 42, 37, 30][score + 1];
    g = topBody(true) + poly([[34, 23], [ex, 33], [Math.min(ex + 10, W - 4), 22]]) + arrow([8, 33], [24, 33])
      + `<path class="mark" d="M${ex} 29 L${ex} 37"/>`;
  } else if (sign === "heel") {
    // Foot drawn toward the ear without forcing. The knee flexes normally (lower leg trails behind the thigh, never bends backward):
    // score 0 = leg nearly straight, heel near the ear; higher scores = more knee flexion, heel further from the ear.
    const a = [168, 160, 150, 140, 128, 118][score + 1], knee = [180, 160, 140, 120, 100, 85][score + 1], hip = [46, 38];
    const k = pt(hip, 17, a), foot = pt(k, 16, a - (180 - knee));
    const ay = Math.max(foot[1] - 4, 8);   // arrow beside the foot, kept inside the picture
    g = sideBody() + poly([hip, k, foot]) + arrow([foot[0] + 12, ay], [foot[0] + 3, ay]);
  }
  return `<svg class="ballard-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${sign} ${score}">${g}</svg>`;
}
let ballardInput = {};   // memory only: { posture: 2, ..., gtype: "scrotal", genitals: 3 }
function renderBallardTool() {
  const B = R.ballard, inp = ballardInput;
  const physical = B.physical.concat(inp.gtype ? [{ id: "genitals", name: B.genitals.name, options: B.genitals.types.find(t => t.id === inp.gtype).options }] : []);
  const opt = (id, o, pic) => `<label class="${pic ? "ballard-tile" : ""}"><input type="radio" name="bal-${id}" value="${o.score}" ${inp[id] === o.score ? "checked" : ""}>
      ${pic ? ballardSvg(id, o.score) : ""}<span><strong>${o.score}</strong> ${esc(o.label)}</span></label>`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(B.title)}</h1><p class="muted">${esc(B.intro)}</p>
    <h2 class="section-title">Neuromuscular maturity</h2>
    ${B.neuro.map(s => `<div class="card stack"><h2>${esc(s.name)}</h2><p class="muted">${esc(s.how)}</p>
      <div class="ballard-grid">${s.options.map(o => opt(s.id, o, true)).join("")}</div></div>`).join("")}
    <h2 class="section-title">Physical maturity</h2>
    ${B.physical.map(s => `<div class="card stack"><h2>${esc(s.name)}</h2>${s.how ? `<p class="muted">${esc(s.how)}</p>` : ""}<div class="chips">${s.options.map(o => opt(s.id, o, false)).join("")}</div></div>`).join("")}
    <div class="card stack"><h2>${esc(B.genitals.name)}</h2>
      <div class="chips row">${B.genitals.types.map(t => `<label><input type="radio" name="bal-gtype" value="${t.id}" ${inp.gtype === t.id ? "checked" : ""}><span>${esc(t.label)}</span></label>`).join("")}</div>
      ${inp.gtype ? `<p class="muted">${esc(B.genitals.types.find(t => t.id === inp.gtype).how)}</p>` : ""}
      ${inp.gtype ? `<div class="chips">${B.genitals.types.find(t => t.id === inp.gtype).options.map(o => opt("genitals", o, false)).join("")}</div>` : ""}</div>
    <div class="card stack" id="bal-result"></div>
    ${B.source.map(x => `<p class="muted small-link">${esc(x)}</p>`).join("")}
    <button class="ghost" id="bal-clear" type="button">Clear</button>`;
  const draw = () => {
    const all = B.neuro.concat(physical), done = all.filter(s => inp[s.id] !== undefined), n = 12;
    const total = done.reduce((a, s) => a + inp[s.id], 0), box = document.getElementById("bal-result");
    if (done.length < n) { box.innerHTML = `<h2>Result</h2><p class="muted">${done.length} of ${n} signs scored${done.length ? ` (running total ${total})` : ""}.</p>`; return; }
    const weeks = 24 + total * 0.4;
    box.innerHTML = `<h2>Result</h2><p class="epds-total">${Math.round(weeks)} <span class="muted">weeks</span></p>
      <p>Total score <strong>${total}</strong>, ${Math.round(weeks * 10) / 10} weeks on the maturity rating (neuromuscular ${B.neuro.reduce((a, s) => a + inp[s.id], 0)}, physical ${physical.reduce((a, s) => a + inp[s.id], 0)}).</p>
      <p class="muted">${esc(B.accuracyNote)}</p>`;
  };
  view.querySelectorAll('input[name^="bal-"]').forEach(i => i.onchange = () => {
    const id = i.name.slice(4);
    if (id === "gtype") { inp.gtype = i.value; delete inp.genitals; renderBallardTool(); return; }
    inp[id] = +i.value; draw();
  });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("bal-clear").onclick = () => { ballardInput = {}; renderBallardTool(); window.scrollTo(0, 0); };
  draw();
}

// ---------- Bedside Tools: preeclampsia check (Tiney, Dec 10 2026; ACOG Practice Bulletin 222) ----------
let peInput = {};   // memory only
function preeclampsiaResult(inp) {
  const P = R.preeclampsia, n = k => (inp[k] ?? "") === "" ? null : +inp[k];
  const s1 = n("s1"), d1 = n("d1"), s2 = n("s2"), d2 = n("d2"), wk = n("weeks");
  if (wk === null || s1 === null || d1 === null) return null;
  const high = (s, d) => s >= P.high.sys || d >= P.high.dia, severe = (s, d) => s >= P.severe.sys || d >= P.severe.dia;
  const has2 = s2 !== null && d2 !== null;
  if (!high(s1, d1) && (!has2 || !high(s2, d2))) return "none";
  if (wk < P.fromWeeks) return "early";
  const sevConfirmed = has2 && severe(s1, d1) && severe(s2, d2);
  const confirmed = sevConfirmed || (has2 && high(s1, d1) && high(s2, d2) && inp.apart === "4h");
  if (!confirmed) return "recheck";
  if (sevConfirmed || P.severeFeatures.some(f => inp["sf-" + f.id])) return "peSevere";
  if (P.proteinuria.some(f => inp["pr-" + f.id])) return "pe";
  return "gh";
}
function renderPreeclampsiaTool() {
  const P = R.preeclampsia, inp = peInput;
  const bp = (n, label) => `<fieldset><span class="q">${esc(label)}</span><div class="row2">
    <label>Systolic<input type="number" inputmode="numeric" min="50" max="260" data-p="s${n}" value="${esc(inp["s" + n] ?? "")}"></label>
    <label>Diastolic<input type="number" inputmode="numeric" min="30" max="180" data-p="d${n}" value="${esc(inp["d" + n] ?? "")}"></label></div></fieldset>`;
  const ticks = (list, pre) => `<div class="chips">${list.map(f => `<label><input type="checkbox" data-p="${pre}-${f.id}" ${inp[pre + "-" + f.id] ? "checked" : ""}><span>${esc(f.label)}</span></label>`).join("")}</div>`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(P.title)}</h1><p class="muted">${esc(P.intro)}</p>
    <div class="card stack"><h2>Pregnancy</h2><label>Weeks pregnant<input type="number" inputmode="numeric" min="4" max="44" data-p="weeks" value="${esc(inp.weeks ?? "")}"></label></div>
    <div class="card stack"><h2>Blood pressure</h2>${bp(1, "First reading")}${bp(2, "Second reading")}
      <fieldset><span class="q">Time between readings</span><div class="chips row">${[["short", "Less than 4 hours"], ["4h", "4 hours or more"]].map(([v, t]) =>
        `<label><input type="radio" name="pe-apart" data-p="apart" value="${v}" ${inp.apart === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset></div>
    <div class="card stack"><h2>Urine protein</h2>${ticks(P.proteinuria, "pr")}</div>
    <div class="card stack"><h2>Symptoms and labs</h2>${ticks(P.severeFeatures, "sf")}</div>
    <div class="card" id="pe-result"></div>
    <p><a href="${esc(P.linkUrl)}" target="_blank" rel="noopener" class="small-link">${esc(P.linkLabel)}</a></p>
    <button class="ghost" id="pe-clear" type="button">Clear</button>`;
  const draw = () => {
    const r = preeclampsiaResult(inp), box = document.getElementById("pe-result");
    box.innerHTML = `<h2>Result</h2>${r ? `<p class="cchd-result cchd-${P.results[r].cls}"><strong>${esc(P.results[r].title)}</strong> ${esc(P.results[r].text)}</p>`
      : `<p class="muted">Enter weeks pregnant and the first reading.</p>`}`;
  };
  view.querySelectorAll("[data-p]").forEach(i => i.oninput = i.onchange = () => {
    inp[i.dataset.p] = i.type === "checkbox" ? i.checked : i.value; draw();
  });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("pe-clear").onclick = () => { peInput = {}; renderPreeclampsiaTool(); };
  draw();
}

// ---------- Bedside Tools: calculated blood loss (Tiney, Dec 10 2026; Stafford 2008) ----------
let eblInput = { unit: "us" };   // memory only
function renderBloodLossTool() {
  const B = R.bloodLoss, inp = eblInput, us = inp.unit === "us";
  const box = (k, label, attrs) => `<label>${label}<input type="number" ${attrs} data-b="${k}" value="${esc(inp[k] ?? "")}"></label>`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(B.title)}</h1><p class="muted">${esc(B.intro)}</p>
    <div class="card stack">
      <div class="chips row">${[["us", "ft, in + lb"], ["metric", "cm + kg"]].map(([v, t]) => `<label><input type="radio" name="b-unit" value="${v}" ${inp.unit === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
      <fieldset><span class="q">Height</span>${us ? `<div class="row2">${box("ft", "Feet", 'inputmode="numeric" min="3" max="7"')}${box("in", "Inches", 'inputmode="decimal" min="0" max="11.9" step="0.5"')}</div>` : box("cm", "Centimeters", 'inputmode="decimal" min="100" max="220"')}</fieldset>
      <fieldset><span class="q">Weight at the end of pregnancy</span>${us ? box("lb", "Pounds", 'inputmode="decimal" min="70" max="500"') : box("kg", "Kilograms", 'inputmode="decimal" min="30" max="230"')}</fieldset>
    </div>
    <div class="card stack"><h2>Hematocrit</h2><div class="row2">
      ${box("pre", "Before birth %", 'inputmode="decimal" min="15" max="60" step="0.1"')}${box("post", "After birth %", 'inputmode="decimal" min="10" max="60" step="0.1"')}</div>
      <p class="muted">${esc(B.timingNote)}</p></div>
    <div class="card" id="b-result"></div>
    <p class="muted small-link">${esc(B.source)}</p>
    <button class="ghost" id="b-clear" type="button">Clear</button>`;
  const n = k => (inp[k] ?? "") === "" ? null : +inp[k];
  const draw = () => {
    const out = document.getElementById("b-result");
    const inches = us ? (n("ft") === null && n("in") === null ? null : (n("ft") || 0) * 12 + (n("in") || 0)) : (n("cm") === null ? null : n("cm") / 2.54);
    const pounds = us ? n("lb") : (n("kg") === null ? null : n("kg") / 0.45359237);
    const pre = n("pre"), post = n("post");
    if (!inches || !pounds || !pre || post === null) { out.innerHTML = `<h2>Result</h2><p class="muted">Enter height, weight and both hematocrits.</p>`; return; }
    const vol = 0.75 * (inches * 50 + pounds * 25), share = (pre - post) / pre;
    if (share <= 0) { out.innerHTML = `<h2>Result</h2><p>No drop in hematocrit, so no loss can be calculated.</p><p class="muted">Pregnancy blood volume: about ${Math.round(vol).toLocaleString()} mL.</p>`; return; }
    const loss = vol * share, pph = loss >= B.pphMl;
    out.innerHTML = `<h2>Result</h2><p class="epds-total">${Math.round(loss).toLocaleString()} <span class="muted">mL</span></p>
      <p class="muted">${Math.round(share * 1000) / 10}% of a pregnancy blood volume of about ${Math.round(vol).toLocaleString()} mL.</p>
      <p class="cchd-result cchd-${pph ? "fail" : "pass"}">${esc(pph ? B.pph : B.belowPph)}</p>`;
  };
  view.querySelectorAll("[data-b]").forEach(i => i.oninput = () => { inp[i.dataset.b] = i.value; draw(); });
  view.querySelectorAll('input[name="b-unit"]').forEach(r => r.onchange = () => {
    // Switching converts what's typed (ft/in/lb ↔ cm/kg).
    const keep = { unit: r.value, pre: inp.pre, post: inp.post };
    if (r.value === "metric") {
      if (n("ft") !== null || n("in") !== null) keep.cm = String(Math.round(((n("ft") || 0) * 12 + (n("in") || 0)) * 2.54));
      if (n("lb") !== null) keep.kg = String(Math.round(n("lb") * 0.45359237 * 10) / 10);
    } else {
      if (n("cm") !== null) { const t = n("cm") / 2.54; keep.ft = String(Math.floor(t / 12)); keep.in = String(Math.round((t % 12) * 2) / 2); }
      if (n("kg") !== null) keep.lb = String(Math.round(n("kg") / 0.45359237));
    }
    eblInput = keep; renderBloodLossTool();
  });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("b-clear").onclick = () => { eblInput = { unit: inp.unit }; renderBloodLossTool(); };
  draw();
}

// ---------- Digital Tools: contraction timer (Tiney, Dec 10 2026) ----------
// Stored under its own key, times only: [{ s: startMs, e: endMs|null }]. Kept until Clear.
const CTX_KEY = "mwa:v1:contractions";
const loadCtx = () => { try { return JSON.parse(localStorage.getItem(CTX_KEY)) || []; } catch { return []; } };
const saveCtx = list => list.length ? localStorage.setItem(CTX_KEY, JSON.stringify(list)) : localStorage.removeItem(CTX_KEY);
const mss = ms => { const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
let ctxTick = null;
function ctxSummary(list) {
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const stats = set => {
    const durs = set.filter(c => c.e).map(c => c.e - c.s);
    const gaps = set.slice(1).map((c, i) => c.s - set[i].s);
    return { n: set.length, dur: avg(durs), freq: avg(gaps) };
  };
  const done = list.filter(c => c.e);
  return { last: stats(done.slice(-R.contractions.lastN)), hour: stats(done.filter(c => c.s >= Date.now() - R.contractions.lastMinutes * 6e4)) };
}
function renderContractionTimer() {
  const C = R.contractions;
  clearInterval(ctxTick);
  const draw = () => {
    const list = loadCtx(), running = list.length && !list[list.length - 1].e ? list[list.length - 1] : null, sm = ctxSummary(list);
    const box = (label, st) => `<div class="ctx-box"><span class="muted">${label}</span>
      <div><strong>${st.dur !== null ? mss(st.dur) : "–"}</strong><span class="muted small"> long</span></div>
      <div><strong>${st.freq !== null ? mss(st.freq) : "–"}</strong><span class="muted small"> apart</span></div>
      <span class="muted small">${st.n} contraction${st.n === 1 ? "" : "s"}</span></div>`;
    const rows = list.slice().reverse().map((c, i, arr) => {
      const prev = arr[i + 1];
      return `<tr><td>${new Date(c.s).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })}</td>
        <td>${c.e ? mss(c.e - c.s) : "…"}</td><td>${prev ? mss(c.s - prev.s) : "–"}</td></tr>`;
    }).join("");
    view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(C.title)}</h1><p class="muted">${esc(C.intro)}</p>
      <div class="card"><h2>Averages</h2><div class="ctx-sum">${box(`Last ${C.lastN}`, sm.last)}${box("Last hour", sm.hour)}</div></div>
      <button class="primary ctx-btn ${running ? "ctx-on" : ""}" id="ctx-toggle" type="button">${running ? `Stop <span id="ctx-run">${mss(Date.now() - running.s)}</span>` : "Start contraction"}</button>
      ${!running && list.length ? `<p class="muted" style="text-align:center">Resting <span id="ctx-rest">${mss(Date.now() - list[list.length - 1].e)}</span></p>` : ""}
      ${list.length ? `<div class="card"><h2>Contractions</h2><table class="ctx-table"><thead><tr><th>Started</th><th>Length</th><th>Apart</th></tr></thead><tbody>${rows}</tbody></table>
        <div class="row2" style="margin-top:12px"><button class="ghost" id="ctx-undo" type="button">Undo last</button><button class="ghost" id="ctx-clear" type="button">Clear</button></div></div>` : ""}`;
    document.getElementById("back").onclick = () => { clearInterval(ctxTick); learnState = { step: "home" }; renderLearn(); };
    document.getElementById("ctx-toggle").onclick = () => {
      const l = loadCtx(), last = l[l.length - 1];
      if (last && !last.e) last.e = Date.now(); else l.push({ s: Date.now(), e: null });
      saveCtx(l); draw();
    };
    const undo = document.getElementById("ctx-undo");
    if (undo) undo.onclick = () => { const l = loadCtx(); l.pop(); saveCtx(l); draw(); };
    const clr = document.getElementById("ctx-clear");
    if (clr) clr.onclick = () => { if (confirm("Clear all contraction times?")) { saveCtx([]); draw(); } };
  };
  draw();
  ctxTick = setInterval(() => {
    if (learnState.step !== "ctx" || !document.getElementById("ctx-toggle")) { clearInterval(ctxTick); return; }
    const list = loadCtx(), last = list[list.length - 1];
    const run = document.getElementById("ctx-run"), rest = document.getElementById("ctx-rest");
    if (run && last && !last.e) run.textContent = mss(Date.now() - last.s);
    if (rest && last && last.e) rest.textContent = mss(Date.now() - last.e);
  }, 1000);
}

// ---------- Digital Tools: labor progress (Tiney, Dec 11 2026) ----------
// One labor at a time, kept on the phone until Clear (times and findings only; no client details).
// { guide, parity: "first"|"later", start, full, push: "YYYY-MM-DDTHH:MM", exams: [{ id, t, dil, station, pos, flex, sync, membranes, caput, moulding }] }
// ===== Newborn Intake & Growth Graph (Tiney, Dec 12 2026) =====
// Normal breast milk intake (mean ± 2 SD, mL/kg/day) for the baby's age and weight; growth is a link out to Newt. Memory only.
let intakeInput = { wUnit: "lb", vUnit: "oz", per: "day" };
function renderIntakeTool() {
  const I = R.intake, inp = intakeInput, lb = inp.wUnit === "lb", oz = inp.vUnit === "oz";
  const radios = (name, key, opts) => `<div class="chips row">${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${inp[key] === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>`;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(I.title)}</h1><p class="muted">${esc(I.intro)}</p>
    <div class="card stack">
      ${radios("in-w", "wUnit", [["lb", "lb + oz"], ["kg", "kg"]])}
      ${radios("in-v", "vUnit", [["oz", "oz"], ["ml", "mL"]])}
      ${radios("in-per", "per", [["day", "Per day"], ["feed", "Per feed"]])}
      <div class="row2"><label>Date of birth<input type="date" data-in="bDate" max="${today()}" value="${esc(inp.bDate || "")}"></label>
      <label>Time of birth<input type="time" data-in="bTime" value="${esc(inp.bTime || "")}"></label></div>
      <p id="in-age" class="muted"></p>
      <fieldset><span class="q">Today's weight</span>${lb
        ? `<div class="row2"><label>Pounds<input type="number" inputmode="numeric" min="0" max="20" data-in="lb" value="${esc(inp.lb ?? "")}"></label>
           <label>Ounces<input type="number" inputmode="decimal" min="0" max="15.9" step="0.1" data-in="oz" value="${esc(inp.oz ?? "")}"></label></div>`
        : `<label>Kilograms<input type="number" inputmode="decimal" min="0" max="9" step="0.01" data-in="kg" value="${esc(inp.kg ?? "")}"></label>`}</fieldset>
      ${inp.per === "feed" ? `<label class="in-slide"><span>Feeds a day: <strong id="in-feeds-val">${inp.feeds ? esc(inp.feeds) : "slide to choose"}</strong></span>
        <input type="range" id="in-feeds" min="${I.feeds[0]}" max="${I.feeds[I.feeds.length - 1]}" step="1" value="${esc(inp.feeds || Math.round((I.feeds[0] + I.feeds[I.feeds.length - 1]) / 2))}">
        <span class="in-slide-ends"><span>${I.feeds[0]}</span><span>${I.feeds[I.feeds.length - 1]}</span></span></label>` : ""}
    </div>
    <div class="card stack" id="in-result"></div>
    <div class="card stack"><h2>Growth</h2><p class="muted">To check this baby's weight against growth curves for breastfed newborns, use Newt.</p>
      <p><a href="${esc(I.newtUrl)}" target="_blank" rel="noopener" class="small-link">${esc(I.newtLabel)}</a></p></div>
    <p class="muted small-link">${esc(I.ownership)}</p>
    ${I.source.map(x => `<p class="muted small-link">${esc(x.text)} <a class="small-link" href="https://doi.org/${esc(x.doi)}" target="_blank" rel="noopener">doi:${esc(x.doi)}</a></p>`).join("")}
    <button class="ghost" id="in-clear" type="button">Clear</button>`;
  const kg = () => {
    if (lb) { if ((inp.lb ?? "") === "" && (inp.oz ?? "") === "") return null; const g = ((+inp.lb || 0) * 16 + (+inp.oz || 0)) * I.gramsPerOunce; return g ? g / 1000 : null; }
    return (inp.kg ?? "") === "" || !+inp.kg ? null : +inp.kg;
  };
  const num = ml => oz ? String(Math.round(ml / I.mlPerOz * 10) / 10) : String(Math.round(ml)), u = oz ? "oz" : "mL";
  const vol = ml => `${num(ml)} ${u}`, range = (a, b) => `${num(a)}–${num(b)} ${u}`;
  const draw = () => {
    const ageBox = document.getElementById("in-age"), box = document.getElementById("in-result");
    let hours = null;
    if (inp.bDate && inp.bTime) { hours = (Date.now() - new Date(`${inp.bDate}T${inp.bTime}`).getTime()) / 36e5; }
    if (hours !== null) {
      if (hours < 0) { ageBox.textContent = "The birth time is in the future."; hours = null; }
      else { const d = Math.floor(hours / 24), h = Math.floor(hours % 24); ageBox.textContent = `Age: ${d ? `${d} day${d === 1 ? "" : "s"} ` : ""}${h} hour${h === 1 ? "" : "s"} (day ${d + 1}).`; }
    } else ageBox.textContent = "";
    const w = kg(), feeds = +inp.feeds || null, perFeed = inp.per === "feed";
    if (hours === null || !w) { box.innerHTML = `<h2>Normal intake</h2><p class="muted">Enter the date and time of birth and today's weight.</p>`; return; }
    const day = Math.floor(hours / 24) + 1;
    if (day > I.maxDay) { box.innerHTML = `<h2>Normal intake</h2><p class="muted">This tool covers the first 8 weeks (56 days).</p>`; return; }
    if (perFeed && !feeds) { box.innerHTML = `<h2>Normal intake</h2><p class="muted">Slide to choose how many feeds a day.</p>`; return; }
    const band = I.bands.find(b => day >= b.from && day <= b.to), div = perFeed ? feeds : 1, unitWord = perFeed ? "per feed" : "a day";
    const lo = band.lo * w / div, hi = band.hi * w / div, mean = band.mean * w / div;
    const abm = hours < 96 ? I.abm.find(a => hours < a.hours) : null;
    let abmHtml = "";
    if (abm) abmHtml = perFeed
      ? `<p><strong>Colostrum, ${esc(abm.label.toLowerCase())}:</strong> ${range(abm.lo, abm.hi)} per feed (ABM average reported intakes).</p>`
      : `<p><strong>Colostrum, ${esc(abm.label.toLowerCase())}:</strong> ${range(abm.lo, abm.hi)} per feed (ABM average reported intakes). Tap Per feed and the number of feeds to compare.</p>`;
    box.innerHTML = `<h2>Normal intake</h2>
      <p class="epds-total">${range(lo, hi)}</p><p class="muted" style="margin-top:-8px">normal range ${unitWord}</p>
      <p>Average ${vol(mean)} ${unitWord}. ${esc(band.label)}, ${Math.round(w * 100) / 100} kg${perFeed ? `, ${feeds} feeds a day` : ""}.</p>
      ${abmHtml}${day >= 11 && day <= 28 ? `<p class="muted small">${esc(I.kentNote)}</p>` : ""}
      ${intakeGraph(I, w, day, div, vol, unitWord)}
      <p class="muted small">${esc(I.note)}</p>`;
  };
  view.querySelectorAll("[data-in]").forEach(i => i.oninput = () => { inp[i.dataset.in] = i.value; draw(); });
  // The slider counts only once she moves it (no assumed number of feeds).
  const sl = document.getElementById("in-feeds");
  if (sl) sl.oninput = () => { inp.feeds = sl.value; document.getElementById("in-feeds-val").textContent = sl.value; draw(); };
  view.querySelectorAll('input[name="in-v"], input[name="in-per"]').forEach(r => r.onchange = () => { inp[r.name === "in-v" ? "vUnit" : "per"] = r.value; renderIntakeTool(); });
  view.querySelectorAll('input[name="in-w"]').forEach(r => r.onchange = () => {
    // Switching converts what she typed (lb + oz <-> kg).
    const k = kg();
    if (k) { if (r.value === "kg") inp.kg = String(Math.round(k * 100) / 100); else { const o = k * 1000 / I.gramsPerOunce; inp.lb = String(Math.floor(o / 16)); inp.oz = String(Math.round((o % 16) * 10) / 10); } }
    inp.wUnit = r.value; renderIntakeTool();
  });
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("in-clear").onclick = () => { intakeInput = { wUnit: inp.wUnit, vUnit: inp.vUnit, per: inp.per }; renderIntakeTool(); };
  draw();
}
// The normal range band across the 8 weeks for this baby's weight, with today marked.
function intakeGraph(I, w, day, div, vol, unitWord) {
  const W = 340, H = 200, L = 44, Rr = 10, T = 12, B = 30, max = Math.max(...I.bands.map(b => b.hi)) * w / div;
  const x = d => L + (d - 1) / I.maxDay * (W - L - Rr), y = v => T + (1 - v / max) * (H - T - B);
  let band = "", mean = "";
  I.bands.forEach(b => {
    band += `<rect class="lp-range" x="${x(b.from)}" y="${y(b.hi * w / div)}" width="${x(b.to + 1) - x(b.from)}" height="${y(b.lo * w / div) - y(b.hi * w / div)}"/>`;
    mean += `<line class="in-mean" x1="${x(b.from)}" x2="${x(b.to + 1)}" y1="${y(b.mean * w / div)}" y2="${y(b.mean * w / div)}"/>`;
  });
  let ticks = "";
  [1, 8, 15, 22, 29, 36, 43, 50, 57].forEach((d, i) => { ticks += `<text class="lp-xlab" x="${x(d)}" y="${H - 12}" text-anchor="middle">${i ? `${i}w` : "0"}</text>`; });
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; ticks += `<line class="lp-grid" x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}"/><text class="lp-ylab" x="${L - 4}" y="${y(v) + 3}" text-anchor="end">${vol(v).replace(/ (oz|mL)$/, "")}</text>`; }
  const tx = x(day + 0.5);
  return `<svg viewBox="0 0 ${W} ${H}" class="lp-svg" role="img" aria-label="Normal intake range over 8 weeks">${ticks}${band}${mean}
    <line class="in-today" x1="${tx}" x2="${tx}" y1="${T}" y2="${H - B}"/><text class="lp-note" x="${Math.min(tx + 3, W - 40)}" y="${T + 10}">today</text></svg>
    <p class="muted small lp-key"><span class="lp-k-r">■</span> normal range, ${vol(0).split(" ")[1]} ${unitWord} &nbsp; <span class="in-k-m">—</span> average &nbsp; <span class="in-k-t">|</span> today</p>`;
}

const LAB_KEY = "mwa:v1:labor";
const loadLab = () => { try { return Object.assign({ guide: "who", parity: null, start: "", full: "", push: "", exams: [] }, JSON.parse(localStorage.getItem(LAB_KEY)) || {}); } catch { return { guide: "who", parity: null, start: "", full: "", push: "", exams: [] }; } };
const saveLab = l => localStorage.setItem(LAB_KEY, JSON.stringify(l));
const labNowStr = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const labT = s => s ? new Date(s).getTime() : null;
const labHours = ms => ms / 36e5;
const labDur = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} m`; };
function labClock(s) {
  const d = new Date(s), t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString() ? t : `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${t}`;
}
let labDraft = null, labEditId = null;
const labSorted = l => l.exams.slice().sort((a, b) => labT(a.t) - labT(b.t));
const labDilExams = l => labSorted(l).filter(e => e.dil !== null && e.dil !== undefined && e.dil !== "");
function labFullTime(l) { if (l.full) return l.full; const e = labDilExams(l).find(e => +e.dil === 10); return e ? e.t : ""; }

// The chosen guide's reading of the first stage, at the latest check with a dilation.
function labReading(l) {
  const G = R.labor.guides[l.guide], ex = labDilExams(l);
  if (!ex.length) return { key: "none", text: "Add a check with a dilation to see this guide's reading." };
  const last = ex[ex.length - 1], d = +last.dil, tl = labT(last.t);
  if (d >= 10) return { key: "complete", text: "Fully dilated: the first stage is complete." };
  if (d < G.active) return { key: "latent", text: `Latent phase by this guide (active labor starts at ${G.active} cm). Progress isn't judged against time before then.` };
  const firstAt = cm => ex.find(e => +e.dil === cm);
  if (G.method === "percm" || G.method === "stall") {
    // Time spent at each centimeter (from active labor on), measured from the first check at it to the first check past it.
    const lim = cm => G.method === "percm" ? (G.limits[cm] ?? G.limits[9]) : G.stallHours;
    const earlier = [];
    ex.forEach((e, i) => { const cm = +e.dil; if (cm < G.active || cm >= d || (i && +ex[i - 1].dil === cm)) return;
      const next = ex.find(x => labT(x.t) > labT(e.t) && +x.dil > cm); if (!next) return;
      const h = labHours(labT(next.t) - labT(e.t)); if (h >= lim(cm)) earlier.push(`${labDur(h)} at ${cm} cm (${G.method === "percm" ? `limit ${lim(cm)} hours` : "past the 4-hour mark"})`); });
    const since = firstAt(d), by = labT(since.t) + lim(d) * 36e5, h = labHours(tl - labT(since.t));
    const what = G.method === "percm" ? `This guide's time limit at ${d} cm is ${lim(d)} hours` : `ACOG's 4-hour mark at ${d} cm`;
    let text = h >= lim(d)
      ? `No change for ${labDur(h)} at ${d} cm, past ${G.method === "percm" ? `this guide's ${lim(d)}-hour limit` : "ACOG's 4-hour mark"}.`
      : `Reached ${d} cm at ${labClock(since.t)}. ${G.method === "percm" ? `${what}, so the next centimeter would be expected by ${labClock(new Date(by))}.` : `${what} falls at ${labClock(new Date(by))}.`}`;
    if (h < lim(d) && Date.now() > by) text += " That time has passed; a new check would show whether labor has moved on.";
    if (G.method === "stall" && (h >= lim(d) || earlier.length)) {
      const mem = labSorted(l).reverse().find(e => e.membranes);
      text += ` ACOG's arrest definition also needs ruptured membranes and adequate contractions. ${mem ? `Membranes: ${mem.membranes.toLowerCase()} (check at ${labClock(mem.t)}).` : "Membranes not recorded."}`;
    }
    if (earlier.length) text += ` Earlier in this labor: ${earlier.join("; ")}.`;
    return { key: h >= lim(d) ? "slow" : earlier.length ? "earlier" : "ok", text: (h >= lim(d) ? "Slower than expected by this guide. " : earlier.length ? "" : "Within the expected range. ") + text };
  }
  // Rate guides: at least 2 cm in 4 hours, counted within active labor; a 2-hour recheck with less than 1 cm confirms delay.
  const active = ex.filter(e => +e.dil >= G.active), a0 = active[0];
  const back = active.filter(e => labT(e.t) <= tl - G.hours * 36e5).pop();
  const ref = back || a0, span = labHours(tl - labT(ref.t)), gain = d - +ref.dil;
  if (!back) return { key: "ok", text: `Within the expected range. ${labDur(span)} of active labor so far (less than 4 hours, so the 2 cm in 4 hours check doesn't apply yet).` };
  const pace = `${gain} cm in ${labDur(span)}.`;
  if (gain * G.hours / span >= G.cm) return { key: "ok", text: `Within the expected range: ${pace} This guide expects at least ${G.cm} cm in ${G.hours} hours.` };
  // Was delay already suspected at an earlier check, at least 2 hours ago, with less than 1 cm since?
  const prev = active.filter(e => labT(e.t) <= tl - 2 * 36e5).pop();
  if (prev && prev !== ref && d - +prev.dil < 1) {
    const pBack = active.filter(e => labT(e.t) <= labT(prev.t) - G.hours * 36e5).pop();
    if (pBack && (+prev.dil - +pBack.dil) * G.hours / labHours(labT(prev.t) - labT(pBack.t)) < G.cm)
      return { key: "confirmed", text: `Delay by this guide: ${pace} Less than 1 cm since the check at ${labClock(prev.t)}, which was already slower than expected.` };
  }
  return { key: "slow", text: `Slower than expected by this guide: ${pace} This guide expects at least ${G.cm} cm in ${G.hours} hours. If delay is suspected, the guide checks again in 2 hours; less than 1 cm in those 2 hours confirms delay.` };
}
function labSecond(l) {
  const G = R.labor.guides[l.guide], S = G.second, from = S.clock === "full" ? labFullTime(l) : l.push;
  if (!from) return null;
  const h = labHours(Date.now() - labT(from)), mark = l.parity ? S[l.parity] : null;
  const what = S.clock === "full" ? "since full dilation" : "since pushing began";
  let text = `Second stage: ${labDur(h)} ${what}.`;
  if (mark) text += h >= mark ? ` Past this guide's ${mark}-hour mark for ${l.parity === "first" ? "a primip" : "a multip"}.` : ` This guide's mark for ${l.parity === "first" ? "a primip" : "a multip"}: ${mark} hours.`;
  else text += ` This guide's marks: ${S.first} hours (primip), ${S.later} hours (multips). Choose primip or multip above to compare.`;
  return { text: text + (S.note ? ` ${S.note}` : ""), past: mark !== null && h >= mark };
}
function labPartogram(l) {
  const G = R.labor.guides[l.guide], ex = labSorted(l), W = 340, H = 230, L = 26, Rr = 26, T = 10, B = 24;
  const times = [...ex.map(e => labT(e.t)), labT(l.start), labT(l.active), labT(labFullTime(l)), labT(l.push)].filter(x => x);
  if (!times.length) return `<p class="muted">Your checks will be plotted here.</p>`;
  const t0 = Math.min(...times), span = Math.max(8, Math.ceil(labHours(Math.max(...times) - t0) + 1));
  const x = t => L + (labHours(t - t0) / span) * (W - L - Rr), yD = d => T + (10 - d) / 10 * (H - T - B), yS = s => yD(6 - s * 4 / 3); // station falls as the baby descends; 0 station lines up with 6 cm, -3 with 10 cm, +3 with 2 cm
  let g = `<rect class="lp-latent" x="${L}" y="${yD(G.active)}" width="${W - L - Rr}" height="${yD(0) - yD(G.active)}"/><text class="lp-note" x="${L + 4}" y="${yD(0) - 4}">latent (below ${G.active} cm)</text>`;
  for (let d = 0; d <= 10; d += 2) g += `<line class="lp-grid" x1="${L}" x2="${W - Rr}" y1="${yD(d)}" y2="${yD(d)}"/><text class="lp-ylab" x="${L - 4}" y="${yD(d) + 4}">${d}</text>`;
  for (let s = -3; s <= 3; s += 1) g += `<text class="lp-slab" x="${W - Rr + 4}" y="${yS(s) + 3}">${s > 0 ? "+" + s : s}</text>`;
  const step = span <= 12 ? 2 : span <= 24 ? 4 : 6;
  for (let h = 0; h <= span; h += step) g += `<text class="lp-xlab" x="${x(t0 + h * 36e5)}" y="${H - 8}">${h}h</text>`;
  // The chosen guide's expected range.
  const dx = labDilExams(l);
  if (G.method === "percm" || G.method === "stall") {
    const seen = new Set();
    dx.forEach(e => { const d = +e.dil; if (d < G.active || d >= 10 || seen.has(d)) return; seen.add(d);
      const lim = G.method === "percm" ? (G.limits[d] ?? G.limits[9]) : G.stallHours, t = labT(e.t);
      g += `<rect class="lp-range" x="${x(t)}" y="${yD(Math.min(10, d + 1))}" width="${Math.max(1, Math.min(x(t + lim * 36e5), W - Rr) - x(t))}" height="${yD(d) - yD(Math.min(10, d + 1))}"/>`; });
  } else {
    const a0 = dx.find(e => +e.dil >= G.active);
    if (a0) { const t = labT(a0.t), d = +a0.dil, tEnd = t + (10 - d) / (G.cm / G.hours) * 36e5;
      g += `<path class="lp-range" d="M${x(t)},${yD(d)} L${x(tEnd)},${yD(10)} L${x(t)},${yD(10)} Z"/><line class="lp-pace" x1="${x(t)}" y1="${yD(d)}" x2="${x(tEnd)}" y2="${yD(10)}"/>`; }
  }
  const vline = (s, cls, label) => s ? `<line class="${cls}" x1="${x(labT(s))}" x2="${x(labT(s))}" y1="${T}" y2="${H - B}"/><text class="lp-vlab" x="${x(labT(s)) + 2}" y="${T + 8}">${label}</text>` : "";
  g += vline(l.start, "lp-v", "start") + vline(labFullTime(l), "lp-v full", "10 cm") + vline(l.push, "lp-v push", "push");
  const st = ex.filter(e => e.station !== null && e.station !== undefined && e.station !== "");
  if (st.length) { g += `<path class="lp-sline" d="${st.map((e, i) => `${i ? "L" : "M"}${x(labT(e.t))},${yS(+e.station)}`).join("")}"/>`;
    st.forEach(e => { const cx = x(labT(e.t)), cy = yS(+e.station); g += `<path class="lp-sdot" d="M${cx - 4},${cy + 3}L${cx + 4},${cy + 3}L${cx},${cy - 4}Z"/>`; }); }
  if (dx.length) { g += `<path class="lp-dline" d="${dx.map((e, i) => `${i ? "L" : "M"}${x(labT(e.t))},${yD(+e.dil)}`).join("")}"/>`;
    dx.forEach(e => { g += `<circle class="lp-ddot" cx="${x(labT(e.t))}" cy="${yD(+e.dil)}" r="3.2"/>`; }); }
  // Active labor began (Tiney, Dec 15 2026): a small × on the time axis, to compare with where the lines cross.
  if (l.active) { const ax = x(labT(l.active)), ay = yD(0); g += `<path class="lp-active" d="M${ax - 4},${ay - 4}L${ax + 4},${ay + 4}M${ax - 4},${ay + 4}L${ax + 4},${ay - 4}"/>`; }
  return `<svg class="lp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Partogram">${g}</svg>
    <p class="muted small lp-key"><span class="lp-k-d">●</span> dilation (cm, left) &nbsp; <span class="lp-k-s">▲</span> station (right) &nbsp; <span class="lp-k-r">■</span> ${esc(G.name)} expected range${l.active ? ` &nbsp; <span class="lp-k-a">×</span> active labor began` : ""}</p>`;
}
function labFindings(l) {
  const ex = labSorted(l).reverse(), pick = k => ex.find(e => e[k]);
  const parts = [["pos", v => v], ["flex", v => v.toLowerCase()], ["sync", v => v.toLowerCase()]].map(([k, f]) => { const e = pick(k); return e ? f(e[k]) : null; }).filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}
// Fold state for Please read and Checks (both start closed, Tiney Dec 15 2026); kept while the tool is open.
let labReadOpen = false, labChecksOpen = false, labGlOpen = false;   // Guidelines card starts closed too (Tiney, Dec 15 2026)
const labRef = x => `<p class="muted small-link">${x.doi ? `<a class="small-link" href="https://doi.org/${esc(x.doi)}" target="_blank" rel="noopener">${esc(x.text)}</a>` : esc(x.text)}</p>`;
function renderLaborTool() {
  const LB = R.labor, l = loadLab(), G = LB.guides[l.guide];
  if (!labDraft) labDraft = { t: labNowStr() };
  const startH = l.start ? labHours(Date.now() - labT(l.start)) : null, full = labFullTime(l);
  const firstEnd = full ? labT(full) : Date.now();
  const firstH = l.start ? labHours(firstEnd - labT(l.start)) : null;
  // Community-birth summary.
  const dx = labDilExams(l);
  let change = "";
  if (dx.length >= 2) {
    const a = dx[0], b = dx[dx.length - 1], p = dx[dx.length - 2];
    const twoDays = new Date(a.t).toDateString() !== new Date(b.t).toDateString();
    const when = e => twoDays ? `${new Date(e.t).toLocaleDateString([], { month: "short", day: "numeric" })}, ${new Date(e.t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : labClock(e.t);
    change = `<li><strong>Is it changing?</strong> Dilation went from ${a.dil} to ${b.dil} cm between ${when(a)} and ${when(b)} (${labDur(labHours(labT(b.t) - labT(a.t)))}).${+b.dil === +p.dil ? ` No change between the last two checks (${labDur(labHours(labT(b.t) - labT(p.t)))}).` : ""}</li>`;
  } else if (dx.length === 1) change = `<li><strong>Is it changing?</strong> One check so far (${dx[0].dil} cm). A second check shows the change.</li>`;
  let mana = "";
  if (firstH !== null && l.parity) {
    const passed = LB.mana[l.parity].filter(m => firstH >= m.hours).pop();
    mana = passed ? `<li><strong>Community evidence:</strong> ${esc(passed.text)}</li>`
      : `<li><strong>Community evidence:</strong> First stage ${labDur(firstH)} so far${full ? " (to full dilation)" : ""}. MANA Stats marks for ${l.parity === "first" ? "a primip: about 21 and 24 hours" : "a multip: 12 hours"}.</li>`;
  } else if (l.start && !l.parity) mana = `<li class="muted">Choose primip or multip above to see the community-birth markers.</li>`;
  const sec = labSecond(l), reading = labReading(l);
  const pushH = l.push ? labHours(Date.now() - labT(l.push)) : null;
  const aabc = pushH !== null && l.parity && pushH >= LB.aabc[l.parity] ? `<li><strong>Community evidence:</strong> Pushing ${labDur(pushH)}, past ${LB.aabc[l.parity]} hours. ${esc(LB.aabc.text)}</li>` : "";
  const slow = ["slow", "confirmed", "earlier"].includes(reading.key) || (firstH !== null && l.parity && LB.mana[l.parity].some(m => firstH >= m.hours)) || (sec && sec.past);
  const fnd = labFindings(l);
  const posLine = slow ? `<li><strong>Position findings:</strong> ${fnd ? esc(fnd) : "none recorded yet"}. <a href="${esc(LB.spinningUrl)}" target="_blank" rel="noopener">${esc(LB.spinningLabel)}</a></li>` : "";
  const summary = (change || mana || aabc || posLine) ? `<ul class="cchd-steps">${change}${mana}${aabc}${posLine}</ul>` : `<p class="muted">Add checks below. The summary fills in as you go.</p>`;
  const chip = (field, v, label) => `<button type="button" class="lp-chip ${String(labDraft[field] ?? "") === String(v) ? "on" : ""}" data-f="${field}" data-v="${esc(String(v))}">${esc(label ?? String(v))}</button>`;
  const rows = labSorted(l).reverse().map(e => {
    const bits = [e.dil !== null && e.dil !== "" && e.dil !== undefined ? `${e.dil} cm` : null, e.station !== null && e.station !== "" && e.station !== undefined ? `station ${+e.station > 0 ? "+" + e.station : e.station}` : null, e.pos, e.flex, e.sync, e.membranes ? `membranes ${e.membranes.toLowerCase()}` : null, e.caput ? `caput ${e.caput}` : null, e.moulding ? `moulding ${e.moulding}` : null].filter(Boolean).join(" · ");
    return `<li class="lp-row"><div><strong>${esc(labClock(e.t))}</strong><br><span class="muted small">${esc(bits || "no findings")}</span></div><div class="lp-row-btns"><button type="button" class="ghost lp-small" data-edit="${e.id}">Edit</button><button type="button" class="ghost lp-small" data-del="${e.id}">Delete</button></div></li>`;
  }).join("");
  const y = window.scrollY;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(LB.title)}</h1><p class="muted">${esc(LB.intro)}</p>
    <div class="card"><details class="card-fold" id="lp-read" ${labReadOpen ? "open" : ""}><summary><h2>Please read</h2></summary><ol class="cchd-steps">${LB.disclaimers.map(t => `<li>${esc(t)}</li>`).join("")}</ol></details></div>
    <div class="lp-guides">${Object.entries(LB.guides).map(([k, g]) => `<button type="button" class="lp-guide ${l.guide === k ? "on" : ""}" data-guide="${k}">${esc(g.name)}</button>`).join("")}</div>
    <div class="card stack lp-about"><h2>This labor</h2>
      <div class="lp-chips"><button type="button" class="lp-chip ${l.parity === "first" ? "on" : ""}" data-parity="first">Primip</button><button type="button" class="lp-chip ${l.parity === "later" ? "on" : ""}" data-parity="later">Multip</button></div>
      <label>Contractions began<input type="datetime-local" data-when="start" value="${esc(l.start || "")}"></label>
      <label>Active labor began<input type="datetime-local" data-when="active" value="${esc(l.active || "")}"></label>
      <label>Fully dilated${!l.full && full ? ` <span class="muted small">(from the 10 cm check)</span>` : ""}<input type="datetime-local" data-when="full" value="${esc(l.full || full || "")}"></label>
      <label>Pushing began<input type="datetime-local" data-when="push" value="${esc(l.push || "")}"></label>
      ${summary}</div>
    <div class="card stack" id="lp-form"><h2>${labEditId ? "Edit check" : "Add a check"}</h2>
      <label>Time<input type="datetime-local" id="lp-t" value="${esc(labDraft.t || "")}"></label>
      <p class="lp-lab">Dilation (cm)</p><div class="lp-chips lp-cols6">${[0,1,2,3,4,5,6,7,8,9,10].map(v => chip("dil", v)).join("")}</div>
      <details class="card-fold" ${["station","pos","flex","sync","membranes","caput","moulding"].some(k => labDraft[k]) ? "open" : ""}><summary><span>More findings (optional)</span></summary>
        <p class="lp-lab">Station</p><div class="lp-chips lp-cols7">${[-3,-2,-1,0,1,2,3].map(v => chip("station", v, v > 0 ? "+" + v : String(v))).join("")}</div>
        <p class="lp-lab">Position</p><div class="lp-chips">${LB.positions.map(v => chip("pos", v)).join("")}</div>
        <p class="lp-lab">Flexion</p><div class="lp-chips">${["Flexed", "Deflexed"].map(v => chip("flex", v)).join("")}</div>
        <p class="lp-lab">Synclitism</p><div class="lp-chips">${["Synclitic", "Anterior asynclitic", "Posterior asynclitic"].map(v => chip("sync", v)).join("")}</div>
        <p class="lp-lab">Membranes</p><div class="lp-chips">${["Intact", "Ruptured"].map(v => chip("membranes", v)).join("")}</div>
        <p class="lp-lab">Caput</p><div class="lp-chips">${["0", "+", "++", "+++"].map(v => chip("caput", v)).join("")}</div>
        <p class="lp-lab">Moulding</p><div class="lp-chips">${["0", "+", "++", "+++"].map(v => chip("moulding", v)).join("")}</div>
      </details>
      <div class="row2"><button type="button" class="primary" id="lp-save">${labEditId ? "Save changes" : "Add check"}</button><button type="button" class="ghost" id="lp-cancel">${labEditId ? "Cancel" : "Clear form"}</button></div></div>
    <div class="card"><h2>${esc(G.name)} reading</h2>
      <p class="muted small">On the chart, active labor is estimated to start where the dilation and station lines cross.</p>
      <div class="lp-graph">${labPartogram(l)}</div>
      <div class="cchd-result cchd-${["slow", "confirmed", "earlier"].includes(reading.key) ? "repeat" : "pass"}">${esc(reading.text)}</div>
      ${sec ? `<p style="margin:10px 0 0">${esc(sec.text)}</p>` : ""}
      <details class="card-fold" style="margin-top:10px"><summary><span class="muted small">About this guide</span></summary><p class="muted small">${esc(G.about)}</p></details></div>
    ${rows ? `<div class="card"><details class="card-fold" id="lp-checks" ${labChecksOpen ? "open" : ""}><summary><h2>Checks</h2></summary><ul class="plain lp-list">${rows}</ul></details></div>` : ""}
    <div class="card"><details class="card-fold" id="lp-gl" ${labGlOpen ? "open" : ""}><summary><h2>Guidelines</h2></summary>${LB.guidelines.map(labRef).join("")}</details></div>
    <p class="muted small-link">${esc(LB.ownership)}</p>
    <p class="small-link lp-src-h"><strong>Sources</strong></p>${LB.source.map(labRef).join("")}
    <button class="ghost" id="lp-clear" type="button">Clear this labor</button>`;
  window.scrollTo(0, y);
  const redraw = () => renderLaborTool();
  document.getElementById("lp-read").ontoggle = e => { labReadOpen = e.target.open; };
  document.getElementById("lp-gl").ontoggle = e => { labGlOpen = e.target.open; };
  const chk = document.getElementById("lp-checks"); if (chk) chk.ontoggle = e => { labChecksOpen = e.target.open; };
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  view.querySelectorAll("[data-guide]").forEach(b => b.onclick = () => { const m = loadLab(); m.guide = b.dataset.guide; saveLab(m); redraw(); });
  view.querySelectorAll("[data-parity]").forEach(b => b.onclick = () => { const m = loadLab(); m.parity = m.parity === b.dataset.parity ? null : b.dataset.parity; saveLab(m); redraw(); });
  view.querySelectorAll("[data-when]").forEach(i => i.onchange = () => { const m = loadLab(); m[i.dataset.when] = i.value; saveLab(m); redraw(); });
  document.getElementById("lp-t").onchange = e => { labDraft.t = e.target.value; };
  view.querySelectorAll(".lp-chip[data-f]").forEach(b => b.onclick = () => {
    const f = b.dataset.f, v = b.dataset.v; labDraft[f] = String(labDraft[f] ?? "") === v ? null : v; redraw(); });
  document.getElementById("lp-save").onclick = () => {
    const m = loadLab(), d = labDraft;
    if (!d.t) { alert("Add the time of the check."); return; }
    const rec = { id: labEditId || String(Date.now()), t: d.t, dil: d.dil ?? null, station: d.station ?? null, pos: d.pos || null, flex: d.flex || null, sync: d.sync || null, membranes: d.membranes || null, caput: d.caput || null, moulding: d.moulding || null };
    if (!["dil","station","pos","flex","sync","membranes","caput","moulding"].some(k => rec[k] !== null && rec[k] !== "")) { alert("Add at least one finding."); return; }
    m.exams = m.exams.filter(e => e.id !== rec.id).concat(rec); saveLab(m);
    labDraft = null; labEditId = null; redraw();
  };
  document.getElementById("lp-cancel").onclick = () => { labDraft = null; labEditId = null; redraw(); };
  view.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => {
    const e = loadLab().exams.find(x => x.id === b.dataset.edit); if (!e) return;
    labEditId = e.id; labDraft = { ...e }; redraw(); document.getElementById("lp-form").scrollIntoView({ block: "start" }); });
  view.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    if (!confirm("Delete this check?")) return; const m = loadLab(); m.exams = m.exams.filter(e => e.id !== b.dataset.del); saveLab(m); redraw(); });
  document.getElementById("lp-clear").onclick = () => { if (!confirm("Clear this labor? All checks and times will be removed.")) return; localStorage.removeItem(LAB_KEY); labDraft = null; labEditId = null; redraw(); window.scrollTo(0, 0); };
}

// ---------- Digital Tools: fetal heart tone baseline finder (Tiney, Dec 11 2026) ----------
// Memory only. slots[k] = the number tapped for the k-th 5-second beep (null = left blank). Times are seconds from Start.
let fhtState = null, fhtTick = null, fhtAudio = null, fhtWake = null;
const fhtNew = () => ({ start: null, end: null, slots: Array(R.fht.minutes * 60 / R.fht.everySec).fill(null), ctx: [], moves: [] });
const fhtRound = v => Math.round(v / R.fht.step) * R.fht.step;
const fhtMean = a => a.reduce((x, y) => x + y, 0) / a.length;
// Baseline rules (Tiney, Dec 11 2026): any tap outside the range (more than 15 from the baseline) doesn't count toward
// the baseline, even a single one. It isn't called a deceleration or acceleration; it just isn't baseline.
const fhtInRange = (v, base) => Math.abs(v - base) <= R.fht.range;
function fhtSettle(vals) {   // baseline from in-range counts only; repeat until it stops moving
  // Start from the middle value (median), so a long deceleration or acceleration can't drag the starting point into itself.
  const sorted = [...vals].sort((x, y) => x - y), med = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  let base = fhtRound(med), use = vals;
  for (let n = 0; n < 6; n++) {
    use = vals.filter(v => fhtInRange(v, base)); if (!use.length) return { base: null, use };
    const next = fhtRound(fhtMean(use)); if (next === base) break; base = next;
  }
  return { base, use: vals.filter(v => fhtInRange(v, base)) };
}
function fhtBaseline(st) {
  const F = R.fht, pts = st.slots.map((v, k) => ({ k, v })).filter(p => p.v !== null);
  // Shows once 24 taps in a row (consecutive beeps, no blanks) all sit inside the range of their own average.
  let established = false;
  for (let i = 0; i + F.minRun <= pts.length && !established; i++) {
    const w = pts.slice(i, i + F.minRun);
    if (w[w.length - 1].k - w[0].k !== F.minRun - 1) continue;
    const vals = w.map(p => p.v), b = fhtRound(fhtMean(vals));
    if (vals.every(v => fhtInRange(v, b))) established = true;
  }
  // After that it keeps averaging every in-range tap.
  const sett = pts.length ? fhtSettle(pts.map(p => p.v)) : { base: null, use: [] };
  const usable = sett.use.length, base = sett.base;
  const finished = st.end !== null && st.end >= F.minutes * 60;
  return { taps: pts.length, usable, base, established, finished, valid: established || (finished && usable >= F.minRun) };
}
// End-of-listen report: runs of 3+ consecutive counts all above, or all below, the final range.
function fhtEvents(st, base) {
  const F = R.fht, ev = [];
  let run = [], dir = 0;
  const close = () => {
    if (run.length >= F.changeCounts) {
      const vals = run.map(k => st.slots[k]), ext = dir > 0 ? Math.max(...vals) : Math.min(...vals);
      const at = run.filter(k => st.slots[k] === ext), mid = at[Math.floor(at.length / 2)];
      ev.push({ dir, first: run[0], last: run[run.length - 1], ext, t: mid * F.everySec + F.everySec / 2,
        start: run[0] * F.everySec, end: (run[run.length - 1] + 1) * F.everySec });
    }
    run = []; dir = 0;
  };
  st.slots.forEach((v, k) => {
    const d = v === null ? 0 : v > base + F.range ? 1 : v < base - F.range ? -1 : 0;
    if (d && d === dir && run.length && run[run.length - 1] === k - 1) run.push(k);
    else { close(); if (d) { run = [k]; dir = d; } }
  });
  close();
  return ev.map(e => {
    if (e.dir > 0) return { ...e, label: "Acceleration" };
    const severe = base - e.ext >= F.severeBy ? "severe " : "";
    if (e.end - e.start >= F.prolongedSec) return { ...e, label: `Potentially ${severe}prolonged deceleration` };
    // The contraction it belongs to: the latest one that started before the lowest point, if that point is within a minute of its end.
    const c = st.ctx.filter(c => c.e !== null && c.s <= e.t && e.t <= c.e + 60).pop();
    let type = "variable";
    if (c) { const peak = (c.s + c.e) / 2, d = e.t - peak; type = Math.abs(d) <= F.peakWindowSec ? "early" : d > F.peakWindowSec ? "late" : "variable"; }
    return { ...e, label: `Potentially ${severe}${type} deceleration` };
  });
}
function fhtNow() { return fhtState.start === null ? 0 : Math.min(R.fht.minutes * 60, (fhtState.end ?? (Date.now() - fhtState.start) / 1000)); }
function fhtGraph(st, b) {
  const F = R.fht, W = 340, H = 170, L = 30, T = 8, B = 22, total = F.minutes * 60;
  const x = t => L + (t / total) * (W - L - 6), y = v => T + (F.high + 5 - v) / (F.high + 5 - (F.low - 5)) * (H - T - B);
  let g = "";
  for (let v = 90; v <= 180; v += 10) g += `<line class="fht-grid${v % 20 === 0 ? " major" : ""}" x1="${L}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}"/>${v % 20 === 0 ? `<text class="fht-ylab" x="${L - 4}" y="${y(v) + 4}">${v}</text>` : ""}`;
  for (let m = 0; m <= F.minutes; m += 2) g += `<text class="fht-xlab" x="${x(m * 60)}" y="${H - 6}">${m}</text>`;
  const now = fhtNow();
  st.ctx.forEach(c => { const e = c.e ?? now; g += `<rect class="fht-ctx" x="${x(c.s)}" y="${T}" width="${Math.max(1, x(e) - x(c.s))}" height="${H - T - B}"/>`; });
  if (b.valid && b.base !== null) g += `<rect class="fht-band" x="${L}" y="${y(b.base + F.range)}" width="${W - 6 - L}" height="${y(b.base - F.range) - y(b.base + F.range)}"/><line class="fht-base" x1="${L}" x2="${W - 6}" y1="${y(b.base)}" y2="${y(b.base)}"/>`;
  let path = "", prev = null;
  st.slots.forEach((v, k) => { if (v === null) { prev = null; return; } const px = x(k * F.everySec + F.everySec / 2), py = y(v); path += `${prev === k - 1 ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`; prev = k; });
  g += `<path class="fht-line" d="${path}"/>`;
  st.slots.forEach((v, k) => { if (v !== null) g += `<circle class="fht-dot" cx="${x(k * F.everySec + F.everySec / 2)}" cy="${y(v)}" r="2.2"/>`; });
  st.moves.forEach(t => { g += `<path class="fht-move" d="M${x(t) - 4},${H - B - 1}L${x(t) + 4},${H - B - 1}L${x(t)},${H - B - 8}Z"/>`; });
  if (st.start !== null && st.end === null) g += `<line class="fht-now" x1="${x(now)}" x2="${x(now)}" y1="${T}" y2="${H - B}"/>`;
  return `<svg class="fht-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fetal heart tone graph">${g}</svg>`;
}
function fhtBeep() {
  try {
    if (fhtAudio) { const o = fhtAudio.createOscillator(), v = fhtAudio.createGain(); o.frequency.value = 880; v.gain.value = 0.25; o.connect(v); v.connect(fhtAudio.destination); o.start(); o.stop(fhtAudio.currentTime + 0.09); }
    if (navigator.vibrate) navigator.vibrate(60);
  } catch { /* sound is a help, not a must */ }
}
function fhtStop(reachedEnd) {
  clearInterval(fhtTick); fhtTick = null;
  if (fhtState && fhtState.start !== null && fhtState.end === null) {
    fhtState.end = reachedEnd ? R.fht.minutes * 60 : fhtNow();
    const open = fhtState.ctx.find(c => c.e === null); if (open) open.e = fhtState.end;
  }
  if (fhtWake) { fhtWake.release().catch(() => {}); fhtWake = null; }
}
function renderFhtTool() {
  const F = R.fht;
  if (!fhtState) fhtState = fhtNew();
  const pad = []; for (let v = F.high; v >= F.low; v -= F.step) pad.push(v);
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(F.title)}</h1><p class="muted">${esc(F.intro)}</p>
    <div class="card fht-top"><div id="fht-graph"></div><div id="fht-status"></div><div id="fht-controls"></div></div>
    <div class="fht-pad">${pad.map(v => `<button type="button" class="fht-key" data-v="${v}">${v}</button>`).join("")}</div>
    <div class="row2 fht-marks"><button type="button" class="ghost" id="fht-ctx">Contraction</button><button type="button" class="ghost" id="fht-move">Movement</button></div>
    <div class="card"><details class="card-fold" open><summary><h2>${esc(F.disclaimerTitle)}</h2></summary><ol class="cchd-steps">${F.disclaimers.map(t => `<li>${esc(t)}</li>`).join("")}</ol></details></div>
    <div class="card"><details class="card-fold" open><summary><h2>${esc(F.howTitle)}</h2></summary><ul class="cchd-steps">${F.how.map(t => `<li>${esc(t)}</li>`).join("")}</ul></details></div>
    <p class="muted small-link">${esc(F.ownership)}</p>
    ${F.source.map(t => `<p class="muted small-link">${esc(t)}</p>`).join("")}
    <button class="ghost" id="fht-clear" type="button">Clear</button>`;
  let lastSlot = -1, lastKey = null;
  const running = () => fhtState.start !== null && fhtState.end === null;
  const draw = () => {
    const st = fhtState, b = fhtBaseline(st), now = fhtNow();
    document.getElementById("fht-graph").innerHTML = fhtGraph(st, b);
    view.querySelector(".fht-top").classList.toggle("fht-done", st.end !== null);   // pinned only while listening
    let line;
    if (b.valid && b.base !== null) line = `<p class="fht-base-text"><strong>Baseline ${b.base}</strong> <span class="muted">range ${b.base - F.range}–${b.base + F.range}</span></p><p class="muted small">${b.finished ? "Final" : st.end !== null ? `Stopped at ${mss(st.end * 1000)}. Tap Resume to carry on` : "Tentative, still updating"}. From ${b.usable} usable count${b.usable === 1 ? "" : "s"}.</p>`;
    else if (b.finished) line = `<div class="cchd-result cchd-fail"><strong>Invalid.</strong> Only ${b.usable} usable count${b.usable === 1 ? "" : "s"} in 10 minutes. At least ${F.minRun} are needed to find a baseline.</div>`;
    else if (st.end !== null) line = `<p class="muted">Stopped at ${mss(st.end * 1000)} before a baseline was found. Tap Resume to carry on.</p>`;
    else line = `<p class="muted">${st.start === null ? "Tap Start to begin the 10-minute listen." : "Still updating."}</p>`;
    if (b.finished && b.valid && b.base !== null) {
      const ev = fhtEvents(st, b.base);
      line += `<div class="fht-report"><p><strong>At the end of the listen</strong></p>${ev.length
        ? `<ul class="cchd-steps">${ev.map(e => `<li>${esc(e.label)} at ${mss(e.start * 1000)} (${e.dir > 0 ? "highest" : "lowest"} ${e.ext})</li>`).join("")}</ul>`
        : `<p class="muted">No accelerations or decelerations in the counts.</p>`}<p class="muted small">The midwife's own interpretation is required.</p></div>`;
    }
    document.getElementById("fht-status").innerHTML = `<p class="fht-clock"><strong>${mss(now * 1000)}</strong> <span class="muted">of 10:00 · ${b.taps} count${b.taps === 1 ? "" : "s"}</span></p>${line}`;
    document.getElementById("fht-controls").innerHTML = st.start === null ? `<button class="primary fht-go" id="fht-start" type="button">Start</button>`
      : running() ? `<button class="primary fht-go fht-stop" id="fht-stopbtn" type="button">Stop</button>`
      : !b.finished ? `<button class="primary fht-go" id="fht-start" type="button">Resume</button>` : "";
    const on = running();
    view.querySelectorAll(".fht-key").forEach(k => { k.disabled = !on; k.classList.toggle("fht-hit", on && +k.dataset.v === lastKey && Math.floor(now / F.everySec) === lastSlot); });
    const cb = document.getElementById("fht-ctx"), open = st.ctx.find(c => c.e === null);
    cb.disabled = !on; cb.textContent = open ? "Contraction over" : "Contraction"; cb.classList.toggle("fht-ctx-on", !!open);
    document.getElementById("fht-move").disabled = !on;
    const go = document.getElementById("fht-start");
    if (go) go.onclick = async () => {
      try { fhtAudio = fhtAudio || new (window.AudioContext || window.webkitAudioContext)(); await fhtAudio.resume(); } catch { fhtAudio = null; }
      try { if (navigator.wakeLock) fhtWake = await navigator.wakeLock.request("screen"); } catch { fhtWake = null; }
      // Resume (Tiney, Dec 11 2026): the clock pauses while stopped and picks up where it left off.
      if (fhtState.start === null) fhtState.start = Date.now(); else { fhtState.start = Date.now() - fhtState.end * 1000; fhtState.end = null; }
      lastSlot = Math.floor(fhtNow() / F.everySec); fhtBeep(); draw();
      fhtTick = setInterval(() => {
        if (learnState.step !== "fht" || !document.getElementById("fht-graph")) { fhtStop(false); return; }
        const t = fhtNow();
        if (t >= F.minutes * 60) { fhtStop(true); fhtBeep(); draw(); return; }
        const k = Math.floor(t / F.everySec);
        if (k !== lastSlot) { lastSlot = k; fhtBeep(); }
        draw();
      }, 250);
    };
    const stop = document.getElementById("fht-stopbtn");
    if (stop) stop.onclick = () => { fhtStop(false); draw(); };
  };
  view.querySelectorAll(".fht-key").forEach(k => k.onclick = () => {
    if (!running()) return;
    const i = Math.floor(fhtNow() / F.everySec);
    if (i < fhtState.slots.length) { fhtState.slots[i] = +k.dataset.v; lastKey = +k.dataset.v; lastSlot = i; draw(); }
  });
  document.getElementById("fht-ctx").onclick = () => {
    if (!running()) return;
    const open = fhtState.ctx.find(c => c.e === null);
    if (open) open.e = fhtNow(); else fhtState.ctx.push({ s: fhtNow(), e: null });
    draw();
  };
  document.getElementById("fht-move").onclick = () => { if (running()) { fhtState.moves.push(fhtNow()); draw(); } };
  document.getElementById("back").onclick = () => { fhtStop(false); learnState = { step: "home" }; renderLearn(); };
  document.getElementById("fht-clear").onclick = () => { fhtStop(false); fhtState = fhtNew(); renderFhtTool(); window.scrollTo(0, 0); };
  draw();
}

// ---------- Bedside Tools: EPDS (Tiney, Dec 10 2026) ----------
// The midwife opens it from Learn; the client answers full screen, one question at a time, then hands the phone back.
// A hidden tap in the lower left corner of the last screen shows the total and the question 10 flag. Nothing is saved.
function renderEpdsTool() {
  const E9 = R.epds;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(E9.title)}</h1>
    <div class="card stack"><p>${esc(E9.midwifeNote)}</p><button class="primary" id="epds-start" type="button">Start the EPDS</button></div>
    <p class="muted">${esc(E9.citation)}</p>`;
  document.getElementById("back").onclick = () => { learnState = { step: "home" }; renderLearn(); };
  document.getElementById("epds-start").onclick = openEpds;
}
function openEpds() {
  const E9 = R.epds, answers = [];
  let step = -1;   // -1 intro, 0-9 questions, 10 hand back, 11 result
  const box = document.createElement("div");
  box.className = "epds-overlay"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
  document.body.appendChild(box); document.body.classList.add("no-scroll");
  const close = () => { answers.length = 0; box.remove(); document.body.classList.remove("no-scroll"); };
  const draw = () => {
    let html = `<button class="epds-close" id="epds-close" type="button" aria-label="Close">✕</button><div class="epds-body">`;
    if (step === -1) {
      html += `<h1>${esc(E9.clientTitle)}</h1><p>${esc(E9.clientIntro)}</p>
        <button class="primary" id="epds-next" type="button">Begin</button>`;
    } else if (step < 10) {
      const it = E9.items[step];
      html += `<p class="muted">Question ${step + 1} of 10</p><p class="epds-stem">${esc(E9.stem)}</p><h2>${esc(it.q)}</h2>
        <div class="chips">${it.a.map(([t], i) => `<label><input type="radio" name="epds-a" value="${i}" ${answers[step] === i ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
        <div class="row2"><button class="ghost" id="epds-back" type="button">Back</button>
        <button class="primary" id="epds-next" type="button" ${answers[step] === undefined ? "disabled" : ""}>${step === 9 ? "Finish" : "Next"}</button></div>`;
    } else if (step === 10) {
      html += `<p class="epds-handback">${esc(E9.handBack)}</p>`;
    } else {
      const total = answers.reduce((s, a, i) => s + E9.items[i].a[a][1], 0);
      const q10 = E9.items[E9.selfHarmItem].a[answers[E9.selfHarmItem]];
      html += `<h1>EPDS result</h1><div class="card"><p class="muted">Total score</p><p class="epds-total">${total} <span class="muted">of 30</span></p>
        ${(b => b ? `<p><strong>${esc(b.title)}</strong> ${esc(b.text)}</p>` : "")(E9.bands.find(b => total >= b.min && total <= b.max))}</div>
        ${q10[1] > 0 ? `<div class="card epds-flag"><p><strong>⚠ ${esc(E9.selfHarmFlag.replace("{answer}", q10[0]))}</strong></p></div>` : `<p class="muted">Question 10: "${esc(q10[0])}".</p>`}
        <p class="muted">Nothing is saved. Closing clears the answers.</p><button class="primary" id="epds-done" type="button">Close</button>`;
    }
    html += `</div>${step === 10 ? `<button class="epds-corner" id="epds-corner" type="button" aria-label="Show result"></button>` : ""}`;
    box.innerHTML = html; box.scrollTop = 0;
    box.querySelector("#epds-close").onclick = close;
    const next = box.querySelector("#epds-next"), back = box.querySelector("#epds-back");
    if (next) next.onclick = () => { step++; draw(); };
    if (back) back.onclick = () => { step--; draw(); };
    box.querySelectorAll('input[name="epds-a"]').forEach(r => r.onchange = () => { answers[step] = +r.value; next.disabled = false; });
    const corner = box.querySelector("#epds-corner"); if (corner) corner.onclick = () => { step = 11; draw(); };
    const done = box.querySelector("#epds-done"); if (done) done.onclick = close;
  };
  draw();
}

// ---------- Practicing → Log: due date tracker (Tiney, Dec 10 2026) ----------
// settings.dueDates = [{ id, code, edd, method, g, p, addedOn, birthedAt? }]. Client codes only.
function loadDue() {
  return loadSettings().dueDates || [];   // birthed clients are kept for Past clients and the preceptor count (Dec 10 2026)
}
const inPostpartum = c => c.birthedAt && (Date.now() - Date.parse(c.birthedAt)) / 864e5 < R.dueTracker.dropAfterDays;   // drops off the lists at 8 weeks
function saveDue(list) { const st = loadSettings(); st.dueDates = list; saveSettings(st); }
function sinceBirthText(birthedAt) {
  const T = R.dueTracker, hrs = (Date.now() - Date.parse(birthedAt)) / 36e5;
  if (hrs < T.hoursUntil) return `Hour ${Math.max(0, Math.floor(hrs))}`;
  const days = Math.floor(hrs / 24);
  return days < T.daysUntil ? `Day ${days}` : `Week ${Math.floor(days / 7)}`;
}
function dueCardHtml() {
  const list = loadDue(), preg = list.filter(c => !c.birthedAt).sort((a, b) => a.edd.localeCompare(b.edd)), born = list.filter(inPostpartum).sort((a, b) => b.birthedAt.localeCompare(a.birthedAt));
  const gp = c => [c.g !== "" && c.g != null ? `G${c.g}` : "", c.p !== "" && c.p != null ? `P${c.p}` : ""].filter(Boolean).join(" ");
  const pregRow = c => `<div class="log-item due-item" data-due="${esc(c.id)}"><div class="log-main"><strong>${esc(c.code)}</strong>${gp(c) ? ` <span class="muted">${esc(gp(c))}</span>` : ""}<br>
      <span>${esc(gaText(gaToday(c.edd)))}</span> <span class="muted">· due ${esc(niceDate(c.edd))} (${esc(R.dueDate.methods[c.method] || c.method || "")})</span>
      <div class="birthed-form stack" hidden><label>Date of birth<input type="date" data-bdate max="${today()}" value="${today()}"></label><label>Time of birth<input type="time" data-btime></label>
        <fieldset><span class="q">Where was the birth?</span><div class="chips">${Object.entries(R.dueTracker.places).map(([k, v]) => `<label><input type="radio" name="bplace-${esc(c.id)}" value="${k}"><span>${esc(v)}</span></label>`).join("")}</div></fieldset>
        <p class="error" data-berr hidden>Add the date, time and place of birth.</p><button class="primary" data-bsave type="button">Save</button></div></div>
      <div class="due-btns"><button class="ghost small" data-birthed type="button">Birthed</button><button class="link-btn delete-link" data-remove type="button">Remove</button></div></div>`;
  const bornRow = (c, baby) => `<div class="log-item"><div class="log-main"><strong>${esc(c.code)}${baby ? esc(R.dueTracker.babySuffix) : ""}</strong> <span class="muted">· ${esc(sinceBirthText(c.birthedAt))}</span></div></div>`;
  const tab = (id, name, items, row) => `<details class="domain" data-logcard="due-${id}" ${logCardsOpen.has("due-" + id) ? "open" : ""}><summary>${name}<span class="f-count">${items.length}</span></summary>
    ${items.length ? items.map(row).join("") : `<p class="muted">No clients here.</p>`}</details>`;
  return `<div class="card" id="due-card"><h2>My clients</h2><button class="primary" id="add-due" type="button">＋ Add a due date</button>
    ${tab("preg", "Pregnant", preg, pregRow)}${tab("pp", "Postpartum", born, c => bornRow(c, false))}${tab("nb", "Newborn", born, c => bornRow(c, true))}
    <p class="muted">Client codes only. Clients drop off these lists when the baby is 8 weeks old; they stay in Me → Past clients. Work out a due date with the calculator in Learn → Digital Tools.</p></div>`;
}
function wireDueCard() {
  const card = document.getElementById("due-card"); if (!card) return;
  const redraw = () => { const y = window.scrollY; renderLog(); window.scrollTo(0, y); };
  card.querySelectorAll("details[data-logcard]").forEach(d => d.ontoggle = () => { if (d.open) logCardsOpen.add(d.dataset.logcard); else logCardsOpen.delete(d.dataset.logcard); });
  document.getElementById("add-due").onclick = () => { logState = { step: "dueAdd" }; renderLog(); window.scrollTo(0, 0); };
  card.querySelectorAll("[data-due]").forEach(row => {
    const id = row.dataset.due, rec = loadDue().find(c => c.id === id);
    row.querySelector("[data-birthed]").onclick = e => { e.target.hidden = true; row.querySelector(".birthed-form").hidden = false; };
    row.querySelector("[data-remove]").onclick = () => { if (!confirm(`Remove ${rec.code} from your list?`)) return; saveDue(loadDue().filter(c => c.id !== id)); redraw(); };
    row.querySelector("[data-bsave]").onclick = () => {
      const d = row.querySelector("[data-bdate]").value, t = row.querySelector("[data-btime]").value, pl = (row.querySelector("input[name^=bplace]:checked") || {}).value;
      if (!d || !t || !pl) { row.querySelector("[data-berr]").hidden = false; return; }
      saveDue(loadDue().map(c => c.id === id ? { ...c, birthedAt: new Date(`${d}T${t}`).toISOString(), place: pl } : c));
      logCardsOpen.add("due-pp"); redraw();
    };
  });
}
function renderDueAdd(picks) {
  const M = R.dueDate.methods;
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>Add a due date</h1>
    <form id="due-form" class="card" novalidate><p class="error" id="form-error" hidden></p>
      ${picks ? `<fieldset><span class="q">Which due date are you using?</span><div class="chips">${picks.map((p, i) => `<label><input type="radio" name="pick" value="${i}"><span>${esc(p.label)}: <strong>${esc(niceDate(p.edd))}</strong></span></label>`).join("")}</div></fieldset>`
        : `<fieldset><label class="q" for="due-edd">Due date</label><input type="date" id="due-edd"></fieldset>
           <fieldset><span class="q">How was it worked out?</span><div class="chips">${Object.entries(M).filter(([k]) => !k.endsWith("Bleed")).map(([k, v]) => `<label><input type="radio" name="method" value="${k}"><span>${esc(v)}</span></label>`).join("")}</div></fieldset>`}
      <fieldset><label class="q" for="due-code">Client code</label><input type="text" id="due-code" name="clientCode" autocomplete="off"></fieldset>
      <div class="row2"><fieldset><label class="q" for="due-g">G</label><input type="number" id="due-g" inputmode="numeric" min="1" max="30"></fieldset>
        <fieldset><label class="q" for="due-p">P</label><input type="number" id="due-p" inputmode="numeric" min="0" max="30"></fieldset></div>
      <button class="primary" type="submit">Save</button></form>` + disclaimer();
  const back = () => { logState = { step: "list" }; renderLog(); };
  document.getElementById("back").onclick = back;
  const form = document.getElementById("due-form");
  form.addEventListener("focusin", e => { if (e.target.name === "clientCode") clientCodeTip(e.target); });
  form.onsubmit = e => {
    e.preventDefault();
    const err = msg => { const el = document.getElementById("form-error"); el.textContent = msg; el.hidden = false; window.scrollTo(0, 0); };
    let edd, method;
    if (picks) { const i = (form.querySelector('input[name="pick"]:checked') || {}).value; if (i === undefined) return err("Choose the due date you're using."); edd = picks[i].edd; method = picks[i].id; }
    else { edd = document.getElementById("due-edd").value; method = (form.querySelector('input[name="method"]:checked') || {}).value; if (!edd) return err("Add the due date."); if (!method) return err("Choose how the due date was worked out."); }
    const code = document.getElementById("due-code").value.trim();
    if (!code) return err("Add the client code.");
    const list = loadDue();
    if (list.some(c => c.code.toLowerCase() === code.toLowerCase())) return err("That client code is already used (on your list or in Past clients).");
    list.push({ id: crypto.randomUUID(), code, edd, method, g: document.getElementById("due-g").value, p: document.getElementById("due-p").value, addedOn: today() });
    saveDue(list); logCardsOpen.add("due-preg"); back();
  };
}

// ---------- Practicing: My practice, preceptor eligibility, credentials and licenses (Tiney, Dec 10 2026) ----------
// settings.practice = { min, max, startBirths, pastOoh: [{ id, ym }], credentials: [{ id, type, state, issuedOn, endsOn, file, hiddenUntil }],
//   cpmEndsOn, cpmDocument, cpmHiddenUntil }. The state license from Log → Licensing (settings.licensing) and the CPM date from
// Log → Phase 4 (settings.phase4Steps.cpmReceived) are the SAME records here: editing either place changes both.
function loadPractice() { return loadSettings().practice || {}; }
function savePractice(p) { const st = loadSettings(); st.practice = p; saveSettings(st); }
function isoLocal(d) { return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function monthName(ym) { return new Date(ym + "-15T12:00:00Z").toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }); }
function credentialEntries() {
  const st = loadSettings(), L = st.licensing || {}, P = st.practice || {}, out = [];
  if (L.plan === "yes" && (L.licensedOn || L.renewBy)) out.push({ id: "licensing", synced: "Log → Licensing", type: "license", state: L.state || "", issuedOn: L.licensedOn || "", endsOn: L.renewBy || "", file: L.document || null, hiddenUntil: L.reminderHiddenUntil || 0 });
  const cpm = (st.phase4Steps || {}).cpmReceived;
  if (cpm) out.push({ id: "cpm", synced: "Log → Phase 4", type: "CPM", issuedOn: cpm, endsOn: P.cpmEndsOn || "", file: P.cpmDocument || null, hiddenUntil: P.cpmHiddenUntil || 0 });
  (P.credentials || []).forEach(c => out.push({ ...c }));
  return out;
}
function credentialName(c) { return c.type === "license" ? (c.state ? `${c.state} state license` : "State license") : c.type; }
// Save one credential or license. id null = new. A first state license or CPM added here becomes the Log record too.
function saveCredential(id, v) {
  const st = loadSettings(), L = st.licensing || {}, P = st.practice || {};
  if (!id && v.type === "license" && L.plan !== "no" && !L.licensedOn && !L.renewBy) id = "licensing";
  if (!id && v.type === "CPM" && !(st.phase4Steps || {}).cpmReceived && v.issuedOn) id = "cpm";
  if (id === "licensing") {
    st.licensing = { ...L, plan: "yes", state: v.state, licensedOn: v.issuedOn, renewBy: v.endsOn, document: v.file };
    if (!v.issuedOn) delete st.licensing.licensedOn; if (!v.endsOn) delete st.licensing.renewBy;
    delete st.licensing.reminderHiddenUntil;
  } else if (id === "cpm") {
    st.phase4Steps = { ...(st.phase4Steps || {}), cpmReceived: v.issuedOn };
    Object.assign(P, { cpmEndsOn: v.endsOn, cpmDocument: v.file }); delete P.cpmHiddenUntil; st.practice = P;
  } else {
    const list = P.credentials || [], rec = { id: id || crypto.randomUUID(), type: v.type, state: v.type === "license" ? v.state : "", issuedOn: v.issuedOn, endsOn: v.endsOn, file: v.file };
    P.credentials = id ? list.map(c => c.id === id ? rec : c) : [...list, rec]; st.practice = P;
  }
  saveSettings(st);
}
function hideCredentialReminder(id) {
  const st = loadSettings(), until = Date.now() + R.credentials.reminder.hideDays * 864e5;
  if (id === "licensing") st.licensing.reminderHiddenUntil = until;
  else if (id === "cpm") st.practice.cpmHiddenUntil = until;
  else st.practice.credentials = st.practice.credentials.map(c => c.id === id ? { ...c, hiddenUntil: until } : c);
  saveSettings(st);
}

// Home: one reminder per credential or license from 3 months before its end date, on every life cycle. Swiping hides it
// for a week; it comes back weekly until she records new dates (same as the state license reminder, Dec 9 2026).
function credentialRemindersHtml() {
  const cfg = R.credentials.reminder;
  return credentialEntries().filter(c => {
    if (!c.endsOn || (c.hiddenUntil || 0) > Date.now()) return false;
    const start = new Date(c.endsOn + "T00:00:00"); start.setMonth(start.getMonth() - cfg.monthsAhead);
    return today() >= isoLocal(start);
  }).map(c => {
    const lic = c.type === "license", when = new Date(c.endsOn + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    const name = credentialName(c), late = c.endsOn < today();
    return `<div class="card swipe stack cred-reminder" data-cred="${esc(c.id)}"><h2>${lic ? `${esc(c.state ? c.state + " s" : "S")}tate license renewal` : `${esc(c.type)} renewal`}</h2>
    <p>${late ? `Your ${esc(name)} renewal was due <strong>${esc(when)}</strong>.` : `Your ${esc(name)} needs renewing by <strong>${esc(when)}</strong>.`}</p>
    <button class="primary" data-renewed type="button">I renewed</button>
    <div class="stack" data-renewed-form hidden>
      <label>${lic ? "New license date" : "New date issued"}<input type="date" data-new-issued max="${today()}" value="${today()}"></label>
      <label>Next renewal needed by<input type="date" data-new-ends></label>
      <p class="error" data-renewed-error hidden>Add both dates.</p>
      <button class="primary" data-renewed-save type="button">Save</button></div>
    <p class="muted swipe-hint">‹ Swipe left to hide for a week</p></div>`;
  }).join("");
}
function wireCredentialReminders(rerender) {
  document.querySelectorAll(".cred-reminder").forEach(card => {
    const id = card.dataset.cred;
    enableSwipeToHide(card, () => hideCredentialReminder(id));
    card.querySelector("[data-renewed]").onclick = e => { e.target.hidden = true; card.querySelector("[data-renewed-form]").hidden = false; };
    card.querySelector("[data-renewed-save]").onclick = () => {
      const on = card.querySelector("[data-new-issued]").value, by = card.querySelector("[data-new-ends]").value;
      if (!on || !by) { card.querySelector("[data-renewed-error]").hidden = false; return; }
      const c = credentialEntries().find(x => x.id === id);
      saveCredential(id, { type: c.type, state: c.state, file: c.file, issuedOn: on, endsOn: by });
      if (id !== "licensing" && id !== "cpm") { const st = loadSettings(); st.practice.credentials = st.practice.credentials.map(x => x.id === id ? { ...x, hiddenUntil: 0 } : x); saveSettings(st); }
      rerender();
    };
  });
}

// Preceptor eligibility numbers (NARM: credential + (3 years OR 50 more births) + 10 out-of-hospital births in 3 years)
function eligibility() {
  const E = R.preceptorEligibility, P = loadPractice(), born = loadDue().filter(c => c.birthedAt);
  const cut = new Date(); cut.setFullYear(cut.getFullYear() - E.oohYears);
  const cutIso = isoLocal(cut), cutYm = cutIso.slice(0, 7);
  const pastOoh = (P.pastOoh || []).filter(x => x.ym >= cutYm).sort((a, b) => b.ym.localeCompare(a.ym));
  const appOoh = born.filter(c => R.dueTracker.outOfHospital.includes(c.place) && isoLocal(new Date(c.birthedAt)) >= cutIso).length;
  const creds = credentialEntries().filter(c => E.credentialTypes.includes(c.type) && c.issuedOn).sort((a, b) => a.issuedOn.localeCompare(b.issuedOn));
  const first = creds[0] || null, years = first ? Math.max(0, daysBetween(first.issuedOn, today()) / 365.25) : 0;
  return { start: Number(P.startBirths) || 0, appBirths: born.length, births: (Number(P.startBirths) || 0) + born.length,
    ooh: appOoh + pastOoh.length, appOoh, pastOoh, first, years, born };
}
function simpleBar(label, have, target, text) {
  const done = have >= target;
  return `<div class="bar-row${done ? " done" : ""}"><div class="bar-label"><span>${esc(label)}</span><span>${done ? `<span class="done-mark">✓</span> ` : ""}${text}</span></div>
    <div class="bar"><div style="width:${Math.min(100, Math.round(have / target * 100))}%"></div></div></div>`;
}
function practiceSizeCardHtml() {
  const P = loadPractice();
  return `<div class="card" id="practice-size"><h2>Practice size</h2><p>How many clients do you want due each month?</p>
    <div class="row2"><label>Fewest<input type="number" inputmode="numeric" min="0" max="200" data-size="min" value="${esc(P.min ?? "")}"></label>
      <label>Most<input type="number" inputmode="numeric" min="0" max="200" data-size="max" value="${esc(P.max ?? "")}"></label></div>
    <p class="error" id="size-error" hidden>Fewest can't be more than most.</p>
    <p class="muted">Progress shows your next three months against this range.</p></div>`;
}
function eligibilityCardHtml() {
  const E = R.preceptorEligibility, x = eligibility();
  const placeName = c => R.dueTracker.places[c.place] || "Place not recorded";
  const past = [...x.born].sort((a, b) => b.birthedAt.localeCompare(a.birthedAt));
  const routeA = x.births >= E.additionalBirths, routeB = x.first && x.years >= E.credentialYears, oohOk = x.ooh >= E.oohBirths;
  return `<div class="card" id="eligibility"><h2>Preceptor eligibility</h2>
    <p class="muted">To become a NARM Registered Preceptor you need a current CPM, CNM or CM, then <strong>either</strong> ${E.credentialYears} years since credentialing <strong>or</strong> ${E.additionalBirths} more births as primary or co-primary, <strong>and</strong> ${E.oohBirths} out-of-hospital births in the last ${E.oohYears} years.</p>
    <h3>Either</h3>
    ${simpleBar(`${E.additionalBirths} more births as primary or co-primary`, x.births, E.additionalBirths, `${x.births} of ${E.additionalBirths}`)}
    <label>Births before you used the app<input type="number" inputmode="numeric" min="0" max="5000" id="start-births" value="${esc(loadPractice().startBirths ?? "")}"></label>
    <p class="muted">Every client you tap Birthed on in Log → My clients adds one (${x.appBirths} so far).</p>
    <details class="domain" id="past-clients" ${openDomain === "past-clients" ? "open" : ""}><summary><span>Past clients</span> <span class="muted">· ${past.length}</span></summary>
      ${past.length ? past.map(c => `<div class="log-item" data-past="${esc(c.id)}"><div class="log-main"><strong>${esc(c.code)}</strong> <span class="muted">· born ${esc(niceDate(isoLocal(new Date(c.birthedAt))))} · ${esc(placeName(c))}</span></div>
        <button class="link-btn delete-link" data-past-remove type="button">Remove</button></div>`).join("") : `<p class="muted">No births yet. Tap Birthed on a client in Log.</p>`}
    </details>
    <h3>Or</h3>
    ${x.first ? simpleBar(`${E.credentialYears} years since credentialing`, x.years, E.credentialYears, `${x.years.toFixed(1)} of ${E.credentialYears} years`)
      + `<p class="muted">From your ${esc(x.first.type)}, issued ${esc(niceDate(x.first.issuedOn))}.</p>`
      : `<p class="muted">Add your CPM, CNM or CM with its date issued in Me → Credentials and licenses.</p>`}
    ${routeA || routeB ? `<p><a href="${esc(R.preceptorRegistrationForm.file)}" download target="_blank" rel="noopener">Download ${esc(R.preceptorRegistrationForm.title)}: ${esc(R.preceptorRegistrationForm.name)} ›</a></p>` : ""}
    <h3>And</h3>
    ${simpleBar(`${E.oohBirths} out-of-hospital births in the last ${E.oohYears} years`, x.ooh, E.oohBirths, `${x.ooh} of ${E.oohBirths}`)}
    <p class="muted">Home and birth center births you mark Birthed in Log count (${x.appOoh}). Add earlier ones below; each drops off when it passes ${E.oohYears} years.</p>
    <details class="domain" id="past-ooh" ${openDomain === "past-ooh" ? "open" : ""}><summary><span>Earlier out-of-hospital births</span> <span class="muted">· ${x.pastOoh.length}</span></summary>
      <div class="row2"><label>Month and year<input type="month" id="ooh-month" max="${today().slice(0, 7)}"></label><button class="ghost" id="ooh-add" type="button" style="align-self:end">＋ Add</button></div>
      <p class="error" id="ooh-error" hidden></p>
      ${x.pastOoh.map(p => `<div class="log-item" data-ooh="${esc(p.id)}"><div class="log-main">${esc(monthName(p.ym))}</div><button class="link-btn delete-link" data-ooh-remove type="button">Remove</button></div>`).join("")}
    </details>
    ${(routeA || routeB) && oohOk ? block("yes", "Your numbers meet these requirements", "You register as a preceptor with NARM directly (Form 700). The app doesn't register or verify you.") : ""}
    <p class="muted">From ${esc(E.source)}. Not affiliated with NARM.</p></div>`;
}
function credentialsCardHtml() {
  const list = credentialEntries();
  return `<div class="card" id="credentials"><h2>Credentials and licenses</h2>
    ${list.length ? list.map(c => `<div class="log-item"><button class="log-open" data-cred-open="${esc(c.id)}"><strong>${esc(credentialName(c))}</strong><br>
      <span class="muted">${[c.issuedOn ? `Issued ${esc(niceDate(c.issuedOn))}` : "", c.endsOn ? (c.endsOn < today() ? `<span style="color:var(--no)">Renewal was due ${esc(niceDate(c.endsOn))}</span>` : `Renew by ${esc(niceDate(c.endsOn))}`) : "", c.file ? "📎" : ""].filter(Boolean).join(" · ") || "No dates yet"}</span>
      <span class="edit-mark">Edit ›</span></button></div>`).join("") : `<p class="muted">None added yet.</p>`}
    <button class="primary" id="add-cred" type="button" style="margin-top:12px">＋ Add a credential or license</button>
    <p class="muted">Home reminds you 3 months before each renewal date.</p></div>`;
}
function wirePracticeCards() {
  const redraw = () => { const y = window.scrollY; renderMe(); window.scrollTo(0, y); };
  const size = document.getElementById("practice-size");
  if (size) size.querySelectorAll("[data-size]").forEach(inp => inp.onchange = () => {
    const P = loadPractice(), v = inp.value === "" ? "" : Math.max(0, Math.round(Number(inp.value)));
    const next = { ...P, [inp.dataset.size]: v };
    const bad = next.min !== "" && next.max !== "" && next.min != null && next.max != null && Number(next.min) > Number(next.max);
    document.getElementById("size-error").hidden = !bad;
    if (!bad) savePractice(next);
  });
  view.querySelectorAll("[data-cred-open]").forEach(b => b.onclick = () => { meState = { step: "credential", id: b.dataset.credOpen }; renderMe(); window.scrollTo(0, 0); });
  const add = document.getElementById("add-cred");
  if (add) add.onclick = () => { meState = { step: "credential", id: null }; renderMe(); window.scrollTo(0, 0); };
}
function wireEligibility() {
  const redraw = () => { const y = window.scrollY; renderProgress(); window.scrollTo(0, y); };
  const el = document.getElementById("eligibility");
  if (el) {
    el.querySelectorAll("details.domain").forEach(d => d.ontoggle = () => { if (d.open) openDomain = d.id; else if (openDomain === d.id) openDomain = null; });
    document.getElementById("start-births").onchange = e => { savePractice({ ...loadPractice(), startBirths: e.target.value === "" ? "" : Math.max(0, Math.round(Number(e.target.value))) }); redraw(); };
    el.querySelectorAll("[data-past]").forEach(row => row.querySelector("[data-past-remove]").onclick = () => {
      const c = loadDue().find(x => x.id === row.dataset.past);
      if (!confirm(`Remove ${c.code}? It will no longer count toward your births.`)) return;
      saveDue(loadDue().filter(x => x.id !== c.id)); redraw();
    });
    document.getElementById("ooh-add").onclick = () => {
      const ym = document.getElementById("ooh-month").value, err = document.getElementById("ooh-error");
      const cut = new Date(); cut.setFullYear(cut.getFullYear() - R.preceptorEligibility.oohYears);
      if (!ym) { err.textContent = "Choose the month and year."; err.hidden = false; return; }
      if (ym > today().slice(0, 7)) { err.textContent = "That month hasn't happened yet."; err.hidden = false; return; }
      if (ym < isoLocal(cut).slice(0, 7)) { err.textContent = `That's more than ${R.preceptorEligibility.oohYears} years ago, so it doesn't count.`; err.hidden = false; return; }
      const P = loadPractice(); savePractice({ ...P, pastOoh: [...(P.pastOoh || []), { id: crypto.randomUUID(), ym }] }); redraw();
    };
    el.querySelectorAll("[data-ooh]").forEach(row => row.querySelector("[data-ooh-remove]").onclick = () => {
      const P = loadPractice(); savePractice({ ...P, pastOoh: (P.pastOoh || []).filter(p => p.id !== row.dataset.ooh) }); redraw();
    });
  }
}
function renderCredentialForm(id) {
  const c = id ? credentialEntries().find(x => x.id === id) : { type: "", state: "", issuedOn: "", endsOn: "", file: null };
  if (!c) return backToMe();
  const T = R.credentials.types, synced = !!c.synced, newKeys = [];
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${id ? "Edit" : "Add a credential or license"}</h1>
    <form id="cred-form" class="card stack" novalidate><p class="error" id="form-error" hidden></p>
      ${synced ? `<p class="muted">This is the same record as ${esc(c.synced)}. Changes show in both places.</p>` : ""}
      <fieldset><span class="q">Type</span><div class="chips">${Object.entries(T).map(([k, v]) => `<label><input type="radio" name="ctype" value="${k}" ${c.type === k ? "checked" : ""} ${synced ? "disabled" : ""}><span>${esc(v)}</span></label>`).join("")}</div></fieldset>
      <fieldset id="state-row" ${c.type === "license" ? "" : "hidden"}><label class="q" for="cred-state">State</label>
        <select id="cred-state"><option value="">Choose a state</option>${R.myPath.state.states.map(s => `<option ${s === c.state ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></fieldset>
      <label><span class="q">Date issued</span><input type="date" id="cred-issued" max="${today()}" value="${esc(c.issuedOn || "")}"></label>
      <label><span class="q">End or renewal date</span><input type="date" id="cred-ends" value="${esc(c.endsOn || "")}"></label>
      <div id="cred-file"></div>
      <button class="primary" type="submit">Save</button>
      ${id && !synced ? `<button class="link-btn delete-link" id="cred-delete" type="button">Delete</button>` : ""}</form>` + disclaimer();
  const getFile = photoField(document.getElementById("cred-file"), "Document", c.file, newKeys);
  const form = document.getElementById("cred-form");
  form.querySelectorAll('input[name="ctype"]').forEach(r => r.onchange = () => { document.getElementById("state-row").hidden = r.value !== "license"; });
  const leave = async () => { await finishPhotos([], [], newKeys); backToMe(); };
  document.getElementById("back").onclick = leave;
  form.onsubmit = async e => {
    e.preventDefault();
    const err = m => { const el = document.getElementById("form-error"); el.textContent = m; el.hidden = false; window.scrollTo(0, 0); };
    const type = synced ? c.type : (form.querySelector('input[name="ctype"]:checked') || {}).value;
    const state = document.getElementById("cred-state").value, issuedOn = document.getElementById("cred-issued").value, endsOn = document.getElementById("cred-ends").value;
    if (!type) return err("Choose the type.");
    if (type === "license" && !state) return err("Choose the state.");
    if (id === "cpm" && !issuedOn) return err("Add the date issued (it's also your CPM certificate date in Log → Phase 4).");
    if (!issuedOn && !endsOn) return err("Add the date issued or the end date.");
    if (issuedOn && endsOn && endsOn <= issuedOn) return err("The end date must be after the date issued.");
    const file = getFile();
    saveCredential(id, { type, state, issuedOn, endsOn, file });
    await finishPhotos([c.file], [file], newKeys);
    backToMe();
  };
  const del = document.getElementById("cred-delete");
  if (del) del.onclick = async () => {
    if (!confirm(`Delete ${credentialName(c)}?`)) return;
    const P = loadPractice(); savePractice({ ...P, credentials: (P.credentials || []).filter(x => x.id !== id) });
    await finishPhotos([c.file], [], newKeys); backToMe();
  };
}

// Progress (Practicing): clients in care, on call, and due dates for this month and the next two against her range.
function practiceProgressHtml() {
  const T = R.dueTracker, list = loadDue(), P = loadPractice(), preg = list.filter(c => !c.birthedAt);
  const inCare = preg.length + list.filter(inPostpartum).length;
  const onCall = preg.filter(c => gaToday(c.edd) >= T.onCallFromWeeks * 7).length;
  const min = P.min === "" || P.min == null ? null : Number(P.min), max = P.max === "" || P.max == null ? null : Number(P.max);
  const now = new Date(), months = [];
  for (let i = 0; i < T.monthsShown; i++) { const d = new Date(now.getFullYear(), now.getMonth() + i, 15); months.push(isoLocal(d).slice(0, 7)); }
  const counts = months.map(ym => list.filter(c => c.edd && c.edd.slice(0, 7) === ym).length);
  const top = Math.max(...counts, max != null ? max + Math.max(2, Math.ceil(max * 0.3)) : 0, min != null ? min + 2 : 0, 4);
  const pct = n => (n / top * 100).toFixed(1);
  const zones = min != null && max != null
    ? `background:linear-gradient(to right, var(--zone-red) 0 ${pct(min)}%, var(--zone-green) ${pct(min)}% ${pct(max)}%, var(--zone-red) ${pct(max)}% 100%)` : "";
  const bars = months.map((ym, i) => {
    const n = counts[i];
    const marks = min == null || max == null ? "" : min === max ? `<div class="zone-marks"><span style="left:${pct(min)}%">${min}</span></div>`
      : `<div class="zone-marks"><span style="left:${pct(min)}%">${min}</span><span style="left:${pct(max)}%">${max}</span></div>`;
    return `<div class="bar-row"><div class="bar-label"><span>${esc(monthName(ym).split(" ")[0])}</span><span>${n} due</span></div>
      <div class="zone-bar" style="${zones}"><div style="width:${pct(n)}%"></div></div>${marks}</div>`;
  }).join("");
  return `<div class="card" id="practice-progress"><h2>My practice</h2>
    <div class="count-row"><div class="count-box"><strong>${onCall}</strong><span>on call for</span></div><div class="count-box"><strong>${inCare}</strong><span>clients in care</span></div></div>
    <h3>Due dates by month</h3>${bars}
    ${min != null && max != null ? `<p class="muted">Green is your range of ${min} to ${max} a month. Change it in Me → Practice size.</p>` : `<p class="muted">Set your practice size in Me to see your range.</p>`}</div>`;
}

// Me: every card folds up under its title, closed to start; the ones she opens stay open while she uses the app (Tiney, Dec 10 2026).
const meCardsOpen = new Set();
function foldMeCards() { foldCards(view.querySelectorAll(":scope > .card"), meCardsOpen); }
// Progress: Clinical experience and Form 201 skills fold the same way, closed to start (Tiney, Dec 10 2026).
const progCardsOpen = new Set();
function foldCards(cards, openSet) {
  cards.forEach(card => {
    const h2 = card.querySelector(":scope > h2"); if (!h2) return;
    const key = h2.textContent.trim(), d = document.createElement("details"), sum = document.createElement("summary");
    d.className = "card-fold"; d.open = openSet.has(key);
    sum.appendChild(h2);
    d.appendChild(sum); while (card.firstChild) d.appendChild(card.firstChild);
    card.appendChild(d);
    d.ontoggle = () => { if (d.open) openSet.add(key); else openSet.delete(key); };
  });
}
function renderMe() {
  if (meState.step === "preceptor") return renderPreceptorPage(meState.preceptorId);
  if (meState.step === "preceptorForm") return renderPreceptorForm(meState.editing);
  if (meState.step === "checkin") return renderCheckinForm();
  if (meState.step === "required") return renderRequiredForm(meState.reqId);
  if (meState.step === "course") return renderCourseForm(meState.courseId, meState.domain, meState.name);
  if (meState.step === "birthWork") return renderBirthWorkForm(meState.id, meState.otherId);
  if (meState.step === "credential") return renderCredentialForm(meState.id);
  const ps = loadPreceptors();
  const logs = loadLogs();
  let html = `<h1>Me</h1>${shows("birthWork") ? birthWorkCardHtml() : ""}${shows("practice") ? credentialsCardHtml() : ""}${shows("trainings") ? certsCardHtml() : ""}`;
  if (shows("preceptors")) {
  html += `<div class="card"><h2>Preceptors</h2>`;
  if (!ps.length) html += `<p class="muted">No preceptors added yet.</p>`;
  html += ps.map(p => {
    const n = logs.filter(r => r.preceptorId === p.id).length;
    const status = p.verifiedRegistered && p.registeredSince
      ? `<span style="color:var(--yes)">✓ Registered since ${esc(p.registeredSince)}</span>`
      : `<span style="color:var(--check)">! Registration not confirmed</span>`;
    return `<div class="log-item"><button class="log-open" data-preceptor="${esc(p.id)}">
      <strong>${esc(p.name)}</strong>${p.credentialType ? ` · ${esc(labelOf("credentialType", p.credentialType))}` : ""}<br>
      <span class="muted">${status} · ${n} log${n === 1 ? "" : "s"}${p.endedOn ? " · Ended" : ""}</span> <span class="edit-mark">Open ›</span></button></div>`;
  }).join("");
  html += `<button class="primary" id="add-preceptor" style="margin-top:12px">＋ Add a preceptor</button></div>`;
  }
  if (shows("application")) html += applicationCardHtml();
  html += `<div class="card" id="my-cycles"><h2>Midwifery life cycle</h2><div id="cycle-picker">${cyclePickerHtml(lifeCycles())}</div>
    <p class="error" id="cycle-error" hidden>Keep at least one ticked.</p></div>
`;
  if (shows("practice")) html += practiceSizeCardHtml();
  html += backupCardHtml();
  view.innerHTML = html + disclaimer();
  foldMeCards();
  wireBackupCard();
  wirePracticeCards();
  wireTrainingsCard();
  view.querySelectorAll("[data-birthwork]").forEach(b => b.onclick = () => { meState = { step: "birthWork", id: b.dataset.birthwork, otherId: b.dataset.other }; renderMe(); });
  wireApplicationCard();
  wireCyclePicker(document.getElementById("cycle-picker"), (p, dropped) => {
    const err = document.getElementById("cycle-error");
    if (!p.length) {
      // Unticking Practicing while only Precepting is left (Tiney, Dec 10 2026).
      err.textContent = dropped ? "Must be a practicing midwife to be a preceptor." : "Keep at least one ticked.";
      err.hidden = false; document.getElementById("cycle-picker").innerHTML = cyclePickerHtml(lifeCycles()); return; }
    const st = loadSettings(); st.lifeCycles = p; saveSettings(st);
    const y = window.scrollY; renderMe(); window.scrollTo(0, y);
  });
  const add = document.getElementById("add-preceptor");
  if (add) add.onclick = () => { meState = { step: "preceptorForm" }; renderMe(); };
  view.querySelectorAll("[data-preceptor]").forEach(b => b.onclick = () => {
    meState = { step: "preceptor", preceptorId: b.dataset.preceptor }; renderMe();
  });
}

// ---------- My NARM application: signed scans she submits to Certemy (Tiney, Dec 9 2026) ----------
// settings.application = { mode: "sections" | "all", files: { slotId: [{ key, name, addedOn }] } }.
// Files stay on the phone (and in her backup) until accounts exist. Switching mode keeps every file.
const appUploads = () => loadSettings().application || { files: {} };
function saveAppUploads(a) { const st = loadSettings(); st.application = a; saveSettings(st); }
function applicationCardHtml() {
  const A = appUploads(), U = R.applicationUploads, files = A.files || {};
  const slot = sl => {
    const list = files[sl.id] || [];
    return `<div class="app-slot"><p><strong>${list.length ? `<span style="color:var(--yes)">✓</span> ` : ""}${esc(sl.label)}</strong></p>
      ${list.map((f, i) => `<p class="muted">📎 ${esc(f.name)} · added ${esc(f.addedOn)}</p>
        <p><button class="ghost small" data-app-open="${esc(sl.id)}:${i}">Open</button> <button class="ghost small" data-app-remove="${esc(sl.id)}:${i}">Remove</button></p>`).join("")}
      <label class="ghost small btn" style="display:inline-block;margin-top:4px">${list.length ? "＋ Add another file" : "＋ Upload signed scan"}
        <input type="file" accept="image/*,application/pdf" data-app-add="${esc(sl.id)}" hidden></label></div>`;
  };
  let html = `<div class="card" id="application"><h2>NARM application</h2>
    <p class="muted">Keep the signed scans you submit to Certemy here, all in one place. Saved on this phone and in your backup.</p>
    <span class="q">How are you submitting?</span>
    <div class="chips row">${[["sections", "One section at a time"], ["all", "All at once"]].map(([v, l]) =>
      `<label><input type="radio" name="app-mode" value="${v}" ${A.mode === v ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>`;
  if (A.mode === "sections") {
    const done = U.sections.filter(sl => (files[sl.id] || []).length).length;
    html += `<p class="muted" style="margin-top:12px">${done} of ${U.sections.length} uploaded</p>` + U.sections.map(slot).join("");
  } else if (A.mode === "all") html += `<div style="margin-top:12px">${slot(U.all)}</div>`;
  const other = A.mode === "sections" ? [U.all] : A.mode === "all" ? U.sections : [];
  const kept = other.filter(sl => (files[sl.id] || []).length).length;
  if (kept) html += `<p class="muted">You also have files saved under "${A.mode === "sections" ? "All at once" : "One section at a time"}". Switch above to see them.</p>`;
  return html + `</div>`;
}
function wireApplicationCard() {
  const card = document.getElementById("application"); if (!card) return;
  const redraw = () => { const y = window.scrollY; renderMe(); window.scrollTo(0, y); };
  card.querySelectorAll('input[name="app-mode"]').forEach(r => r.onchange = () => { const a = appUploads(); a.mode = r.value; saveAppUploads(a); redraw(); });
  card.querySelectorAll("[data-app-add]").forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const id = inp.dataset.appAdd, key = `application:${id}:${crypto.randomUUID()}`;
    await putFile(key, f);
    const a = appUploads(); a.files = a.files || {};
    a.files[id] = [...(a.files[id] || []), { key, name: f.name, addedOn: today() }];
    saveAppUploads(a); redraw();
  });
  const pick = v => { const [id, i] = v.split(":"); return { id, i: +i, f: (appUploads().files[id] || [])[+i] }; };
  card.querySelectorAll("[data-app-open]").forEach(b => b.onclick = async () => {
    const { f } = pick(b.dataset.appOpen); const file = f && await getFile(f.key);
    if (!file) return alert("The file isn't on this phone any more. Please upload it again.");
    window.open(URL.createObjectURL(file), "_blank");
  });
  card.querySelectorAll("[data-app-remove]").forEach(b => b.onclick = async () => {
    const { id, i, f } = pick(b.dataset.appRemove); if (!f) return;
    if (!confirm(`Remove ${f.name} from this phone?`)) return;
    await deleteFile(f.key);
    const a = appUploads(); a.files[id].splice(i, 1); saveAppUploads(a); redraw();
  });
}

// ---------- Trainings and continuing education ----------
const domainById = id => R.trainings.domains.find(d => d.id === id);
let openDomain = null;   // keeps a domain open when she comes back to the list

// Midwifery Wisdom Collective's logo marks its own courses (instead of the letters "MWC")
const MWC_MARK = `<img class="mwc-mark" src="logo.png" alt="Midwifery Wisdom Collective course">`;
const isMwcCourse = name => R.trainings.domains.some(d => d.mwcCourses.some(n => n.toLowerCase() === String(name || "").trim().toLowerCase()));
function certsCardHtml() {
  const T = R.trainings, t = loadTrainings();
  const req = T.required.map(r => {
    const rec = t.required[r.id] || {}, bits = [];
    if (rec.completedOn) bits.push(`Completed ${esc(rec.completedOn)}`);
    if (rec.expiresOn) {
      const st = expiryStatus(rec.expiresOn);
      bits.push(st ? `<span style="color:var(--${st.cls})">${st.cls === "no" ? "Expired" : "Expires"} ${esc(rec.expiresOn)}</span>` : `Expires ${esc(rec.expiresOn)}`);
    }
    if (rec.front || rec.back) bits.push("📎");
    return `<div class="log-item"><button class="log-open" data-required="${r.id}">
      <strong>${esc(r.label)}</strong><br><span class="muted">${bits.length ? bits.join(" · ") : "Not added yet"}</span>
      <span class="edit-mark">Open ›</span></button></div>`;
  }).join("");
  const domains = T.domains.map(d => {
    const mine = t.courses.filter(c => c.domain === d.id).sort((x, y) => String(y.completedOn || "").localeCompare(String(x.completedOn || "")));
    const taken = new Set(mine.map(c => c.name.toLowerCase()));
    const mwc = d.mwcCourses.filter(n => !taken.has(n.toLowerCase()));
    const addBtn = `<button class="ghost small" data-add-course="${d.id}" style="width:100%;margin-top:8px">＋ Add a course</button>`;
    return `<details class="domain" data-domain="${d.id}" ${openDomain === d.id ? "open" : ""}>
      <summary><span>${esc(d.label)}</span>${mine.length ? ` <span class="muted">· ${mine.length}</span>` : ""}</summary>
      <p class="hint">(${esc(d.topics)})</p>
      ${mwc.length ? "" : addBtn}
      ${mine.map(c => `<div class="log-item"><button class="log-open" data-course="${esc(c.id)}">
        <strong>${esc(c.name)}</strong>${isMwcCourse(c.name) ? MWC_MARK : ""}<br><span class="muted">${[c.completedOn ? `Completed ${esc(c.completedOn)}` : "", c.hours ? `${esc(c.hours)} hours` : "", c.culturalAwareness ? "Cultural awareness" : "", c.certificate ? "📎" : ""].filter(Boolean).join(" · ") || "No date yet"}</span>
        <span class="edit-mark">Edit ›</span></button></div>`).join("")}
      ${mwc.map(n => `<div class="log-item"><button class="log-open" data-mwc="${esc(n)}" data-mwc-domain="${d.id}">
        ${esc(n)}${MWC_MARK} <span class="edit-mark">I took this ›</span></button></div>`).join("")}
      ${mwc.length ? addBtn : ""}
    </details>`;
  }).join("");
  const reqCount = T.required.filter(r => { const x = t.required[r.id]; return x && (x.completedOn || x.expiresOn || x.front || x.back); }).length;
  return `<div class="card"><h2>Trainings and continuing education</h2>
    <details class="domain" data-domain="required" ${openDomain === "required" ? "open" : ""}>
      <summary><span>Required certification</span>${reqCount ? ` <span class="muted">· ${reqCount}</span>` : ""}</summary>
      <p class="hint">Type the dates from your card. Home reminds you ${T.reminderDays} days before a card expires.</p>
      ${req}
    </details>
    ${domains}</div>`;
}
function wireTrainingsCard() {
  view.querySelectorAll("[data-required]").forEach(b => b.onclick = () => { meState = { step: "required", reqId: b.dataset.required }; renderMe(); });
  view.querySelectorAll("[data-course]").forEach(b => b.onclick = () => { meState = { step: "course", courseId: b.dataset.course }; renderMe(); });
  view.querySelectorAll("[data-add-course]").forEach(b => b.onclick = () => { meState = { step: "course", domain: b.dataset.addCourse }; renderMe(); });
  view.querySelectorAll("[data-mwc]").forEach(b => b.onclick = () => { meState = { step: "course", domain: b.dataset.mwcDomain, name: b.dataset.mwc }; renderMe(); });
  view.querySelectorAll("details.domain").forEach(d => d.ontoggle = () => { if (d.open) openDomain = d.dataset.domain; else if (openDomain === d.dataset.domain) openDomain = null; });
}

// A photo or PDF box. Files are saved straight away; unsaved ones are tidied up by finishPhotos().
function photoField(el, label, current, newKeys) {
  let photo = current || null;
  const draw = () => {
    el.innerHTML = `<span class="q">${esc(label)} <span class="hint">(saved only on this phone)</span></span>` + (photo
      ? `<p style="margin:4px 0">📎 ${esc(photo.fileName)} <span class="muted">(added ${esc(photo.fileAddedOn)})</span></p>
         <div class="chips row"><button type="button" class="ghost small" data-act="open">Open</button><button type="button" class="ghost small" data-act="remove">Remove</button></div>`
      : `<label class="btn ghost" style="display:block">Add a photo or PDF<input type="file" accept="image/*,application/pdf" hidden></label>`);
    const inp = el.querySelector("input[type=file]");
    if (inp) inp.onchange = async ev => {
      const f = ev.target.files[0]; if (!f) return;
      const key = "training:" + crypto.randomUUID();
      await putFile(key, f); newKeys.push(key);
      photo = { key, fileName: f.name, fileType: f.type, fileAddedOn: today() };
      draw();
    };
    const op = el.querySelector("[data-act=open]");
    if (op) op.onclick = async () => { const f = await getFile(photo.key); if (f) window.open(URL.createObjectURL(f), "_blank"); };
    const rm = el.querySelector("[data-act=remove]");
    if (rm) rm.onclick = () => { if (confirm("Remove this file? (It goes when you tap Save.)")) { photo = null; draw(); } };
  };
  draw();
  return () => photo;
}
// After Save: delete files that were replaced or removed, and new ones not kept
async function finishPhotos(before, after, newKeys) {
  const keep = new Set(after.filter(Boolean).map(p => p.key));
  for (const k of newKeys) if (!keep.has(k)) await deleteFile(k);
  for (const p of before) if (p && !keep.has(p.key)) await deleteFile(p.key);
}
const backToMe = () => { meState = { step: "home" }; renderMe(); };

function renderRequiredForm(id) {
  const r = R.trainings.required.find(x => x.id === id);
  if (!r) return backToMe();
  const t = loadTrainings(), rec = t.required[id] || {};
  const newKeys = [];
  view.innerHTML = `<button class="back" id="back">‹ Back</button>
    <h1>${esc(r.label)}</h1><p class="hint">${esc(r.note)}</p>
    <form id="req-form" class="card" novalidate><p class="error" id="form-error" hidden></p>
      <fieldset><label class="q" for="completedOn">Date completed</label><input type="date" id="completedOn" value="${esc(rec.completedOn || "")}"></fieldset>
      <fieldset><label class="q" for="expiresOn">Expires on <span class="hint">(from your card)</span></label><input type="date" id="expiresOn" value="${esc(rec.expiresOn || "")}"></fieldset>
      <fieldset id="front"></fieldset><fieldset id="back-photo"></fieldset>
      <button class="primary" type="submit">Save</button>
      ${rec.completedOn || rec.expiresOn || rec.front || rec.back ? `<button type="button" class="ghost" id="clear" style="width:100%;margin-top:10px">Clear this card</button>` : ""}
    </form>` + disclaimer();
  const front = photoField(document.getElementById("front"), "Front of card", rec.front, newKeys);
  const back = photoField(document.getElementById("back-photo"), "Back of card", rec.back, newKeys);
  document.getElementById("back").onclick = async () => { await finishPhotos([], [rec.front, rec.back], newKeys); openDomain = "required"; backToMe(); };
  document.getElementById("req-form").onsubmit = async e => {
    e.preventDefault();
    const completedOn = document.getElementById("completedOn").value || null, expiresOn = document.getElementById("expiresOn").value || null;
    if (completedOn && expiresOn && expiresOn < completedOn) { const err = document.getElementById("form-error"); err.textContent = "The expiry date is before the date completed. Please check your card."; err.hidden = false; return; }
    const next = { completedOn, expiresOn, front: front(), back: back(), updatedAt: new Date().toISOString() };
    await finishPhotos([rec.front, rec.back], [next.front, next.back], newKeys);
    const t2 = loadTrainings(); t2.required[id] = next; saveTrainings(t2);
    openDomain = "required"; backToMe();
  };
  const clr = document.getElementById("clear");
  if (clr) clr.onclick = async () => {
    if (!confirm(`Clear the dates and photos for ${r.label}?`)) return;
    await finishPhotos([rec.front, rec.back], [], newKeys);
    const t2 = loadTrainings(); delete t2.required[id]; saveTrainings(t2);
    openDomain = "required"; backToMe();
  };
}

function renderCourseForm(courseId, domainId, presetName) {
  const T = R.trainings, t = loadTrainings();
  const existing = courseId ? t.courses.find(c => c.id === courseId) : null;
  if (courseId && !existing) return backToMe();
  const c = existing || { domain: domainId || T.domains[0].id, name: presetName || "" };
  const newKeys = [];
  const allMwc = T.domains.flatMap(d => d.mwcCourses.map(n => ({ n, d: d.id })));
  view.innerHTML = `<button class="back" id="back">‹ Back</button>
    <h1>${existing ? "Edit course" : "Add a course"}</h1>
    <form id="course-form" class="card" novalidate><p class="error" id="form-error" hidden></p>
      <fieldset><label class="q" for="name">Course, teacher or organization</label>
        <input type="text" id="name" list="mwc-courses" value="${esc(c.name)}" autocomplete="off" placeholder="e.g. Spinning Babies, Jane Doe, Red Cross">
        <datalist id="mwc-courses">${allMwc.map(x => `<option value="${esc(x.n)}">MWC</option>`).join("")}</datalist></fieldset>
      <fieldset><label class="q" for="domain">Domain</label>
        <select id="domain">${T.domains.map(d => `<option value="${d.id}" ${d.id === c.domain ? "selected" : ""}>${esc(d.label)}</option>`).join("")}</select></fieldset>
      <fieldset><label class="q" for="completedOn">Date completed</label><input type="date" id="completedOn" value="${esc(c.completedOn || "")}"></fieldset>
      <fieldset><label class="q" for="hours">Hours</label><input type="number" id="hours" inputmode="decimal" min="0" step="0.25" value="${esc(c.hours ?? "")}"></fieldset>
      <fieldset id="ca-box"><label class="toggle"><input type="checkbox" id="ca" ${c.culturalAwareness ? "checked" : ""}><span>${esc(T.culturalAwareness.checkboxLabel)}</span></label>
        <p class="hint" style="margin:0">${esc(T.culturalAwareness.note)}</p></fieldset>
      <fieldset id="cert"></fieldset>
      <button class="primary" type="submit">Save</button>
      ${existing ? `<button type="button" class="ghost" id="delete" style="width:100%;margin-top:10px">Delete this course</button>` : ""}
    </form>` + disclaimer();
  const cert = photoField(document.getElementById("cert"), "Completion certificate", c.certificate, newKeys);
  const domainSel = document.getElementById("domain"), caBox = document.getElementById("ca-box");
  const showCa = () => { caBox.hidden = domainSel.value !== T.culturalAwareness.domain; };
  domainSel.onchange = showCa; showCa();
  // Picking an MWC course sets its domain
  document.getElementById("name").oninput = e => {
    const hit = allMwc.find(x => x.n.toLowerCase() === e.target.value.trim().toLowerCase());
    if (hit) { domainSel.value = hit.d; showCa(); }
  };
  document.getElementById("back").onclick = async () => { await finishPhotos([], [c.certificate], newKeys); openDomain = c.domain; backToMe(); };
  document.getElementById("course-form").onsubmit = async e => {
    e.preventDefault();
    const err = document.getElementById("form-error");
    const name = document.getElementById("name").value.trim();
    if (!name) { err.textContent = "Please add the course, teacher or organization."; err.hidden = false; return; }
    const hoursRaw = document.getElementById("hours").value;
    const domain = domainSel.value;
    const rec = { ...(existing || { id: crypto.randomUUID(), createdAt: new Date().toISOString() }),
      name, domain, completedOn: document.getElementById("completedOn").value || null,
      hours: hoursRaw === "" ? null : Number(hoursRaw),
      culturalAwareness: domain === T.culturalAwareness.domain && document.getElementById("ca").checked,
      certificate: cert(), updatedAt: new Date().toISOString() };
    await finishPhotos([c.certificate], [rec.certificate], newKeys);
    const t2 = loadTrainings();
    const i = t2.courses.findIndex(x => x.id === rec.id);
    if (i >= 0) t2.courses[i] = rec; else t2.courses.push(rec);
    saveTrainings(t2);
    openDomain = domain; backToMe();
  };
  const del = document.getElementById("delete");
  if (del) del.onclick = async () => {
    if (!confirm(`Delete "${c.name}", with its certificate?`)) return;
    await finishPhotos([c.certificate], [], newKeys);
    const t2 = loadTrainings(); t2.courses = t2.courses.filter(x => x.id !== c.id); saveTrainings(t2);
    openDomain = c.domain; backToMe();
  };
}

// ---------- Birth work trainings: doula and childbirth education, shown only while Exploring (Tiney, Dec 9 2026) ----------
function birthWorkCardHtml() {
  const t = loadTrainings();
  const row = (attr, label, rec) => {
    const bits = [rec.name ? esc(rec.name) : "", rec.completedOn ? `Completed ${esc(rec.completedOn)}` : "", rec.certificate ? "📎" : ""].filter(Boolean);
    return `<div class="log-item"><button class="log-open" ${attr}><strong>${esc(label)}</strong><br>
      <span class="muted">${bits.length ? bits.join(" · ") : "Not added yet"}</span> <span class="edit-mark">Open ›</span></button></div>`;
  };
  return `<div class="card"><h2>Birth work trainings</h2>
    ${R.trainings.birthWork.map(r => row(`data-birthwork="${r.id}"`, r.label, t.birthWork[r.id] || {})).join("")}
    ${t.otherTrainings.map(o => row(`data-birthwork="other" data-other="${esc(o.id)}"`, o.title, o)).join("")}
    <button class="ghost" data-birthwork="other" style="width:100%;margin-top:12px">＋ Add a training</button></div>`;
}
// id "other" = a training she adds herself ("＋ Add a training", Tiney, Dec 9 2026), kept in trainings.otherTrainings.
function renderBirthWorkForm(id, otherId) {
  const other = id === "other";
  const row = other ? { label: "Add a training" } : R.trainings.birthWork.find(r => r.id === id); if (!row) return backToMe();
  const existing = other && otherId ? loadTrainings().otherTrainings.find(o => o.id === otherId) : null;
  if (other && otherId && !existing) return backToMe();
  const c = other ? (existing || {}) : loadTrainings().birthWork[id] || {};
  const newKeys = [];
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(existing ? existing.title : row.label)}</h1>
    <form id="bw-form" class="card" novalidate><p class="error" id="form-error" hidden></p>
      ${other ? `<fieldset><label class="q" for="title">What training was it?</label><input type="text" id="title" value="${esc(c.title || "")}" autocomplete="off"></fieldset>` : ""}
      <fieldset><label class="q" for="name">Course, teacher or organization</label><input type="text" id="name" value="${esc(c.name || "")}" autocomplete="off"></fieldset>
      <fieldset><label class="q" for="completedOn">Date completed</label><input type="date" id="completedOn" value="${esc(c.completedOn || "")}"></fieldset>
      <fieldset id="cert"></fieldset>
      <button class="primary" type="submit">Save</button>
      ${existing ? `<button type="button" class="ghost" id="clear" style="width:100%;margin-top:10px">Delete this training</button>`
        : !other && (c.name || c.completedOn || c.certificate) ? `<button type="button" class="ghost" id="clear" style="width:100%;margin-top:10px">Clear this training</button>` : ""}
    </form>` + disclaimer();
  const cert = photoField(document.getElementById("cert"), "Certificate", c.certificate, newKeys);
  const save = rec => {
    const t = loadTrainings();
    if (other) {
      t.otherTrainings = t.otherTrainings.filter(o => o.id !== (existing && existing.id));
      if (rec) t.otherTrainings.push({ ...(existing || { id: crypto.randomUUID(), createdAt: new Date().toISOString() }), ...rec });
    } else if (rec) t.birthWork[id] = rec; else delete t.birthWork[id];
    saveTrainings(t);
  };
  document.getElementById("back").onclick = async () => { await finishPhotos([], [c.certificate], newKeys); backToMe(); };
  document.getElementById("bw-form").onsubmit = async e => {
    e.preventDefault();
    const rec = { name: document.getElementById("name").value.trim(), completedOn: document.getElementById("completedOn").value || null,
      certificate: cert(), updatedAt: new Date().toISOString() };
    if (other) {
      rec.title = document.getElementById("title").value.trim();
      if (!rec.title) { const err = document.getElementById("form-error"); err.textContent = "Please say what training it was."; err.hidden = false; return; }
    }
    await finishPhotos([c.certificate], [rec.certificate], newKeys);
    save(rec.name || rec.completedOn || rec.certificate ? rec : null);
    backToMe();
  };
  const clear = document.getElementById("clear");
  if (clear) clear.onclick = async () => {
    if (!confirm(existing ? `Delete "${existing.title}", with its certificate?` : `Clear your ${row.label.toLowerCase()}, with its certificate?`)) return;
    await finishPhotos([c.certificate], [], newKeys); save(null); backToMe();
  };
}

// ---------- Backup and restore ----------
// One file holding everything on this phone: logs, settings, preceptors, journal and attached files.
const BACKUP_FORMAT = { app: "midwifery-wisdom-app", version: 1 };

function backupCardHtml() {
  const last = loadSettings().lastBackupOn;
  return `<div class="card"><h2>Backup</h2>
    <p class="muted">Everything you enter stays on this phone. Save a backup file somewhere safe (iCloud Drive, Google Drive, Files, or email it to yourself) so you can get it all back on a new phone.</p>
    <p>${last ? `Last backup: <strong>${esc(last)}</strong>` : `<strong>You haven't made a backup yet.</strong>`}</p>
    <div class="stack">
      <button class="primary" id="backup">Back up my data</button>
      <label class="btn ghost" style="display:block">Restore from a backup
        <input type="file" id="restore" accept=".json,application/json" hidden></label>
    </div>
    <p class="muted" id="backup-msg" role="status"></p></div>`;
}

function wireBackupCard() {
  const msg = document.getElementById("backup-msg");
  document.getElementById("backup").onclick = async () => {
    try { await makeBackup(); renderMe(); }
    catch (e) { msg.textContent = "Sorry, the backup could not be made: " + e.message; }
  };
  document.getElementById("restore").onchange = async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data.app !== BACKUP_FORMAT.app || !data.data) throw new Error("This file isn't a Midwifery Wisdom App backup.");
      const d = data.data;
      const n = (d.logs || []).length, np = (d.preceptors || []).length;
      if (!confirm(`Restore the backup made on ${String(data.exportedAt || "").slice(0, 10)}?\n\nIt has ${n} log${n === 1 ? "" : "s"} and ${np} preceptor${np === 1 ? "" : "s"}.\n\nThis replaces everything in the app on this phone right now.`)) return;
      await restoreBackup(data);
      meState = { step: "home" }; renderMe();
      document.getElementById("backup-msg").textContent = `Restored: ${n} log${n === 1 ? "" : "s"} and ${np} preceptor${np === 1 ? "" : "s"}.`;
    } catch (err) {
      msg.textContent = err instanceof SyntaxError ? "This file isn't a Midwifery Wisdom App backup." : err.message;
    }
  };
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result); r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

async function makeBackup() {
  const files = {};
  const keys = await fileOp("readonly", st => st.getAllKeys()) || [];
  for (const key of keys) {
    const f = await getFile(key);
    if (f) files[key] = { name: f.name || "file", type: f.type || "", dataUrl: await fileToDataUrl(f) };
  }
  const settings = loadSettings();
  settings.lastBackupOn = today();
  saveSettings(settings);
  const backup = { ...BACKUP_FORMAT, exportedAt: new Date().toISOString(),
    data: { logs: loadLogs(), settings, preceptors: loadPreceptors(), checkins: loadCheckins(), trainings: loadTrainings(), form201: loadF201() }, files };
  const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `midwifery-wisdom-backup-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
}

async function restoreBackup(backup) {
  const d = backup.data;
  saveLogs(Array.isArray(d.logs) ? d.logs : []);
  saveSettings(d.settings && typeof d.settings === "object" ? d.settings : {});
  savePreceptors(Array.isArray(d.preceptors) ? d.preceptors : []);
  saveCheckins(Array.isArray(d.checkins) ? d.checkins : []);
  // Trainings: a backup from the earlier version still has "certifications"; those move over on next load
  localStorage.removeItem(TRAININGS_KEY); localStorage.removeItem(OLD_CERTS_KEY);
  if (d.trainings) saveTrainings(d.trainings);
  else if (Array.isArray(d.certifications)) localStorage.setItem(OLD_CERTS_KEY, JSON.stringify(d.certifications));
  saveF201(d.form201 && typeof d.form201 === "object" ? d.form201 : {});
  await fileOp("readwrite", st => st.clear());
  for (const [key, f] of Object.entries(backup.files || {})) {
    const blob = await (await fetch(f.dataUrl)).blob();
    await putFile(key, new File([blob], f.name, { type: f.type || blob.type }));
  }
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
      <fieldset><legend>Her contact details <span class="hint">Optional. Goes on NARM's preceptor list forms.</span></legend>
        ${[["address", "Street address"], ["city", "City"], ["state", "State"], ["zip", "Zip code"], ["phone", "Phone"], ["email", "Email"]].map(([k, l]) =>
          `<label class="q">${l}</label><input type="${k === "email" ? "email" : k === "phone" ? "tel" : "text"}" name="p_${k}" autocomplete="off" style="margin-bottom:10px" value="${esc((p.contact || {})[k] || "")}">`).join("")}
      </fieldset>
      <fieldset><a class="btn ghost" style="width:100%" href="${esc(P.credentialDirectoryUrl)}" target="_blank" rel="noopener">Check her CPM credential on NARM's site ↗</a>
        <p class="muted">${esc(P.credentialDirectoryNote)}</p></fieldset>
      <fieldset><legend>NARM Registered Preceptor</legend>
        ${block("info", "Before you log with her", P.reminder)}
        <label class="toggle"><input type="checkbox" name="verifiedRegistered" ${p.verifiedRegistered ? "checked" : ""}>
          <span>I verified she is a NARM Registered Preceptor</span></label>
        <p class="muted" style="margin-top:10px">Not registered yet? <a href="${esc(R.preceptorRegistrationForm.file)}" target="_blank" rel="noopener">${esc(R.preceptorRegistrationForm.title)}: ${esc(R.preceptorRegistrationForm.name)} ›</a></p></fieldset>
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
  document.getElementById("back").onclick = () => { meState = editing ? { step: "preceptor", preceptorId: p.id } : { step: "home" }; renderMe(); };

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
      ...p,   // keeps her agreement and end date when editing
      id: p.id || newId(), name,
      credentialType: (form.querySelector("[name=credentialType]:checked") || {}).value || null,
      credentialNumber: form.credentialNumber.value.trim() || null,
      contact: Object.fromEntries(["address", "city", "state", "zip", "phone", "email"].map(k => [k, form["p_" + k].value.trim() || null])),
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
    meState = editing ? { step: "preceptor", preceptorId: record.id } : { step: "home" }; renderMe();
  });

  if (editing) document.getElementById("delete").onclick = () => {
    const n = loadLogs().filter(r => r.preceptorId === p.id).length;
    if (!confirm((n ? `${n} log${n === 1 ? " is" : "s are"} linked to her. They will show no preceptor. ` : "") + "Her private journal and agreement will also be deleted. Delete her?")) return;
    savePreceptors(loadPreceptors().filter(x => x.id !== p.id));
    saveLogs(loadLogs().map(r => r.preceptorId === p.id ? { ...r, preceptorId: null } : r));
    saveCheckins(loadCheckins().filter(c => c.preceptorId !== p.id));
    deleteFile("agreement:" + p.id).catch(() => {});
    meState = { step: "home" }; renderMe();
  };
}

// ---------- PRIVATE PRECEPTOR JOURNAL ----------
// Structured answers only (no free notes), so nothing identifying is typed and answers can be tallied.
const JOURNAL = {
  answers: [{ value: "yes", label: "Yes" }, { value: "partly", label: "Partly" }, { value: "no", label: "No" }],
  questions: [
    { id: "present",     text: "Was she physically present for everything she'll sign for?", on: ["experience", "quarterly"] },
    { id: "signedAtTime", text: "Did she sign or initial my paperwork at the time?",          on: ["experience", "quarterly"] },
    { id: "respect",     text: "Was I treated with respect?",                                 on: ["experience", "quarterly"] },
    { id: "teaching",    text: "Did I get teaching or feedback?",                             on: ["experience", "quarterly"] },
    { id: "agreement",   text: "Is she keeping the terms of our work agreement?",             on: ["quarterly"] },
    { id: "experiences", text: "Am I getting the experiences we agreed (enough births and the right roles)?", on: ["quarterly"] },
    { id: "timeline",    text: "Am I moving forward toward my next phase on the timeline we discussed?", on: ["quarterly"] },
    { id: "safe",        text: "Do I feel safe raising concerns with her?",                   on: ["quarterly"] },
    { id: "fairEval",    text: "Is she giving me fair evaluations that match what I actually did?", on: ["quarterly"] }
  ],
  quarterMonths: 3,
  quarterlyFormUrl: "forms/narm-quarterly-evaluation-2021.pdf",
  sampleAgreementUrl: "https://www.midwiferywisdomcollective.com/consult-with-augustine/preceptor-apprenticeship-agreement",   // MWC's sample agreement page (Tiney, Dec 12 2026). If emptied, the app shows "coming soon".
  accountabilityUrl: "https://info.narm.org/article/63-preceptor-student-accountability",
  policyUrl: "https://narm.org/wp-content/uploads/2026/01/Preceptor-student-Accountability-Policy-Updated-12626.pdf"
};
const typeLabel = t => t === "quarterly" ? "Quarterly check-in" : "After an experience";
const tally = c => {
  const t = { yes: 0, partly: 0, no: 0 };
  Object.values(c.answers || {}).forEach(a => { if (a in t) t[a]++; });
  return t;
};

function renderPreceptorPage(id) {
  const p = loadPreceptors().find(x => x.id === id);
  if (!p) { meState = { step: "home" }; return renderMe(); }
  const checkins = loadCheckins().filter(c => c.preceptorId === id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const logs = loadLogs().filter(r => r.preceptorId === id);
  const ag = p.agreement || {};
  const status = p.verifiedRegistered && p.registeredSince
    ? `<span style="color:var(--yes)">✓ NARM Registered Preceptor since ${esc(p.registeredSince)}</span>`
    : `<span style="color:var(--check)">! Registration not confirmed</span>`;

  let html = `<button class="back" id="back">‹ Back</button><h1>${esc(p.name)}</h1>
    <div class="card stack"><p>${p.credentialType ? esc(labelOf("credentialType", p.credentialType)) : ""}${p.credentialNumber ? ` · ${esc(p.credentialNumber)}` : ""}<br>${status}<br>
      <span class="muted">${logs.length} log${logs.length === 1 ? "" : "s"} with her</span></p>
      ${p.verifiedRegistered && p.registeredSince ? "" : `<p class="muted">Not registered yet? <a href="${esc(R.preceptorRegistrationForm.file)}" target="_blank" rel="noopener">${esc(R.preceptorRegistrationForm.title)}: ${esc(R.preceptorRegistrationForm.name)} ›</a></p>`}
      <button class="ghost" id="edit-details" style="width:100%">Edit her details</button></div>

    <div class="card"><h2>Work agreement</h2>
      <p class="muted">A written agreement helps you and your preceptor agree on expectations before you start.</p>
      <ul class="plain">
        <li>${JOURNAL.sampleAgreementUrl
          ? `<a href="${esc(JOURNAL.sampleAgreementUrl)}" target="_blank" rel="noopener">Download Midwifery Wisdom's sample agreement ›</a>`
          : `Midwifery Wisdom's sample agreement <span class="muted">(coming soon)</span>`}</li>
        <li><a href="${esc(JOURNAL.accountabilityUrl)}" target="_blank" rel="noopener">Read NARM's guidance on preceptor and student accountability ›</a></li>
      </ul>
      <fieldset><label class="q">Date signed</label><input type="date" id="ag-signed" max="${today()}" value="${esc(ag.signedOn || "")}"></fieldset>
      <fieldset><legend>Signed copy <span class="hint">Photo or PDF. Saved only on this phone.</span></legend>
        ${ag.fileName ? `<p>📎 ${esc(ag.fileName)}</p><div class="stack"><button class="ghost" id="ag-open" style="width:100%">Open agreement</button>
          <button class="ghost small" id="ag-remove">Remove file</button></div>`
        : `<input type="file" id="ag-file" accept="image/*,application/pdf">`}</fieldset>
    </div>

    <div class="card stack"><h2>Quarterly evaluation</h2>
      ${p.endedOn ? "" : (() => { const q = quarterlyInfo(p);
        return `<p>${q.met ? `Last meeting: ${esc(q.met)}. ` : ""}Next one due: <strong>${esc(q.due)}</strong></p>`; })()}
      <a href="${esc(JOURNAL.quarterlyFormUrl)}" target="_blank" rel="noopener">Print NARM's Quarterly Evaluation form (blank) ›</a></div>

    <div class="card"><h2>Private journal</h2>
      <p class="muted">Only you can see this. It stays on this phone.</p>
      <button class="primary" id="quarterly">Quarterly check-in</button>`;
  if (!checkins.length) html += `<p class="muted">No check-ins yet. After you log an experience with her, you'll be offered a quick check-in.</p>`;
  html += checkins.map(c => {
    const t = tally(c);
    return `<div class="log-item"><button class="log-open" data-checkin="${esc(c.id)}"><strong>${esc(typeLabel(c.type))}</strong><br>
      <span class="muted">${esc(c.date)} · ${t.yes} yes · ${t.partly} partly · ${t.no} no</span> <span class="edit-mark">Edit ›</span></button></div>`;
  }).join("");
  html += `</div>

    <div class="card stack"><h2>Our preceptorship</h2>`;
  html += p.endedOn
    ? `<p>Ended on <strong>${esc(p.endedOn)}</strong>.</p><button class="ghost small" id="reopen">Undo: we're still working together</button>`
    : `<fieldset><label class="q">Our preceptorship has ended <span class="hint">Add the date when it actually ends</span></label>
        <input type="date" id="ended-on" max="${today()}"></fieldset><button class="ghost" id="mark-ended" style="width:100%">Save end date</button>`;
  html += `<p class="muted">NARM has a process for students to raise concerns about a preceptor.
      <a href="${esc(JOURNAL.policyUrl)}" target="_blank" rel="noopener">Read NARM's Preceptor-Student Accountability Policy ↗</a></p>
      <button class="ghost" id="export" style="width:100%">Export her full record</button></div>`;
  view.innerHTML = html + disclaimer();

  const update = changes => { savePreceptors(loadPreceptors().map(x => x.id === id ? { ...x, ...changes, updatedAt: new Date().toISOString() } : x)); renderPreceptorPage(id); };
  document.getElementById("back").onclick = () => { meState = { step: "home" }; renderMe(); };
  document.getElementById("edit-details").onclick = () => { meState = { step: "preceptorForm", editing: p }; renderMe(); };
  document.getElementById("ag-signed").onchange = e => update({ agreement: { ...ag, signedOn: e.target.value || null } });
  const fileInput = document.getElementById("ag-file");
  if (fileInput) fileInput.onchange = async () => {
    const f = fileInput.files[0]; if (!f) return;
    await putFile("agreement:" + id, f);
    update({ agreement: { ...ag, fileName: f.name, fileType: f.type, fileAddedOn: today() } });
  };
  const openBtn = document.getElementById("ag-open");
  if (openBtn) openBtn.onclick = async () => {
    const f = await getFile("agreement:" + id);
    if (!f) return alert("The file isn't on this phone any more. Please attach it again.");
    window.open(URL.createObjectURL(f), "_blank");
  };
  const removeBtn = document.getElementById("ag-remove");
  if (removeBtn) removeBtn.onclick = async () => {
    if (!confirm("Remove the attached agreement from this phone?")) return;
    await deleteFile("agreement:" + id);
    update({ agreement: { ...ag, fileName: null, fileType: null, fileAddedOn: null } });
  };
  document.getElementById("quarterly").onclick = () => {
    meState = { step: "checkin", preceptorId: id, type: "quarterly", date: today(), returnTo: "preceptor" }; renderMe();
  };
  view.querySelectorAll("[data-checkin]").forEach(b => b.onclick = () => {
    const c = loadCheckins().find(x => x.id === b.dataset.checkin);
    meState = { step: "checkin", preceptorId: id, type: c.type, logId: c.logId, date: c.date, editing: c, returnTo: "preceptor" }; renderMe();
  });
  const endBtn = document.getElementById("mark-ended");
  if (endBtn) endBtn.onclick = () => {
    const d = document.getElementById("ended-on").value;
    if (!d) return alert("Please add the date your preceptorship ended.");
    update({ endedOn: d });
  };
  const reopen = document.getElementById("reopen");
  if (reopen) reopen.onclick = () => update({ endedOn: null });
  document.getElementById("export").onclick = () => exportPreceptorRecord(id);
}

function renderCheckinForm() {
  const st = meState;
  const p = loadPreceptors().find(x => x.id === st.preceptorId);
  const qs = JOURNAL.questions.filter(q => q.on.includes(st.type));
  const prev = (st.editing && st.editing.answers) || {};
  view.innerHTML = `<button class="back" id="back">‹ Back</button><h1>${esc(typeLabel(st.type))}</h1>
    <p class="muted">${esc(p ? p.name : "")} · Private: only you can see this.</p>
    <form class="card" id="c-form" novalidate><p class="error" id="form-error" hidden></p>
      <fieldset><label class="q">Date</label><input type="date" name="date" max="${today()}" value="${esc(st.date || today())}"></fieldset>
      ${qs.map(q => `<fieldset><legend>${esc(q.text)}</legend><div class="chips row">${JOURNAL.answers.map(a =>
        `<label><input type="radio" name="${q.id}" value="${a.value}" ${prev[q.id] === a.value ? "checked" : ""}><span>${a.label}</span></label>`).join("")}</div></fieldset>`).join("")}
      <button type="submit" class="primary">Save check-in</button>
      ${st.editing ? `<button type="button" class="ghost" id="delete" style="width:100%;margin-top:10px">Delete check-in</button>` : ""}
    </form>`;
  const goBack = () => {
    if (st.returnTo === "log") { meState = { step: "home" }; logState = { step: "list" }; location.hash = "#log"; return; }
    meState = { step: "preceptor", preceptorId: st.preceptorId }; renderMe();
  };
  document.getElementById("back").onclick = goBack;
  const form = document.getElementById("c-form");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const answers = {};
    qs.forEach(q => { const c = form.querySelector(`[name="${q.id}"]:checked`); if (c) answers[q.id] = c.value; });
    const err = document.getElementById("form-error");
    if (Object.keys(answers).length < qs.length || !form.date.value) {
      err.textContent = "Please answer every question."; err.hidden = false; err.scrollIntoView({ behavior: "smooth", block: "center" }); return;
    }
    const list = loadCheckins();
    const rec = { id: st.editing ? st.editing.id : newId(), preceptorId: st.preceptorId, type: st.type, logId: st.logId || null,
      date: form.date.value, answers, createdAt: st.editing ? st.editing.createdAt : new Date().toISOString(),
      ...(st.editing ? { updatedAt: new Date().toISOString() } : {}) };
    const i = list.findIndex(c => c.id === rec.id);
    if (i >= 0) list[i] = rec; else list.push(rec);
    saveCheckins(list);
    goBack();
  });
  if (st.editing) document.getElementById("delete").onclick = () => {
    if (!confirm("Delete this check-in?")) return;
    saveCheckins(loadCheckins().filter(c => c.id !== st.editing.id));
    goBack();
  };
}

// One file with everything about this preceptor: details, agreement dates, every check-in, and linked logs (codes only).
function exportPreceptorRecord(id) {
  const p = loadPreceptors().find(x => x.id === id);
  const checkins = loadCheckins().filter(c => c.preceptorId === id).sort((a, b) => a.date.localeCompare(b.date));
  const logs = loadLogs().filter(r => r.preceptorId === id).sort((a, b) => a.date.localeCompare(b.date));
  const ag = p.agreement || {};
  const lines = [
    `Preceptor record: ${p.name}`, `Exported ${new Date().toISOString()} from the Midwifery Wisdom App`, "",
    `Credential: ${p.credentialType || "not recorded"}${p.credentialNumber ? ` ${p.credentialNumber}` : ""}`,
    `NARM Registered Preceptor: ${p.verifiedRegistered ? `yes, since ${p.registeredSince} (checked ${p.checkedOn})` : "not confirmed"}`,
    `Work agreement signed: ${ag.signedOn || "not recorded"}${ag.fileName ? ` (copy attached in the app: ${ag.fileName})` : ""}`,
    `Preceptorship ended: ${p.endedOn || "still working together"}`, "",
    `CHECK-INS (${checkins.length})`
  ];
  checkins.forEach(c => {
    const t = tally(c);
    lines.push("", `${c.date} · ${typeLabel(c.type)} · ${t.yes} yes, ${t.partly} partly, ${t.no} no (recorded ${c.createdAt}${c.updatedAt ? `, changed ${c.updatedAt}` : ""})`);
    JOURNAL.questions.filter(q => c.answers[q.id]).forEach(q => lines.push(`  ${q.text} ${c.answers[q.id].toUpperCase()}`));
  });
  lines.push("", `LOGS WITH HER (${logs.length}, client codes only)`);
  logs.forEach(r => lines.push(`  ${r.date} · ${KINDS[r.kind] ? KINDS[r.kind].title : r.kind} · ${r.clientCode} · ${labelOf("role", r.role)}`));
  lines.push("", R.disclaimer);
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `preceptor-record-${p.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${today()}.txt`;
  document.body.appendChild(a); a.click(); a.remove();
}

route();
