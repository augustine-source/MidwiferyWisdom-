/*
  PEP RULES TABLE (Midwifery Wisdom App)
  ===============
  Every NARM rule the app uses lives in this one file.
  When NARM changes a rule, edit it here. You should not need to touch app.js.

  Source: CLAUDE.md, "NARM PEP rules (verified Dec 2026)".
  Re-check narm.org and info.narm.org before each release.

  How a "when" condition works:
    { role: "primary" }                     -> role must be "primary"
    { setting: ["home", "birth-center"] }   -> setting must be one of these
    { hoursAfterBirth: { over: 12 } }       -> a number above 12
       (also: atMost, under, atLeast)
  Every condition in a "when" must be true for it to match.

  Status words used below:
    "no"    = does not count, and the app says why
    "check" = the app is not sure; the student should check with their preceptor or NARM
*/

const PEP_RULES = {
  version: "2026-12",
  verifiedOn: "December 2026",

  // ---------- Choices shown on the form ----------
  options: {
    role: [
      { value: "observer",  label: "Observer",  hint: "Phase 1: observer, doula, family, friend or beginning student" },
      { value: "assistant", label: "Assistant", hint: "Phase 2: Assistant Under Supervision (AUS)" },
      { value: "primary",   label: "Primary",   hint: "Phase 3 or 4: Primary Under Supervision (PUS)" }
    ],
    // Birth location: where birth was planned, then where it actually happened
    intendedSetting: [
      { value: "home",         label: "Home" },
      { value: "birth-center", label: "Birth center" },
      { value: "hospital",     label: "Hospital", hint: "Also choose this if the client was referred to hospital before labor began" }
    ],
    actualSetting: [
      { value: "home",         label: "Home" },
      { value: "birth-center", label: "Birth center" },
      { value: "hospital",     label: "Hospital" },
      { value: "in-transit",   label: "In transit" },
      { value: "other",        label: "Other", hint: "For example a roadside or another unplanned place" }
    ],
    transferWho: [
      { value: "client", label: "Client" },
      { value: "baby",   label: "Baby" },
      { value: "both",   label: "Both" },
      { value: "none",   label: "No transfer" }
    ],
    transferRole: [
      { value: "did-not-participate", label: "Did not participate" },
      { value: "drove-self",          label: "Drove myself" },
      { value: "rode-along",          label: "Rode along" }
    ],
    setting: [
      { value: "home",         label: "Home" },
      { value: "birth-center", label: "Birth center" },
      { value: "hospital",     label: "Hospital" },
      { value: "in-transit",   label: "In transit" },
      { value: "other",        label: "Other", hint: "For example a car, a roadside or an unplanned place" }
    ],
    outcome: [
      { value: "as-planned",           label: "Born where planned" },
      { value: "intrapartum-transport", label: "Intrapartum transport", hint: "Labor began out of hospital and moved to hospital" },
      { value: "antepartum-referral",  label: "Planned hospital birth after antepartum referral", hint: "Referred before labor began" },
      { value: "born-before-arrival",  label: "Born before arrival", hint: "Baby arrived before the student or midwife got there" },
      { value: "unplanned-location",   label: "Born somewhere other than planned" }
    ],
    caughtBy: [
      { value: "student",   label: "Me" },
      { value: "preceptor", label: "My preceptor" },
      { value: "parent",    label: "A parent" },
      { value: "other",     label: "Someone else" }
    ],
    credentialType: [
      { value: "CPM",   label: "CPM" },
      { value: "CNM",   label: "CNM" },
      { value: "CM",    label: "CM" },
      { value: "other", label: "Other licensed maternity care provider" }
    ],
    // Assistant visits: what she helped with. Fills "Skills demonstrated" on Forms 111a-d when no Form 201
    // groups are linked to that log (Tiney, Dec 8 2026). Values are unique across lists.
    assistTasks: {
      birth: [
        { value: "at-timekeeping",   label: "Assisted with timekeeping" },
        { value: "at-charting",      label: "Assisted with charting" },
        { value: "at-vitals",        label: "Assisted with vitals" },
        { value: "at-setup",         label: "Assisted with set up/clean up" },
        { value: "at-birth",         label: "Assisted with the birth" },
        { value: "at-transition",    label: "Assisted with newborn transition and monitoring" }
      ],
      prenatal: [
        { value: "at-pn-vitals",     label: "Assisted with vitals" },
        { value: "at-pn-urinalysis", label: "Assisted with urinalysis" },
        { value: "at-pn-charting",   label: "Assisted with charting" },
        { value: "at-pn-education",  label: "Assisted with client education" },
        { value: "at-pn-setup",      label: "Assisted with set up/clean up" }
      ],
      "newborn-exam": [
        { value: "at-nb-vitals",     label: "Assisted with newborn vitals" },
        { value: "at-nb-measure",    label: "Assisted with weight and measurements" },
        { value: "at-nb-charting",   label: "Assisted with charting" },
        { value: "at-nb-education",  label: "Assisted with parent education" }
      ],
      postpartum: [
        { value: "at-pp-vitals",     label: "Assisted with vitals" },
        { value: "at-pp-feeding",    label: "Assisted with feeding support" },
        { value: "at-pp-charting",   label: "Assisted with charting" },
        { value: "at-pp-education",  label: "Assisted with client education" },
        { value: "at-pp-setup",      label: "Assisted with set up/clean up" }
      ]
    },
    // Primary visits: key skills she performed. Fills "Skills performed as Primary" on Forms 112a, b and d when no
    // Form 201 groups are linked to that log (Tiney, Dec 8 2026). Values are unique across all task lists.
    primaryTasks: {
      birth: [
        { value: "pt-labor",      label: "Managed labor" },
        { value: "pt-fht",        label: "Monitored baby's heart rate" },
        { value: "pt-catch",      label: "Caught the baby" },
        { value: "pt-placenta",   label: "Delivered the placenta" },
        { value: "pt-perineum",   label: "Assessed and repaired perineum" },
        { value: "pt-immediate",  label: "Immediate postpartum care" },
        { value: "pt-transition", label: "Newborn transition" },
        { value: "pt-charting",   label: "Charting" }
      ],
      prenatal: [
        { value: "pt-pn-intake",    label: "Intake and history (initial visits)" },
        { value: "pt-pn-physical",  label: "Physical exam" },
        { value: "pt-pn-vitals",    label: "Vitals" },
        { value: "pt-pn-fundal",    label: "Fundal height and baby's heart rate" },
        { value: "pt-pn-labs",      label: "Labs" },
        { value: "pt-pn-education", label: "Client education" },
        { value: "pt-pn-charting",  label: "Charting" }
      ],
      "newborn-exam": [
        { value: "pt-nb-exam",      label: "Full newborn exam" },
        { value: "pt-nb-ga",        label: "Gestational age assessment" },
        { value: "pt-nb-measure",   label: "Weight and measurements" },
        { value: "pt-nb-meds",      label: "Newborn medications" },
        { value: "pt-nb-education", label: "Parent education" },
        { value: "pt-nb-charting",  label: "Charting" }
      ],
      postpartum: [
        { value: "pt-pp-exam",      label: "Postpartum exam" },
        { value: "pt-pp-vitals",    label: "Vitals" },
        { value: "pt-pp-fundus",    label: "Fundus and bleeding check" },
        { value: "pt-pp-feeding",   label: "Feeding assessment" },
        { value: "pt-pp-newborn",   label: "Newborn check" },
        { value: "pt-pp-education", label: "Client education" },
        { value: "pt-pp-charting",  label: "Charting" }
      ]
    },
    // Phase 1 births: what she was there as. Fills "Brief description of observer's role" on NARM Form 110 (Tiney, Dec 8 2026)
    observerCapacity: [
      { value: "observer",          label: "Observer" },
      { value: "doula",             label: "Doula" },
      { value: "family",            label: "Family member" },
      { value: "friend",            label: "Friend" },
      { value: "beginning-student", label: "Beginning student" },
      { value: "other",             label: "Other" }
    ],
    // Study or simulation entries date Form 201 items only; they never count toward NARM's birth or visit numbers
    studyType: [
      { value: "study",      label: "Study / discussion" },
      { value: "simulation", label: "Simulation" }
    ],
    prenatalType: [
      { value: "initial", label: "Initial" },
      { value: "routine", label: "Routine" },
      { value: "urgent",  label: "Urgent" }
    ],
    country: [
      { value: "us",        label: "United States" },
      { value: "canada",    label: "Canada" },
      { value: "elsewhere", label: "Somewhere else" }
    ]
  },

  // ---------- Birth outcome, worked out from the location questions ----------
  // The first rule that matches decides the outcome used by the rules below.
  birthOutcome: [
    { when: { bornBeforeArrival: true },     outcome: "born-before-arrival" },
    { when: { gaveBirthWhereIntended: true }, outcome: "as-planned" },
    { when: { intendedSetting: ["home", "birth-center"], actualSetting: ["hospital", "in-transit"] }, outcome: "intrapartum-transport" },
    { when: {},                               outcome: "unplanned-location" }
  ],

  // ---------- Transports ----------
  // Transports count as births. NARM limits how many can go on each phase's birth form (Tiney, Dec 8 2026):
  // Form 111a "No more than four transports allowed on this form"; Form 112a "No more than two of the births attended may be transports".
  transportLimits: {
    assistant: { max: 4, message: "NARM allows no more than 4 transports on Form 111a (Phase 2 births). This one is over the limit, so you may need another Assistant birth in its place." },
    primary:   { max: 2, message: "NARM allows no more than 2 transports among your Phase 3 births (Form 112a). This one is over the limit, so you may need another Primary birth in its place." }
  },

  // ---------- Role changes ----------
  // Applied first. The birth is then counted under the new role.
  reclassify: [
    {
      when: { kind: "birth", role: "primary", caughtBy: "preceptor" },
      newRole: "assistant",
      message: "Your preceptor caught the baby, so NARM counts this as an Assistant (AUS) birth, not a Primary birth."
    }
  ],

  // ---------- Reasons an experience does not count ----------
  exclusions: [
    {
      when: { kind: "postpartum", within24Hours: true },
      status: "no",
      message: "A postpartum visit must be more than 24 hours after birth. The immediate postpartum exam does not count."
    },
    {
      when: { kind: "postpartum", daysAfterBirth: { over: 42 } },   // 6 weeks = 42 days
      status: "no",
      message: "A postpartum visit must be within 6 weeks of birth."
    },
    {
      when: { kind: "birth", role: ["assistant", "primary"], outcome: "unplanned-location" },
      status: "check",
      message: "Not sure: the baby was born somewhere other than planned. Check with your preceptor how this birth counts."
    },
    {
      when: { kind: "newborn-exam", hoursAfterBirth: { over: 12 } },
      status: "no",
      message: "A newborn exam must be a complete exam within 12 hours of birth."
    },
    {
      when: { kind: "postpartum", hoursAfterBirth: { atMost: 24 } },
      status: "no",
      message: "A postpartum visit must be more than 24 hours after birth. The immediate postpartum exam does not count."
    },
    {
      when: { kind: "postpartum", hoursAfterBirth: { over: 1008 } },   // 6 weeks = 1008 hours
      status: "no",
      message: "A postpartum visit must be within 6 weeks of birth."
    },
    {
      when: { clientIsStudentOrPreceptor: true },
      status: "no",
      message: "Births where you or your preceptor is the client do not count."
    },
    {
      when: { country: "elsewhere" },
      status: "no",
      message: "All documented births must be in the US or Canada."
    },
    // Phase 1 (Observer): any setting, any capacity, no supervision. Transports and
    // unusual places count as Phase 1 births (NARM Form 110, June 2025). Location only
    // matters for the 2 planned hospital births and the 5 home births.
    {
      when: { outcome: "born-before-arrival" },
      status: "check",
      message: "Not sure: the baby was born before arrival. Check with your preceptor whether this birth can be documented."
    },
    {
      when: { role: "primary", caughtBy: "other" },
      status: "check",
      message: "Not sure: someone other than you, your preceptor or a parent caught the baby. Check with your preceptor how this birth counts."
    }
  ],

  // ---------- Notes shown with a log that still counts ----------
  notes: [
    {
      when: { kind: "birth", role: "primary", caughtBy: "parent" },
      message: "A parent caught the baby. This still counts as a Primary birth as long as you were responsible for all elements of the delivery. (NARM Application Instructions, June 2025)"
    }
  ],

  // ---------- What a birth can count toward ----------
  requirements: [
    {
      id: "p1-births",
      label: "Phase 1 (Observer) births",
      target: 10,
      when: { kind: "birth", role: "observer" }
    },
    {
      // NARM Form 110 (June 2025): "Two planned hospital births must be documented in Phase 1."
      // Intrapartum transports do not count; antepartum referrals do. (Tiney, Dec 8 2026: follow the form.)
      id: "p1-planned-hospital",
      label: "Planned hospital births",
      target: 2,
      when: { kind: "birth", role: "observer", setting: "hospital", outcome: ["as-planned", "antepartum-referral"] }
    },
    {
      id: "p2-births",
      label: "Phase 2 (Assistant) births",
      target: 20,
      when: { kind: "birth", role: "assistant" }
    },
    {
      id: "p3-births",
      label: "Phase 3 (Primary) births",
      target: 20,
      when: { kind: "birth", role: "primary" }
    },
    {
      // Out-of-hospital (NARM Form 112, June 2025: "in homes or other out-of-hospital settings, not including transports").
      // Tiney, Dec 8 2026: planned at home or a birth center AND born at home, a birth center or another place.
      // Never a planned hospital birth; born in transit is a transport and doesn't count.
      id: "p3-community",
      label: "Phase 3 out-of-hospital births",
      target: 10,
      when: { kind: "birth", role: "primary", intendedSetting: ["home", "birth-center"], setting: ["home", "birth-center", "other"] }
    },
    {
      id: "p3-recent",
      label: "Phase 3 births within 3 years before you submit",
      target: 10,
      when: { kind: "birth", role: "primary" },
      withinYears: 3,   // measured back from the planned Phase 3 submission date (defaults to today)
      note: "Counts only while this birth is within 3 years of the day you submit Phase 3.",
      outsideMessage: "This birth is more than 3 years before your planned Phase 3 submission, so it no longer counts toward the 10 within 3 years. It still counts toward your 20 Primary births."
    },
    {
      id: "home-births",
      label: "Home births (any qualifying role)",
      target: 5,
      when: { kind: "birth", setting: "home" }
    },

    // Phase 2 (Assistant) prenatals, newborn exams and postpartums
    { id: "p2-prenatals",         label: "Phase 2 (Assistant) prenatals",        target: 25, when: { kind: "prenatal", role: "assistant" } },
    { id: "p2-initial-prenatals", label: "Phase 2 initial prenatal exams",       target: 3,  when: { kind: "prenatal", role: "assistant", prenatalType: "initial" } },
    { id: "p2-newborn-exams",     label: "Phase 2 (Assistant) newborn exams",    target: 20, when: { kind: "newborn-exam", role: "assistant" } },
    { id: "p2-postpartums",       label: "Phase 2 (Assistant) postpartum visits", target: 10, when: { kind: "postpartum", role: "assistant" } },

    // Phase 3 (Primary) prenatals, newborn exams and postpartums
    { id: "p3-prenatals",         label: "Phase 3 (Primary) prenatals",          target: 75, when: { kind: "prenatal", role: "primary" } },
    { id: "p3-initial-prenatals", label: "Phase 3 initial prenatal exams",       target: 20, when: { kind: "prenatal", role: "primary", prenatalType: "initial" } },
    { id: "p3-newborn-exams",     label: "Phase 3 (Primary) newborn exams",      target: 20, when: { kind: "newborn-exam", role: "primary" } },
    { id: "p3-postpartums",       label: "Phase 3 (Primary) postpartum exams",   target: 40, when: { kind: "postpartum", role: "primary" } }
  ],

  // ---------- Phase 3 birth sub-requirements that need more than one log ----------
  continuityOfCare: {
    id: "p3-coc",
    label: "Phase 3 births with full Continuity of Care",
    target: 5,
    role: "primary",          // prenatals, birth, newborn exam and postpartums done as Primary, same client code
    minPrenatals: 5,
    minTrimesters: 2,
    trimesterStartWeeks: [0, 14, 28],   // weeks of pregnancy where trimesters 1, 2 and 3 begin
    minWeeksFirstToLast: 12,            // first and last of these prenatals at least 12 weeks of pregnancy apart
    minNewbornExams: 1,
    minPostpartums: 2,
    // NARM Form 200: "Transports are not accepted for Continuity of Care births." (Tiney, Dec 8 2026)
    excludeOutcomes: ["intrapartum-transport"]
  },
  prenatalBeforeLabor: {
    id: "p3-prenatal-before-labor",
    label: "Phase 3 births with at least one prenatal you did as primary before labor",
    // Of the 20 Primary births, 15 must include at least one Primary prenatal before the birth.
    // The 5 Continuity of Care births are part of these 15 (5 COC + 10 more = 15).
    target: 15,
    minPrimaryPrenatals: 1
  },
  // Phase 4: births after the 20 Phase 3 primary births
  // Credentialing → Applying: NARM's entry-level PEP checklist (Application, June 2025, page 13 Step 1 A–I, and page 4
  // item 8a photo ID), plus submitting on Certemy, corrections and the Letter of Completion (Tiney, Dec 9 2026).
  applying: {
    title: "Applying",
    source: "NARM Certification Application, June 2025, pages 4 and 13",
    steps: [
      { id: "generalEd", label: "General education requirements met (high school diploma or GED)" },
      { id: "forms", label: "All Phase 1–3 forms complete and signed", print: true },
      { id: "f201", label: "Form 201 Skills Verification signed by my preceptor(s)" },
      { id: "f206", label: "Form 206 Second Verification of Skills" },
      { id: "cprNrp", label: "Copies of both sides of my CPR and neonatal resuscitation cards" },
      { id: "practiceDocs", label: "Statement from my preceptor(s) that I use Practice Guidelines, an Emergency Care Form, Informed Disclosure and Informed Consent documents" },
      { id: "references", label: "Two reference letters (professional and client), sent straight to NARM by the people writing them" },
      { id: "cultural", label: "Cultural awareness course, within the last 3 years" },
      { id: "photoId", label: "Copy of my photo ID (passport or driver's license)" },
      { id: "submitted", label: "Application submitted on Certemy" },
      { id: "corrections", label: "Corrections", parts: [
        { id: "correctionsRequested", label: "Corrections requested" },
        { id: "correctionsSent", label: "Corrections sent" } ], doneWhen: ["correctionsSent", "letter"] },
      { id: "letter", label: "Letter of Completion of PEP Phases 1–3 received" }
    ]
  },
  // Credentialing → Testing: NARM's Step 2 "Written Examination" (Application, June 2025, page 13) plus the Intent Form
  // and scheduling from page 7 (Tiney, Dec 9 2026).
  testing: {
    title: "Testing",
    source: "NARM Certification Application, June 2025, pages 7 and 13",
    steps: [
      { id: "intentForm", label: "Intent Form received in Certemy", dateNote: "You have one year from this date to schedule the exam (one 6-month extension can be requested)." },
      { id: "testFee", label: "Required forms submitted and test fee paid in Certemy" },
      { id: "letterSent", label: "Letter of Completion of PEP sent to NARM" },
      { id: "scheduled", label: "Exam scheduled", parts: [ { id: "examDate", label: "My exam date", future: true } ], doneWhen: ["examDate"] },
      { id: "taken", label: "Exam taken" },
      { id: "passed", label: "Passed the NARM Exam" }
    ]
  },
  // Credentialing → Phase 4: NARM's Step 3 "Certification" (Application, June 2025, page 13), deadline from page 7 (Tiney, Dec 9 2026).
  phase4Steps: {
    title: "Phase 4",
    source: "NARM Certification Application, June 2025, pages 7 and 13",
    steps: [
      { id: "phase4Submitted", label: "Phase 4 (Form 113) submitted in Certemy", hint: "Due within 6 months of passing the exam (one 6-month extension can be requested)." },
      { id: "outstanding", label: "Any outstanding documents, or updated CPR and neonatal resuscitation cards, submitted" },
      { id: "cpmReceived", label: "CPM certificate received" }
    ]
  },
  // Credentialing → Licensing (Tiney, Dec 9 2026): her own generic steps, for any state. Starts with a yes/no question;
  // No keeps the card grey, Yes shows the steps. The renewal date drives a Home reminder 3 months ahead.
  licensing: {
    title: "Licensing",
    gate: { id: "plan", question: "I plan to get a state license", noText: "Not planning a state license. You can change this anytime." },
    steps: [
      { id: "readLaws", label: "Read my state's midwifery laws and rules" },
      { id: "downloaded", label: "Downloaded the state license application" },
      { id: "gathered", label: "Verified and gathered all needed documents" },
      { id: "sent", label: "Sent the application, paperwork and fee" },
      { id: "licensed", label: "Licensed", parts: [
        { id: "licensedOn", label: "Date licensed" },
        { id: "renewBy", label: "License renewal needed by", future: true } ], doneWhen: ["licensedOn"] }
    ],
    // Home reminder: shows from 3 months before renewBy; swiping hides it for a week; it stays until she records the renewal.
    reminder: { monthsAhead: 3, hideDays: 7 }
  },
  phase4: {
    id: "p4-births",
    label: "Phase 4 (Primary) additional births",
    target: 5,
    afterRequirement: "p3-births",   // Primary births beyond the 20 count here
    // Credentialing on, Apprenticing off: every Primary birth she logs counts as Phase 4 and goes on Form 113,
    // so a student who submitted Phases 1–3 before finding the app can print just Phase 4 (Tiney, Dec 9 2026).
    onlyMode: { role: "primary", dropPrefix: /^Not counted yet: /, note: "Counted as a Phase 4 birth because Apprenticing is off. Turn Apprenticing on in Me to count your births phase by phase." },
    dueMonthsAfterExam: 6,
    extensionMonths: 6
  },

  // Initial prenatal exams: each prenatal is logged as Initial, Routine or Urgent.
  // Only "Initial" counts as an initial exam. A split initial exam is not tracked.

  // ---------- Category order: Assistant work must be complete before Primary work in the same category ----------
  categorySequencing: [
    { kind: "prenatal",     primaryRequires: ["p2-prenatals", "p2-initial-prenatals"],
      message: "Not counted yet: your Assistant prenatals (25, including 3 initial exams) must be complete before Primary prenatals can be documented." },
    { kind: "newborn-exam", primaryRequires: ["p2-newborn-exams"],
      message: "Not counted yet: your 20 Assistant newborn exams must be complete before Primary newborn exams can be documented." },
    { kind: "postpartum",   primaryRequires: ["p2-postpartums"],
      message: "Not counted yet: your 10 Assistant postpartum visits must be complete before Primary postpartum exams can be documented." }
    // Primary prenatals, newborn exams and postpartums may begin before Primary births begin.
  ],

  // ---------- NARM forms the app fills (form generation) ----------
  // Each form version has its own blank copy and its own text positions, in points from the top-left of the page.
  // When NARM revises a form: add the new blank copy and update these positions together.
  // tables: which logs go where. "from" is the requirement a log must count toward to be listed; "exclude" leaves
  // matching logs off (112c lists prenatals that aren't initial exams). 112c and 112e have two sides on one page:
  // rows past rowsPerSide go in rightColumns.
  // The whole form is always included, so she never has to find the blank pages later.
  forms: {
    "110": {
      title: "Form 110", name: "Births as an Observer (Phase 1)", version: "June 2025",
      file: "forms/narm-form110-2025-06.pdf",
      tables: [
        { key: "births", label: "Phase 1 births", from: "p1-births", page: 0, rows: 10,
          firstRowTop: 276.8, rowHeight: 16.32,
          columns: { clientCode: { x: 71, w: 50 }, date: { x: 126, w: 46 }, planned: { x: 177, w: 43 },
                     actual: { x: 225, w: 43 }, role: { x: 273, w: 228 } } }
      ]
      // Page 2 (witnesses) is left blank for her to fill by hand.
    },
    "111": {
      title: "Form 111", name: "Assistant Under Supervision (Phase 2)", version: "June 2025",
      file: "forms/narm-form111-2025-06.pdf",
      tables: [
        { key: "births", label: "Assistant births (111a)", from: "p2-births", page: 1, rows: 20,
          firstRowTop: 258.9, rowHeight: 19.7, maxTransports: 4,
          columns: { clientCode: { x: 85, w: 37 }, initial: { x: 127, w: 28 }, visits: { x: 160, w: 28 },
                     site: { x: 192, w: 29 }, date: { x: 225, w: 29 }, newborn: { x: 258, w: 40 },
                     pp: { x: 303, w: 28 }, transport: { x: 336, w: 34 }, skills: { x: 414, w: 159 } },
          totals: { top: 677.8, columns: ["initial", "visits", "newborn", "pp", "transport"] } },
        { key: "prenatals", label: "Assistant prenatals (111b)", from: "p2-prenatals", page: 2, rows: 25,
          firstRowTop: 278.9, rowHeight: 18.08, minInitial: 3,
          columns: { clientCode: { x: 76, w: 63 }, date: { x: 145, w: 72 }, initial: { x: 223, w: 50 }, skills: { x: 344, w: 211 } } },
        { key: "newborns", label: "Assistant newborn exams (111c)", from: "p2-newborn-exams", page: 3, rows: 20,
          firstRowTop: 292.1, rowHeight: 19.84,
          columns: { clientCode: { x: 94, w: 63 }, date: { x: 163, w: 72 }, skills: { x: 312, w: 261 } } },
        { key: "postpartums", label: "Assistant postpartum exams (111d)", from: "p2-postpartums", page: 4, rows: 10,
          firstRowTop: 276.5, rowHeight: 19.84,
          columns: { clientCode: { x: 76, w: 63 }, date: { x: 145, w: 72 }, skills: { x: 294, w: 261 } } }
      ],
      // Form 111f: each preceptor linked to the picked logs (name, address, phone), one per row.
      preceptorList: { page: 6, rows: 10, firstRowTop: 230.9, rowHeight: 47.2, x: 58, w: 406 },
      // Form 111g is filled in by each preceptor: one blank copy per preceptor.
      perPreceptorPage: 7
      // 111e (her summary and signature) and the instructions page are included blank.
    },
    "112": {
      title: "Form 112", name: "Primary Under Supervision (Phase 3)", version: "June 2025",
      file: "forms/narm-form112-2025-06.pdf",
      tables: [
        { key: "births", label: "Primary births (112a)", from: "p3-births", page: 2, rows: 20,
          firstRowTop: 237.7, rowHeight: 19.84, maxTransports: 2, minOutOfHospital: 10,
          columns: { clientCode: { x: 67, w: 37 }, initial: { x: 109, w: 28 }, visits: { x: 142, w: 28 },
                     site: { x: 174, w: 29 }, date: { x: 207, w: 29 }, newborn: { x: 240, w: 40 },
                     pp: { x: 285, w: 28 }, transport: { x: 318, w: 34 }, skills: { x: 396, w: 159 } },
          totals: { top: 634.5, columns: ["initial", "visits", "newborn", "pp", "transport"] },
          outOfHospital: { x: 505, top: 634.5, w: 50 } },
        { key: "initials", label: "Initial prenatal exams (112b)", from: "p3-initial-prenatals", page: 3, rows: 20,
          firstRowTop: 295.7, rowHeight: 18.8,
          columns: { clientCode: { x: 94, w: 63 }, date: { x: 163, w: 72 }, skills: { x: 312, w: 261 } } },
        { key: "prenatals", label: "Other prenatal exams (112c)", from: "p3-prenatals", exclude: { prenatalType: "initial" }, page: 4, rows: 55,
          firstRowTop: 182.8, rowHeight: 20.25, rowsPerSide: 28,
          columns:      { clientCode: { x: 76, w: 65 },  date: { x: 146, w: 69 } },
          rightColumns: { clientCode: { x: 355, w: 66 }, date: { x: 426, w: 69 } } },
        { key: "newborns", label: "Newborn exams (112d)", from: "p3-newborn-exams", page: 5, rows: 20,
          firstRowTop: 280.1, rowHeight: 21.3,
          columns: { clientCode: { x: 94, w: 63 }, birth: { x: 162, w: 54 }, date: { x: 220, w: 46 },
                     time: { x: 270, w: 46 }, skills: { x: 371, w: 202 } } },
        { key: "postpartums", label: "Postpartum exams (112e)", from: "p3-postpartums", page: 6, rows: 40,
          firstRowTop: 264.8, rowHeight: 24.24, rowsPerSide: 20,
          columns:      { clientCode: { x: 76, w: 65 },  date: { x: 146, w: 69 } },
          rightColumns: { clientCode: { x: 355, w: 66 }, date: { x: 426, w: 69 } } }
      ],
      preceptorList: { page: 8, rows: 10, firstRowTop: 268.1, rowHeight: 47.2, x: 58, w: 406 },
      perPreceptorPage: 9
      // 112f (her summary and signature) and the two instruction pages are included blank.
    },
    "102": {
      title: "Form 102", name: "Total Birth Experience Background", version: "June 2025",
      file: "forms/narm-form102-2025-06.pdf",
      // Every birth she logged, in any role (Tiney, Dec 8 2026: report the whole log, including births greyed out
      // or left off other forms). Role = how it counts (preceptor caught → Assistant). Column = where the baby was born;
      // in transit or "Other" → where it was planned; born outside the US and Canada → Out of Country.
      // "Primary" (not under supervision) is for UK and CNM/CM applicants only: zeros for PEP. Death rows are left
      // blank for her to fill in by hand (the app doesn't ask about deaths).
      summary: {
        page: 0, rowHeight: 23.1, cellWidth: 70,
        births: { rows: { observer: 238.3, assistant: 261.4, primary: 284.5, primaryUK: 307.7 },
                  cols: { home: 194.3, "birth-center": 265.2, hospital: 337.0, abroad: 409.8, total: 483.7 },
                  grandTotal: { x: 483.7, top: 330.8 } },
        transports: { top: 402.6, cols: { observer: 194.3, assistant: 265.2, primary: 337.0, primaryUK: 409.8, total: 483.7 } },
        dates: { fromMonth: { x: 412, top: 177, w: 38 }, fromYear: { x: 495, top: 177, w: 50 },
                 toMonth: { x: 81, top: 190, w: 43 }, toYear: { x: 168, top: 190, w: 44 } }
      },
      tables: []
    },
    "113": {
      title: "Form 113", name: "Additional Births as Primary Under Supervision (Phase 4)", version: "June 2025",
      file: "forms/narm-form113-2025-06.pdf",
      tables: [
        // Phase 4 births are the Primary births after the first 20 (those go on Form 112)
        { key: "births", label: "Phase 4 Primary births (113a)", from: "p3-births", after: 20, page: 1, rows: 5,
          firstRowTop: 265.5, rowHeight: 26.3, maxTransports: 1,
          columns: { clientCode: { x: 85, w: 37 }, initial: { x: 127, w: 28 }, visits: { x: 160, w: 28 },
                     site: { x: 192, w: 29 }, date: { x: 225, w: 29 }, newborn: { x: 258, w: 40 },
                     pp: { x: 303, w: 28 }, transport: { x: 336, w: 34 }, skills: { x: 414, w: 159 } } }
      ],
      preceptorList: { page: 2, rows: 10, firstRowTop: 268.1, rowHeight: 47.2, x: 58, w: 406 },
      perPreceptorPage: 3
      // Her signature on 113a and the instructions page are left as they are.
    },
    "200": {
      title: "Form 200", name: "Continuity of Care", version: "June 2025",
      file: "forms/narm-form200-2025-06.pdf",
      // Page 1: her 5 COC births. Visits counted are the ones she did as Primary for that client
      // (prenatals before the birth; newborn exam and postpartums on or after it).
      tables: [
        { key: "births", label: "Continuity of Care births (page 1)", from: "p3-coc", page: 0, rows: 5, noTransports: true,
          firstRowTop: 330.7, rowHeight: 16.3,
          columns: { clientCode: { x: 92, w: 52 }, visits: { x: 149, w: 41 }, first: { x: 195, w: 50 },
                     last: { x: 250, w: 51 }, site: { x: 306, w: 32 }, date: { x: 343, w: 42 },
                     newborn: { x: 390, w: 45 }, pp: { x: 440, w: 36 } } }
      ],
      preceptorList: { page: 0, rows: 3, firstRowTop: 515, rowHeight: 41.1, x: 80, w: 260 },
      // Pages 2 and 3: the chart details of 2 of those births. Page 3 sits 18pt further right than page 2.
      // Arrival and departure times are left blank (Tiney, Dec 8 2026: they're in the chart, simple to fill in).
      details: {
        label: "Detail pages (pages 2 and 3)", count: 2, pages: [1, 2], x: [165, 183], w: 274,
        rows: { clientCode: [170.6, 22.5],
                prenatals: [[193.1, 31.4], [224.5, 31.4], [255.9, 31.3], [287.2, 31.4], [318.6, 31.3]],
                birth: [412.7, 22.5], site: [435.2, 22.5], tasks: [457.7, 73.3],
                newborn: [593.7, 31.4], pp1: [625.1, 22.5], pp2: [647.6, 22.5] }
      }
    }
  },
  // Blank NARM forms she can print from Progress (Tiney, Dec 8 2026). The app fills these in once the
  // Precepting side is built. The Quarterly Evaluation is printed from each preceptor's page in Me.
  blankForms: [
    { id: "201",  title: "Form 201",  name: "Skills verification (your preceptor initials and dates each item)", file: "forms/narm-form201-2025-06.pdf" },
    { id: "202",  title: "Form 202",  name: "Preceptor verification of skills, knowledge and abilities", file: "forms/narm-form202-2025-06.pdf" },
    { id: "205a", title: "Form 205a", name: "Document verification (your preceptor fills this in)",     file: "forms/narm-form205a-2025-06.pdf" },
    { id: "205b", title: "Form 205b", name: "Document verification (you fill this in)",                 file: "forms/narm-form205b-2025-06.pdf" },
    { id: "206",  title: "Form 206",  name: "Second verification of skills (a second preceptor checks and signs; not one who signed Form 201)", file: "forms/narm-form206-2025-06.pdf" }
  ],
  // Form 700 is how a midwife registers with NARM as a preceptor. Linked on the Add preceptor screen and on her
  // page in Me while her registration isn't confirmed (Tiney, Dec 8 2026). Not part of "Print every form".
  preceptorRegistrationForm: { id: "700", title: "Form 700", name: "NARM's preceptor registration form", file: "forms/narm-form700.pdf" },
  // Form 201 reference copy (Tiney, Dec 8 2026). NARM: "Students should not fill in or pre-populate these dates.
  // Preceptors are required to individually complete all initials and dates." So her dates are printed only on a copy
  // stamped on every page as not for submission, followed by a clean blank Form 201 for the preceptor to fill in by hand.
  // positions: for each dateable item, [page index, box top, box bottom, Knowledge column x] (Skill column is 102pt right).
  form201Reference: {
    file: "forms/narm-form201-2025-06.pdf", positions: "forms/narm-form201-2025-06.positions.json",
    skillOffset: 102, dateSize: 8,
    stamp: "REFERENCE COPY — NOT FOR SUBMISSION",
    stampNote: "Your preceptor must date and initial a blank Form 201 by hand.",
    warning: "NARM's Form 201 instructions say: “Students should not fill in or pre-populate these dates. Preceptors are required to individually complete all initials and dates.” This printout shows where each of your dates goes, as a guide for you and your preceptor. Every page is stamped “Reference copy — not for submission.” A clean blank Form 201 is included at the end for your preceptor to date and initial by hand. Never send the reference copy to NARM."
  },
  // Me → "My NARM application": where she keeps the signed scans she submits to Certemy (Tiney, Dec 9 2026).
  // She chooses: one section at a time (a slot per form) or all at once (one slot for the whole packet).
  applicationUploads: {
    sections: [
      { id: "102",  label: "Form 102: Total birth experience" },
      { id: "110",  label: "Form 110: Phase 1 (Observer)" },
      { id: "111",  label: "Form 111: Phase 2 (Assistant)" },
      { id: "112",  label: "Form 112: Phase 3 (Primary)" },
      { id: "113",  label: "Form 113: Phase 4 (Primary)" },
      { id: "200",  label: "Form 200: Continuity of Care" },
      { id: "201",  label: "Form 201: Skills verification" },
      { id: "202",  label: "Form 202: Preceptor verification" },
      { id: "205a", label: "Form 205a: Document verification (preceptor)" },
      { id: "205b", label: "Form 205b: Document verification (you)" },
      { id: "206", label: "Form 206: Second verification of skills" }
    ],
    all: { id: "packet", label: "My whole signed application" }
  },
  // Reading (Tiney, Dec 9 2026). NARM says an updated exam list for the revised exam outline is at
  // info.narm.org/article/90-exam-updates; update the "narm" marks when that exam takes effect.
  readingLists: {
    // One Midwifery Wisdom library (Tiney, Dec 9 2026): the 113 Masterlist books plus NARM's 11 others = 124.
    // From the "MWC Recommended Reading Masterlist" sheet (title, authors, edition, library topic; topPick = Tiney's top pick, shown as ★ since Dec 10 2026; 5 added that day: Baby Catcher, Listen to Me Good, Ina May's Guide, Reclaiming Childbirth, The Roar Behind the Silence).
    // ★ = Midwifery Wisdom top pick ("topPick": true, 16 books; "mwc" still marks Masterlist books). ● = on NARM's Examination Reference List ("narm": true),
    // info.narm.org/article/66 (updated Oct 28 2026, checked Dec 9 2026). Myles 16th ed. (NARM) and 18th ed. (MWC) count as one book;
    // so do Birth Emergency Skills Training (NARM) and Birth Emergencies for Community Midwives (MWC).
    mwcLibrary: {
      title: "Midwifery Wisdom Library", checkedOn: "2026-12-09",
      // Each book's stage of learning (the Masterlist sheet's Section column). Each section is shown on Progress
      // to one life cycle (Tiney, Dec 9 2026).
      sections: [
        { id: "beginning", name: "Beginning Midwifery", lifeCycle: "exploring" },
        { id: "learning", name: "Learning Midwifery", lifeCycle: ["apprenticing", "credentialing"] },   // Credentialing added by Tiney, Dec 10 2026
        { id: "mastering", name: "Mastering Midwifery", lifeCycle: "practicing" },
        { id: "precepting", name: "Teaching Midwifery", lifeCycle: "precepting" },   // Tiney, Dec 9 2026
        { id: "leading", name: "Leading Midwifery", lifeCycle: "founding" }   // Tiney, Dec 9 2026: no list for Credentialing; "Practicing" renamed Leading (the business stage)
      ],
      books: [
        {"section": "beginning", "title": "Simkin's Labor Progress Handbook: Early Interventions to Prevent and Treat Dystocia", "authors": "Penny Simkin, Lisa Hanson, Ruth Ancheta", "edition": "5th (2024)", "topic": "Labor & Birth Skills"},
        {"section": "beginning", "title": "Birthing from Within: An Extra-Ordinary Guide to Childbirth Preparation", "authors": "Pam England, Rob Horowitz", "edition": "1st", "topic": "Birth Philosophy & Physiologic Birth", "topPick": true},
        {"section": "beginning", "title": "Baby Catcher: Chronicles of a Modern Midwife", "authors": "Peggy Vincent", "edition": "", "topic": "Midwifery Stories & History", "topPick": true},
        {"section": "beginning", "title": "Killing the Black Body: Race, Reproduction, and the Meaning of Liberty", "authors": "Dorothy Roberts", "edition": "", "topic": "Birth Justice & Equity"},
        {"section": "beginning", "title": "Call the Midwife: A True Story of the East End in the 1950s", "authors": "Jennifer Worth", "edition": "", "topic": "Midwifery Stories & History", "topPick": true},
        {"section": "beginning", "title": "Becoming a Student Midwife: The Survival Guide for Passionate Applicants", "authors": "Ellie Durant", "edition": "", "topic": "Becoming a Midwife", "topPick": true},
        {"section": "beginning", "title": "Fundamentals of Midwifery: A Textbook for Students", "authors": "Louise Lewis", "edition": "1st", "topic": "Becoming a Midwife"},
        {"section": "beginning", "title": "Ina May's Guide to Childbirth", "authors": "Ina May Gaskin", "edition": "", "topic": "Birth Philosophy & Physiologic Birth", "topPick": true},
        {"section": "beginning", "title": "Birthsong Midwifery Workbook", "authors": "Daphne Singingtree, Ellen Klowden", "edition": "6th", "topic": "Becoming a Midwife", "alsoIn": ["precepting"]},
        {"section": "beginning", "title": "The First Forty Days: The Essential Art of Nourishing the New Mother", "authors": "Heng Ou, Amely Greeven, Marisa Belger", "edition": "", "topic": "Postpartum & Newborn", "topPick": true},
        {"section": "beginning", "title": "Paths to Becoming a Midwife: Getting an Education", "authors": "Jan Tritten, Kelly Moye", "edition": "", "topic": "Becoming a Midwife"},
        {"section": "beginning", "title": "Birth Matters: A Midwife's Manifesta", "authors": "Ina May Gaskin", "edition": "", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "beginning", "title": "Pushed: The Painful Truth About Childbirth and Modern Maternity Care", "authors": "Jennifer Block", "edition": "", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "beginning", "title": "In Good Hands", "authors": "Darrell Martin, MD", "edition": "2024", "topic": "Midwifery Stories & History"},
        {"section": "beginning", "title": "Motherwit: An Alabama Midwife's Story", "authors": "Onnie Lee Logan, Katherine Clark", "edition": "1989", "topic": "Midwifery Stories & History"},
        {"section": "beginning", "title": "Reproductive Justice: An Introduction", "authors": "Loretta Ross, Rickie Solinger", "edition": "2017", "topic": "Birth Justice & Equity"},
        {"section": "beginning", "title": "Wise Woman Herbal for the Childbearing Year", "authors": "Susun Weed", "edition": "", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "beginning", "title": "Unfit Parent: A Disabled Mother Challenges an Inaccessible World", "authors": "Jessica Slice", "edition": "2025", "topic": "Inclusive Care: LGBTQ+ & Disability"},
        {"section": "learning", "title": "Physical Assessment of the Newborn: A Comprehensive Approach to the Art of Physical Examination", "authors": "Ellen P. Tappero, Mary Ellen Honeyfield", "edition": "6th", "topic": "Postpartum & Newborn"},
        {"section": "learning", "title": "A Pocket Guide to Clinical Midwifery: The Efficient Midwife", "authors": "Lauren A. Dutton, Jessica E. Densmore, Meredith B. Turner", "edition": "2nd", "topic": "Clinical Textbooks & References"},
        {"section": "learning", "title": "Myles Textbook for Midwives", "authors": "Jayne E. Marshall, Maureen D. Raynor", "edition": "18th (2026)", "topic": "Clinical Textbooks & References", "narm": true},
        {"section": "learning", "title": "The Fourth Trimester: A Postpartum Guide to Healing Your Body, Balancing Your Emotions, and Restoring Your Vitality", "authors": "Kimberly Ann Johnson", "edition": "", "topic": "Postpartum & Newborn"},
        {"section": "learning", "title": "Men, Love & Birth", "authors": "Mark Harris", "edition": "", "topic": "Birth Philosophy & Physiologic Birth", "topPick": true},
        {"section": "learning", "title": "Clinical Practice Guidelines for Midwifery & Women's Health", "authors": "Nell L. Tharpe, Laura Manns-James, et al.", "edition": "7th (2026)", "topic": "Clinical Textbooks & References"},
        {"section": "learning", "title": "Before We Are Born: Essentials of Embryology and Birth Defects", "authors": "Keith L. Moore, T.V.N. Persaud, Mark G. Torchia", "edition": "9th", "topic": "Clinical Textbooks & References"},
        {"section": "learning", "title": "Supporting a Physiologic Approach to Pregnancy and Birth: A Practical Guide", "authors": "Melissa D. Avery", "edition": "1st", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "learning", "title": "Empowering Decision-Making in Midwifery: A Global Perspective", "authors": "Elaine Jefford, Julie Jomeen", "edition": "", "topic": "Ethics, Decisions & Communication"},
        {"section": "learning", "title": "Battling Over Birth: Black Women and the Maternal Health Care Crisis", "authors": "Julia Chinyere Oparah, Helen Arega, Dantia Hudson, Linda Jones, Talita Oseguera", "edition": "1st", "topic": "Birth Justice & Equity", "topPick": true},
        {"section": "learning", "title": "The Scientification of Love", "authors": "Michel Odent", "edition": "", "topic": "Birth Philosophy & Physiologic Birth", "topPick": true},
        {"section": "learning", "title": "Birth as an American Rite of Passage", "authors": "Robbie E. Davis-Floyd", "edition": "2nd", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "learning", "title": "Midwifery Continuity of Care", "authors": "Caroline Homer, Pat Brodie, Jane Sandall, Nicky Leap", "edition": "2nd", "topic": "Midwifery Models, Law & Politics"},
        {"section": "learning", "title": "Emergencies Around Childbirth: A Handbook for Midwives", "authors": "Maureen Boyle", "edition": "3rd", "topic": "Emergencies"},
        {"section": "learning", "title": "Group B Strep Explained", "authors": "Sara Wickham", "edition": "", "topic": "Clinical Textbooks & References"},
        {"section": "learning", "title": "Aromatherapy in Midwifery Practice", "authors": "Denise Tiran", "edition": "1st", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "learning", "title": "Bailliere's Midwives' Dictionary", "authors": "Denise Tiran", "edition": "12th", "topic": "Clinical Textbooks & References"},
        {"section": "learning", "title": "Understanding and Teaching Optimal Foetal Positioning", "authors": "Jean Sutton, Pauline Scott", "edition": "", "topic": "Labor & Birth Skills"},
        {"section": "learning", "title": "The Midwife-Mother Relationship", "authors": "Mavis Kirkham", "edition": "", "topic": "Ethics, Decisions & Communication", "topPick": true},
        {"section": "learning", "title": "The Water Birth Book", "authors": "Janet Balaskas, Cathy Meeus", "edition": "", "topic": "Labor & Birth Skills"},
        {"section": "learning", "title": "Optimal Care in Childbirth: The Case for a Physiologic Approach", "authors": "Henci Goer, Amy Romano", "edition": "", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "learning", "title": "Mosby's Pocket Guide to Fetal Monitoring: A Multidisciplinary Approach", "authors": "Lisa A. Miller, David Miller, Rebecca L. Cypher", "edition": "8th", "topic": "Labor & Birth Skills"},
        {"section": "learning", "title": "Top 100 Drugs in Midwifery & Women's Health", "authors": "Heidi Collins Fantasia", "edition": "", "topic": "Clinical Textbooks & References"},
        {"section": "learning", "title": "Managing Childbirth Emergencies in the Community and Low-Tech Settings", "authors": "Karen Bates, Kenda Crozier", "edition": "", "topic": "Emergencies", "topPick": true},
        {"section": "learning", "title": "The Birth Partner: A Complete Guide to Childbirth for Dads, Partners, Doulas, and All Other Labor Companions", "authors": "Penny Simkin, Melissa Cheyney", "edition": "6th (2024)", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "learning", "title": "Babies Are Not Pizzas: They're Born, Not Delivered", "authors": "Rebecca Dekker", "edition": "", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "learning", "title": "Witches, Midwives, and Nurses: A History of Women Healers", "authors": "Barbara Ehrenreich, Deirdre English", "edition": "", "topic": "Midwifery Stories & History"},
        {"section": "learning", "title": "A Book for Midwives: Care for Pregnancy, Birth, and Women's Health", "authors": "Susan Klein, Suellen Miller, Fiona Thomson", "edition": "2026 printing", "topic": "Clinical Textbooks & References"},
        {"section": "learning", "title": "Delivered by Midwives: African American Midwifery in the Twentieth-Century South", "authors": "Jenny M. Luke", "edition": "", "topic": "Midwifery Stories & History"},
        {"section": "learning", "title": "Birth Emergencies for Community Midwives", "authors": "Bonnie Urquhart Gruenberg", "edition": "2nd (2024)", "topic": "Emergencies", "narm": true},
        {"section": "learning", "title": "Pregnant While Black", "authors": "Monique Rainford, MD", "edition": "2023", "topic": "Birth Justice & Equity"},
        {"section": "learning", "title": "Home Birth", "authors": "Anna-Marie Madeley (ed.)", "edition": "1st (2023)", "topic": "Clinical Textbooks & References"},
        {"section": "learning", "title": "Holistic Midwifery: A Comprehensive Textbook for Midwives in Homebirth Practice, Vol. 1: Care During Pregnancy", "authors": "Anne Frye", "edition": "Revised", "topic": "Clinical Textbooks & References", "narm": true},
        {"section": "learning", "title": "Holistic Midwifery: A Comprehensive Textbook for Midwives in Homebirth Practice, Vol. 2: Care of the Mother and Baby from the Onset of Labor Through the First Hours After Birth", "authors": "Anne Frye", "edition": "2nd", "topic": "Clinical Textbooks & References", "narm": true},
        {"section": "learning", "title": "Understanding Diagnostic Tests in the Childbearing Year: A Holistic Approach", "authors": "Anne Frye", "edition": "7th", "topic": "Clinical Textbooks & References", "narm": true},
        {"section": "learning", "title": "Healing Passage: A Midwife's Guide to the Care and Repair of the Tissues Involved in Birth", "authors": "Anne Frye", "edition": "", "topic": "Labor & Birth Skills", "narm": true},
        {"section": "learning", "title": "Listen to Me Good: The Life Story of an Alabama Midwife", "authors": "Margaret Charles Smith, Linda Janet Holmes", "edition": "1996", "topic": "Midwifery Stories & History", "topPick": true},
        {"section": "learning", "title": "La Partera: Story of a Midwife", "authors": "Fran Leeper Buss", "edition": "2001", "topic": "Midwifery Stories & History"},
        {"section": "learning", "title": "Under the Skin: The Hidden Toll of Racism on American Lives and on the Health of Our Nation", "authors": "Linda Villarosa", "edition": "2022", "topic": "Birth Justice & Equity"},
        {"section": "learning", "title": "Breastfeeding and Human Lactation", "authors": "Karen Wambach, Becky Spencer (eds.)", "edition": "7th (2024)", "topic": "Lactation"},
        {"section": "learning", "title": "Supporting Sucking Skills in Breastfeeding Infants", "authors": "Catherine Watson Genna", "edition": "4th", "topic": "Lactation"},
        {"section": "learning", "title": "Lactation for the Rest of Us: A Guide for Queer and Trans Parents and Helpers", "authors": "Jacob Engelsman", "edition": "2025", "topic": "Lactation"},
        {"section": "learning", "title": "What's Right for Me? Making Decisions in Pregnancy and Childbirth", "authors": "Sara Wickham", "edition": "3rd (2022)", "topic": "Ethics, Decisions & Communication"},
        {"section": "learning", "title": "Life After Birth: A Parent's Holistic Guide for Thriving in the Fourth Trimester", "authors": "Diane S. Speier, PhD", "edition": "", "topic": "Postpartum & Newborn"},
        {"section": "learning", "title": "A Guide to Physiological Breech Birth", "authors": "Rixa Freeze, David Hayes, Kristine Lauria", "edition": "2nd (2024)", "topic": "Labor & Birth Skills"},
        {"section": "learning", "title": "The Breech Release: Opening Pathways for Midwifery and Prenatal Bodywork", "authors": "Nicole Morales, LM, CPM, Jamie Mossay, CMT", "edition": "", "topic": "Labor & Birth Skills"},
        {"section": "learning", "title": "The Clinician's Guide to Better Birth after Caesarean", "authors": "Hazel Keedle, PhD", "edition": "2025", "topic": "Labor & Birth Skills"},
        {"section": "learning", "title": "Birthing Your Placenta: The Third Stage of Labour", "authors": "Sara Wickham, Nadine Edwards", "edition": "Revised (2021)", "topic": "Labor & Birth Skills"},
        {"section": "learning", "title": "Real Food for Pregnancy", "authors": "Lily Nichols, RDN, CDE", "edition": "", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "learning", "title": "Real Food for Gestational Diabetes", "authors": "Lily Nichols, RDN, CDE", "edition": "", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "learning", "title": "Real Food for Fertility", "authors": "Lily Nichols, RDN, CDE", "edition": "", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "learning", "title": "Functional Maternity: Using Functional Medicine and Nutrition to Improve Pregnancy and Childbirth Outcomes", "authors": "Sarah Thompson", "edition": "2021", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "learning", "title": "Botanical Medicine for Women's Health", "authors": "Aviva Romm, MD", "edition": "2nd (2017)", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "learning", "title": "The Herbal Doula: Plant Medicine for Fertility, Community Care, and Birthwork", "authors": "Marie White", "edition": "2024", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "learning", "title": "Gynecologic Health Care: With an Introduction to Prenatal and Postpartum Care", "authors": "Kerri Durnell Schuiling, Frances E. Likis", "edition": "4th", "topic": "Clinical Textbooks & References"},
        {"section": "mastering", "title": "When Survivors Give Birth: Understanding and Healing the Effects of Early Sexual Abuse on Childbearing Women", "authors": "Penny Simkin, Phyllis Klaus", "edition": "1st", "topic": "Perinatal Mental Health, Trauma & Loss"},
        {"section": "mastering", "title": "Midwifery Management of Twin Gestations: An Evidence-Based Approach", "authors": "B. Maria Cranford", "edition": "1st", "topic": "Labor & Birth Skills"},
        {"section": "mastering", "title": "Birth Without Fear: The Judgment-Free Guide to Taking Charge of Your Pregnancy, Birth, and Postpartum", "authors": "January Harshe", "edition": "", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "mastering", "title": "Birthing Justice: Black Women, Pregnancy, and Childbirth", "authors": "Julia Oparah, Alicia Bonaparte", "edition": "1st", "topic": "Birth Justice & Equity"},
        {"section": "mastering", "title": "Ancient Map for Modern Birth: Preparation, Passage, and Personal Growth for the Childbearing Year", "authors": "Pam England", "edition": "", "topic": "Birth Philosophy & Physiologic Birth", "topPick": true},
        {"section": "mastering", "title": "Mainstreaming Midwives: The Politics of Change", "authors": "Robbie Davis-Floyd", "edition": "1st", "topic": "Midwifery Models, Law & Politics", "topPick": true},
        {"section": "mastering", "title": "Ghostbelly", "authors": "Elizabeth Heineman", "edition": "", "topic": "Perinatal Mental Health, Trauma & Loss", "topPick": true},
        {"section": "mastering", "title": "Comprehensive Handbook: Obstetrics and Gynecology", "authors": "Thomas Zheng", "edition": "3rd", "topic": "Clinical Textbooks & References", "topPick": true},
        {"section": "mastering", "title": "Empty Cradle, Broken Heart: Surviving the Death of Your Baby", "authors": "Deborah L. Davis", "edition": "", "topic": "Perinatal Mental Health, Trauma & Loss"},
        {"section": "mastering", "title": "Motherhood, Spirituality and Culture", "authors": "Noelia Molina", "edition": "1st", "topic": "Birth Philosophy & Physiologic Birth"},
        {"section": "mastering", "title": "Transformed by Birth: Cultivating Openness, Resilience, and Strength for the Life-Changing Journey from Pregnancy to Parenthood", "authors": "Britta Bushnell", "edition": "", "topic": "Birth Philosophy & Physiologic Birth", "topPick": true},
        {"section": "mastering", "title": "This Isn't What I Expected: Overcoming Postpartum Depression", "authors": "Karen R. Kleiman, Valerie Davis Raskin", "edition": "", "topic": "Perinatal Mental Health, Trauma & Loss"},
        {"section": "mastering", "title": "The Politics of Breastfeeding: When Breasts Are Bad for Business", "authors": "Gabrielle Palmer", "edition": "", "topic": "Lactation"},
        {"section": "mastering", "title": "Mothering the Mother: African American Postpartum Traditions, Recipes and Healing", "authors": "Shafia Monroe", "edition": "2026", "topic": "Postpartum & Newborn"},
        {"section": "mastering", "title": "Birthing Liberation: How Reproductive Justice Can Set Us Free", "authors": "Sabia C. Wade", "edition": "2023", "topic": "Birth Justice & Equity"},
        {"section": "mastering", "title": "Reclaiming Childbirth as a Rite of Passage: Weaving Ancient Wisdom with Modern Knowledge", "authors": "Rachel Reed", "edition": "2021", "topic": "Birth Philosophy & Physiologic Birth", "topPick": true},
        {"section": "mastering", "title": "Reproductive Injustice: Racism, Pregnancy, and Premature Birth", "authors": "Dána-Ain Davis", "edition": "2019", "topic": "Birth Justice & Equity"},
        {"section": "mastering", "title": "Birthing Black Mothers", "authors": "Jennifer C. Nash", "edition": "2021", "topic": "Birth Justice & Equity"},
        {"section": "mastering", "title": "Reproductive Justice: The Politics of Health Care for Native American Women", "authors": "Barbara Gurr", "edition": "2015", "topic": "Birth Justice & Equity"},
        {"section": "mastering", "title": "Indigenous Experiences of Pregnancy and Birth", "authors": "Jaime Cidro, Hannah Tait Neufeld (eds.)", "edition": "2017", "topic": "Birth Justice & Equity"},
        {"section": "mastering", "title": "Patient Citizens, Immigrant Mothers: Mexican Women, Public Prenatal Care, and the Birth-weight Paradox", "authors": "Alyshia Gálvez", "edition": "2012", "topic": "Birth Justice & Equity"},
        {"section": "mastering", "title": "Supporting Queer Birth: A Book for Birth Professionals and Parents", "authors": "AJ Silver", "edition": "2022", "topic": "Inclusive Care: LGBTQ+ & Disability"},
        {"section": "mastering", "title": "Queer Conception: The Complete Fertility Guide for Queer and Trans Parents-to-Be", "authors": "Kristin Liam Kali", "edition": "2022", "topic": "Inclusive Care: LGBTQ+ & Disability"},
        {"section": "mastering", "title": "Dropping the Baby and Other Scary Thoughts: Breaking the Cycle of Unwanted Thoughts in Parenthood", "authors": "Karen Kleiman, Amy Wenzel, Hilary Waller, Abby Adler Mandel", "edition": "2nd (2020)", "topic": "Perinatal Mental Health, Trauma & Loss"},
        {"section": "mastering", "title": "Traumatic Childbirth", "authors": "Cheryl Tatano Beck, Jeanne Watson Driscoll, Sue Watson", "edition": "1st (2013)", "topic": "Perinatal Mental Health, Trauma & Loss"},
        {"section": "mastering", "title": "A Mom Like That: A Memoir of Postpartum Psychosis", "authors": "Aaisha Alvi", "edition": "2024", "topic": "Perinatal Mental Health, Trauma & Loss"},
        {"section": "mastering", "title": "Restorative Midwifery: A Birthworker's Guide to Becoming", "authors": "Nicole Morales, LM, CPM, with Jamie Mossay, Gail Tully, Phoebe Velasquez Islas, Kristine Lauria and others", "edition": "", "topic": "Becoming a Midwife"},
        {"section": "mastering", "title": "The Herbalist's Guide to Pregnancy, Childbirth and Beyond: Herbal Therapeutics for the Childbearing Year", "authors": "Carole Guyett", "edition": "", "topic": "Nutrition, Herbs & Holistic Care"},
        {"section": "mastering", "title": "Neurodivergent and Expecting: An Insider's Guide to Planning, Pregnancy, and Postpartum", "authors": "Katie Rose Pryal, PhD", "edition": "", "topic": "Inclusive Care: LGBTQ+ & Disability"},
        {"section": "leading", "title": "Freestanding Birth Centers: Innovation, Evidence, Optimal Outcomes", "authors": "Linda Cole, Melissa Avery", "edition": "", "topic": "Practice, Business & Wellbeing"},
        {"section": "leading", "title": "The Roar Behind the Silence: Why Kindness, Compassion and Respect Matter in Maternity Care", "authors": "Sheena Byrom, Soo Downe", "edition": "", "topic": "Ethics, Decisions & Communication", "topPick": true},
        {"section": "leading", "title": "Nurse Practitioner's Business Practice and Legal Guide", "authors": "Carolyn Buppert", "edition": "6th", "topic": "Practice, Business & Wellbeing"},
        {"section": "leading", "title": "Medical Bondage: Race, Gender, and the Origins of American Gynecology", "authors": "Deirdre Cooper Owens", "edition": "", "topic": "Birth Justice & Equity", "topPick": true},
        {"section": "leading", "title": "Birthing Outside the System: The Canary in the Coal Mine", "authors": "Hannah Dahlen, Bashi Kumar-Hazard, Virginia Schmied", "edition": "", "topic": "Midwifery Models, Law & Politics", "topPick": true},
        {"section": "leading", "title": "An Administrative Manual for Midwifery Practices", "authors": "Joan Slager", "edition": "4th", "topic": "Practice, Business & Wellbeing"},
        {"section": "leading", "title": "Flourish", "authors": "Kate Greenstock", "edition": "2023", "topic": "Practice, Business & Wellbeing"},
        {"section": "leading", "title": "Birthing a Movement: Midwives, Law, and the Politics of Reproductive Care", "authors": "Renée Ann Cramer", "edition": "2021", "topic": "Midwifery Models, Law & Politics"},
        {"section": "leading", "title": "Birth Justice: From Obstetric Violence to Abolitionist Care", "authors": "Amsterdam University Press (essay collection)", "edition": "2025", "topic": "Birth Justice & Equity"},
        {"section": "leading", "title": "Communication in Midwifery: Theory and Practice", "authors": "Tania Staras", "edition": "2023", "topic": "Ethics, Decisions & Communication"},
        {"section": "leading", "title": "Professional Ethics in Midwifery Practice", "authors": "Illysa R. Foster, Jon Lasser", "edition": "1st", "topic": "Ethics, Decisions & Communication", "narm": true},
        // NARM exam list books that aren't in the Masterlist (Tiney, Dec 9 2026)
        {"section": "learning", "title": "Anatomy & Physiology for Midwives", "authors": "Jane Coad", "edition": "3rd ed., Churchill Livingstone, 2011", "topic": "Clinical Textbooks & References", "mwc": false, "narm": true},
        {"section": "learning", "title": "Heart and Hands: A Midwife's Guide to Pregnancy and Birth", "authors": "Elizabeth Davis", "edition": "5th ed., Ten Speed Press, 2012", "topic": "Clinical Textbooks & References", "mwc": false, "narm": true},
        {"section": "learning", "title": "Spiritual Midwifery", "authors": "Ina May Gaskin", "edition": "4th ed., The Book Publishing Company, 2002", "topic": "Birth Philosophy & Physiologic Birth", "mwc": false, "narm": true},
        {"section": "learning", "title": "Human Labor and Birth", "authors": "Oxorn and Foote", "edition": "6th ed., McGraw Hill, 2013", "topic": "Labor & Birth Skills", "mwc": false, "narm": true},
        {"section": "learning", "title": "Williams Obstetrics", "authors": "", "edition": "23rd ed., McGraw Hill, 2014", "topic": "Clinical Textbooks & References", "mwc": false, "narm": true},
        {"section": "learning", "title": "Breastfeeding Answers Made Simple", "authors": "Nancy Mohrbacher", "edition": "Hale Publishing, 2010", "topic": "Lactation", "mwc": false, "narm": true},
        {"section": "learning", "title": "A Midwife's Handbook", "authors": "Constance Sinclair", "edition": "Saunders, 2004", "topic": "Clinical Textbooks & References", "mwc": false, "narm": true},
        {"section": "learning", "title": "Care of the Well Newborn", "authors": "BJ Snell, Sandra Gardner", "edition": "Jones and Bartlett, 2017", "topic": "Postpartum & Newborn", "mwc": false, "narm": true},
        {"section": "learning", "title": "Varney's Midwifery", "authors": "Helen Varney", "edition": "5th ed., Jones and Bartlett, 2014", "topic": "Clinical Textbooks & References", "mwc": false, "narm": true},
        {"section": "learning", "title": "Practical Skills Guide for Midwifery", "authors": "Pam Weaver, Sharon Evans", "edition": "5th ed., Morningstar Publishing, 2012", "topic": "Clinical Textbooks & References", "mwc": false, "narm": true, "alsoIn": ["precepting"]},
        {"section": "learning", "title": "Neonatal Resuscitation Textbook", "authors": "American Academy of Pediatrics", "edition": "7th ed., 2016", "topic": "Emergencies", "mwc": false, "narm": true},
        // Precepting list (Tiney, Dec 9 2026): few books exist for midwifery preceptors, so nursing texts fill in for now.
        {"section": "precepting", "title": "Global Midwifery Mentorship: Building Capacity Through Connection", "authors": "Elaine Jefford, Lyn Ebert (eds.)", "edition": "1st, Routledge", "topic": "Precepting & Teaching"},
        {"section": "precepting", "title": "Enabling Learning in Nursing and Midwifery Practice: A Guide for Mentors", "authors": "Sue West, Tim Clark, Melanie Jasper (eds.)", "edition": "Wiley, 2008", "topic": "Precepting & Teaching"},
        {"section": "precepting", "title": "Mastering Precepting: A Nurse's Handbook for Success", "authors": "Beth Tamplet Ulrich", "edition": "3rd, Sigma, 2023", "topic": "Precepting & Teaching"},
        {"section": "precepting", "title": "The Nurse Preceptor Toolkit", "authors": "Beth Heuer, Cynthia A. Danford", "edition": "1st, Elsevier, 2024", "topic": "Precepting & Teaching"},
        {"section": "precepting", "title": "Clinical Teaching Strategies in Nursing", "authors": "Marilyn H. Oermann, et al.", "edition": "6th, Springer, 2023", "topic": "Precepting & Teaching"}
      ]
    }
  },
  // ---------- High school diploma or equivalent (NARM: clinicals count only after it) ----------
  // Asked when she starts a log under Apprenticing, until she answers Yes. "No" lets her log, with a note,
  // and asks again next time (Tiney, Dec 9 2026). Rare: young or non-graduate students.
  highSchool: {
    question: "Have you graduated from high school (or higher), or completed your GED?",
    yes: "Yes",
    no: "No",
    noNote: "It's a requirement to log numbers for NARM.",
    continueLabel: "Continue to log"
  },
  // ---------- Exploring: "My path" on Progress (wording approved by Tiney, Dec 9 2026; docs/exploring-copy.md) ----------
  myPath: {
    mapUrl: "https://www.midwiferywisdomcollective.com/consult-with-augustine/cpm-licensing-map",   // MWC's CPM licensing map (Tiney, Dec 12 2026)
    // Last drop-down in My midwifery pathway (Log): the one pathway she has chosen. Next steps show in
    // Progress → Decisions made. Next-step wording drafted by Claude, edited and approved by Tiney (Dec 9 2026).
    chosen: {
      question: "I have chosen",
      none: "No pathway chosen yet. Choose yours in Log.",
      seeProgress: "Your next steps are in Progress, under Decisions made.",
      nextSteps: {
        pep: [
          "Read NARM's requirements for the PEP route on narm.org.",
          "Take a doula training or other childbirth education training.",
          "Start Phase 1: attend 10 births in any role, such as observer or doula.",
          "Turn on Apprenticing in Me to log every birth and visit as it happens.",
          "Take CPR and neonatal resuscitation courses with a hands-on component.",
          "Find a NARM Registered Preceptor, put your work agreement in writing, and start the assisting phase while you do your self study here in this app."
        ],
        meac: [
          "Find MEAC-accredited schools on MEAC's website and add them to School comparisons.",
          "Check that your state accepts a MEAC school education for licensing.",
          "Ask each school how it helps you find a preceptor for your clinical training.",
          "Check costs, financial aid and application deadlines, then apply."
        ],
        cnm: [
          "Become a registered nurse: earn a nursing degree and pass the NCLEX-RN exam.",
          "Get nursing experience; labor and delivery work helps.",
          "Find ACME-accredited graduate midwifery programs and add them to School comparisons.",
          "After graduating, pass the AMCB national exam to become a CNM.",
          "Check how your state licenses CNMs."
        ],
        cm: [
          "Check that your state licenses Certified Midwives: only a few do.",
          "Earn a bachelor's degree in any subject and take the science courses programs require.",
          "Find ACME-accredited graduate programs that accept non-nurses and add them to School comparisons.",
          "After graduating, pass the AMCB national exam to become a CM."
        ],
        nd: [
          "Check that your state licenses naturopathic doctors and lets them practice midwifery.",
          "Earn a bachelor's degree and take the science courses naturopathic schools require.",
          "Find accredited naturopathic medical schools and add them to School comparisons.",
          "Pass the naturopathic licensing exams (NPLEX) and complete extra midwifery training, often by apprenticeship like the PEP process."
        ]
      }
    },
    // Fifth drop-down: life readiness (wording approved by Tiney, Dec 9 2026).
    readiness: {
      question: "Is my life ready for midwifery?",
      intro: "Births don't keep office hours. Think through what you'll need in place.",
      answers: ["Ready", "Working on it", "Not yet"],
      items: [
        { id: "childcare", label: "Childcare I can call on day or night, at short notice" },
        { id: "support", label: "Support from my family or partner for long, unpredictable hours" },
        { id: "work", label: "Work that can be rescheduled when I'm on call for a birth" },
        { id: "money", label: "Money to cover training and time away from paid work" },
        { id: "transport", label: "Reliable transportation to get to births quickly" },
        { id: "phone", label: "A cell phone with good service, so I can be on call everywhere I go" },
        { id: "away", label: "The ability to be gone for 1 to 3 days at a time for births" },
        { id: "rest", label: "A plan for my own rest and self-care" }
      ]
    },
    // Fourth drop-down: MWC's Skool community (Tiney, Dec 9 2026). Wording approved by Tiney.
    community: {
      question: "Join the Midwifery Wisdom community",
      text: "Meet other student midwives, ask questions and learn together in Midwifery Wisdom's Skool community.",
      url: "https://www.skool.com/midwiferywisdom/about",
      linkLabel: "Visit the Midwifery Wisdom Skool community ›",
      joinedLabel: "I joined"
    },   // MWC's clickable state-law map: link pending from Tiney's design team
    setting: {
      question: "Where do you envision catching babies?",
      options: [
        { id: "community", label: "Home or birth center (community birth)",
          text: "Most community midwives in the US are Certified Professional Midwives (CPMs). There are two main routes to the CPM: an apprenticeship with a qualified preceptor (NARM's PEP route), or a MEAC-accredited midwifery school. Many states also license CPMs. CNMs can attend births in any setting; how independently they practice depends on the state. A small number of states also license naturopathic midwives: naturopathic doctors who've completed extra midwifery training." },
        { id: "hospital", label: "Hospital",
          text: "Hospital midwives are almost always Certified Nurse-Midwives (CNMs). That means becoming a nurse first, then finishing an accredited graduate midwifery program. A few states also license Certified Midwives (CMs), who take the same graduate program without the nursing degree." },
        { id: "both", label: "Both",
          text: "The CNM gives you the widest choice, because CNMs can work in hospitals, birth centers and homes. Some midwives start as CPMs in community birth and add a nursing or graduate degree later." }
      ],
      note: "Every state's laws are different. Check what's legal where you plan to practice."
    },
    state: {
      question: "Where do you plan to practice?",
      intro: "Every state sets its own rules for midwives. Before you choose a path, check what's legal in [state]:",
      checks: [
        ["CPMs", "are they legal, licensed, or not allowed?"],
        ["Licenses", "does the state have its own midwifery license, with extra requirements beyond the national credential?"],
        ["CNMs", "can they practice on their own, or do they need a physician's oversight?"],
        ["Naturopathic midwives", "are they licensed?"]
      ],
      link: "See what's legal in [state] on the Midwifery Wisdom map ›",
      note: "Laws change. Check with your state's licensing board before you commit to a path.",
      states: ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","District of Columbia","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"]
    },
    learning: {
      question: "How do you learn best?",
      intro: "Tick everything that sounds like you.",
      styles: [
        { id: "handsOn", label: "I learn best hands-on, by doing", short: "hands-on" },
        { id: "mentor", label: "I want one mentor who teaches me one-on-one", short: "one mentor" },
        { id: "ownPace", label: "I'm self-motivated and like to set my own pace", short: "own pace" },
        { id: "flexible", label: "I need a flexible schedule around work or family", short: "flexible" },
        { id: "curriculum", label: "I like a set curriculum with clear deadlines", short: "curriculum" },
        { id: "classmates", label: "I learn well with classmates and a teacher", short: "classmates" },
        { id: "degree", label: "I want a college degree", short: "degree" },
        { id: "exams", label: "I do well with lectures, textbooks and exams", short: "lectures and exams" }
      ],
      resultsTitle: "Paths that may fit you",
      paths: [
        { id: "pep", short: "Apprenticeship (PEP)", title: "Apprenticeship (NARM's PEP route to the CPM)", matches: ["handsOn", "mentor", "ownPace", "flexible"],
          text: "You learn at births alongside a qualified preceptor, at her pace and yours, and study on your own. It fits hands-on, self-directed learners who need flexibility. You'll need to find a preceptor." },
        { id: "meac", short: "Midwifery school (MEAC)", title: "Midwifery school (MEAC-accredited, to the CPM)", matches: ["curriculum", "classmates", "degree", "flexible"], matchNote: { flexible: "flexible (online schools)" },
          text: "A set program with classes, deadlines and teachers, online or in person. You still complete a clinical apprenticeship with a preceptor, so you get both structured study and hands-on training. It's very thorough, but costs a lot more than NARM's PEP route. Some schools give a degree. Some states require a MEAC-accredited education to be licensed, so check your state." },
        { id: "cnm", short: "Nursing to CNM", title: "Nursing, then graduate midwifery (to the CNM)", matches: ["degree", "curriculum", "exams", "classmates"],
          text: "The most structured path, and the most expensive. Usually you get a nursing degree, work as a nurse, then finish a graduate midwifery program. A few schools offer an accelerated program that combines nursing and midwifery in one. It fits learners who want a degree and do well with structure, classrooms and exams." },
        { id: "cm", short: "Graduate midwifery to CM", title: "Graduate midwifery without nursing (to the CM)", matches: ["degree", "curriculum", "exams", "classmates"],
          text: "A few schools offer a graduate midwifery program for people who aren't nurses. These programs are accredited by ACME, the accreditor linked to ACNM. Graduates sit the same national exam as CNMs and earn the Certified Midwife (CM) credential. CMs are licensed in only a few states, so check your state." },
        { id: "nd", short: "Naturopathic midwife", title: "Naturopathic medicine, then midwifery (naturopathic midwife)", matches: ["degree", "curriculum", "exams", "classmates"],
          text: "First you become a naturopathic doctor (ND), through a four-year graduate program at an accredited naturopathic medical school. Then you complete extra midwifery training. It's long, academic and costly, and it blends midwifery with naturopathic medicine. Only a small number of states license naturopathic midwives, so check your state." }
      ],
      note: "Your learning style is one piece of the decision, along with where you want to practice and what's legal in your state."
    }
  },
  // ---------- Bedside Tools → Due date calculator (Tiney, Dec 10 2026) ----------
  // ADVISORY ONLY: shows every method's due date side by side with the evidence and takes no stance. The midwife
  // decides the due date and records it in her own charting. Nothing typed here is saved unless she taps "Log this".
  // APGAR score (Tiney, Dec 10 2026): a quick reference while charting after the birth, not for diagnosis.
  // Columns 1, 5 and 10 minutes, always shown. Nothing is saved. Criteria: Apgar (1953), as in AAP/ACOG Committee Opinion 644 (2015).
  apgar: {
    source: ["Apgar V. A proposal for a new method of evaluation of the newborn infant. Curr Res Anesth Analg 1953;32(4):260–267. (Original score.)", "American Academy of Pediatrics and American College of Obstetricians and Gynecologists. The Apgar Score. Pediatrics 2015;136(4):819–822."],   // journal sources added Dec 11 2026 (Tiney's sources rule)
    title: "APGAR score",
    intro: "Tap the rating for each sign at 1, 5 and 10 minutes. The totals add up below. Nothing is saved.",
    minutes: [1, 5, 10],
    signs: [
      { id: "appearance", name: "Appearance (color)", ratings: ["Blue or pale all over", "Body pink, hands and feet blue", "Pink all over"] },
      { id: "pulse", name: "Pulse (heart rate)", ratings: ["Absent", "Below 100", "100 or more"] },
      { id: "grimace", name: "Grimace (reflex irritability)", ratings: ["No response to stimulation", "Grimace", "Cry, cough, sneeze or pulls away"] },
      { id: "activity", name: "Activity (muscle tone)", ratings: ["Limp", "Some flexion", "Active motion"] },
      { id: "respiration", name: "Respiration (breathing effort)", ratings: ["Absent", "Slow, irregular, weak cry", "Good, strong cry"] }
    ]
  },

  // LATCH breastfeeding score (Tiney, Dec 10 2026): same layout as APGAR, one column for one feeding. Reference only, nothing saved.
  // Criteria: Jensen, Wallace & Kelsay (1994), JOGNN 23(1):27-32, in plain, gender-neutral words ("client" for the nursing parent).
  latch: {
    source: ["Jensen D, Wallace S, Kelsay P. LATCH: a breastfeeding charting system and documentation tool. J Obstet Gynecol Neonatal Nurs 1994;23(1):27–32."],   // journal sources added Dec 11 2026 (Tiney's sources rule)
    title: "LATCH score",
    intro: "Tap the rating for each sign for one feeding. The total adds up below. Nothing is saved.",
    columns: [{ id: "score", label: "Score" }],
    signs: [
      { id: "latch", name: "L: Latch", ratings: ["Too sleepy or reluctant; no latch", "Repeated attempts; holds nipple in mouth; needs stimulating to suck", "Grasps breast; tongue down; lips flanged; rhythmic sucking"] },
      { id: "audible", name: "A: Audible swallowing", ratings: ["None", "A few, with stimulation", "Spontaneous and intermittent (under 24 hours old) or spontaneous and frequent (over 24 hours old)"] },
      { id: "type", name: "T: Type of nipple", ratings: ["Inverted", "Flat", "Everted (after stimulation)"] },
      { id: "comfort", name: "C: Comfort (breast and nipple)", ratings: ["Engorged; cracked, bleeding, large blisters or bruises; severe discomfort", "Filling; reddened, small blisters or bruises; mild to moderate discomfort", "Soft; not tender"] },
      { id: "hold", name: "H: Hold (positioning)", ratings: ["Full assist: the helper holds the baby at the breast", "Minimal assist: pillows or support; taught on one side, the client does the other; helper starts, then the client takes over", "No assist: the client positions and holds the baby"] }
    ]
  },

  // Silverman-Andersen score (Tiney, Dec 11 2026): newborn breathing effort, 5 signs scored 0-2, total 0-10 (higher = more distress).
  // Silverman WA, Andersen DH. Pediatrics 1956;17(1):1-10. Three checks to see the trend; bands approved by Tiney (no action wording).
  silverman: {
    title: "Silverman-Andersen score",
    intro: "Rates the baby's breathing effort. Tap the rating for each sign at each check; higher scores mean more distress. Nothing is saved.",
    columns: [{ id: "c1", label: "1st check" }, { id: "c2", label: "2nd check" }, { id: "c3", label: "3rd check" }],
    signs: [
      { id: "upper", name: "Upper chest movement", desc: "Watch the chest and belly together as the baby breathes in.",
        ratings: ["Synchronized: chest and belly rise together", "Lag: the chest lags behind the belly on breathing in", "See-saw: the chest sinks as the belly rises"] },
      { id: "lower", name: "Lower chest retractions", desc: "The skin between the lower ribs pulling in with each breath.",
        ratings: ["None", "Just visible", "Marked"] },
      { id: "xiphoid", name: "Xiphoid retraction", desc: "The bottom tip of the breastbone pulling in with each breath.",
        ratings: ["None", "Just visible", "Marked"] },
      { id: "nares", name: "Nasal flaring", desc: "The nostrils widening with each breath.",
        ratings: ["None", "Minimal", "Marked"] },
      { id: "grunt", name: "Expiratory grunt", desc: "A grunting sound as the baby breathes out.",
        ratings: ["None", "Heard only with a stethoscope", "Heard without a stethoscope"] }
    ],
    bands: [
      { min: 0, max: 0, title: "No respiratory distress", text: "" },
      { min: 1, max: 3, title: "Mild respiratory distress", text: "" },
      { min: 4, max: 6, title: "Moderate respiratory distress", text: "" },
      { min: 7, max: 10, title: "Severe respiratory distress (impending respiratory failure)", text: "" }
    ],
    source: [   // newer evidence added by Tiney, Dec 11 2026
      "Silverman WA, Andersen DH. Pediatrics 1956;17(1):1–10. (Original scale.)",
      "Hedstrom AB, et al. Performance of the Silverman Andersen Respiratory Severity Score in predicting PCO2 and respiratory support in newborns. J Perinatol 2018;38(5):505–511.",
      "Silverman-Andersen vs. Downes scores for predicting respiratory failure in full-term neonates. Chin J Contemp Pediatr 2022. doi:10.7499/j.issn.1008-8830.2110023"
    ]
  },

  // New Ballard Score (Tiney, Dec 11 2026). The -1 and -2 ratings (added in 1991 for babies under 26 weeks) are left out: midwives don't catch very premature babies (Tiney). Grid, angles and wording from Ballard et al., J Pediatr 1991;119(3):417-423, Fig. 1.
  // Neuromuscular drawings are original (app.js ballardSvg), not copied from the article. Total -10..50 -> weeks = 24 + total x 0.4
  // (the article's maturity rating: -10 = 20 weeks ... 50 = 44 weeks, 2 weeks per 5 points). Nothing saved.
  ballard: {
    "title": "Ballard score",
    "intro": "Estimates gestational age from 6 neuromuscular and 6 physical signs. Tap the picture or description that matches for each sign. Nothing is saved.",
    "neuro": [
      {
        "id": "posture",
        "name": "Posture",
        "how": "Baby quiet, lying on the back. Watch the arms and legs.",
        "options": [
          {
            "score": 0,
            "label": "Arms and legs straight"
          },
          {
            "score": 1,
            "label": "Hips and knees slightly bent"
          },
          {
            "score": 2,
            "label": "Legs bent more, arms straight"
          },
          {
            "score": 3,
            "label": "Arms slightly bent; legs bent and out to the sides"
          },
          {
            "score": 4,
            "label": "Arms and legs fully bent"
          }
        ]
      },
      {
        "id": "square",
        "name": "Square window (wrist)",
        "how": "Bend the hand toward the forearm. Note the angle between the palm side of the hand and the forearm.",
        "options": [
          {
            "score": 0,
            "label": "90°"
          },
          {
            "score": 1,
            "label": "60°"
          },
          {
            "score": 2,
            "label": "45°"
          },
          {
            "score": 3,
            "label": "30°"
          },
          {
            "score": 4,
            "label": "0°"
          }
        ]
      },
      {
        "id": "recoil",
        "name": "Arm recoil",
        "how": "Fold the arms for 5 seconds, pull them straight, then let go. Note the angle the elbows spring back to.",
        "options": [
          {
            "score": 0,
            "label": "180°"
          },
          {
            "score": 1,
            "label": "140–180°"
          },
          {
            "score": 2,
            "label": "110–140°"
          },
          {
            "score": 3,
            "label": "90–110°"
          },
          {
            "score": 4,
            "label": "Under 90°"
          }
        ]
      },
      {
        "id": "popliteal",
        "name": "Popliteal angle",
        "how": "Hold the thigh against the belly, then straighten the lower leg. Note the angle behind the knee.",
        "options": [
          {
            "score": 0,
            "label": "160°"
          },
          {
            "score": 1,
            "label": "140°"
          },
          {
            "score": 2,
            "label": "120°"
          },
          {
            "score": 3,
            "label": "100°"
          },
          {
            "score": 4,
            "label": "90°"
          },
          {
            "score": 5,
            "label": "Under 90°"
          }
        ]
      },
      {
        "id": "scarf",
        "name": "Scarf sign",
        "how": "Draw one hand across the chest toward the opposite shoulder. Note where the elbow lands against the midline.",
        "options": [
          {
            "score": 0,
            "label": "Elbow past the opposite armpit line"
          },
          {
            "score": 1,
            "label": "Elbow between the midline and the opposite armpit line"
          },
          {
            "score": 2,
            "label": "Elbow at the midline"
          },
          {
            "score": 3,
            "label": "Elbow short of the midline"
          },
          {
            "score": 4,
            "label": "Elbow stays on its own side"
          }
        ]
      },
      {
        "id": "heel",
        "name": "Heel to ear",
        "how": "Draw the foot toward the ear on the same side without forcing. Note how close it gets and how straight the knee stays.",
        "options": [
          {
            "score": 0,
            "label": "Heel near the ear, leg nearly straight"
          },
          {
            "score": 1,
            "label": "Knee starts to bend"
          },
          {
            "score": 2,
            "label": "Knee bent more, foot further from the head"
          },
          {
            "score": 3,
            "label": "Knee bent, foot well short of the head"
          },
          {
            "score": 4,
            "label": "Knee bent to about 90°, foot far from the head"
          }
        ]
      }
    ],
    "physical": [
      {
        "id": "skin", "how": "Look at the skin on the chest, belly and limbs in good light. Note its color and thickness, whether veins show through, and any peeling or cracking. Peeling and cracking often show first at the wrists and ankles.",
        "name": "Skin",
        "options": [
          {
            "score": 0,
            "label": "Gelatinous, red, translucent"
          },
          {
            "score": 1,
            "label": "Smooth pink, visible veins"
          },
          {
            "score": 2,
            "label": "Superficial peeling and/or rash, few veins"
          },
          {
            "score": 3,
            "label": "Cracking, pale areas, rare veins"
          },
          {
            "score": 4,
            "label": "Parchment, deep cracking, no vessels"
          },
          {
            "score": 5,
            "label": "Leathery, cracked, wrinkled"
          }
        ]
      },
      {
        "id": "lanugo", "how": "Look at the fine, soft hair on the baby's back and shoulders. Note how much there is, and whether it's thinning or has bald patches.",
        "name": "Lanugo",
        "options": [
          {
            "score": 0,
            "label": "Sparse"
          },
          {
            "score": 1,
            "label": "Abundant"
          },
          {
            "score": 2,
            "label": "Thinning"
          },
          {
            "score": 3,
            "label": "Bald areas"
          },
          {
            "score": 4,
            "label": "Mostly bald"
          }
        ]
      },
      {
        "id": "plantar", "how": "Hold the foot gently so the sole isn't stretched. Note how far the creases reach from the toes toward the heel.",
        "name": "Plantar surface",
        "options": [
          {
            "score": 0,
            "label": "Over 50 mm, no crease"
          },
          {
            "score": 1,
            "label": "Faint red marks"
          },
          {
            "score": 2,
            "label": "Anterior transverse crease only"
          },
          {
            "score": 3,
            "label": "Creases on the front two-thirds"
          },
          {
            "score": 4,
            "label": "Creases over the entire sole"
          }
        ]
      },
      {
        "id": "breast", "how": "Look at the areola: is it flat, stippled or raised? Then gently feel the breast bud between thumb and finger and estimate its size in millimeters.",
        "name": "Breast",
        "options": [
          {
            "score": 0,
            "label": "Barely perceptible"
          },
          {
            "score": 1,
            "label": "Flat areola, no bud"
          },
          {
            "score": 2,
            "label": "Stippled areola, 1–2 mm bud"
          },
          {
            "score": 3,
            "label": "Raised areola, 3–4 mm bud"
          },
          {
            "score": 4,
            "label": "Full areola, 5–10 mm bud"
          }
        ]
      },
      {
        "id": "eye", "how": "Look at how curved the outer ear (pinna) is. Then fold the top of the ear forward and let go. Note how firm it feels and how fast it springs back.",
        "name": "Eye/ear",
        "options": [
          {
            "score": 0,
            "label": "Lids open; pinna flat, stays folded"
          },
          {
            "score": 1,
            "label": "Slightly curved pinna; soft, slow recoil"
          },
          {
            "score": 2,
            "label": "Well-curved pinna; soft but ready recoil"
          },
          {
            "score": 3,
            "label": "Formed and firm, instant recoil"
          },
          {
            "score": 4,
            "label": "Thick cartilage, ear stiff"
          }
        ]
      }
    ],
    "genitals": {
      "name": "Genitals",
      "types": [
        {
          "id": "scrotal", "how": "Feel for the testes and note how far down they are. Look at whether the scrotum has any ridges (rugae).",
          "label": "Scrotum and testes",
          "options": [
            {
              "score": 0,
              "label": "Scrotum empty, faint rugae"
            },
            {
              "score": 1,
              "label": "Testes in upper canal, rare rugae"
            },
            {
              "score": 2,
              "label": "Testes descending, few rugae"
            },
            {
              "score": 3,
              "label": "Testes down, good rugae"
            },
            {
              "score": 4,
              "label": "Testes pendulous, deep rugae"
            }
          ]
        },
        {
          "id": "labial", "how": "With the hips gently apart, note how much the labia majora cover the clitoris and labia minora.",
          "label": "Labia and clitoris",
          "options": [
            {
              "score": 0,
              "label": "Prominent clitoris, small labia minora"
            },
            {
              "score": 1,
              "label": "Prominent clitoris, enlarging minora"
            },
            {
              "score": 2,
              "label": "Majora and minora equally prominent"
            },
            {
              "score": 3,
              "label": "Majora large, minora small"
            },
            {
              "score": 4,
              "label": "Majora cover clitoris and minora"
            }
          ]
        }
      ]
    },
    "accuracyNote": "In the original study the New Ballard Score was within 2 weeks of dates for most babies.",
    "source": [
      "Ballard JL, Khoury JC, Wedig K, Wang L, Eilers-Walsman BL, Lipp R. New Ballard Score, expanded to include extremely premature infants. J Pediatr 1991;119(3):417–423."
    ]
  },

  // Bishop score (Tiney, Dec 10 2026): same layout as LATCH, plus the common modified-Bishop adjustments and what the total means.
  // Criteria: Bishop (1964). Bands approved by Tiney: 0-6 Unfavorable, 7 Borderline, 8 or more Favorable (on the adjusted total).
  bishop: {
    source: ["Bishop EH. Pelvic scoring for elective induction. Obstet Gynecol 1964;24:266–268."],   // journal sources added Dec 11 2026 (Tiney's sources rule)
    title: "Bishop score",
    intro: "Tap the rating for each sign, then tick any adjustments. The total and what it means show below. Nothing is saved.",
    columns: [{ id: "score", label: "Score" }],
    signs: [
      { id: "dilation", name: "Dilation", ratings: ["Closed", "1–2 cm", "3–4 cm", "5 cm or more"] },
      { id: "effacement", name: "Effacement", ratings: ["0–30%", "40–50%", "60–70%", "80% or more"] },
      { id: "station", name: "Station", ratings: ["−3", "−2", "−1 or 0", "+1 or +2"] },
      { id: "consistency", name: "Consistency", ratings: ["Firm", "Medium", "Soft"] },
      { id: "position", name: "Position", ratings: ["Posterior", "Mid", "Anterior"] }
    ],
    adjustments: [
      { id: "preeclampsia", label: "Preeclampsia", points: 1 },
      { id: "vaginalBirths", label: "Previous vaginal births (+1 each)", points: 1, count: true },
      { id: "postdates", label: "Post-dates", points: -1 },
      { id: "firstBaby", label: "Primip or non-labor VBAC", points: -1 },
      { id: "prom", label: "Rupture of membranes before labor", points: -1 }
    ],
    bands: [
      { min: -99, max: 6, title: "Unfavorable.", text: "The cervix isn't ready yet. Cervical ripening is often considered before induction." },
      { min: 7, max: 7, title: "Borderline.", text: "" },
      { min: 8, max: 99, title: "Favorable.", text: "The cervix is ready. Spontaneous labor or cervical ripening is likely to go well." }
    ]
  },

  // Newborn weight loss % (Tiney, Dec 10 2026): birth weight and today's weight in lb + oz or grams (switch). Nothing saved.
  // Bands approved by Tiney from AAP / Academy of Breastfeeding Medicine guidance.
  weightLoss: {
    source: ["Kellams A, et al. ABM Clinical Protocol #3: Supplementary Feedings in the Healthy Term Breastfed Neonate, Revised 2017. Breastfeed Med 2017;12(4):188–198.", "Flaherman VJ, et al. Early weight loss nomograms for exclusively breastfed newborns. Pediatrics 2015;135(1):e16–e23."],   // journal sources added Dec 11 2026 (Tiney's sources rule)
    title: "Newborn weight loss %",
    intro: "Enter the birth weight and today's weight. Nothing is saved.",
    gramsPerOunce: 28.349523125,
    bands: [
      { min: 0, max: 7, maxExclusive: true, title: "Under 7%:", text: "within the expected range." },
      { min: 7, max: 10, title: "7–10%:", text: "evaluate feeding." },
      { min: 10, max: 100, minExclusive: true, title: "More than 10%:", text: "needs prompt evaluation of feeding and the baby." }
    ]
  },

  // Newborn Intake & Growth Graph (Tiney, Dec 12 2026). Normal breast milk intake for a healthy, exclusively breastfed
  // term baby's age and weight, first 8 weeks. Growth is checked on Newt (link out; its curves are not recreated).
  // Ranges: mean ± 2 SD (Tiney chose the wider range), pooled from Yeung 2020 Appendix B (exclusively breastfed term infants,
  // studies with more than 1 infant), mL per kg per day. First 4 days also show ABM Protocol #3 Table 2 (per feed).
  intake: {
    title: "Newborn Intake & Growth Graph",
    intro: "Normal breast milk intake for a healthy, exclusively breastfed baby, by age and weight, for the first 8 weeks. Nothing is saved.",
    mlPerOz: 29.5735,
    gramsPerOunce: 28.349523125,
    maxDay: 56,
    // day ranges (day 1 = first 24 hours); mL per kg per day
    bands: [
      { from: 1, to: 1, label: "Day 1", mean: 7, lo: 0, hi: 24 },
      { from: 2, to: 2, label: "Day 2", mean: 26, lo: 0, hi: 69 },
      { from: 3, to: 3, label: "Day 3", mean: 69, lo: 0, hi: 142 },
      { from: 4, to: 4, label: "Day 4", mean: 109, lo: 31, hi: 188 },
      { from: 5, to: 5, label: "Day 5", mean: 126, lo: 42, hi: 210 },
      { from: 6, to: 7, label: "Days 6–7", mean: 139, lo: 65, hi: 212 },
      { from: 8, to: 14, label: "Week 2", mean: 157, lo: 89, hi: 224 },
      { from: 15, to: 28, label: "Weeks 3–4", mean: 167, lo: 107, hi: 227 },
      { from: 29, to: 42, label: "Weeks 5–6", mean: 154, lo: 93, hi: 214 },
      { from: 43, to: 56, label: "Weeks 7–8", mean: 138, lo: 93, hi: 183 }
    ],
    // ABM Protocol #3 (2017) Table 2: average reported colostrum intakes, mL per feed
    abm: [
      { hours: 24, label: "First 24 hours", lo: 2, hi: 10 },
      { hours: 48, label: "24–48 hours", lo: 5, hi: 15 },
      { hours: 72, label: "48–72 hours", lo: 15, hi: 30 },
      { hours: 96, label: "72–96 hours", lo: 30, hi: 60 }
    ],
    feeds: [5, 20],   // slider ends (Tiney, Dec 12 2026)
    note: "These amounts come from healthy, exclusively breastfed babies. Feeding should follow the baby's cues, and weight gain is what shows a baby is getting enough.",
    kentNote: "From about day 11, milk supply usually reaches at least 440 mL a day, the lower limit of normal for established lactation (Kent, Gardner & Geddes 2016).",
    newtUrl: "https://newbornweight.org",
    newtLabel: "Check weight on Newt, the free Newborn Weight Tool ›",
    ownership: "© 2026 Augustine Colebrook. This tool's design and content are proprietary. It applies published, evidence-based methods (see sources below).",   // just above the sources, Tiney Dec 12 2026
    source: [
      { text: "Kellams A, et al. ABM Clinical Protocol #3: Supplementary Feedings in the Healthy Term Breastfed Neonate, Revised 2017. Breastfeed Med 2017;12(4):188–198.", doi: "10.1089/bfm.2017.29038.ajk" },
      { text: "Yeung CHT, Fong S, Malik PRV, Edginton AN. Quantifying breast milk intake by term and preterm infants for input into paediatric physiologically based pharmacokinetic models. Matern Child Nutr 2020;16(2):e12938.", doi: "10.1111/mcn.12938" },
      { text: "Kent JC, Gardner H, Geddes DT. Breastmilk production in the first 4 weeks after birth of term infants. Nutrients 2016;8(12):756.", doi: "10.3390/nu8120756" }
    ]
  },

  // CCHD pulse oximetry screening (Tiney, Dec 10 2026), following the AAP 2025 clinical report (Pediatrics 155(1):e2024069667),
  // as summarized on state algorithm cards (e.g. Texas DSHS). Nothing saved.
  cchd: {
    title: "CCHD screening",
    intro: "Pulse oximetry screening for critical congenital heart disease. Nothing is saved.",
    minHours: 24,
    placement: [
      "Right hand (palm or wrist): pre-ductal.",
      "Either foot (sole): post-ductal.",
      "The baby should be calm, warm and on room air.",
      "Wait for a steady waveform and a stable number, then enter the reading that shows most often."
    ],
    failAtOrBelow: 89,      // first screen: 89% or less in either is a fail, no repeat
    passAtOrAbove: 95,      // both 95% or more
    maxDifference: 3,       // and 3% or less apart
    results: {
      pass: { title: "Pass.", text: "Screening is complete." },
      repeat: { title: "Repeat in 1 hour.", text: "Enter the repeat readings below." },
      fail: { title: "Fail.", text: "Refer for immediate clinical assessment." }
    },
    linkLabel: "AAP clinical report. Newborn Screening for Critical Congenital Heart Disease: A New Algorithm and Other Updated Recommendations. Pediatrics 2025;155(1):e2024069667 ›",
    linkUrl: "https://doi.org/10.1542/peds.2024-069667"   // journal DOI, checked live Dec 11 2026
  },

  // Newborn jaundice assessment (Tiney, Dec 11 2026). Screening only for healthy term babies (37+ weeks): monitor or refer.
  // Referral threshold = AAP 2022 phototherapy threshold for infants with no neurotoxicity risk factor other than gestational age
  // (Kemper et al., Pediatrics 2022;150(3):e2022058859, Supplemental Table 1). Monitor intervals follow AAP Figure 7.
  // All wording approved by Tiney. Nothing saved.
  jaundice: {
    title: "Newborn jaundice assessment",
    intro: "For healthy babies born at 37 weeks or later. Nothing is saved.",
    riskTitle: "Risk factors",
    risks: [
      "Born before 40 weeks (risk goes up with each week earlier)",
      "Parent or sibling who needed phototherapy or an exchange transfusion",
      "Family history or ancestry of inherited red blood cell disorders, including G6PD deficiency",
      "Exclusive breastfeeding with low intake",
      "Scalp hematoma or significant bruising",
      "Down syndrome"
    ],
    visualTitle: "Visual Assessment",
    visual: [
      "Look at the baby for jaundice at every visit, in good daylight.",
      "Looking can't tell you the number. Visual guesses have been off by as much as 13 to 15 points compared with the lab.",
      "What looking can tell you: if the baby isn't yellow at all, a bilirubin of 12 or higher is very unlikely.",
      "Any yellow in the first 24 hours needs a bilirubin test as soon as possible.",
      "Skin tone keeps visual assessment from being standardized. Jaundice is harder to see on darker skin, so it's easy to underestimate.",
      "Skin meters (transcutaneous bilirubin, TcB) are a screen only: they show which babies need a blood draw. They don't replace the lab result."
    ],
    maxHours: 336,   // 14 days
    // Referral threshold in mg/dL by completed hour of age: index 0 = hour 1. Past the end, the last value holds.
    lines: {
      "37": [7.4,7.6,7.8,8,8.2,8.4,8.6,8.8,9,9.2,9.4,9.6,9.8,9.9,10.1,10.3,10.5,10.7,10.8,11,11.2,11.4,11.5,11.7,11.9,12.1,12.2,12.4,12.5,12.7,12.9,13,13.2,13.3,13.5,13.6,13.8,13.9,14.1,14.2,14.4,14.5,14.7,14.8,15,15.1,15.2,15.4,15.5,15.6,15.8,15.9,16,16.1,16.3,16.4,16.5,16.6,16.7,16.9,17,17.1,17.2,17.3,17.4,17.5,17.6,17.7,17.8,17.9,18,18.1,18.2,18.3,18.4,18.5,18.6,18.7,18.8,18.9,19,19,19.1,19.2,19.3,19.4,19.4,19.5,19.6,19.7,19.7,19.8,19.9,19.9,20,20,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.1,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.2,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.3,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.4,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.5,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.6,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.7,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1],
      "38": [7.9,8.1,8.3,8.5,8.7,8.9,9.1,9.3,9.5,9.7,9.9,10.1,10.3,10.5,10.7,10.8,11,11.2,11.4,11.6,11.7,11.9,12.1,12.3,12.4,12.6,12.8,12.9,13.1,13.3,13.4,13.6,13.8,13.9,14.1,14.2,14.4,14.5,14.7,14.8,15,15.1,15.3,15.4,15.6,15.7,15.8,16,16.1,16.2,16.4,16.5,16.6,16.8,16.9,17,17.1,17.3,17.4,17.5,17.6,17.7,17.8,17.9,18.1,18.2,18.3,18.4,18.5,18.6,18.7,18.8,18.9,19,19.1,19.2,19.3,19.4,19.5,19.5,19.6,19.7,19.8,19.9,20,20,20.1,20.2,20.3,20.3,20.4,20.5,20.6,20.6,20.7,20.7,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.8,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,20.9,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.1,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.2,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.3,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.4,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8],
      "39": [8.4,8.6,8.8,9,9.3,9.5,9.7,9.9,10,10.2,10.4,10.6,10.8,11,11.2,11.4,11.6,11.8,11.9,12.1,12.3,12.5,12.7,12.8,13,13.2,13.3,13.5,13.7,13.8,14,14.2,14.3,14.5,14.7,14.8,15,15.1,15.3,15.4,15.6,15.7,15.9,16,16.2,16.3,16.4,16.6,16.7,16.8,17,17.1,17.2,17.4,17.5,17.6,17.8,17.9,18,18.1,18.2,18.4,18.5,18.6,18.7,18.8,18.9,19,19.1,19.2,19.3,19.5,19.6,19.7,19.7,19.8,19.9,20,20.1,20.2,20.3,20.4,20.5,20.6,20.6,20.7,20.8,20.9,21,21,21.1,21.2,21.3,21.3,21.4,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.5,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.6,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.7,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8],
      "40": [8.9,9.1,9.3,9.6,9.8,10,10.2,10.4,10.5,10.7,10.9,11.1,11.3,11.5,11.7,11.9,12.1,12.2,12.4,12.6,12.8,13,13.1,13.3,13.5,13.6,13.8,14,14.1,14.3,14.5,14.6,14.8,15,15.1,15.3,15.4,15.6,15.7,15.9,16,16.2,16.3,16.4,16.6,16.7,16.9,17,17.1,17.3,17.4,17.5,17.7,17.8,17.9,18,18.2,18.3,18.4,18.5,18.6,18.8,18.9,19,19.1,19.2,19.3,19.4,19.6,19.7,19.7,19.8,19.9,20,20.1,20.2,20.3,20.4,20.5,20.6,20.7,20.7,20.8,20.9,21,21.1,21.1,21.2,21.3,21.4,21.4,21.5,21.6,21.6,21.7,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8,21.8]
    },
    results: {
      refer: { title: "At or above the referral threshold.", text: "Refer to a pediatrician." },
      close: { title: "Close to the referral threshold.", text: "Consider phototherapy. Refer to a pediatrician, or monitor closely:",
               under24: "Under 24 hours old: recheck bilirubin in 4–8 hours.", over24: "24 hours or older: recheck bilirubin in 4–24 hours." },
      m2: { title: "Monitor:", text: "recheck in 4–24 hours." },
      m35: { title: "Monitor:", text: "recheck in 1–2 days." },
      m55: { title: "Monitor:", under72: "recheck within 2 days.", over72: "use clinical judgment." },
      m7: { title: "Monitor:", under72: "recheck within 3 days.", over72: "use clinical judgment." }
    },
    linkLabel: "AAP 2022 hyperbilirubinemia guideline (Kemper et al., Pediatrics 2022;150(3):e2022058859) ›",
    linkUrl: "https://doi.org/10.1542/peds.2022-058859"
  },

  // Preeclampsia check (Tiney, Dec 10 2026): does the client meet ACOG's criteria now (ACOG Practice Bulletin 222, 2020)?
  // Result wording, including what to do next, approved by Tiney. Nothing saved.
  preeclampsia: {
    title: "Preeclampsia screening",   // renamed by Tiney, Dec 10 2026
    intro: "Enter the readings, urine protein and any symptoms or labs to see whether ACOG's criteria are met. Nothing is saved.",
    high: { sys: 140, dia: 90 }, severe: { sys: 160, dia: 110 }, fromWeeks: 20,
    proteinuria: [
      { id: "dip", label: "Dipstick 2+ or more (if other tests aren't available)" },
      { id: "pcr", label: "Protein/creatinine ratio 0.3 or more" },
      { id: "u24", label: "24-hour urine 300 mg or more" }
    ],
    severeFeatures: [
      { id: "plt", label: "Platelets under 100,000" },
      { id: "liver", label: "Liver enzymes twice normal, or severe persistent right upper or epigastric pain" },
      { id: "cr", label: "Creatinine over 1.1 mg/dL, or doubled" },
      { id: "edema", label: "Pulmonary edema" },
      { id: "headache", label: "New headache not relieved by medication" },
      { id: "vision", label: "Visual disturbances" }
    ],
    results: {
      none: { title: "No hypertension.", text: "BP under 140/90. Continue routine care. Recheck if symptoms appear.", cls: "pass" },
      recheck: { title: "High reading, not yet confirmed.", text: "Recheck to confirm: in 4 hours for 140–159/90–109, or within 15 minutes for 160/110 or higher.", cls: "repeat" },
      early: { title: "Before 20 weeks.", text: "High BP before 20 weeks points to chronic hypertension. Consult with a physician.", cls: "repeat" },
      gh: { title: "Gestational hypertension.", text: "Consult with a physician. Increase monitoring of BP, symptoms and labs.", cls: "repeat" },
      pe: { title: "Preeclampsia without severe features.", text: "Consult with a physician promptly. Plan care and the timing of birth together. Care may need to transfer.", cls: "fail" },
      peSevere: { title: "Preeclampsia with severe features.", text: "Urgent. Transfer to hospital care now.", cls: "fail" }
    },
    linkLabel: "ACOG Practice Bulletin No. 222: Gestational Hypertension and Preeclampsia. Obstet Gynecol 2020;135(6):e237–e260 ›",
    linkUrl: "https://doi.org/10.1097/AOG.0000000000003891"   // journal DOI, checked live Dec 11 2026
  },

  // Calculated blood loss from a postpartum hematocrit (Tiney, Dec 10 2026): Stafford et al., Am J Obstet Gynecol 2008;199:519.e1-7.
  // Blood volume = 0.75 × (height in × 50 + weight lb × 25); loss = volume × (Hct before − Hct after) / Hct before. Nothing saved.
  bloodLoss: {
    title: "Calculated blood loss",
    intro: "This tool calculates the probable total blood loss from the change in hematocrit from the third trimester to day 1 postpartum. Nothing is saved.",   // wording by Tiney, Dec 11 2026
    timingNote: "The postpartum draw is most accurate 24–48 hours after birth. Hemoglobin and hematocrit fall fastest in the first 6–12 hours, so an earlier draw can underestimate the loss.",
    pphMl: 1000,
    pph: "In the PPH range: 1,000 mL or more (ACOG definition).",
    belowPph: "Below the PPH range (under 1,000 mL).",
    source: "Stafford I, et al. Visually estimated and calculated blood loss in vaginal and cesarean delivery. Am J Obstet Gynecol 2008;199:519.e1-7."
  },

  // Hemorrhage risk (Tiney, Dec 11 2026), from her MWC "PPH Lab: Total Blood Volume Worksheet".
  // Total blood volume at term = weight in kg × 100 (kg = lb ÷ 2.2). Two lines only: 20% transfer (Tiney's recommendation)
  // and 30% transfusion (global practice standard). The tolerance list is informative only, not tied to the numbers. Nothing saved.
  hemorrhage: {
    source: ["Kennedy A, Haynes SL, Shelton CL. Maternal body weight and estimated circulating blood volume: a review and practical nonlinear approach. Br J Anaesth 2022;129(5):716–725."],   // journal sources added Dec 11 2026 (Tiney's sources rule)
    title: "Hemorrhage risk",
    ownership: "© 2026 Augustine Colebrook. This tool's design and content are proprietary. It applies published, evidence-based methods (see sources below).",   // just above the sources, Tiney Dec 12 2026
    intro: "Know the client's numbers before the birth. Nothing is saved.",
    mlPerKg: 100,
    lbPerKg: 2.2,
    transferPct: 20,
    transfusionPct: 30,
    transferLabel: "20% transfer threshold",
    transfusionLabel: "30% transfusion threshold",
    toleranceTitle: "What lowers tolerance",
    toleranceIntro: "These can lower a client's tolerance for blood loss and may be a reason to transfer earlier.",
    tolerance: [
      "Low starting H/H",
      "Low ferritin or high ESR",
      "History of hemorrhage",
      "Iron infusion during this pregnancy",
      "Clotting disorder (Factor V, von Willebrand, beta thalassemia)",
      "Higher BMI (the formula overestimates blood volume, so real thresholds are lower than the math)",
      "Multiples (twins or more)",
      "More than 30 minutes from a hospital"
    ]
  },

  // Contraction timer (Tiney, Dec 10 2026): for the midwife at a birth. Times only, kept on the phone until Clear
  // (an exception to "nothing saved", so a locked phone or reload doesn't lose them). Averages over the last 5 and the last hour.
  contractions: {
    title: "Contraction timer",
    intro: "Tap Start when a contraction begins and Stop when it ends. Frequency is start to start. Times stay on this phone until you tap Clear.",
    lastN: 5,
    lastMinutes: 60
  },

  // Labor progress (Tiney, Dec 11 2026). For community midwives, one labor at a time, kept on the phone until Clear.
  // Community-birth summary first (MANA Stats / AABC), then the partogram, then the chosen guide's reading.
  // Four guides, switchable anytime; none uses Friedman's 1 cm/hour line. Informative, not prescriptive.
  // Guide documents that aren't books or journals (Queensland, Victoria, WA, NICE) are named without links (Tiney's exception).
  labor: {
    title: "Labor progress",
    ownership: "© 2026 Augustine Colebrook. This tool's design and content are proprietary. It applies published, evidence-based methods (see sources below).",   // just above the sources, Tiney Dec 12 2026
    intro: "Plot checks as you go, or enter them afterward. Kept on this phone until you tap Clear.",
    guides: {
      who: { name: "WHO / FIGO", active: 5, method: "percm", limits: { 5: 6, 6: 5, 7: 3, 8: 2.5, 9: 2 },
        about: "WHO 2018 and the WHO Labour Care Guide 2020; endorsed by FIGO in 2025. Active labor from 5 cm. Slow progress = staying at one centimeter longer than its time limit (5 cm: 6 h, 6 cm: 5 h, 7 cm: 3 h, 8 cm: 2.5 h, 9 cm: 2 h).",
        second: { clock: "full", first: 3, later: 2 } },
      acog: { name: "ACOG", active: 6, method: "stall", stallHours: 4,
        about: "ACOG Clinical Practice Guideline No. 8 (2024). Active labor from 6 cm. Arrest = no change for 4 hours at 6 cm or more, with ruptured membranes and adequate contractions (or 6 hours with inadequate contractions despite oxytocin). Slow but steady progress is not arrest.",
        second: { clock: "push", first: 3, later: 2, note: "ACOG individualizes: longer can be fine when parent and baby are well and the baby keeps descending." } },
      aus: { name: "Australia / NZ", active: 5, method: "rate", cm: 2, hours: 4, recheck: true,
        about: "Australian state guidelines (Safer Care Victoria 2019; WA, KEMH; Queensland) and New Zealand's Referral Guidelines (Ministry of Health, 2023). Active labour from 5 cm (Queensland uses 6 cm). Slow progress = less than 2 cm in 4 hours (NZ states this for primips). WA: if delay is suspected, check again in 2 hours; less than 1 cm in 2 hours = delay.",
        second: { clock: "push", first: 2, later: 1, note: "Victoria: up to 1 hour of passive descent may come first. Queensland: second stage up to 3 hours in total (primip) or 2 hours (multips). NZ: more than 2 hours of active pushing with no progress (primip) or 1 hour (multips) is a reason to consult." } },
      uk: { name: "UK / Canada", active: 4, method: "rate", cm: 2, hours: 4, recheck: true,
        about: "NICE NG235 (UK, 2023) and SOGC (Canada, 2016). Established labour from 4 cm. Slow progress = less than 2 cm in 4 hours (SOGC: at least 0.5 cm an hour is normal). NICE: if delay is suspected, check again in 2 hours; less than 1 cm in 2 hours = delay.",
        second: { clock: "push", first: 2, later: 1, note: "NICE: birth would be expected within 3 hours of active pushing for a primip, 2 hours for multips." } }
    },
    // Community-birth markers, shown whatever guide is chosen.
    mana: { first: [ { hours: 20.9, text: "Past about 21 hours for a primip (the 90th percentile in MANA Stats community births). First stages this long had a higher risk of maternal infection. Postpartum hemorrhage and fetal or newborn death were not more common." },
                     { hours: 24, text: "Past 24 hours for a primip. In MANA Stats community births, first stages this long had a higher risk of maternal infection and more NICU admission. Postpartum hemorrhage and fetal or newborn death were not more common." } ],
            later: [ { hours: 12, text: "Past 12 hours for a multip (the 95th percentile in MANA Stats community births). First stages this long had a higher risk of maternal infection. Postpartum hemorrhage and fetal or newborn death were not more common." } ] },
    aabc: { first: 3, later: 2, text: "In US birth centers (AABC registry), transfers of parents and newborns after the birth became more common as the second stage went past this." },
    spinningUrl: "https://www.spinningbabies.com/pregnancy-birth/techniques/",   // Tiney's teaching-resource exception to the sources rule (Dec 11 2026)
    spinningLabel: "Spinning Babies: techniques ›",
    positions: ["OA", "LOA", "LOT", "LOP", "OP", "ROP", "ROT", "ROA"],
    disclaimers: [
      "This tool is intended for low-risk, term, spontaneous labor in community-based midwifery care.",
      "The guides differ. Choose the one that fits where you practice; you can switch anytime.",
      "This tool is for teaching and reference only. The midwife's own interpretation is required, and all clinical decisions are the midwife's responsibility."
    ],
    // Sources (Tiney, Dec 15 2026): short lines on the page in alphabetical order (no drop-down); journal articles link to their DOI
    // (all checked live). Guideline documents are named without links (Tiney's exception).
    source: [
      { text: "Malvasi A et al., 2022. Diagnostics.", doi: "10.3390/diagnostics12122998" },
      { text: "Neal JL et al., 2010. J Midwifery Womens Health.", doi: "10.1016/j.jmwh.2009.08.004" },
      { text: "Niemczyk NA, Ren D, Stapleton SR, 2022. BMC Pregnancy Childbirth.", doi: "10.1186/s12884-022-04421-8" },
      { text: "Oladapo OT et al., 2018. PLoS Med.", doi: "10.1371/journal.pmed.1002492" },
      { text: "Tilden EL et al. (MANA Stats), 2026. JAMA Netw Open.", doi: "10.1001/jamanetworkopen.2026.48148" },
      { text: "Zhang J et al., 2010. Obstet Gynecol.", doi: "10.1097/AOG.0b013e3181fdef6e" }
    ],
    // Guidelines under their own heading (Tiney, Dec 15 2026): same format for each, Organization, year. Title. Journal.
    // Those published in a journal link to their DOI (checked live). KEMH year checked on its PDF Dec 15 2026 (version 2, approved Apr 2025). Queensland Normal birth: last amended July 2023, review Dec 2027 (Tiney read it on the QCG page, Dec 15 2026).
    guidelines: [
      { text: "American College of Obstetricians and Gynecologists (ACOG), 2024. First and second stage labor management (Clinical Practice Guideline No. 8). Obstet Gynecol.", doi: "10.1097/AOG.0000000000005447" },
      { text: "International Federation of Gynecology and Obstetrics (FIGO), 2025. Position statement on the use of the WHO labor care guide versus the partograph. Int J Gynaecol Obstet.", doi: "10.1002/ijgo.70151" },
      { text: "King Edward Memorial Hospital (Western Australia), 2025. Labour: first stage and management of delay." },
      { text: "National Institute for Health and Care Excellence (NICE), 2023. Intrapartum care (NG235)." },
      { text: "New Zealand Ministry of Health, 2023. Guidelines for Consultation with Obstetric and Related Medical Services (Referral Guidelines)." },
      { text: "Queensland Clinical Guidelines, 2023. Normal birth." },
      { text: "Safer Care Victoria, 2019. Active first stage of labour; Second stage of labour." },
      { text: "Society of Obstetricians and Gynaecologists of Canada (SOGC), 2016. Management of spontaneous labour at term in healthy women (Guideline No. 336). J Obstet Gynaecol Can.", doi: "10.1016/j.jogc.2016.04.093" },
      { text: "World Health Organization (WHO), 2018. Intrapartum care for a positive childbirth experience." }
    ]
  },

  // Fetal heart tone baseline finder (Tiney, Dec 11 2026). Built from her FHT course (Step by Step, three buckets).
  // Beep every 5 s for 10 min; the midwife taps the doppler number on a 5-beat pad (85-180). Nothing is saved.
  // Baseline shows once 24 taps in a row (2 min, no blanks) all sit within 15 of their own average (NICHD: 2 min of
  // baseline in a 10-min window). It keeps averaging in-range taps only: any tap outside the range doesn't count (Tiney).
  // At 10 min on the clock: fewer than 24 usable taps = invalid. Range shading = baseline +/-15.
  // The tool never labels accelerations, decelerations or categories: it draws, the midwife interprets.
  fht: {
    title: "FHT Baseline Finder",   // renamed by Tiney, Dec 11 2026
    intro: "A 10-minute listen to find the baseline. Nothing is saved.",
    minutes: 10, everySec: 5, low: 85, high: 180, step: 5, minRun: 24, range: 15,
    // End-of-listen report (Tiney, Dec 11 2026): 3+ counts in a row outside the range = a change. Peak of a contraction
    // = the middle of start and over. Lowest point within 15 s of the peak = early; more than 15 s after = late;
    // before that, or no contraction around it = variable. 2 min or longer = prolonged. 30+ below baseline = severe.
    changeCounts: 3, peakWindowSec: 15, prolongedSec: 120, severeBy: 30,
    disclaimerTitle: "Please read",
    disclaimers: [
      "This does not replace a nonstress test (NST) or electronic fetal monitoring (CTG).",
      "It is meant for low-risk clients in a midwifery continuity-of-care model.",
      "Have your doppler serviced every year. Your own auscultation should confirm the doppler's readout.",
      "This tool is for teaching and reference only. The midwife's own interpretation is required, and all clinical decisions based on the counts are the midwife's responsibility."
    ],
    ownership: "© 2026 Augustine Colebrook. This tool's design and content are proprietary. It applies published, evidence-based methods (see sources below).",   // moved from the disclaimers, Tiney Dec 11 2026
    howTitle: "How to use it",
    how: [
      "Tap Start. The phone beeps every 5 seconds for 10 minutes.",
      "At each beep, tap the button closest to the doppler's number.",
      "If you can't hear the tones clearly, or they're too jumpy to count, don't tap. That beep is left blank and doesn't count toward the baseline.",
      "Tap Contraction when one starts and again when it ends. Tap Movement each time the baby moves.",
      "The baseline appears once you have 2 minutes (24 counts in a row) all within 15 beats of their average. It keeps updating as you go.",
      "Any count outside the range (more than 15 above or below the baseline) doesn't count toward the baseline.",
      "After 10 minutes, the listen needs at least 24 usable counts. Fewer than that, and the listen is invalid."
    ],
    source: [
      "Macones GA et al. The 2008 NICHD workshop report on electronic fetal monitoring. Obstet Gynecol 2008;112(3):661–666.",
      "Paine LL et al. Auscultated fetal heart rate accelerations. Part II. An alternative to the nonstress test. J Nurse Midwifery 1986;31(2):73–77.",
      "Akerson et al. Consensus guidelines for intermittent auscultation in United States community birth settings. Birth 2026;53:100–107."
    ]
  },

  // Edinburgh Postnatal Depression Scale (Tiney, Dec 10 2026): the client answers on the midwife's phone at a home visit.
  // Items and scoring as published: Cox, Holden & Sagovsky (1987); free to reproduce with the source cited.
  // Each answer lists its score; answers stay in the printed order (items 3 and 5-10 score from 3 down to 0).
  epds: {
    title: "EPDS Assessment",   // shortened by Tiney, Dec 10 2026
    clientTitle: "Edinburgh Postnatal Depression Scale",   // the client's first screen keeps the full name (Tiney, Dec 10 2026)
    midwifeNote: "Hand the phone to the client to answer on their own. The questions open full screen, one at a time. When they're done, the last screen asks them to hand the phone back. Tap the lower left corner of that screen to see the total and the question 10 flag. Nothing is saved.",
    citation: "Cox, J.L., Holden, J.M., and Sagovsky, R. (1987). Detection of postnatal depression: Development of the 10-item Edinburgh Postnatal Depression Scale. British Journal of Psychiatry 150:782-786.",
    clientIntro: "As you are pregnant or have recently had a baby, we would like to know how you are feeling. Please choose the answer that comes closest to how you have felt in the past 7 days, not just how you feel today.",
    stem: "In the past 7 days:",
    handBack: "Thank you. Please hand the phone back to your midwife.",
    items: [
      { q: "I have been able to laugh and see the funny side of things", a: [["As much as I always could", 0], ["Not quite so much now", 1], ["Definitely not so much now", 2], ["Not at all", 3]] },
      { q: "I have looked forward with enjoyment to things", a: [["As much as I ever did", 0], ["Rather less than I used to", 1], ["Definitely less than I used to", 2], ["Hardly at all", 3]] },
      { q: "I have blamed myself unnecessarily when things went wrong", a: [["Yes, most of the time", 3], ["Yes, some of the time", 2], ["Not very often", 1], ["No, never", 0]] },
      { q: "I have been anxious or worried for no good reason", a: [["No, not at all", 0], ["Hardly ever", 1], ["Yes, sometimes", 2], ["Yes, very often", 3]] },
      { q: "I have felt scared or panicky for no very good reason", a: [["Yes, quite a lot", 3], ["Yes, sometimes", 2], ["No, not much", 1], ["No, not at all", 0]] },
      { q: "Things have been getting on top of me", a: [["Yes, most of the time I haven't been able to cope at all", 3], ["Yes, sometimes I haven't been coping as well as usual", 2], ["No, most of the time I have coped quite well", 1], ["No, I have been coping as well as ever", 0]] },
      { q: "I have been so unhappy that I have had difficulty sleeping", a: [["Yes, most of the time", 3], ["Yes, sometimes", 2], ["Not very often", 1], ["No, not at all", 0]] },
      { q: "I have felt sad or miserable", a: [["Yes, most of the time", 3], ["Yes, quite often", 2], ["Not very often", 1], ["No, not at all", 0]] },
      { q: "I have been so unhappy that I have been crying", a: [["Yes, most of the time", 3], ["Yes, quite often", 2], ["Only occasionally", 1], ["No, never", 0]] },
      { q: "The thought of harming myself has occurred to me", a: [["Yes, quite often", 3], ["Sometimes", 2], ["Hardly ever", 1], ["Never", 0]] }
    ],
    selfHarmItem: 9,   // question 10 (0-based index)
    selfHarmFlag: "Question 10 (thoughts of self-harm) was answered: \"{answer}\". Refer immediately for a same-day safety assessment, whatever the total.",
    // What the total means (wording approved by Tiney, Dec 10 2026). Cutoffs from Cox et al. (1987); actions from common perinatal practice guidelines.
    // Only the band that matches the total shows, on the midwife's result screen.
    bands: [
      { min: 0, max: 9, title: "Depression unlikely.", text: "Rescreen at a later visit if concerns come up." },
      { min: 10, max: 12, title: "Possible depression.", text: "Monitor closely and rescreen in 2–4 weeks. Consider referral." },
      { min: 13, max: 30, title: "Probable depression.", text: "Refer for further assessment." }
    ]
  },

  dueDate: {
    title: "Due date calculator",
    ownership: "© 2026 Augustine Colebrook. This tool's design and content are proprietary. It applies published, evidence-based methods.",   // above Clear, no "see sources" (sources show with each method), Tiney Dec 12 2026
    intro: "Shows the due date by each method side by side, with the evidence. Advisory only: you choose the due date and record it in your charting.",
    gestationDays: 280,          // LMP to due date
    conceptionToDue: 266,        // conception or ovulation to due date
    // Naegele: LMP + 1 year − 3 months + 7 days. Assumes a 28-day cycle.
    naegele: { months: 9, days: 7, label: "Naegele's rule", source: "LMP + 1 year − 3 months + 7 days" },
    // Nichols' Rule (named by Tiney, Dec 10 2026; formerly called Wood's rule): Carol Wood Nichols, "Postdate Pregnancy, Part II", Journal of Nurse-Midwifery, 1985.
    // First baby: LMP + 1 year − 2 months − 14 days; later babies: − 18 days. Confirmed by Tiney, Dec 10 2026.
    nichols: { months: 10, firstBabyDays: -14, laterBabyDays: -18, label: "Nichols' Rule",
      source: "Nichols CW, Postdate Pregnancy Part II, Journal of Nurse-Midwifery, 1985. Primips: LMP + 1 year − 2 months − 14 days; multips: − 18 days" },
    // Both LMP rules move later or earlier by the days her usual cycle is longer or shorter than 28.
    standardCycle: 28,
    // Considerations (Tiney, Dec 10 2026). "date" ones change a date; "reliability" ones make the LMP less reliable;
    // "length" ones show a recommendation about the length of pregnancy without changing any date.
    considerations: [
      { id: "cycle", kind: "date", label: "The client's usual cycle is longer or shorter than 28 days" },
      { id: "ovulation", kind: "date", label: "The client knows the day of ovulation (charting, ovulation tests or temperature)" },
      { id: "bleeding", kind: "reliability", label: "Bleeding in early pregnancy that may have been mistaken for a period" },
      { id: "age40", kind: "length", label: "The client is 40 or older" }
    ],
    reliabilityNote: "The LMP may be less reliable here. An outside assessment, such as an ultrasound, can help.",
    age40Note: "ACOG and SMFM suggest birth between 39w0d and 39w6d for people 40 or older (Obstetric Care Consensus #11, 2022).",
    // ACOG Committee Opinion 700 (2017, with AIUM and SMFM): the LMP–ultrasound difference that supports changing the due
    // date grows with how far along she was at the scan. Shown as information only (Tiney, Dec 10 2026).
    // Numbers taken from secondary sources quoting CO 700 (ACOG's site was blocked): confirm against ACOG's text.
    ultrasoundRedating: [
      { untilDays: 62,  days: 5,  range: "before 9 weeks" },
      { untilDays: 111, days: 7,  range: "9w0d to 15w6d" },
      { untilDays: 153, days: 10, range: "16w0d to 21w6d" },
      { untilDays: 195, days: 14, range: "22w0d to 27w6d" },
      { untilDays: 9999, days: 21, range: "28 weeks or later" }
    ],
    ultrasoundSource: "ACOG Committee Opinion 700, Methods for Estimating the Due Date (2017)",
    conceptionNote: "No guideline sets how far apart a conception date and an LMP date must be. A date confirmed by ovulation tracking is usually exact to 1 to 3 days; a remembered date of intercourse is less exact, since conception can happen up to 5 days later.",
    // Fundal height: centimeters roughly equal weeks between 20 and 36 weeks. A rough estimate only; ACOG doesn't use it
    // to set due dates. Flag (information only) when it differs from the LMP weeks by more than 2 cm (Tiney, Dec 10 2026).
    fundal: { fromWeeks: 20, toWeeks: 36, flagCm: 2, note: "A rough estimate only: between 20 and 36 weeks, centimeters roughly equal weeks. ACOG does not recommend using fundal height to set a due date." },
    methods: { naegele: "Naegele's rule", nichols: "Nichols' Rule", naegeleBleed: "Naegele's rule, bleeding date as LMP", nicholsBleed: "Nichols' Rule, bleeding date as LMP", ovulation: "Ovulation day", ultrasound: "Ultrasound", conception: "Conception date", fundal: "Fundal height", other: "Other or already set" }
  },
  // Practicing → Log: due date tracker (Tiney, Dec 10 2026). Pregnant list (weeks from the due date she chose), then
  // after "Birthed" the Postpartum and Newborn lists (hours to 48 hours, days to day 6, then weeks); both drop off at 8 weeks.
  dueTracker: { dropAfterDays: 56, hoursUntil: 48, daysUntil: 7, babySuffix: "-baby", onCallFromWeeks: 36, monthsShown: 3,
    places: { home: "Home", center: "Birth center", hospital: "Hospital" }, outOfHospital: ["home", "center"] },
  // ---------- Practicing → Me: preceptor eligibility (Tiney, Dec 10 2026) ----------
  // NARM Registered Preceptor qualifications: current CPM, CNM or CM (or licensed maternity care provider);
  // 3+ years since credentialing OR 50+ additional births as primary or co-primary; AND 10+ out-of-hospital births in the last 3 years.
  // Source: https://info.narm.org/article/18-pep-preceptor-requirements
  preceptorEligibility: {
    additionalBirths: 50, credentialYears: 3, oohBirths: 10, oohYears: 3,
    credentialTypes: ["CPM", "CNM", "CM"],
    source: "NARM Registered Preceptor requirements (info.narm.org)"
  },
  // ---------- Practicing → Me: My credentials and licenses (Tiney, Dec 10 2026) ----------
  credentials: {
    types: { CPM: "CPM", CNM: "CNM", CM: "CM", license: "State license" },
    reminder: { monthsAhead: 3, hideDays: 7 }
  },
  // ---------- Exploring: "School comparisons" worksheet on Log (Tiney, Dec 9 2026) ----------
  // The app never lists schools (they change, and MWC doesn't want to be associated with them): she types her own.
  schoolComparison: {
    fields: [
      { id: "path", label: "Path", type: "choice", options: ["PEP apprenticeship", "MEAC school", "Nursing to CNM", "Graduate midwifery to CM", "Naturopathic"] },
      { id: "cost", label: "Total cost", type: "text", placeholder: "e.g. $15,000" },
      { id: "length", label: "Length", type: "text", placeholder: "e.g. 3 years" },
      { id: "format", label: "Format", type: "choice", options: ["Online", "In person", "Both"] },
      { id: "accreditation", label: "Accreditation", type: "choice", options: ["MEAC", "ACME", "Other", "None"] },
      { id: "placements", label: "Helps find clinical placements", type: "choice", options: ["Yes", "No", "Not sure"] },
      { id: "aid", label: "Financial aid", type: "choice", options: ["Yes", "No", "Not sure"] },
      { id: "deadline", label: "Application deadline", type: "date" }
    ]
  },
  // "Print every form": one PDF, in this order (filled forms use her picks on each form's screen).
  printAllOrder: ["102", "110", "111", "112", "113", "200", "201", "202", "205a", "205b", "206"],
  formText: { fontSize: 9, minFontSize: 5.5 },
  siteCodes: { home: "HM", "birth-center": "FBC", hospital: "HL" },   // anything else: O (Other: car, outside, etc.)
  otherSiteCode: "O",

  // ---------- Clinical span (Phases 1 to 3) ----------
  clinicalSpan: {
    minYears: 2,   // under 2 years: a written explanation is required
    maxYears: 10,
    roles: ["observer", "assistant", "primary"],
    shortMessage: "Your clinical training spans less than 2 years. NARM requires a written explanation.",
    longMessage: "Your clinical training spans more than 10 years. Clinicals older than 10 years fall outside the window."
  },

  // ---------- Preceptors ----------
  preceptorRegistration: {
    requiredBeforeSupervising: true,
    appliesToRoles: ["assistant", "primary"],   // Phase 1: any person present can verify
    message: "Your preceptor was not confirmed as a NARM Registered Preceptor on this date. Sign-offs from an unregistered preceptor are not valid.",
    reminder: "A preceptor must be a NARM Registered Preceptor BEFORE supervising anything you will submit. Sign-offs from an unregistered preceptor are not valid. NARM publishes no list of registered preceptors, so ask her to confirm her registration and the date it began.",
    credentialDirectoryUrl: "https://narm.org/verify-a-credential/",
    credentialDirectoryNote: "NARM's public CPM directory. CPMs can choose not to be listed, so not finding her there does not mean anything."
  },

  // ---------- Things this birth may count toward once more is logged ----------
  laterChecks: [
    {
      when: { kind: "birth", role: "primary" },
      message: "Could also count toward Continuity of Care (5 needed): at least 5 prenatals over 2 trimesters, this birth, a newborn exam and at least 2 postpartum exams."
    },
    {
      when: { kind: "birth", role: "primary" },
      message: "Could also count toward births with at least one prenatal you did as primary before labor (15 needed, including your 5 COC births)."
    },
    {
      when: { kind: "birth", multiples: true },
      message: "Twins count as ONE birth but TWO newborn exams. If you did the newborn exams, log two."
    }
  ],

  // ---------- Order rules ----------
  sequencing: [
    {
      when: { kind: "birth", role: "primary" },
      needBefore: { kind: "birth", role: "assistant", atLeast: 18 },
      message: "Not counted yet: at least 18 of your 20 Assistant births must be done before your first Primary birth. Your preceptor may require more."
    }
  ],

  // ---------- Client codes ----------
  clientCodes: {
    unique: true,
    uniqueAmong: "birth",   // prenatals, newborn exams and postpartums share the birth's code
    duplicateMessage: "You have already used this client code. Every birth needs a new code, even with the same client (including twins)."
  },

  // ---------- Shown on every screen ----------
  // ---------- Trainings and continuing education (Me tab; decided by Tiney, Dec 8 2026) ----------
  // Logging is neutral: any course from any provider is logged the same way.
  // The student types dates from her own card or certificate; the app never works out an expiry.
  trainings: {
    // Shown in Me only while Exploring is on: related to midwifery but not midwifery training (Tiney, Dec 9 2026).
    birthWork: [
      { id: "doula", label: "Doula training" },
      { id: "cbe", label: "Childbirth education training" },
      { id: "wicPeer", label: "WIC peer counselor training" }
    ],
    reminderDays: 60,   // Home warns this many days before a required card expires
    expiringMessage: "Expires soon. Book a renewal class.",
    expiredMessage: "Expired. Renew it before it's needed.",

    // The only two universally required to practice (Tiney). Fixed rows, no add button.
    required: [
      { id: "cpr", label: "Maternal resuscitation, CPR/BLS",
        note: "NARM: adult CPR must be current and include a hands-on component. Online-only does not count." },
      { id: "nrp", label: "Neonatal resuscitation (NRP)",
        note: "NARM: neonatal resuscitation must be current and include a hands-on component. Online-only does not count." }
    ],

    // NARM: a cultural awareness course or module within the last 3 years.
    // Only courses she ticks as cultural awareness count (Tiney).
    culturalAwareness: {
      domain: "equity",
      checkboxLabel: "This was a cultural awareness course",
      note: "NARM requires a cultural awareness course or module within the last 3 years.",
      years: 3,
      message: "Your latest cultural awareness course will be more than 3 years old by your planned submission date. NARM requires one within the last 3 years."
    },

    // 12 domains. MWC course titles drop prefixes and subtitles; labs are not listed (no CEUs).
    // Hours for MWC courses are not filled in yet: she types them.
    domains: [
      { id: "emergency", label: "Emergency skills",
        topics: "hemorrhage, shoulder dystocia, breech, twins, cord prolapse, emergency drills and transfer of care",
        mwcCourses: ["Preventing & Treating Hemorrhage", "Emergency Breech Birth"] },
      { id: "clinical", label: "Clinical skills",
        topics: "suturing, IV and phlebotomy, injections, fetal heart monitoring, cervical and pelvic assessment, newborn exam, gestational age, lab interpretation",
        mwcCourses: ["Suturing After Birth", "FHT Monitoring"] },
      { id: "prenatal", label: "Pregnancy and prenatal care",
        topics: "physiology of pregnancy, common complaints, complications and risk screening, ultrasound and genetic screening counseling, prenatal education",
        mwcCourses: ["Solving Iron Deficiency in Yourself and Your Clients"] },
      { id: "labor", label: "Labor and birth",
        topics: "physiologic birth and labor support, positioning and spinning babies, waterbirth, VBAC, third stage and placenta",
        mwcCourses: ["Fetal Positioning", "Physiological Induction & Augmentation", "Midwives Say What?"] },
      { id: "postpartum", label: "Postpartum and newborn",
        topics: "postpartum recovery, newborn care and jaundice, infant feeding, lactation, tongue tie",
        mwcCourses: ["The First 48 Hours", "Advanced Evaluation of Breastfeeding & Oral Functioning"] },
      { id: "mental-health", label: "Perinatal mental health",
        topics: "perinatal mood and anxiety disorders, trauma-informed care, birth trauma, loss, stillbirth and grief",
        mwcCourses: [] },
      { id: "equity", label: "Equity and justice",
        topics: "cultural humility and birth justice, anti-racism, LGBTQ+ inclusive care, disability-informed care, language access",
        mwcCourses: [] },
      { id: "holistic", label: "Nutrition, herbs and holistic care",
        topics: "prenatal nutrition, herbal medicine, homeopathy, functional and integrative approaches, bodywork",
        mwcCourses: ["Plant Medicine Midwife"] },
      { id: "pharmacology", label: "Pharmacology",
        topics: "midwifery medications, anti-hemorrhagics, Rh immune globulin, antibiotics for GBS, contraindications and interactions",
        mwcCourses: ["Pharmacology for Midwives"] },
      { id: "lifespan", label: "Reproductive and lifespan health",
        topics: "family planning and contraception, well-person care, menopause, fertility, abortion or miscarriage care",
        mwcCourses: [] },
      { id: "professional", label: "Professional practice",
        topics: "ethics, informed consent and refusal, charting and records, HIPAA or OSHA training, peer review, legal and regulatory, scope of practice",
        mwcCourses: ["Defensive Charting Seminar", "Defensive Charting Updates for 2025", "Boundaries for Birth Workers", "Midwife and the Machine", "Policies Procedures Protocols & Guidelines for Midwives"] },
      { id: "business", label: "Business and leadership",
        topics: "practice management, billing and coding, insurance, starting a birth center, marketing, hiring and staff, precepting and teaching",
        mwcCourses: ["Start Right", "Marketing for Midwives", "Birth Business Club", "Birth Center Incubator", "How Midwives Make Money"] }
    ],

    // Where trainings logged in the earlier version of this screen move to
    oldTopicToDomain: {
      doula: "labor", ehr: "professional", cultural: "equity", hipaa: "professional", osha: "professional",
      iv: "clinical", suturing: "clinical", lactation: "postpartum", "fetal-monitoring": "clinical",
      pharmacology: "pharmacology", breech: "emergency", twins: "emergency", "shoulder-dystocia": "emergency",
      hemorrhage: "emergency", billing: "business"
    },
    oldTopicLabels: {
      doula: "Doula training", ehr: "EHR / charting systems", cultural: "Cultural competency / humility",
      hipaa: "HIPAA", osha: "OSHA / bloodborne pathogens", iv: "IV / phlebotomy", suturing: "Suturing",
      lactation: "Lactation / breastfeeding", "fetal-monitoring": "Fetal monitoring", pharmacology: "Pharmacology / meds",
      breech: "Breech", twins: "Twins", "shoulder-dystocia": "Shoulder dystocia", hemorrhage: "Hemorrhage", billing: "Billing / coding"
    }
  },

  // NARM Form 201 (skills, knowledge and abilities), in form order.
  // Each line: [NARM item number, our own plain-language label, "*" if NARM allows simulation].
  // Labels are ours, not NARM's wording (copyright). Source of the labels: the
  // "Form 201 Record Mapping" Sheet, "Our label (app)" column, reviewed by Tiney Dec 8 2026.
  // A line whose number has lines under it (e.g. "IV.D.8" over "IV.D.8.a") is a heading, not dated.
  form201: {
    columns: [{ id: "k", label: "Knowledge" }, { id: "s", label: "Skill" }],
    simNote: "* NARM allows this item to be shown by simulation.",
    items: [
      ["I", "Professional practice"],
      ["I.A", "Understands how income, housing, food and environment shape health"],
      ["I.B", "Understands why clients and babies get sick or die"],
      ["I.C", "Reads research and understands health statistics"],
      ["I.D", "Points families to local help (WIC, mental health, grief, etc.)"],
      ["I.E", "Plans referral, transport and emergency communication"],
      ["I.F", "Knows laws and rules for reproductive care"],
      ["I.G", "Human rights and health:"],
      ["I.G.1", "Partner violence"],
      ["I.G.2", "Female genital cutting"],
      ["I.G.3", "How religion affects care"],
      ["I.G.4", "Gender roles"],
      ["I.G.5", "Other cultural health practices"],
      ["I.H", "Helps discuss where to give birth:"],
      ["I.H.1", "Pros and cons of each birth place"],
      ["I.H.2", "What each birth place requires"],
      ["I.H.3", "Gets the birth place ready"],
      ["I.I", "Peer review of serious outcomes:"],
      ["I.I.1", "What peer review is for"],
      ["I.I.2", "How to take part in peer review"],
      ["I.J", "Ethics and rights in practice:"],
      ["I.J.1", "Confidentiality and HIPAA"],
      ["I.J.2", "Shared decisions with clients"],
      ["I.K", "Professional skills:"],
      ["I.K.1", "Prepares clients for a less-than-ideal outcome"],
      ["I.K.2", "Owns clinical decisions"],
      ["I.K.3", "Works to practice standards"],
      ["I.K.4", "Keeps knowledge and skills current"],
      ["I.K.5", "Fair, respectful care for every client"],
      ["I.K.6", "Respects each family's culture"],
      ["I.K.7", "Explains protocols, rules and the client's right to refuse"],
      ["I.K.8", "Listens and communicates well"],
      ["I.K.9", "Charts fully and accurately and explains results"],
      ["I.K.10", "Reports births and deaths as required"],
      ["II", "General healthcare skills"],
      ["II.A", "Universal precautions:"],
      ["II.A.1", "Handwashing"],
      ["II.A.2", "gloving/ungloving"],
      ["II.A.3", "Sterile technique"],
      ["II.B", "Teaches about herbs, hydrotherapy, chiropractic, homeopathy, acupuncture"],
      ["II.C", "Advises on vitamins and supplements"],
      ["II.D", "Medications: uses, risks and how to give them"],
      ["II.D.1", "Numbing medicine for suturing", "*"],
      ["II.D.2", "Oxygen", "*"],
      ["II.D.3", "Methergine", "*"],
      ["II.D.4", "Eye ointment for baby", "*"],
      ["II.D.5", "Pitocin for bleeding", "*"],
      ["II.D.6", "RhoGAM", "*"],
      ["II.D.7", "Vitamin K", "*"],
      ["II.D.8", "GBS antibiotics", "*"],
      ["II.D.9", "IV fluids", "*"],
      ["II.D.10", "Cytotec (misoprostol)", "*"],
      ["II.D.11", "Epinephrine", "*"],
      ["II.E", "When ultrasound helps and its risks"],
      ["II.F", "Biophysical profile: counseling and referral"],
      ["II.G", "Uses equipment:"],
      ["II.G.1", "Amnihook", "*"],
      ["II.G.2", "Bag and mask", "*"],
      ["II.G.3", "Bulb syringe"],
      ["II.G.4", "DeLee suction", "*"],
      ["II.G.5", "Hemostats"],
      ["II.G.6", "Lancets", "*"],
      ["II.G.7", "Nitrazine paper", "*"],
      ["II.G.8", "Scissors"],
      ["II.G.9", "Suturing kit", "*"],
      ["II.G.10", "Straight catheter", "*"],
      ["II.G.11", "Blood collection tubes", "*"],
      ["II.G.12", "Due date wheel"],
      ["II.G.13", "Baby and adult scales"],
      ["II.G.14", "Thermometer"],
      ["II.G.15", "Urine dipsticks"],
      ["II.G.16", "Cord clamps"],
      ["II.G.17", "Doppler"],
      ["II.G.18", "Fetoscope"],
      ["II.G.19", "Stethoscope"],
      ["II.G.20", "Speculum"],
      ["II.G.21", "Blood pressure cuff"],
      ["II.G.22", "Oxygen tank and masks", "*"],
      ["II.G.23", "Pulse oximeter"],
      ["II.G.24", "LMA airway", "*"],
      ["II.H", "Safe injections and uses sharps container", "*"],
      ["II.I", "Urine culture (do or refer)", "*"],
      ["II.J", "Vaginal culture (do or refer)", "*"],
      ["II.K", "Blood screening (do or refer)", "*"],
      ["II.L", "Reviews labs and explains them:"],
      ["II.L.1", "Hemoglobin / hematocrit"],
      ["II.L.2", "Blood sugar"],
      ["II.L.3", "HIV"],
      ["II.L.4", "Hepatitis B"],
      ["II.L.5", "Hepatitis C"],
      ["II.L.6", "Rubella"],
      ["II.L.7", "Syphilis"],
      ["II.L.8", "Group B Strep"],
      ["II.L.9", "Gonorrhea"],
      ["II.L.10", "Complete blood count"],
      ["II.L.11", "Blood type and Rh"],
      ["II.L.12", "Rh antibodies"],
      ["II.L.13", "Chlamydia"],
      ["II.L.14", "Pap test"],
      ["II.L.15", "Vitamin D"],
      ["II.L.16", "Thyroid"],
      ["II.L.17", "HbA1c"],
      ["II.L.18", "Genetic screening"],
      ["II.L.19", "Albumin"],
      ["II.L.20", "Metabolic panel"],
      ["II.L.21", "Progesterone"],
      ["II.L.22", "hCG"],
      ["III", "Client's health assessment"],
      ["III.A", "Takes the client's history:"],
      ["III.A.1", "Personal details and background"],
      ["III.A.2", "Stress of racism and scarcity as a risk"],
      ["III.A.3", "Recent health changes and the client's view of their health"],
      ["III.A.4", "Exposure to toxins"],
      ["III.A.5", "Medical conditions"],
      ["III.A.6", "Past surgeries"],
      ["III.A.7", "Reproductive history:"],
      ["III.A.7.a", "Periods"],
      ["III.A.7.b", "Gynecologic history"],
      ["III.A.7.c", "Sexual history"],
      ["III.A.7.d", "Past pregnancies and births"],
      ["III.A.7.e", "Birth control"],
      ["III.A.7.f", "Past STIs"],
      ["III.A.7.g", "STI risk factors"],
      ["III.A.7.h", "Bloodborne exposure risk"],
      ["III.A.7.i", "Rh type and plan if negative"],
      ["III.A.8", "Family medical history"],
      ["III.A.9", "Psychosocial history"],
      ["III.A.10", "History of abuse"],
      ["III.A.11", "Mental health"],
      ["III.A.12", "Client's medical history:"],
      ["III.A.12.a", "Genetics"],
      ["III.A.12.b", "Alcohol"],
      ["III.A.12.c", "Drugs"],
      ["III.A.12.d", "Tobacco"],
      ["III.A.12.e", "Allergies"],
      ["III.A.12.f", "Fainting"],
      ["III.A.12.g", "Travel abroad"],
      ["III.A.12.h", "Vaccinations"],
      ["III.A.13", "Other parent's medical history:"],
      ["III.A.13.a", "Genetics"],
      ["III.A.13.b", "Alcohol"],
      ["III.A.13.c", "Drugs"],
      ["III.A.13.d", "Tobacco"],
      ["III.B", "Physical exam:"],
      ["III.B.1", "Bimanual exam of uterus and ovaries"],
      ["III.B.2", "Overall appearance and skin"],
      ["III.B.3", "Starting weight and height"],
      ["III.B.4", "Vital signs"],
      ["III.B.5", "Head, eyes, ears, nose, throat and thyroid"],
      ["III.B.6", "Lymph nodes"],
      ["III.B.7", "Breasts and self-exam teaching"],
      ["III.B.8", "Skin of body and limbs (bruises, moles, growths)"],
      ["III.B.9", "Starting reflexes"],
      ["III.B.10", "Heart and lungs"],
      ["III.B.11", "Abdomen and scars"],
      ["III.B.12", "Kidney tenderness (CVAT)"],
      ["III.B.13", "Knee reflexes"],
      ["III.B.14", "Vulva, vagina, cervix, perineum and anus"],
      ["III.B.15", "Speculum exam of cervix"],
      ["III.B.16", "Swelling, varicose veins, clots"],
      ["IV", "Prenatal care"],
      ["IV.A", "Gives prenatal care and explains why it matters"],
      ["IV.B", "Teaches how pregnancy and birth work"],
      ["IV.C", "Normal and abnormal pregnancy changes"],
      ["IV.D", "Routine prenatal checks:"],
      ["IV.D.1", "Client's emotional health and signs of abuse"],
      ["IV.D.2", "Discharge and signs of infection"],
      ["IV.D.3", "Client's support people"],
      ["IV.D.4", "Tracks changes in the client's health:"],
      ["IV.D.4.a", "Blood pressure"],
      ["IV.D.4.b", "Weight"],
      ["IV.D.4.c", "Color of gums and eyelids"],
      ["IV.D.4.d", "Reflexes"],
      ["IV.D.4.e", "Peeing and bowel habits"],
      ["IV.D.4.f", "Sleep"],
      ["IV.D.4.g", "Energy"],
      ["IV.D.4.h", "Eating, including pica"],
      ["IV.D.4.i", "Hemoglobin / hematocrit"],
      ["IV.D.4.j", "Blood sugar"],
      ["IV.D.4.k", "Breasts and breastfeeding readiness"],
      ["IV.D.5", "Urine check:"],
      ["IV.D.5.a", "Look, color and smell"],
      ["IV.D.5.b", "Protein"],
      ["IV.D.5.c", "Glucose"],
      ["IV.D.5.d", "Ketones"],
      ["IV.D.5.e", "pH"],
      ["IV.D.5.f", "Leukocytes"],
      ["IV.D.5.g", "Nitrites"],
      ["IV.D.5.h", "Blood"],
      ["IV.D.5.i", "Specific gravity"],
      ["IV.D.6", "Works out the due date"],
      ["IV.D.7", "Baby's growth and wellbeing:"],
      ["IV.D.7.a", "Heart tones by fetoscope or Doppler"],
      ["IV.D.7.b", "Fundal height vs weeks"],
      ["IV.D.7.c", "Baby's movement and response"],
      ["IV.D.8", "Feels the baby for:"],
      ["IV.D.8.a", "Baby's estimated weight"],
      ["IV.D.8.b", "Baby's size"],
      ["IV.D.8.c", "Baby's lie"],
      ["IV.D.8.d", "How tucked the baby's head is"],
      ["IV.D.9", "Clonus"],
      ["IV.D.10", "Vital signs"],
      ["IV.D.11", "Breathing check"],
      ["IV.D.12", "Swelling"],
      ["IV.D.13", "Prenatal teaching and advice:"],
      ["IV.D.13.a", "Food and supplement support"],
      ["IV.D.13.b", "Normal body changes"],
      ["IV.D.13.c", "Exercise and movement"],
      ["IV.D.13.d", "Weight gain"],
      ["IV.D.13.e", "Common complaints:"],
      ["IV.D.13.e.1", "Trouble sleeping"],
      ["IV.D.13.e.2", "Nausea and vomiting"],
      ["IV.D.13.e.3", "Tiredness"],
      ["IV.D.13.e.4", "Sciatica"],
      ["IV.D.13.e.5", "Sore breasts"],
      ["IV.D.13.e.6", "Itchy skin"],
      ["IV.D.13.e.7", "Yeast infection"],
      ["IV.D.13.e.8", "Bacterial vaginosis"],
      ["IV.D.13.e.9", "Signs of anemia"],
      ["IV.D.13.e.10", "Heartburn"],
      ["IV.D.13.e.11", "Constipation"],
      ["IV.D.13.e.12", "Hemorrhoids"],
      ["IV.D.13.e.13", "Carpal tunnel"],
      ["IV.D.13.e.14", "Round ligament pain"],
      ["IV.D.13.e.15", "Headache"],
      ["IV.D.13.e.16", "Leg cramps"],
      ["IV.D.13.e.17", "Back pain"],
      ["IV.D.13.e.18", "Varicose veins"],
      ["IV.D.13.e.19", "Changes in sex and desire"],
      ["IV.D.13.e.20", "Mood changes"],
      ["IV.D.13.e.21", "Swelling and fluid retention"],
      ["IV.E", "Prenatal complications: spot, assess, treat or refer"],
      ["IV.E.1", "Bleeding in pregnancy", "*"],
      ["IV.E.2", "Pregnancy high blood pressure", "*"],
      ["IV.E.3", "Pre-eclampsia", "*"],
      ["IV.E.4", "Gestational diabetes", "*"],
      ["IV.E.5", "Bladder infection", "*"],
      ["IV.E.6", "Small baby for dates", "*"],
      ["IV.E.7", "Large baby for dates", "*"],
      ["IV.E.8", "Growth restriction", "*"],
      ["IV.E.9", "Leg clots", "*"],
      ["IV.E.10", "Low fluid", "*"],
      ["IV.E.11", "Too much fluid", "*"],
      ["IV.E.12", "Breech:"],
      ["IV.E.12.a", "Spots breech", "*"],
      ["IV.E.12.b", "Helps breech baby turn:"],
      ["IV.E.12.b.1", "Positions and exercises", "*"],
      ["IV.E.12.b.2", "Referral for version", "*"],
      ["IV.E.12.b.3", "Moxibustion and homeopathy", "*"],
      ["IV.E.12.c", "Plan for a surprise breech birth", "*"],
      ["IV.E.13", "Twins or more:"],
      ["IV.E.13.a", "Spots twins", "*"],
      ["IV.E.13.b", "Plan for surprise twins", "*"],
      ["IV.E.14", "Posterior baby:"],
      ["IV.E.14.a", "Spots posterior"],
      ["IV.E.14.b", "Prevents posterior"],
      ["IV.E.14.c", "Helps baby rotate"],
      ["IV.E.15", "VBAC:"],
      ["IV.E.15.a", "Identifies VBAC from history and exam", "*"],
      ["IV.E.15.b", "When VBAC out of hospital is or isn't appropriate", "*"],
      ["IV.E.15.c", "Manages a VBAC", "*"],
      ["IV.E.15.d", "Uterine rupture risk factors:"],
      ["IV.E.15.d.1", "How the uterus was stitched", "*"],
      ["IV.E.15.d.2", "Type of uterine cut", "*"],
      ["IV.E.15.d.3", "Scar thickness", "*"],
      ["IV.E.15.d.4", "Time since last birth", "*"],
      ["IV.E.15.d.5", "Number of past cesareans", "*"],
      ["IV.E.15.d.6", "Past vaginal births", "*"],
      ["IV.E.15.d.7", "Where the placenta is", "*"],
      ["IV.E.16", "Signs of uterine rupture and emergency response", "*"],
      ["IV.E.17", "Prevents preterm birth:"],
      ["IV.E.17.a", "Preterm risk check:"],
      ["IV.E.17.a.1", "Smoking", "*"],
      ["IV.E.17.a.2", "Vaginal or bladder infections", "*"],
      ["IV.E.17.a.3", "Gum health", "*"],
      ["IV.E.17.a.4", "Past preterm birth", "*"],
      ["IV.E.17.a.5", "Stress and emotional health", "*"],
      ["IV.E.17.b", "Counsels when the client asks for early induction", "*"],
      ["IV.E.17.c", "Teaches signs of preterm labor", "*"],
      ["IV.E.18", "Preterm labor:"],
      ["IV.E.18.a", "Refers", "*"],
      ["IV.E.18.b", "Consults", "*"],
      ["IV.E.18.c", "Standard treatment", "*"],
      ["IV.E.19", "When past due, monitors:"],
      ["IV.E.19.a", "Baby's movement, growth and heart tones"],
      ["IV.E.19.b", "Rechecks the due date"],
      ["IV.E.19.c", "Client's past birth patterns"],
      ["IV.E.19.d", "Fluid level"],
      ["IV.E.19.e", "Kick counts"],
      ["IV.E.19.f", "Consults or refers for:"],
      ["IV.E.19.f.1", "Ultrasound"],
      ["IV.E.19.f.2", "Non-stress test"],
      ["IV.E.19.f.3", "Biophysical profile"],
      ["IV.E.20", "Standard care when past due"],
      ["IV.E.21", "Cholestasis", "*"],
      ["IV.E.22", "Problems left from past pregnancies (diastasis, prolapse)", "*"],
      ["IV.E.23", "Spots and refers:"],
      ["IV.E.23.a", "Ectopic or molar pregnancy", "*"],
      ["IV.E.23.b", "Placental abruption", "*"],
      ["IV.E.23.c", "Placenta previa", "*"],
      ["IV.E.24", "Spots waters broken before labor"],
      ["IV.E.25", "Waters broken before labor at term:"],
      ["IV.E.25.a", "Watches heart tones and movement"],
      ["IV.E.25.b", "Keeps vaginal exams to a minimum"],
      ["IV.E.25.c", "Hygiene"],
      ["IV.E.25.d", "Watches vitals for infection"],
      ["IV.E.25.e", "More fluids"],
      ["IV.E.25.f", "Food and natural support"],
      ["IV.E.25.g", "Encourages labor"],
      ["IV.E.25.h", "Consults if waters broken a long time"],
      ["IV.E.25.i", "GBS status and options"],
      ["IV.E.26", "Waters broken preterm: consult and refer", "*"],
      ["IV.E.27", "Emergency backup plans for client and baby"],
      ["IV.E.28", "Hospital transfer options, including pain relief"],
      ["IV.E.29", "Cesarean:"],
      ["IV.E.29.a", "Local cesarean options"],
      ["IV.E.29.b", "Explains what happens"],
      ["IV.E.29.c", "Support before, during and after"],
      ["IV.E.29.d", "Follow-up after cesarean:"],
      ["IV.E.29.d.1", "Body healing"],
      ["IV.E.29.d.2", "Emotional healing"],
      ["IV.E.29.d.3", "Feeding and baby care after cesarean"],
      ["V", "Labor, birth and right after"],
      ["V.A", "Supports normal labor and birth"],
      ["V.B", "How client's and baby's bodies fit together in labor"],
      ["V.C", "Comfort and relaxation in labor:"],
      ["V.C.1", "Calm, kind words"],
      ["V.C.2", "Emotional support"],
      ["V.C.3", "Hands-on support (pressure, positions, massage, water)"],
      ["V.C.4", "Waterbirth:"],
      ["V.C.4.a", "Pros and cons of waterbirth"],
      ["V.C.4.b", "Sets up for waterbirth"],
      ["V.C.4.c", "Handles problems in the water"],
      ["V.D", "Spots early labor and knows what to do"],
      ["V.E", "Checks client and baby:"],
      ["V.E.1", "Vital signs"],
      ["V.E.2", "Eating and drinking"],
      ["V.E.3", "Waters"],
      ["V.E.4", "Contractions"],
      ["V.E.5", "Heart tones"],
      ["V.E.6", "Baby's lie, position and descent"],
      ["V.E.7", "Cervix: thinning and opening"],
      ["V.F", "Supports normal progress"],
      ["V.G", "When labor slows or stalls:"],
      ["V.G.1", "Cervical lip", "*"],
      ["V.G.2", "Posterior or tilted baby"],
      ["V.G.3", "Hanging belly"],
      ["V.G.4", "Exhausted client"],
      ["V.G.5", "Fear and emotions"],
      ["V.G.6", "Unusual labor pattern"],
      ["V.G.7", "Deep transverse arrest"],
      ["V.G.8", "Obstructed labor"],
      ["V.G.9", "Natural ways to get labor going"],
      ["V.H", "Dehydration in labor"],
      ["V.I", "Labor and birth complications:"],
      ["V.I.1", "Worrisome heart tones"],
      ["V.I.2", "Cord prolapse", "*"],
      ["V.I.3", "Unusual presentations:"],
      ["V.I.3.a", "Breech:"],
      ["V.I.3.a.1", "How breech babies descend and turn", "*"],
      ["V.I.3.a.2", "Frees arms in breech", "*"],
      ["V.I.3.b", "Hand or arm by the head:"],
      ["V.I.3.b.1", "Counter pressure on hand and perineum", "*"],
      ["V.I.3.b.2", "Sweeps the arm out", "*"],
      ["V.I.3.c", "Cord around the neck:"],
      ["V.I.3.c.1", "Slips the cord over", "*"],
      ["V.I.3.c.2", "Clamps and cuts", "*"],
      ["V.I.3.c.3", "Somersault birth", "*"],
      ["V.I.3.c.4", "Ready to resuscitate", "*"],
      ["V.I.3.d", "Face or brow:"],
      ["V.I.3.d.1", "How face or brow babies are born", "*"],
      ["V.I.3.d.2", "Finds the chin", "*"],
      ["V.I.3.d.3", "Manages face or brow", "*"],
      ["V.I.3.d.4", "Ready for resuscitation or face injuries", "*"],
      ["V.I.4", "Twins in labor:"],
      ["V.I.4.a", "Spots twins", "*"],
      ["V.I.4.b", "Consult or transfer as planned", "*"],
      ["V.I.4.c", "Ready for more than one baby", "*"],
      ["V.I.5", "Shoulder dystocia:"],
      ["V.I.5.a", "Gentle traction with pushing", "*"],
      ["V.I.5.b", "Moves client to:"],
      ["V.I.5.b.1", "Hands and knees (Gaskin)", "*"],
      ["V.I.5.b.2", "McRoberts", "*"],
      ["V.I.5.b.3", "End of bed", "*"],
      ["V.I.5.b.4", "Squat", "*"],
      ["V.I.5.c", "Turns shoulders to oblique", "*"],
      ["V.I.5.d", "Lunge or runner's position", "*"],
      ["V.I.5.e", "Delivers posterior arm", "*"],
      ["V.I.5.f", "Corkscrew", "*"],
      ["V.I.5.g", "Pressure above pubic bone", "*"],
      ["V.I.5.h", "Sweeps arm across face", "*"],
      ["V.I.5.i", "Breaks the collarbone", "*"],
      ["V.I.6", "When an episiotomy is needed", "*"],
      ["V.I.7", "Meconium:"],
      ["V.I.7.a", "Judges how much meconium"],
      ["V.I.7.b", "Resuscitation steps for meconium"],
      ["V.I.8", "Exhausted client:"],
      ["V.I.8.a", "Fluids and food"],
      ["V.I.8.b", "Rest, bath, quiet"],
      ["V.I.8.c", "Vitals for both, urine ketones"],
      ["V.I.8.d", "Decides to consult or refer"],
      ["V.I.9", "Signs that need consult or transfer:"],
      ["V.I.9.a", "Uterine rupture", "*"],
      ["V.I.9.b", "Uterine inversion", "*"],
      ["V.I.9.c", "Amniotic fluid embolism", "*"],
      ["V.I.9.d", "Stillbirth", "*"],
      ["V.J", "Second stage support:"],
      ["V.J.1", "Judges pushing progress"],
      ["V.J.2", "Follows the client's urges to push"],
      ["V.J.3", "Suggests positions and pushing when needed"],
      ["V.J.4", "Vitals in second stage"],
      ["V.J.5", "Calm space and family involvement"],
      ["V.J.6", "Equipment ready"],
      ["V.J.7", "Hands for perineum support and catch"],
      ["V.K", "Newborn care at birth:"],
      ["V.K.1", "Normal newborn transition:"],
      ["V.K.1.a", "Warm, skin to skin, together"],
      ["V.K.1.b", "APGAR at 1, 5 and 10 minutes"],
      ["V.K.1.c", "Breathing and heart checks:"],
      ["V.K.1.c.1", "Chest moves evenly"],
      ["V.K.1.c.2", "Heart and breathing rate and sound"],
      ["V.K.1.c.3", "Nose flaring"],
      ["V.K.1.c.4", "Grunting"],
      ["V.K.1.c.5", "Retractions"],
      ["V.K.1.c.6", "Blue around the mouth"],
      ["V.K.1.c.7", "Blue body (central cyanosis)"],
      ["V.K.1.d", "Stimulates breathing (NRP)"],
      ["V.K.1.e", "Parents touch and talk to warm baby"],
      ["V.K.2", "Newborn resuscitation (NRP)"],
      ["V.K.3", "Visible birth defects: consult or transfer", "*"],
      ["V.K.4", "Meconium aspiration: spot and consult or transfer"],
      ["V.K.5", "Cord care:"],
      ["V.K.5.a", "Clamp and cut after pulsing stops"],
      ["V.K.5.b", "Checks cord and vessels"],
      ["V.K.5.c", "Cord blood sample"],
      ["V.K.6", "Gestational age"],
      ["V.K.7", "Nervous system problems"],
      ["V.L", "Third stage: physiologic and active care"],
      ["V.L.1", "Signs the placenta has separated:"],
      ["V.L.1.a", "Gush"],
      ["V.L.1.b", "Contractions"],
      ["V.L.1.c", "Cord lengthens"],
      ["V.L.1.d", "Urge to push"],
      ["V.L.1.e", "Fundus rises"],
      ["V.L.2", "Helps the placenta out:"],
      ["V.L.2.a", "Breastfeeding or nipple stimulation"],
      ["V.L.2.b", "Changes position"],
      ["V.L.2.c", "Guarded cord traction"],
      ["V.L.2.d", "Empties bladder"],
      ["V.L.2.e", "Natural remedies"],
      ["V.L.2.f", "Helps the client focus"],
      ["V.L.2.g", "Manual removal", "*"],
      ["V.L.2.h", "Transfer for removal", "*"],
      ["V.M", "Checks placenta and membranes"],
      ["V.N", "Estimates and watches blood loss"],
      ["V.N.1", "Trickle bleed:"],
      ["V.N.1.a", "Finds the source"],
      ["V.N.1.b", "Fundus height and size"],
      ["V.N.1.c", "Fundal massage"],
      ["V.N.1.d", "Vital signs"],
      ["V.N.1.e", "Empties bladder"],
      ["V.N.1.f", "Breastfeeding or nipple stimulation"],
      ["V.N.1.g", "Expresses clots"],
      ["V.N.1.h", "Natural remedies"],
      ["V.O", "Postpartum hemorrhage:"],
      ["V.O.1", "Fundal massage"],
      ["V.O.2", "External bimanual compression", "*"],
      ["V.O.3", "Internal bimanual compression", "*"],
      ["V.O.4", "Removes clots by hand", "*"],
      ["V.O.5", "Gives medications", "*"],
      ["V.O.6", "Natural remedies", "*"],
      ["V.O.7", "Helps the client focus and take part", "*"],
      ["V.O.8", "IV fluids (give or refer)", "*"],
      ["V.O.9", "Consult, transfer, emergency plan", "*"],
      ["V.O.10", "Treats shock", "*"],
      ["V.O.11", "External aortic compression", "*"],
      ["V.P", "Client's condition after birth:"],
      ["V.P.1", "Full bladder:"],
      ["V.P.1.a", "Encourages the client to pee"],
      ["V.P.1.b", "Catheter if needed", "*"],
      ["V.P.2", "Checks vagina, cervix and perineum for:"],
      ["V.P.2.a", "Cystocele"],
      ["V.P.2.b", "Rectocele"],
      ["V.P.2.c", "Hematoma"],
      ["V.P.2.d", "Hemorrhoids"],
      ["V.P.2.e", "Bruising"],
      ["V.P.2.f", "Prolapse"],
      ["V.P.2.g", "Tears:"],
      ["V.P.2.g.1", "Blood color, amount and source"],
      ["V.P.2.g.2", "Pressure on the tear", "*"],
      ["V.P.2.g.3", "Clamps a bleeding vessel", "*"],
      ["V.P.2.g.4", "Repairs 1st, 2nd degree and labial tears", "*"],
      ["V.P.2.g.5", "Numbing medicine", "*"],
      ["V.P.2.g.6", "Sutures to standard", "*"],
      ["V.P.2.g.7", "Repair without stitches", "*"],
      ["V.P.3", "Teaches perineal care"],
      ["V.P.4", "Vital signs after birth"],
      ["V.P.5", "Food and drink after birth"],
      ["V.Q", "Helps with breastfeeding:"],
      ["V.Q.1", "Colostrum"],
      ["V.Q.2", "Positions"],
      ["V.Q.3", "Skin to skin"],
      ["V.Q.4", "Latch"],
      ["V.Q.5", "Client's fluids and food"],
      ["V.Q.6", "Client's rest"],
      ["V.Q.7", "How often baby feeds"],
      ["V.Q.8", "Engorgement comfort"],
      ["V.Q.9", "Letdown"],
      ["V.Q.10", "Expresses milk"],
      ["V.Q.11", "Normal wet and dirty diapers"],
      ["V.R", "Newborn exam:"],
      ["V.R.1", "Head:"],
      ["V.R.1.a", "Head size"],
      ["V.R.1.b", "Molding"],
      ["V.R.1.c", "Hematoma"],
      ["V.R.1.d", "Caput"],
      ["V.R.1.e", "Sutures"],
      ["V.R.1.f", "Fontanels"],
      ["V.R.2", "Eyes:"],
      ["V.R.2.a", "Yellowing"],
      ["V.R.2.b", "Pupils"],
      ["V.R.2.c", "Tracking"],
      ["V.R.2.d", "Spacing"],
      ["V.R.2.e", "Clarity"],
      ["V.R.2.f", "Bleeding in the eye"],
      ["V.R.2.g", "Discharge"],
      ["V.R.2.h", "Red reflex"],
      ["V.R.3", "Ears:"],
      ["V.R.3.a", "Position"],
      ["V.R.3.b", "Hearing response"],
      ["V.R.3.c", "Open canals"],
      ["V.R.3.d", "Cartilage"],
      ["V.R.4", "Mouth:"],
      ["V.R.4.a", "Palate"],
      ["V.R.4.b", "Lip and mouth color"],
      ["V.R.4.c", "Tongue"],
      ["V.R.4.d", "Cleft lip"],
      ["V.R.4.e", "Signs of dehydration"],
      ["V.R.4.f", "Tongue and lip tie"],
      ["V.R.5", "Nose:"],
      ["V.R.5.a", "Open nostrils"],
      ["V.R.5.b", "Flaring"],
      ["V.R.6", "Neck:"],
      ["V.R.6.a", "Swollen glands or thyroid"],
      ["V.R.6.b", "Windpipe position"],
      ["V.R.6.c", "Swelling"],
      ["V.R.6.d", "Unusual movement"],
      ["V.R.7", "Collarbones:"],
      ["V.R.7.a", "Intact"],
      ["V.R.7.b", "Even"],
      ["V.R.8", "Chest:"],
      ["V.R.8.a", "Even shape"],
      ["V.R.8.b", "Nipples"],
      ["V.R.8.c", "Breast swelling or discharge"],
      ["V.R.8.d", "Chest size"],
      ["V.R.8.e", "Heart rate and rhythm"],
      ["V.R.9", "Lungs, front and back:"],
      ["V.R.9.a", "Breath sounds"],
      ["V.R.9.b", "Both sides expand evenly"],
      ["V.R.10", "Abdomen:"],
      ["V.R.10.a", "Enlarged organs"],
      ["V.R.10.b", "Lumps"],
      ["V.R.10.c", "Hernias"],
      ["V.R.10.d", "Bowel sounds"],
      ["V.R.10.e", "Firmness"],
      ["V.R.11", "Groin:"],
      ["V.R.11.a", "Femoral pulses"],
      ["V.R.11.b", "Swollen glands"],
      ["V.R.12", "Genitals:"],
      ["V.R.12.a", "Appearance"],
      ["V.R.12.b", "Urethral opening position"],
      ["V.R.12.c", "Testicles:"],
      ["V.R.12.c.1", "Descended"],
      ["V.R.12.c.2", "Rugae"],
      ["V.R.12.c.3", "Hernia"],
      ["V.R.12.d", "Labia:"],
      ["V.R.12.d.1", "Open"],
      ["V.R.12.d.2", "Maturity"],
      ["V.R.12.e", "Anus:"],
      ["V.R.12.e.1", "Open"],
      ["V.R.12.e.2", "Meconium"],
      ["V.R.13", "Hip dislocation check"],
      ["V.R.14", "Legs:"],
      ["V.R.14.a", "Even creases at the back"],
      ["V.R.14.b", "Equal length"],
      ["V.R.14.c", "Foot and ankle"],
      ["V.R.15", "Feet:"],
      ["V.R.15.a", "Anything unusual"],
      ["V.R.15.b", "Toes: number and webbing"],
      ["V.R.15.c", "Creases"],
      ["V.R.16", "Arms, both sides alike:"],
      ["V.R.16.a", "Shape"],
      ["V.R.16.b", "Movement"],
      ["V.R.17", "Hands:"],
      ["V.R.17.a", "Fingers: number and webbing"],
      ["V.R.17.b", "Finger shape"],
      ["V.R.17.c", "Palm creases"],
      ["V.R.17.d", "Nail length"],
      ["V.R.18", "Baby's back:"],
      ["V.R.18.a", "Hips even and moving well"],
      ["V.R.18.b", "Spine:"],
      ["V.R.18.b.1", "Dimples"],
      ["V.R.18.b.2", "Openings"],
      ["V.R.18.b.3", "Straight"],
      ["V.R.19", "Tone and flexed limbs"],
      ["V.R.20", "Reflexes:"],
      ["V.R.20.a", "Suck"],
      ["V.R.20.b", "Moro"],
      ["V.R.20.c", "Babinski"],
      ["V.R.20.d", "Plantar and palmar"],
      ["V.R.20.e", "Stepping"],
      ["V.R.20.f", "Grasp"],
      ["V.R.20.g", "Rooting"],
      ["V.R.20.h", "Blink"],
      ["V.R.21", "Skin:"],
      ["V.R.21.a", "Color"],
      ["V.R.21.b", "Sores or lesions"],
      ["V.R.21.c", "Birthmarks"],
      ["V.R.21.d", "Milia"],
      ["V.R.21.e", "Vernix"],
      ["V.R.21.f", "Lanugo"],
      ["V.R.21.g", "Peeling"],
      ["V.R.21.h", "Rashes"],
      ["V.R.21.i", "Bruising"],
      ["V.R.21.j", "Mongolian spots"],
      ["V.R.22", "Length"],
      ["V.R.23", "Weight"],
      ["V.R.24", "Temperature"],
      ["V.S", "Baby's gestational age"],
      ["V.T", "Eye ointment, with parents' consent", "*"],
      ["V.U", "Vitamin K, with parents' consent", "*"],
      ["V.V", "GBS status, signs and follow-up plan"],
      ["VI", "Postpartum"],
      ["VI.A", "Body and emotional changes after birth, including involution"],
      ["VI.B", "Checks client and baby at:"],
      ["VI.B.1", "Days 1 to 2"],
      ["VI.B.2", "Days 3 to 4"],
      ["VI.B.3", "Weeks 1 to 2"],
      ["VI.B.4", "Weeks 3 to 4"],
      ["VI.B.5", "Weeks 5 to 6"],
      ["VI.C", "Postpartum checks and teaching:"],
      ["VI.C.1", "How the client says they're doing"],
      ["VI.C.2", "Normal lochia vs worrisome bleeding"],
      ["VI.C.3", "Periods returning"],
      ["VI.C.4", "Vitals, digestion, bowels and bladder"],
      ["VI.C.5", "Bladder or rectal prolapse"],
      ["VI.C.6", "Pelvic floor strength"],
      ["VI.C.7", "Uterus shrinking, ovaries and cervix"],
      ["VI.C.8", "Vulva, vagina, perineum and anus"],
      ["VI.C.9", "Emotional adjustment:"],
      ["VI.C.9.a", "Mild postpartum depression"],
      ["VI.C.9.b", "Support from family and friends"],
      ["VI.C.9.c", "Extra visits or calls"],
      ["VI.C.9.d", "Worsening depression or psychosis"],
      ["VI.C.9.e", "Depression resources and closer follow-up"],
      ["VI.D", "Postpartum problems: recognize, manage or refer"],
      ["VI.D.1", "Uterine infection", "*"],
      ["VI.D.2", "Bladder infection", "*"],
      ["VI.D.3", "Infected tear or incision", "*"],
      ["VI.D.4", "Postpartum bleeding", "*"],
      ["VI.D.5", "Leg clots", "*"],
      ["VI.D.6", "Diastasis recti", "*"],
      ["VI.D.7", "Pubic bone separation", "*"],
      ["VI.D.8", "Postpartum pre-eclampsia", "*"],
      ["VI.E", "Newborn jaundice:"],
      ["VI.E.1", "Jaundice in first 24 hours: refer or consult"],
      ["VI.E.2", "Normal jaundice after 24 hours"],
      ["VI.E.3", "Feeding every two hours"],
      ["VI.E.4", "Indirect sunlight through a window"],
      ["VI.E.5", "Sleepiness and hydration"],
      ["VI.E.6", "Consult or refer if worse"],
      ["VI.F", "Care of circumcised penis"],
      ["VI.G", "Care of intact penis"],
      ["VI.H", "Breastfeeding care:"],
      ["VI.H.1", "Things that can affect breastfeeding or milk:"],
      ["VI.H.1.a", "Environment"],
      ["VI.H.1.b", "Biology"],
      ["VI.H.1.c", "Work"],
      ["VI.H.1.d", "Medications"],
      ["VI.H.2", "Baby's suck, lips and tongue"],
      ["VI.H.3", "Breasts and nipples"],
      ["VI.H.4", "Sore nipples:"],
      ["VI.H.4.a", "Air-dries nipples"],
      ["VI.H.4.b", "Switches positions"],
      ["VI.H.4.c", "Creams and topicals"],
      ["VI.H.4.d", "Breastmilk on nipples"],
      ["VI.H.4.e", "Flanged lips"],
      ["VI.H.4.f", "Latch"],
      ["VI.H.4.g", "Tongue tie"],
      ["VI.H.4.h", "Suck"],
      ["VI.H.4.i", "Swallow"],
      ["VI.H.5", "Thrush on nipples:"],
      ["VI.H.5.a", "Dries after feeds", "*"],
      ["VI.H.5.b", "Natural remedies", "*"],
      ["VI.H.5.c", "Medical treatment", "*"],
      ["VI.H.6", "Mastitis:"],
      ["VI.H.6.a", "Immune support:"],
      ["VI.H.6.a.1", "Food and fluids"],
      ["VI.H.6.a.2", "Natural remedies"],
      ["VI.H.6.b", "Varies feeding positions"],
      ["VI.H.6.c", "Herbal compresses"],
      ["VI.H.6.d", "Warmth, bath or shower"],
      ["VI.H.6.e", "Rest"],
      ["VI.H.6.f", "Signs of infection"],
      ["VI.H.6.g", "Empties breasts each feed"],
      ["VI.H.6.h", "Massages sore spots"],
      ["VI.H.6.i", "Refers to lactation help"],
      ["VI.I", "Birth control and family planning"],
      ["VI.J", "Asks for client feedback"],
      ["VII", "Well-baby care"],
      ["VII.A", "Baby care to six weeks"],
      ["VII.B", "How babies adjust to life outside:"],
      ["VII.B.1", "Baby's basic needs"],
      ["VII.B.2", "Normal and unusual baby behavior and vitals"],
      ["VII.B.3", "Normal growth and development"],
      ["VII.C", "Baby check:"],
      ["VII.C.1", "Temperature"],
      ["VII.C.2", "Heart rate and rhythm"],
      ["VII.C.3", "Breathing"],
      ["VII.C.4", "Weight gain"],
      ["VII.C.5", "Length"],
      ["VII.C.6", "Head size"],
      ["VII.C.7", "Muscle response"],
      ["VII.C.8", "Alertness"],
      ["VII.C.9", "Sleep and wake"],
      ["VII.C.10", "Feeding"],
      ["VII.C.11", "Wet and dirty diapers"],
      ["VII.C.12", "Skin"],
      ["VII.C.13", "Jaundice"],
      ["VII.C.14", "Cord"],
      ["VII.D", "Family and cultural newborn traditions"],
      ["VII.E", "Advises on:"],
      ["VII.E.1", "Diaper rash"],
      ["VII.E.2", "Cradle cap"],
      ["VII.E.3", "Heat rash"],
      ["VII.E.4", "Colic"],
      ["VII.E.5", "Cord care"],
      ["VII.F", "Recognizes newborn problems:"],
      ["VII.F.1", "Infection", "*"],
      ["VII.F.2", "Heart or breathing problems", "*"],
      ["VII.F.3", "Blood sugar problems", "*"],
      ["VII.F.4", "Birth defects", "*"],
      ["VII.F.5", "Not thriving", "*"],
      ["VII.F.6", "Vitamin K deficiency bleeding", "*"],
      ["VII.F.7", "Polycythemia", "*"],
      ["VII.F.8", "Signs of abuse", "*"],
      ["VII.F.9", "Dehydration", "*"],
      ["VII.G", "Normal jaundice after 24 hours:"],
      ["VII.G.1", "Feeding every two hours"],
      ["VII.G.2", "Indirect sunlight through a window"],
      ["VII.G.3", "Sleepiness and hydration"],
      ["VII.G.4", "Consult or refer for more testing"],
      ["VII.H", "Ongoing baby care referrals:"],
      ["VII.H.1", "Newborn metabolic screen", "*"],
      ["VII.H.2", "Hearing screen", "*"],
      ["VII.H.3", "CCHD pulse ox screen", "*"],
      ["VII.H.4", "Alternative practitioners"],
      ["VII.H.5", "Helps choose a pediatrician or family doctor"],
      ["VII.H.6", "Vaccination choices and providers"],
      ["VII.I", "Supports families through loss", "*"],
      ["VII.J", "Supports families of transferred or special-needs babies", "*"],
      ["VII.K", "Welcomes baby into the family"]
    ]
  },

  // How Form 201 items come up after a log ("Anything new today?").
  // From the "Form 201 Record Mapping" Sheet (Groups and By Group tabs), approved by Tiney Dec 7 2026.
  //   kind: "group" (skill group: tapping it ticks all its items), "complication" or "complaint"
  //         (each brings up only its own items to tap), "byDay" (postpartum visit timing, ticked from days after birth).
  //   types: the visits it fits: initial (initial prenatal), prenatal, birth, newborn-exam, postpartum.
  //   bundles: the routine visit buttons that tick this group.
  //   subs: subheadings inside a big group. also: items a complaint also brings up (Tiney's co-occurring conditions).
  form201Log: {
    columnByRole: { observer: "k", assistant: "k", primary: "s" },
    bundles: { initial: "Routine initial prenatal", prenatal: "Routine prenatal", birth: "Routine birth",
               "newborn-exam": "Routine newborn exam", postpartum: "Routine postpartum" },
    // Postpartum visit timing items, by days after birth (a visit within 24 hours counts as day 1)
    postpartumDays: [[1, 2, "VI.B.1"], [3, 4, "VI.B.2"], [5, 14, "VI.B.3"], [15, 28, "VI.B.4"], [29, 42, "VI.B.5"]],
    groups: [
      {"name": "Auto-dated by visit day", "kind": "byDay", "types": ["postpartum"], "bundles": ["postpartum"], "items": ["VI.B.1", "VI.B.2", "VI.B.3", "VI.B.4", "VI.B.5"]},
      {"name": "Baby check", "kind": "group", "types": ["postpartum"], "bundles": ["postpartum"], "items": ["VI.F", "VI.G", "VII.A", "VII.C.1", "VII.C.2", "VII.C.3", "VII.C.4", "VII.C.5", "VII.C.6", "VII.C.7", "VII.C.8", "VII.C.9", "VII.C.10", "VII.C.11", "VII.C.12", "VII.C.14"]},
      {"name": "Birth reporting", "kind": "group", "types": ["birth"], "items": ["I.K.10"]},
      {"name": "Birth site & birth planning", "kind": "group", "types": ["birth", "prenatal"], "items": ["I.H.1", "I.H.2", "I.H.3", "IV.E.27", "IV.E.28"]},
      {"name": "Blood draws, cultures, IV & injections", "kind": "group", "types": ["birth", "initial", "newborn-exam", "prenatal"], "bundles": ["initial"], "items": ["II.D.9", "II.G.6", "II.G.11", "II.H", "II.I", "II.J", "II.K"]},
      {"name": "Breastfeeding assessment & counseling", "kind": "group", "types": ["postpartum"], "bundles": ["postpartum"], "items": ["VI.H.1.a", "VI.H.1.b", "VI.H.1.c", "VI.H.1.d", "VI.H.2", "VI.H.3"]},
      {"name": "Charting", "kind": "group", "types": ["birth", "postpartum", "prenatal"], "bundles": ["initial", "prenatal", "birth", "postpartum"], "items": ["I.K.9"]},
      {"name": "Client feedback", "kind": "group", "types": ["postpartum"], "items": ["VI.J"]},
      {"name": "Cord care at birth", "kind": "group", "types": ["birth"], "bundles": ["birth"], "items": ["II.G.16", "V.K.5.a", "V.K.5.b", "V.K.5.c"]},
      {"name": "Early labor & labor support", "kind": "group", "types": ["birth"], "bundles": ["birth"], "items": ["V.C.1", "V.C.2", "V.C.3", "V.D", "V.H"]},
      {"name": "Family planning", "kind": "group", "types": ["postpartum"], "items": ["VI.I"]},
      {"name": "First breastfeed", "kind": "group", "types": ["birth", "postpartum"], "bundles": ["birth"], "items": ["V.Q.1", "V.Q.2", "V.Q.3", "V.Q.4", "V.Q.5", "V.Q.6", "V.Q.7", "V.Q.8", "V.Q.9", "V.Q.10", "V.Q.11"]},
      {"name": "Immediate postpartum check", "kind": "group", "types": ["birth", "postpartum"], "bundles": ["birth"], "items": ["V.P.1.a", "V.P.3", "V.P.4", "V.P.5"]},
      {"name": "Informed choice & shared decisions", "kind": "group", "types": ["birth", "postpartum", "prenatal"], "items": ["I.J.2", "I.K.1", "I.K.7"]},
      {"name": "Initial visit", "kind": "group", "types": ["initial"], "bundles": ["initial"], "items": ["III.A.1", "III.A.3", "III.A.4", "III.A.5", "III.A.6", "III.A.8", "III.A.12.a", "III.A.12.b", "III.A.12.c", "III.A.12.d", "III.A.12.e", "III.A.12.f", "III.A.12.g", "III.A.12.h", "III.A.13.a", "III.A.13.b", "III.A.13.c", "III.A.13.d", "III.A.7.a", "III.A.7.b", "III.A.7.c", "III.A.7.d", "III.A.7.e", "III.A.7.f", "III.A.7.g", "III.A.7.h", "III.A.7.i", "III.A.2", "III.A.9", "III.A.10", "III.A.11", "III.B.2", "III.B.3", "III.B.4", "III.B.5", "III.B.6", "III.B.7", "III.B.8", "III.B.9", "III.B.10", "III.B.11", "III.B.12", "III.B.13", "III.B.16"], "subs": [["Health & family history", ["III.A.1", "III.A.3", "III.A.4", "III.A.5", "III.A.6", "III.A.8", "III.A.12.a", "III.A.12.b", "III.A.12.c", "III.A.12.d", "III.A.12.e", "III.A.12.f", "III.A.12.g", "III.A.12.h", "III.A.13.a", "III.A.13.b", "III.A.13.c", "III.A.13.d"]], ["Reproductive history", ["III.A.7.a", "III.A.7.b", "III.A.7.c", "III.A.7.d", "III.A.7.e", "III.A.7.f", "III.A.7.g", "III.A.7.h", "III.A.7.i"]], ["Psychosocial & mental health history", ["III.A.2", "III.A.9", "III.A.10", "III.A.11"]], ["Initial physical exam", ["III.B.2", "III.B.3", "III.B.4", "III.B.5", "III.B.6", "III.B.7", "III.B.8", "III.B.9", "III.B.10", "III.B.11", "III.B.12", "III.B.13", "III.B.16"]]]},
      {"name": "Jaundice check", "kind": "group", "types": ["postpartum"], "bundles": ["postpartum"], "items": ["VI.E.2", "VI.E.3", "VI.E.4", "VI.E.5", "VI.E.6", "VII.C.13", "VII.G.1", "VII.G.2", "VII.G.3", "VII.G.4"]},
      {"name": "Lab results review", "kind": "group", "types": ["initial", "prenatal"], "items": ["II.L.1", "II.L.2", "II.L.3", "II.L.4", "II.L.5", "II.L.6", "II.L.7", "II.L.8", "II.L.9", "II.L.10", "II.L.11", "II.L.12", "II.L.13", "II.L.14", "II.L.15", "II.L.16", "II.L.17", "II.L.18", "II.L.19", "II.L.20", "II.L.21", "II.L.22", "IV.D.4.i", "IV.D.4.j"]},
      {"name": "Labor assessment", "kind": "group", "types": ["birth", "prenatal"], "bundles": ["birth"], "items": ["II.G.1", "II.G.7", "V.E.1", "V.E.2", "V.E.3", "V.E.4", "V.E.5", "V.E.6", "V.E.7", "V.F"]},
      {"name": "Newborn care counseling", "kind": "group", "types": ["postpartum"], "items": ["VII.D", "VII.E.1", "VII.E.2", "VII.E.3", "VII.E.4", "VII.E.5", "VII.K"]},
      {"name": "Newborn exam", "kind": "group", "types": ["birth", "newborn-exam", "prenatal"], "bundles": ["newborn-exam"], "items": ["V.R.1.a", "V.R.1.b", "V.R.1.c", "V.R.1.d", "V.R.1.e", "V.R.1.f", "V.R.2.a", "V.R.2.b", "V.R.2.c", "V.R.2.d", "V.R.2.e", "V.R.2.f", "V.R.2.g", "V.R.2.h", "V.R.3.a", "V.R.3.b", "V.R.3.c", "V.R.3.d", "V.R.4.a", "V.R.4.b", "V.R.4.c", "V.R.4.d", "V.R.4.e", "V.R.4.f", "V.R.5.a", "V.R.5.b", "V.R.6.a", "V.R.6.b", "V.R.6.c", "V.R.6.d", "V.R.7.a", "V.R.7.b", "V.R.8.a", "V.R.8.b", "V.R.8.c", "V.R.8.d", "V.R.8.e", "V.R.9.a", "V.R.9.b", "V.R.10.a", "V.R.10.b", "V.R.10.c", "V.R.10.d", "V.R.10.e", "V.R.11.a", "V.R.11.b", "V.R.12.a", "V.R.12.b", "V.R.12.c.1", "V.R.12.c.2", "V.R.12.c.3", "V.R.12.d.1", "V.R.12.d.2", "V.R.12.e.1", "V.R.12.e.2", "V.R.13", "V.R.14.a", "V.R.14.b", "V.R.14.c", "V.R.15.a", "V.R.15.b", "V.R.15.c", "V.R.16.a", "V.R.16.b", "V.R.17.a", "V.R.17.b", "V.R.17.c", "V.R.17.d", "V.R.18.a", "V.R.18.b.1", "V.R.18.b.2", "V.R.18.b.3", "V.R.19", "V.R.20.a", "V.R.20.b", "V.R.20.c", "V.R.20.d", "V.R.20.e", "V.R.20.f", "V.R.20.g", "V.R.20.h", "V.R.21.a", "V.R.21.b", "V.R.21.c", "V.R.21.d", "V.R.21.e", "V.R.21.f", "V.R.21.g", "V.R.21.h", "V.R.21.i", "V.R.21.j", "II.G.13", "V.R.22", "V.R.23", "V.R.24", "V.K.6", "V.S"], "subs": [["Head & neck", ["V.R.1.a", "V.R.1.b", "V.R.1.c", "V.R.1.d", "V.R.1.e", "V.R.1.f", "V.R.2.a", "V.R.2.b", "V.R.2.c", "V.R.2.d", "V.R.2.e", "V.R.2.f", "V.R.2.g", "V.R.2.h", "V.R.3.a", "V.R.3.b", "V.R.3.c", "V.R.3.d", "V.R.4.a", "V.R.4.b", "V.R.4.c", "V.R.4.d", "V.R.4.e", "V.R.4.f", "V.R.5.a", "V.R.5.b", "V.R.6.a", "V.R.6.b", "V.R.6.c", "V.R.6.d"]], ["Chest & abdomen", ["V.R.7.a", "V.R.7.b", "V.R.8.a", "V.R.8.b", "V.R.8.c", "V.R.8.d", "V.R.8.e", "V.R.9.a", "V.R.9.b", "V.R.10.a", "V.R.10.b", "V.R.10.c", "V.R.10.d", "V.R.10.e", "V.R.11.a", "V.R.11.b"]], ["Genitalia", ["V.R.12.a", "V.R.12.b", "V.R.12.c.1", "V.R.12.c.2", "V.R.12.c.3", "V.R.12.d.1", "V.R.12.d.2", "V.R.12.e.1", "V.R.12.e.2"]], ["Hips, limbs & spine", ["V.R.13", "V.R.14.a", "V.R.14.b", "V.R.14.c", "V.R.15.a", "V.R.15.b", "V.R.15.c", "V.R.16.a", "V.R.16.b", "V.R.17.a", "V.R.17.b", "V.R.17.c", "V.R.17.d", "V.R.18.a", "V.R.18.b.1", "V.R.18.b.2", "V.R.18.b.3"]], ["Tone & reflexes", ["V.R.19", "V.R.20.a", "V.R.20.b", "V.R.20.c", "V.R.20.d", "V.R.20.e", "V.R.20.f", "V.R.20.g", "V.R.20.h"]], ["Skin", ["V.R.21.a", "V.R.21.b", "V.R.21.c", "V.R.21.d", "V.R.21.e", "V.R.21.f", "V.R.21.g", "V.R.21.h", "V.R.21.i", "V.R.21.j"]], ["Measurements", ["II.G.13", "V.R.22", "V.R.23", "V.R.24"]], ["Gestational age", ["V.K.6", "V.S"]]]},
      {"name": "Newborn meds (eye ointment, Vitamin K)", "kind": "group", "types": ["birth", "newborn-exam"], "items": ["II.D.4", "II.D.7", "V.T", "V.U"]},
      {"name": "Newborn screenings", "kind": "group", "types": ["newborn-exam", "postpartum"], "items": ["VII.H.1", "VII.H.2", "VII.H.3"]},
      {"name": "Newborn transition at birth", "kind": "group", "types": ["birth", "newborn-exam"], "bundles": ["birth"], "items": ["V.K.1.a", "V.K.1.b", "V.K.1.c.1", "V.K.1.c.2", "V.K.1.c.3", "V.K.1.c.4", "V.K.1.c.5", "V.K.1.c.6", "V.K.1.c.7", "V.K.1.d", "V.K.1.e", "V.K.7"]},
      {"name": "Oxygen", "kind": "group", "types": ["birth"], "items": ["II.D.2", "II.G.22"]},
      {"name": "Pediatric referral counseling", "kind": "group", "types": ["postpartum"], "items": ["VII.H.4", "VII.H.5", "VII.H.6"]},
      {"name": "Pelvic & speculum exam", "kind": "group", "types": ["initial"], "bundles": ["initial"], "items": ["II.G.20", "III.B.1", "III.B.14", "III.B.15"]},
      {"name": "Perineal assessment", "kind": "group", "types": ["birth"], "bundles": ["birth"], "items": ["V.P.2.a", "V.P.2.b", "V.P.2.c", "V.P.2.d", "V.P.2.e", "V.P.2.f"]},
      {"name": "Postpartum emotional check-in", "kind": "group", "types": ["postpartum"], "bundles": ["postpartum"], "items": ["VI.C.9.b", "VI.C.9.c"]},
      {"name": "Postpartum exam", "kind": "group", "types": ["postpartum"], "bundles": ["postpartum"], "items": ["VI.A", "VI.C.1", "VI.C.2", "VI.C.3", "VI.C.4", "VI.C.5", "VI.C.6", "VI.C.7", "VI.C.8"]},
      {"name": "Prenatal", "kind": "group", "types": ["birth", "newborn-exam", "postpartum", "prenatal"], "bundles": ["prenatal"], "items": ["IV.A", "II.G.14", "II.G.19", "II.G.21", "II.G.23", "IV.D.4.a", "IV.D.4.b", "IV.D.10", "II.G.15", "IV.D.5.a", "IV.D.5.b", "IV.D.5.c", "IV.D.5.d", "IV.D.5.e", "IV.D.5.f", "IV.D.5.g", "IV.D.5.h", "IV.D.5.i", "II.G.17", "II.G.18", "IV.D.7.a", "IV.D.7.c", "IV.D.8.a", "IV.D.8.b", "IV.D.8.c", "IV.D.8.d", "II.G.12", "IV.D.6", "IV.D.7.b", "IV.D.2", "IV.D.9", "IV.D.11", "IV.D.12", "IV.D.4.c", "IV.D.4.d", "IV.D.4.e", "IV.D.4.f", "IV.D.4.g", "IV.D.4.h", "IV.D.4.k", "IV.D.1", "IV.D.3", "IV.D.13.a", "IV.D.13.b", "IV.D.13.c", "IV.D.13.d"], "subs": [["Routine prenatal care", ["IV.A"]], ["Vital signs", ["II.G.14", "II.G.19", "II.G.21", "II.G.23", "IV.D.4.a", "IV.D.4.b", "IV.D.10"]], ["Urinalysis", ["II.G.15", "IV.D.5.a", "IV.D.5.b", "IV.D.5.c", "IV.D.5.d", "IV.D.5.e", "IV.D.5.f", "IV.D.5.g", "IV.D.5.h", "IV.D.5.i"]], ["Fetal heart tones", ["II.G.17", "II.G.18", "IV.D.7.a", "IV.D.7.c"]], ["Fetal palpation (Leopold's)", ["IV.D.8.a", "IV.D.8.b", "IV.D.8.c", "IV.D.8.d"]], ["Due date & dating", ["II.G.12", "IV.D.6", "IV.D.7.b"]], ["Maternal physical check", ["IV.D.2", "IV.D.9", "IV.D.11", "IV.D.12"]], ["Maternal wellness check", ["IV.D.4.c", "IV.D.4.d", "IV.D.4.e", "IV.D.4.f", "IV.D.4.g", "IV.D.4.h", "IV.D.4.k"]], ["Psychosocial check-in", ["IV.D.1", "IV.D.3"]], ["Prenatal education", ["IV.D.13.a", "IV.D.13.b", "IV.D.13.c", "IV.D.13.d"]]]},
      {"name": "Referrals & resources", "kind": "group", "types": ["birth", "postpartum", "prenatal"], "items": ["I.D", "I.E"]},
      {"name": "Second stage & catch", "kind": "group", "types": ["birth"], "bundles": ["birth"], "items": ["II.G.3", "II.G.5", "II.G.8", "V.J.1", "V.J.2", "V.J.3", "V.J.4", "V.J.5", "V.J.6", "V.J.7"]},
      {"name": "Supplement & non-allopathic counseling", "kind": "group", "types": ["prenatal"], "items": ["II.B", "II.C"]},
      {"name": "Suturing", "kind": "group", "types": ["birth"], "items": ["II.D.1", "II.G.9", "V.P.2.g.1", "V.P.2.g.2", "V.P.2.g.3", "V.P.2.g.4", "V.P.2.g.5", "V.P.2.g.6", "V.P.2.g.7"]},
      {"name": "Third stage & placenta", "kind": "group", "types": ["birth"], "bundles": ["birth"], "items": ["V.L.1.a", "V.L.1.b", "V.L.1.c", "V.L.1.d", "V.L.1.e", "V.L.2.a", "V.L.2.b", "V.L.2.c", "V.L.2.d", "V.L.2.e", "V.L.2.f", "V.M"]},
      {"name": "Ultrasound & testing counseling", "kind": "group", "types": ["prenatal"], "items": ["II.E", "II.F"]},
      {"name": "Universal precautions", "kind": "group", "types": ["birth", "newborn-exam", "postpartum", "prenatal"], "bundles": ["initial", "prenatal", "birth", "postpartum"], "items": ["II.A.1", "II.A.2", "II.A.3"]},
      {"name": "Waterbirth", "kind": "group", "types": ["birth", "prenatal"], "items": ["V.C.4.a", "V.C.4.b", "V.C.4.c"]},
      {"name": "Sleep difficulties", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.1"], "also": [["IV.D.1", "IV.D.3"]]},
      {"name": "Nausea/vomiting", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.2"], "also": [["IV.D.5.d"]]},
      {"name": "Fatigue", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.3"], "also": [["II.L.1", "IV.D.4.i"], ["IV.D.4.c", "IV.D.4.d", "IV.D.4.e", "IV.D.4.f", "IV.D.4.g", "IV.D.4.h", "IV.D.4.k"]]},
      {"name": "Sciatic nerve pain", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.4"]},
      {"name": "Breast tenderness", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.5"], "also": [["IV.D.4.c", "IV.D.4.d", "IV.D.4.e", "IV.D.4.f", "IV.D.4.g", "IV.D.4.h", "IV.D.4.k"]]},
      {"name": "Skin itchiness", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.6"], "also": [["IV.E.21"]]},
      {"name": "Vaginal yeast infection", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.7"], "also": [["IV.D.2"], ["II.D.9", "II.G.6", "II.G.11", "II.H", "II.I", "II.J", "II.K"]]},
      {"name": "Bacterial vaginosis", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.8"], "also": [["IV.D.2"], ["II.D.9", "II.G.6", "II.G.11", "II.H", "II.I", "II.J", "II.K"], ["IV.E.17.a.1", "IV.E.17.a.2", "IV.E.17.a.3", "IV.E.17.a.4", "IV.E.17.a.5", "IV.E.17.b", "IV.E.17.c"]]},
      {"name": "Symptoms of anemia", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.9"], "also": [["II.L.1", "IV.D.4.i"]]},
      {"name": "Indigestion/heartburn", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.10"], "also": [["IV.E.3"]]},
      {"name": "Constipation", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.11"]},
      {"name": "Hemorrhoids", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.12"]},
      {"name": "Carpal tunnel syndrome", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.13"], "also": [["IV.D.12"]]},
      {"name": "Round ligament pain", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.14"]},
      {"name": "Headache", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.15"], "also": [["IV.E.3"], ["IV.E.2"]]},
      {"name": "Leg cramps", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.16"], "also": [["IV.E.9", "VI.D.5"]]},
      {"name": "Backache", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.17"], "also": [["IV.E.18.a", "IV.E.18.b", "IV.E.18.c"], ["IV.E.5", "VI.D.2"]]},
      {"name": "Varicose veins", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.18"], "also": [["IV.E.9", "VI.D.5"]]},
      {"name": "Sexual changes", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.19"]},
      {"name": "Emotional changes", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.20"], "also": [["IV.D.1", "IV.D.3"]]},
      {"name": "Fluid retention/swelling", "kind": "complaint", "types": ["prenatal"], "items": ["IV.D.13.e.21"], "also": [["IV.E.3"], ["IV.E.2"], ["IV.D.12"]]},
      {"name": "Postpartum hemorrhage", "kind": "complication", "types": ["birth", "postpartum"], "items": ["II.D.3", "II.D.5", "II.D.10", "V.N.1.a", "V.N.1.b", "V.N.1.c", "V.N.1.d", "V.N.1.e", "V.N.1.f", "V.N.1.g", "V.N.1.h", "V.O.1", "V.O.2", "V.O.3", "V.O.4", "V.O.5", "V.O.6", "V.O.7", "V.O.8", "V.O.9", "V.O.10", "V.O.11", "VI.D.4"]},
      {"name": "Rh negative", "kind": "complication", "types": ["postpartum", "prenatal"], "items": ["II.D.6"]},
      {"name": "GBS positive", "kind": "complication", "types": ["birth", "newborn-exam"], "items": ["II.D.8", "V.V"]},
      {"name": "Newborn resuscitation", "kind": "complication", "types": ["birth"], "items": ["II.G.2", "II.G.24", "V.K.2"]},
      {"name": "Meconium", "kind": "complication", "types": ["birth"], "items": ["II.G.4", "V.I.7.a", "V.I.7.b", "V.K.4"]},
      {"name": "Bladder distension", "kind": "complication", "types": ["birth"], "items": ["II.G.10", "V.P.1.b"]},
      {"name": "Antepartum bleeding", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.1"]},
      {"name": "Pregnancy-induced hypertension", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.2"]},
      {"name": "Pre-eclampsia", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.3"]},
      {"name": "Gestational diabetes", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.4"]},
      {"name": "Urinary tract infection", "kind": "complication", "types": ["postpartum", "prenatal"], "items": ["IV.E.5", "VI.D.2"]},
      {"name": "Fetal growth concern", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.6", "IV.E.7", "IV.E.8"]},
      {"name": "Thrombophlebitis", "kind": "complication", "types": ["postpartum", "prenatal"], "items": ["IV.E.9", "VI.D.5"]},
      {"name": "Amniotic fluid concern", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.10", "IV.E.11"]},
      {"name": "Breech", "kind": "complication", "types": ["birth", "prenatal"], "items": ["IV.E.12.a", "IV.E.12.b.1", "IV.E.12.b.2", "IV.E.12.b.3", "IV.E.12.c", "V.I.3.a.1", "V.I.3.a.2"]},
      {"name": "Twins", "kind": "complication", "types": ["birth", "prenatal"], "items": ["IV.E.13.a", "IV.E.13.b", "V.I.4.a", "V.I.4.b", "V.I.4.c"]},
      {"name": "Posterior position", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.14.a", "IV.E.14.b", "IV.E.14.c"]},
      {"name": "VBAC", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.15.a", "IV.E.15.b", "IV.E.15.c", "IV.E.15.d.1", "IV.E.15.d.2", "IV.E.15.d.3", "IV.E.15.d.4", "IV.E.15.d.5", "IV.E.15.d.6", "IV.E.15.d.7"]},
      {"name": "Uterine rupture", "kind": "complication", "types": ["birth", "prenatal"], "items": ["IV.E.16", "V.I.9.a"]},
      {"name": "Preterm risk", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.17.a.1", "IV.E.17.a.2", "IV.E.17.a.3", "IV.E.17.a.4", "IV.E.17.a.5", "IV.E.17.b", "IV.E.17.c"]},
      {"name": "Preterm labor", "kind": "complication", "types": ["birth", "prenatal"], "items": ["IV.E.18.a", "IV.E.18.b", "IV.E.18.c"]},
      {"name": "Post-dates", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.19.a", "IV.E.19.b", "IV.E.19.c", "IV.E.19.d", "IV.E.19.e", "IV.E.19.f.1", "IV.E.19.f.2", "IV.E.19.f.3", "IV.E.20"]},
      {"name": "Cholestasis", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.21"]},
      {"name": "Prior pregnancy conditions", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.22"]},
      {"name": "Ectopic or molar pregnancy", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.23.a"]},
      {"name": "Placental abruption", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.23.b"]},
      {"name": "Placenta previa", "kind": "complication", "types": ["prenatal"], "items": ["IV.E.23.c"]},
      {"name": "PROM & PPROM", "kind": "complication", "types": ["birth", "prenatal"], "items": ["IV.E.24", "IV.E.25.a", "IV.E.25.b", "IV.E.25.c", "IV.E.25.d", "IV.E.25.e", "IV.E.25.f", "IV.E.25.g", "IV.E.25.h", "IV.E.25.i", "IV.E.26"]},
      {"name": "Cesarean", "kind": "complication", "types": ["birth", "postpartum", "prenatal"], "items": ["IV.E.29.a", "IV.E.29.b", "IV.E.29.c", "IV.E.29.d.1", "IV.E.29.d.2", "IV.E.29.d.3"]},
      {"name": "Slow or stalled labor", "kind": "complication", "types": ["birth"], "items": ["V.G.1", "V.G.2", "V.G.3", "V.G.4", "V.G.5", "V.G.6", "V.G.7", "V.G.8", "V.G.9"]},
      {"name": "Abnormal fetal heart tones", "kind": "complication", "types": ["birth"], "items": ["V.I.1"]},
      {"name": "Cord prolapse", "kind": "complication", "types": ["birth"], "items": ["V.I.2"]},
      {"name": "Nuchal hand or arm", "kind": "complication", "types": ["birth"], "items": ["V.I.3.b.1", "V.I.3.b.2"]},
      {"name": "Nuchal cord", "kind": "complication", "types": ["birth"], "items": ["V.I.3.c.1", "V.I.3.c.2", "V.I.3.c.3", "V.I.3.c.4"]},
      {"name": "Face or brow presentation", "kind": "complication", "types": ["birth"], "items": ["V.I.3.d.1", "V.I.3.d.2", "V.I.3.d.3", "V.I.3.d.4"]},
      {"name": "Shoulder dystocia", "kind": "complication", "types": ["birth"], "items": ["V.I.5.a", "V.I.5.b.1", "V.I.5.b.2", "V.I.5.b.3", "V.I.5.b.4", "V.I.5.c", "V.I.5.d", "V.I.5.e", "V.I.5.f", "V.I.5.g", "V.I.5.h", "V.I.5.i"]},
      {"name": "Episiotomy", "kind": "complication", "types": ["birth"], "items": ["V.I.6"]},
      {"name": "Maternal exhaustion", "kind": "complication", "types": ["birth"], "items": ["V.I.8.a", "V.I.8.b", "V.I.8.c", "V.I.8.d"]},
      {"name": "Uterine inversion", "kind": "complication", "types": ["birth"], "items": ["V.I.9.b"]},
      {"name": "Amniotic fluid embolism", "kind": "complication", "types": ["birth"], "items": ["V.I.9.c"]},
      {"name": "Stillbirth", "kind": "complication", "types": ["birth"], "items": ["V.I.9.d"]},
      {"name": "Birth defects", "kind": "complication", "types": ["birth", "postpartum"], "items": ["V.K.3", "VII.F.4"]},
      {"name": "Retained placenta", "kind": "complication", "types": ["birth"], "items": ["V.L.2.g", "V.L.2.h"]},
      {"name": "Postpartum depression", "kind": "complication", "types": ["postpartum"], "items": ["VI.C.9.a", "VI.C.9.d", "VI.C.9.e"]},
      {"name": "Uterine infection", "kind": "complication", "types": ["postpartum"], "items": ["VI.D.1"]},
      {"name": "Perineal or incision infection", "kind": "complication", "types": ["postpartum"], "items": ["VI.D.3"]},
      {"name": "Diastasis recti", "kind": "complication", "types": ["postpartum"], "items": ["VI.D.6"]},
      {"name": "Symphysis pubis separation", "kind": "complication", "types": ["postpartum"], "items": ["VI.D.7"]},
      {"name": "Postpartum pre-eclampsia", "kind": "complication", "types": ["postpartum"], "items": ["VI.D.8"]},
      {"name": "Jaundice in first 24 hours", "kind": "complication", "types": ["postpartum"], "items": ["VI.E.1"]},
      {"name": "Sore nipples", "kind": "complication", "types": ["postpartum"], "items": ["VI.H.4.a", "VI.H.4.b", "VI.H.4.c", "VI.H.4.d", "VI.H.4.e", "VI.H.4.f", "VI.H.4.g", "VI.H.4.h", "VI.H.4.i"]},
      {"name": "Thrush", "kind": "complication", "types": ["postpartum"], "items": ["VI.H.5.a", "VI.H.5.b", "VI.H.5.c"]},
      {"name": "Mastitis", "kind": "complication", "types": ["postpartum"], "items": ["VI.H.6.a.1", "VI.H.6.a.2", "VI.H.6.b", "VI.H.6.c", "VI.H.6.d", "VI.H.6.e", "VI.H.6.f", "VI.H.6.g", "VI.H.6.h", "VI.H.6.i"]},
      {"name": "Newborn infection", "kind": "complication", "types": ["postpartum"], "items": ["VII.F.1"]},
      {"name": "Cardio-respiratory abnormality", "kind": "complication", "types": ["postpartum"], "items": ["VII.F.2"]},
      {"name": "Newborn glucose disorder", "kind": "complication", "types": ["postpartum"], "items": ["VII.F.3"]},
      {"name": "Failure to thrive", "kind": "complication", "types": ["postpartum"], "items": ["VII.F.5"]},
      {"name": "Newborn hemorrhagic disease", "kind": "complication", "types": ["postpartum"], "items": ["VII.F.6"]},
      {"name": "Polycythemia", "kind": "complication", "types": ["postpartum"], "items": ["VII.F.7"]},
      {"name": "Non-accidental injury", "kind": "complication", "types": ["postpartum"], "items": ["VII.F.8"]},
      {"name": "Newborn dehydration", "kind": "complication", "types": ["postpartum"], "items": ["VII.F.9"]},
      {"name": "Loss", "kind": "complication", "types": ["birth", "postpartum"], "items": ["VII.I"]},
      {"name": "Newborn transfer", "kind": "complication", "types": ["birth", "postpartum"], "items": ["VII.J"]}
    ]
  },

  // Founding (Tiney, Dec 10 2026): a Home letter and, in Learn, MWC's business courses plus the Skool VIP link
  // (same Skool link as the community for now). Wording approved by Tiney.
  founding: {
    letterTitle: "Welcome, founder.",   // the letter's own opening is the card heading (Tiney, Dec 10 2026)
    letter: [
      "Every birth center, practice and midwifery business you build creates something the profession needs: jobs for midwives, places for students to train, and more families who can choose midwifery care. Founders shape what midwifery looks like in their communities. Your voice carries weight with lawmakers, insurers, hospitals and the next generation of midwives.",
      "We know how much it takes to build something from the ground up, and how few resources there are for it. We're working hard to bring founder tools into this app. Until then, the Midwifery Wisdom business courses and our Skool VIP community are in Learn to support you now."
    ],
    coursesTitle: "Midwifery Wisdom business courses",
    courses: [
      { name: "Start Right", text: "The foundations of opening your own midwifery practice: setting up your business, choosing your structure and building systems that keep you legal, organized and sustainable from day one." },
      { name: "Marketing for Midwives", text: "How to reach the families you want to serve. You'll learn about your message, your online presence and referral relationships, and how to tell your story without feeling salesy." },
      { name: "Birth Business Club", text: "An ongoing community for birth business owners. Get support, accountability and fresh ideas from people building practices like yours." },
      { name: "Birth Center Incubator", text: "A guided path from the idea of a birth center to opening day: planning, money, licensing, accreditation, space and team." },
      { name: "How Midwives Make Money", text: "The money side of midwifery: setting your fees, building income streams beyond births, billing and insurance, and paying yourself well." }
    ],
    vipUrl: "https://www.skool.com/midwiferywisdom/about",
    vipLabel: "Join the Midwifery Wisdom Skool VIP ›"
  },

  disclaimer: "This app is a study and tracking companion. It is not affiliated with or endorsed by NARM, and it is not a midwifery education program. It does not sign or verify anything. Your preceptor must still wet-sign NARM's forms in black ink."
};

// Lets the automated tests read this file too.
if (typeof module !== "undefined") module.exports = PEP_RULES;
