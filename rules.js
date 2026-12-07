/*
  PEP RULES TABLE
  ===============
  Every NARM rule the app uses lives in this one file.
  When NARM changes a rule, edit it here. You should not need to touch app.js.

  Source: CLAUDE.md, "NARM PEP rules (verified Dec 2026)".
  Re-check narm.org and info.narm.org before each release.

  How a "when" condition works:
    { role: "primary" }                     -> role must be "primary"
    { setting: ["home", "birth-center"] }   -> setting must be one of these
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
    setting: [
      { value: "home",         label: "Home" },
      { value: "birth-center", label: "Birth center" },
      { value: "hospital",     label: "Hospital" },
      { value: "other",        label: "Other", hint: "For example a car, a roadside or an unplanned place" }
    ],
    outcome: [
      { value: "as-planned",           label: "Born where planned" },
      { value: "intrapartum-transport", label: "Intrapartum transport", hint: "Labor began out of hospital and moved to hospital" },
      { value: "antepartum-referral",  label: "Planned hospital birth after antepartum referral", hint: "Referred before labor began" },
      { value: "born-before-arrival",  label: "Born before arrival", hint: "Baby arrived before the student or midwife got there" }
    ],
    caughtBy: [
      { value: "student",   label: "Me" },
      { value: "preceptor", label: "My preceptor" },
      { value: "other",     label: "Someone else" }
    ],
    country: [
      { value: "us",        label: "United States" },
      { value: "canada",    label: "Canada" },
      { value: "elsewhere", label: "Somewhere else" }
    ]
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

  // ---------- Reasons a birth does not count ----------
  exclusions: [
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
    {
      when: { role: "observer", outcome: "intrapartum-transport" },
      status: "no",
      message: "Intrapartum transports do not count as Phase 1 (Observer) births."
    },
    {
      when: { role: ["assistant", "primary"], outcome: "intrapartum-transport" },
      status: "check",
      message: "Not sure: the rules table only covers transports for Phase 1. Check with your preceptor how this transport can be documented."
    },
    {
      when: { outcome: "born-before-arrival" },
      status: "check",
      message: "Not sure: the baby was born before arrival. Check with your preceptor whether this birth can be documented."
    },
    {
      when: { role: "primary", caughtBy: "other" },
      status: "check",
      message: "Not sure: someone other than you or your preceptor caught the baby. Check with your preceptor how this birth counts."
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
      id: "p1-planned-hospital",
      label: "Phase 1 planned hospital births",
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
      id: "p3-community",
      label: "Phase 3 births in a community setting",
      target: 10,
      when: { kind: "birth", role: "primary", setting: ["home", "birth-center"] },
      checkWhen: { kind: "birth", role: "primary", setting: "other" },
      checkMessage: "Not sure: check with your preceptor whether a birth in an \"Other\" setting counts as a community setting."
    },
    {
      id: "p3-recent",
      label: "Phase 3 births within 3 years before you submit",
      target: 10,
      when: { kind: "birth", role: "primary" },
      withinYears: 3,
      note: "Counts only while this birth is within 3 years of the day you submit Phase 3."
    },
    {
      id: "home-births",
      label: "Home births (any qualifying role)",
      target: 5,
      when: { kind: "birth", setting: "home" }
    },

    // Phase 2 (Assistant) prenatals, newborn exams and postpartums
    { id: "p2-prenatals",         label: "Phase 2 (Assistant) prenatals",        target: 25, when: { kind: "prenatal", role: "assistant" } },
    { id: "p2-initial-prenatals", label: "Phase 2 initial prenatal exams",       target: 3,  when: { kind: "prenatal", role: "assistant", initial: true } },
    { id: "p2-newborn-exams",     label: "Phase 2 (Assistant) newborn exams",    target: 20, when: { kind: "newborn-exam", role: "assistant" } },
    { id: "p2-postpartums",       label: "Phase 2 (Assistant) postpartum visits", target: 10, when: { kind: "postpartum", role: "assistant" } },

    // Phase 3 (Primary) prenatals, newborn exams and postpartums
    { id: "p3-prenatals",         label: "Phase 3 (Primary) prenatals",          target: 75, when: { kind: "prenatal", role: "primary" } },
    { id: "p3-initial-prenatals", label: "Phase 3 initial prenatal exams",       target: 20, when: { kind: "prenatal", role: "primary", initial: true } },
    { id: "p3-newborn-exams",     label: "Phase 3 (Primary) newborn exams",      target: 20, when: { kind: "newborn-exam", role: "primary" } },
    { id: "p3-postpartums",       label: "Phase 3 (Primary) postpartum exams",   target: 40, when: { kind: "postpartum", role: "primary" } }
  ],

  // ---------- Phase 3 birth sub-requirements that need more than one log ----------
  continuityOfCare: {
    id: "p3-coc",
    label: "Phase 3 births with full Continuity of Care",
    target: 5,
    minPrenatals: 5,
    minTrimesters: 2,
    birthAttended: true,
    minNewbornExams: 1,
    minPostpartums: 2
  },
  prenatalBeforeLabor: {
    id: "p3-prenatal-before-labor",
    label: "Phase 3 births with at least one prenatal you did as primary before labor",
    target: 10,
    minPrimaryPrenatals: 1
  },
  // Phase 4: births after the 20 Phase 3 primary births
  phase4: {
    id: "p4-births",
    label: "Phase 4 (Primary) additional births",
    target: 5,
    afterRequirement: "p3-births",
    dueMonthsAfterExam: 6,
    extensionMonths: 6
  },

  // ---------- Timing rules ----------
  timing: {
    newbornExamMaxHoursAfterBirth: 12,
    postpartumMinHoursAfterBirth: 24,   // must be AFTER 24 hours
    postpartumMaxWeeksAfterBirth: 6,
    trimesterStartWeeks: [0, 14, 28],   // weeks of pregnancy where trimesters 1, 2, 3 begin
    initialPrenatalParts: ["intake", "history", "physical"]  // may be spread over more than one early visit
  },

  // ---------- Category order: Assistant work must be complete before Primary work in the same category ----------
  categorySequencing: [
    { kind: "prenatal",     primaryRequires: ["p2-prenatals", "p2-initial-prenatals"] },
    { kind: "newborn-exam", primaryRequires: ["p2-newborn-exams"] },
    { kind: "postpartum",   primaryRequires: ["p2-postpartums"] }
    // Primary prenatals, newborn exams and postpartums may begin before Primary births begin.
  ],

  // ---------- Clinical span (Phases 1 to 3) ----------
  clinicalSpan: {
    minYears: 2,   // under 2 years: a written explanation is required
    maxYears: 10
  },

  // ---------- Preceptors ----------
  preceptorRegistration: {
    requiredBeforeSupervising: true,
    message: "Your preceptor was not confirmed as a NARM Registered Preceptor on this date. Sign-offs from an unregistered preceptor are not valid."
  },

  // ---------- Things this birth may count toward once more is logged ----------
  laterChecks: [
    {
      when: { kind: "birth", role: "primary" },
      message: "Could also count toward Continuity of Care (5 needed): at least 5 prenatals over 2 trimesters, this birth, a newborn exam and at least 2 postpartum exams."
    },
    {
      when: { kind: "birth", role: "primary" },
      message: "Could also count toward births with at least one prenatal you did as primary before labor (10 needed)."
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
      message: "At least 18 of your 20 Assistant births must be done before your first Primary birth. Your preceptor may require more."
    }
  ],

  // ---------- Client codes ----------
  clientCodes: {
    unique: true,
    duplicateMessage: "You have already used this client code. Every birth needs a new code, even with the same client (including twins)."
  },

  // ---------- Shown on every screen ----------
  disclaimer: "This app is a study and tracking companion. It is not affiliated with or endorsed by NARM, and it is not a midwifery education program. It does not sign or verify anything. Your preceptor must still wet-sign NARM's forms in black ink."
};

// Lets the automated tests read this file too.
if (typeof module !== "undefined") module.exports = PEP_RULES;
