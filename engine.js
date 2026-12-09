/*
  RULE ENGINE
  ===========
  Reads the rules in rules.js and works out what each logged experience
  counts toward. It holds no NARM rules of its own: every number, condition
  and message comes from rules.js.

  It looks at ALL of a student's logs together, in date order, because many
  NARM rules depend on what came before (for example, 18 Assistant births
  before the first Primary birth).

  Used by the app (app.js) and by the automated tests (tests/).
*/
(function (root) {
  // In the browser rules.js is loaded first; in the tests it is loaded here.
  const R = typeof PEP_RULES !== "undefined" ? PEP_RULES : require("./rules.js");

  // ---------- Small helpers ----------
  function matchesValue(wanted, actual) {
    if (Array.isArray(wanted)) return wanted.includes(actual);
    if (wanted && typeof wanted === "object") {
      if (typeof actual !== "number") return false;
      if ("over" in wanted && !(actual > wanted.over)) return false;
      if ("atMost" in wanted && !(actual <= wanted.atMost)) return false;
      if ("under" in wanted && !(actual < wanted.under)) return false;
      if ("atLeast" in wanted && !(actual >= wanted.atLeast)) return false;
      return true;
    }
    return actual === wanted;
  }
  function matches(when, record) {
    if (!when) return false;   // an empty {} matches everything
    return Object.entries(when).every(([field, wanted]) => matchesValue(wanted, record[field]));
  }
  function normalise(code) { return String(code || "").trim().toUpperCase(); }
  function todayStr() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function yearsBetween(from, to) {
    return (new Date(to + "T12:00:00Z") - new Date(from + "T12:00:00Z")) / (365.25 * 24 * 3600 * 1000);
  }
  function trimesterOf(weeks, starts) {
    let t = 0;
    starts.forEach((start, i) => { if (weeks >= start) t = i + 1; });
    return t;
  }

  // Every requirement the app tracks, including the ones worked out from several logs.
  const ALL_REQUIREMENTS = [
    ...R.requirements,
    { id: R.continuityOfCare.id, label: R.continuityOfCare.label, target: R.continuityOfCare.target },
    { id: R.prenatalBeforeLabor.id, label: R.prenatalBeforeLabor.label, target: R.prenatalBeforeLabor.target },
    { id: R.phase4.id, label: R.phase4.label, target: R.phase4.target }
  ];
  const reqById = Object.fromEntries(ALL_REQUIREMENTS.map(r => [r.id, r]));

  // ---------- The main check: all logs together ----------
  // options.plannedSubmissionDate: planned Phase 3 submission (defaults to today)
  // options.preceptors: [{ id, registeredSince }]  (registeredSince = date she became a NARM Registered Preceptor)
  // options.phase4Only: Credentialing without Apprenticing: every Primary birth counts as Phase 4 (rules.js → phase4.onlyMode)
  function summarize(list, options = {}) {
    const submission = options.plannedSubmissionDate || todayStr();
    const preceptors = Object.fromEntries((options.preceptors || []).map(p => [p.id, p]));

    // Oldest first; logs on the same day keep the order they were entered.
    const ordered = list.map((rec, i) => ({ rec, i })).sort((a, b) =>
      String(a.rec.date).localeCompare(String(b.rec.date)) || a.i - b.i).map(x => x.rec);

    const results = new Map();     // log -> what it counts toward
    const counted = [];            // { result } for logs that count, in date order

    const countedBefore = (date, test) => counted.filter(c => c.date < date && test(c)).length;
    const progressBefore = (date, reqId) => countedBefore(date, c => c.counts.some(x => x.req.id === reqId));

    for (const original of ordered) {
      const record = { ...original };
      const out = { record: original, roleChange: null, blockers: [], counts: [], checks: [], warnings: [], later: [], notes: [] };

      // 0. Births logged with the location questions: work out setting and outcome
      if (record.kind === "birth" && record.intendedSetting && !record.outcome) {
        record.setting = record.gaveBirthWhereIntended ? record.intendedSetting : record.actualSetting;
        record.actualSetting = record.setting;
        const rule = R.birthOutcome.find(r => matches(r.when, record));
        record.outcome = rule ? rule.outcome : undefined;
      }
      // Births saved without the location questions were where they were planned
      if (record.kind === "birth" && !record.intendedSetting && record.setting && record.outcome === "as-planned") record.intendedSetting = record.setting;
      out.setting = record.setting;
      out.outcome = record.outcome;

      // 1. Role changes (for example: preceptor caught the baby)
      for (const rule of R.reclassify) {
        if (matches(rule.when, record)) { record.role = rule.newRole; out.roleChange = rule.message; }
      }
      out.effectiveRole = record.role;
      out.kind = record.kind;
      out.date = record.date;
      out.clientCode = normalise(record.clientCode);

      // 2. Client code must be new (births only)
      if (R.clientCodes.unique && record.kind === R.clientCodes.uniqueAmong) {
        const dupes = list.filter(o => o !== original && o.kind === R.clientCodes.uniqueAmong && normalise(o.clientCode) === out.clientCode);
        if (dupes.length) out.warnings.push(R.clientCodes.duplicateMessage);
      }

      // 3. Reasons it does not count
      for (const ex of R.exclusions) {
        if (matches(ex.when, record)) (ex.status === "no" ? out.blockers : out.checks).push(ex.message);
      }

      // Notes that apply to this log (shown even if it does not count yet)
      for (const nt of R.notes) if (matches(nt.when, record)) out.notes.push(nt.message);

      // 4. Preceptor must be registered before supervising
      const pr = R.preceptorRegistration;
      if (pr.requiredBeforeSupervising && record.preceptorId && pr.appliesToRoles.includes(record.role)) {
        const p = preceptors[record.preceptorId];
        if (!p || !p.registeredSince || p.registeredSince > record.date) out.blockers.push(pr.message);
      }

      if (out.blockers.length === 0) {
        // 5. Order rules: births (18 Assistant births before the first Primary birth)
        let notYet = false;
        for (const seq of R.sequencing) {
          if (!matches(seq.when, record)) continue;
          const { atLeast, ...need } = seq.needBefore;
          const earlier = countedBefore(record.date, c => matches(need, { ...c.record, role: c.effectiveRole }));
          if (earlier < atLeast) { out.warnings.push(`${seq.message} You have ${earlier} logged before this date.`); notYet = true; }
        }
        // 6. Order rules: Assistant work complete before Primary work in the same category
        for (const cat of R.categorySequencing) {
          if (record.kind !== cat.kind || record.role !== "primary") continue;
          const missing = cat.primaryRequires.filter(id => progressBefore(record.date, id) < reqById[id].target);
          if (missing.length) { out.warnings.push(cat.message); notYet = true; }
        }

        if (!notYet) {
          // 7. Requirements
          for (const req of R.requirements) {
            if (matches(req.when, record)) {
              if (req.withinYears && yearsBetween(record.date, submission) > req.withinYears) {
                if (req.outsideMessage) out.warnings.push(req.outsideMessage);
                continue;
              }
              out.counts.push({ req, note: req.note || "" });
            } else if (req.checkWhen && matches(req.checkWhen, record)) {
              out.checks.push(req.checkMessage);
            }
          }
          for (const lc of R.laterChecks) if (matches(lc.when, record)) out.later.push(lc.message);
          // Transports count, with a warning once she is over NARM's limit for that phase's form
          const tl = R.transportLimits[record.role];
          if (tl && record.kind === "birth" && record.outcome === "intrapartum-transport"
              && counted.filter(c => c.kind === "birth" && c.effectiveRole === record.role && c.outcome === "intrapartum-transport").length >= tl.max)
            out.warnings.push(tl.message);
          counted.push(out);
        }
      }
      results.set(original, out);
    }

    // Phase 4 only: each Primary birth without a blocker counts toward Phase 4 alone; warnings stay (Tiney, Dec 9 2026).
    const phase4Births = new Set();
    if (options.phase4Only) {
      for (const out of results.values()) {
        if (out.kind !== "birth" || out.effectiveRole !== R.phase4.onlyMode.role || out.blockers.length) continue;
        out.counts = [{ req: reqById[R.phase4.id], note: "" }];
        out.notes.push(R.phase4.onlyMode.note);
        // The order warnings still show, without "Not counted yet", since the birth does count for Phase 4
        out.warnings = out.warnings.map(w => { const t = w.replace(R.phase4.onlyMode.dropPrefix, ""); return t.charAt(0).toUpperCase() + t.slice(1); });
        if (!counted.includes(out)) counted.push(out);
        phase4Births.add(out);
      }
    }

    // 8. Births that need several logs: Continuity of Care and prenatal-before-labor
    const coc = R.continuityOfCare, pbl = R.prenatalBeforeLabor;
    const primaryBirths = counted.filter(c => c.kind === "birth" && c.effectiveRole === coc.role && !phase4Births.has(c));
    const sameClient = (code, kind) => counted.filter(c => c.clientCode === code && c.kind === kind && c.effectiveRole === coc.role);
    let cocCount = 0;
    const withPrenatal = [];
    for (const b of primaryBirths) {
      const prenatals = sameClient(b.clientCode, "prenatal").filter(p => p.date < b.date);
      const trimesters = new Set(prenatals.map(p => trimesterOf(p.record.gestationalWeeks, coc.trimesterStartWeeks)).filter(Boolean));
      const weeks = prenatals.map(p => p.record.gestationalWeeks).filter(w => typeof w === "number");
      const weeksApart = weeks.length ? Math.max(...weeks) - Math.min(...weeks) : 0;
      const isCoc = !(coc.excludeOutcomes || []).includes(b.outcome)
        && prenatals.length >= coc.minPrenatals && trimesters.size >= coc.minTrimesters
        && weeksApart >= coc.minWeeksFirstToLast
        && sameClient(b.clientCode, "newborn-exam").length >= coc.minNewbornExams
        && sameClient(b.clientCode, "postpartum").length >= coc.minPostpartums;
      if (isCoc) { cocCount++; b.counts.push({ req: reqById[coc.id], note: "" }); }
      if (prenatals.length >= pbl.minPrimaryPrenatals) withPrenatal.push(b);   // COC births count here too
    }

    // 9. Progress for every requirement
    const progress = {};
    for (const req of R.requirements) progress[req.id] = counted.filter(c => c.counts.some(x => x.req.id === req.id)).length;
    progress[coc.id] = cocCount;
    progress[pbl.id] = withPrenatal.length;
    withPrenatal.forEach(b => b.counts.push({ req: reqById[pbl.id], note: "" }));
    // Phase 4: Primary births beyond the 20 for Phase 3
    const p3 = reqById[R.phase4.afterRequirement];
    progress[R.phase4.id] = options.phase4Only ? phase4Births.size : Math.max(0, progress[p3.id] - p3.target);

    return { results, progress, requirements: ALL_REQUIREMENTS, span: clinicalSpan(list, options) };
  }

  // ---------- What ONE log counts toward, given the others ----------
  function evaluate(record, others, options = {}) {
    return summarize([...others, record], options).results.get(record);
  }

  // ---------- How many logs count toward a requirement (for "3 of 20") ----------
  function progressFor(reqId, list, options = {}) {
    return summarize(list, options).progress[reqId] || 0;
  }

  // ---------- Clinical span: earliest to latest Phase 1 to 3 clinical ----------
  function clinicalSpan(list, options = {}) {
    const S = R.clinicalSpan;
    const clinicals = list.filter(r => S.roles.includes(r.role) && r.date).sort((a, b) => a.date.localeCompare(b.date));
    if (!clinicals.length) return { years: 0, needsExplanation: false, outsideWindow: [], messages: [] };
    const earliest = clinicals[0].date, latest = clinicals[clinicals.length - 1].date;
    const years = yearsBetween(earliest, latest);
    const outsideWindow = clinicals.filter(r => yearsBetween(r.date, latest) > S.maxYears);
    const messages = [];
    if (years < S.minYears) messages.push(S.shortMessage);
    if (outsideWindow.length) messages.push(S.longMessage);
    return { earliest, latest, years, needsExplanation: years < S.minYears, outsideWindow, messages };
  }

  const api = { matches, summarize, evaluate, progressFor, clinicalSpan, normalise, requirements: ALL_REQUIREMENTS };
  root.PEPEngine = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
