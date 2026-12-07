# PEP Tracker (working name) — Project Brief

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
2. **Codes only, never client names.** NARM requires client codes. Never store client names, addresses, phone numbers or other identifying details. (Confirm privacy approach with a privacy professional before launch.)
3. **Track form versions.** NARM revised its forms in July 2025. Students mid-application may be on older versions.
4. **Never imply NARM endorsement.** Not affiliated with NARM. Say so clearly in the app.
5. **The app does not replace signatures.** NARM requires preceptor wet signatures (black ink, hand-signed) on Form 112g and all preceptor-related forms. Digital, typed or stamped signatures are not valid. The app prepares paperwork; it never "signs" or presents logs as verified.
6. **Not a school.** Present it as a study and tracking companion, not a midwifery education program. (State education rules not yet verified.)
7. **Phone-first, neurodivergent-friendly.** Few taps, clear next step, no clutter. Installable from the browser (PWA) before any App Store version.
8. **Get the data model right early.** Changing data structure after real users exist is the hardest kind of revision.

## NARM PEP rules (verified Dec 2026 from narm.org and info.narm.org)

### Roles / phases
| Phase | Role | Requirements |
|---|---|---|
| 1 | Observer | 10 births, any setting, any role (observer, doula, family, friend, beginning student). At least 2 must be planned hospital births. Intrapartum transports do NOT count; a planned hospital birth after antepartum referral does. Any person present can verify. |
| 2 | Assistant Under Supervision (AUS) | 20 births, 25 prenatals (at least 3 initial prenatal exams), 20 newborn exams, 10 postpartum visits. Observation alone does not count. |
| 3 | Primary Under Supervision (PUS) | 20 births, 75 prenatals (20 initial), 20 newborn exams, 40 postpartum exams. |
| 4 | Primary Under Supervision | 5 additional births. Before the exam, or submitted within 6 months of passing (one 6-month extension allowed). |

### Phase 3 birth sub-requirements (of the 20 primary births)
- At least 5 with full Continuity of Care (COC)
- At least 10 additional births with at least one prenatal done by the student as primary before labor
- At least 10 in a community setting
- At least 10 within the 3 years before Phase 3 submission

### Continuity of Care definition
- At least 5 prenatal visits spanning at least 2 trimesters
- Attendance at the birth
- A newborn exam
- At least 2 postpartum exams

### Other clinical requirements
- At least 5 home births in any qualifying role
- Clinical training (Phases 1 to 3) must span a minimum of 2 years and a maximum of 10 years. If under 2 years, a written explanation is required.
- All documented births must be in the US or Canada.

### Sequencing rules
- At least 18 of 20 AUS births must be done before the first PUS birth. Preceptor may require more.
- AUS prenatals, newborn exams and postpartums must be done before PUS experience in the SAME category can be documented.
- PUS prenatals, newborn exams and postpartums may begin before PUS births begin.

### Counting rules
- If the preceptor catches the baby, that birth counts as AUS, not PUS.
- Twins count as ONE birth (assist or primary) but TWO newborn exams.
- Births where the student or preceptor is the client do NOT count.
- Newborn exam: complete exam within 12 hours of birth.
- Postpartum visit: after 24 hours and up to 6 weeks; does NOT include the immediate postpartum exam.
- Initial prenatal exam: intake interview, history (medical, gynecological, family) and physical exam. May be spread across more than one early visit.

### Client codes
- Every client gets a unique code. Each subsequent birth with the same client (including twins) gets a new code.
- A preceptor's students must all use the SAME code for a shared client.
- No duplicate codes.

### Preceptors
- Must be a NARM Registered Preceptor BEFORE supervising anything that will be submitted. Unregistered preceptor = invalid sign-offs.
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

## First task
Build a prototype where I can log one birth on my phone and see which PEP requirements it counts toward, using the rules table above. Students only. No accounts yet. Keep it simple and explain each step.
