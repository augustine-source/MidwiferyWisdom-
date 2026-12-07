/*
  APP LOGIC
  =========
  This file draws the screens, saves births on the phone and asks rules.js
  what each birth counts toward. It contains no NARM rules of its own.
*/

const STORAGE_KEY = "pep-tracker:v1:experiences";
const R = PEP_RULES;

// ---------- Saving on this phone ----------
function loadExperiences() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveExperiences(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// ---------- Rule engine ----------
function matches(when, record) {
  if (!when) return false;
  return Object.entries(when).every(([field, wanted]) =>
    Array.isArray(wanted) ? wanted.includes(record[field]) : record[field] === wanted
  );
}

// Work out what one birth counts toward. "others" are the births already saved.
function evaluate(birth, others) {
  const out = { roleChange: null, blockers: [], counts: [], checks: [], warnings: [], later: [] };

  // 1. Role changes (for example: preceptor caught the baby)
  const record = { ...birth };
  for (const rule of R.reclassify) {
    if (matches(rule.when, record)) {
      record.role = rule.newRole;
      out.roleChange = rule.message;
    }
  }
  out.effectiveRole = record.role;

  // 2. Client code must be new
  if (R.clientCodes.unique) {
    const code = normalise(birth.clientCode);
    if (others.some(o => normalise(o.clientCode) === code)) out.warnings.push(R.clientCodes.duplicateMessage);
  }

  // 3. Reasons it may not count
  for (const ex of R.exclusions) {
    if (matches(ex.when, record)) (ex.status === "no" ? out.blockers : out.checks).push(ex.message);
  }

  // 4. Requirements (skipped when the birth does not count at all)
  if (out.blockers.length === 0) {
    for (const req of R.requirements) {
      if (matches(req.when, record)) {
        let note = req.note || "";
        if (req.withinYears && yearsAgo(birth.date) > req.withinYears) {
          out.blockers.push(`${req.label}: this birth is already more than ${req.withinYears} years ago.`);
          continue;
        }
        out.counts.push({ req, note });
      } else if (req.checkWhen && matches(req.checkWhen, record)) {
        out.checks.push(req.checkMessage);
      }
    }
    for (const lc of R.laterChecks) if (matches(lc.when, record)) out.later.push(lc.message);
  }

  // 5. Order rules (count earlier births in the needed role)
  for (const seq of R.sequencing) {
    if (!matches(seq.when, record)) continue;
    const earlier = others.filter(o => o.date < birth.date && evaluate(o, []).effectiveRole === seq.needBefore.role
      && evaluate(o, []).blockers.length === 0).length;
    if (earlier < seq.needBefore.atLeast) {
      out.warnings.push(`${seq.message} You have ${earlier} logged before this date.`);
    }
  }
  return out;
}

// How many saved births count toward a requirement (for "3 of 20")
function progressFor(reqId, list) {
  return list.filter(b => {
    const r = evaluate(b, []);
    return r.blockers.length === 0 && r.counts.some(c => c.req.id === reqId);
  }).length;
}

// ---------- Helpers ----------
function normalise(code) { return String(code || "").trim().toUpperCase(); }
function yearsAgo(dateStr) { return (Date.now() - new Date(dateStr + "T12:00:00")) / (365.25 * 24 * 3600 * 1000); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function labelOf(group, value) { return (R.options[group].find(o => o.value === value) || {}).label || value; }
function today() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function newId() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()); }

// ---------- Drawing the form ----------
document.querySelectorAll("[data-options]").forEach(box => {
  const group = box.dataset.options;
  box.innerHTML = R.options[group].map(o => `
    <label><input type="radio" name="${group}" value="${o.value}" required>
      <span>${esc(o.label)}${o.hint ? `<br><span class="hint">${esc(o.hint)}</span>` : ""}</span></label>`).join("");
});
document.getElementById("country").innerHTML =
  R.options.country.map(o => `<option value="${o.value}">${esc(o.label)}</option>`).join("");
document.getElementById("disclaimer").textContent = R.disclaimer + ` Rules last checked: ${R.verifiedOn}.`;

const form = document.getElementById("birth-form");
const dateInput = document.getElementById("date");
dateInput.max = today();
dateInput.value = today();

// "Who caught the baby?" only matters for Primary births
form.addEventListener("change", () => {
  const role = form.role.value;
  document.getElementById("caughtBy-field").hidden = role !== "primary";
});

// ---------- Saving a birth ----------
form.addEventListener("submit", e => {
  e.preventDefault();
  const err = document.getElementById("form-error");
  const missing = [];
  if (!form.date.value) missing.push("date");
  if (!normalise(form.clientCode.value)) missing.push("client code");
  if (!form.role.value) missing.push("your role");
  if (form.role.value === "primary" && !form.caughtBy.value) missing.push("who caught the baby");
  if (!form.setting.value) missing.push("setting");
  if (!form.outcome.value) missing.push("outcome");
  if (form.date.value > today()) missing.push("a date that is not in the future");
  if (missing.length) {
    err.textContent = "Please add: " + missing.join(", ") + ".";
    err.hidden = false; err.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  err.hidden = true;

  const birth = {
    id: newId(),
    kind: "birth",              // later: "prenatal", "newborn-exam", "postpartum"
    date: form.date.value,
    clientCode: normalise(form.clientCode.value),
    role: form.role.value,
    caughtBy: form.role.value === "primary" ? form.caughtBy.value : null,
    setting: form.setting.value,
    outcome: form.outcome.value,
    country: form.country.value,
    multiples: form.multiples.checked,
    clientIsStudentOrPreceptor: form.clientIsStudentOrPreceptor.checked,
    preceptorId: null,          // added when preceptors are set up
    rulesVersion: R.version,
    createdAt: new Date().toISOString()
  };

  const list = loadExperiences();
  const result = evaluate(birth, list);
  list.push(birth);
  saveExperiences(list);
  showResult(birth, result, list);
});

// ---------- Showing the result ----------
function block(cls, title, text) {
  return `<div class="result ${cls}"><strong>${esc(title)}</strong>${text ? `<p>${esc(text)}</p>` : ""}</div>`;
}

function showResult(birth, r, list) {
  let html = `<p class="muted">${esc(birth.date)} · ${esc(birth.clientCode)} · ${esc(labelOf("role", birth.role))} · ${esc(labelOf("setting", birth.setting))}</p>`;

  if (r.roleChange) html += block("info", "Counted as Assistant", r.roleChange);

  if (r.blockers.length) {
    html += `<div class="group-title">Does not count</div>`;
    r.blockers.forEach(m => html += block("no", "✗ Does not count", m));
  }
  if (r.counts.length) {
    html += `<div class="group-title">Counts toward</div>`;
    r.counts.forEach(({ req, note }) =>
      html += block("yes", `✓ ${req.label}`, `${progressFor(req.id, list)} of ${req.target} logged. ${note}`.trim()));
  }
  if (r.checks.length) {
    html += `<div class="group-title">Check with your preceptor</div>`;
    r.checks.forEach(m => html += block("check", "? Needs checking", m));
  }
  if (r.warnings.length) {
    html += `<div class="group-title">Watch out</div>`;
    r.warnings.forEach(m => html += block("check", "! Watch out", m));
  }
  if (r.later.length) {
    html += `<div class="group-title">May also count later</div>`;
    r.later.forEach(m => html += block("info", "Once more is logged", m));
  }

  document.getElementById("result-body").innerHTML = html;
  document.getElementById("form-screen").hidden = true;
  document.getElementById("result-screen").hidden = false;
  renderLog();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("log-another").addEventListener("click", () => {
  form.reset();
  dateInput.value = today();
  document.getElementById("caughtBy-field").hidden = true;
  document.getElementById("result-screen").hidden = true;
  document.getElementById("form-screen").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ---------- List of saved births ----------
function renderLog() {
  const list = loadExperiences().sort((a, b) => b.date.localeCompare(a.date));
  const box = document.getElementById("log-list");
  if (!list.length) { box.innerHTML = `<p class="muted">No births logged yet.</p>`; return; }
  box.innerHTML = list.map(b => `
    <div class="log-item">
      <div><strong>${esc(b.clientCode)}</strong><br>
        <span class="muted">${esc(b.date)} · ${esc(labelOf("role", b.role))} · ${esc(labelOf("setting", b.setting))}</span></div>
      <button class="ghost small" data-delete="${esc(b.id)}">Delete</button>
    </div>`).join("");
}
document.getElementById("log-list").addEventListener("click", e => {
  const id = e.target.dataset.delete;
  if (!id || !confirm("Delete this birth from this phone?")) return;
  saveExperiences(loadExperiences().filter(b => b.id !== id));
  renderLog();
});

renderLog();
