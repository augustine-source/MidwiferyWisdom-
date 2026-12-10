# Midwifery Wisdom App — Project Brief

Read this file at the start of every session. It is the source of truth for what we are building and why.

## Who I am
- Tiney (Augustine Colebrook), founder of Midwifery Wisdom Collective (MWC), 25 years in midwifery, former NARM examiner.
- I am not a developer. I am building this with Claude Code and learning as I go.
- Explain what you are doing in plain language, one step at a time. Before any big change, tell me what will change and why.
- Save every working version with Git so we can always roll back.

## What we are building
A phone-first web app for US student midwives on NARM's Portfolio Evaluation Process (PEP) route to the CPM credential.

Core promise: log every clinical experience as it happens, see instantly what it counts toward, catch NARM rule mistakes before they cost a rejection, and arrive at application time with everything correct.

### Build order (do not skip ahead)
1. **Spine: Clinical Journey tracker** (students only). Logging, live rule checks, progress dashboard, deadline tracking.
2. **Form generation.** Fill NARM's own PEP forms with typed data so the preceptor only has to wet-sign. Photo the signed pages back in and check counts match.
3. **Learning layers.** Link logged experiences to study material (domain review, flashcards, MWC labs), a skills map mirroring NARM Form 201, practice exam results by domain, practice documents built over time.
4. **Preceptor view (later).** Invite-only, added without a rebuild. Quarterly evaluations, shared client codes, attended-vs-initialed counts.

Design every early decision so step 4 can be added later without restructuring data.

## Non-negotiable design rules
1. **All NARM rules live in ONE editable rules table/config file**, never scattered through the code. NARM changes rules and forms; updating should mean editing that table, not hunting through code.
2. **Privacy approach (decided Dec 2026):**
   - HIPAA disclaimer at the start (onboarding). Built Dec 8 2026: a one-time welcome screen (wording approved by Tiney; settings.welcomedOn). Add a line about the app password once it exists.
   - The app is password protected; recommend users also password-protect their phones.
   - No clear identifiers: never names, initials, addresses, towns, phone numbers. Client codes only.
   - **Dates ARE stored.** Student records depend on the dates of prenatals, births and exams.
   - Do not add further privacy restrictions or warnings beyond this without Tiney asking.
3. **Track form versions.** NARM revised its forms in July 2025. Students mid-application may be on older versions.
4. **Never imply NARM endorsement.** Not affiliated with NARM. Say so clearly in the app.
5. **The app does not replace signatures.** NARM requires preceptor wet signatures (black ink, hand-signed) on Form 112g and all preceptor-related forms. Digital, typed or stamped signatures are not valid. The app prepares paperwork; it never "signs" or presents logs as verified.
6. **Not a school.** Present it as a study and tracking companion, not a midwifery education program. (State education rules not yet verified.)
7. **Phone-first, neurodivergent-friendly.** Few taps, clear next step, no clutter. Installable from the browser to the home screen (PWA). **No App Store / Google Play versions planned.** Customers reach it through MWC's own links.

## Hosting decisions (Dec 2026)
- Code lives in a GitHub repository.
- Host on Cloudflare Pages (free tier, commercial use allowed), auto-deploying from GitHub.
- The app lives on Tiney's existing domain as a subdomain (planned: app.midwiferywisdom.com). No new domain purchase. Her site is believed to be on Wix; the subdomain is pointed to Cloudflare via DNS records in Wix (or at her domain host if the domain is only pointed to Wix).
- **Before every commit, run `./stamp-version.sh`** (Dec 2026). It gives the version a new number in index.html and version.json so phones load the new files instead of old saved copies (GitHub Pages lets phones keep copies for up to 10 minutes). The page checks version.json when it opens and each time she returns to the app, and reloads once if it is an old copy. If she is in the middle of a form, it shows a "new version is ready" button instead of reloading (Dec 8 2026).
- Walk Tiney through hosting setup step by step, in plain language, when Phase 1 is ready to test on her phone. Do not assume technical knowledge.
- **Branding (Tiney, Dec 8 2026):** MWC "New Branding 2026" palette from the Canva brand kit: purple #8f6bbf, deep purple #4b2d6f, pink #e9468b, light pink #f6c6db, gold #f3ba3a, lavender white #f7f1fb, white, near-black #1f1b24. Deep purple for buttons/links, purple for progress bars, lavender white page background, pink and gold as small accents (active tab line, Next step card), near-black text. Green/red/amber stay for rule meaning. Logo (logo.png, from Tiney's upload) on Home and the welcome screen, as the favicon and home-screen icon, and wherever MWC comes up (MWC courses show the logo, not the letters "MWC").
8. **Get the data model right early.** Changing data structure after real users exist is the hardest kind of revision.

## NARM PEP rules (verified Dec 2026 from narm.org and info.narm.org)

### Roles / phases
| Phase | Role | Requirements |
|---|---|---|
| 1 | Observer | 10 births, any setting, any role (observer, doula, family, friend, beginning student). No supervision required. Transports and unusual locations count as Phase 1 births, but a planned home birth that transports to hospital does NOT count as a planned hospital birth; a planned hospital birth after antepartum referral does. Any person present at the birth other than the applicant can verify. |
| 2 | Assistant Under Supervision (AUS) | 20 births, 25 prenatals (at least 3 initial prenatal exams), 20 newborn exams, 10 postpartum visits. Observation alone does not count. |
| 3 | Primary Under Supervision (PUS) | 20 births, 75 prenatals (20 initial), 20 newborn exams, 40 postpartum exams. |
| 4 | Primary Under Supervision | 5 additional births. Before the exam, or submitted within 6 months of passing (one 6-month extension allowed). |

- Phase 4 is still part of PEP (checked by Tiney on narm.org, Dec 8 2026). An older NARM page (narm.org/req-updates) says it would be eliminated from Jan 1 2025; NARM's current site does not reflect that, so keep Phase 4.

### Phase 1 details (NARM Form 110, June 2025; confirmed by Tiney, Dec 2026)
- "Document attendance at ten births in any setting in any capacity." Location matters only for the 2 planned hospital births (Phase 1) and the 5 home births (Phases 1 to 3 combined).
- Verified by "any witness who was present at the birth"; "anyone other than the applicant present at the birth shall initial this column." This likely includes the mother, though NARM doesn't name her (a fair reading, not an explicit rule).
- Site codes include "O = Other (car, outside, etc.)" alongside home, birth center and hospital.
- The student's own birth can't count.
- Births are listed in chronological order and can't appear on any other phase's form.
- Form 110 can be submitted before or along with Phase 2 or 3.
- **Form 110 filling (decided by Tiney, Dec 8 2026):**
  - The app carries its own copy of NARM's blank Form 110 (June 2025) and types onto it. When NARM revises the form, update the copy and the text positions together.
  - Page 2 (witness names, addresses, phones, emails) stays blank: the student fills it in by hand.
  - Header: last four SSN digits always blank. Name, email and phone stay blank until accounts exist; then they are asked once at sign-up and filled in from then on.
- **Form 110, built Dec 8 2026:** "Fill Form 110 ›" button inside the Phase 1 drop-down on Progress. She picks up to 10 Phase 1 births (first 10 eligible ticked, in date order); the app types client code, date (MM/DD/YYYY), planned setting and actual site (HM, FBC, HL, O) and her role onto its copy of the blank form (forms/narm-form110-2025-06.pdf, from Tiney's download) and downloads the PDF. Positions live in rules.js → forms["110"]. PDF tool: pdf-lib (MIT, vendor/), loaded only when making a form.
  - **10-year window (Tiney, Dec 8 2026; NARM: "Clinical training documented in Phases 1-3 must span a minimum of two years and a maximum of ten years"):** any birth more than 10 years before her most recent Phase 1 to 3 clinical is greyed out and can't be picked, on every phase's form. Do not use old copies of NARM's Candidate Information Booklet hosted elsewhere (e.g. AZDHS, 2012): outdated.
- **Form 111 (Phase 2) decisions (Tiney, Dec 8 2026):**
  - "Skills demonstrated" (last column of 111a-d) is filled from the Form 201 group names dated from that log. If none, the app lists the assist tasks she ticked on the log. It is never left blank when she ticked something.
  - 111a columns (initial prenatal y/n, # prenatal visits, newborn exam y/n, # PP visits): count every visit logged for that client code in any role, and put them with the birth on the form for the phase she was in when the client gave birth (Tiney, Dec 8 2026). Prenatals before the birth date; newborn and postpartum on or after it. NARM doesn't state this outright: worth confirming with NARM's Applications Department.
  - Assistant logs ask "What did you help with?" (tick any). Birth: timekeeping, charting, vitals, set up/clean up, the birth, newborn transition and monitoring. Prenatal: vitals, urinalysis, charting, client education, set up/clean up. Newborn exam: newborn vitals, weight and measurements, charting, parent education. Postpartum: vitals, feeding support, charting, client education, set up/clean up. Lists live in rules.js → options.assistTasks.
  - Preceptor form has optional contact details (street address, city, state, zip, phone, email) for NARM's preceptor list forms (111f and Phase 3's equivalent). These are the preceptor's professional details, not client identifiers.
- **Form 111, built Dec 8 2026:** "Fill Form 111 ›" inside the Phase 2 drop-down on Progress. One screen with four lists (111a births up to 20, 111b prenatals up to 25, 111c newborn exams up to 20, 111d postpartums up to 10), first eligible ones ticked, date order, 10-year window greyed out. Warnings: fewer than 3 initial prenatals on 111b; more than 4 transports on 111a. The PDF is the whole form (all 8 pages, Tiney: "print any parts we aren't touching"): 111a-d filled (111a totals row added up), 111f lists the preceptors linked to the picked logs with their contact details, and one blank 111g per preceptor (Tiney, Dec 8 2026). 111e, initials and signatures stay blank. Dates in 111a's narrow column print as MM/DD/YY.
  - Form generation code is shared: rules.js → forms (blank copy, tables, positions) and app.js FORM_CELLS (what goes in each cell).
- **Form 112, built Dec 8 2026:** "Fill Form 112 ›" inside the Phase 3 drop-down on Progress. Five lists: 112a Primary births (20), 112b initial prenatals (20), 112c other prenatals (55, initials left off), 112d newborn exams (20, with birth date and time, exam date and time), 112e postpartums (40). 112c and 112e fill both sides of their page. 112a adds up its totals row and fills "# out-of-hospital births". Warnings: more than 2 transports, fewer than 10 out-of-hospital births picked. Whole form included (10 pages), 112g lists preceptors, one blank 112h per preceptor; 112f, initials and signatures blank.
  - **Primary logs ask "Key skills you performed" (tick any), Tiney, Dec 8 2026.** Birth: managed labor, monitored baby's heart rate, caught the baby, delivered the placenta, assessed and repaired perineum, immediate postpartum care, newborn transition, charting. Prenatal: intake and history (initial visits), physical exam, vitals, fundal height and baby's heart rate, labs, client education, charting. Newborn exam: full newborn exam, gestational age assessment, weight and measurements, newborn medications, parent education, charting. Postpartum: postpartum exam, vitals, fundus and bleeding check, feeding assessment, newborn check, client education, charting. Used for "Skills performed as Primary" when no Form 201 groups are linked. Lists live in rules.js → options.primaryTasks.
- **Form 113, built Dec 8 2026:** "Fill Form 113 ›" inside the Phase 4 drop-down on Progress. Lists the Primary births after the first 20 (those go on Form 112), up to 5, same columns as 112a. Warns if more than 1 transport is picked (NARM: "Include no more than one transport"); the log itself doesn't warn for Phase 4 transports yet. Whole form included (4 pages), 113b lists preceptors, one blank 113c per preceptor; her affirmation and signature on 113a stay blank.
- **Form 102 (Total Birth Experience Background), built Dec 8 2026 (decisions by Tiney):** "Fill Form 102 ›" inside the "Across all phases" drop-down on Progress. No picking: it shows a preview table, then fills the form. Counts **every birth she logged** (including greyed-out ones, extras and extra transports: "report the whole log"). Row = the role it counts as (preceptor caught → Assistant). Column = where the baby was born; in transit or "Other" → where it was planned; "Somewhere else" country → Out of Country (Canada counts like the US). Transports row filled by role. Date range = month and year of first and last logged birth. "Number as Primary" (not under supervision) is zeros for PEP: **someday build it for UK and CNM/CM applicants** (Tiney). Death rows left blank: the app doesn't ask about deaths; she fills them in by hand.
- **Form 200 (Continuity of Care), built Dec 8 2026 (decisions by Tiney):** "Fill Form 200 (Continuity of Care) ›" inside the Phase 3 drop-down on Progress, under the Form 112 button. Page 1: up to 5 COC births (first 5 ticked): client code, # prenatals, first and last COC prenatal date, site, birth date, newborn exam y/n, # PP visits. Visits counted are the ones she did as Primary for that client (prenatals before the birth; newborn exam and postpartums on or after it). Preceptor list (3 rows) from the picked births. A second list picks 2 of those births for the detail pages (first 2 ticked): pages 2 and 3 get client code, prenatal exams 1–5 with date and weeks of pregnancy (more than 5: first, last and 3 spread in between), birth date and time (from the birth log's "Time of birth"), site, tasks performed (Form 201 groups or ticked Primary tasks), newborn exam date and time, postpartum exams 1 and 2. Left blank: preceptor and student arrival and departure times (in the chart; simple to fill in), all initials and signatures. Warns if a transport is picked (NARM's form: "Transports are not accepted for Continuity of Care births").
  - Transports never count as COC births (Tiney, Dec 8 2026; rules.js → continuityOfCare.excludeOutcomes).
- Phase 1 birth log asks "You were there as": Observer, Doula, Family member, Friend, Beginning student, or Other (a few typed words). Fills Form 110's "Brief description of observer's role" (Tiney, Dec 8 2026). Logs saved before this have no answer.
- Source: https://narm.org/pdffiles/AppForms/Phase1-ObservedBirths.pdf (the Candidate Information Bulletin link https://narm.org/pdffiles/CIB.pdf now redirects).

### Phase 3 birth sub-requirements (of the 20 primary births)
- At least 15 must include the birth and at least 1 prenatal done by the student as primary before labor. Of those 15, at least 5 must be full Continuity of Care (COC). (The 5 COC births are part of the 15, not in addition to them.)
- At least 10 out-of-hospital births, not including transports (Form 112, June 2025). **Out-of-hospital (Tiney, Dec 8 2026):** planned at home or a birth center AND born at home, a birth center or an "Other" place. Never a planned hospital birth; born in transit or in hospital after a planned out-of-hospital birth is a transport and doesn't count.
- At least 10 within the 3 years before Phase 3 submission: **any** Primary birth counts, wherever it happened (Tiney, Dec 8 2026, though Form 112 says out-of-hospital births).

### Continuity of Care definition
- At least 5 prenatal visits spanning at least 2 trimesters
- Attendance at the birth
- A newborn exam
- At least 2 postpartum exams
- Not a transport (NARM Form 200: "Transports are not accepted for Continuity of Care births"; Tiney, Dec 8 2026).
- **Decision (confirmed by Tiney, Dec 2026):** every part (prenatals, birth, newborn exam, postpartums) must be done by the student as Primary, under the same client code. The first and last of the qualifying prenatals must be at least 12 weeks of pregnancy apart.

### Other clinical requirements
- At least 5 home births in any qualifying role
- At least 2 planned hospital births, documented in Phase 1. Intrapartum transports don't count; antepartum referrals do. (Decided by Tiney, Dec 8 2026: follow NARM Form 110, June 2025, which says "Two planned hospital births must be documented in Phase 1." NARM's page https://narm.org/req-updates/ says any role across Phases 1 to 3; the form governs the app.)
- Clinical training (Phases 1 to 3) must span a minimum of 2 years and a maximum of 10 years. If under 2 years, a written explanation is required.
- All documented births must be in the US or Canada.
- **Transports (Tiney, Dec 8 2026):** Assistant and Primary transports count as births, with a warning once she's over NARM's limit: 4 on Form 111a (Phase 2), 2 among the Phase 3 births (Form 112a). Limits live in rules.js → transportLimits.

### Sequencing rules
- At least 18 of 20 AUS births must be done before the first PUS birth. Preceptor may require more.
- AUS prenatals, newborn exams and postpartums must be done before PUS experience in the SAME category can be documented.
- PUS prenatals, newborn exams and postpartums may begin before PUS births begin.
- **Decision (confirmed by Tiney, Dec 2026):** "before" means an earlier date. Something on the same day does not count as before.

### Counting rules
- If the preceptor catches the baby, that birth counts as AUS, not PUS.
- If a parent catches the baby, it can still count as PUS, as long as the student was responsible for all elements of the delivery. (Source: NARM Application Instructions, June 2025.)
- "Who caught" (student, preceptor, parent) belongs in the quick birth log because it decides the role.
- Twins count as ONE birth (assist or primary) but TWO newborn exams.
- Births where the student or preceptor is the client do NOT count.
- Newborn exam: complete exam within 12 hours of birth.
- **Newborn exam log (Tiney, Dec 8 2026):** asks exam date and time; the app works out hours after birth for the 12-hour rule. The birth log asks "Time of birth". If a birth with the same client code (and a time) is logged, the newborn exam takes the baby's birth date and time from it; otherwise she types them in. Logs saved before this only have hours after birth.
- Postpartum visit: after 24 hours and up to 6 weeks; does NOT include the immediate postpartum exam.
- Initial prenatal exam: intake interview, history (medical, gynecological, family) and physical exam. May be spread across more than one early visit.
- **Decision (confirmed by Tiney, Dec 2026):** each prenatal is logged as Initial, Routine or Urgent. Only "Initial" counts as an initial prenatal exam. The app does not track an initial exam split across visits.

### Client codes
- **Client code tip (Tiney, Dec 8 2026):** the first time she taps into any Client code box, a pop-up says: "Midwifery Wisdom highly recommends you use the automatically assigned client record number from your midwife's EHR program to log clients." OK closes it and puts her back in the box. Shown once (settings.clientCodeTipSeen).
- Every client gets a unique code. Each subsequent birth with the same client (including twins) gets a new code.
- A preceptor's students must all use the SAME code for a shared client.
- No duplicate codes.

### Preceptors
- Must be a NARM Registered Preceptor BEFORE supervising anything that will be submitted. Unregistered preceptor = invalid sign-offs.
- **Decision (confirmed by Tiney, Dec 2026):** registration is checked against the date the preceptor became registered (not the date the student checked). Phase 1 (Observer) births need no registered preceptor, since any person present can verify.
- Qualifications: current CPM, CNM or CM, or licensed maternity care provider; 3+ years post-credential OR 50+ additional primary/co-primary births; 10+ out-of-hospital births in the last 3 years.
- **Decision:** use the 2026 knowledge base language above. (The June 2025 application instructions also mention 10 continuity-of-care births beyond entry level; the 2026 language does not, and the 2026 language governs this app.)
- Preceptor must be physically present. Each preceptor signs only what they personally supervised.
- Each preceptor completes a Verification of Birth Experience form; their numbers must be equal to or greater than the numbers on the phase forms.
- Students may work with multiple preceptors.

### Documentation details (useful for later checks)
- Charts must show student and preceptor names; number of signatures/initials must match numbers on application forms.
- Arrival and departure times at births documented for both student and preceptor.
- Forms completed in black ink or typed. No white-out. Errors on signed forms = start over on a blank form.
- Audits: charts with names whited out, due within 2 weeks.

### Deadlines after submission
- Review within 2 to 4 weeks of submission.
- Corrections due within 2 weeks or application suspended; one extension up to 2 months.
- Reactivation $55, within 18 months of suspension, or the application expires and everything is resubmitted.
- After exam approval: schedule exam within 1 year (one 6-month extension).
- Failed exam: wait 2 months, retest within the following 6 months, different exam form.

### Other certification requirements to track
- Current adult CPR and neonatal resuscitation, hands-on component required (no online-only).
- Cultural awareness course/module within the last 3 years.
- Practice documents: Practice Guidelines, Emergency Care Plan/Form, Informed Disclosure, Informed Consent documents. Must not say "CPM" before certification.
- High school diploma or equivalent; clinicals must occur after it.

### Submission
- Online via NARM's Certemy portal is required (since July 2025). Paper by mail only for those who cannot access online; slower.
- Forms are NARM PDFs: Phase 1 (Form 110), Phase 2 (Form 111), Phase 3 (Form 112, incl. 112a–g), Phase 4 (Form 113), Form 102, Form 200, Forms 201/202, 205a/205b, 206, Preceptor Registration Form 700. Download from narm.org.
- **Working assumption:** NARM's PDFs are NOT fillable. Form generation must place typed text onto the existing PDF pages at fixed positions (text overlay), one position map per form and per form version. Confirm on the actual downloaded PDFs before building step 2.

### Exam (for later learning layers)
- Current exam: 2017 test specifications, 7 domains. The 2024 JTA content outline is approved but NOT yet in effect; NARM has not announced a date.

## Sources
- PEP phases: https://info.narm.org/article/20-pep-phases
- Skills verification: https://info.narm.org/article/24-pep-skills-verification
- Exam eligibility: https://info.narm.org/article/26-pep-examination-eligibility
- Preceptor requirements: https://info.narm.org/article/18-pep-preceptor-requirements
- General requirements: https://info.narm.org/article/81-general-requirements-for-all-applicants
- Application time frames: https://info.narm.org/article/74-application-and-certification-process
- Audits: https://info.narm.org/article/73-application-audits
- Application instructions (June 2025): https://narm.org/pdffiles/AppForms/AppInstructions.pdf
- PEP forms: https://narm.org/certification-recertification/cpm-application/pep/application/
- Online submission change: https://narm.org/2025/07/updates-to-the-cib-and-cpm-applications-forms/
- Exam updates: https://info.narm.org/article/90-exam-updates

Re-check these sources before each major release; NARM updates them often.

## Product plan (decided Dec 2026)

### First offer
- A **free NARM log tracker with the rules built in**, for students. Logging, back-entry, progress and core rule warnings are free and stay free. Paywalling the checks would feel like a trap and kill the logging habit.
- Preceptors are always free.

### Goal
Universal adoption by US midwives (and eventually beyond). Anyone, at any point in their midwifery life, should have a reason to download the app AND a reason to stay.

### Three avatars
1. Students
2. Practicing midwives (including preceptors)
3. Founders (birth centers and practices; some founders are not midwives)

### Life cycles (independent and concurrent)
Exploring · Apprenticing · Credentialing · Practicing · Precepting · Founding

**Six, not eight (Tiney, Dec 9 2026):** Applying, Testing and Credentialing are combined into one life cycle, **Credentialing**: "I'm applying & testing for my CPM and/or state license." They are steps in one process, each lasts about 3 months at most, and they are deeply connected; one life cycle also simplifies the wireframe and includes UK midwives or CNMs who are only credentialing. The Applying and Testing notes below are now parts of Credentialing.

Credentialing covers: the NARM application, the NARM exam, Phase 4 completion, CPM issued by NARM, and state licensure only where a state has it.

- Each life cycle is **independent**. A user can be in any combination at the same time, and can enter at any one of them.
- They are NOT a required sequence. Do not build anything that assumes a user passed through earlier life cycles.
- Examples the data model must support:
  - A student who is Apprenticing and also Practicing (with her own clients, where state law doesn't prevent it).
  - A student who is Apprenticing and also Founding a birth center.
  - A user who starts in Credentialing (e.g. at the exam) and never back-enters any clinical data.
  - A practicing midwife who never precepts.
  - A founder who is not a midwife at all (Founding only).
- Constraint: a student cannot be Precepting (NARM Registered Preceptors must hold a credential and meet experience requirements).
- **Back-entry is optional.** Every screen must work with partial or no history.
- Users choose which life cycles they're in, and can add or leave them anytime.

### Content organized by role
Education, Bedside Tools and other tools are filtered by the life cycles a user has turned on. A user only sees what's relevant to the roles she's in.

### What each screen holds, by life cycle (approved Dec 2026)
- **Exploring (reworked and built with Tiney, Dec 9 2026; every item placed, built or dropped).** The very beginning, before she has chosen a path. **No birth logging** in Exploring (Tiney). Learn is the same for every life cycle (Tiney, Dec 9 2026).
  - Steps to log (Log's button: "＋ Log a step"; mostly taps, no free-text notes while that design is on hold), each ticking off a Progress checklist: chose a pathway (PEP apprenticeship, MEAC school, nursing to CNM; can change), doula training (now the Birth work trainings card in Me, see below), ~~met other students~~ (dropped by Tiney, Dec 9 2026: the MWC Skool group covers it), joined MWC's Skool (built in My path), how I learn best (tick styles; redo anytime).
  - Also tracked (Tiney: "all of these"): her state (is direct-entry midwifery / CPM legal and licensed there; **just a link out to the clickable state map on the MWC website**, Tiney, Dec 9 2026), schools and programs she's comparing (**built Dec 9 2026 as "School comparisons" in Log**, its own closed drop-down below Reading, Exploring only: the app never lists schools, Tiney: "they change and I don't want to be associated with them"; she types each school's name, then Path (PEP apprenticeship, MEAC school, nursing to CNM, graduate midwifery to CM, naturopathic), Total cost, Length, Format (online, in person, both), Accreditation (MEAC, ACME, other, none), Helps find clinical placements (yes, no, not sure), Financial aid (yes, no, not sure), Application deadline; shown side by side in a table that scrolls sideways; tap a school's name to edit or delete; settings.schools; questions in rules.js → schoolComparison), ~~midwives she's met or talked to~~ (dropped by Tiney, Dec 9 2026: she'd keep these in her phone's contacts, not the app), ~~costs and budget~~ (dropped by Tiney, Dec 9 2026: the cost row in School comparisons is enough), ~~events and gatherings~~ (dropped by Tiney, Dec 9 2026: only trainings matter, and Birth work trainings covers them), books and reading, high school diploma or equivalent (**built Dec 9 2026 as a question in Apprenticing**, not a date: tapping "＋ Log an experience" asks "Have you graduated from high school (or higher), or completed your GED?" Yes → saved (settings.highSchoolDone), never asked again. No → "It's a requirement to log numbers for NARM." with "Continue to log"; she can still log and is asked again next time (Tiney: rare, but supports young or non-graduate students). Wording in rules.js → highSchool. Tiney first placed the date in NARM application (Credentialing), then chose this simpler question), life readiness reflection (**built Dec 9 2026 in My path** as "Is my life ready for midwifery?", after "How do you learn best?" and before the Skool drop-down: intro "Births don't keep office hours. Think through what you'll need in place." and 8 lines approved by Tiney (childcare day or night at short notice; family or partner support; work that can be rescheduled when on call; money for training and time away from paid work; reliable transportation; a cell phone with good service; being gone 1 to 3 days at a time; a plan for rest and self-care), each Ready / Working on it / Not yet; the drop-down shows "x of 8 ready"; settings.myPath.readiness; wording in rules.js → myPath.readiness).
  - Reading lists: lists from other pathways, and MWC's recommended reading list divided by stage of learning. **NARM's reading list is not in Exploring** (Tiney, Dec 9 2026: she hasn't chosen NARM yet); it belongs to Apprenticing (the NARM/PEP path). **NARM's Examination Reference List (18 books, from Tiney's upload, Dec 9 2026) is marked ● inside the one library (see below).** NARM has an updated list for the revised exam outline at info.narm.org/article/90-exam-updates (not yet in effect). **MWC's Section 1, Beginning Midwifery (18 books), is for the Exploring student** (Tiney, Dec 9 2026), the Beginning section of rules.js → readingLists.mwcLibrary, from the "MWC Recommended Reading Masterlist" sheet in Tiney's Drive (Sections 2 Learning, 3 Mastering, 4 Practicing; each book has a library topic). The full MWC library is in **Learn** (built Dec 9 2026, Tiney): 124 books in 15 topics (rules.js → readingLists.mwcLibrary, from the Masterlist sheet's Library topic column plus NARM's 11 others). The whole library is one drop-down card at the bottom of Learn, closed until she taps it (Tiney: it sits below Learn's other content as that grows). Inside: topics A–Z as drop-downs, books A–Z inside each with ★ and ● marks, and a search box (title or author) at the top. Each book has a "Read" checkbox; Read is the only mark (Tiney). A book marked Read shows as Read on every list it appears on (Tiney): marks are saved in settings.booksRead by bookKey(title) (full title, lowercase, letters and numbers only), so other lists must use the same full title or map to it. Still needed: lists from other pathways.
  - **Reading, rebuilt Dec 9 2026 (Tiney): Log is where she logs, Progress is where it's recorded, Learn is where she browses.**
    - **Log → "Reading (n read)"** (a closed drop-down): a search box over the library (shows results from 2 letters). She ticks Read on a result. "Can't find it? Add a book ›" takes a title and author(s) and saves it as read (settings.myBooks).
    - **Progress → "Reading"** card: one collapsible tab per section for the life cycles she has on, in order: Beginning (Exploring), Learning (Apprenticing), Mastering (Practicing), Precepting (Precepting), Leading (Founding; renamed from "Practicing" by Tiney, Dec 9 2026: the business stage) (Tiney, changed Dec 9 2026: **Credentialing has no reading list**; Precepting needs a list of its own, not built yet). Each shows "x of y read", a bar, and the books A–Z with ★/● marks and a ✓ Read mark. Each book has a Read tick box here too (Tiney changed this from see-only, Dec 9 2026). Then "Other books I've read" lists every book she added herself (unticked ones stay listed so a mistaken tap doesn't lose them; the count is the ones read), with no bar (Tiney).
    - **Section names (Tiney, Dec 10 2026):** Beginning Midwifery (Exploring), Learning Midwifery (Apprenticing **and Credentialing**: Tiney reversed "Credentialing has no reading list", Dec 10 2026; Credentialing now also gets Log → Reading and Progress → Reading), Mastering Midwifery (Practicing), Teaching Midwifery (Precepting), Leading Midwifery (Founding).
    - Sections come from the Masterlist sheet's Section column: rules.js → readingLists.mwcLibrary.sections and each book's "section" (Beginning 18, Learning 66 (55 from the Masterlist plus NARM's 11), Mastering 29, Leading 11). (readingLists.mwcBeginning and narmExam were removed: everything is in the one library.)
    - Reading shows for Exploring, Apprenticing, Practicing, Precepting and Founding (SHOWS.reading); not Credentialing (Tiney, Dec 9 2026).
    - **Precepting list, built Dec 9 2026 (Tiney):** 7 books. Two from the library written for students, kept as guidance (a book can sit in a second section with "alsoIn"): Birthsong Midwifery Workbook, Practical Skills Guide for Midwifery. Five added, topic "Precepting & Teaching", ★: Global Midwifery Mentorship (Jefford, Ebert); Enabling Learning in Nursing and Midwifery Practice: A Guide for Mentors (West, Clark, Jasper); Mastering Precepting (Ulrich, 3rd ed.); The Nurse Preceptor Toolkit (Heuer, Danford); Clinical Teaching Strategies in Nursing (Oermann et al., 6th ed.). Books only, no handbooks or articles (Tiney). Library now 129 books in 16 topics.
    - **A book for MWC to write (Tiney, Dec 9 2026):** almost nothing exists on precepting for community midwives; this is the gap to write for after the app is finished.
    - **One library, built Dec 9 2026 (Tiney):** there are no separate reading lists. Every book is in the Midwifery Wisdom Library (rules.js → readingLists.mwcLibrary, 124 books). **★ = Midwifery Wisdom recommends** (every book from the Masterlist), **● = on NARM's Examination Reference List** ("narm": true). A book on both lists shows both marks. The legend "★ Midwifery Wisdom recommends · ● NARM exam list" sits on Learn's library and Progress → Reading. There is no NARM tab. NARM's 11 books that aren't in the Masterlist are in the Learning section ("mwc": false) with topics Tiney approved: Anatomy & Physiology for Midwives, Heart and Hands, Williams Obstetrics, A Midwife's Handbook, Varney's Midwifery, Practical Skills Guide for Midwifery → Clinical Textbooks & References; Spiritual Midwifery → Birth Philosophy & Physiologic Birth; Human Labor and Birth → Labor & Birth Skills; Breastfeeding Answers Made Simple → Lactation; Care of the Well Newborn → Postpartum & Newborn; Neonatal Resuscitation Textbook → Emergencies. Seven Masterlist books carry ●: Professional Ethics in Midwifery Practice; Holistic Midwifery Vol. 1 and Vol. 2; Healing Passage; Understanding Diagnostic Tests; Myles Textbook for Midwives (NARM lists the 16th ed., MWC the 18th); Birth Emergencies for Community Midwives (NARM lists its earlier title, Birth Emergency Skills Training). Tiney confirmed (Dec 9 2026) both pairs count as one book, shown under her title only. Tiney's top picks are kept as "topPick" in rules.js but not shown.
  - Progress: the card with the phases, "Across all phases" and "All NARM forms" is titled "Clinical experience" (Tiney, Dec 9 2026).
  - Reading is always the last card on Progress, on every life cycle (Tiney, Dec 10 2026).
  - Clinical experience and Form 201 skills fold up under their titles with an arrow, closed to start (Tiney, Dec 10 2026; app.js → foldCards).
  - **Log layout (Tiney, Dec 9 2026):** "＋ Log an experience", then two drop-downs that start closed, like the library: "Experience (count)" (renamed from "Your logs"; "Experience" alone, Tiney) and, below it, "Reading (n read)". Inside Experience: collapsible tabs Observer, Assistant, Primary, and Study and simulation, each with the number of entries logged. Not NARM totals: those stay on Progress (Tiney: don't mix Log with Progress).
  - **Skeleton first (Tiney, Dec 9 2026):** Exploring starts with three choices, in any order, each showing her a written result: (1) where she wants to practice (community, hospital, both), (2) her state's laws (state picker + link to MWC's map), (3) how she learns best (ticks → paths that may fit: PEP apprenticeship, MEAC school, nursing to CNM, graduate midwifery to CM, naturopathic midwife). Approved wording: docs/exploring-copy.md. They live in **Progress**, in a "My path" section, each showing her result once she's done it (Tiney, Dec 9 2026). **Built Dec 9 2026:** a "My path" card on Progress (Exploring on) with three drop-downs, each showing "Not done yet" or ✓ and her answer: practice setting (three choices, result text below), state (drop-down of 50 states + DC; the four checks with her state's name; map link shows "coming soon" until rules.js → myPath.mapUrl is filled in), learning styles (eight ticks; paths with at least one match, most matches first, ties in the approved order, each with "Matches you:" listing her matching ticks). Saved in settings.myPath; wording in rules.js → myPath. A fourth drop-down, "Join the Midwifery Wisdom community" (Tiney, Dec 9 2026): one line (drafted by Claude, approved by Tiney), a link to https://www.skool.com/midwiferywisdom/about, and an "I joined" tick that saves today's date (settings.myPath.joinedOn).
  - **Moved and renamed (Tiney, Dec 9 2026):** "My path" is now **"My midwifery pathway"** and lives at the **top of Log** (not Progress). Exploring Log order: My midwifery pathway, School comparisons, Reading (Reading at the bottom; also with Apprenticing on, School comparisons comes before Reading). Its five parts help her decide; a sixth, last part **"I have chosen"** picks **one** of the 5 pathways (PEP apprenticeship, MEAC school, nursing to CNM, graduate midwifery to CM, naturopathic midwife) (settings.myPath.chosen).
  - **Exploring Home (wording by Tiney, Dec 10 2026):** the Welcome card says "You're exploring midwifery: learning what it is, where it's practiced, and which path to becoming a midwife fits your life. Take your time; there's no wrong order." then "Start in Log with My midwifery pathway. Answer a few questions about what you envision, and get recommendations. Plus compare schools side by side, track the books you've read and the birth work trainings you've attended. When you've chosen a pathway, Progress shows your next steps." and a "Go to Log" button.
  - **Beta review edits (Tiney, Dec 10 2026):** the My midwifery pathway card folds up under its title (closed to start, like Log's other cards); the practice-setting question now reads "Where do you envision catching babies?"; Decisions made no longer says "You can change this anytime in Log."; on Progress → Reading each section's bar sits above its title so it shows while the book list is closed; "hands-on part" is now "hands-on component" (PEP next steps and the CPR/NRP notes in Me).
  - **Progress → "Decisions made" (Exploring, Tiney, Dec 9 2026):** shows only her chosen pathway and its next steps (nothing from the other five parts). Before she chooses: "No pathway chosen yet. Choose yours in Log." Next-step wording drafted by Claude, edited and approved by Tiney (rules.js → myPath.chosen.nextSteps).
  - All placed (Dec 9 2026). Next: review Apprenticing the same way, screen by screen.
- **Apprenticing (reviewed with Tiney, Dec 9 2026):** Log is finished as built: "＋ Log an experience" (birth, prenatal, newborn exam, postpartum, study and simulation), Experience tabs (Observer, Assistant, Primary, Study and simulation), Reading search; her reading list at this level is MWC's Learning section. Progress: Clinical experience (from her logs) plus Reading with tick boxes. Learn: the library for now (more later). Me: the full Trainings and continuing education card (not the Exploring-only Birth work trainings). Earlier plan: Log: births, prenatals, newborn exams, postpartums by role; skills practiced. Progress: Phase 1–3 counts, sequencing, COC, expiring primaries, clinical span. Learn: study linked to logs, skills guides, student-level Bedside Tools. Me: preceptors, client codes, CPR/NRP cards.
- **Credentialing Log, built Dec 9 2026 (Tiney):** with Credentialing on and Apprenticing off, she logs **Primary only**: Phase 4 births plus the prenatals, newborn exams and postpartums its continuity of care births need, and Study and simulation. "＋ Log an experience" offers all five; "Your role" shows Primary only, already chosen. Experience shows only the Primary and Study and simulation tabs (other logs are kept, just hidden). No high school question (that's Apprenticing). With Apprenticing also on, she gets the full Log. app.js → primaryOnlyLog(), SHOWS.primaryLog. **Phase 4 counting (Tiney, Dec 9 2026):** in this mode every Primary birth she logs (no blocker such as an unregistered preceptor) counts as a Phase 4 birth and goes on Form 113, so a student who found the app after submitting Phases 1–3 can print just Phase 4. The order warnings (e.g. 18 Assistant births before the first Primary) still show so she learns the rule, without "Not counted yet:", plus a note that it counted as Phase 4 because Apprenticing is off. Progress → Clinical experience shows only the Phase 4 drop-down (with Fill Form 113) and All NARM forms. With Apprenticing on, Phase 4 is the Primary births after the first 20, as before. rules.js → phase4.onlyMode; engine option phase4Only.
- **Credentialing Home (Tiney approved, Dec 10 2026):** the Welcome card says "You've done the hard work of your clinicals. Now you're turning it into your credential. Applying, testing, finishing Phase 4 and licensing can feel like a lot of paperwork and waiting, but each step brings you closer to practicing as a midwife. You're almost there." then "Start in Log. Tick each step of Applying, Testing, Phase 4 and Licensing as you finish it, and log your Phase 4 births. Progress shows how far along you are in each part. Keep your signed scans in Me → NARM application." and a "Go to Log" button. With several life cycles on (and not Apprenticing), Home shows the Practicing welcome first, then Credentialing, then Exploring.
- **Credentialing has four parts (Tiney, Dec 9 2026): applying, testing, Phase 4 and licensing.** Log tracks every step of each, built one part at a time.
- **Log → "Applying", built Dec 9 2026 (Tiney approved list and layout; step numbers removed Dec 10 2026, tick boxes only, in all four checklists):** a closed drop-down (Credentialing on) showing "x of 12 done", below Experience and above Reading. NARM's own checklist (Application, June 2025, page 13 Step 1 A–I plus page 4 photo ID), in order: general education (high school diploma or GED); all Phase 1–3 forms complete and signed (with "Print every form (one PDF)" inside); Form 201 signed; Form 206 Second Verification of Skills; both sides of CPR and neonatal resuscitation cards; preceptor statement on practice documents; two references sent straight to NARM; cultural awareness within 3 years; photo ID; submitted on Certemy; Corrections (two dates: requested, sent; counts as done once sent or once the Letter of Completion arrives, since not everyone gets corrections); Letter of Completion of PEP Phases 1–3. Each tick saves today's date, editable. settings.applying; list in rules.js → applying. **Form 206 (Second Verification of Skills, June 2025, 9 pages) added Dec 9 2026** from Tiney's upload: forms/narm-form206-2025-06.pdf, printed blank (filled by a second preceptor, not one who signed Form 201) in "All NARM forms" on Progress, last in "Print every form", and an upload slot in NARM application (now 11 slots). Source PDFs from Tiney's upload (NARM application June 2025 pages 4–11, 13–15).
- **Log → "Testing", built Dec 9 2026 (Tiney approved the list):** a closed drop-down below Applying (Credentialing on), "x of 6 done", same tick-and-date layout. NARM's Step 2 (Application page 13) plus page 7: Intent Form received in Certemy (note: one year to schedule, one 6-month extension); required forms submitted and test fee paid; Letter of Completion of PEP sent to NARM; Exam scheduled (her exam date, can be in the future); exam taken; passed the NARM Exam. settings.testing; list in rules.js → testing. Applying and Testing share one checklist card (app.js → CHECKLISTS, checklistCardHtml). No failed-exam or retake steps in the first beta (Tiney, Dec 9 2026).
- **Log → "Phase 4", built Dec 9 2026 (Tiney approved the list):** a closed drop-down below Testing (Credentialing on), "x of 3 done", same layout. NARM's Step 3 "Certification" (Application page 13) with the page 7 deadline: Phase 4 (Form 113) submitted in Certemy (note: due within 6 months of passing the exam, one 6-month extension); any outstanding documents or updated CPR/neonatal resuscitation submitted; CPM certificate received. settings.phase4Steps; list in rules.js → phase4Steps. Her Phase 4 births are logged with "＋ Log an experience" as before.
- **Progress → "Credentialing", built Dec 9 2026 (Tiney):** the ticks and dates stay in Log; Progress shows only one bar per checklist (Applying, Testing, Phase 4) with "x of y done" and a ✓ when complete, plus "Tick each step in Log." It sits above Reading. app.js → checklistProgressHtml.
- **Log → "Licensing", built Dec 9 2026 (Tiney's steps, for any state):** a closed drop-down below Phase 4 (Credentialing on). It starts with "I plan to get a state license" Yes / No. No → the card stays grey ("not planning") with no steps; Yes → five steps, same tick-and-date layout: read my state's midwifery laws and rules; downloaded the state license application; verified and gathered all needed documents; sent the application, paperwork and fee; Licensed (two dates: date licensed, license renewal needed by; done once the license date is in). Not state-specific (Tiney: "we aren't just going to focus on a few states"). Progress → Credentialing has a Licensing bar (grey "Not planning a state license" if No). settings.licensing; list in rules.js → licensing.
  - **Renewal reminder on Home:** from 3 months before the renewal date, on every life cycle's Home: "State license renewal" with the date (or "was due" once past). Swiping it away hides it for a week; it comes back weekly until she taps "I renewed" and records the new license date and next renewal date (which restarts the reminder). rules.js → licensing.reminder.
- **Credentialing: applying part (was Applying).** Planned Phase 3 submission date lives here (moved off Progress by Tiney, Dec 8 2026; until built, "within 3 years" counts from today). Log: forms completed, signatures obtained, submissions, corrections received. Progress: packet checklist per phase; correction and reactivation deadlines. Learn: completing each form, audit prep. Me: document vault (ID, certification cards, cultural awareness certificate).
- **Credentialing: exam part (was Testing).** Log: exam date, practice exam scores, study sessions. Progress: scheduling deadline, countdown, readiness by domain, retake window. Learn: exam content outline, practice questions, test-taking strategy. Me: exam dates and attempts.
- **Credentialing: Phase 4, CPM and license part.** Log: Phase 4 births. Progress: Phase 4 count and 6-month deadline, CPM issuance checklist, state licensure steps where they apply. Learn: state licensure guide, what changes once credentialed. Me: credential number and dates, license if any.
- **Practicing.** Log: **due date tracker (one of the most useful functions): due date and current gestational age for every client in her practice, by client code only, no names**; births attended (counts), CEUs, peer review hours. Progress: recertification (30 contact hours in 3 years, 5 peer review hours, CPR/NRP expiry); progress toward preceptor eligibility. Learn: full Bedside Tools, clinical updates, CEU content. Me: credentials, licenses, renewal dates.
- **Precepting.** Log: students supervised, quarterly evaluations. Progress: NARM preceptor registration renewal; each student's progress (with the student's permission). Learn: NARM preceptor rules, teaching and evaluation skills. Me: registration status, current students, work agreements.
- **Founding.** Log: business milestones (entity, licenses, accreditation steps), staff. Progress: founding roadmap. Learn: business fundamentals, birth center regulations by state. Me: business profile, license and staff credential renewal dates.

### How multiple life cycles appear
- One unified app, no mode switching.
- Home merges everything: the single most urgent item across all her life cycles, then the next few, each tagged with its life cycle.
- Role chips at the top of Log, Progress and Learn: "All my roles" by default; tap a chip to narrow to one.
- Log's big button only offers entry types for life cycles she has on (a non-midwife founder never sees "log a birth").
- Each life cycle has its own color and icon, used consistently on every screen.
- Me holds the switches to turn life cycles on or off anytime. Precepting is available only when Practicing is on and Apprenticing is off (Tiney, Dec 9 2026).
- **Welcome screen life cycle question (draft, Dec 9 2026; Tiney approved the combined Credentialing line):** "Where are you in your midwifery journey? Tick all that apply. You can change these anytime in Me." All six shown; "Coming soon" on Precepting and Founding (Tiney: show all with Coming soon; taken off Practicing once it was built, Dec 10 2026). Credentialing has no "Coming soon" because its application pieces are built (Tiney). Precepting is greyed out unless Practicing is ticked and Apprenticing is not (Tiney, Dec 9 2026). Its note, and the message when she unticks Practicing while only Precepting is left, say "Must be a practicing midwife to be a preceptor." (Tiney, Dec 10 2026).
- **Choosing life cycles, built Dec 9 2026 (Tiney):** the welcome screen asks which life cycles she's in (at least one; settings.lifeCycles). Students who already passed the welcome screen are asked once, on a screen of its own. Me has a "My midwifery life cycle" card (renamed by Tiney, Dec 9 2026) with the same ticks, shown on every life cycle so she can change roles anytime (the last one can't be unticked). The list and what each part needs are in app.js → LIFE_CYCLES and SHOWS. Turning a life cycle off only hides things; nothing is deleted (Log says how many earlier logs are kept). Someone not Apprenticing gets a simple Home (training reminders if Trainings shows, and a link to Learn). Progress shows "My path" for Exploring. Built before "My path" (Exploring) so it only shows for students who turn Exploring on.
- **What shows for which life cycle (Tiney, Dec 9 2026).** Each piece of the app shows only when one of its life cycles is on:
  - Logging births, prenatals, newborn exams, postpartums: Apprenticing.
  - Progress phase counts, Form 201 skills, the forms the app fills in: Apprenticing.
  - Preceptors and quarterly evaluations (Me): Apprenticing.
  - CPR, NRP and all trainings (Me): Apprenticing, Credentialing and Practicing.
  - NARM application uploads (Me): Credentialing.
  - "All NARM forms" printing (Progress): Apprenticing and Credentialing.
  - Learn (the library): everyone.
  - With only Exploring on, she sees "My path" (Progress) and Learn.
  - **Birth work trainings (Me), built Dec 9 2026 (Tiney; title approved):** a card with three rows, Doula training, Childbirth education training and WIC peer counselor training (added by Tiney, Dec 9 2026), shown **only while Exploring is on** (related to midwifery but not midwifery training, so they never join the full Trainings card). Each row: course, teacher or organization; date completed; certificate (photo or PDF). Saved in trainings.birthWork; rows listed in rules.js → trainings.birthWork. Below the rows, "＋ Add a training" (Tiney, Dec 9 2026) lets her track anything else: "What training was it?" plus the same three questions; each shows as its own row she can edit or delete (trainings.otherTrainings). (Replaces the earlier note that doula training shows in My path and moves into Trainings.)

### UX skeleton (five places only)
- **Home:** where you are, what's next, one clear next step, warnings.
- **Log:** one big button; a few taps to record an experience.
- **Progress:** each phase as a fill-up view; what's missing and what's expiring.
- **Learn:** study tied to what's been logged and where she's weak; also Bedside Tools. On every life cycle, Learn shows two separate boxes, "Study tied to what you log" and "Bedside Tools" (each "Coming soon"), then the library (Tiney, Dec 9 2026). Bedside Tools folds up under its title with an arrow and starts closed (Tiney, Dec 10 2026). With Practicing or Precepting on, Learn shows "Reference Materials" (Coming soon) instead of "Study tied to what you log" (Tiney, Dec 10 2026: client logging isn't tied to skills); with a student life cycle also on, both show.
- **Me:** preceptors, certifications, documents, deadlines, settings. Every Me card folds up under its title with an arrow and starts closed; a card she opens stays open while she uses the app (Tiney, Dec 10 2026; app.js → foldMeCards). Me card titles never start with "My" (it's obvious inside Me): Credentials and licenses, Practice size, Midwifery life cycle, NARM application, Private journal (Tiney, Dec 10 2026). The "Documents, deadlines and settings will live here too" placeholder note was deleted (Tiney, Dec 10 2026).
Every new feature must plug into one of these five. Do not add new top-level navigation.

### Phase map
1. **Spine (now):** logging by role; client codes with duplicate/twin handling; rules engine from the rules table; time warnings (3-year window on recent primaries, 2 to 10 year span); **back-entry of past experiences** (optional); export and backup.
   - **Preceptor lookup:**
     - Search the public NPPES NPI registry (taxonomies: 176B00000X Midwife, 175M00000X Midwife Lay, 367A00000X Advanced Practice Midwife). NPI does not prove licensure or credentials, and many community midwives have no NPI.
     - Link out to NARM's public CPM directory (https://narm.org/verify-a-credential/) so the student can check credential status herself. Do NOT pull or scrape NARM's directory into the app without NARM's written permission. CPMs can opt out of that directory, so absence means nothing.
     - "Can't find her? Add her": manual entry with name, credential type (CPM, CNM, CM, other licensed), credential number.
     - Student attestation: "I verified she is a NARM Registered Preceptor" + date checked. Remind that sign-offs from an unregistered preceptor are invalid. NARM publishes no registered-preceptor list.
     - One shared record per preceptor: when multiple students choose the same preceptor, they link to the same record (dedupe), so shared client codes and Phase 4 profile claiming work later.
   - **Private preceptor evaluation journal** (lives in Me → Preceptors, under each preceptor):
     - Short structured check-ins after experiences and each quarter (e.g. supervision present, sign-offs done at the time, treated with respect, agreement terms kept) plus free notes.
     - Timestamped. Visible ONLY to the student. No client identifiers.
     - Store a copy of her written preceptor-student work agreement alongside (NARM considers breaches of written work agreements).
     - Work agreement card (Tiney, Dec 8 2026): one intro line, then a link to download MWC's sample agreement (Chapter 21 of the Apprentice Handbook) from MWC's website, and a link to NARM's accountability article (https://info.narm.org/article/63-preceptor-student-accountability). The agreement itself is not shown inside the app (it is signed on paper). The download page isn't built yet: JOURNAL.sampleAgreementUrl is empty and the app shows "coming soon" until it is filled in.
     - **Quarterly evaluation reminder, built Dec 8 2026 (Tiney):** each preceptor's evaluation is due 3 months after she added that preceptor, then 3 months after each meeting. A Home card ("Time for your quarterly evaluation with [name]") links to the Form 201 "Go over with a preceptor" view for that preceptor and stays until she taps "We met". "We met" on Home and "We went over these today" on Progress both count as the meeting (settings.f201Meetings) and restart the 3 months. After either, the app offers her private quarterly check-in (combined, Tiney); the separate "check-in due" note on the preceptor page was removed. Each preceptor's page in Me shows the next due date and a link to print NARM's blank Quarterly Evaluation form (forms/narm-quarterly-evaluation-2021.pdf, from the 2021 Registered Preceptor Handbook).
     - One-tap export of the full record.
     - Guide to NARM's complaint process, including the 2-year deadline after the agreement ends. Source: https://narm.org/wp-content/uploads/2026/01/Preceptor-student-Accountability-Policy-Updated-12626.pdf
2. **Credentialing (applying part):** accounts and sync; form generation (typed text overlaid onto NARM's non-fillable PDFs); per-preceptor signing checklist; signed page capture with count checks; application packet checklist for Certemy; post-submission deadline tracker; certification tracker (CPR/NRP expiry, cultural awareness within 3 years).
3. **Learning layers:** study prompts triggered by logged experiences; skills map mirroring Form 201; practice exams with results by domain; readiness view; daily question and flashcards; practice documents builder.
4. **Preceptor mode (Precepting life cycle):** invite-only; preceptor claims her profile (verified by email + credential number); shared client codes across her students; quarterly evaluation and work agreement templates; attended-versus-initialed view (NARM's quarterly evaluation compares clinicals attended with clinicals initialed on NARM forms).
   - **Shared preceptor ratings** (built on the private journal):
     - Structured questions only, no open reviews.
     - Anonymous; displayed only after a preceptor reaches a minimum number of evaluations.
     - Collected only after the student's time with that preceptor has ended (prevents identification and retaliation).
     - Moderated before display.
     - Legal review (defamation risk) required before launch.
   - Explore a data partnership with NARM for live Registered Preceptor status.
5. **After certification:** state licensure navigator; recertification tracker (30 contact hours / 3 years by category, 5 peer review hours); CEU and peer review logging; handoff to practicing-midwife tools.

### Monetization (proposal, not final)
- Free: tracker, back-entry, progress, core rule warnings, Bedside Tools.
- Student Pro subscription (~$15/month): learning layers, readiness, deadline and certification tracking, sync.
- One-time purchases: application packet builder per phase submission; practice exams ($69 each); practice documents suite.
- Open decision for Phase 2: whether Skool Standard membership includes Student Pro.

### Bedside Tools (reference only)
- Lives inside Learn. Free. Acquisition hook.
- **No patient identifiers of any kind, not even client codes. Nothing is saved.** Calculate on screen, optionally copy chart-ready text, then clear. Works offline.
- Guide first ("how to assess this"), score second, chart-ready text third. Community-birth framing (what the result means at home or in a birth center, when it points to consult or transfer).
- Candidate tools: due date / gestational age, fundal height vs GA, BMI and weight gain, BP/preeclampsia reference, lab reference ranges, Rh immune globulin timing, Bishop score, Edinburgh (EPDS), contraction timer, intermittent auscultation guide, labor progress reference, blood loss estimation, drill timers (shoulder dystocia, PPH, newborn resuscitation timing; link out to AAP NRP, do not reproduce it), APGAR, Ballard, Silverman-Andersen, newborn exam checklist, weight loss %, jaundice guidance (AAP 2022; link out or license), CCHD screening walkthrough, LATCH, postpartum assessment guide.
- Every formula, cutoff and scale must be verified against its source before building. Check licensing per tool. Check FDA clinical decision support guidance before public launch.
- Not connected to the tracker for now.

- **Due date calculator, built Dec 10 2026 (Tiney; the first Bedside Tool):** Learn → Bedside Tools → "Due date calculator ›". **Advisory only** (Tiney): it shows every method's due date side by side with the evidence and takes no stance; the midwife chooses the due date and records it in her own charting. Inputs stay in memory; nothing is saved unless she taps "Log this".
  - Last period: date, ticks for Naegele's rule (LMP + 1 year − 3 months + 7 days) and **Nichols' Rule** (Tiney's name for it, Dec 10 2026; formerly Wood's rule; Carol Wood Nichols, "Postdate Pregnancy, Part II", Journal of Nurse-Midwifery, 1985: first baby LMP + 1 year − 2 months − 14 days, later babies − 18 days; confirmed by Tiney; the result shows only the rule, e.g. "First baby: LMP + 1 year − 2 months − 14 days." The reference is not shown: it comes later in Learn, Tiney, Dec 10 2026), and "Is this the client's first baby?". Months add by the calendar, clamped to the month's last day; leap years handled silently.
  - Considerations (Tiney's list): cycle length (both LMP rules move by days longer or shorter than 28), known ovulation day (+ 266), early bleeding mistaken for a period (shows "LMP may be less reliable"; ticking it opens "First day of the bleeding", and that date is run through the ticked LMP rules as a second possible LMP, shown as extra results "(bleeding date as LMP)", Tiney, Dec 10 2026). Removed by Tiney, Dec 10 2026: irregular cycles, unsure of LMP, hormonal birth control, breastfeeding/no recent period, client 40 or older (shows ACOG/SMFM Obstetric Care Consensus #11: birth 39w0d–39w6d; found in a summary, confirm the wording). Not included (Tiney): multiples, preterm history, body size, IVF status.
  - Outside assessment: ultrasound (scan date + weeks and days at scan), known conception date (+ 266), fundal height (cm + date; cm ≈ weeks). **No IVF calculation** (Tiney: IVF clients arrive with a set due date). Each shows its due date and its difference from the LMP date. Ultrasound shows ACOG Committee Opinion 700's sliding scale as information only (before 9w: 5 days; 9w0d–15w6d: 7; 16w0d–21w6d: 10; 22w0d–27w6d: 14; 28w+: 21; **numbers from secondary sources, confirm against ACOG's text**). Conception shows that no guideline sets a cutoff. Fundal height is flagged (information only) when more than 2 cm from the LMP weeks, between 20 and 36 weeks.
  - "Log this" (Practicing on) opens Log → Add a due date with each result to pick from, then client code, G and P. Rules in rules.js → dueDate. Bedside Tools is now connected to the tracker this way (changed from "not connected", Tiney, Dec 10 2026).
- **Practicing Log, built Dec 10 2026 (Tiney):** "My clients" card at the top of Log: "＋ Add a due date" (straight entry: due date, how it was worked out, client code, G, P) and three drop-downs. **Pregnant** (sorted by due date; weeks from the chosen due date, e.g. "24w 3d"; Birthed and Remove buttons). "Birthed" asks date and time of birth, then the client moves to **Postpartum** and **Newborn** (code + "-baby"), each showing Hour n for the first 48 hours, Day n to day 6, then Week n; both drop off automatically at 8 weeks. No twins (Tiney: a reference tool, not charting). settings.dueDates; rules.js → dueTracker.
  - **Birthed records are kept (Tiney, Dec 10 2026):** they only drop off the Postpartum and Newborn lists at 8 weeks; they stay in Me → Preceptor eligibility → Past clients. The Birthed box also asks "Where was the birth?" (Home, Birth center, Hospital).
- **Precepting Home (Tiney, Dec 10 2026):** with Practicing and Precepting both on, a second card "Precepting" sits under the Practicing welcome, no button: "**Thank you for teaching the next generation of midwives.** Precepting tools are coming soon: follow each of your students and their progress (with their permission), prepare their quarterly evaluations, and get reminders for your NARM preceptor registration renewal."
- **Practicing Home (Tiney, Dec 10 2026):** the Welcome card says "Keep your clients' due dates, your practice size and your credentials in one place." with a "＋ Add a due date" button that opens Log → Add a due date (instead of "Go to Learn"). Other non-Apprenticing life cycles keep the Learn welcome.
- **Practicing Progress → "My practice", built Dec 10 2026 (Tiney):** two counts on top: on call for (pregnant from 36 weeks until birthed), then clients in care (pregnant plus postpartum until the baby is 8 weeks old); no explanation line underneath (Tiney, Dec 10 2026). Then three monthly bars (this month and the next two) with the number of due dates in each month (birthed clients still count in their due month); each bar has a green zone from her fewest to most clients a month and red zones below and above, with her fewest and most numbers (from Me) marked under the bar at the zone edges (Tiney removed the "In / Below / Above your range" labels, Dec 10 2026). rules.js → dueTracker.
- **Practicing Me, built Dec 10 2026 (Tiney).** Recertification, CPR, NRP and preceptor eligibility live in Me, not Progress (CPR and NRP are in Trainings).
  - **Credentials and licenses:** any number of entries: CPM, CNM, CM or State license (with its state; more than one state allowed). Each has date issued, end or renewal date and a document upload. "＋ Add a credential or license". The state license from Log → Licensing and the CPM certificate date from Log → Phase 4 are the **same records** (editing either place changes both); a first state license or CPM added in Me becomes the Log record. **Both ways on purpose (Tiney, Dec 10 2026):** Practicing and Credentialing can be on at the same time, e.g. a midwife moving up the life cycles, or one taking primary clients in one state while getting credentialed in another. settings.practice.credentials; rules.js → credentials.
  - **Home reminders:** every entry with an end date gets the license-style reminder (from 3 months before; swipe hides it for a week; "I renewed" records new dates). Replaces the separate license reminder.
  - **Practice size:** fewest and most clients due per month (settings.practice.min / max). Sits just above the Backup card (Tiney, Dec 10 2026).
  - **Preceptor eligibility** (moved from Me to Progress, between My practice and Reading, folding and closed to start, Tiney, Dec 10 2026) (NARM: current CPM/CNM/CM; either 3 years since credentialing or 50 more births as primary or co-primary; and 10 out-of-hospital births in the last 3 years): births bar = her starting number (births before the app) + every client she marked Birthed, with a "Past clients" drop-down (Remove allowed); years since her earliest CPM/CNM/CM date issued; out-of-hospital bar = home and birth center births marked Birthed in the last 3 years + earlier ones she adds by month and year (each drops off at 3 years). A "Download Form 700" link appears right after the Either/Or routes once either route is met (Tiney, Dec 10 2026). When everything is met, it says she registers with NARM directly (Form 700); the app never registers or verifies. rules.js → preceptorEligibility.
  - Dropped by Tiney: births attended (her EHR keeps them). CEUs stay in Me. Peer review hours: waiting for NARM's tracking rule (Tiney is finding it). Student tracking and linking students with midwives wait for accounts (Tiney, Dec 10 2026: phones stay self-contained until then).
### Later avatars (parked)
- Build order stays students first. Preceptor, practicing midwife and founder features come later, but the data model must already allow all eight life cycles to be on at once.
- CNM/CM pathway: certifying body is AMCB (not NARM). School programs already track clinicals (e.g. Typhon), so the tracker does not port well; open lanes are AMCB exam prep and a CNM-to-community-birth bridge.
- Parking lot: AI study companion; UK/Australia/NZ versions; apprenticeship/job matching only if it rides existing habits; community stays in Skool, not the app.

## Decided from the Keepsake Journal review (Dec 2026)
**Decision: import the concept of MWC's Student Midwife's Keepsake Journal into the app.**

- **Personal statistics are the core value ("the real gold").** Her own numbers and her own growth, including as she becomes primary. No NARM form or EHR gives this to a student. Every logged field should be designed so it can feed her personal stats (for her own knowledge and, if she chooses, for sharing on social media as aggregates).
- **Training tracker and certification tracker: very important.** Lives in Me → Certifications, with initial training dates and recertification due dates/reminders. Items from the journal: doula training, EHR/charting systems, cultural competency/humility, CPR/BLS, NRP, HIPAA, OSHA/bloodborne pathogens, IV/phlebotomy, suturing, lactation/breastfeeding, fetal monitoring, pharmacology/meds, breech, twins, shoulder dystocia, hemorrhage, billing/coding. Before showing any "Required / Optional / Regional" labels per pathway, verify them against NARM and AMCB (the journal says "ACNM/ANCB"; the certifying body for CNM/CM is AMCB).
- **Keep:** HIPAA guidance (onboarding), Welcome, Midwives Model of Care (the definition may be used in full with complete attribution to the Midwifery Task Force; do not use the logo), and a Resources page.
- **Local resources directory (new):** a place for her to save local agency contacts she rarely uses (e.g. WIC office, CPS, other community numbers) so they're on her phone when needed. These are organizations, not clients.
- **Reflection prompts:** the journal's three prompts, optional after a log entry.
- **Location intended vs actual, and transfer: track it.**
  - UX: student picks the intended location (home, birth center, hospital), then one button: "Gave birth where intended."
  - Yes → done. No → pick actual location (including in transit) and transfer details (client, baby or both; returned to care; her role).
  - Feeds the rules engine: planned hospital births vs intrapartum transports (planned hospital births requirement) and community-setting counts (Phase 3).
- **Antenatal flags: track them** (at least VBAC, twins, GBS positive, Rh negative). They support outcome tracking, and practicing midwives need outcome data for publishing statistics and board reporting. Principle: more data makes the app more robust, interesting and complete.
- **Also track** (EHR-like detail, but valuable for outcomes and stats): labor record including rupture of membranes type and timing; placenta timing; whether she was sutured, and suturing by the student; postpartum outcomes (including at 6 weeks); all baby vital info (GA, Ballard, APGARs, weight, length, circumferences, resuscitation, newborn exam by me). No names anywhere.
- **"Done by me" events and NARM Form 201 (decided Dec 2026):**
  - The app mirrors every Form 201 item (skills, knowledge and abilities; 38 pages, 7 sections, Knowledge and Skill columns).
  - The student records the date she performed or learned each item, **linked to the birth or log entry where it happened**. Logging a "done by me" event offers the matching 201 items to date.
  - Purpose: her own record and a starting point for the conversation with her preceptor when she brings the paper Form 201. The preceptor still initials and dates the paper form herself (NARM: preceptor initials each row on the actual day of confirmation; students may not pre-fill dates). The app never prints or pre-fills dates into the paper form's preceptor columns.
  - Show 201 progress by section; flag asterisk items (may be verified by simulation).
  - **Column cue (Tiney's rule):** experiences logged as Observer or Assistant Under Supervision offer the **Knowledge** column; experiences logged as Primary Under Supervision offer the **Skill** column.
    - Exception (Tiney, Dec 2026): if an Assistant performed the skill herself (NARM teaches catching during the Assistant phase), she can date the **Skill** column too. The cue sets the default column; it never blocks her.
  - **How 201 items come up after a log (decided Dec 2026; scale problem: 645 dateable items x 2 columns):**
    - Shrinking list: an item already dated in the right column never comes up again ("anything new today?").
    - Skill groups: items are grouped into roughly 60–80 hands-on groups the student recognizes (e.g. Urinalysis, Fundal height and FHT, Suturing). She taps the groups she did; every item inside gets dated; she can open a group to untick items.
    - Routine bundles: "Routine prenatal", "Routine postpartum" and "Routine newborn exam" are one tap each and date their whole bundle.
    - Complications: NOT a group (Tiney). Each complication logged brings up only its own specific items to tap (e.g. logging a shoulder dystocia shows the individual maneuvers; she taps the ones she used).
    - Common complaints (Tiney): each of the 21 is its own tag she logs, and also brings up its co-occurring conditions (e.g. headache → pre-eclampsia and PIH; itchiness → cholestasis). "These are the really important things to learn."
    - Big categories hold subheadings (Tiney): one "Prenatal" group (vitals, urinalysis, FHT, Leopold's, dating, checks, education) and one "Newborn exam" group (all body systems, measurements, gestational age), because each is done in one place.
    - Asterisk items, Section I professional issues, and study/simulation items are dated from the searchable 201 view or a study entry; the log never pushes them.
  - **Item-to-record mapping (division approved by Tiney, Dec 7 2026):** lives in the "Form 201 Record Mapping" Sheet. Tabs: By Group (items listed under each group), Form 201 Map (form order: record types, group, routine bundle, asterisk), Groups (summary with "also brings up" links). This becomes the mapping table in the rules config.
    - 645 dateable items (117 heading rows carry no record type). Each item belongs to exactly one: 38 skill groups, 21 common complaints, 63 complications, or "201 view only".
    - Categories with subheadings: Initial visit (health and family history, reproductive history, psychosocial and mental health history, initial physical exam); Prenatal (10 subheadings); Newborn exam (body systems, measurements, gestational age).
    - Merged by Tiney: early labor + labor support; breastfeeding assessment + counseling; circumcision/intact care into Baby check; blood draws + cultures + IV + injections; PROM + PPROM; trickle bleed into Postpartum hemorrhage.
    - Routine bundles: initial prenatal, prenatal, birth, newborn exam, postpartum. Postpartum visit-timing items are auto-dated from the visit's day after birth.
  - **Knowledge → Skill cue:** once an item's Knowledge date is recorded, the next time she opens the app, Home surfaces that same item's Skill as "ready to work on."
  - **How the link to the experience works:**
    - A one-time mapping table connects each "done by me" event to its Form 201 items (e.g. sutured a laceration → the suturing items under Labor, Birth and Immediate Postpartum; fundal massage → postpartum hemorrhage items).
    - After she saves a log entry with "done by me" events, the app shows the matched 201 items for the right column; one tap dates them with the entry's date and stores a link to that entry.
    - In the 201 view, each dated item shows its date and a link back to the experience it came from.
    - Not every 201 item comes from a birth: links can point to any log entry (prenatal, postpartum, newborn exam), plus a "study / discussion / simulation" entry type for knowledge items and asterisk items.
    - "Since my last preceptor meeting" view: items dated since a chosen date, for going through the paper form together.
  - **Where and wording (decided by Tiney, Dec 8 2026):** the Form 201 screen lives in **Progress**. The app shows NARM's item numbers (e.g. V.I.5.b) with **our own plain-language labels**, not NARM's wording (copyright), so students can still find each line on the paper form. Labels are in the "Our label (app)" column of the Form 201 Map tab; Tiney reviews them all before the 201 screens are built. Sub-item labels are short and read under their heading (e.g. "Labia: Open").
  - **Label style (Tiney, Dec 8 2026):** gender neutral: "client"/"client's", never she/her/mother ("Other parent's medical history", not "Father's"). Actions use the -s form ("Spots breech", not "Spotting breech"); -ing words that name a thing stay (Handwashing, Breastfeeding, Rooting).
  - **How items show (Tiney, Dec 8 2026):**
    - Progress, Form 201 screen: nested drop-downs like Trainings on Me. Each item line shows only the NARM number and short label, e.g. "IV.D.8.a Baby's estimated weight [date]".
    - "Anything new today?" after a log: items appear outside the drop-downs, so each shows the full heading chain in small text above, e.g. "Prenatal care › Baby's growth and wellbeing › Feels the baby for:" then "IV.D.8.a Baby's estimated weight".
  - **"Anything new today?" entry point (Tiney, Dec 8 2026):** a button on the "What this counts toward" screen after saving a log (not opened automatically), so the rule check is seen first.
  - **Built Dec 8 2026:** routine visit button, skill groups (tick a group to tick all its items; "See items" to untick), "Anything unusual?" with Complications and Common complaints (each shows only its own items, unticked; complaints also show "Also check" items), column switch (default from role), only undated items shown, saved dates link back to the log ("From your prenatal log" on Progress). Postpartum timing items are pre-ticked from days after birth: within 24 hours or days 1–2 → VI.B.1, 3–4 → VI.B.2, 5–14 → VI.B.3, 15–28 → VI.B.4, 29–42 → VI.B.5 (day ranges confirmed by Tiney, Dec 8 2026).
  - Reopening from an old log (Tiney, Dec 8 2026): a "Form 201 ›" link on each log in Log → "Experience" opens "Anything new today?" for that visit.
  - **"Go over with a preceptor" (Tiney, Dec 8 2026):** on the Progress Form 201 card (many students have several preceptors). Organized by preceptor: each dated column belongs to the preceptor on its linked log; hand-typed dates and logs without a preceptor go under "Not linked to a preceptor". Shows what was dated after that preceptor's last meeting; "We went over these today" saves the meeting date (settings.f201Meetings); "Show everything" clears it.
  - **Knowledge → Skill cue, built Dec 8 2026 (Tiney approved the short card):** one Home card "Ready to practice as a skill" with the count of items that have a Knowledge date and no Skill date, a one-line preview of the top groups, and drop-downs per group listing the items (full heading chain). Items outside any group show under "Other".
  - **Study or simulation entry, built Dec 8 2026 (Tiney approved the flow):** a fifth Log choice with date, Study / discussion or Simulation, and an optional preceptor. It never counts toward NARM numbers or the clinical span (the rules engine only sees births and visits). Saving opens a search over all Form 201 items; ticked items get the entry's date and link back to it. Default column: Study → Knowledge, Simulation → Skill. In Simulation + Skill, items without * show a small note "NARM allows simulation only for * items" (warn, never hide or block: Tiney, Dec 8 2026).
  - Never store any part of a Social Security number (Form 201 asks for the last four digits).
  - Parked idea: a verified preceptor e-initialing system for Form 201 (identity-checked, timestamped, audit trail) to propose to NARM later.
  - Source: https://narm.org/pdffiles/AppForms/Form201.pdf
- **Notes / free text: the risky part.** Users may type names or identifying descriptions. Design to be decided with Tiney.

## Me tab: Trainings & Continuing Ed (decided Dec 8 2026)
- Logging is neutral: any training from any provider is logged the same way. What she learned (domain/topic) is kept separate from what it counts toward (optional credential tags: NARM Bridge Cat 1/2/3, CPM recert, state license, AMCB, IBCLC, etc.). Credential views are filtered views of those tags; credential rules live in the editable config table.
- Layout: "Required certification" first: two fixed rows only, CPR/BLS (incl. maternal resuscitation) and NRP (Tiney: the only two universally required to practice). No add button there. Each row stores completion date and expiry date, with renewal reminders on Home, plus a photo upload for the card (front and back; camera or photo library). Photos are her own records: store them with her account (Supabase storage), not only on the phone, so they survive a cleared browser or new device. Then 12 tappable, expandable domains. Each domain shows its topics in parentheses, then the MWC courses for that domain, then an "Add a course" button (always last; shown directly under the heading when a domain has no MWC courses).
- MWC course titles drop prefixes ("Core Midwifery:", "AP Midwifery:", "Birth Biz:") and subtitles. Labs are NOT listed (no CEUs). Placement:
  1. Emergency skills: Preventing & Treating Hemorrhage; Emergency Breech Birth
  2. Clinical skills: Suturing After Birth; FHT Monitoring
  3. Pregnancy and prenatal care: Solving Iron Deficiency in Yourself and Your Clients
  4. Labor and birth: Fetal Positioning; Physiological Induction & Augmentation; Midwives Say What?
  5. Postpartum and newborn: The First 48 Hours; Advanced Evaluation of Breastfeeding & Oral Functioning
  6. Perinatal mental health: none
  7. Equity and justice: none
  8. Nutrition, herbs and holistic care: Plant Medicine Midwife
  9. Pharmacology: Pharmacology for Midwives
  10. Reproductive and lifespan health: none
  11. Professional practice: Defensive Charting Seminar; Defensive Charting Updates for 2025; Boundaries for Birth Workers; Midwife and the Machine; Policies, Procedures, Protocols and Guidelines for Midwives
  12. Business and leadership: Start Right; Marketing for Midwives; Birth Business Club; Birth Center Incubator; How Midwives Make Money
- Every course entry (MWC or added) has an upload for the completion certificate (photo or PDF), stored with her account like the card photos. This is her proof of CEU hours if a credentialing body audits her.
- MWC courses: typing a course name suggests MWC courses first and pre-fills hours, domain and MEAC CEU status. Credential gaps can suggest matching courses (MWC listed first, labeled). Upsell is the Skool membership, never during birth logging. MEAC CEU eligibility for each credential is tagged "check with credentialing body" until confirmed.

- **Clarified with Tiney (Dec 8 2026):**
  - Photos and certificates stay on the phone (and in her backup file) until accounts exist; then they move to her account.
  - Domain topics (shown in brackets): Emergency skills (hemorrhage, shoulder dystocia, breech, twins, cord prolapse, emergency drills and transfer of care); Clinical skills (suturing, IV and phlebotomy, injections, fetal heart monitoring, cervical and pelvic assessment, newborn exam, gestational age, lab interpretation); Pregnancy and prenatal care (physiology of pregnancy, common complaints, complications and risk screening, ultrasound and genetic screening counseling, prenatal education); Labor and birth (physiologic birth and labor support, positioning and spinning babies, waterbirth, VBAC, third stage and placenta); Postpartum and newborn (postpartum recovery, newborn care and jaundice, infant feeding, lactation, tongue tie); Perinatal mental health (perinatal mood and anxiety disorders, trauma-informed care, birth trauma, loss, stillbirth and grief); Equity and justice (cultural humility and birth justice, anti-racism, LGBTQ+ inclusive care, disability-informed care, language access); Nutrition, herbs and holistic care (prenatal nutrition, herbal medicine, homeopathy, functional and integrative approaches, bodywork); Pharmacology (midwifery medications, anti-hemorrhagics, Rh immune globulin, antibiotics for GBS, contraindications and interactions); Reproductive and lifespan health (family planning and contraception, well-person care, menopause, fertility, abortion or miscarriage care); Professional practice (ethics, informed consent and refusal, charting and records, HIPAA or OSHA training, peer review, legal and regulatory, scope of practice); Business and leadership (practice management, billing and coding, insurance, starting a birth center, marketing, hiring and staff, precepting and teaching). Doula training is not a topic.
  - Required rows are labeled "Maternal resuscitation, CPR/BLS" and "Neonatal resuscitation (NRP)", each with separate Front and Back photo spaces.
  - Layout (Tiney, Dec 8 2026): one title only, "Trainings and continuing education". Everything under it is an arrow drop-down: "Required certification" first, then the 12 domains. No other subtitles.
  - Course fields: one "Course, teacher or organization" box (typing suggests MWC courses), domain, date completed, hours, certificate. No expiry on courses.
  - "Counts toward" credential tags: left out for now (too heavy for students); add later for practicing midwives.
  - MWC course hours: not pre-filled yet; she types them.
  - Cultural awareness: Equity and justice courses have a checkbox "This was a cultural awareness course"; only ticked courses count toward NARM's 3-year rule and the Home warning.

## Ideas being explored (NOT decided; do not build yet)
Items marked * are undecided.
- Reflection prompts after a log entry: optional extra some users may adopt. Not the reason people open the app (the tracker is).
- * 2-hand vs 4-hand catch: an interesting reflection detail. NARM's instructions don't address 4-hand catches. Undecided whether it belongs in the app.

## Rules engine test scenarios (DRAFT: Tiney to review before use)
Build these as automated tests. Each must pass before any new screens are built. If a scenario and the rules table disagree, stop and ask Tiney.

1. **Twins, student primary:** one PUS birth with twins, student does both newborn exams as primary → +1 PUS birth, +2 PUS newborn exams.
2. **Preceptor catches:** birth logged as primary but preceptor caught the baby → counts as an AUS birth, not PUS; show a note explaining why.
3. **Too early for primary:** 17 AUS births logged, then a PUS birth → warning; PUS birth not counted until 18 AUS births exist.
4. **Threshold met:** 18 AUS births, then a PUS birth → counts; Phase 2 still shows incomplete until 20 AUS births.
5. **Category sequencing:** a PUS prenatal logged before the AUS prenatal requirement (25, including 3 initial) is complete → not counted as PUS yet; explain why.
6. **Primary exams before primary births:** AUS newborn exams complete (20), then a PUS newborn exam with no PUS births yet → counts.
7. **Recent-primary window:** a PUS birth dated more than 3 years before the planned Phase 3 submission date → still counts toward the 20 PUS births, but not toward "10 within 3 years." Planned submission date defaults to today and is editable.
8. **COC trimester rule:** 5 prenatals all in one trimester + birth + newborn exam + 2 postpartums → not full COC.
9. **COC postpartum rule:** 5 prenatals across 2 trimesters + birth + newborn exam + 1 postpartum → not full COC (needs 2).
10. **Postpartum timing:** visit at 20 hours after birth → not a postpartum visit; at 25 hours → counts.
11. **Newborn exam timing:** exam at 14 hours after birth → does not count as a newborn exam; at 10 hours → counts.
12. **Client exclusion:** birth where the preceptor (or student) is the client → excluded with explanation.
13. **Planned hospital rule:** 10 observed births with only 1 planned hospital birth → Phase 1 hospital requirement incomplete (Phase 1 births only, per Form 110). An intrapartum transport (or a birth in the car) still counts as a Phase 1 birth, but does not count toward the 2 planned hospital births; a planned hospital birth after antepartum referral does. (Updated Dec 2026 from NARM Form 110.)
14. **Code reuse:** same client, second pregnancy, same code → warning; a new code is required for each subsequent birth.
15. **Unregistered preceptor:** experiences signed under a preceptor not confirmed as NARM-registered at the time → flagged as invalid.
16. **Clinical span:** earliest Phase 1–3 clinical to latest spans under 2 years → flag that a written explanation is required; over 10 years → older clinicals fall outside the window.
17. **Home birth minimum:** 4 home births across all roles → requirement unmet; 5 → met.
18. **Prenatal type:** a prenatal logged as Initial → counts as an initial prenatal exam; one logged as Routine or Urgent → counts as a prenatal but not as an initial exam. (Replaces the earlier split-initial scenario, Dec 2026.)
19. **15 with a prenatal, 5 COC:** 20 PUS births: 5 full COC, 10 with one PUS prenatal before the birth, 5 with none → 15 count toward "births with a PUS prenatal" and 5 toward COC. A prenatal on the same day as the birth is not "before".
20. **Parent catches:** birth logged as primary and a parent caught the baby → still counts as a PUS birth; show a note that it counts only if the student was responsible for all elements of the delivery.
21. **Out-of-hospital Primary births:** planned home or birth center and born at home, birth center or Other → counts toward the 10 out-of-hospital; born in transit or hospital, or planned in hospital → doesn't. Any Primary birth still counts toward the 10 within 3 years.
22. **Transports:** 5 Assistant transports → all count, the 5th warns (limit 4); 3 Primary transports → all count, the 3rd warns (limit 2).
23. **COC transport:** a birth with every COC visit done but transported to hospital → not full COC; still a Phase 3 birth.

## Next task (updated Dec 8 2026)
- **Done:** all the NARM rules live in one file (rules.js), and the 23 test scenarios are built and passing. Run `node tests/scenarios.test.js` after any rule change.
- **On hold (Tiney, Dec 8 2026):** password protection, pre-filling hours for MWC courses, the design for free-text notes, and checking the app's wording about NARM's complaint deadline against NARM's policy. Added Dec 9 2026: Amazon affiliate links on the reading lists (Tiney is finding her Amazon Associates tracking ID).
- **Small items:** turn on the link to download the sample agreement once MWC's website page exists. Add the link to MWC's clickable state-law map (Exploring) once Tiney's design team sends it (drafted, link pending, Dec 9 2026). Idea (paused by Tiney, Dec 9 2026): show her state's details in a pop-up in My path, plus the link to the whole map; needs either a web address per state or the state details as a spreadsheet.
- **Form generation (step 2):** Forms 110, 111, 112, 113, 102 and 200 are built. The planned "check the counts match" on signed pages was dropped (Tiney, Dec 9 2026: a competent student makes sure every form is initialed).
- **NARM application (Me), built Dec 9 2026 (Tiney):** a place to keep the signed scans she submits to Certemy, instead of scattered Google files. First she chooses "How are you submitting?": **One section at a time** (one upload slot per form: 102, 110, 111, 112, 113, 200, 201, 202, 205a, 205b, with "x of 10 uploaded" and a ✓ on each filled slot) or **All at once** (one slot for her whole signed application). She can switch anytime; files under the other choice are kept, with a note saying so. Each slot takes photos or PDFs, more than one if needed (e.g. a Form 202 per preceptor), each with Open and Remove. Files stay on the phone and in her backup until accounts exist (settings.application; slot list in rules.js → applicationUploads).
- **Preceptor-side forms (Tiney, Dec 8 2026):** Forms 202, 205a, 205b, 700 and the Quarterly Evaluation are saved blank in forms/. Filling them in waits for the Precepting life cycle (a logged-in preceptor gets them fully filled out). Meanwhile students can print them blank: 201 (June 2025, 40 pages, always blank: the app never pre-fills the preceptor's dates), 202, 205a and 205b are in an "All NARM forms" drop-down at the bottom of Progress (built Dec 8 2026; list in rules.js → blankForms); the Quarterly Evaluation is in Me, on each preceptor's page. Form 700 (Preceptor Registration: how a midwife registers with NARM as a preceptor) is linked on the Add preceptor screen, next to "I verified she is a NARM Registered Preceptor", and on the preceptor's page in Me while her registration isn't confirmed (Tiney, Dec 8 2026).
- **Form 201 reference copy (Tiney, Dec 8 2026):** NARM forbids students pre-filling Form 201 dates ("Students should not fill in or pre-populate these dates"), but the only way to get her dates into the right places is to show where they go. So "Print my dates on Form 201 (reference copy) ›" (on the Form 201 card on Progress; in "All NARM forms" only when the Form 201 card isn't shown, i.e. Credentialing without Apprenticing — Tiney removed the duplicate, Dec 10 2026) first shows a warning quoting NARM's rule ("I understand, print the reference copy" / Cancel), then prints NARM's Form 201 with her Knowledge and Skill dates typed in their boxes (initials blank), every page stamped in red "REFERENCE COPY — NOT FOR SUBMISSION. Your preceptor must date and initial a blank Form 201 by hand." plus a large diagonal stamp, followed by a clean blank Form 201. The item-to-box positions (all 645 dateable items, matched to the June 2025 PDF) are in forms/narm-form201-2025-06.positions.json, built by tools/form201-positions.py (rerun when NARM revises Form 201); settings in rules.js → form201Reference. "Print every form" still includes only the blank Form 201.
- **"Print every form (one PDF)" (Tiney, Dec 8 2026):** in the "All NARM forms" drop-down. One PDF with every form in order 102, 110, 111, 112, 113, 200, 201, 202, 205a, 205b (rules.js → printAllOrder). Filled forms use her picks from each form's screen, which are now saved (settings.formPicks); if she hasn't picked, the first eligible ones in date order.
