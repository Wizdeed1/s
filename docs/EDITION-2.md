# Cadence Edition 2.0: delivery log

The Master Document, Edition 2.0 (December 2026), redesigns the workflow of every interface and adds the decisions of
2 December 2026 (the incentive workbook for higher management, earned with its decimals, the bands read as numbers, DRC-CSAT for
every agent, the incentive file flagged when the EVAL comes after it, teams with no Genesys data entering their attendance in
Cadence). Its Part 9 delivers it in six phases, each a new `Cadence.html`, each passing the same acceptance tests before it
replaces the one before. This log records what each phase delivered, how it was proved, and the open points it settled.

The same-result guarantee (Part 1.3) holds for every phase: no calculation, output, record kind, permission or security rule
changes, apart from the decisions of 2 December 2026, which are listed where they are delivered.

| Phase | What it delivers | State |
|---|---|---|
| 1 · My work and hand-offs | My work on every first page; the bell opening the same list; every hand-off of Part 3.4 | Delivered |
| 2 · The Daily run and the Weekly run | One drop, one check, Download all drafts, Mark all sent; both decks in one run | Delivered |
| 3 · Import with Resolve, and Build all | One decision queue; Build all; Apply and rebuild; R10, R11, R15; the 15-sheet workbook for higher management | Delivered, but for the workbook for higher management, which waits for the final October 2026 workbook (its model, 6.3) |
| 4 · The Month page and the five stages | Every role's lane; the senior manager's stages A to E; the deduction email's three stages | Delivered |
| 5 · Supervisors and agents | The month strip; attendance in plain words; Send to WFM; forms that start written; Question this | Delivered, but for Send to WFM and the typed attendance line (below) |
| 6 · Quality and getting in | The three quality stages; requests routed by "I am …"; Give all | Delivered |

## Phase 1 · My work and hand-offs

**Delivered.** Every role's first page now opens on **My work**: the Dashboard for the admin, the WFM roles and the senior
manager (before the headline panel), Team for a supervisor and Quality for the quality team (right under the page title), My
page for an agent (in English or Arabic). It is the same list the bell opens. Each line has a chip for when (Late in red; Today,
Tomorrow and In 2 days in amber; a later day in blue; New for a hand-off; Done in green for a step of yours done today), its
title, a line of context (who did the step before, and when), and one action that opens its place with the action ready. Late
lines come first. A line leaves the list when the tool sees its work done. Six lines show; Show all opens the rest.

**The hand-offs** (Part 3.4), each worked out from records the tool already keeps:

| From → to | What appears | Made from |
|---|---|---|
| WFM analyst → senior manager | "Send the incentive data for review" when the incentive file is built; "Incentive file rebuilt after the review email" when it is built again after it | The saved workbooks (`repmeta`), `cycle/<month>` (`sent.incReview`) |
| WFM analyst → WFM manager | "Deduction email for review ready" when the month is built (it opens the email on its review stage) | `history/<month>`, the close step `deduction` |
| Quality team → WFM analyst | "The incentive file is older than the quality scores" when the EVAL is linked or changed after the file was built | `quality/<month>` (its time), the saved incentive file |
| Senior manager → supervisors | The one-to-ones line says when they were opened and by whom | `cycle/<month>` (`sent.ready`) |
| Agent → supervisor | Objections to answer, an agent's part sent, accepted objections to correct, agents waiting for approval | as before, now counted in the bell |
| Supervisor → senior manager, WFM team, quality team | Objections sent to them; accepted ones to fix | as before, now counted in the bell |
| New person → admin | Accounts waiting for a role (in the bell's number, R19) | `accounts`, `dir` |
| (the first day) → admin | "Set up the shared data" while no settings were ever saved; records that could not be opened, with Refresh data | `config/settings`; the store's problems |
| (the month changes) → quality team | "The EVAL template for <month>" in the first five days, while no EVAL is in | `quality/<month>` |
| (before the build) → WFM analyst | The template teams whose attendance is not in yet; the sure fixes ready for the roster; the decisions waiting in Review › Checks | the merged attendance, the roster scan, the checks |
| Colleague away → WFM manager or analyst | "<name> away: you have their pages" | `cover/now` |

**The bell** counts what is late or due soon and every hand-off (so the admin's count of accounts waiting for a role, R19, is
one of them), plus the checks waiting for a builder. Its list is My work's list, with the same chips.

**Nothing new is stored**: My work only reads. `test/mywork.cjs` checks that rendering it and opening the bell write nothing.

**Proof.** `test/mywork.cjs` (33 checks): each first page opens on My work in its place; chips; late first; the bell has the same
lines; every hand-off above, its button and where it lands; a name with markup stays text; nothing written; Show all. Of the 49 browser
suites (`bash tools/runall.sh`), 46 pass; folder, trust and datafolder stop on this container's known browser crash when a page
reopens a remembered folder, as before. `npm test` (14 suites) passes and `test/xss.cjs` finds no markup from the data anywhere.
Phase 1 changes no output.

**Code.** `js/today.js` (the list, the hand-offs, My work, the bell), `js/ui6/76_ux.css` (the card and its chips), `js/i18n.js`
(Arabic for the agent), `js/calendar.js` (Mark done from My work), `js/ui3.js` (whether settings were ever saved).

## Phase 2 · The Daily run and the Weekly run

**Delivered.** The WFM team page's tabs are grouped by rhythm (Master Document 4.0): **Every day** is **Daily run** and Daily;
**Every week** is **Weekly run**; This month's Emails holds the month's deduction and absences emails only. Old links (the Report
builder, Emails › Daily brand emails, Weekly commercial, Performance Review) land on the new tabs.

**The Daily run.** For the analysts (and the manager under vacation cover): the drop and the builds first (the report day, the
exports, FRiENDi Pay's tickets, the history; MC Leaders and the WFM Daily Review), then **Check and send**, which the WFM manager
and the analysts share: the day's four brand emails as a list (where each stands, its SLA insight typed in place, Mark sent; the
IVR email with them), with the board (To check, Ready to send, Sent) as a second view. **Download all drafts** puts every draft of
the day in one zip: each `.eml` is byte for byte the one its own Download makes (an email edited in its open preview goes as
edited). **Mark all sent** marks the four at once, one change in the history. The Brands' history is under the emails.

**The Weekly run.** One drop for the week's files, each to the deck that reads it: the complaints email and the Call history
export into the shared week both decks read; the "MC performance Review" email, the MC KPIs workbook and a deck to the Performance
Review; the Tickets exports and FRiENDi Pay's tickets sheet to the Weekly Commercial. What each deck has and still needs, side by
side. **Make both decks** puts both decks and their Outlook drafts (each with its deck attached) in one download, each the same as
its own buttons make; one deck alone, its date, the outages and the settings stay on its page below.

**Same results.** The emails, the decks and their drafts are made by the same code as before (the drafts' options were moved out
of the two make functions, unchanged); the zip only gathers them. Nothing new is stored: the sent marks, the insights and the
week's files are kept where they were. The IVR email has no sent mark of its own, as before.

**Proof.** `test/dailyrun.cjs`: the tabs by rhythm; the WFM manager's Check and send; the list; an insight typed in the list is the
email's own field; the board as a view; Download all drafts (four drafts, each byte for byte its own Download); Mark all sent
(one change, Ctrl Z, Ctrl Y); old links; the analyst's Daily run (the drop, then Check and send); the Weekly run (the email routed
to the Performance Review; Make both decks: both decks byte for byte, both emails the same but for their random MIME boundaries,
which each draft has always had). The suites that walked the old tabs (`wfmteam`, `weekly`, `perfrev`, `mailboard`, `viewas`,
`ux2`, `rb158`) now reach the same pages through the new ones.

**The acceptance tests.** Every browser suite (now 50) was run on the phase 2 page with every file it downloads kept
(`tools/ux/outputs.sh`) and compared with the files of the build before Edition 2.0 (`tools/ux/compare_outputs.cjs`): **48 files
the same, 0 different** (the walker's and the brand-email tool's own files are not made by the suites). Every suite passes but the
three that stop on this container's browser crash (folder, trust, datafolder), as before. `npm test` passes; `test/xss.cjs` finds no
markup from the data anywhere. Nothing new is stored.

**Code.** `js/wfmx.js` (the tabs), `js/rbx.js` (Check and send, the draft set, Mark all sent), `js/perfrev.js` (the Weekly run),
`js/weekly.js` and `js/perfrev.js` (the drafts' options), `js/extras.js` (`emlOf`), `js/find.js`, `js/dash.js`, `js/dailyx.js`,
`js/recog.js`, `js/cover.js` (the new names), `js/ui6/76_ux.css`.

## Phase 3 · Import with Resolve, and Build all

**Delivered**, but for the workbook for higher management (below).

**The tabs** (Master Document 4.0). This month is **1 Import** (with Resolve), **2 Build** and **3 Deduction email**; the roster
and the past months are kept under **Keep › People** and **Keep › History**, beside Data. Review is no longer a step of the month:
its decisions are in Resolve, its People and History under Keep (that page keeps its Checks, Issues, KPI results and Preview tabs).
Import's Continue goes to Build. The Import tab counts the decisions waiting, after the four exports.

**Resolve**, under Import's drop: one line with the sure fixes ready and **Apply sure fixes** (one click, one change in the history,
as Fix the roster's), then one card per decision, the most blocking first (a name nobody matches, one person under two spellings,
a missing or odd National ID, a status the exports contradict, the IDs file's questions, a KPI with no value (its card opens KPI
results, where the month's figures and a person's values are typed), then any other check that waits for a decision): the question, its evidence, its choices as buttons, Not now. A filter row narrows the cards by kind. **J** and **K**
move, **1** to **4** choose, **Enter** takes a card's first choice, **S** is Not now. Each answer runs the code Fix the roster and
the checks already run, so it is kept in the same records (the roster, `config/nameLinks`, `config/ids`) and is in Undo; the queue
counts the month again after it. My work says how many decisions wait and how many sure fixes are ready, and opens Import.

**Build all**, on Build: one dialog (Cancel focused) says what it makes, then the deduction workbook, the incentive data workbook,
the month in the history (in Undo) and Smart-Link's attendance file when Smart-Link has people that month, saved in one zip, each
kept in Saved workbooks as before. Each workbook in the zip is byte for byte the one its own button makes; each build can still be
run on its own below.

**Apply and rebuild**, in 3 Deduction email's corrections: for a WFM analyst with the month's exports read, one dialog, then the
corrections become the month's (every sheet, both workbooks and the final email follow, as Apply did) and the incentive file is
built again. Apply alone stays, and is the only button for whoever has not read the month's exports.

**The rules decided on 2 December 2026** (R10, R11, R15, Part 6):

- **R15, earned keeps its decimals.** Target and earned keep their decimals (the money setting "exact" is the default; rules
  saved before keep their decimals too, unless a floor or a ceiling was picked by hand). They are shown as whole SR everywhere they
  are shown; a total adds the exact amounts (1,000 × 18/22 × 87% = 711.82, shown as 712). In the Final result form and the review
  workbook the cell holds the exact amount, shown as whole SR, and the total adds the exact amounts, so it can differ by 1 SR from
  the sum of the amounts as shown, as in Excel. Reconcile reads an old file's whole SR against the exact amount.
- **R11, the bands are read as numbers (6.4).** The champion's AHT: 150 s and under is 5, 151–159 is 4, 160–169 is 3, 170 and
  over is 1 (there is no rank 2); SM-AHT: 179 and under, 180–239, 240–359, 360–479, 480 and over; Quality of Work has the same
  bands on every card (98% and up, 95–97%, 90–94%, under 90%). A value past a band's written edge falls to the next band.
- **R10, half up.** Percent KPIs are rounded half up to a whole % and seconds to whole seconds before they are ranked (as before).

**The incentive file older than a later EVAL** (decided 2 December 2026) is in My work since phase 1; it is worked out from the
time the quality record already keeps (`quality/<month>`), so no time of the link needs to be added to the record.

**Not yet: the workbook for higher management** ("Member Care Monthly incentive - <Mon> <YYYY>", 6.3), typing the month's figures
that feed it on Resolve's own cards (6.5; today the Values card opens KPI results, where they are typed), and the October 2026 test
(9.2). The final October 2026 workbook is their model and their test.

**Nothing new is stored.** Resolve and Build all only read and run the existing actions; Not now lasts for the session, as in Fix
the roster. `test/resolve.cjs` checks that nothing is added to the browser's storage.

**Proof.** `test/resolve.cjs` (30 checks): the tabs; Keep › People and History; every planted question a card, names first; a
name with markup stays text; the Values card opens KPI results; the Import tab and My work count the decisions; the filter; Apply sure fixes (one change, Ctrl Z,
Ctrl Y); J, K, S, Show again; 1 takes a card's first choice, kept in the roster and in Undo; Build all (the dialog, Escape, one zip,
the history, each workbook byte for byte its own build); Apply and rebuild (the dialog, the correction kept, the incentive file built
again). `npm test` passes, with the rule checks for R10, R11 and R15 (`test/unit.cjs`, `test/rules.cjs`, `test/recon_unit.cjs`).
Of the 51 browser suites (`bash tools/runall.sh`), every one passes but the three that stop on this container's known browser
crash when a page reopens a remembered folder (folder, trust, datafolder), as before. The suites that read the old tabs or whole-SR
amounts now read the new ones (`wfmteam`, `rounding`, `tenure`, `incedits`, `showcase`: the Showcase shows the bonus as whole SR).
`test/xss.cjs` finds no markup from the data anywhere.

**The acceptance tests.** Every browser suite was run again on the phase 3 page with every file it downloads kept
(`tools/ux/outputs.sh`) and compared with the files of the build before Edition 2.0 (`tools/ux/compare_outputs.cjs`): **46 files
the same, 2 different**, both from the decisions of 2 December 2026: the Final result form's and the review email's workbooks,
whose earned cells now hold the exact amount with a whole-SR number format (R15). Their values, the emails' text and their totals
are the same, the made-up month's amounts being whole. (The walker's and the brand-email tool's own files are not made by the
suites.) Nothing new is stored. **The effort, walked again** (`tools/ux/walk_jobs.cjs`): W1 Build the month, 6 clicks, 4 keys,
3 places counting the page it starts from, 3 decisions (before: 15 clicks, 4 keys, 7 places, 3 decisions, 3 look-ups); W3 A
correction after the review, 6 clicks, 16 keys, 1 decision (before: 7 clicks, 16 keys, 1 decision).

**Code.** `js/resolve.js` (Resolve), `js/wfmx.js` (the tabs), `js/ui3.js` and `js/ui3_body.html` (Build all, Import's Continue,
the dialogs), `js/attupd.js` (Apply and rebuild), `js/today.js` (My work's lines), `js/kpi.js` (R11, R15, the rules' version 3),
`js/senior.js` (the Final result's exact amounts), `js/recon.js`, `js/rules.js`, `js/portal.js`, `js/agentws.js` (whole SR),
`js/ui6/76_ux.css`.

## Phase 4 · The Month page and the five stages

**Delivered.**

**The Month page** (3.1, 4.4) is on the admin's, the WFM analysts', the WFM manager's and the senior manager's pages, second after
the Dashboard. It shows the month close as lanes, one per role, in the order the month is done: the WFM analysts (the month built),
the quality team (the Final EVAL), the senior manager, the supervisors (objections, one-to-ones) and the WFM manager (the deduction
email). The lane of the person looking is open; the others are folded and read-only. Each step shows its due day and where it
stands (Done with when and by whom, Late, Today, Tomorrow, in a few days, Not recorded for a past month), as the month calendar
has it. Supervisors and the quality team keep their own pages (their part of the month comes with phases 5 and 6).

**The senior manager's five stages**, each one action over steps that were done in three places:

| Stage | The action | What it does (the same as before) |
|---|---|---|
| A Review | Make the review email | The incentive data for review, the analysts' file attached without National IDs; recorded as Downloaded |
| B Open | Open the one-to-ones (one dialog, Cancel focused) | The deadline, filled from the calendar's day 9 and kept in `cycle/<month>`; each agent's month on their own page; the "One-to-ones are ready" draft |
| C Follow | Remind the late ones | The supervisors' board and the objections sent to the senior manager, decided in place; the reminder goes to the supervisors not finished |
| D Approve | Send for VP review; Finalize | The results for review to the VP; the people the rules leave out, with Results for the decisions; Finalize asks first, as before |
| E Close | Make the final emails | The final result form and the final incentive data in one download (one zip, each draft the one its own button makes) |

A stage is done when its steps are; the first one that is not is marked Next. Reopen stays on Results, outside Undo, as before.

**The deduction email in three stages** (4.3), on WFM team › 3 Deduction email: **1 For review**, with the **Period coverage**
line (which days of the period are covered and what is missing, worked out from the records already there); **2 Corrections**
(the box, with Apply and rebuild from phase 3); **3 Final**, after the review deadline, which is the final's own day on the month
calendar. Each stage opens the same email or box as before. My work tells the WFM manager the review deadline once the review
email is made; after it, the final's own close step is due, as before.

**Same results.** Every action is the one Supervisors › Month close and the email page run: the same emails, attachments,
records (`cycle/<month>`, `steps/<month>`, `final/<month>`) and ticks. Supervisors › Month close stays, with the same eight steps.
The page reads only what the tool keeps. Nothing new is stored: `test/monthpage.cjs` checks that rendering the Month page writes no
record.

**Proof.** `test/monthpage.cjs` (26 checks): who has the page; the lanes and which one is open; the analyst's lane, the senior
manager's read-only for them; the five stages in order, A next; a supervisor's name with markup stays text; A (the email with the
file, recorded); B (the deadline from the calendar, the dialog, Escape changes nothing, the deadline kept, the ready draft); C (the
reminder); D (the VP email, Finalize asks first and locks the month); E (one zip with both final emails, both recorded); the three
stages of the deduction email (Period coverage, the box ready to type, the final stage, For review done once its draft is made);
My work's review deadline, then the final's own step, late, after it. Of the 52 browser suites (`bash tools/runall.sh`), every one
passes but the three that stop on this container's known browser crash (folder, trust, datafolder), as before; `steps` and `glass`
now expect the Month page among the pages (the narrowest top bar keeps the admin's nine pages within 1,024 px; with their names
from about 1,730 px). `test/xss.cjs` finds no markup from the data anywhere. Every suite run again with its files kept and compared with the build before
Edition 2.0: the same 46 files the same and the same 2 different as phase 3 (R15's whole-SR format); nothing else changed.

**The effort, walked again** (`tools/ux/walk_jobs.cjs`): M1 the deduction email, 6 clicks, 10 keys, 1 decision, 2 trips to Outlook
(before: 8 clicks, 10 keys, 3 places, 2 trips); S1 the month close, 9 clicks, no keys, 2 decisions, 4 trips (before: 17 clicks,
39 keys, 3 places, 5 trips, 3 decisions). The walker has no shared data of its own, so stages B, D and E make no file in its walk,
as steps 3 to 8 made none before; the clicks are those a person makes.

**Code.** `js/monthpage.js` (the page, the lanes, the stages), `js/dedcycle.js` (the three stages, the Period coverage line),
`js/portal.js` and `js/shell.js` (the page for the four roles), `js/ui3.js` (the email's Download as one function, so stages A and
E make the incentive drafts), `js/extras.js` (a draft set says it once), `js/today.js` (the review deadline), `js/ui3_body.html`,
`js/ui6/76_ux.css`.

## Phase 5 · Supervisors and agents

**Delivered**, but for Send to WFM and the typed attendance line on the supervisor's page (below).

**The supervisor's Team page** (4.5) opens on a **month strip**: the one-to-ones deadline and how far it is (late in red, near
in amber), how many one-to-ones are done and how many the agents signed, the objections to answer (or until when the agents can
object, and the accepted ones to correct), and the attendance days corrected this month. **Each agent's row says where they
are**: the one-to-one stage, as before, and now an objection to answer and the days corrected.

**One-to-ones start written.** A new one-to-one form starts with a suggested action for the agent's weakest KPI ("Bring AHT from
176 to 150") and, when adherence is below target, "Keep adherence at 95% or above every day", the agent as owner and the review
date as due; the review date is a month after the meeting. The wording is fixed and the figures are the agent's own results; the
supervisor edits it before saving, and nothing is kept until the form is saved, as before. Last month's actions and their status
were already on the form (the follow-up).

**The final starts as Accepted.** Once the agent's part is in, the supervisor's final starts on Accepted with the comment
"Accepted", which they can change; Rejected is one click. **The last final offers Finish my team**: when it completes the team,
its message offers Finish my team, which the senior manager sees on the Month page.

**The agent's signature starts typed** with their name (the form's own; a name the PDF font cannot show is left empty), so signing
is to tick that they read it and Sign. Drawing a signature still wins over the typed name, as before. **Question this** on any
number of My page (a KPI, a day of adherence or attendance), with what is questioned and its value now filled in, and **Accept
and correct** for an attendance objection, were already there from the earlier rounds.

**Not yet.** **Send to WFM** (teams with no Genesys data entering their month in Cadence) needs a place for the entries not yet
sent: the master leaves it to be settled in this phase, and a new kind of record needs your approval first (1.3); then the test of
9.2 (a month handed over as a template, from Cadence, and both ways at once) decides when the template stops being the only route.
The **typed attendance line** on Team › 1 Attendance ("Sara SL 27-29 Sep", read by the corrections reader) comes with it, as the
same screen. Until then, supervisors correct a day by clicking it, as before, and the teams without Genesys data use the template.

**Same results.** The same records: attendance corrections, objections, forms, finals and signatures; the same PDFs for what is
saved (a saved one-to-one carries the actions the supervisor kept). Nothing new is stored: `test/spvagent.cjs` checks that the Team
page writes no record.

**Proof.** `test/spvagent.cjs` (6 checks): the month strip; nothing stored; the form starting written (the action, its owner and
due date, the review date); the final starting as Accepted once the agent's part is in; the last final offering Finish my team;
no page errors. The agent's walk (`test/flows.cjs`, AG1) checks that the signature starts typed with the agent's name. Of the 53
browser suites, every one passes but the three that stop on this container's known browser crash (folder, trust, datafolder), as
before. UX round 2's P08a still holds: an action's owner starts as the one above it when its box is empty, and the review date
follows the last action's due date while they are the same (a form that started written included). Every suite run again with its files kept and compared with the build before Edition 2.0: the same 46 files the same and the same
2 different as phases 3 and 4 (R15's whole-SR format).

**Code.** `js/team.js` (the month strip, the row chips), `js/followup.js` (the form that starts written), `js/portal.js` and
`js/ui3.js` (where a one-to-one starts; the final as Accepted; Finish my team offered), `js/agentws.js` (the signature),
`js/ui6/76_ux.css`.

## Phase 6 · Quality and getting in

**Delivered.**

**The quality page in three stages** (4.6): the month's six steps, as before, now grouped as **1 Prepare** (the EVAL template with
the IDs), **2 Load and link** (the Final EVAL, the names left to link right under it, the month's DRC-CSAT) and **3 Check and
close** (the check, then the accepted objections on a quality KPI). Each stage says Done, Now or Later. **The check starts with the
exceptions**: scores out of range (under 0% or over 100%), the month's agents of the EVAL's teams with no evaluation, and the
critical errors (an attitude one stops the incentive), each name opening the agent; then the full grid, as before.

**Requests routed by "I am …"** (4.1, 4.8). What a new person chose under "I am" when they made their account (an existing field
of the account) is now the role their request asks for: each waiting account arrives in the admin's My work as "<name> asks for
access as Supervisor" (or Quality team, WFM analyst for "In the WFM team", Senior manager), with its own button; **Give all** when
there are several; one dialog (Cancel focused) lists each with its role, and a supervisor whose name is a supervisor's in the
roster is linked to it. Each role is given by the same function Manage accounts uses, so the accounts, keys and grants are the same
records as before; a role that cannot be given (no key yet, no accounts file) says so and offers Manage accounts. "Someone else",
the WFM manager and an agent (whose request goes to their supervisor, as before) are chosen where they were. The waiting page tells
the person where their request went and that nobody needs to be told.

**Same results.** The same EVAL reading, KPI mapping, links and log (`quality/<month>`); the same accounts, key pairs and grants.
Nothing new is stored.

**Proof.** `test/getin.cjs` (10 checks): the three stages before and after the EVAL; the exceptions first, before the grid; each
request with its role and button, "someone else" to Manage accounts, Give all; a name with markup stays text; the Give all dialog
(Cancel focused, each person with their role); one request given as Manage accounts gives it; the waiting page; no page errors.
Of the 54 browser suites, every one passes but the three that stop on this container's known browser crash (folder, trust,
datafolder), as before; `absgrid` failed once on a screenshot the browser could not take and passes when run again. The second
person's walk (`test/flows.cjs`, OD2) now gives the role from the request's own button: 7 clicks, 62 keys (before: 6 clicks, 62
keys, through Manage accounts and its role list of seven). Every suite run again with its files kept and compared
with the build before Edition 2.0: the same 46 files the same and the same 2 different as phases 3 to 5 (R15's whole-SR format).
`npm test` passes; `test/xss.cjs` finds no markup from the data anywhere.

**Code.** `js/quality.js` (the stages, the exceptions), `js/today.js` (the routed requests, Give all), `js/portal.js` (the waiting
page), `js/ui3_body.html` (the dialog), `js/ui6/76_ux.css`.

## Open points and inputs

- **The final October 2026 incentive workbook** ("Member Care Monthly incentive - Oct 2026", the version sent to higher
  management) is the model of phase 3's workbook: the same 15 sheets, columns, blocks and formulas (6.3), and the phase 3
  acceptance test compares October 2026 built again with it. It is needed before phase 3's workbook is built. Only its layout
  goes into the code; names, IDs and figures stay out of the repository.
- The bands' edge readings (an AHT of exactly 170 s, an SM-AHT of 180 s, a resolution time of 35:00 or 45:00) are Cadence's, to
  confirm with the senior manager (6.4).
- **Quality of Work's bands** follow 6.4 on every card (98% and up is 5). The September 2026 file ranked the WF card's 95% as 5,
  so this reading is to confirm against the October 2026 workbook when it comes.
- **Send to WFM** (phase 5): where the entries a supervisor has typed but not sent are kept. The master's own suggestion is the
  team's file in Saved uploads, marked not sent (an existing record kind, with the permission decided on 2 December 2026); if you
  prefer another place, it is a new kind of record and needs your approval first (1.3).
- **A total of earned amounts** now adds the exact amounts (R15), so the Final result's total can differ by 1 SR from the sum of
  the amounts as shown, as in Excel. If payroll needs the total of the shown amounts, it is a one-line change.
