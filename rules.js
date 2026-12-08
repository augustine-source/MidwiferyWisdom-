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
      when: { role: ["assistant", "primary"], outcome: "intrapartum-transport" },
      status: "check",
      message: "Not sure: the rules table only covers transports for Phase 1 (where they count). Check with your preceptor how this transport can be documented."
    },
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
      checkWhen: { kind: "birth", role: "primary", setting: ["other", "in-transit"] },
      checkMessage: "Not sure: check with your preceptor whether a birth in transit or in an \"Other\" place counts as a community setting."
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
    minPostpartums: 2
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
  phase4: {
    id: "p4-births",
    label: "Phase 4 (Primary) additional births",
    target: 5,
    afterRequirement: "p3-births",   // Primary births beyond the 20 count here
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
    reminderDays: 60,   // Home warns this many days before a required card expires
    expiringMessage: "Expires soon. Book a renewal class.",
    expiredMessage: "Expired. Renew it before it's needed.",

    // The only two universally required to practice (Tiney). Fixed rows, no add button.
    required: [
      { id: "cpr", label: "Maternal resuscitation, CPR/BLS",
        note: "NARM: adult CPR must be current and include a hands-on part. Online-only does not count." },
      { id: "nrp", label: "Neonatal resuscitation (NRP)",
        note: "NARM: neonatal resuscitation must be current and include a hands-on part. Online-only does not count." }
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

  disclaimer: "This app is a study and tracking companion. It is not affiliated with or endorsed by NARM, and it is not a midwifery education program. It does not sign or verify anything. Your preceptor must still wet-sign NARM's forms in black ink."
};

// Lets the automated tests read this file too.
if (typeof module !== "undefined") module.exports = PEP_RULES;
