# Cadence · UX round 2: baseline, register, proposal, build and proof

November and December 2026. Sections 1 to 10 are Phases 1 to 3 (the baseline, the register of complex steps and the proposal),
as they were approved; **sections 11 and 12 are Phases 4 and 5**: what was built, and the proof that it changed only what it
meant to. Every number here was measured on the built page with made-up people (`test/fixture.js`) and the synthetic month
(`test/exports.cjs`), unless it says it was counted from the code.

Contents: 1 Baseline · 2 How the steps were measured · 3 The jobs today · 4 The register · 5 The proposals · 6 Undo and Redo ·
7 Ranking · 8 Parity map · 9 Function changes (suggestions only) · 10 For your decision · **11 What was built** · **12 The proof**

---

## 1. Baseline (Phase 1)

| What | Result |
|---|---|
| Commit | `325b245` on `claude/build-request-nj4kyb` (the baseline: every comparison in Phase 5 is against it) |
| `npm run build` | builds; `out/mc.html` is byte for byte `final/Cadence.html` |
| `npm test` | passes (all 14 Node suites, the v33 counting rules on 10,000 synthetic people among them) |
| Every browser suite (`tools/runall.sh`) | 41 of 44 pass. `trust`, `folder` and `datafolder` stop when Chromium closes on reopening a page that keeps a data folder: the container's known crash, described at the top of `tools/runall.sh`. None of them had a failed check before it stopped (datafolder passes its 11 checks, then the crash is counted as its 12th) |
| Outputs | 60 files: every suite run again with a preload that keeps each file its page downloads (47), and the walked jobs below (13). Listed in 1.1 |
| Screenshots | 200: the 8 roles, every page each has, Light and Dark, at 1440 × 900, 1280 × 800, 768 × 1024 and 390 × 844, a month loaded. None is wider than the screen |
| Raw material for Undo and Redo | 62 toast Undos, 91 `queueWrite` calls, 19 shared-data saves outside `queueWrite`, and every key kept in the browser (6.1) |
| Top bar | every role from 768 to 1920 px in 16 px steps, and at 360, 390 and 430 px, with and without two copies of Refresh data (6.4) |

Everything is in `ux-baseline/`, kept out of git (`.git/info/exclude`): `run/` (each suite's log and screenshots),
`outputs/<suite>/files/`, `outputs/walk/<job>/`, `shots/`, `inventory/` (`raw-material.md`, `closures.md`, `bar.tsv`),
`walk/` (`results.jsonl`, one screenshot per job) and `tools/` (the scripts that made all of it). The scripts are not in the
repository either; section 10 asks whether to keep them in `tools/ux/` so that Phase 5 can run the same ones. If this
container is reset before Phase 5, the baseline is made again from `325b245` with the same scripts: every output is made from
the code and the synthetic data, so it comes out the same apart from the times a file records.

### 1.1 The outputs kept

| Output (the brief's list) | Kept | Made by |
|---|---|---|
| The monthly workbook | `MC Monthly Report - Sep 2026.xlsx` (7 builds) | buildflow, nosched, folder, xss; walk W1 |
| The incentive file | `MC_all_team_incentive _data -2026-09.xlsx` (10 builds, after corrections too) | incmail, incedits; walks W1, W3 |
| The deduction email and its workbook | `MC Monthly Deduction - Oct 2026 For Review.eml`, `… Final.eml`, the workbooks of Sep, Oct and Nov 2026 | walk M1; attflow, dedcycle, smartlink |
| The incentive email and its workbook | `Sep 2026 incentive Data for review.eml`, the final one, `Results for review - Aug 2026.eml` | incmail; walk S1 |
| The final result form | `Final result For Aug. 2026 Incentive.eml` | incmail |
| The one-to-one form | `One-to-one - Omar H. - Sep 2026.pdf` | walk P1 |
| Smart-Link attendance | `Smart-Link Attendance -Sep 2026.xlsx` (5 builds) | smartlink; walk W1 |
| The IVR workbook, email and picture | `IVR Daily Record - Virgin Mobile - Oct 2026.xlsx`, `IVR-Summary-Daily-Report-2026-10-07.eml`, `.png` | rb158 |
| The Weekly commercial deck and email | `Beyond_One_Member_Care_Review - 22 Oct 2026.pptx`, `Weekly Commercial Presentation - 22 Oct 2026.eml` | weekly |
| The Performance Review deck and email | `MC_Performance_Review - 4 Nov 2026.pptx` (5), `MC Performance Review - 4 Nov 2026.eml` | perfrev |
| CSV exports | `MC Roster - <day>.csv` | xss |
| The data export | `MC Data backup - <day>.mcbak` (its password is the datafolder suite's) | datafolder |
| Others | the attendance template, the EVAL template with IDs, the brands' history (`.json`) | attflow, walk W2, quality, walk Q1, dailyhist |
| **Not kept yet** | the daily brand emails (they are copied or saved from the Report builder's preview, which needs a day's full set of exports and the shared data the suites mock) | to be made from `325b245` before the first change, with the mailboard suite's set-up (10) |

---

## 2. How the steps were measured

A small walker (`ux-baseline/tools/walk_jobs.cjs`) opens the built page as a role, puts the page where the job starts through
the test hooks (that part is not counted), then does the job the way a person does it: real clicks, real typing, real file
choices. A counter inside the page records the real clicks and keys, the files chosen, every page, tab, drawer and dialog the
job passed through, and the toasts. The walker writes down what the person decides, waits for, has to look up elsewhere, and
each time they leave Cadence for Outlook or Excel. Keys include the characters typed into a box.

What this does not do: it walks one person's path with made-up people; a real month has more names to link, more corrections
and more agents. Where a job repeats per person (a one-to-one per agent), it is measured once and the scale is given. Jobs the
walker could not reach without the shared data (the daily brand emails, an agent's signature) are counted from the suites'
own steps or from the code, and say so.

---

## 3. The jobs today

| Job | What | Role | Places | Drawers / dialogs | Clicks | Keys | Files chosen | Decisions | Waits over 0.4 s | Out of Cadence | Looked up elsewhere |
|---|---|---|---|---|---|---|---|---|---|---|---|
| W1 | Build the month: Import, Review, Export (the workbook, the incentive file, the history, Smart-Link) | WFM analyst | 7 | 1 / 1 | 17 | 4 | 1 | 3 | 3 | 1 | 3 |
| W2 | Attendance templates: one per supervisor, made and sent | WFM analyst | 2 | 1 / 0 | 3 | 0 | 0 | 0 | 0 | 1 | 1 |
| W3 | A correction after the review, then the incentive file again | WFM analyst | 3 | 0 / 0 | 7 | 16 | 0 | 2 | 0 | 1 | 1 |
| M1 | Deduction and absences email: for review, then final | WFM manager | 3 | 0 / 0 | 9 | 10 | 0 | 1 | 1 | 2 | 1 |
| S1 | The month close: 8 steps from the incentive data to the final incentive data | Senior manager | 3 | 0 / 1 | 17 | 39 | 0 | 3 | 0 | 5 | 1 |
| P1 | One agent's one-to-one: arrange it, fill the form after it, save | Supervisor | 2 | 1 / 0 | 5 | 147 | 0 | 2 | 0 | 0 | 0 |
| P3 | Finish my team | Supervisor | 1 | 0 / 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Q1 | The Final EVAL: the template, the filled EVAL dropped, names linked | Quality team | 1 | 0 / 0 | 2 | 0 | 1 | 0 | 0 | 1 | 0 |
| AD1 | View as a supervisor, then back | Admin | 1 | 1 / 0 | 2 | 0 | 0 | 1 | 0 | 0 | 0 |

- W1 visits Import, then Review's Checks, Issues, KPI results and Preview, then Export: 7 places. Two names were not on the
  roster; one had likely matches (pick one), the other none (added as a new person). The builds are four separate actions.
- W3: a correction typed as words ("Omar H. SL 5 Sep") still asked who "omar h" is, with 4 people to choose from, though one of
  them is exactly that name on the roster. Then Export, Build Incentive File, and the file goes out again.
- S1: 3 places (Month Close, Incentive Email, Results), the Finalize dialog, 5 emails taken to Outlook. After Finalize on
  Results there is no way back to step 7 but the page list. The review email needs the VP's address, which sits folded under
  Set once › Email addresses. In this walk the incentive file was not with the shared data, so steps 1 and 8 made the email
  but not its attachment; with the file they are 2 clicks each, as the incmail suite shows.
- P1 is one agent: the day and Arrange, Fill In, Held, the date, three actions (each an action, an owner and a due date), the
  review date, Save: 5 clicks and 147 keys. A supervisor in the made-up roster has 14 agents. The owner was typed three times.
  (The walk also pressed Download PDF to keep the form for the baseline; that click is left out of the count.)
- P3: Finish My Team stays disabled, with its reason, until every one-to-one is done.
- AD1 was walked as far as the View as drawer; choosing a role in it was not walked (the walker did not find its buttons).
- Not walked, counted from the suites: the day's reports (WFM analyst, every day). rb158 drops the day's exports on Report
  builder (1 file action); mailboard then opens WFM team › Emails › Daily Brand Emails (2 clicks), and for each of the four
  brands opens its card, saves or copies the email for Outlook and drags it to Sent (3 actions each, 12); the IVR scorecard is 2
  more (open it, save its email). About 17 actions and 5 trips to Outlook a day.

---

## 4. The register (Phase 2)

A step is in the register only when the walk, a suite or the code shows one of the brief's signs of a complex step. How often:
D daily, W weekly, M monthly. Pay risk: whether a mistake here can reach someone's pay.

| ID | Role | Job · where | Why it is complex | Evidence | How often | Cost |
|---|---|---|---|---|---|---|
| R01 | WFM analyst | A correction after the review · WFM team › Emails › Corrections, then Export | One job over 3 places; the incentive file has to be built again by hand and sent again after each correction; a problem (an out-of-date file) shows only when someone notices | W3: 3 places, 7 clicks, 16 keys; `js/attupd.js` `updApply`; Export `#buildInc` | M, several times | ~1 min each. **Pay risk**: an incentive file built before the last correction can be sent |
| R02 | WFM analyst | The same correction · who the name is | The person picks who the name is even when it is exactly a roster name: Cadence could work it out | W3: "Choose who “omar h” is", 4 choices, the roster has "Omar H." | M, per correction | a decision each. **Pay risk**: the wrong person picked moves a day off someone else's pay |
| R03 | Every role | The month close's links · the bell, Today, the dashboard's Continue | 8 of the 10 steps' links open a page, not the step: `ws:cycle` (4 steps), `ws:team` (2), `ws:quality`, `ws:results`; only `step:import` and `wfm:mail` land on the work. The page's own kinds that land on a card (`objcard`, `board`, `qnames`, `finish`) are not used by the steps | `js/calendar.js` `CAL_STEPS`; `js/today.js` `todayGo` | M, 10 steps across 5 roles | a scan and 1 to 2 clicks per step to find it |
| R04 | Senior manager | Finalize, then the final result form · Results, Supervisors | After Finalize on Results the next step (7) is on Supervisors, reached only through the page list | S1 trail: Results → Supervisors by the page list | M | a click and a scan; the next step not offered |
| R05 | Senior manager | Step 5, the review email · Supervisors | The email needs the VP's address, which sits under Set once › Email addresses, folded; the step does not say where | S1: opened Set once to type it | M (first month, or a new VP) | a look-up |
| R06 | WFM analyst | The month's files · Export | Four separate builds (the workbook with its dialog, the incentive file, Add to the History, Smart-Link); nothing says which of the four are done this month, so one can be forgotten | W1: 4 actions and a dialog on Export | M | a forgotten history month, or Smart-Link not sent |
| R07 | WFM analyst | Names not on the roster · Review › Checks, the Link drawer | Three clicks a name (the check, Link…, the person) plus a decision the analyst must look up elsewhere; the drawer then closes, and the next name starts again from the list | W1: 2 names, 6 clicks, 2 decisions, 2 look-ups | M, a few to many names | **Pay risk**: a name linked to the wrong person |
| R08 | Supervisor | One-to-ones · Team › Step 3 and the form | Per agent: a day and Arrange, then the form; the owner typed three times; the review date typed again; repeated for every agent | P1: 5 clicks and 147 keys for one agent; 14 agents in the made-up team | M × 14 agents × 12 supervisors | the biggest typing load of the month |
| R09 | WFM analyst, WFM manager | Files · 14 places that take a file | Each box's Choose button takes only its own kind: `picker`, `rosterPicker`, `histPicker`, `wbPicker`, `revPicker`, `dnPicker`, `upRepPick`, `logoPicker`, `wfmWmImage`, `bkFile`, `data-updpick`, `data-prpick` (3), `data-rbpick`, `data-wcpick`. A file dropped anywhere goes through Recognise files; a file chosen in the wrong box does not (the roster box says "No roster found… What is it?") | `js/ui3_body.html`, the modules; `js/recog.js` (the page's drop) | D to M | a person has to know which box takes which file |
| R10 | Senior manager, WFM analyst | Confirms that Undo can replace | "Click again to remove" a rules set (`#ruleDel`), "Click again to reset" the supervisor scorecard (`data-screset`), "Click again: back to the usual list" (`data-increset`), and the dialog "Use the Genesys names as the names?" (`dNames`). Each is a second click for something that can be put back | `js/ui3.js:4214`, `js/senior.js:474,482`, `js/sysnames.js:310` | M | a second click each; two of them have no Undo today |
| R11 | WFM manager | The deduction email · WFM team › Emails | The page opens on whichever stage was last shown; for the final the person chooses Final after the deadline | M1: 9 clicks, 2 trips to Outlook, "come back after the deadline" | M | a decision |
| R12 | WFM analyst | The day's reports · Report builder, then Emails › Daily Brand Emails | After the day's exports are read, the board is on another tab; the next step is not offered | rb158 and mailboard (section 3) | **D** | 2 clicks a day |
| R13 | WFM analyst | Joining dates · Review › Checks | The check "No joining date for 48 people" names the problem but offers no way to fix it from there (People › Import roster now reads HR's hire dates) | W1 Review: the check is "For your information" | M | a look-up; months in the job not checked |
| R14 | Every role but the agent | Undo · the toast | Undo exists only inside a toast: one at a time, 7 seconds, replaced by the next toast; no Redo | 62 toast Undos (6.1) | D | a change made by mistake after another toast cannot be put back |

Looked at and not in the register:

- **The WFM team page's 12 tabs in five groups**: the month's four steps come first, as the team asked (*every page in the
  order the month is done*). Kept.
- **Five trips to Outlook in the month close**: Cadence makes drafts and sends nothing, by design. Kept.
- **The supervisor's Finish My Team** says why it is disabled. **The Quality page's six steps** took 2 clicks and the file in
  Q1, with nothing to link in the made-up EVAL.
- **Not walked yet, so not claimed complex**: Match system names and Duplicates, Reconcile with the old Excel, vacation cover,
  Saved uploads, opening the shared data, the agent's signature and objection (they need the shared data or a filled form in
  the walk). They are listed in 10 to be walked first if you want them in this round. Walked after the build: see 13 (two
  bugs fixed, six new entries, R15 to R20).

---

## 5. The proposals (Phase 3)

Each proposal uses the brief's moves in their order. "Quick win" means one page and the layout as it is. Counts marked
*planned* are counted from the design; Phase 5 measures them again with the same walker. Every proposal keeps what is counted,
stored and sent; section 9 lists the ideas that would not.

| # | For | Move | Before | After | On screen | Code · risk | Proof | Size |
|---|---|---|---|---|---|---|---|---|
| P01 | R01 the incentive file after a correction | Catch it early; the fix where the problem shows | W3: 3 places, 7 clicks; nothing says the file is out of date | The bell gets a line "The incentive file is older than the last correction" with **Open**, landing on Export's Build Incentive File; on Export that line says when it was built and when the last correction was made. *Planned*: 6 clicks, and the out-of-date file is shown wherever the person is | a status line on Export, a bell line (both existing patterns) | `js/attupd.js` (when the last correction was made, already in its records), Export's render, the bell's list · low: reads what is kept, writes nothing new | `test/incedits.cjs` unchanged; a new check in `test/ux2.cjs`; the incentive file identical | Quick win |
| P02 | R02 who the name is | Do it for them | 2 decisions (who, then Apply) | When one roster person has exactly the typed name (case, spaces and a final dot aside, or their Genesys name), the "Choose who" box starts on them; it stays there to change. *Planned*: 1 decision | the same box, chosen | `js/attupd.js` / `js/updparse.js`, the choosing only · low | `test/attupd.cjs`, `test/dedcycle.cjs`; a new check with two close names (Omar H. and Omar I.) | Quick win |
| P03 | R03 the month close's links | The fix where the problem shows | Open lands on a page, then a scan and 1 to 2 clicks | Each step's link lands on its card: the EVAL step on the names to link (`qnames`) while there are some; steps 2, 3, 5 and 7 on their own step on Supervisors, opened and scrolled to; the objections on the objections card (`objcard`); the one-to-ones on the board (`board`); Finalize on Results with the focus on Finalize. *Planned*: 1 click | nothing moves | `js/calendar.js` (the steps' `go`), `js/today.js` (one more kind that opens a Supervisors step), `js/ux.js` `uxStepSet` · low | `test/steps.cjs`, `test/ux.cjs`; `test/ux2.cjs` opens every step's link for every role and checks where it lands | Quick win |
| P04 | R04 after Finalize | One next step | the page list, then a scan | The toast shown when the month is finalized offers **Next: final result form**, landing on step 7 | the toast's action | `js/checks.js` `finalizeMonth`'s toast · low | the month's records identical; `test/ux2.cjs` | Quick win |
| P05 | R05 the VP's address | The fix where the problem shows | a look-up under Set once | While the review email has no address in To, step 5 says so, and its link opens Set once › Email addresses with the cursor in that box | a status line in step 5 | `js/senior.js` (step 5) · low | `test/incmail.cjs`; the email identical once the address is typed | Quick win |
| P06 | R06 Export's four builds | One next step (option A, recommended) or merge (option B) | 4 actions and a dialog; nothing says which are done | **A**: each of the four lines says whether it was done for this month, from what Cadence already keeps (the month in the history, the incentive file kept with the shared data, the workbook in Saved workbooks, the Smart-Link file); the first one not done is the primary button, and each build's toast offers the next. Same clicks, nothing forgotten. **B**: one action builds the three files and adds the month to the history, with the same dialog; fewer clicks, but three downloads at once can be stopped by the browser's "download multiple files" question | A: status words and which button is primary | `js/ui3.js` Export · A low, B medium | the three files identical (Phase 5 diff); `test/buildflow.cjs` | A quick win, B bigger |
| P07 | R07 names not on the roster | Batch | 3 clicks a name: 3 × N | In the Link drawer, after a name is linked or added, the drawer shows the next name not on the roster, with Skip; the person still picks each one, and each link is logged as now. *Planned*: N + 2 | the same drawer | `js/checks.js`, `js/ui3.js` (the Link drawer) · medium | `test/buildflow.cjs`, `test/recon.cjs`; a check that two names link in a row | Quick win |
| P08a | R08 the one-to-one form | Remember | 147 keys for one agent | In the form, an action's Owner starts as the owner of the action above it on that form, and the review date starts as the last action's due date. Both can be changed; nothing is saved until Save. *Planned*: about 100 keys | the same fields, filled | `js/forms.js` · low | a form saved with the defaults is the same record as one typed the same; its PDF identical | Quick win |
| P08b | R08 arranging the one-to-ones | Batch | a day and Arrange for each agent: 28 actions for 14 | Ticks on the board's "To arrange" agents and the bulk bar's **Arrange on** a day. *Planned*: the ticks (or Select all), a day and one click | the bulk bar, as on Results | `js/team.js` · medium | `test/ux2.cjs`; each arranged one-to-one the same record as one arranged alone | Bigger: after Undo, so a batch can be put back |
| P09 | R09 files in the wrong box | Do it for them | an error toast with "What is it?" | A file chosen in a box that does not take its kind goes to Recognise files, which says what it is and where it goes (Use it for), as a file dropped on the page does now. Every box keeps its kind and its button | none | each box's change handler, through one helper · medium | `test/recog.cjs`; a check per box with a file of another kind | Bigger: start with Import, People › Import roster, History, Report builder and Corrections |
| P10 | R10 confirms | Undo instead of asking | 2 clicks, or a dialog | Removing a rules set, resetting the supervisor scorecard, the incentive list back to the usual one, and using the Genesys names as names happen on the first click, with Undo (and Redo) from the toast and the bar. Their log lines stay. Finalize, Reopen, Build, sending and access keep their confirms | the second click and the `dNames` dialog go | `js/ui3.js`, `js/senior.js`, `js/sysnames.js` · low once Undo is in | `test/undo.cjs` (each one done, undone, redone) | Quick win, after Undo |
| P11 | R11 the deduction email's stage | Remember | a decision each time | The Deduction email opens on the stage that comes next for the period: For Review until the review email is made, then Final. Kept in this browser only (a new per-browser key), and the switch is still there | the same switch, set | `js/ui3.js` (the email's stage) · low | `test/dedcycle.cjs`, `test/mailboard.cjs` | Quick win |
| P12 | R12 the day's reports | One next step | 2 clicks to the board every day | When the day's exports are read on Report builder, the toast offers **Open the day's emails**, landing on Emails › Daily Brand Emails | the toast's action | `js/rbx.js` · low | `test/rb158.cjs`, `test/mailboard.cjs` | Quick win |
| P13 | R13 joining dates | The fix where the problem shows | the check names the problem only | The check "No joining date for N people" gets the action **Import hire dates**, opening People › Import roster's file box | the check's action, as other checks have | `js/ui3.js` (the checks) · low | `test/joining.cjs`, `test/tenure.cjs` | Quick win |
| P14 | R14 Undo | — | the toast only, 7 s, no Redo | Undo and Redo in the top bar, the keys, and one history the toast shares (section 6) | the two buttons | `js/undo.js` and the ~62 places · the main work | `test/undo.cjs` (6.7) | The round's main change |


---

## 6. Undo and Redo: the plan

### 6.1 The two lists

From the raw material: 62 toast Undos, 91 `queueWrite` calls and 19 saves outside it (`ux-baseline/inventory/raw-material.md`
lists each with its file, line and function). Grouped by the records they touch:

**Joins the history** (each entry: its label, its undo and redo, the records it touches by key, its month):

| Kind | Records (keys) | Where in the code | Undo today |
|---|---|---|---|
| A person's details, scorecard, joining date; the People table | `roster/<id>` | `updatePerson`, the Person drawer, People, `applyJoining` | yes for most (toast) |
| Adding and removing people; a name added as a new person | `roster/<id>` | `addPerson` (its redo: `restorePeople`, same id), `removePeople` / `restorePeople` | yes |
| Links of names, never offer again, kept as different people, combined people, system names, Genesys names used as names | `config/attLinks`, `config/nameLinks`, `roster/<id>`, `att/<m>/edits/<p>` | `js/checks.js`, `js/sysnames.js` (`applySysMatches`, `combineApply`, `useSysNames`, `unsayNo`) | yes |
| Attendance days, corrections applied and removed, attendance sheets removed, the deduction period's first days | `att/<m>/edits/<p>`, `att/<m>`, `ksrc/<m>`, `dednext/<id>` | `editAttDay`, `updApply` / `updRemove`, `#attCard`, `dnClear` | yes |
| Eligibility by hand, adjustments, reconcile's choices | `final/<m>` (adjustments only, a month not final), `cmp/<m>` | `js/portal.js`, `js/compare.js` (`rcAccept`, `rcWriteAdj`) | yes |
| Quality values typed or pasted, CSAT, names linked in the EVAL | `quality/<m>` | `js/quality.js` (`qWrite`, `qMove`, `renderCsat`) | partly |
| Incentive rules, KPI scorecards, the supervisor scorecard, the incentive list, bases | `rules/<m>`, `config/scorecards`, `config/spvcard`, `config/inclist` | `js/rules.js`, `#scoreBody`, `saveSpvCard`, `saveIncList` | partly (the scorecard reset and the list reset have none) |
| The month close: Mark done, due days, the one-to-ones deadline, email addresses, a team's Finish and its reopening | `cal…`, `cycle/<m>`, `config/contacts`, `spvdone/<m>_<p>` | `calMark`, `cycleUpdate`, `saveContact`, `finishTeam`, `reopenTeam` | Mark done only |
| The emails' own settings and Mark as sent | `config/email`, `config/email-inc`, `dailymail/<d>` (sent marks) | `persistMail`, `dmSetSent` | Mark as sent |
| The one-to-one form while the supervisor is still writing it | `forms/<id>` | `saveForm` | no |
| Weekly commercial and Performance Review: outages, logos, calls kept, settings | `config/outages`, `config/decklogos`, `config/weekly` | `js/weekly.js`, `js/perfrev.js` | yes |
| Settings, the logo, Smart-Link's list, the KPI file, the IDs file, the history months added or removed, what Recognise files was taught | `config/settings`, `config/logo`, `config/smartlink`, `kpi/<m>`, `config/ids`, `history/<m>`, `config/recog` | `persistSettings`, `setLogoFile`, `slSetList`, `#kpiCardImp`, `#idsCard`, `#histAdd`, `#p-history`, `recogForget` | yes for most |
| What Cadence does as part of a person's action (the IDs filled in when the IDs file arrives, the day's IVR record and daily emails written when the day's exports are read, `fresh/…`, the log lines) | as the action | `applyIdFills`, `rbIvrRecord`, `rbPublish`, `markFresh`, `logCycle` | part of that action's entry |

**Stays out, and keeps its own control:**

| Kind | Where |
|---|---|
| Finalizing and reopening a month (finalizing also shares the results to the agents' pages), and Update the agents' pages | `finalizeMonth`, `reopenMonth`, `logFinal`, `publishAgent`, `publishSupervisors` |
| Anything that leaves Cadence or makes a file: downloads, Outlook drafts, copies, builds, files in MC Reports, the final result form's copies | `save`, `saveRaw`, `saveToReports`, `saveEml`, the Copy buttons, `saveFinalFormCopy` |
| Signing, and anything sent to another person: an agent's reply, signature or objection, the answer to an objection, a supervisor's final on a one-to-one | `js/agentws.js` (`sendReply`, `signNow`), `js/objections.js` (`objSend`, `objAskSenior`, `objDecide`), the form's send |
| Accounts, passwords, access, sign-in settings, keys, vacation cover | `js/auth.js` (S03–S09), `rejectAgent`, `setCover` |
| Importing a backup; moving the data | `js/backup.js`, `migrateLocal` |
| Saved uploads' own files (a sheet removed from the month is in the history above; the stored file follows it as today) | `js/uploads.js` |
| View preferences: the page, filters, sorting, open and closed, Light or Dark, Less transparency, Show guidance, the language, the rail, People's view, Today hidden | the `mc-…` keys in this browser |
| The Report builder's own settings in this browser (`wfm.console.v2`, `wfm.agentTeams.v1`) | the Report builder's code, which saves nothing to the shared data (listed in 10: kept out unless you want them in) |

### 6.2 The audit of the undo closures

`ux-baseline/inventory/closures.md` has all 62 with what each captures. In a history of 50 a closure may run long after it was
made, so every undo and redo will look its target up again when it runs, by id or key, and refuse with a reason when the
target is gone or is not as the change left it. What the audit found:

| Found | Where | What will change |
|---|---|---|
| Writes into whichever form is open | `js/ui3.js` (#formBody, "Results replaced with the KPI metrics": `state.form.results = old`) | the entry keeps the form's id; the undo looks that form up, and refuses if another form is open or the form is gone |
| A KPI card row put back by its position | `js/ui3.js` (#scoreBody, "Removed …": `card.kpis.splice(i, 0, old)`) | the card by its team, the row put back after the KPI it followed (by name); refused if that row is already there |
| An incentive list entry put back by its position | `js/senior.js` (`b.splice(i, 0, x)`) | the person by id, put back after the entry it followed; refused if already on the list |
| Decides by the open drawer | `js/sysnames.js` (two: `if (openId === 'dMatch') matchRecompute()`) | the change looks up by key; the redraw is of whatever is open (6.5) |
| Puts back a copy taken at the time (39) | rules, settings, KPI file, logo, Smart-Link list, outages, the deduction's first days, attendance edits, people | they target by key already; the fingerprint check (6.6) stops them from overwriting a newer change |
| Adds with a new id | none: the four removals come back with `restorePeople` and their ids | the redo of an added person uses `restorePeople` too |
| Toasts that bring their own words (`updRestore(…, 'Undone: …')` and others) | `js/attupd.js` and others | the history's single toast takes their place |

### 6.3 Who gets the buttons

The admin, the WFM analyst, the WFM manager, the senior manager, the supervisor and the quality team. Not the agent (every
change an agent makes is sent to someone: a reply, a signature, an objection) and not someone waiting for access.

### 6.4 The bar

Measured with a month loaded, with two copies of Refresh data put before it in the test browser only (the brief's mock-up,
now on the build). Each cell: the level today → with the two buttons (names, tight, compact, mini), and how many pages still
show when that changes:

| Role | 768 px | 1024 px | 1280 px | 1440 px |
|---|---|---|---|---|
| Admin | mini → mini (pages shown 2/7 → 0/7, current page 57%) | mini → mini (pages shown 7/7 → 5/7, current page 100%) | compact → compact | tight → tight |
| WFM analyst | mini → mini (pages shown 2/3 → 0/3, current page 57%) | tight → compact | names → names | names → names |
| WFM manager | mini → mini (pages shown 3/4 → 1/4, current page 99%) | tight → compact | names → names | names → names |
| Senior manager | mini → mini (pages shown 3/5 → 1/5, current page 99%) | compact → mini | tight → tight | names → names |
| Supervisor | mini → mini | names → tight | names → names | names → names |
| Quality team | mini → mini | names → tight | names → names | names → names |
| Agent | mini → tight | names → names | names → names | names → names |

Where the pages now drop a step sooner, from 768 to 1920 px: the admin from 1104 to 1600 px, the WFM analyst 928 to 1232, the
WFM manager 928 to 1264, the senior manager 960 to 1376, the supervisor and the quality team about 784 to 1088. At 1280 and
1440 px every role keeps its level today. With the two buttons, not every page shows even at the last level for the admin up
to 1072 px (today up to 976), the analyst and the manager up to 896, the senior manager up to 928.

**The squeeze's new last step.** When the pages still do not all show at `mini`, Undo and Redo move into the account menu, with
the same labels. Proposed from the interaction layer, with no edit to `js/glass.js`: a watcher on the bar (the sidebar's class
after `glassBar()` and the pages' widths) moves the two buttons out, and back only when the window is at least 8 px wider than
where they left, so the bar cannot flip back and forth as `glassBar()` reacts to the tools getting narrower. If that turns out
not to be clean, the fallback is the one allowed edit: the same step at the end of `glassBar()`.

**Phone (below 768 px).** Always in the account menu, beside How to use and Settings. Measured: at 360 and 390 px the two
buttons in the bar push the account button off the screen; at 430 px it fits, but the same placement below 768 px keeps every
phone the same. The toast and the keys offer Undo and Redo at every width. No placement on the phone's bar was found that
overflows nothing and moves nothing else.

### 6.5 What it does

- **One history** per signed-in person in this tab, in memory, the last 50 changes; gone after a reload or a sign-out; kept
  through Lock and unlock.
- **The toast's Undo is the history's Undo.** After an Undo the toast says "Undone: " and the change's own words, with Redo;
  after a Redo, "Redone: " and the words, with Undo. One toast each.
- **Keys:** Ctrl Z or ⌘ Z undo; Ctrl Y, Ctrl Shift Z or ⌘ Shift Z redo (⌘ Y is left to the browser). In a text box the
  browser's own undo of typing stays. On a select, a tick or a button the keys reach the history. They work while a drawer is
  open, not while a dialog (`dBuild`, `dFinal`, `dNames`, the conflict question), Search or the lock is open. The presenter's
  S and Z act only without Ctrl or ⌘ (tested: Ctrl Z never zooms).
- **Ctrl Z in a text box where nothing has been typed since it got the focus** (the brief asks for a proposal): it goes to the
  history. `openDrawer()` puts the focus on the first box, so Ctrl Z right after opening Person or Settings would otherwise do
  nothing at all. The rule: if the box's value is still what it was when it got the focus, the history; otherwise the
  browser's undo.
- **With a drawer open**, Undo and Redo come from the keys and the toast (the drawer covers the bar, which stays below it); the
  open drawer redraws after each.
- **A value being typed** is saved first (as leaving the box does), then undone.
- **Nothing Cadence does on its own joins the history**: a recount, a redraw, another person's change arriving.

### 6.6 How it works inside

- **`js/undo.js`**, one way in: `Undo.record({ label, undo, redo, keys, month })`. Undo has the effect today's toast Undo has
  (the same records written back, the same log lines, the same recount and redraw); Redo has the change's effect. The history
  never writes a record itself.
- **Before every Undo and Redo**: the person may still make that change (role or cover); the month is not final (unless the
  change works on final months, such as the deduction's own corrections; otherwise it says so and points to Reopen when the
  person has it); the change's save went through (if it waits for Try again, it says so rather than undoing half of it).
- **Other people's changes**: the touched records are read again from the shared data (only those records: the one read the
  brief allows), and compared with the fingerprint this history kept when its last write to each was saved. A different
  record means someone else changed it: the existing dialog pattern asks **Keep their change** (the default) or **Undo
  anyway** (logged as theirs), and says what changed, and who and when when the record shows it.
- **When an entry leaves the list without being undone** (refused, or Keep their change), every earlier entry on the same
  records leaves with it, and the toast says how many, so that putting a whole record back later can never wipe the change
  that was kept.
- **View as** saves nothing, so nothing joins; the buttons say "Nothing to undo in a preview". The admin's own history comes
  back after Back to Admin.
- **Stored data**: nothing new in the shared data; the history is in memory only.

### 6.7 Tests (`test/undo.cjs`)

Every kind of entry done, undone and redone, with the records compared each time (`at`, `by` and the log lines left out and
checked on their own); a target gone or moved is refused with its reason; two entries on one record undone in turn with no
false conflict; after Keep their change the earlier entries on those records are gone and their number said; the redo of an
added person keeps its id and a later entry still finds it; one history for the toast and the bar; one toast per Undo or Redo;
Ctrl Z and the toast with a drawer open, the drawer redrawn; a new change clearing Redo; the 50-change limit; Ctrl Z in a text
box versus on a select, a tick or a button; Ctrl Z never zooming; disabled states and labels; View as; another person's change
in between (Keep their change keeps it); a final month refused; a failed save; a phone at 360 px and a tablet at 768 px with a
month loaded (nothing overflows, the buttons in the account menu work); no network request. `undo`, `redo` and the labels go
on `window.__mc` for the suites.

---

## 7. Ranking

Team time saved = time per use × how often × how many people, with the steps that can reach someone's pay near the top. Time
per use is an estimate from the measured counts (about 2 s a click, a third of a second a key, 20 s a look-up); Phase 5
measures the real difference.

| Rank | Proposal | Who · how often | Saved per use (estimate) | Pay risk | Size |
|---|---|---|---|---|---|
| 1 | P14 Undo and Redo | every role but the agent · daily | a mistake put back at any time instead of only in the next 7 s | **yes**: a wrong change to rules, eligibility, attendance or links can be put back exactly | main change |
| 2 | P01 the incentive file older than the last correction | WFM analysts · several times a month | an out-of-date file caught before it is sent | **yes** | quick win |
| 3 | P02 who the name is in a correction | WFM analysts · each correction | a decision (~5 s), and the wrong person less likely | **yes** | quick win |
| 4 | P07 names not on the roster, one after another | WFM analysts · monthly, a few to many names | 2 clicks a name after the first | **yes** (each link still the person's choice) | quick win |
| 5 | P08a the one-to-one form remembers the owner and the review date | every supervisor × their agents · monthly (168 forms in the made-up roster: 12 × 14) | ~47 keys a form, ~15 s: about 40 minutes a month across the made-up team | no | quick win |
| 6 | P08b arrange many one-to-ones at once | 12 supervisors · monthly | ~13 actions a supervisor | no | bigger |
| 7 | P03 every month-close link lands on its step | 5 roles · 10 steps a month | a scan and 1 to 2 clicks a step | no | quick win |
| 8 | P12 from the day's exports to the day's emails | WFM analysts · **daily** | 2 clicks a day | no | quick win |
| 9 | P06 Export says which builds are done (A) | WFM analysts · monthly | nothing forgotten (a history month, Smart-Link) | indirect | quick win |
| 10 | P10 confirms replaced by Undo | senior manager, WFM analysts · monthly | a click each | the settings touch pay; Undo keeps them safe | quick win after P14 |
| 11 | P04, P05, P11, P13 | senior manager, WFM manager, WFM analysts · monthly | a click or a look-up each | no | quick wins |
| 12 | P09 files in the wrong box go to Recognise files | WFM team · when it happens | an error and "What is it?" | no | bigger; measure how often first |

Real choices: P06 **A** (recommended: the same clicks, nothing forgotten, no new download behaviour) or **B** (fewer clicks, three
downloads at once). P08a now and **P08b** after Undo is in (so a batch arrange can be put back).

---

## 8. Parity map

Every action, input, output and state on the pages these proposals touch, and where it is after. "Same" means the same place,
words and behaviour.

| ID | Page · element | After |
|---|---|---|
| TB1–TB7 | Top bar: Search, the month, Refresh data, the bell, How to use, Settings, the account | same; **Undo** and **Redo** inserted before Refresh data (P14); below 768 px, and when the squeeze's last step applies, Undo and Redo are in the account menu |
| AM1–AM13 | Account menu: Appearance (System, Light, Dark), Less Transparency, Show Guidance, Keyboard Shortcuts, Manage Accounts, View as, Change Username, Change Password, Lock Now, Sign Out; on a phone How to use and Settings | same; plus Undo and Redo where they moved (6.4) |
| KS1 | The shortcuts sheet, Anywhere | same; plus Undo (Ctrl Z, ⌘ Z) and Redo (Ctrl Y, Ctrl Shift Z, ⌘ Shift Z) |
| EX1–EX9 | Export: Review, Change (the month), Build Excel File (+ `dBuild`), Build Incentive File, Add to the History, Build Smart-Link File, Set Smart-Link's List, the two disclosures, Back to Review, Continue to Email | same buttons and order; each build line says whether it is done for this month; the first not done is the primary button (P06 A); P01's line on the incentive file |
| CO1–CO7 | Corrections after the review: the box, Read, Choose a File, "Choose who", the days' ticks, Apply, Clear | same; "Choose who" starts on the exact roster name when there is one (P02) |
| BE1 | The bell's lines with Open and Mark done | same; plus the line for an incentive file older than the last correction (P01) |
| MC1–MC12 | Supervisors › Month Close: the progress bar (Go to step, Open all), steps 1 to 8 and their buttons, Supervisor results, Supervisor scorecard, Email addresses, Due days | same; step 5 says when the review email has no address and its link opens Email addresses (P05) |
| LK1–LK10 | The month close's links from the bell, Today and the dashboard (10 steps) | same lines; each Open lands on the step's card (P03) |
| RS1 | Results: Finalize (+ `dFinal`), Reopen | same; the toast after Finalize offers Next: final result form (P04) |
| RC1–RC9 | Review › Checks: the filter chips, each check, Link…, Add as New Person, Match names…, Back to Import, Continue to Export | same; the joining-date check gets Import hire dates (P13) |
| DL1–DL4 | The Link drawer: search, the likely people, Add as a new person, Close | same; after a link it shows the next name not on the roster, with Skip (P07) |
| OB1–OB5 | Team › One-to-ones: each agent's day and Arrange, Fill In, Open, Show all | same; ticks and the bulk bar's Arrange on (P08b, if approved) |
| FM1–FM12 | The one-to-one form: status, the dates, your name, topics, the KPI rows, Add a row, Refresh from the KPI results, the three actions, the review date, Switch Form, Save, Download PDF | same; an action's owner and the review date start filled (P08a) |
| EM1–EM12 | Emails › Deduction and Absences: the month, For Review / Final, To, Cc, subject, deadline, greeting, scope, zeros, attachment, classic, Copy for Outlook, Download .eml, Save Attachment | same; opens on the stage that comes next (P11) |
| RB1 | Report builder: the day's exports box | same; its toast offers Open the day's emails (P12) |
| CF1–CF4 | Click again to remove (rules), Click again to reset (supervisor scorecard), Click again: back to the usual list, the `dNames` dialog | one click, with Undo (P10). Finalize, Reopen, Build, sending (Click again to send) and access (turn an account off, remove an account) keep theirs |
| FB1–FB16 | The 14 file boxes and their buttons | same; a file of another kind goes to Recognise files (P09, if approved) |

---

## 9. Function changes: suggestions only

These would change what is counted, stored or sent, or who decides, so they are not part of this round unless you ask:

- **Outlook drafts for each supervisor's attendance template**: a new output.
- **The incentive file built again by itself after a correction**: today a person builds it.
- **One action for all of the month's files** (P06 B) changes when the month goes into the history.
- **The EVAL typed in Cadence** instead of the Excel template: a new way in for the quality values.
- **The Report builder's own settings in the history**: it would touch the Report builder's code.
- **The one-to-ones arranged on a default day without the supervisor choosing**: it changes who decides.

---

## 10. For your decision

**Which to build.** P14 first (Undo and Redo), then any of P01–P13; for P06, option A or B; P08b and P09 yes or later.

**Questions the code cannot answer:**

1. Phase 4's new branch: `claude/ux-round-2`, from this branch?
2. Keep the baseline scripts in `tools/ux/` (not part of the page), so Phase 5 runs the same ones?
3. Ctrl Z in a text box where nothing was typed since it got the focus: the history (recommended, 6.5) or always the
   browser's undo?
4. Walk the flows not walked yet (Match system names and Duplicates, Reconcile with the old Excel, vacation cover, Saved
   uploads, opening the shared data, the agent's signature and objection) before building, to see whether they belong in
   this round?
5. The Report builder's own settings in this browser: out of the history (as proposed) or in?

**Before the first change**, the daily brand emails are made from `325b245` with the mailboard suite's set-up and kept in
`ux-baseline/`, so that every output has its baseline.

**Kept because I was not sure:**

- In the month-close walk, with no incentive file kept with the shared data, step 8's email was saved as a file named
  "download". It happened only in that state; it is to be checked with the file before calling it a bug.
- The Link drawer closes after a link; P07 would change that, so it waits for your yes.
- The agent's bar read oddly at 768 px with the mock buttons in it (mini to tight). Agents get no buttons, so it does not
  affect the plan.

---

## 11. What was built (Phase 4)

Everything you approved: P14 first, then P01 to P13 (P06 as option A, P08b and P09 included, the Report builder's own settings in
the history). On the branch `claude/ux-round-2`. The look is the approved one; the only additions to the screen are the two
buttons, the redo icon, and the words and buttons the proposals named.

### 11.1 Undo and Redo (P14)

`js/undo.js`, about 300 lines, and small changes where each change is made.

| What | As built |
|---|---|
| Where | Two arrows before Refresh data. Below 768 px, and when the pages no longer fit at the bar's last step, they are in the account menu (beside How to use and Settings on a phone). The bar's own code (`js/glass.js`) was not touched: a watcher moves them out and back, with 8 px of slack so the bar cannot flip back and forth. |
| Keys | Ctrl Z or ⌘ Z undo; Ctrl Y, Ctrl Shift Z or ⌘ Shift Z redo. In a box being typed in, the browser's own undo of the typing. In a box not typed in since it got the focus, on a select, a tick or a button: the history. Not while a dialog, Search or the lock is open. The presenter's S and Z need no Ctrl, so Ctrl Z never zooms. |
| Also | The toast after a change ("Undone: …" with Redo, "Redone: …" with Undo, one toast each); Search ("undo", "redo"); the shortcuts sheet; How to use (Work faster, and every department's steps but the agent's). |
| The history | One per person in the tab, the last 50 changes, in memory only: gone after a reload or a sign-out; nothing new is stored in the shared data. Not for the agent or someone waiting for access. In View as it says "Nothing to undo in a preview", and the admin's own history is there again after. |
| What is in it | The 62 toast Undos, each now with a Redo. And, without a toast: a person's fields (People, the Person drawer), Add person, the roster import, Settings, the emails' settings, the weekly settings and outages, the KPI scorecards (every box), new incentive rules, the supervisor scorecard, the incentive list, the one-to-ones deadline and the supervisor scorecard's values, email addresses, due days, eligibility and adjustments on Results, every Quality value, a supervisor's attendance day, Finish and Reopen, a one-to-one saved or arranged, a new logo, and the Report builder's own settings and file moves (in this browser). |
| Not in it | Finalizing and reopening a month, anything sent or signed, files made, accounts, access and keys, the data export and import, and what Cadence does on its own (a recount, another person's change arriving, the quality names it links by itself). |
| Before each | The person may still make the change (role, and the change's own rule); the month is not final (unless the change works on final months, like Results' adjustments); its save went through; nobody else changed it since: only the records it touched are read again, and compared with what this tab last saved to each. If someone did: **Keep their change** (the default) or **Undo anyway**, with who and when when the record says it. |
| What is put back | Only what the change touched: a person's fields; one Quality value, not the month's record; one setting, not all of them. So putting a change back never wipes another person's change to something else. |

What the audit of the 62 Undos found (6.2) is fixed: the form is found by its id, a KPI by its id, an incentive list entry by who
it is, and the Match drawer's redraw is of whatever is open. Things decided while building, which the plan did not say:

1. A change whose save waits for **Try again** stays in the list and says so; the other refusals take the change out of the
   list, with every earlier change to the same records (the toast says how many).
2. Someone else's change to **another field** of the same person is not a conflict: no question is asked, and both stay.
3. The store is kept as the same object (the folder's start-up checks it): only its way to a record is wrapped. This came from
   three suites that open the shared data folder.
4. **Finish** and **Reopen**: Undo and Redo put the team's record back; the email draft and the agents' pages are not made again.
5. Arranging one one-to-one has Undo too (P08b needed it for the batch).
6. The account menu keeps the change's own words in Undo and Redo (the menu's title case would have changed a name).
7. **Back to the usual list** (the incentive list) is not offered in this build, because no usual list ships with Cadence (no
   names in the page); where it is offered, it now works at the first click, with Undo.

### 11.2 The simplifications

| # | As built | Where |
|---|---|---|
| P01 | The bell: "The incentive file is older than the last correction", with when each was made and **Open** (Export, the focus on Build incentive file). Export's incentive card says it too. The card's own note is word for word as before. | `js/today.js`, `js/extras.js`, `js/ui3.js` |
| P02 | "Choose who" starts on the one person whose name (or Genesys name) is exactly the name written; it stays there to change. Two people who fit: nobody is chosen. | `js/attupd.js` |
| P03 | Each month-close link lands on its own place: steps 2, 3, 5 and 7 open on Supervisors with the focus on the step's title; Month finalized on Results with the focus on Finalize; the one-to-ones on the board; the objections on their card; the EVAL step on the names to link while there are some. | `js/calendar.js`, `js/today.js`, `js/ux.js` |
| P04 | After Finalize the toast offers **Next: final result form**, to step 7. | `js/portal.js` |
| P05 | Step 5 says "No address in To yet" while the VP's address is missing, with **Add the VP's address**: Set once › Email addresses opens with the cursor in that box. | `js/senior.js` |
| P06 | (A) Each of Export's builds says **Built** (when, by whom) or **Not built for <month> yet**, from Saved workbooks and the history; the first one not done is the primary button. Same clicks, nothing new downloaded. | `js/ui3.js` |
| P07 | After a name is linked or added, the Link panel shows the next name not on the roster, with **Skip**; after the last it closes. Each link is still the person's choice, and its own change in the history. | `js/checks.js` |
| P08a | An action's owner starts as the owner of the action above it; the next review date as the last action's due date, until it is typed by hand. Nothing is saved until Save; a form saved this way is the same record as one typed. | `js/ui3.js` |
| P08b | Team › One-to-ones › To arrange: a tick on each agent, **Select all**, and a bulk bar with a day and **Arrange on this day**. Each form is the same record as one arranged alone; the batch is one change, and Undo takes them all back. | `js/team.js`, `js/portal.js` |
| P09 | A file chosen in a box that does not take its kind goes to Recognise files, which says what it is and where it goes: People › Import roster, the history, the corrections and the Report builder (a table the Report builder cannot place goes there when Recognise knows what it is). | `js/ui3.js`, `js/attupd.js`, `js/rbx.js` |
| P10 | Removing a rules set, resetting the supervisor scorecard, back to the usual incentive list and using the Genesys names as names happen at the first click, with Undo in the toast and the bar. The `dNames` dialog is gone. Finalize, Reopen, Build, sending and access keep their confirms. | `js/ui3.js`, `js/senior.js`, `js/sysnames.js` |
| P11 | The deduction email opens on For review until this browser made the review email for its month, then on Final; a stage chosen by hand is kept for the month; the bell's link to the final email still lands on Final. | `js/ui3.js`, `js/wfmx.js`, `js/today.js` |
| P12 | When the day's exports are read, the toast offers **Open the day's emails** (WFM team › Emails › Daily brand emails). | `js/rbx.js` |
| P13 | The check "No joining date for N people" has **Import hire dates**: People, with the roster's file box open. | `js/ui3.js` |

---

## 12. The proof (Phase 5)

### 12.1 Tests

| What | Result |
|---|---|
| `npm test` | passes: the 14 Node suites, the counting rules on 10,000 synthetic people among them |
| Every browser suite | 43 of 46 pass. The 3 others are `trust`, `folder` and `datafolder`, which stop on the container's known crash when a page that keeps a data folder is opened again, as at the baseline (none has a failed check before it stops) |
| New | `test/undo.cjs`, 74 checks (6.7: every kind of change done, undone and redone with the records compared, the refusals, Keep their change and Undo anyway, the 50 limit, the keys in and out of a text box, a drawer open, View as, the agent, a phone at 360 px and a tablet at 768 px, no network request); `test/ux2.cjs`, 56 checks (P01 to P13) |
| Suites changed | Two, and only these lines. `glass`: the admin's "every page with its name" is checked at 1680 px instead of 1600, because the two buttons move that point to 1632 px (the one change of look the brief allows: the bar's width). `attflow`: its clock is set to 6 October 2026, because its bell check counted on today being inside September's month close; on 1 December it failed on the baseline page too. |

### 12.2 The outputs

Every file the suites download, made again on the new page and compared with the baseline's: a workbook or a deck part by part,
an email without its date, message id and MIME boundaries and with its attached workbook opened, the data export opened with its
made-up password and compared record by record. A time a file was made (in a workbook's properties or a hidden sheet) is set
aside, nothing else.

| Set | Result |
|---|---|
| The suites' files (47) | all the same |
| The daily brand emails (MC Leaders, `.eml` and `.html`) | the same |
| The walked jobs' files (13) | the same. Two jobs make "this month's" file (the attendance template, the EVAL template), which was October's on 30 November and is November's on 1 December; walked again on both pages with the same day set, all 18 files of the walks are the same |

So every workbook, email, deck, form and export is as it was. Nothing new is sent or stored in the shared data: the history is in
memory, and the only new thing this browser keeps is P11's stage for the month (`mc-dedstage:<month>`).

### 12.3 The screenshots

The baseline's 200 screenshots (the 8 roles, every page each has, Light and Dark, at 1440, 1280, 768 and 390 px, a month
loaded), taken again on the baseline page and on the new one with the same day set, and compared pixel by pixel
(`tools/ux/compare_shots.cjs`):

| Result | Screenshots |
|---|---|
| The same | 87 |
| Different in the top bar only | 107. On the computer sizes, the two new buttons (and, where the bar is narrow, the pages' names one step smaller, as measured in 6.4). On 15 phone shots the bar has the same buttons as before (Undo and Redo are in the account menu there): the animated logo was caught at another frame |
| Different under the bar | 6, each only where the bell's once-a-day toast was caught at another moment (shown in one shot and not in the other, or a frame apart) |
| Wider than the screen, or sized differently | none |

The pages themselves look as they did. The words and buttons the proposals add (Export's chips, step 5's line, the board's
ticks, Skip) show only in the states that call for them, which `test/ux2.cjs` opens.

### 12.4 The jobs, measured again

The same walker (`tools/ux/walk_jobs.cjs`), on the baseline page and on the new one, with the same day set (30 November 2026). It
takes the new path where the page offers one. Places leave out the page a job starts on.

| Job | Before | After | What made the difference |
|---|---|---|---|
| W1 Build the month | 17 clicks, 4 keys, 3 decisions | **15 clicks**, 4 keys, 3 decisions | P07: the second name came up in the Link panel by itself |
| W3 A correction after the review | 7 clicks, 16 keys, **2 decisions** | 7 clicks, 16 keys, **1 decision** | P02: the box started on the exact name |
| M1 Deduction email, review then final | 9 clicks, 10 keys | **8 clicks**, 10 keys | P11: back after the deadline, the email was on Final |
| S1 The month close | 17 clicks, 39 keys | 17 clicks, 39 keys | P05: the VP's box was one labelled button on step 5 instead of a folded section to find; P04 (checked in `test/ux2.cjs`, which has a store): the toast to step 7 instead of the page list and a scan |
| P1 One agent's one-to-one | 5 clicks, **147 keys** | 5 clicks, **123 keys** | P08a: two owners and the review date started filled |
| P8B The team's one-to-ones arranged | 6 agents: 7 clicks, 60 keys | **3 clicks, 10 keys** | P08b: Select all, one day, one click. For a team of 14: 15 clicks and 140 keys before |
| W4 The day's reports | 2 clicks to the day's emails | **1 click** | P12: the toast after the day's exports (the rest of W4 needs the shared data, as at the baseline) |
| W2, Q1, P3, AD1 | as before | as before | not touched by this round |

Not in the walk, because each is a fix where the problem shows rather than fewer clicks: P01 (an out-of-date incentive file is
caught by the bell wherever the analyst is), P03 (each month-close link lands on its step: the scan and one or two clicks per
step are gone), P06 (nothing forgotten on Export), P09 (no error and "What is it?": Recognise files says where the file goes),
P10 (a second click each), P13 (the fix offered where the problem is named), and P14: a mistake can be put back at any time, not
only in the next 7 seconds, and made again.

### 12.5 Left for later

- The flows not walked in Phase 2 (Match system names and Duplicates, Reconcile with the old Excel, vacation cover, Saved
  uploads, opening the shared data, the agent's signature and objection): you asked to build first and test them after. They
  are walked in 13.
- The backup video in the meeting kit still shows the bar without the two buttons; the demo file and the papers are made again.

---

## 13. The flows walked after the build

You asked to build first and walk these after (10, question 4). Each was walked with the same walker as in Phases 2 and 5, on
the new page, with the made-up people and the made-up month. Each walk also checks what the job must have done, Undo and Redo
included where the change is in the history. `test/flows.cjs` runs the eight walks as a test, with the fixes below.

How the walks that need other people were done:

- **The shared data** is a folder the browser keeps for the page, standing in for MC Data, opened the real way: the page served
  from a local address, no test sign-in. Each person's own computer is played by the same browser: one signs out (the page loads
  again, since the data stays only in the signed-in window) and the next signs in. In this container the browser crashes when a
  page opens a folder it remembers (the known crash of 12.1), so the walk makes the browser forget the folder before each sign
  out, and the next person chooses it, as they would on their own computer the first time.
- **The agent and the supervisor** are the same page with the person switched (the made-up agent Omar H., with an account), over
  a shared store in memory that tells its listeners about each write, as the shared folder does. Three test hooks were added to
  `window.__mc` for this (`peopleSet`, `publishAgent`, `roleApply`). They call the page's own functions and change nothing else.

### 13.1 Measured

Keys count every character typed; the values typed are in brackets. Look-ups are what the person must know or find out
elsewhere. "Out of Cadence" counts the browser's own boxes and the messages people send each other.

| Job | Role | Clicks | Keys | Decisions | Look-ups | Out of Cadence | Checks |
|---|---|---|---|---|---|---|---|
| MN1 Match system names: two names in the exports match nobody | WFM analyst | 4 | 0 | 2 | 2 | 0 | 5: one added as a new person, the other saved as the system name of the person picked; the drawer closes; Ctrl Z and Ctrl Y |
| DU1 Duplicates: one person entered twice (one National ID), one under two spellings | WFM analyst | 4 | 0 | 2 | 1 | 0 | 5: both combined; the other spelling kept with the person, so files that use it still match; Ctrl Z and Ctrl Y |
| RC1 Reconcile with the old Excel: August's three old workbooks | Senior manager | 2, and the files | 0 | 2 | 1 | 0 | 5: three own bases saved in the rules, two adjustments taken; Ctrl Z, Ctrl Y, and two Ctrl Z back to where it started |
| VC1 Vacation cover: the WFM manager away, then back | WFM analyst | 5 | 0 | 2 | 0 | 0 | 4: the manager's Results in the analyst's sidebar; the tick shared, with who ticked it; both logged |
| SU1 Saved uploads: kept, the page opened the next day, a file moved, one deleted | WFM analyst | 3, and the files | 0 | 2 | 0 | 0 | 5: the month back in Build by itself and read, with a message; the file under its new month; the delete after "Delete it?" |
| OD1 The shared data the first time: the folder and the first account | Admin | 3 | 37 (4) | 3 | 2 | 2: the browser's folder picker and its Edit files | 3: the folder set up, holding the accounts and the keys' record; the first account is the admin |
| OD2 A second person: an account, the role, then in | WFM analyst and admin | 6 | 62 (6) | 5 | 2 | 4: the folder picker, Edit files, the person tells the admin, the admin tells the person | 5: the person waits and the page says so; the admin's bell lists it; the role and the data key given at once; the person in with the shared data open |
| AG1 An agent's one-to-one, then an objection | Agent and supervisor | 15 | 292 (6) | 6 | 0 | 1: the supervisor may tell Omar the final is there | 10: the form on Omar's page; his part in the supervisor's form; the final on his page; Ctrl Z leaves it there; his signature kept with the version he signed; the objection, its answer, and the answer on his page |

No wait was over a second: SU1 0.4 s twice (reading the exports; putting the month back), OD1 0.7 s (the data key and the first
account), OD2 0.4 s and 0.7 s (the person's keys; opening the data with the new key).

By person, in the two jobs that two people share:

| Job | Part | Clicks | Keys | Decisions |
|---|---|---|---|---|
| OD2 | The person makes an account and waits | 3 | 41 | 4 |
| | The admin gives the role (Manage accounts) | 2 | 1 | 1 |
| | The person signs in | 1 | 20 | 0 |
| AG1 | Omar sends his part | 2 | 113 | 1 |
| | The supervisor reads it and sends the final | 4 | 40 | 1 |
| | Omar signs, and downloads the signed PDF | 4 | 8 | 1 |
| | Omar objects to his AHT | 2 | 79 | 2 |
| | The supervisor accepts it, with a note | 3 | 52 | 1 |

### 13.2 Found and fixed

Two bugs, both fixed, each with its test in `test/flows.cjs`.

1. **Saved uploads: a file moved to the wrong month, then back, stayed out of Build.** Moving a saved file to another month takes
   it out of Build, which holds one month (as designed). Moving it back put it under its month again but not in Build: the month
   said "4 files · in Build now" with 3 in Build, and offered no Load into Build, so the only way back was to find the file and
   drop it again. Now a file moved to the month Build holds, when that month's other files are in Build and its place there is
   free, goes back in Build, and the message says so (`js/uploads.js`).
2. **Ctrl Z after a supervisor's final took the final back.** In one session: the supervisor saves the one-to-one (a change in the
   history), the agent sends their part, the supervisor sends the final (out of the history, like everything sent to someone:
   6.1). Ctrl Z then undid the earlier save. It put the form back as it was, without the final, in the shared data and on the
   agent's page, and asked nothing: this tab had written the form last, so nobody else had changed it. Now a change that stays
   out of the history but goes to someone, or replaces the data, closes the history of the records it wrote: their earlier
   changes leave the history (Undo and Redo). Three places do this: the final (`sendFinal`), an objection accepted with the day
   corrected (`objDecide`: the agent's attendance for that month), and a backup imported (`bkImport`: every record), with
   `uhClose` in `js/undo.js`. Ctrl Z after the final now says "Nothing to undo", and the final stays. An Undo already on its way
   when its records are closed (it reads them again first) does not run either: it says what it touches was sent or replaced.

Checked and working as designed: vacation cover (out of the history, its own control), the delete in Saved uploads ("Delete
it?", no Undo: 6.1), the agent's part, signature and objection, and the supervisor's answer (sent to someone: out of the
history).

### 13.3 The register: new entries

Proposals only: nothing below is built. Same columns as 4.

| ID | Role | Job · where | Why it is complex | Evidence | How often | Proposal |
|---|---|---|---|---|---|---|
| R15 | WFM analyst | Match system names · "Roster people not found in any export" | The section lists 136 people, most of them in teams Genesys does not count, so the few that matter are hard to see | MN1 | M | List the people of the teams in the exports; the others folded, with their count |
| R16 | WFM analyst | Match system names · who a name is | The list to choose from has 177 people in alphabetical order and no search; the Link panel, for the same job, has one | MN1: 2 look-ups | M, a few names | The Link panel's type-to-find in Match |
| R17 | WFM analyst | Names not on the roster · two places | Review › Checks (the Link panel) and People › Match system names do the same job with different controls | MN1, W1 | M | One place for both, with Match's list and the Link panel's search |
| R18 | WFM analyst | Saved uploads · a file's month | Moving a file to another month takes it out of Build and is not in the history: Ctrl Z right after says "Nothing to undo" (since 13.2, moving it back puts it back) | SU1, `test/flows.cjs` | rarely | The move in the history: Undo puts it back in its month and in Build |
| R19 | Admin | A new person waiting for a role · the bell | The bell lists "1 account waiting for a role" but shows no number (its number counts only what is late or due soon), so the admin hears of it when the person tells them | OD2: the person and the admin message each other twice | each new member of the team | Count the accounts waiting for a role in the admin's bell number |
| R20 | Admin | Giving the role · Manage accounts | The person said what they are (one of 6); the admin still picks from 7 roles, though 3 of the 6 answers mean one role | OD2 | each new member of the team | Start the role list on the role the answer means (Supervisor, Quality team, Senior manager); In the WFM team stays a choice of two |

Most useful first: R19 (a person cannot work until it is done), then R16 and R15 (every month), R20, R17, R18. R19, R16 and R15
were built: section 14.

### 13.4 Tests

| What | Result |
|---|---|
| `test/flows.cjs` (new, in `tools/runall.sh`) | 67 checks: the eight walks (42 checks, and each walked to the end); the moved-back file; one supervisor session with the final, then Ctrl Z; an objection accepted with the day corrected; a backup imported; an Undo on its way when its records are closed; Match's Not this person and Use, and Duplicates' field of a card, Remove and These are different people, each done, undone and redone |
| `npm test` | passes |
| Every browser suite | 44 of 47 pass. The 3 others are `trust`, `folder` and `datafolder`, on the container's known crash, as in 12.1; every check before it passes (in `datafolder`, the backup import among them) |
| The tools | `tools/ux/walk_lib.cjs`: the real start with a data folder, the counts of each person's part, a page opened again, and what happens off stage (another person at another computer) not counted; `tools/ux/walk_jobs.cjs`: the eight jobs, and its jobs can be run by a test |


---

## 14. Built after section 13: R19, R16, R15 and the roster engine

You approved R19, R16 and R15, and asked for an engine in the page that fixes the roster. The next step, every journey walked
again and a better way for each, is a proposal waiting for your approval: [`UX-ROUND-3.md`](UX-ROUND-3.md).

### 14.1 R19, R16, R15

| | What changed | Where | Checked |
|---|---|---|---|
| R19 | The admin's bell number counts the accounts waiting for a role (agents wait for their supervisor instead) | `js/today.js` (`waitingRole`, `bellSync`) | OD2: "the bell's number counts it too: 1" |
| R16 | Match: a find button beside each name's picker opens the Link panel's search under the row (name, Genesys name or National ID; without typing, the likely people first). A pick sets the row and ticks it; Escape closes the finder, not the drawer | `js/sysnames.js`, `js/ui6/76_ux.css` | `test/flows.cjs`: found by National ID and by name, the row ticked, Escape; MN1 takes the finder |
| R15 | "Roster people not found in any export": the people of the teams the exports count are listed; the others are folded, with their count and their teams named | `js/sysnames.js` | `test/flows.cjs`; in MN1, 30 listed and 106 folded instead of 136 in one list |

MN1 now counts 6 clicks and 8 keys instead of 4 and 0: the walker counts the finder's clicks and the name typed, and did not
count scrolling a 177-person list before.

### 14.2 Fix the roster

**People › Fix the roster** (with a badge: how many things to fix) opens one panel. One scan reads what the page already has:
the roster, this month's exports, the incentive files kept in the history (they carry the National ID next to a name and a
Genesys name), the IDs file when one was dropped, the duplicate finder, Match's proposals, and the person's earlier answers
("not this person", "different people"). Each finding says why, and how sure it is:

| Group | What it finds | Its fix |
|---|---|---|
| **Sure**: fixed one at a time or all together, as **one** change in the history | rows that are not people (an attendance sheet's legend once read as names); a duplicate the finder is sure of; a Genesys name Match has ready; a missing National ID that an incentive file wrote next to the person's **own Genesys name**, in the **same brand and team**, held by nobody else | remove; combine; save as the system name; fill the ID |
| **To check**: one at a time, each with its evidence | one person under two spellings; a likely match; a name nobody matches; a missing ID found next to the name only, or several; an ID that is not one; an Inactive person in this month's exports; an Active person the incentive files had before but neither last month nor this month; a system name no export has; the IDs file's questions (another ID, another brand and team, someone not on the roster) | combine or "different people"; save, "not this person" or Match; add as a new person or Match; fill or open; set Active or Inactive; use the closest name; the IDs file's own answers |
| **For information**: fixed in another place | joining dates the incentive's rule needs; agents in the reports with no supervisor | Import HR's hire dates; Supervisors… |

Safety, by design: nothing changes until the person chooses; an ID found by name alone is never "sure" (a new joiner can share
a name with someone who left, and the ID reaches pay); status changes and the IDs file's questions are never "sure"; someone
never seen in an incentive file (a new joiner) is not asked about as "gone"; every fix is in the history (Undo, Redo), and
"Fix the sure ones" is one entry (`uhGroup` in `js/undo.js` joins the changes into one); "Not now" lasts for the visit, and
nothing new is kept in the data. Review › Checks has one line, "Roster: N things to fix", whose button opens the panel; it is
information, so the problems are not counted twice in the bell.

Built from the page's own fixes, so each fix is the one the rest of the page makes: `combineApply`, `applySysMatches`, the
duplicate finder's "different people" (now `dupDistinctApply`), the IDs file's answers (now `idsAction`), `addPerson`,
`removePeople`, `updatePerson`. Code: `js/rosterfix.js` (new), `js/ui3_body.html` (the button and the panel),
`js/ui6/76_ux.css`, `js/combine.py`.

**Measured (RF1)**, the same planted problems as the test (two rows that are not people, a person entered twice, one under two
spellings, two missing IDs, an odd ID, an Inactive person at work, the IDs file's three questions, two names nobody matches):

| | Clicks | Keys | Decisions | Looked up | Out of Cadence | Places |
|---|---|---|---|---|---|---|
| Before: Review › Checks, Duplicates, Match, People and each person's page (counted from the screens, not walked) | about 26 | about 54 | 11 | 4 | 2 (each missing ID found in an old incentive file) | 5 |
| Fix the roster (walked) | 15 | 7 | 10 | 3 | 0 | 1 (and Match for the one name the analyst knows) |

### 14.3 Tests

| What | Result |
|---|---|
| `test/rosterfix.cjs` (new, in `tools/runall.sh`) | 19 checks: every planted problem found in its group; the badge; a sure ID's evidence; the sure ones in one click, one Undo, one Redo; each fix to check done, undone and redone; Keep; Not now and Show again; the person June's file had is asked about, the new joiner is not; the line in Checks opens the panel |
| `test/flows.cjs` | R15 and R16 checked directly; the walks check R19 (OD2) and take the finder (MN1) |
| The walker | RF1 (Fix the roster) added |
| `npm test` | passes |
| Every browser suite | 45 of 48 pass (`flows` 70 checks, `rosterfix` 19). The 3 others are `trust`, `folder` and `datafolder`, on the container's known crash, as in 12.1; every check before it passes |

The second opinion you asked for, from another model, could not be had from this session: the service answered that it needs
usage credits.
