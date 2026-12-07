/*
  RULE ENGINE
  ===========
  Reads the rules in rules.js and works out what each logged experience
  counts toward. It holds no NARM rules of its own.
  Used by the app (app.js) and by the automated tests (tests/).
*/
(function (root) {
  // In the browser rules.js is loaded first; in the tests it is loaded here.
  const R = typeof PEP_RULES !== "undefined" ? PEP_RULES : require("./rules.js");

  function matches(when, record) {
    if (!when) return false;
    return Object.entries(when).every(([field, wanted]) =>
      Array.isArray(wanted) ? wanted.includes(record[field]) : record[field] === wanted
    );
  }

  function normalise(code) { return String(code || "").trim().toUpperCase(); }
  function yearsAgo(dateStr) { return (Date.now() - new Date(dateStr + "T12:00:00")) / (365.25 * 24 * 3600 * 1000); }

  // Work out what one experience counts toward. "others" are the experiences already saved.
  function evaluate(birth, others, options = {}) {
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

    // 4. Requirements (skipped when the experience does not count at all)
    if (out.blockers.length === 0) {
      for (const req of R.requirements) {
        if (matches(req.when, record)) {
          const note = req.note || "";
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

  // How many saved experiences count toward a requirement (for "3 of 20")
  function progressFor(reqId, list, options = {}) {
    return list.filter(b => {
      const r = evaluate(b, [], options);
      return r.blockers.length === 0 && r.counts.some(c => c.req.id === reqId);
    }).length;
  }

  const api = { matches, evaluate, progressFor, normalise };
  root.PEPEngine = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
