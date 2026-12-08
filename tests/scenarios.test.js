/*
  RULES ENGINE TEST SCENARIOS
  ===========================
  One test per scenario in CLAUDE.md ("Rules engine test scenarios").
  Run with:  node tests/scenarios.test.js
  Each line of output says PASS or FAIL in plain language.
*/
const assert = require("node:assert/strict");
const engine = require("../engine.js");

// ---------- Helpers that make pretend log entries (codes only, never names) ----------
let n = 0;
const code = () => `T${++n}`;
function day(start, add) { const d = new Date(start + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + add); return d.toISOString().slice(0, 10); }

const birth = (o = {}) => ({ kind: "birth", clientCode: code(), date: "2025-06-01", role: "assistant", caughtBy: null,
  setting: "home", outcome: "as-planned", country: "us", multiples: false, clientIsStudentOrPreceptor: false, preceptorId: null, ...o });
const prenatal   = (o = {}) => ({ kind: "prenatal", clientCode: code(), date: "2025-03-01", role: "assistant", gestationalWeeks: 20, prenatalType: "routine", ...o });
const newborn    = (o = {}) => ({ kind: "newborn-exam", clientCode: code(), date: "2025-06-01", role: "assistant", hoursAfterBirth: 2, ...o });
const postpartum = (o = {}) => ({ kind: "postpartum", clientCode: code(), date: "2025-06-03", role: "assistant", hoursAfterBirth: 48, ...o });
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i));

const count = (id, list, opts) => engine.progressFor(id, list, opts);
function need(fn) {
  if (typeof engine[fn] !== "function") throw new Error(`Not built yet: the engine has no "${fn}" check.`);
  return engine[fn];
}
function said(list, words) { return list.some(m => m.toLowerCase().includes(words.toLowerCase())); }

// ---------- The scenarios ----------
const scenarios = [];
const scenario = (num, title, fn) => scenarios.push({ num, title, fn });

scenario(1, "Twins, student primary: +1 Primary birth, +2 Primary newborn exams", () => {
  const before = [...many(18, i => birth({ date: day("2024-01-01", i) })), ...many(20, () => newborn())];
  const twinCode = "TWIN1";
  const list = [...before,
    birth({ role: "primary", caughtBy: "student", multiples: true, clientCode: twinCode, date: "2025-09-01" }),
    newborn({ role: "primary", clientCode: twinCode, date: "2025-09-01" }),
    newborn({ role: "primary", clientCode: twinCode, date: "2025-09-01" })];
  assert.equal(count("p3-births", list), 1, "the twin birth should count as ONE Primary birth");
  assert.equal(count("p3-newborn-exams", list), 2, "the twins should count as TWO Primary newborn exams");
});

scenario(2, "Preceptor catches: counts as Assistant, with a note", () => {
  const b = birth({ role: "primary", caughtBy: "preceptor" });
  const r = engine.evaluate(b, []);
  assert.ok(r.counts.some(c => c.req.id === "p2-births"), "should count toward Phase 2 (Assistant) births");
  assert.ok(!r.counts.some(c => c.req.id === "p3-births"), "should NOT count toward Phase 3 (Primary) births");
  assert.ok(r.roleChange, "should show a note explaining why");
});

scenario(3, "Too early for primary: 17 Assistant births, then a Primary birth", () => {
  const aus = many(17, i => birth({ date: day("2024-01-01", i) }));
  const pus = birth({ role: "primary", caughtBy: "student", date: "2025-01-01" });
  const r = engine.evaluate(pus, aus);
  assert.ok(said(r.warnings, "18"), "should warn that 18 Assistant births are needed first");
  assert.equal(count("p3-births", [...aus, pus]), 0, "the Primary birth should NOT be counted until 18 Assistant births exist");
});

scenario(4, "Threshold met: 18 Assistant births, then a Primary birth", () => {
  const aus = many(18, i => birth({ date: day("2024-01-01", i) }));
  const pus = birth({ role: "primary", caughtBy: "student", date: "2025-01-01" });
  const r = engine.evaluate(pus, aus);
  assert.ok(!said(r.warnings, "18"), "should NOT warn about the 18 Assistant births");
  assert.equal(count("p3-births", [...aus, pus]), 1, "the Primary birth should count");
  assert.ok(count("p2-births", [...aus, pus]) < 20, "Phase 2 should still be incomplete (18 of 20)");
});

scenario(5, "Category order: Primary prenatal before Assistant prenatals are complete", () => {
  const aus = many(10, i => prenatal({ date: day("2024-01-01", i), prenatalType: i < 3 ? "initial" : "routine" }));
  const pus = prenatal({ role: "primary", date: "2025-01-01" });
  const list = [...aus, pus];
  assert.equal(count("p3-prenatals", list), 0, "the Primary prenatal should NOT be counted yet (only 10 of 25 Assistant prenatals)");
  const r = engine.evaluate(pus, aus);
  assert.ok(r.blockers.length + r.warnings.length > 0, "should explain why it is not counted yet");
});

scenario(6, "Primary newborn exam before any Primary births (Assistant exams complete)", () => {
  const list = [...many(20, i => newborn({ date: day("2024-01-01", i) })),
    newborn({ role: "primary", date: "2025-01-01" })];
  assert.equal(count("p3-newborn-exams", list), 1, "the Primary newborn exam should count");
});

scenario(7, "Recent-primary window uses the planned Phase 3 submission date", () => {
  const before = many(18, i => birth({ date: day("2020-01-01", i) }));
  const old = birth({ role: "primary", caughtBy: "student", date: "2022-06-01" });
  assert.equal(count("p3-births", [...before, old]), 1, "a birth over 3 years old should STILL count toward the 20 Primary births");
  assert.equal(count("p3-recent", [...before, old]), 0, "it should NOT count toward the 10 within 3 years");
  // Planned submission date is editable: a birth 2.6 years before it should count as recent.
  const b = birth({ role: "primary", caughtBy: "student", date: "2023-06-01" });
  assert.equal(count("p3-recent", [...before, b], { plannedSubmissionDate: "2026-01-01" }), 1,
    "with a planned submission date of 2026-01-01, a birth on 2023-06-01 should count as recent");
});

// A full Continuity of Care set for one client, with changes for scenarios 8 and 9.
function cocSet({ weeks = [12, 16, 20, 30, 36], postpartums = 2 } = {}) {
  const c = code();
  const aus = [...many(18, i => birth({ date: day("2023-01-01", i) })),
    ...many(25, i => prenatal({ date: day("2023-01-01", i), prenatalType: i < 3 ? "initial" : "routine" })),
    ...many(20, () => newborn({ date: "2023-06-01" })), ...many(10, () => postpartum({ date: "2023-06-03" }))];
  return [...aus,
    ...weeks.map((w, i) => prenatal({ role: "primary", clientCode: c, gestationalWeeks: w, date: day("2025-01-01", i * 14) })),
    birth({ role: "primary", caughtBy: "student", clientCode: c, date: "2025-06-01" }),
    newborn({ role: "primary", clientCode: c, date: "2025-06-01" }),
    ...many(postpartums, i => postpartum({ role: "primary", clientCode: c, date: day("2025-06-03", i * 7) }))];
}

scenario(8, "COC trimester rule: one trimester, or under 12 weeks apart, is not full COC", () => {
  assert.equal(count("p3-coc", cocSet()), 1, "control check: a complete COC should count (so the 'no' below means something)");
  assert.equal(count("p3-coc", cocSet({ weeks: [15, 17, 19, 21, 23] })), 0, "5 prenatals all in the second trimester should NOT be full COC");
  assert.equal(count("p3-coc", cocSet({ weeks: [12, 13, 14, 15, 16] })), 0, "prenatals in 2 trimesters but only 4 weeks apart should NOT be full COC (needs 12 weeks)");
  assert.equal(count("p3-coc", cocSet({ weeks: [12, 15, 18, 21, 24] })), 1, "prenatals in 2 trimesters, 12 weeks apart, SHOULD be full COC");
});

scenario(9, "COC postpartum rule: only 1 postpartum is not full COC", () => {
  assert.equal(count("p3-coc", cocSet()), 1, "control check: a complete COC should count (so the 'no' below means something)");
  assert.equal(count("p3-coc", cocSet({ postpartums: 1 })), 0, "only 1 postpartum should NOT be full COC");
});

scenario(10, "Postpartum timing: 20 hours does not count, 25 hours does", () => {
  assert.equal(count("p2-postpartums", [postpartum({ hoursAfterBirth: 20 })]), 0, "a visit at 20 hours should NOT count");
  assert.equal(count("p2-postpartums", [postpartum({ hoursAfterBirth: 25 })]), 1, "a visit at 25 hours should count");
  // The same rule, entered the way the app asks (days after birth, plus "24 hours or less")
  const pp = o => postpartum({ hoursAfterBirth: undefined, ...o });
  assert.equal(count("p2-postpartums", [pp({ within24Hours: true })]), 0, "a visit marked '24 hours or less' should NOT count");
  assert.equal(count("p2-postpartums", [pp({ within24Hours: false, daysAfterBirth: 1 })]), 1, "a visit 1 day after birth (over 24 hours) should count");
  assert.equal(count("p2-postpartums", [pp({ within24Hours: false, daysAfterBirth: 43 })]), 0, "a visit 43 days after birth (over 6 weeks) should NOT count");
});

scenario(11, "Newborn exam timing: 14 hours does not count, 10 hours does", () => {
  assert.equal(count("p2-newborn-exams", [newborn({ hoursAfterBirth: 14 })]), 0, "an exam at 14 hours should NOT count");
  assert.equal(count("p2-newborn-exams", [newborn({ hoursAfterBirth: 10 })]), 1, "an exam at 10 hours should count");
});

scenario(12, "Client exclusion: preceptor or student is the client", () => {
  const r = engine.evaluate(birth({ clientIsStudentOrPreceptor: true }), []);
  assert.equal(r.counts.length, 0, "should not count toward anything");
  assert.ok(said(r.blockers, "client"), "should explain why");
});

scenario(13, "Phase 1: any setting counts; only planned hospital births count toward the 2", () => {
  const nine = many(9, i => birth({ role: "observer", date: day("2023-01-01", i) }));
  const list = [...nine, birth({ role: "observer", setting: "hospital" })];
  assert.equal(count("p1-births", list), 10, "10 observed births should be logged");
  assert.ok(count("p1-planned-hospital", list) < 2, "with only 1 planned hospital birth, Phase 1 should be incomplete");
  const withTransport = [...list, birth({ role: "observer", setting: "hospital", outcome: "intrapartum-transport" })];
  assert.equal(count("p1-planned-hospital", withTransport), 1, "an intrapartum transport should NOT count toward the hospital requirement");
  assert.equal(count("p1-births", withTransport), 11, "an intrapartum transport SHOULD still count as a Phase 1 birth (any setting)");
  const withReferral = [...list, birth({ role: "observer", setting: "hospital", outcome: "antepartum-referral" })];
  assert.equal(count("p1-planned-hospital", withReferral), 2, "a planned hospital birth after antepartum referral SHOULD count");
  // The same rule, entered the way the app asks (intended location, then "gave birth where intended?")
  const loc = o => birth({ role: "observer", setting: undefined, outcome: undefined, ...o });
  assert.equal(count("p1-planned-hospital", [loc({ intendedSetting: "hospital", gaveBirthWhereIntended: true })]), 1,
    "planned hospital, born there, should count toward the hospital requirement");
  const transported = [loc({ intendedSetting: "home", gaveBirthWhereIntended: false, actualSetting: "hospital" })];
  assert.equal(count("p1-births", transported), 1, "planned home, born in hospital (transport), SHOULD count as a Phase 1 birth");
  assert.equal(count("p1-planned-hospital", transported), 0, "but it should NOT count as a planned hospital birth");
  const inCar = [loc({ intendedSetting: "home", gaveBirthWhereIntended: false, actualSetting: "in-transit" })];
  const r = engine.evaluate(inCar[0], []);
  assert.equal(count("p1-births", inCar), 1, "a birth in the car SHOULD count as a Phase 1 birth");
  assert.equal(r.checks.length, 0, "and should not say 'check with your preceptor'");
});

scenario(14, "Code reuse: same client, second pregnancy, same code", () => {
  const first = birth({ clientCode: "ABC1", date: "2023-01-01" });
  const second = birth({ clientCode: "ABC1", date: "2025-01-01" });
  const r = engine.evaluate(second, [first]);
  assert.ok(said(r.warnings, "client code"), "should warn that a new code is needed");
});

scenario(15, "Unregistered preceptor: flagged as invalid", () => {
  const opts = { preceptors: [
    { id: "never", registeredSince: null },
    { id: "late", registeredSince: "2025-09-01" }] };
  const r1 = engine.evaluate(birth({ preceptorId: "never", date: "2025-06-01" }), [], opts);
  assert.ok(said(r1.blockers, "registered"), "a preceptor never confirmed as registered should be flagged");
  const r2 = engine.evaluate(birth({ preceptorId: "late", date: "2025-06-01" }), [], opts);
  assert.ok(said(r2.blockers, "registered"), "a preceptor registered AFTER the birth should be flagged");
});

scenario(16, "Clinical span: under 2 years and over 10 years", () => {
  const span = need("clinicalSpan");
  const short = span([birth({ role: "observer", date: "2025-01-01" }), birth({ date: "2026-01-01" })]);
  assert.ok(short.needsExplanation, "under 2 years should say a written explanation is required");
  const long = span([birth({ role: "observer", date: "2014-01-01" }), birth({ date: "2026-01-01" })]);
  assert.ok(long.outsideWindow && long.outsideWindow.length > 0, "over 10 years should flag the older clinicals as outside the window");
});

scenario(17, "Home birth minimum: 4 is unmet, 5 is met", () => {
  const four = many(4, i => birth({ role: "observer", setting: "home", date: day("2023-01-01", i) }));
  assert.equal(count("home-births", four), 4, "4 home births should be unmet (4 of 5)");
  assert.equal(count("home-births", [...four, birth({ role: "observer", setting: "home" })]), 5, "5 home births should be met");
});

scenario(18, "Prenatal type: only Initial counts as an initial exam", () => {
  const list = [prenatal({ prenatalType: "initial" }), prenatal({ prenatalType: "routine" }), prenatal({ prenatalType: "urgent" })];
  assert.equal(count("p2-prenatals", list), 3, "all three should count as prenatals");
  assert.equal(count("p2-initial-prenatals", list), 1, "only the Initial one should count as an initial exam");
  const c = code();
  const split = [prenatal({ clientCode: c, date: "2025-01-01", prenatalType: "routine" }),
    prenatal({ clientCode: c, date: "2025-01-15", prenatalType: "routine" })];
  assert.equal(count("p2-initial-prenatals", split), 0, "two Routine visits should not add up to an initial exam");
});

scenario(19, "Of 20 Primary births, 15 need a Primary prenatal; the 5 COC births are part of the 15", () => {
  const base = [...many(18, i => birth({ date: day("2023-01-01", i) })),
    ...many(25, i => prenatal({ date: day("2023-01-01", i), prenatalType: i < 3 ? "initial" : "routine" })),
    ...many(20, () => newborn({ date: "2023-06-01" })), ...many(10, () => postpartum({ date: "2023-06-03" }))];
  const primaryBirth = (c, i) => birth({ role: "primary", caughtBy: "student", clientCode: c, date: day("2025-06-01", i) });
  const cocClient = i => { const c = code(); return [
    ...[12, 16, 20, 30, 36].map((w, k) => prenatal({ role: "primary", clientCode: c, gestationalWeeks: w, date: day("2025-01-01", k * 14) })),
    primaryBirth(c, i), newborn({ role: "primary", clientCode: c, date: day("2025-06-01", i) }),
    ...many(2, k => postpartum({ role: "primary", clientCode: c, date: day("2025-06-10", i + k) }))]; };
  const onePrenatalClient = i => { const c = code(); return [
    prenatal({ role: "primary", clientCode: c, gestationalWeeks: 30, date: "2025-03-01" }), primaryBirth(c, i)]; };
  const noPrenatalClient = i => [primaryBirth(code(), i)];
  const list = [...base, ...many(5, cocClient).flat(), ...many(10, i => onePrenatalClient(10 + i)).flat(),
    ...many(5, i => noPrenatalClient(30 + i)).flat()];
  assert.equal(count("p3-births", list), 20, "20 Primary births should be logged");
  assert.equal(count("p3-coc", list), 5, "5 should be full COC");
  assert.equal(count("p3-prenatal-before-labor", list), 15, "15 should have a Primary prenatal (the 5 COC + 10 more)");
  const withPrenatalOnSameDay = [...base, ...(() => { const c = code(); return [
    prenatal({ role: "primary", clientCode: c, gestationalWeeks: 39, date: "2025-06-01" }), primaryBirth(c, 0)]; })()];
  assert.equal(count("p3-prenatal-before-labor", withPrenatalOnSameDay), 0, "a prenatal on the same day as the birth is not 'before'");
});

scenario(20, "Parent catches: still counts as Primary, with a note", () => {
  const aus = many(18, i => birth({ date: day("2024-01-01", i) }));
  const pus = birth({ role: "primary", caughtBy: "parent", date: "2025-01-01" });
  const r = engine.evaluate(pus, aus);
  assert.ok(r.counts.some(c => c.req.id === "p3-births"), "should count toward Phase 3 (Primary) births");
  assert.equal(r.checks.length, 0, "should not say 'check with your preceptor'");
  assert.ok(said(r.notes, "responsible for all elements"), "should note that she must have been responsible for all elements of the delivery");
});

scenario(21, "Out-of-hospital Primary births: planned out of hospital and born out of hospital (Form 112)", () => {
  const aus = many(18, i => birth({ date: day("2023-01-01", i) }));
  const loc = (o, i) => birth({ role: "primary", caughtBy: "student", setting: undefined, outcome: undefined, date: day("2025-06-01", i), ...o });
  const cases = [
    [{ intendedSetting: "home", gaveBirthWhereIntended: true }, 1, "planned home, born at home SHOULD count"],
    [{ intendedSetting: "birth-center", gaveBirthWhereIntended: true }, 1, "planned birth center, born there SHOULD count"],
    [{ intendedSetting: "home", gaveBirthWhereIntended: false, actualSetting: "other" }, 1, "planned home, born in an Other place SHOULD count"],
    [{ intendedSetting: "home", gaveBirthWhereIntended: false, actualSetting: "in-transit" }, 0, "planned home, born in transit is a transport and should NOT count"],
    [{ intendedSetting: "home", gaveBirthWhereIntended: false, actualSetting: "hospital" }, 0, "planned home, born in hospital should NOT count"],
    [{ intendedSetting: "hospital", gaveBirthWhereIntended: false, actualSetting: "home" }, 0, "a planned hospital birth should NOT count, even if born at home"]
  ];
  cases.forEach(([o, want, why], i) => assert.equal(count("p3-community", [...aus, loc(o, i)]), want, why));
  assert.equal(count("p3-recent", [...aus, loc(cases[4][0], 0)]), 1, "any Primary birth still counts toward the 10 within 3 years, even in hospital");
});

scenario(22, "Transports count as births, with a warning over NARM's limit (4 Assistant, 2 Primary)", () => {
  const tr = (o, i) => birth({ setting: undefined, outcome: undefined, intendedSetting: "home", gaveBirthWhereIntended: false, actualSetting: "hospital", date: day("2023-01-01", i), ...o });
  const five = many(5, i => tr({}, i));
  assert.equal(count("p2-births", five), 5, "Assistant transports SHOULD count as Phase 2 births");
  const sum5 = engine.summarize(five), res = five.map(b => sum5.results.get(b));
  assert.ok(res.slice(0, 4).every(r => !said(r.warnings, "transports")), "the first 4 Assistant transports should have no limit warning");
  assert.ok(said(res[4].warnings, "no more than 4"), "the 5th Assistant transport should warn about the limit");
  const aus = many(18, i => birth({ date: day("2022-01-01", i) }));
  const prim = many(3, i => tr({ role: "primary", caughtBy: "student" }, 100 + i));
  const all = [...aus, ...prim];
  assert.equal(count("p3-births", all), 3, "Primary transports SHOULD count as Phase 3 births");
  const sumAll = engine.summarize(all);
  assert.ok(said(sumAll.results.get(prim[2]).warnings, "no more than 2"), "the 3rd Primary transport should warn about the limit");
  assert.ok(!said(sumAll.results.get(prim[1]).warnings, "no more than 2"), "the 2nd Primary transport should not warn");
});

scenario(23, "COC: a transport is not a Continuity of Care birth (Form 200)", () => {
  assert.equal(count("p3-coc", cocSet()), 1, "control check: a complete COC should count (so the 'no' below means something)");
  const asTransport = cocSet().map(r => r.kind === "birth" && r.role === "primary"
    ? { ...r, setting: undefined, outcome: undefined, intendedSetting: "home", gaveBirthWhereIntended: false, actualSetting: "hospital" } : r);
  assert.equal(count("p3-coc", asTransport), 0, "a transport should NOT be full COC, even with every visit done");
  assert.equal(count("p3-births", asTransport), 1, "it still counts as a Phase 3 birth");
});

// ---------- Run them and report in plain language ----------
let passed = 0;
const failed = [];
for (const s of scenarios) {
  try { s.fn(); passed++; console.log(`PASS  ${s.num}. ${s.title}`); }
  catch (e) {
    const why = e.code === "ERR_ASSERTION" ? `Expected: ${e.message.split("\n")[0]}` : e.message;
    failed.push(s.num); console.log(`FAIL  ${s.num}. ${s.title}\n        ${why}`);
  }
}
console.log(`\n${passed} passed, ${failed.length} failed${failed.length ? ` (scenarios ${failed.join(", ")})` : ""}.`);
process.exitCode = failed.length ? 1 : 0;
