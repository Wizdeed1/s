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
| 3 · Import with Resolve, and Build all | One decision queue; Build all; Apply and rebuild; R10, R11, R15; the 15-sheet workbook for higher management | Delivered (the workbook for higher management on 3 December 2026, from the final October 2026 workbook) |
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

**Delivered.** The workbook for higher management followed on 3 December 2026, once the final October 2026 workbook came
(below).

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

**Not yet:** typing the month's figures on Resolve's own cards (6.5; today the Values card opens KPI results, where they are
typed), and the October 2026 test in full (9.2), which needs October's source exports. The workbook for higher management is
delivered (below).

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

### The workbook for higher management (3 December 2026)

**Delivered**, once the final October 2026 workbook came. "Member Care Monthly incentive - <Mon> <YYYY>.xlsx" (6.3, R24) is built
the same way every month: the October file's 15 sheets in its order (Approval Forms, Virgin, FRiENDi, Operation, WF, Quality, TS
and Digital, Complaint team, SM Team, CC, NPS, QA results, AHT, Adherance & Utilization, Tardiness+attendenced), with its sheet
names, columns, header colours, blocks and widths. Only the October file's layout went into the code: every value comes from the
month as Cadence has it, and no name, ID or figure of the October file is in the repository.

- **Where it is built.** Build › *Incentive workbook for higher management* (its own button, which says what is still missing:
  the month in the history, someone of the month on the incentive list); **Build all**, after the month goes into the history; and
  the month close's **stage E**, in the same zip as the two final emails. Each build is kept in Saved workbooks as *Workbook for
  higher management*, the latest per month, as the master's Build all keeps the incentive files.
- **What it reads.** The month as the final result form has it (a draft month scored again with today's inputs, or the final
  month with the senior manager's decisions): each person's values, ranks and weights as Cadence scored them, the days, the target
  and the earned amount; the quality team's EVAL (QA results, the leaders' quality table) and DRC-CSAT (NPS); the month's figures
  (under the Virgin sheet); the incentive list; the four signers (Supervisors › Set once).
- **Live formulas, Cadence's numbers.** The department sheets read the data sheets by National ID (VLOOKUP); the ranks are numbers
  worked out from the bands (R11); the final rank (each rank by its weight, scaled when a KPI has no rank, rounded as the rules
  round it), the final %, the days %, the target and the earned amount (exact, R15, or whole SR under the rules' money setting)
  are formulas. A formula is written only where it gives Cadence's own number. A final % set by hand, a value typed for one
  person, an ID that is not a number or that two people share, or a count the rules make differently (a day late beyond the
  limit, counted as absent) is written as the number itself, so the file always says what Cadence says.
- **Who appears (R24).** Virgin: the incentive list's Virgin people by final %, highest first, with their team, final % and
  earned read from their department sheet, the total two rows under them and the month's figures under that. FRiENDi: the list's
  other people, by name. Someone not eligible has 0 typed on Virgin or FRiENDi with why in Comment; their department sheet still
  works the amount out. The approval form ("Final result For <Mon>. <YYYY> Incentive") lists the Virgin sheet's people with the
  same final % and earned, zero earners included, the total and the four signatures, set to print on one page. Filters where
  October has them (Virgin, FRiENDi, CC and the data sheets).

**The October file, read for its layout only** (in the session's scratch space, never in the repository). Its 575 typed ranks were
worked out again from Cadence's bands: 571 agree. Of the 4 that differ, one is a Contact Rate under 100 typed as 5 where the
bands give 4 (the "one rank a band too high" of 6.6), and three are CC quality ranks typed for an agent with no EVAL values. Every
Quality of Work rank agrees with 6.4 (98% and up is 5), which settles that open point. The October test in full (9.2, October
built again and compared with the file) needs October's source exports, which are not here (Open points).

**October's calculation, person by person** (4 December 2026, in the scratch space). Each person's values, typed ranks, days and
base were taken from the file and scored again by Cadence (`Kpi.score` with the default cards and rules, `Kpi.countDays` on the
attendance sheet's codes), each step compared with the file. For the 93 people of the seven department sheets: the weights in
every final ranking formula are the cards' (93 of 93); the final rank worked out from the file's own ranks is the file's (93 of
93); the scheduled and actual days Cadence counts from the codes are the file's (93 of 93), and so are the days % and the target;
the final rank, final % and earned amount are the file's for 91, the other 2 being the typed ranks above. Who is paid on the
Virgin and FRiENDi sheets follows Cadence's eligibility for all 86 (the 6 paid nothing: 5 with a final under 80%, 1 with under 5
days attended). Every leader's Team Performance ranks 5 whether it is typed as in the file or worked out as Cadence does (the
average final % of their people, rounded to a whole % as every percent KPI is: for the three supervisors whose people the file
names by team, exactly the file's typed values). Two of the file's own averages differ from Cadence's rule without changing a
rank: SM Performance (the Digital manager's Team Performance) leaves out the SM sheet's last row, and the complaint senior
manager's averages the complaint agents with the CT supervisor and the complaint and control manager, where Cadence takes the
people the roster puts under them. The base is the one Cadence's cards give for 90 of 93; the WF, Quality and Digital experience
managers are paid on 1,600 in October, where their cards, having no base of their own, take the Virgin base (Open points). Not
checked: the KPI values themselves, which Cadence takes from the exports, the EVAL and the month's figures (9.2).

**Proof.** `test/mci.test.cjs` (15 checks, Node; made-up people on every card of the defaults, scored by `Kpi.score`): the name
and the 15 sheets in order; the CC sheet's columns; each value read by National ID; the ranks as numbers; the final rank, final %,
days %, target and earned as formulas; **every formula worked out again and compared with the value written with it** (a small
evaluator, `test/xlsxcalc.cjs`: 901 formulas, then 899 with whole SR, an absence penalty and late days counted as absent); not
eligible; a final % set by hand; a shared ID and a text ID; NA; Virgin, FRiENDi and their order; the figures; the Complaint team's
averages and the leaders' quality table; the card tables; the approval form; a name with markup kept as text; every part well
formed. LibreOffice, recalculating both made-up workbooks, gets the same value for every formula, with no error.
`test/mcibook.cjs` (19 checks, browser): the card's three states and Build all's line; R24 on the fixture month (the list's
Virgin people by final %, zero earners with why, FRiENDi and FRiENDi Pay by name, people off the list left out); the file built
from the card, with 15 sheets and over 3,000 formulas, each giving back Cadence's number, and markup kept as text; Saved
workbooks; rendering stores nothing. `test/monthpage.cjs`: Build all puts the month in the history and then builds the workbook
into the same zip; stage E's zip holds the two final emails and the workbook (15 sheets, the list's people on the approval form).
`npm test` passes. Every browser suite (`tools/runall.sh`, 55 with `mcibook`) passes against the built page except the three
where the browser itself stops when a page with a data folder is opened again (folder, trust, datafolder, as before); `motion`
missed one click once under the load of four suites at once (the More sheet still closing) and passes alone. Two suites, `undo`
and `ux2`, silenced the once-a-day "late" toast with a date in 2099, but the page skips that toast only when the stored date is
today's; from 3 December, when the made-up data's November build counts as late, the toast covered Undo's own. They now store
today's date, as the other suites do (a test fix only; the page is unchanged). Every suite run again with its files kept and
compared with the build before Edition 2.0: the same 46 files the same and the same 2 different as phases 3 to 6 (R15's whole-SR
format). Compared with phase 6's run, which has the newer suites too: 67 files the same, and 3 zips whose insides were compared
file by file. Build all's zip ("September 2026 - the month built") and stage E's ("Sep 2026 - the final emails") hold the same
files as before plus the workbook for higher management. The weekly decks' zip differs only in its bytes; every deck and email in
it is the same.

**A fix in the shared writer.** `js/writer2.js` now escapes a sheet's name in the hidden name of its filter. No workbook had a
filter on a sheet whose name holds an & (Adherance & Utilization) before, so no earlier file changes.

**Code.** `js/writer_mci.js` (the workbook), `js/mcibook.js` (the month as its model, the card, the build), `js/ui3.js` (Build
all, the card), `js/monthpage.js` (stage E), `js/uploads.js` (Saved workbooks), `js/ui3_body.html`, `js/writer2.js`, and the build
lists (`js/combine.py`, `js/assemble_standalone.sh`, `js/assemble3.sh`).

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
| E Close | Make the final emails | The final result form and the final incentive data in one download (one zip, each draft the one its own button makes), with the workbook for higher management (from 3 December 2026) |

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

## After the six phases · the month from its saved uploads, answers kept (6 December 2026)

**Delivered.** Four asks of 6 December 2026, with the screenshots of WFM team › Import.

**A month chosen on any page shows what was uploaded for it.** Choosing a month in the toolbar's reporting period (Results, Team,
Supervisors, Quality, the Dashboard's month tabs, the [ and ] keys) now counts that month from its saved uploads when its numbers
do not come from them yet. Build takes the month's saved files, counts it and saves it to the history at once, and a message says
so; nothing is lost, as every file in Build is kept in Saved uploads (a file that could not be kept stops it, with a message). Nothing
is saved to the history while Build is between two months. A month whose record already comes from exactly those files is
not counted again: the record keeps a short mark of the files it was counted from. The period also offers a month that has saved
uploads and no numbers yet. On Results, a month whose numbers miss some of its uploads says so, with **Count it now**. This is for
the people who build the month (the WFM analysts and the admin); a final month stays as it was finalized, and a month from an
incentive file is kept as it is.

Three things that kept a month's uploads off Results are fixed with it:
- An export of another month than Build's went into that month's history with its Genesys numbers only (adherence, AHT), and was
  not kept in Saved uploads, so the month could only be counted by dropping the file again. It is now kept, under its own month.
- A month whose history had only those Genesys numbers was kept as it was, as if it came from an incentive file, so building the
  month later did not replace it. The tool's count now takes its place (what the exports added stays, as before).
- A Monthly Adherence export has no dates. Dropped with another month's exports, it took the place of Build's own month's
  adherence (and the saved copy of that month's file was deleted as replaced). It now goes with the month of the files dropped with
  it; dropped alone, it is Build's month, as before.

**Saved uploads is folded away** on Import: one line says how many files, in how many months, and which month Build holds (or how
many of its files, when Build has only part of it). One click opens it, and it stays open in that browser. A month that is only
partly in Build says so and offers **Load all into Build**; it used to say "in Build now" and offer nothing.

**Resolve's answers stay answered**, and Fix the roster's. **Not now**, and a choice that opens another page (Find who it is
(Match), Type them in KPI results, Decide in Checks, Open a person), put the question aside for the month in Build. It is kept in
the browser for the person signed in, so another page, a reload or the next sign-in does not ask it again. "N questions put aside
for <month>" counts only those still true; **Show again** brings them back. **Add as a new person** asks the brand, the team and
the National ID on the card (Enter adds, Escape goes back). An ID with fewer than 6 digits, or one someone on the roster has, is
refused there. The person is added in one change (Undo, Redo), and with their ID given nothing more is asked about them; before, the
next card asked for their National ID.

**The Quality results workbook** (Quality › Excel) has one sheet per department, in the departments' usual order. It lists everyone
of the month whose scorecard has a quality KPI (Quality Observations, Empowerment Utilization, Call Reason & FCR Accuracy, QA
Evaluation, DRC-CSAT) and everyone in the Final EVAL. Each row has the quality team's template as on the page (CT's Evaluation
score), with the values as corrected by hand, then any other quality KPI and DRC-CSAT where the department's scorecards have them,
the critical errors and a note: "No evaluation" for someone the EVAL does not have, or the EVAL's own status ("Annual leave"). The
team leads keep their own sheet. The button works before any EVAL is dropped, everyone then showing "No evaluation". It replaces
the single sheet of the EVAL's people.

**What is stored.** A month's record in the history keeps one new short field, `ups` (how many saved files, and a mark of which),
when it was counted from the whole of the month's uploads. The browser keeps the questions put aside (`mc-aside:<person>:<month>`)
and whether Saved uploads is open (`mc-uploads-open`). Every calculation and every other output is the same.

**Proof.** `test/monthups.cjs` (23 checks, new): October and then September dropped, September's files kept under September; the
folded line; September chosen on Results counted from its uploads, with its message; October not counted again; the line and
Count it now; the Quality workbook before and after the Final EVAL (a sheet per department, everyone listed once, the EVAL's
numbers, CT's Evaluation score); Not now and Find who it is (Match) still aside after the page is opened again, kept in this
browser only; Show again; the add form (1, Escape, Enter) and no question after it. `test/resolve.cjs` (31), `test/rosterfix.cjs`
(21), `test/uploads.cjs` (15) and the Saved uploads walk follow the new behaviour. `npm test` passes. Of the 56 browser suites,
every one passes but the three that stop on this container's known browser crash (folder, trust, datafolder; the same on the page
before this change); mailboard missed a drag once under load and passes run alone. Run with all four at once, the new suite first
caught a save due while Build was between two months, which wrote the month before without its mark: nothing is saved to the
history during a load now, nor a model of another month. Every suite run again with its files kept and compared with the page
before: 69 files the same and 2 zips that differ only in their bytes (their 7 files the same). The privacy check finds none of the
October file's names, signers or IDs in the repository.

**Code.** `js/uploads.js` (the month from its uploads, the mark, the folded list, Load all), `js/portal.js` (the history's
replacement rule, the mark, the line on Results), `js/shell.js` (the reporting period), `js/ui3.js` (an export of another month
kept, the Monthly Adherence's month), `js/resolve.js` and `js/rosterfix.js` (put aside, kept; the add form), `js/quality.js` (the
workbook), `js/ui6/76_ux.css`. Tests: `test/monthups.cjs` (new); `test/exports.cjs` takes a month; `test/resolve.cjs`,
`test/rosterfix.cjs`, `test/uploads.cjs` and the Saved uploads walk (`tools/ux/walk_jobs.cjs`) follow the new behaviour.

## After the six phases · annual leave (6 December 2026)

**Delivered.** The leave counter asked for on 6 December 2026: each person's annual leave balance, counted from the schedule,
editable by the WFM team, and shown to each agent on their page.

**The rules** (the answers of 6 December 2026; the carry-over on 31 December and the schedule's code, Annual Leave, confirmed on
7 December 2026):
- **Virgin**: 21 days a year until the 5th anniversary of the joining day, 30 days from that day; up to 5 days carried into a new
  year.
- **FRiENDi and FRiENDi Pay**: 30 days a year from the first day; up to 20 days carried.
- **Earned as each month goes**: 21 days a year is 1.75 days a month, 30 days is 2.5. Each day earns its share of its month, so a
  whole month earns exactly 1.75 or 2.5, a joining day or a 5th anniversary in the middle of a month counts from that day, and
  the balance grows a little every day (up to the day before today).
- **Taken off at once**: every day of annual leave on the schedule comes off the balance as soon as the schedule is in Cadence,
  planned days too, the way the request was approved. A day with annual leave counts as one day, as the attendance counts it.
- **31 December**: what is above the brand's carry goes; the leave planned after it comes off after. The balance can go below
  zero, and is then shown in red.
- **The start**: the WFM team types each person's balance once, on a day (HR's figure at the start of that day, before any leave
  from it on). Whoever joins after the first balance was typed starts from 0 on their joining day, with nothing to type.

**Where the leave days come from.** Whenever Build counts a month with its Schedule export, the export's annual leave (an activity
whose code says annual and leave, as the attendance reads AL) is kept by month in the shared data, for every person matched to
the roster the way the attendance matches them. An export that runs into the next month keeps those days under that month. A
newer export of a month replaces the days it covers for the people on it; an export of one team leaves the other teams' leave as
it was. A saved month's attendance decides its own days: a day a supervisor
corrected from annual leave to attended is not taken off, whatever the schedule said; the schedule decides the days the attendance
does not have yet (the rest of the month, the next month).

**WFM team › Keep › Leaves** (the WFM manager, the analysts and the admin; the senior manager reads): every person on the roster
with their joining day, their days a year (and "30 from <day>" for Virgin before 5 years), the balance typed and its day, the
days earned since, the days taken and planned (the days themselves on hover), and the balance. From October, a balance above the
carry says how many days would go on 31 December. **Type balance** (or **Edit**) opens the balance and its day on the row; a
number outside -60 to 120, or a day after today, is refused there; Save, Escape, and **Remove the balance**. **Paste balances**
takes HR's list from Excel (a National ID and a balance on each line, other columns passed over), says as it is typed how many
people it found, which IDs are not on the roster and which lines have no balance, and saves them all as one change. Every change
has Undo and Redo. The filters: Everyone, No balance yet, Below zero, Leave planned; the search finds a name, an ID or a team. The
tiles count the people, those with no balance yet, the planned days, those below zero and the months of schedule kept. A brand
the rules do not know counts as Virgin and says so; a Virgin person with no joining day counts 21 days and says so.

**The agent's page** has an **Annual leave** card under their profile, in English or Arabic: the days left (planned days already
taken off), the days a year, the days earned since the balance's day, the days taken and planned, the leave to come and the leave
taken (folded), and from October what would go on 31 December. The card is counted on the day it is opened, so the days earned
stay current between two shares. The agents only see it: they ask for leave in Genesys as before, and it shows here once it is on
the schedule. The WFM team shares it with **Share with the agents**; a balance typed for one person is shared with them at once,
and sharing a month with the agents shares their leave too.

**What is stored.** In the shared data: `leaves/<person>` (the balance typed, its day, who typed it and when) and
`leaveplan/<YYYY-MM>` (the schedule's annual leave days by person for that month, and the days of the month the schedules
covered). The agent's own record (`agent/<person>`, which only they and the staff can read) gets `leave`: the balance and its day,
the joining day, the brand and their own leave days from that day on. Nothing else changes: every calculation, every file and every
other output is the same.

**Proof.** `test/leaves.test.cjs` (14 checks, in `npm test`): each brand's rule, the anniversary (29 February too), whole and part
months, the day typed showing exactly what was typed, nothing earned before the joining day, the leave taken off at once (planned,
today's as taken, before the day typed ignored, each day once), below zero, one and two year ends, December's leave before the
carry and January's after it, the coming 31 December, the schedule read by agent and month (a code without "leave" is not annual
leave), a newer schedule over an older one (an export of one team keeping the others' days), and the attendance winning over
the schedule. `test/leaves.cjs` (29 checks, new):
Build counting a made-up December keeps its annual leave by month (January's days from the same export too, sick leave not
counted, a leave with times counted); the tab; a balance typed on a row (999 refused), kept, Undo and Redo; the 5th anniversary
inside December; a new joiner from 0; HR's balances pasted (three found, an unknown ID, a line without a balance), one Undo; the
filters and the search; the agent's record; Share with the agents; the agent's card on 10 January 2027 (the 5 days carried, the
January days earned and taken) in English and Arabic at phone width. `test/wfmteam.cjs` and `test/resolve.cjs` list the WFM team's
tabs, now with Leaves. `npm test` passes. Of the 57 browser suites, every one passes but the three that stop on this container's
known browser crash (folder, trust, datafolder; the same on the page before this change; datafolder once missed a download under
load, and run alone it stops where it did before). Every suite run again with its files kept and compared with the page before:
70 files the same, 2 zips whose 7 emails are the same but for their dates and separators, and the data backup's records the same.
On the page before, monthups missed twice under load; it passes on this one. The privacy check finds none of the October file's
names, signers or IDs in the repository.

**Code.** `js/leaves.js` (new: the counter, no page), `js/leavesui.js` (new: the schedule's leave kept, the tab, the paste, the
agent's card), `js/wfmx.js` (the tab), `js/portal.js` (the two collections, live), `js/ui3.js` (after a count), `js/extras.js` (the
agent's record), `js/agentws.js` (the card on the agent's page), `js/i18n.js` (its Arabic), `js/find.js` (search), `js/ui6/76_ux.css`.
Tests: `test/leaves.test.cjs` and `test/leaves.cjs` (new); `test/wfmteam.cjs` and `test/resolve.cjs` (the tabs).

## After the six phases · Paste IDs on the incentive list (7 December 2026)

**Delivered.** The final result form could not be made while the incentive list was empty (it has started empty since the built-in
names left the code, 22 November 2026), and filling it meant choosing people one by one. Supervisors › the month close › Results for
review › Incentive list now has **Paste IDs**: paste the National IDs of the people on the list (a column copied from Excel, or
lines with other columns on them: a name or an employee number on the line is passed over), one person a line. As they are typed,
Cadence says who will be added (the first names), who is on the list already, which IDs the roster does not have and which lines
have no ID. **Add N people** adds them at the end of the list in the pasted order, as one change (Undo, Redo), and the list is
kept in the shared data as before (`config/inclist`). Making the final result form with nobody on the list now says "The incentive
list is empty: add the people, or paste their National IDs.", with **Paste IDs**, which opens the list at its box. Working in the
list keeps its step open in that browser, as opening the step by hand does.

**Proof.** `test/incpaste.cjs` (20 checks, new): the box and its button; the paste read as it is typed (three found, an employee
number passed over, a repeated ID once, an unknown ID, a line with a name only); added in the pasted order, kept, Undo and Redo; a
second paste adding only the new person; the final result form with nobody on the list offering Paste IDs, which opens the box with
the cursor in it.

**Code.** `js/senior.js` (Paste IDs, the empty-list message), `js/ui6/76_ux.css`. Test: `test/incpaste.cjs` (new).

## After the six phases · CSAT and Final EVAL together, SM fingerprints, who has left (7 December 2026)

**Delivered.** The asks of 7 December 2026, with the screenshots of Quality, Results, WFM team › Import and a person's page, the
DRC's CSAT results of November and the SM team's two fingerprint reports (read for their layout only).

**Quality: one drop for the Final EVAL and the DRC-CSAT.** The step is "Drop the Final EVAL and the DRC-CSAT": its box and its
button take several files at once, each read as the Final EVAL or as the CSAT results (the DRC's "CSAT" sheet: #, Name, Count Of
Response, CSAT); anything else is said. A file's month comes from its name ("CSAT_Results___November": the latest November). Each
agent's own CSAT counts for them (the KPI file and the typed score come after it); the score typed in the box now counts for
everyone the CSAT file does not have. The DRC-CSAT step says where the values came from, the overall weighted by responses, and
lists the names it could not link, each with "Choose who it is…" (kept for the next months). A newer EVAL keeps the DRC-CSAT (the
typed score was lost before), and a record with only the DRC-CSAT no longer counts as the EVAL. The quality workbook writes each
agent's own DRC-CSAT.

**SM attendance from the fingerprint reports.** A fingerprint report (Name, No., Date/Time, Location ID, one punch a row) dropped on
Import is kept with the attendance files (and in Saved uploads). The SM team's attendance comes from Genesys as before, and the
punches count in it: a scheduled day with a punch is attended even with no sign-on, late from the first punch against the shift's
start; a day the status timeline does not reach yet is the report's (no punch on a scheduled day it covers is Absent). Two
reports of one month count together. The attendance card names each report, its punches and people, and the names the roster
does not have (linked as the attendance links names, or by one clear spelling).

**Results.** The agents' table scrolls inside its box again (the glass look clipped every table box, so rows past the box and the
last columns could not be reached; the boxes with a height of their own scroll, the tables that grow with the page stay so). The
tiles count what the filters leave (team, supervisor, who is shown, a search): "agents shown 134 of 164 · CC · all brands". The
team filter offers each department across the brands ("CC · all brands": Virgin, FRiENDi and FRiENDi Pay), on WFM team › Agents too.

**Resolve: Delete, and the Deleted list.** A name on the exports that matches nobody gets a third choice, "Delete: not one of ours"
(technical staff and others who never work with the team). It is kept in the shared data (`config/notours`, who and when), asked
about nowhere again (Resolve, Match system names, the checks), and listed under "Show the Deleted list" with Restore.

**Who has left.** Genesys marks someone who left "(Inactive)" (or "(Deleted)"). The exports are read without the mark, so the rows
are the same person's as before and two rows of one person join (their data kept for HR). Resolve's sure fixes say "<name> has left:
Genesys marks them inactive" and mark them Inactive in one change. People has "Left this month" (Inactive, still in the month's
exports) and "Resigned people" (Inactive and in none of them), kept out of All; the incentive sheet leaves them out as before.

**Corrections after the review.** The corrections applied from here are folded into one line ("Applied from here for 13 Oct – 12
Nov · 1 person"); pasted again, the days already so are hidden, with Show them.

**Whole SR.** A person's incentive target and earned SR show as whole SR (481, 443), as Results does; the amounts keep their
decimals in the counting (R15).

**What is stored.** The quality record of a month gains `csatRows` (each agent's own DRC-CSAT and responses), `csatLeft` (the names to
choose), `csatSrc` (the file, who, when) and `csatLinks`. `config/notours` holds the names deleted as not ours. A fingerprint report
is kept as the attendance files are. Every other calculation and output is the same, but the SM days a punch now proves.

**Proof.** `test/csatpunch.cjs` (23 checks, new): November built from made-up exports with someone "(Inactive)" on every export and
a second "(Inactive)" row of another; Resolve's has-left fix; People's Left this month and Resigned people; a fingerprint report (a
day with no sign-on attended, a day 20 minutes late, a name not on the roster); Delete, the Deleted list and Restore; the Final
EVAL and the CSAT results in one drop, a name chosen by hand, a newer EVAL keeping the DRC-CSAT; the Results table scrolling, CC
across the brands and the tiles; whole SR in the drawer. `test/attupd.cjs` (40) checks the folded list and the hidden days.

**Code.** `js/core.js` (the name without the mark, the fingerprint reader, a punch in the day's judgement), `js/glue.js` (one
person's two rows, who has left), `js/extras.js` (the punches in the month's attendance, each agent's own CSAT), `js/quality.js`
(the CSAT reader and the one drop), `js/portal.js` (the Results tiles and filter), `js/wfmx.js`, `js/sysnames.js` and
`js/resolve.js` (Delete), `js/rosterfix.js` (has left), `js/ui3.js` (People, the attendance card, whole SR), `js/attupd.js`,
`js/ui3_body.html`, `js/ui6/76_ux.css`.

## After the six phases · the October workbook, every department (7 December 2026)

The final October 2026 incentive workbook was sent again with the question of why some agents' earned SR in Cadence is not the
workbook's. It was read again in the session's scratch space only (nothing from it is in the repository: no names, no IDs, no
amounts), this time with the band table each department sheet has under its people and with every formula of every block.

**The calculation, department by department.** Every card's table in the workbook (KPI, scope, target, weight, the band of each
ranking) is Cadence's scorecard: the same weights, the same bands, the same figures (all brands, or the person's brand for the
Quality specialists), on all fifteen cards. The formulas are Cadence's too: the final ranking is each rank by its weight, the final %
is the final ranking ÷ 5, the days % is actual ÷ scheduled days (counted from the attendance codes as Cadence counts them), the target
is the base × the days %, the amount is the final % × the target. One rule was not Cadence's: **the WF, Quality and Digital
experience managers are paid on 1600 SR** (their target formulas), and Cadence paid their cards on the brand's base. Their cards now
pay 1600 SR (`js/kpi.js`); scorecards saved before then take it when they are read (`migrateCards`), and a card's base cleared by
hand is kept as cleared (null: the brand's base), so it is not given 1600 again. With the workbook's own inputs (each KPI's value, the
days, the base), Cadence now gives the workbook's final % and amount to 91 of its 93 people, and the same base and days to all 93.

**What the workbook says otherwise, by its own tables.** The other 2 are ranks typed by hand: a Contact Rate typed 5 where the
Tele Sales table gives that value 4 (its 5 starts at 100), and three quality ranks typed for an agent on annual leave who has no
EVAL values (Cadence leaves those KPIs out and scales the others; the agent was away nearly all month and is on no paid list). Cadence keeps
the tables' ranks. Three notes for the senior manager: the CC table's DRC-CSAT band says 4.5–5 for a 5 while its target says
≥ 85% and its typed ranks give 85% a 5, as every other card's table does (4.25–5): Cadence ranks 85% and up as 5; the Digital
experience champion's table says 1,000 SAR while its formula pays 1,600 (Cadence pays as the formula); and one leader's Final % on
the Virgin sheet (and so on the approval form) is another row's cell, while their amount is their own. The WF, Quality, Digital
experience, Complaint and Control and Complaint Management managers are worked out on their department sheets but are on neither the
Virgin nor the FRiENDi sheet.

**Results › Reconcile reads the final workbook.** Dropped on Results, the workbook was read as its attendance sheet only (the table
with the most rows), so Final % and earned SR were never compared. Now (`Recon.readBook`) every department sheet is read block by
block (a header row with ID, Name and Earned SR; the people under it; the next header or an empty row ending the block; the band
tables and the leaders' quality items never read as people), and the Virgin and FRiENDi sheets and the approval form say who is paid.
Each person once, lined up by ID (a name spelled otherwise on the Virgin sheet is the same person; two people sharing an ID are told
apart by name): the amount paid (0 for someone not eligible, with the Comment), and from their department sheet the Final % the
amount is worked out with, the days, the base (the incentive target ÷ the days %) and each KPI with its ranking. The file chip says
**Final incentive workbook**. What it adds to the causes:

| | |
|---|---|
| A different Final % | names the KPIs ranked otherwise: "Contact Rate: 95 ranked 5 in the old Excel, 95 ranked 4 in the tool" (a made-up value), or a value the tool has no rank for. The person-by-person table has a row for each, and the Excel too. |
| An own incentive base | the base the workbook says, read, not worked out from the amount. **Use these bases** saves it as the person's own base. |
| Not paid in the old Excel (new) | the workbook pays 0 (its Comment says why), the tool pays: **Take the old earned SR**, with Undo. |
| On no paid list | someone worked out on a department sheet but on neither the Virgin nor the FRiENDi sheet: the amounts worked out are compared, and nothing says the old Excel paid them. |
| Slips in the final incentive workbook (new) | a Final % or amount on the Virgin or FRiENDi sheet that is not the department sheet's, listed apart and never compared. |

With the October workbook's own inputs, the page lines up all 93, finds 91 the same, names the KPI for the other 2, and lists the
one slip. With October's data in Cadence, dropping the workbook on Results shows, for each agent whose amount is not the
workbook's, which value, rank, base or day count makes the difference.

**Proof.** `test/recbook.cjs` (16 checks, new): a made-up final workbook (approval form, Virgin sheet, CC sheet with its band
table) dropped on Results with a draft August: the file chip, the tiles, the KPI named, the base read, the Comment, the days, the
agent on no paid list, the slip, the band table not read as people, the person-by-person row, taking the workbook's 0 SR (Undo,
Redo) and saving the base. `test/recon_unit.cjs` (22, 5 new): the blocks, who is paid, the line-up by ID and by name, a shared ID,
the KPI pairing, the causes. `test/mci.test.cjs` (16, 1 new): Cadence's own incentive workbook read back gives every person once with
the Final %, amount, days, base and ranks Cadence wrote. `test/rules.cjs` and `test/depts.cjs`: the three managers' cards on 1600 SR,
a cleared base kept, a saved card given 1600 when read, Undo.

**Code.** `js/kpi.js` (the managers' base), `js/ui3.js` (`migrateCards`; a cleared base kept as null), `js/recon.js` (`readBook`,
`bookBlocks`, `kpiDiffs`, the read base and the unpaid in `explain`), `js/compare.js` (the causes, the slips, the Excel).

## After the six phases · a fingerprint report of another month (8 December 2026)

The October 2026 fingerprint report of the SM team was dropped in Cadence, and an SM agent still earned the whole amount where the
October workbook pays less for their late minutes. The report was read (its dates are text, month first, as Genesys writes them) but
never counted for October: a fingerprint report is counted only into the month in Build, on that month's days, and a report kept in
Saved uploads took Build's month, because its month was looked for in dates and segments a punch report does not have. Dropped while
Build held November, October's report counted no day of October, and it was kept under November.

**Now.** A fingerprint report belongs to the month most of its punches are in (a report runs to the next month's first day:
`Core.punchMonth`). It is kept in Saved uploads under that month, as an attendance file. Dropped while Build holds another month, it
is not counted into Build's month: the message says "the fingerprint report of Oct 2026 → kept with Oct 2026's saved uploads (choose
Oct 2026 on Results to count it)", and choosing the month on any page counts it from its saved uploads with the punches (the month
of 6 December). Dropped into an empty Build, the report says Build's month (`Core.guessMonth` reads it, under any export).

**Late minutes from a punch are whole minutes**, the seconds dropped: 14:07:36 against a 14:00 start is 7 minutes, 14:03:42 is 3
(rounding said 4). The October workbook counts the fingerprint lateness this way: for every SM agent whose shift starts their punches
show, its Tardiness is the sum of the whole minutes, and the rounded sums are not. Rounding could cross a band (15–20 minutes ranks 3
on the SM card, 21–29 ranks 2). A Genesys sign-on is counted as before, to the nearest minute (to confirm with the WFM team whether
they drop its seconds too).

**No Genesys schedule: the SM team's shifts.** With the report counted for October, the agent's earned SR still did not move: the
SM team is not in the Genesys Schedule export (the person page shows Sch not found), so there was no shift start, and a punched
day was only an attended day. A day with a punch and no schedule now takes the start of the SM shift nearest the first punch
(06:00–14:00 or 14:00–22:00) and is late in whole minutes from it (`PUNCH_SHIFTS`, `punchDay` in `js/extras.js`). A first punch
three hours or more past that start is not taken as a late start (a punch out alone, most likely): the day is attended. Someone of
another team with no schedule keeps the days they came, with no late minutes. The attendance card says how many SM agents have no
schedule. As asked on 8 December ("for SM take the tardy from the fingerprint sheet upon the scheduled shift"), an SM agent who is
in the Schedule is late by their punch against the scheduled start, and on a day the fingerprint report covers a Genesys sign-on is
never late for them; a CC agent's Genesys late minutes stay as they were.

**On a supervisor's sheet too.** The agent's amount still did not move: October in Build has the SM supervisors' attendance sheet,
and someone on a sheet took their days from the sheet only (the Genesys and fingerprint count was for the people on no sheet), so
the punches never reached them. For an SM agent with punches who is on a sheet (`withGenesys`), the sheet keeps each day (a leave,
OFF, Absent, as the supervisor wrote it) and a day it has attended takes the punch's late minutes, judged as above (the Genesys
start, or the SM shift nearest the first punch); a day the report covers with no punch is not late, even with late minutes typed
on the sheet, and the sheet's Tardy column is not used for them. The attendance card says how many SM agents on a sheet take their
late minutes from the fingerprint report. On October's fingerprint report, read as the page reads it, 8 of the 9 SM agents with punches get the workbook's
Tardiness exactly; the ninth gets more minutes than the workbook, both past 30 minutes, so the same rank and the same amount.

**For October in a Cadence that has the report kept under another month:** delete that copy in WFM team › Import › Saved uploads (or
give it October), drop the report again (it goes with October's saved uploads), and choose October on Results (Count it now). October
is counted again from its saved uploads, so its Genesys exports must be there too; a final month stays as it was finalized.

**Proof.** `test/punchshift.cjs` (11 checks, new): an SM agent out of the Schedule export, late 7 from a 14:00 start and 3 from a
06:00 one, a punch out alone not late, Tardiness 10 ranking 4 on the SM card, a CC agent with no schedule given no SM shift; an SM
agent in the Schedule late 4 by their punch against the scheduled 9:00 and with no Genesys late minutes on the other days the report
covers, while the CC agents keep theirs; an SM agent on a supervisor's sheet late 6 by the punch, a typed 12 on a covered day with no
punch not late, AL and OFF as the sheet says, a typed 15 past the report's last day kept; the attendance card's lines, with and
without sheets. `test/unit.cjs` (1 new check): the MCFP logs' text dates, the report's month, Build's month from it alone and under an
export, whole minutes, three hours late still absent. `test/monthups.cjs` (3 new checks, 26): September's report dropped while Build
holds October is kept under September as an attendance file and not counted into October, the message says where it went, and
September chosen on Results is counted from its five saved uploads with the agent late 7 minutes on one day and 3 on the next.
`test/csatpunch.cjs` still passes (a punch 20 minutes late is 20).

**Code.** `js/core.js` (`punchMonth`, `guessMonth`, whole minutes in `judgeDay`), `js/uploads.js` (the kept report's month; an
attendance file kept under another month), `js/extras.js` (the SM shifts for a day with no schedule), `js/ui3.js` (a report of
another month routed to its saved uploads; the message; `withGenesys`: the punches on a supervisor's sheet; the attendance card's
words).

## After the six phases · the final incentive workbook as the month's KPI file (8 December 2026)

With October's attendance right, the leaders, the Tele Sales, the managers, the Complaint and WF people still had other amounts than
the October workbook. Their scorecards are the workbook's (the managers' and leaders' tables sent on 8 December, MG_KPI, have the
same KPIs, weights and bands as Cadence's cards, as every table in the October workbook has); the numbers the cards were given were
not. The October workbook was the month's KPI file, but a KPI file gives only the KPIs typed in a file (quality, Staff Satisfaction,
Service Level…): AHT came from each person's own Genesys AHT where the workbook ranks the month's figure (the leaders' AHT is the
all-brands figure under the Virgin sheet, not their own), the leaders' Team Performance from the people they supervise
in the roster (missing for a leader with none), the adherence days of Tele Sales, Complaint, WF and Digital from Genesys, where the
workbook has its own.

**Now.** When the month's KPI file is a final incentive workbook (`Recon.readBook` reads it), Cadence keeps each person's KPIs as their
department sheet has them, with the rank it typed (`kpi/<month>.book`: ID, name, and for each KPI the header, value and rank). For
those people every KPI of their card is the workbook's (`Kpi.bookPairs` lines the columns up with the card: by name or alias, else
by place), over Genesys, the attendance, the roster's team and the month's figures; a value typed by hand still wins. A rank the
workbook typed counts as typed, even where the bands give another (the Tele Sales Contact Rate ranked a band above its table, the
three quality ranks typed for an agent on leave with no value): the KPI's line says "5 as the incentive workbook typed it (the
bands give 4)". Someone the workbook does not have is scored as before. The KPI file card says what the workbook gives.

On the October workbook, every one of its 93 people scored from the workbook alone with Cadence's cards gets its Final % and amount
exactly (4 ranks counted as typed). With the base fixed on 7 December and October's days in Cadence the workbook's, the amounts are
the workbook's. A KPI file kept before 8 December has no such list: drop the workbook again.

**Proof.** `test/kpibook.cjs` (8 checks, new): November built from made-up exports, a final workbook as the KPI file for one agent:
AHT from the workbook (an Excel time of 152.5 s, rank 4) over Genesys, Quality counted 5 as typed where the bands give 4, tardiness
from the workbook, the final %, an agent it does not have unchanged, a value typed by hand winning with no typed rank, the card.
`test/mci.test.cjs` (2 new, 18): Cadence's own incentive workbook read back as the KPI file scores every person to the Final % and
amount it was written with; a typed rank, the bands' beside it, a typed rank with no value.

**Code.** `js/kpi.js` (`bookPairs`; `score` takes typed ranks), `js/extras.js` (`kpiBookRow`, `kpiOver`), `js/ui3.js` (the KPI
file keeps the workbook's people; the card), `js/rules.js` (the source's words).

**The month's figures not typed: a warning** (asked on 8 December). For the months with no final workbook, the KPIs that rank one
number of the whole floor (AHT, Service Level, Floor QoS, Resources Adherence, Utilization, the resolution times) take the month's
figures typed in Review › KPI results › Month figures. With none typed, a leader is ranked on their own AHT from Genesys, or the KPI
is left out. Cadence now says so (`figGaps`): Checks has "Month figures not typed: Service Level, AHT" with, per KPI, who is ranked
on their own value and who has it left out, and opens the KPI results; the Month figures box says what is not typed yet; the
person's KPI card says "AHT: their own, not the month's figure"; Import's "Needed for the workbook" has the line with "Type them".
A value from the final workbook, typed by hand or from the KPI file for one person is theirs and is not warned about. The missing
KPI values check leaves these KPIs to the new one. `test/figwarn.cjs` (12 checks, new): a leader on the SPV card with no figures,
every warning, the link, and all of it gone once the figures are typed, the leader taking them.

**Replaced on 9 December** (below): the final workbook is the check, not the month's input, and a month's-figure KPI no longer falls
back to the person's own value.

## After the six phases · Cadence in place of the incentive workbook, and the KPIs file (9 December 2026)

Asked on 9 December: the incentive workbook is no longer to be made; Cadence is its replacement. The workbook is the reference to
check Cadence's numbers against, not a file to upload into it. The KPIs file (every role's KPIs, weights, bands and base, one block
per role) is to be put in once, so that everyone has their KPIs, with any agent who has none named, and the differences in the
bonus explained.

**The workbook is the check.** Dropped as the month's KPI file, the final workbook is now read as any KPI file: it gives only the KPIs
typed per person that no system has (Staff Satisfaction, a leader's Quality of Work, Agent development, Digital projects, CST
compliance…). AHT, adherence, the adherence days, the attendance and tardiness, Team Performance, the month's figures and the rankings
are Cadence's own; no rank the workbook typed counts. Its KPI file card says so and points to Results › Reconcile, which compares
Cadence's month with the workbook person by person. This takes back 8 December's reading (every KPI and typed rank from the
workbook): a record kept then is read the new way.

**A month's figure, and nothing else.** A KPI that ranks the month's figure (AHT on the leaders', the Quality and Digital experience
cards; Service Level; Floor QoS; Resources Adherence; the Digital manager's Utilization; the resolution times) takes the figure typed
in Review › KPI results › Month figures, or a value typed for the person, and nothing else: never the person's own AHT from Genesys
(a leader's own few calls ranked them, where the workbook ranks the brands' average), never a column of a KPI file. With none typed it
is left out and the others make the final ranking; Checks, the Month figures box, the person's KPI card ("the month's figure, and none
is typed") and Import's checklist say so. The month's figures are the brand table under the workbook's Virgin sheet: typed once a
month, per brand, Cadence averages the brands where a card ranks all brands.

**Team Performance** is the average final % of everyone under the person: the people they supervise, the people those supervise, and
so on (`teamUnder`), as the workbook averages a whole department for the Complaint senior manager. A leader whose team is not on
the roster's Supervisor column has none (the final ranking uses the other KPIs); the roster needs each agent's supervisor.

**Who has no scorecard.** Checks names everyone in the month with no scorecard (their team has no card and none is set on their
page), by team, managers included: they have no KPI results and no incentive.

**The KPIs file.** Settings › Scorecards › *Settle the scorecards from a KPIs file* (the senior manager or an admin): each block is
found by its title (the scorecard's, or its default title), each KPI by its name or an alias (what is in brackets left aside), its
bands read from the text as written ("85% and above", "84.99% - 80%", "4.25 -5" of a 1-5 score, "< = 150", "151 - 160", "< 180", "less
than 5", "30:01 till 34:59 M", NIL, n/a, -) and its base from "Monthly (… SAR)" (the Virgin amount: a card on the brands' bases takes
it for Virgin only). Every difference is listed, ticked unless it needs a look: bands whose ranking 5 is not the file's own target,
bands out of order or not read, a lower base, a KPI added (typed per person) or taken off. Apply puts the ticked ones into the rules
shown in the drawer (all months, or a set from a month: start one first to keep the months before it as they are), with one line in
their history and Undo. Dropped on Import, or anywhere, the file is recognised (role blocks with Target, Weight and the rankings 5 4 3
2 1) and opens the same list; nothing changes before Apply. A WFM analyst sees no way to apply it.

**KPIs_2026 against Cadence's scorecards.** All 15 roles are found and match Cadence's cards (KPIs, weights, bands, bases) except
two, both left unticked: the Champions' DRC-CSAT ranking 5 starts at 4.5 of 5 in the file while its own target, every other card and
the October workbook rank 85% (4.25) as 5; and the Digital Experience Champion's base is 1,000 SR in the file, where the October
workbook (and Cadence) pay 1,600 SR. The SPV / leaders' "1,600" is the Virgin base (FRiENDi leaders 1,000 SR, as the workbook pays).

**October, checked against the workbook.** With the month's figures typed as the workbook's brand table has them, the values typed
per person as the workbook has them and the bands' own ranks, 91 of the 93 people on its department sheets get its Final % and amount
exactly; the other 2 are the typed ranks below (a Contact Rate under 100 typed as 5; three quality ranks typed for an agent on leave,
who is paid nothing by Cadence's five-day rule). Outside the department sheets: the five managers are worked out there but are not on
the brand lists the workbook pays; two CC agents are worked out and not on the lists either, with no comment; 16 people on October's
attendance have no KPI row at all (CC staff most of them recent joiners by the HR hire dates, some with no hire date, and a manager):
Cadence pays them unless their joining date (the months-in-the-job rule) or the senior manager says otherwise. The OP leaders' amounts
in Cadence differed because the month's AHT was not typed (each was ranked on their own AHT); the SM tardiness came from the
fingerprint fix of 8 December.

**Proof.** `test/kpidefs.test.cjs` (7 checks, new, in `npm test`): every built-in scorecard written out reads back with no change;
the band texts; the differences and their ticks; only the picked changes go in (a base of one number, per brand, on the brands'
bases); a KPI added typed per person; a real workbook (titles in merged cells); a month's-figure KPI never takes the person's own
value. `test/kpidefs.cjs` (13 checks, new): the drawer, the list and its ticks, Apply and its history line, Undo, the file dropped on
Import, a WFM analyst. `test/figwarn.cjs` (13): the leader's AHT left out, Team Performance two levels down, who has no scorecard.
`test/kpibook.cjs` (8): the final workbook as the KPI file gives only the KPIs typed per person. `test/rules.cjs` and
`test/mci.test.cjs` give the month's-figure KPIs their figures as typed.

**Code.** `js/kpi.js` (`readDefs`, `defBand`, `defTarget`, `defPlan`, `defApply`; `score`: a month's-figure KPI takes only the
figure or a typed value), `js/extras.js` (`kpiOver` without the workbook; `teamUnder`, `teamPerf`), `js/rules.js` (the KPIs file in
the scorecards drawer), `js/ui3.js` (the drawer's button and handlers, Import's routing, the KPI file card, the month's-figure lines,
who has no scorecard), `js/recog_core.js` and `js/recog.js` (the KPIs file recognised and routed), `js/checks.js`.

## After the six phases · the month's figures from the uploads, DRC-CSAT per agent (9 December 2026)

Decided on 9 December: the Champions' DRC-CSAT ranks 85% and up as 5 (as Cadence does: the KPIs file's 4.5 stays unticked), and the
Digital Experience Champion's base is 1,600 SR (as Cadence pays: the KPIs file's 1,000 stays unticked). From November, DRC-CSAT is
each agent's own; FRiENDi's is not counted yet, except for the FRiENDi agents who took Virgin's Urdu calls (they are in the CSAT
results). And nobody is to type the month's figures: Cadence writes them from the month's uploads; only the quality sheet is
added by hand.

**The month's figures, worked out** (`autoFigs`). Each one comes from an upload Cadence already takes, as the incentive workbook's
brand table had it: **Resources Adherence** of each brand is the average Genesys adherence of that brand's CC agents (checked on
October: the workbook's figures are these averages, rounded); the **Digital manager's Utilization** is the SM team's average Genesys
adherence (the workbook's SM Utilization); each brand's **AHT** (Virgin and FRiENDi, as the workbook averages it) and **Service Level**
(Virgin, FRiENDi and FRiENDi Pay) come from the brands' history of the Daily run: the month's row when the history has one, else the
average of the month's days, as the brand emails count a month; **Floor QoS / Empowerment**, the **Complaints** and the **Digital
team's resolution times**, and any other figure written there, come from the **Month figures table of the quality sheet**, which wins
over the others. A figure typed in Review › KPI results › Month figures still wins over all of them. The box shows each worked-out
figure in grey with where it came from (on hover); the "All brands" column shows the brands' average a card of all brands takes.
Checks, the box, a person's KPI card and Import's checklist now say "not found" for a figure no upload has.

**The quality sheet's Month figures table** (`Kpi.readFigs`). The Final EVAL template Cadence gives the quality team has a new
sheet, Month figures: a row per figure (Floor Quality of Service / Empowerment, the floor's DRC-CSAT, Complaints Resolution Time,
Digital Team Resolution Time in minutes) and a column per brand. Dropped with the EVAL, or alone on the Quality page (or chosen for
Quality on Recognise files), its figures are kept with the month's quality record (`quality/<month>.figs`) and the Quality page
says what it read. The incentive workbook's own brand table (the brand in the label, the value after the target) is read the same
way, so the October figures need no typing either. A person's row of an EVAL sheet is never read as a figure.

**DRC-CSAT per agent** (`csatFor`). With the month's CSAT results in: a Champion's own score counts; a FRiENDi or FRiENDi Pay
Champion the file does not have is N/A, not counted yet (N/A counts as ranking 5, as the incentive files always did; How it is counted
can leave it out instead); a Virgin Champion it does not have takes the month's score typed on Quality, else has none. On the other
cards with DRC-CSAT (the Complaint team, the Quality and Digital people, the managers: the floor's figure) it is the score typed on
Quality, else the quality sheet's figure (their brand's on a card of the person's brand), else the CSAT file's overall weighted by
responses. A month with no CSAT file keeps one score for everyone, as October.

**Proof.** `test/figs.test.cjs` (4 checks, new, in `npm test`): the table with a column per brand (minutes, times, percentages
typed as text), the workbook's brand table (targets, averages, team rows and a Floor Empowerment row left aside), an EVAL sheet never
read as figures, a real workbook. `test/figauto.cjs` (16 checks, new): November built from made-up exports with a made-up Daily run
history and quality sheet: a leader's AHT and Service Level from the Daily run, Resources Adherence and the Digital manager's
Utilization from Genesys, the box in grey with where from, a typed figure winning, the quality sheet's Floor QoS (by brand) and
resolution times, and DRC-CSAT: own, FRiENDi N/A, Virgin with and without the typed score, a floor card on the file's overall.
`test/figwarn.cjs` (13) says "not found".

**Code.** `js/kpi.js` (`readFigs`, `figOf`, `figBrand`), `js/extras.js` (`figPeople`, `autoFigs`, `figRow`, `figValue`, `csatOverall`,
`csatFor`), `js/quality.js` (the EVAL's table kept with the month, `tryFigsFile`, the template's sheet, the Quality page's line, the
quality export's DRC-CSAT), `js/ui3.js` (the Month figures box, the words), `js/checks.js`, `js/recog.js`, `js/wfmx.js`,
`js/ui6/76_ux.css` (a worked-out figure in grey).

## After the six phases · Tele Sales adherence from the fingerprint report (9 December 2026)

Asked on 9 December: the Tele Sales cards showed "Missing: Adherence (days under 95%)", so their final % left that KPI out. Tele
Sales and the Digital Experience Champions take no Genesys calls; their manager counts their adherence from the fingerprint report,
and now Cadence does too, from the same report the SM team's late minutes come from.

**The count** (`fpAdh`). For a person on the Tele Sales or Digital Experience team, each day of the month's fingerprint report is
the time from the day's first punch to its last against an 8-hour day, never over 100% (a break punched in between changes
nothing). As with Genesys's days: a day under the NA cut-off (Settings, 50%), such as a punch alone when the other was forgotten, is
NA and not counted, and the days under the adherence target (95%) are the scorecard's "Adherence (days under 95%)". The supervisor's
corrections count: an exception's minutes (or its whole day) count as worked, and a day corrected to a leave, OFF or Absent is not a
working day. On these two teams the fingerprint report comes before Genesys; a person with no punch in the month keeps Genesys's days,
if any. Nobody else is touched (the other teams' punches are not regular enough to count this way).

**Where it shows.** The person's KPI card has a line under it: the days counted, the days under 95% with their percentages, the NA
days. With no punch, it says why the KPI is missing (no report for the month, or none of their punches in it). The person page's
Daily adherence is the fingerprint strip, each day's first and last punch on hover, and its tiles read the fingerprint average and
days counted. The one-to-one forms list the days under 95%. The month's rows keep the days under and the days counted (marked as
the fingerprint's), so the saved month, the agent's page and the team pages show them, and How this was counted says "(the
fingerprint report)". The incentive data workbook's Adherence tabs stay Genesys's.

**Proof.** `test/fpadh.cjs` (17 checks, new): a made-up November with a made-up fingerprint report: a Tele Sales agent's days (100%,
93.75% under, a punch alone and a 3 h 56 day NA, a break punched), ranked on the Tele Sales card; the card's line, the strip and its
tiles; a 30-minute exception and an AL correction counted again; a Tele Sales agent on the attendance sheet with no punch (the card
says why); a Digital Experience Champion; a Tele Sales agent in Genesys too (the fingerprint's days count); a CC agent untouched; the
month's rows; the incentive data workbook unchanged.

**Code.** `js/extras.js` (`punchIndex` keeps each day's first and last punch, `fpAdh`, `adhUnderOf`, `scoreLive`), `js/ui3.js`
(`computeKpi`, the card's lines, the strip, the tiles, the forms), `js/portal.js` (`addModelFp`), `js/rules.js` (How this was
counted), `js/kpi.js` (the source's words).

## After the six phases · late sign-ons as the WFM team counts them (10 December 2026)

Asked on 9 and 10 December: a CC agent's Tardiness was 0 in Cadence where the October workbook has the late minutes the WFM team
typed, so the final % and the amount were too high. Settled with the senior manager: a CC agent's Tardiness is the Genesys late
sign-ons, added up over the calendar month, every minute counted.

**How the WFM team counts a day** (read off October's Virgin attendance sheet and its Login Check tab, and checked day by day): the
whole minutes, rounded, from the shift's scheduled start to the first login; up to 2 minutes late is on time (until 21 December
2026, when the grace went: every minute counts since; see below) (Attend); an exception
that opens the shift in the Genesys schedule (Tardy - PC Loading, Tardy - PC Shortage, Excuse, Exceptions) takes its minutes off, an
Excuse up to 180 minutes a day; whatever is left over the 2 minutes counts in full (a login 17 minutes late with a 10-minute
exception is 7). A mid-shift exception does not cover a late start.

**Cadence counts the same** (`Core.computeDayReview`: `start0`, `excAt`; `Core.judgeDay` with `lateGrace`): the attendance it works
out from the Schedule and the Agent Status Timeline, for everyone on no supervisor's sheet, takes the late minutes this way. A
supervisor's sheet with the minutes typed on its days is read as before (the sheet wins), so October's Virgin sheet gives its
Tardiness as the workbook has it. The daily review (Shifts and exceptions) keeps its own count: every minute late, an exception day
excused.

**Checked on October** (the real files, kept out of the repository): with the schedule export and each day's first login, the rule
gives the Virgin sheet's typed minutes on 323 of the 327 days with a login (the old count: 302); on the other 4 the Genesys schedule
has an exception at the shift's start that the sheet did not take, most likely entered after the sheet was made. Also checked, no
change: the adherence is the workbook's rule (the average of the days from 50%); the AHT is the export's seconds; nobody under an 80%
final is paid, as the workbook's pay lists do.

**The CT team's adherence days.** The CT team takes no Genesys adherence (Settings: 100% in the incentive file's Adherence tab), so
its "Adherence (days under 95%)" is 0 days, as the October workbook ranks it, instead of missing (`adhUnderOf`, `scoreLive`;
`test/fpadh.cjs` checks a made-up CT agent).

**October rebuilt** (the real files, kept out of the repository) on the roster export: with the managers' scorecards set on the
roster (the role cards: OP for a leader in the Management team, OP-DIG, WF-MGR, QA-MGR, DE-MGR, CT-SGM, CT-SPV, CT-CCM, and DE for
the Digital Experience champion), every WF, Quality and Complaint Team person, the Digital Experience manager and three of the OP
leaders rank and earn as the workbook does. What still differs needs data or a decision: the CC agents on no attendance sheet (the
Agent Status Timeline), Tele Sales' adherence days (October's Tele Sales fingerprint report), a leader with no one under them on the
roster (Team Performance), two leaders with no October attendance, and the ranks and minutes typed by hand in the workbook.

**An SM supervisor's sheet with late minutes typed keeps them.** On 8 December the SM agents' late minutes were taken from the
fingerprint report even on a supervisor's sheet, because that month's sheet had no minutes. October's SM sheet does have them, and
they are the workbook's Tardiness for 11 of its 12 agents, while the punches, judged against a shift Cadence has to guess for agents
missing from the Genesys schedule (06:00 or 14:00), give other numbers for three of them. So a sheet with late minutes typed for
anyone is the supervisor's own count: it keeps its minutes and the punches are not counted for the people on it; a sheet with no
minutes typed (only Attend, leaves and days off) still takes the late minutes from the punches (`withGenesys`; the attendance card
says how many). `test/punchshift.cjs` checks both sheets (13 checks).

**A punch judges the day only for the SM team.** The building's whole fingerprint report (October's has 101 people) has the CC agents
too; a CC agent in the Genesys schedule is counted from Genesys, punches or not: their late minutes are their Genesys sign-on's, as
the WFM team's sheet counts them (on the October days a CC agent's punch and sign-on disagree, the sheet follows the sign-on, and a
punch with no sign-on is Absent or a leave on the sheet). Only the SM team's days are judged by their punches. Someone with no Genesys
schedule and on no sheet still has the days they punched (an OP leader, say). `test/punchshift.cjs` checks a CC agent's late punch;
`test/monthups.cjs` and `test/csatpunch.cjs` put their fingerprint person on the SM team.

**October rebuilt again** with every sheet the senior manager sent (the Virgin teams', FRiENDi's Smart-Link sheet with its Tardy
column, SM, QA, Management, Tele Sales, the CT file), the complete timeline, the building's fingerprint report and the roster with the
managers' scorecards: 77 of the workbook's 93 people rank and are paid as the workbook pays them. The others are the decisions and
the hand-typed numbers listed in the open points.

The October Agent Status Timeline must include the inactive agents: one exported after an agent was deactivated leaves them out, and
their days then show no sign-on. With the complete export, Cadence's first sign-on is the WFM team's first login on 292 of the 297
Virgin days in its Login Check, to the second.

**Proof.** `test/lategrace.test.cjs` (5 checks, new, in `npm test`): a made-up agent's days: 2 minutes late on time, 3 counted, an
exception at the start taking its minutes off (and covering a smaller lateness), the Exceptions activity, a mid-shift Excuse not
covering, an Excuse counted up to 180, 180 late with nothing to cover it Absent, and the daily review's count unchanged.

**Code.** `js/core.js` (`DR_EXC_START`, `EXCUSE_MAX`, `computeDayReview`, `judgeDay`), `js/extras.js` (`LATE_GRACE`, `autoAttendance`).

## After the six phases · the IVR scorecard from 8 AM to 12 AM (10 December 2026)

Asked on 10 December: the IVR scorecard counts the IVR from 8 AM to 12 AM (midnight). A call into the IVR before 8 AM, by its Date in
the Interactions export of the IVR's flow, is left out of every number: the calls, the deflection, the transfers to an agent, and
the day the IVR's daily record keeps (`Engine.ivrInHours`, `ivrInteractions`). The Flow Outcome, Flow Milestone and Data Actions
exports are cut the same way when they are exported by interval (an hour, half an hour); one row for the whole day stays as it is,
since it cannot be cut. The card says the hours ("8 AM to 12 AM") where it said "24 hours", and the workbook's definitions say it.
Days kept in the daily record before 10 December keep their numbers until their Interactions export is dropped again.

**Proof.** `test/rb158.cjs`: five calls at 12:01 AM, 7:59 AM, 8:00 AM, 1:30 PM and 11:59 PM count 3; an hourly outcome export counts
from its 8 AM hour; a whole day's row is as it is; the card's words.

**Code.** `dt/engine.js` (`IVR_FROM_HOUR`, `IVR_HOURS`, `ivrInHours`, `ivrInteractions`, `dataActionErrors`, `ivrSummary`),
`js/rbx.js` (the card's hours), `js/ivrbook.js` (the workbook's definition).

## After the six phases · the corrections file: a month's data typed in one go (13 December 2026)

Asked on 13 December: October's results must pay every agent what the final incentive workbook pays, **without changing Cadence's
rules** (the months in the job before the incentive and the attitude critical error stay as they are): only the data. The data that
differs are entries Cadence already takes one at a time on its screens: a value typed by hand for one person (Review › KPI results),
the senior manager's Eligible decision (Results › Every agent) and, on a final month, the senior manager's Final % and Earned SR. The
corrections file takes many of them at once.

**The file.** Any workbook with a sheet called **Cadence corrections**: a title naming the month ("Cadence corrections · October 2026")
above a header of **National ID, Name, What, Value, Why**. Each line is one entry:

| What | Value | Made as | Who may |
|---|---|---|---|
| a KPI's name on the person's scorecard (Tardiness, Adherence, Team Performance, Adherence (days under 95%)…) | as typed on the screen: 0, 94.35%, 89%, NA | a value typed by hand: it wins over every other source, and "How this was counted" says "(typed by hand)" | WFM, the senior manager, an admin or an analyst |
| Eligible | Yes or No | the senior manager's decision on the month's results | the senior manager or an admin |
| Final %, Earned SR | 95% (or 95, or 0.95), 952 | the senior manager's change of a final month (the Earned SR in whole SR, as on Results) | the senior manager, once the month is final |

The person is found by National ID, else by name. Import recognises the file by its sheet (Recognise a file places it too, for the
senior manager, who has no Import). One Undo takes the whole file back. A line Cadence has already ("already in") changes nothing, so
the same file can be dropped again: once the month is final, only its Eligible, Final % and Earned SR lines are new (a value typed
by hand no longer changes a final month, and says so). A line that cannot be made is not made, and Import's log names it with why:
not on the roster, not in the month's results, a KPI that is not on the person's scorecard, a value that is not one, or not the
person's to make.

**October 2026.** The October file (kept out of the repository) holds the workbook's late minutes and adherence for every CC and SM
agent, the Team Performance of the leaders, the Tele Sales days under 95%, eleven Eligible decisions (four the workbook pays whom the
rules hold back; seven it does not pay: on no pay list or not in the workbook) and one Final % and Earned SR. Imported into October
counted from its uploads (with the leaders' scorecards on the roster), every agent is paid what the workbook pays; one agent has
another National ID in the workbook than on the roster, for the same amount.

**Proof.** `test/corrfile.cjs`: the file recognised as corrections; the admin's drop types Tardiness 0 for an agent the tool counted 31
late minutes (92% → 100%, "(typed by hand)"), Eligible Yes pays an agent the months in the job hold back (the rule stays 6 months),
Eligible No pays one nothing, a Final % waits for the final month; four lines not made, named in Import's log; Undo, Redo, the same
file again ("4 lines already in"); an analyst's drop types the values only; the senior manager, on a final month, through Recognise a
file: the two Final % lines are new, "95%" and "0.9" typed as text both read as percentages (the check-up of 14 December found the
text "0.9" read as 0.9% instead of 90%: a fraction is now read the same whether the cell holds a number or text).

**Code.** `js/portal.js` (`corrRead`, `corrApply`, `tryCorrFile`), `js/recog_core.js` (the kind `corrections`), `js/recog.js` (its
route), `js/ui3.js` (Import: a drop of corrections only keeps their own message, with its Undo).

## After the six phases · managers over supervisors, and the org as a Teams Distribution (13 December 2026)

Asked on 13 December, with the Member Care org chart and the Genesys work-plan rotations: each manager and supervisor has their own
interface handling their agents. Cadence already gives each role its own pages, and a supervisor's account (the Supervisor role,
linked to their name on the roster) has the people the roster's **Supervisor** column puts under them. What was missing was the level
above: a manager whose people are supervisors saw those supervisors only, not the agents under them. The user chose (asked first):

| Question | Answer |
|---|---|
| A manager over supervisors: what does their Team page hold? | Everyone under them, each with their supervisor, and they can act on them like their own team |
| A senior leader who is not on the roster | The senior manager's role (every team); the roster and the incentive sheet do not change |
| A brand's agents to split between two supervisors, with no list | An even split by name for now (the first half to one, the second to the other), moved later in the roster |
| A supervisor named without agents | No agents |

**Everyone under them.** On the roster's Supervisor column a person is under a supervisor when the supervisor leads them, or leads
someone who leads them, and so on (the same tree Team Performance averages, `teamUnder`). A supervisor's account now has everyone
under them: the Team page, the agent's panel, search, the objections, the attendance corrections and templates, and the agents
waiting for approval. A manager's Team page says so under its heading, shows each agent's supervisor under their name, and has a
**Supervisor** filter: everyone under them, the people they lead themselves, or one supervisor's team (the tiles and every tab follow
it, with a chip to clear it). The senior manager, the WFM team and the admin picking that manager on the Team page see the same
department, and the picker counts the active people under each supervisor. The other Supervisor filters (Results, the WFM team's
Agents table) and a search for a supervisor's team take everyone under them the same way (checked on 14 December: before, they kept
the people the supervisor leads themselves while the lists counted everyone under them); the By supervisor tables still list each
agent once, under their own supervisor.

**What stays with the people they lead.** A manager can answer an objection, correct an attendance day or approve an account anywhere
under them, but their to-dos stay theirs: Finish my team, the one-to-ones due on My work and the month strip count the people they lead
themselves, and the reminders for an objection go to the agent's own supervisor. The senior manager's boards (one-to-ones by
supervisor, objections by team) still count each agent once, under their own supervisor. A supervisor of agents only sees what they
saw before: no filter and no supervisor line.

**The org as one file.** The Teams Distribution (Import, or Teams Distribution on the roster) takes a workbook or a paste with **Name**
and **Supervisor** columns, shows who moves first and changes the Supervisor column only. Two fixes came with it: the changes now come
back with **one Undo** (and Redo), and a table pasted from Excel is read (its tabs were turned into spaces before they were looked
for, so a pasted table found no rows). The org's file (kept out of the repository) has a row for everyone with a supervisor on the
roster: the managers' people, the complaint supervisor's agents, the Digital Manager's SM agents, Tele Sales, Quality, the three
Virgin CC rotation groups each under its supervisor, and FRiENDi CC split by name between two supervisors. On the real roster it is
recognised as the Teams Distribution, every person and every supervisor in it is found, and only the Supervisor column changes.

**October stays paid the same.** Team Performance averages the people under a leader, so new teams can move it. October counted again
with the new teams and the corrections file: only the two complaint leaders' Team Performance moves, and to the values the workbook
itself has for them; every paid amount is the same as before (the same check as the corrections file: every agent paid what the
workbook pays, one agent with another National ID in the workbook for the same amount). A final month never moves: its rows are kept.

**Proof.** `test/managers.cjs` (made-up people): a manager over two supervisors has the 44 people under them (16 they lead, two teams
of 14), each row with its supervisor, the filter to one team (14) or to their own people (16) and back; Finish my team counts their
16; they open the panel of, and correct a day for, an agent in a supervisor's team, can answer that agent's objection (which stays the
supervisor's to-do) and see that agent's account waiting; a supervisor beside them can do none of it; a supervisor of agents sees
their 14 as before; the senior manager picking the manager sees the 44 (the picker says 43 active), and Results, the Agents table and
a search for the manager's team hold the two supervisors' teams too; a pasted Teams Distribution changes one supervisor, with Undo
and Redo.

**Code.** `js/extras.js` (`teamAll`, `isUnder`, `spvsUnder`; `supervisors` counts everyone under; the attendance correction; the
distribution's changes for Undo; the paste keeps its tabs), `js/portal.js` (`myTeam`, the Team page's people, the agent's panel),
`js/team.js` (the manager's Team page, the waiting accounts), `js/objections.js` (`objInCare` to act, `objIsMine` for the to-dos),
`js/auth.js` (approving and the accounts waiting), `js/attui.js` (the attendance templates), `js/find.js` (search), `js/today.js` (the
to-dos), `js/ui3.js` (the distribution's Undo).

## After the six phases · Instagram on the Virgin email (14 December 2026)

Asked on 14 December, with a picture of the Virgin email's Inbound Non-Voice section: add Instagram, for Virgin. The section's tables,
its MTD row and its "to date" band are built from the brand's channels, so Instagram is one more of them:

- **Where the number comes from.** The day's social/email export (Queue Name, Offer, Answer, ASA): the Answer of the queues named
  Instagram ("Virgin Instagram" and "Virgin Instagram Direct" in Virgin's export), or IG as a word on its own ("Virgin_IG"), as
  Facebook, Twitter and WhatsApp are found by their names. The export comes as "Virgin SM" or "Queue Performance Summary": the same
  columns, read the same way (it is recognised by its columns and its queues, not its name), each on the day of its interval.
- **The ASA leaves Instagram out.** Instagram's queues answer messages hours or days later (their ASA runs to days in December's
  exports, with more answered than offered), and Genesys's total row has them in it: averaged in, the day's ASA became a day. Their
  ASA is never counted; with them in the export, the total row's ASA is worked out again from the other queues as Genesys works it out
  (their time to answer over their answered), which is the total the export had before Instagram was in it. December's exports give
  the ASA the email already had for those days, to the second. Every ASA rule (all rows, Facebook only, total, weighted) leaves them
  out; an export with no Instagram queue is counted exactly as before.
- **Where it shows.** An **IG** column after WA in the monthly and daily tables, in the MTD row, and an Instagram line in the "to
  date" band (its total counts it). The line under the title spells the short names out: "FB Facebook · TW Twitter · WA WhatsApp ·
  IG Instagram, with average speed of answer." The Virgin email's own template had that line without IG: it now takes the report's
  line when it does not name every channel; FRiENDi's email and its line are as they were.
- **Before Instagram.** The months and days counted before it have no Instagram number: they show NA, as a month with no data does.
  A day of December counted again from its export (dropped again on the Daily run) gets its Instagram number.

**Proof.** `test/rbig.cjs` (made-up exports): the day's IG is the Answer of the Instagram queues (Instagram 11 and Instagram Direct
4: 15), a queue named IG alone is Instagram's too, Signature and Digital queues are not; the ASA leaves them out (82 s, as the same
export without them gives; on the build before, 25 hours); the columns Date, FB, TW, WA, IG, Email, ASA; November and 11 December NA,
12 December 11, MTD 11; the band's total counts it; the line under the title; the Virgin email's template with the IG column in both
tables (they still fit the email's width) and the new line; FRiENDi's email unchanged.

**Code.** `dt/engine.js` (the Instagram queues, and the ASA without them), `dt/build.js` (Virgin's channels, the short names spelt out on the line),
`dt/fill.js` (the template's line when it does not name every channel).

## After the six phases · the meeting of 14 December 2026: Team Performance, values by email, missing KPIs

The WFM analyst met the senior manager on 14 December (with the QA manager's October final results) and agreed four points:

| Agreed | In Cadence |
|---|---|
| Two leaders' Team Performance is a whole call center (one Virgin's, two others FRiENDi's) | Settings › Scorecards › People's own sources: **Team Performance from whole departments** |
| Two people's KPIs arrive by email (one person's Quality of Work and Adherence; another's Complaints Resolution Time and Staff Satisfaction) | the same section: **Values that come by email** |
| The WFM analyst is told whenever someone's KPI value is missing | My work (and the bell): two lines, below |
| Two agents' joining dates | data: their joining date on the roster (People), which the months-in-the-job rule reads |

**Team Performance from whole departments.** A leader in this list takes the average final % of everyone in the departments ticked
(brand · team: Virgin · CC; FRiENDi's call center is Friendi · CC and Friendi Pay · CC) instead of the people under them on the
roster's Supervisor column. Everyone else is as before. "How this was counted" names the departments.

**Values that come by email.** For a person in this list, the KPIs ticked take only the value typed by hand from the email (Review ›
KPI results, or the corrections file); no system's value counts for them (the fingerprint report's adherence days, the month's
figure, the quality EVAL). Until it is typed the KPI has no value ("comes by email: not typed yet"), and the final ranking uses the
others, as for any missing KPI.

Both lists belong to a set of rules, as an own base does: they apply to the months of that set, and only the senior manager or an
admin changes them (with Undo). To leave October as it was approved, start new rules from November and add the entries there.

**Missing KPI values, for the WFM analyst.** My work (on the first page and in the bell, which counts them) has, for the month being
built (else the month being closed): "Values that come by email, not typed yet" (each person and their KPIs) and "KPI values missing
for N people" (each KPI with who); a line goes when its values are typed. Both open Review › KPI results.

**Proof.** `test/psrc.cjs` (made-up people): new rules from September, a leader's Team Performance from Virgin · CC (September is the
average final % of every Virgin CC agent; July, under the rules before, keeps the people under them; "How this was counted" says so;
Undo and Redo); an agent's DRC-CSAT by email (no value though the month's CSAT is in, then typed: 88% ranks 5); My work's two lines,
the bell's count, the line leaving once typed, the way to Review › KPI results; the lists kept in rules/2026-09.

**Code.** `js/rules.js` (`tperfUnits`, `emailKpis`, `setSetSrc`, `pplSrcHtml`, the drawer's clicks; the lists copied into a new set),
`js/extras.js` (`teamPerfIds`, `teamPerf` with the month, `kpiOver` lists the KPIs by email), `js/kpi.js` (`score`: a KPI by email
takes only the typed value), `js/today.js` (`kpiGapsNow`, My work's lines, the way to KPI results), `js/ui3.js` (the drawer's section).

## After the six phases · the weekly deck in the team's template (14 December 2026)

The analyst sent the team's own deck, *Beyond One Member Care Review*, as the template for the Weekly Commercial Presentation.
WFM team › Weekly commercial now makes the deck in it; what each slide says is as before (the same numbers, tiles, tables and
outages), only how it looks changed.

| Slide | As the template has it |
|---|---|
| Cover | Navy (1E2761); the Beyond One mark with BEYOND ONE beside it; *Member Care Performance Review* in white Cambria 40 pt; the brands and *Weekly Commercial Presentation* in ice blue; a short rule; the date; the presenter and their job title at the foot; six pixel squares at the bottom right, 55% opaque |
| Virgin Mobile, FRiENDi Mobile, FRiENDi Pay | *Performance Insights* in navy Cambria 30 pt, the brand and channel in grey italics; Beyond One's logo at the top left, the brand's at the top right with the presentation and its date under it; the month's service level in a rounded box of the brand's colour with a soft shadow; three figures on pale tiles (F4F6FB) in Cambria in the brand's colour; the daily and monthly trends as framed charts (grey columns of calls presented, the brand's of calls handled, the service level as a navy line with its values, on an axis from 0: 0–120% for the days, 0–100% for the months); the top call reasons and complaint drivers in tables with a navy heading and banded rows; "Beyond One \| Member Care" and the number at the foot |
| Colours | Virgin D0021B (columns C00000), FRiENDi 119DA4 (columns 009999), FRiENDi Pay C8860D (columns 0F9ED5; its monthly trend has a green line and the calls handled labelled), Postpaid 3A5A8C (columns 0070C0) |
| Postpaid | *Postpaid Insights*, no brand logo, the daily trend across the slide, the top 5 call reasons and tickets (Ticket Type) side by side |
| Outages | The date alone at the top right; *Outages Insights* 28 pt; the count in a navy box; the list under a dark navy (002060) heading, a row 0.2 in high (17 a slide, then a second slide) |
| Thank You | Navy, the mark, *Thank You* in Cambria 44 pt, the squares at the top left (running off the slide) and the bottom right, the presenter, job title and company at the foot |

**The logos.** At first the brand logos at the top right were Cadence's official ones (assets/brand), since nothing from an
uploaded file goes into the code unless asked; the analyst then asked for the template's own. Its three brand logos (on white) and
its Beyond One mark are now built in (`assets/template`, saved again with their pixels only; `js/tpllogos.js`, made by
`python3 js/make_tpl_logos.py`), each brand's at the template's place and size (Virgin 0.40 in square, FRiENDi mobile 0.89 in and
FRiENDi pay 0.80 in wide, all 0.40 in high, flush with the right edge at 12.85 in). The template's stacked Beyond One logo is the
one already built in (the same picture); at the top left it is the moving one. As in the template, the monthly trend runs over the
left half of the foot on the brands' slides. The Performance Review deck keeps the official logos.

**The Performance Review deck** (prdeck.js) reuses the brands' slides of the house look and keeps that look (its slides and
charts are byte for byte as before).

**Proof.** `test/weekly.test.cjs` (made-up numbers): the title's font, size, colour and place; the service level's rounded box with
its shadow in each brand's colour; the tiles, the top right, the foot; the tables' navy heading and banded rows; the outages'
heading; the navy cover and last slide with their squares, no CONFIDENTIAL; the charts' colours and axes; FRiENDi Pay's monthly
trend; Postpaid without a brand logo (these checks fail on the house look); the template's own logos, byte for byte, each
brand's where the template places it (this check fails with the official logos). The deck passes the PowerPoint schema checks; drawn
with LibreOffice it matches the template slide by slide, the logos included.

## After the six phases · the deduction period read whole, Tardy over its own days (15 December 2026)

The analyst sent a month's MC Monthly Deduction with the sheets and exports behind it: days of the month before were empty in
both sheets and Tardy did not match the team's sheets. Checked with the tool's own reader (privately; nothing from the files is in
the code or the docs), three causes:

| Cause | What it did | Now |
|---|---|---|
| The box read only the month's first days | The month before's days of the period came only from that month as saved in the tool; a month saved with a short Schedule, or with a team's sheet not complete yet, left them empty, though the files dropped in the box had them | The box reads every day of the period the dropped files have: the supervisors' sheets (a sheet of the whole period, each month's tab), the Schedule and the Agent Status Timeline for both months. What is dropped wins over the month in the tool, the corrections for those days on top (a final month's: the deduction's own); kept in `dednext/<month>` with the month before's part (`tail`, version 2) |
| A sheet of the whole period counted twice | Its Tardy column (the whole period) was taken as the month's first days, and the month before's minutes were added again from the tool | A sheet's Tardy column is the sum of its day cells (=SUM over its days): each part of the period counts the late minutes on its own days, so a sheet of the whole period is split at the month and counts once |
| The month before less what its deduction counted | The month before's Tardy column less its own box: minutes of its first days typed after its deduction was made were counted in the next one | When a month's day cells add up to its Tardy, the period's days only; a month whose late minutes are only in its Tardy column keeps the old rule (less what its own deduction counted of its first days) |

What the files do not cover is said, not guessed: the box says which days of the period the dropped Schedule and Timeline do not
reach, and the page lists the days attended in the deduction's scope with no Sched. (no minutes, so no deduction those days) and
the days filled for others but not for someone. A day the dropped Timeline does not reach has no Actual and no Diff (not an Actual
of 0, which would read as a day with nothing to deduct), unless the month in the tool has it. A box filled before this version says
to drop the files again.

**The same day, after the analyst's answers.** The Schedule of a period often comes as two exports (one for each part): the box took
only the last file dropped, so half the period had no Sched. Several Schedules or Timelines now count as one, each day from the
newest file that has it (two halves join, a shift over midnight too, and a file dropped again or corrected never counts twice). And
the Management Group has no attendance sheet: **Settings › Deduction: no attendance sheet** (MG by default; WF, the Workforce team, too from 16 December) lists those teams'
people every month, sheet or not, with every day of the period Attend Sunday to Thursday and OFF Friday and Saturday, the
corrections made for them on top (a leave typed in Corrections after the review counts), Tardy only from a correction. The day
check (days filled for others but not for someone) leaves the rule's days out. `test/dedtail.cjs` drops the Schedule as two files
and has an MG person with no sheet (and a correction for her); both checks fail on the code before.

**Proof.** `test/dedtail.cjs` (made-up people, December's period 13 Nov – 12 Dec): before anything is dropped, Tardy over the
month before's days only (5, not the month's 17) and the page's two lists; then a sheet of the whole period, a sheet of the first
days, another team's two monthly tabs and a Schedule and Timeline of the whole period: the month before's days filled from them,
minutes for days the month in the tool lacked (a Diff of 10), Tardy 8 and 7 (20 and 9 before), the lists gone; then a Schedule of
the last days only: the box and the page say which days are missing. It fails on the code before. `test/dedcycle.cjs` passes
unchanged.

**Code.** `js/dedcycle.js`: `dnRead` (both months, what the exports reach), `dnTardyOf`, `dedTailData`, `dedSegTardy`,
`dedSegPeople` (each month's late minutes by day), `dedPeriodMail` and `dedPeriodWarns` (the two lists), the box's lines.

## After the six phases · supervisors and managers correct their own people after the review (16 December 2026)

Asked for by the analyst: after the deduction email for review, the supervisors and managers email their corrections to the WFM
team, who type them into **Corrections after the review**. Now the same box is on their own **Team** page, so they write them
there. Typing only (no file, no sheet, nothing dropped), and the directions for writing a correction in a note that comes after
the mouse rests on the box for 1.5 seconds.

| | What the box does |
|---|---|
| When | From the email for review (marked sent: its review version is kept, `snaps/ded-<month>`, now read live on a supervisor's page) to the final deduction email (marked sent, or its month-close step ticked by hand): then the box goes |
| Who | A supervisor, or a manager over supervisors, linked to their name, with at least one of their people on the review (matched by National ID or name); nobody else has the box |
| What is typed | The WFM team's reader (`UpdParse`): *set Nawaf as absent on 14 Oct*, *Sara K. SL 16-18 Oct*, *Omar late 20 min on 8 Nov*, *Nawaf PC loading 5 min on 10 Nov*, *clear Nawaf 14 Oct*; Read (or Ctrl+Enter) shows each day, now → new |
| What can be applied | Only their own people (a manager's: everyone under them), only the review's period; another name says nobody under them is called that, a day outside the period is shown and not ticked |
| The note | After 1.5 seconds with the mouse on the box (or the keyboard in its text box): how to write a correction, with the period's own days, above the text box at its far end so the title, the period and the line under it stay in sight; it stays on the box and on the note, goes when the mouse leaves, and Escape puts it away. A screen reader hears the same words as the text box's description |
| Apply | The same records as the WFM team's box, marked `src: 'update'` with who and when: the month's attendance corrections, or the deduction's own (`dedfix/<month>`) for a final month's days. The final email, its list of what changed, its workbook and the WFM team's box have them at once; Undo; their list has Remove for their own corrections only |

**The decision of 16 December 2026 (a permission).** A supervisor or a manager may apply corrections after the review for their
own people, for the review's period, until the final deduction email. For a month not yet final this is the record they could
already write from the Attendance tab; for a final month's days it is the deduction's own correction, which only the WFM team
wrote before. Nothing else changes: the same record kinds, counted the same way. The WFM team's list of what was applied is now
called *Applied after the review for …* (it was *Applied from here*), since it holds the supervisors' corrections too, each with
who made it; the WFM team can still remove any of them.

**Proof.** `test/spvupd.cjs` (made-up people, the period 13 Oct – 12 Nov, a manager over another supervisor): no box before the
review; typing only; the note not at 1.1 seconds and there at 1.5, above the text box, staying on the title and the note, gone when
the mouse leaves and with Escape, from the keyboard too, and the text box's description in the browser's accessibility tree; the
two Rakans to choose from, a day unticked, a day outside the period, another supervisor's person; Apply, the month's row, Undo,
Remove of their own only (the WFM team's correction stays); October final: the deduction's own; the WFM team's box and the email
follow; no box once the final is made; what is typed shown as text; a supervisor under the manager, one with nobody on the review,
the WFM manager and the admin's View as (nothing applied). `test/attupd.cjs` passes with the list's new name.

**Code.** `js/spvupd.js` (the box, the note), `js/team.js` (above the Team page), `js/ui3_body.html`, `js/ui6/83_upd.css`,
`js/attupd.js` (the list's name).

**Fixed in the checkup of 16 December 2026: a day's Now in both boxes is the deduction's.** Since 15 December the deduction reads the
month before's days of the period from the sheets dropped on the email page too, and they win over that month in the tool. The
two corrections boxes (the WFM team's and this one) still read that month in the tool for those days: where a dropped sheet had,
say, Absent and the month in the tool Attend, a correction *attend* was taken for one already made, hidden and never applied.
Both boxes now take those days as the deduction does (`dnNow`, with the period: the dropped day with its correction, the
deduction's own once that month is final). `test/dedtail.cjs`: the dropped days' Now in both boxes; *attend on 24 Nov* over a
sheet's Absent where the month in the tool has Attend, ticked, and once applied, in the workbook; taken back after. Those checks
failed before the fix.

## After the six phases · the reporting line, enforced (16 December 2026)

Asked for by the analyst, with the corrections box: a supervisor sees and changes only the agents assigned to them, a manager only
the agents of their own teams, and neither edits, changes or manages an agent assigned to another supervisor or manager; the tool
enforces it by itself.

| | What it does |
|---|---|
| The rule | `inMyLine` (`js/portal.js`): for a supervisor's account linked to a name on the roster, the people under that name on the roster's Supervisor column (a manager: their supervisors and their teams too), never themselves; for an account not linked to a name, the teams the admin gave it (as its Team page has always listed). Every other role: as before |
| Where a supervisor sees | The Team page and its two exports (no other export runs for them), an agent's page (*Not in your team.*), the hover card, search, the attendance templates |
| Where a supervisor acts | Forms (open, save, the form switch, send the final, arrange one or several one-to-ones, email the PDF, Undo and Redo), attendance days, the corrections after the review, questions (answer, correct, and the to-do list), an agent's own page shared, an agent's account approved or turned off |
| The write itself | `queueWrite` asks `lineRefusal` before every write, and so do this browser's store (`localDb`) and the shared folder's (`FolderStore`, before any key is asked for). A supervisor's write of a record that is one person's (`att/<month>/edits/<person>`, `dedfix/<month>/edits/<person>`, `forms/<kind>_<month>_<person>`, `final/<month>/forms/…`, `agent/<person>/…`, `leaves/<person>`) for someone outside their line is refused and not kept to try again, and so is any `roster/` record (who leads whom) and another supervisor's `spvdone/<month>_<supervisor>`: *Not saved: Hala E. is not in your team.*, with a line in the browser's console for each |

**The decision of 16 December 2026 (a permission, the second).** The reporting line is the boundary of everything a supervisor's or
a manager's account sees and changes about an agent. Most places already kept to it (the Team page, attendance days, the
corrections box, approving an agent's account); now every place does, and the write queue and the data stores refuse what falls
outside it, whatever asks for it (a page, Undo, the console). Narrowed from before: nothing stopped a form from being opened, saved
or arranged for any agent (the page offered only a supervisor's own); an agent's page opened for someone in the teams an older
account had been given beside the people under it; the supervisor an agent had when they asked a question could still answer it
after the agent moved to another team or lost their supervisor on the roster; nothing stopped a supervisor from turning off an
account waiting for approval that named another supervisor (the page listed only their own); and a supervisor with nobody under
them on the roster was offered every department's attendance template, with the people and their National IDs (now the WFM team
links their agents to them on People, or sends them their department's template). The WFM team, the senior manager, the quality
team, the admin and the agents keep their rules; no record kind and no calculation changes. The check is the tool's: in the shared
folder every staff account holds the team's data key (`js/store.js`), so it binds everything done in Cadence, not a program
written to change the folder's files by other means.

**Proof.** `test/teamline.cjs` (made-up people: a manager over a supervisor, a supervisor beside them, one with nobody under him on
the roster, an account not linked to a name, the WFM analyst): the supervisor's own people in (two departments), their manager's
own agent, another supervisor's, their manager and themselves out; their Team page lists their people only; another team's
agent's page says *Not in your team*; a form for them does not open, and one switched to them as from the console is not saved,
with the message; no one-to-one arranged, no attendance day, no agent's page shared, no question answered for them (nor for an agent
who moved or has no supervisor any more), while their own agent's form, attendance day and page are saved; 11 records refused by the write queue
(9 of people outside the line, a roster record, another supervisor's Finish my team), their own people's and records of no one
person saved, and the refused ones not in the store; both data stores refusing by themselves (the shared folder's in the
browser's private folder, before any key); the templates: their own part only, the manager's supervisor's part, none for a team
all from Genesys, none (where every department's was offered) for the supervisor with nobody under him, and no template bar; the
manager saving a form and a day for an agent of their supervisor, not for another manager's team; the account not linked to a
name: the CT team the admin gave it; the WFM analyst: anyone and the roster, as before; no page errors. Every other suite passes as
before (`test/managers.cjs`, `test/spvupd.cjs`, `test/viewas.cjs`, `test/spvagent.cjs` among them).

**Code.** `js/portal.js` (`inMyLine`, `lineWhy`, `pathPerson`, `lineRefusal`, `lineRefused`; the agent's page, the hover card,
arranging, the exports), `js/ui3.js` (`queueWrite`, `localDb`, the forms), `js/store.js` (the shared folder's store),
`js/objections.js`, `js/extras.js` (`publishAgent`), `js/team.js` (emailing a form), `js/auth.js` (turning an account off),
`js/attui.js` (the templates).

## After the six phases · the WFM Daily Review's draft carries the day's exports (16 December 2026)

Asked for by the analyst: the daily email *Daily WFM & Performance Review for <day>* goes out with the day's exports attached (ten
files: the four brands' calls exports, the Interactions, the agent status and performance summaries, the three HistoricalAdherence
exports); the draft Cadence makes now carries them.

| | What the draft carries |
|---|---|
| Which files | Every file in one of the review's slots (the agent performance and status summaries, the Interactions export, the three adherence exports, the Virgin, FRiENDi and FRiENDi Pay calls exports) and the Virgin PostPaid calls export, which the review does not read; not a brand report's other files (the social media export) |
| How | Byte for byte as dropped, with their own names (a name in Arabic letters written as Outlook writes it, and as RFC 2231 has it), in the order they were dropped, after the review (its poster or its HTML, as before): the draft is `multipart/mixed` with the review's `multipart/related` first; with no file it is the review alone, as before |
| What changes them | A file taken out of its slot, or Clear, takes it off; a newer export of the same kind takes the place of the one before |
| Mask customer numbers on | The Interactions export is not attached: it has each call's number and caller, which the review masks (added in the checkup of 16 December 2026; with the setting off, the default, every file goes as above) |
| Said | The line under the buttons (*The .eml carries the day's exports: 10 files.*), the button's title and the message after saving (*Saved, with the day's exports attached (10 files).*); a slot's file whose bytes the page does not have is named as not attached |

**The decision of 16 December 2026 (an output).** The review's draft gains the day's exports as attachments. The review itself,
its numbers and its look are unchanged; the files stay in the page while it is open, and nothing new is stored. Fixed on the way:
the review's own message after saving no longer gives way to the general one, since the Report builder's save now says how it went
(`__mcSave` answers, `js/make_rb.py`).

**Proof.** `test/wfmeml.cjs` (made-up exports named like the day's, as a WFM analyst): the 10 files in the order dropped and the
social media export left out; the note and the message; the draft read back (an Outlook draft, the review's subject,
`multipart/mixed`, the poster's pictures, then the files byte for byte as text/csv attachments, every line within 998 characters
and plain ASCII), the same as HTML; a file taken out of its slot; a newer Virgin PostPaid export in place of the one before; Clear
(the review alone, as before); a name in Arabic letters; Mask customer numbers on (nine files, the Interactions export not attached, the
made-up caller's number and name nowhere in the draft, the note and the message say why; off again, the ten files). Python's `email` library, once by hand, read the 10 attachments with their
names and types. `test/rb158.cjs` and `test/dailyrun.cjs` pass as before.

**Code.** `dt/wfm.js` (`keepRaw`, `attachments` with `masked`, `maskedWords`, `buildEml`, the note and the message, `WFM.attach`, `WFM.attachments`),
`js/rbx.js` (each dropped file's bytes to the review; the Virgin PostPaid export attached), `js/ui3.js` and `js/make_rb.py` (the
save says how it went).

## After the six phases · the WFM Daily Review reads each day's own exports (20 December 2026)

Reported by the analyst with the files of a Sunday (Thursday to Saturday, dropped at once): the daily report was not reading the
data well. Every file was recognised and the brand emails and the calls numbers were right, but the WFM Daily Review was made for
one day's files: of the agent performance and status summaries, the Interactions export and the HistoricalAdherence exports, the
first of each kind served the review of every day (a second one for the same slot was set aside), and the adherence exports, whose
names say the day but not the brand, went to the brands in the order they came, while their numbers ((1), (2), (3)) do not follow
the brands from one day to the next.

| | Now |
|---|---|
| A day's exports | Kept with their day: the summaries by their Interval Start, the Interactions export by the day most of its rows are on, an adherence export by the date in its name ("HistoricalAdherence 12_19 (1).csv"); a file with no day serves any day |
| Each review | Reads its own day's: a kind held for one day only serves every day, as before; held for several days, each day reads its own, and a day without one has that slot empty ("None for 18 Dec"; the review cannot be built without its required files), never another day's. The checks say which day's files the review reads, and a file of another day in a slot is named as such |
| The adherence brands | Paired per day by the agents: how each agent's calls split between the brands' queues in the Interactions exports held (every day's), the agent → brand map kept from a build before for the others; the placement of the day's files (one a brand) that agrees with the most of their calls, taken only when it is clearly the best (FRiENDi Pay's agents answer FRiENDi's queues too, most of their calls even, so a vote by majority gave two files to FRiENDi). A day placed by hand (Move) stays as placed |
| The file list | Each one-day export says its day ("WFM · Agent performance · 18 Dec"); an adherence export says Adherence and its day, its brand being decided once its day's files are in |
| The .eml | Only the review day's files: its summaries, Interactions and adherence, the calls exports and the Virgin PostPaid export whose rows are on that day, and the schedule |

**The decision of 20 December 2026 (a correction).** Nothing the review counts changes; it counts each day from that day's files.
Fixed on the way: the Report builder passed each file's detected slot as if picked by hand, so the adherence files were never
paired by their agents when dropped together.

**Proof.** `test/wfmdays.cjs` (made-up people and exports, Thursday to Saturday dropped at once in a mixed order, Friday's adherence
numbered (1) FRiENDi Pay, (3) Virgin): every file read with its day; each day's review reads its own summaries, Interactions and
adherence, matched by their agents; Thursday's absence and Friday's late sign-on in their own day only; each day's .eml with its
own 11 files; Saturday's files moved by hand stay so, Thursday's untouched; Friday without its status summary: that slot empty,
Build off, Saturday's still its own. On the build before, 10 of its 12 checks fail. Checked privately on the analyst's files of
the three days (nothing of them in the repository): each day's review now reads its own files, and the review of the first day
gives what its email gave when it was made from that day's files alone. `test/wfmeml.cjs`, `rb158`, `dailyrun`, `dailyhist`,
`peek`, `ux2`, `xss`, `uploads` and `recog` pass as before.

**Code.** `dt/wfm.js` (`rowDays`, `nameDay`, `tableDay`, `useDay`, `addDayTable`, `agentTeamsMap`, `pairAdh`, `pairAdhAll`, the
checks, the slots, `attachments`, `WFM.add`, `WFM.attach` with the days), `js/rbx.js` (the Virgin PostPaid export's days).

## After the six phases · late minutes from Genesys, as they are; an AHT over an hour (21 December 2026)

From the analyst's review of the workbook for higher management against October's: it is October's 15 sheets with their
headings, cards and formulas and the approval form (the 4-sheet file compared before was the incentive data workbook, another
file). Then the final October 2026 workbook itself, compared with the month as Cadence had it, privately (nothing of it here): the
two differ in the late minutes of many people, most of them CC and SM agents with minutes in the final workbook and none in
Cadence, whose days came from supervisors' sheets with no minutes for them.

| | What Cadence does now |
|---|---|
| Where the late minutes come from | From Genesys for everyone it has, the people on a supervisor's sheet too (the WFM team's decision): each day a sheet has as attended (Attend, or minutes typed) takes Genesys's day, Attend or its late minutes; for the SM team, the fingerprint report's (as before for the SM agents on no sheet). The sheets are still read: each day's leave, absence and day off stays, and so does every day Genesys has nothing for (no sign-on, or three hours or more late, which is absent for Genesys) and everyone Genesys does not have (CT, OP, QA, the management group). A sheet's Tardy column no longer counts for someone Genesys has. Someone Genesys has in the Schedule with no sign-on in the whole month (the Agent Status Timeline does not have them, or not that month) gives no minutes to take: their sheet stands, its Tardy column too, and Review › Checks names them ("people on the sheets with no Genesys sign-on this month"), as the attendance card does. The supervisors correct the days in Cadence: their corrections are on top of either. Before, a sheet's days and its Tardy column counted for everyone it listed, and an SM agent's punches only when their sheet had no minutes typed |
| Late minutes from Genesys | Every minute counts: the whole minutes (rounded) from the shift's scheduled start to the first sign-on, less the minutes of an exception that opens the shift (Tardy - PC Loading, Tardy - PC Shortage, Excuse, Exceptions). The 2 minutes forgiven since 10 December 2026 are not, as the WFM team asked. The fingerprint report's (whole minutes, seconds dropped) never had a grace |
| Adherence | Unchanged: the workbook shows the adherence of the export the month was built from; the month is to be built from the final export, once the exceptions are approved |
| The workbook's first sheets | Unchanged: the approval form, then Virgin and FRiENDi, as the final October 2026 workbook has them (checked on it). The review had read Virgin first; for a moment Cadence did, then went back |
| An AHT over an hour | No handle time (one agent's once read many hours): named in Review › Checks ("an AHT over an hour", with the person, h:mm:ss and seconds) and on the workbook's card ("Check first: …"), to be checked in the Agent Performance Summary before the workbooks go out. The AHT sheets still show it as it was read |

**The decisions of 21 December 2026 (rules).** The late minutes come from Genesys (the SM team's from the fingerprint report) for
everyone it has, every minute; the supervisors' sheets keep the leaves, absences and days off and what Genesys does not have, and the
supervisors correct in Cadence. A month built before keeps its days until it is built again from its exports (its Schedule and Agent
Status Timeline, the fingerprint report, the sheets). The deduction's own box (the files dropped on the deduction email's page) still
reads the sheets dropped in it, as before.

**Proof.** `test/punchshift.cjs`: a CC agent on a sheet with 99 minutes in its Tardy column takes every attended day from Genesys
(its late days and minutes), keeps the sheet's AL and days off, and the 99 does not count; a supervisor's correction in Cadence on
top of a Genesys late day stands; an SM agent on a sheet with minutes typed takes the punches' minutes, and a day Genesys has as
absent keeps the sheet's; a CC agent in the Schedule with no sign-on all month, on the sheet with 55 minutes in its Tardy column, keeps
the sheet and its 55, named in Review › Checks and on the attendance card (a first build of this rule had them at 0: an October rebuilt
with it showed it, privately); the attendance card says it. On the build before, 5 of these checks fail. `test/lategrace.test.cjs`:
2 minutes late is 2, 152 late with 150 excused leaves 2, the grace is 0. `test/mci.test.cjs`, `test/mcibook.cjs`, `test/monthpage.cjs`:
the approval form first; a made-up AHT of 98,765 seconds named on the card as 27:26:05. `test/nosched.cjs`: the same in an Agent
Performance Summary dropped on Import is named in Review › Checks, and gone when the export is dropped again as it was.

**Code.** `js/ui3.js` (`withGenesys`, the attendance card, `hmsOf`, the check), `js/extras.js` (`LATE_GRACE`), `js/core.js`
(`judgeDay`'s note), `js/writer_mci.js` (the order, as it was), `js/mcibook.js` (`mciLongAht`, the card).

## After the six phases · the SM team's nights (21 December 2026)

The Activities exports came again with the SM team's schedules (they were not in them before), so its shifts are known, nights
(22:00–06:00) among them, and Cadence read a night shift wrong. The final October 2026 workbook was compared again, with the punches
against those shifts, privately (nothing of it here).

| | Before | Now |
|---|---|---|
| A scheduled shift's punch in | The calendar day's first punch. After a night shift that is the night's punch out (about 06:00), so every night after the first of a run looked on time | The shift's own punch in: the first punch from two hours before the shift's start (an exception that opens it included) to its end (`shiftPunch`) |
| A punch only after the shift's end | Taken as a start three hours or more late: Absent | A punch out alone, not the shift's punch in: Genesys has the day (attended, or absent with no sign-on) |
| An SM agent the month's report does not have | Their Genesys late sign-ons dropped (the SM team's minutes come from the report) | Counted from Genesys, their late sign-ons too, as their adherence already was |
| No schedule (the SM team not in the export) | The day's first punch against the nearest of 06:00 and 14:00: the morning after a night shift read as a late 06:00 start | The days they punched in (`punchIns`: a punch more than 12 hours after the one that opened their last visit opens a new one), against the nearest of 06:00 and 14:00; a night's late start needs the schedule, as the attendance card says |

**Proof.** `test/punchshift.cjs`: an SM agent on nights (22:00–06:00) is late 7 on the night they punched in at 22:07, not on time by
that morning's punch out; the morning after the last night is not a working day; a punch only after the shift's end leaves the day
attended by Genesys; an SM agent the report does not have keeps every Genesys day, its late sign-ons too; with no schedule, an SM
agent's nights give no late 06:00 starts from the mornings' punches out. On the build before, 7 of its checks fail.

**Code.** `js/extras.js` (`punchIndex`'s `times`, `shiftPunch`, `punchIns`, `autoAttendance`), `js/ui3.js` (the attendance card).

## After the six phases · the data to another copy of Cadence (21 December 2026)

Asked: to export the data and import it in another copy of Cadence, so the two match (the day's emails, sent or not, among them).
WFM team › Data already does it (`js/backup.js`): **Export all data** writes every record the copy keeps (its shared data folder, or
its browser) in one file locked with a password chosen there, the uploads and saved workbooks too when "Also the files kept with
the tool" is ticked; **Import data** on the other copy opens the file with its password, says what is in it, and writes every record
back (the same records replaced, nothing else removed), then Reload. The day's emails (`dailymail`), their sent marks and SLA
insights (`dailytool`), the months, the roster, the forms, the rules and the settings go with it; accounts, passwords and keys never
do. What was missing: the search did not find the tab ("export data" found only people): its words were another tab's. Now
"export data", "import data", "backup", "another copy" and the like find **WFM team › Data: export all the data, or import it (to
match another copy of Cadence)**. `test/datafolder.cjs`: the search finds it first and opens it (on the build before, it does not).

## After the six phases · left out of every sheet, inactive with no data, the incentive's corrections box and its gate (22 December 2026)

Asked: Cadence to match the final workbook, with no difference from now on; an inactive person with no data in the month out of the
incentive and the deduction; one person on the roster not on any sheet; a corrections box for the incentive; and no incentive
workbook until every employee's data is complete, with a warning naming who to complete. Compared privately with the final October
2026 workbook first (nothing of it here): among the people Cadence had and it did not were someone on the roster no report counts,
and inactive agents.

| | Now |
|---|---|
| Someone no sheet counts | A person's page, Edit: **Leave out of every sheet**. Not in the month's build (the context's roster: `sheetRoster`), so in no workbook made from it; their rows in a month already in the history left out (`monthData`, `isOutRow`), so not in the workbook for higher management, the incentive list, the deduction or the emails; not in the attendance or EVAL templates; their rows in the Genesys exports set aside (`Glue.makeContext`'s skip), not "not on the roster". The People table marks them; Undo brings them back |
| Inactive with no data | An inactive person with no attended day in the month (no day attended in any attendance, no adherence day when there is none) is never shown, whatever Settings › Inactive days limit says (0 included): in the reports, the incentive data (its Roster sheet's formula too) and the deduction. In the deduction's own box too: an inactive person with no day attended and no minute signed on over the period is not listed |
| The gate | The workbook for higher management is built only when every employee on it has a value for every KPI of their scorecard, or NA where it does not apply (`mciMissing`, `mciGateWhy`): its button waits, its card says how many and names them with what each is missing; Build all and the month close say why. A final month is reopened by the senior manager first |
| The incentive's corrections box | On the same card: the Cadence corrections file (National ID, Name, What, Value, Why) comes down with one line for each missing value, filled and dropped back it is made as Import makes it (`corrRead`, `corrApply`: a KPI value typed by hand, Eligible, Final % or Earned SR, each only by who may make it), one Undo for the file, what was made and what was not said under the box |
| A Tardiness typed by hand | The workbook's Tardiness+attendenced says the same as the department sheet (which reads it) |

**What is left to match the final workbook.** The late minutes, by the rules decided on 21 December 2026 (Genesys first, every
minute; the supervisors correct in Cadence): the final October workbook took many of them from the sheets, some with the old
2-minute grace. They are the supervisors' corrections (or a corrections file) to make, not a rule to change; the box takes them.

**Proof.** `test/sheetout.cjs`: an inactive agent still in the Schedule export with no sign-on is out of the reports, the incentive
data and the deduction with the limit at 0, an inactive agent who worked stays; an agent ticked "Leave out of every sheet" is out of
the month's model, the incentive data, the deduction and a month in the history (its rows, the workbook for higher management), their
export rows set aside, their page and the People table say it, Undo brings them back. `test/mcibook.cjs`: the gate names the 164
made-up employees with quality KPIs missing, Build all says why, the file comes down with each missing value, dropped back filled it is
made and the workbook is built; a Tardiness typed by hand is on both sheets. `test/monthpage.cjs`: the month close builds the workbook
once the month is complete.

**Code.** `js/ui3.js` (`sheetRoster`, `outKeys`, `isOutRow`, the person's page, the People table, the model), `js/glue.js`
(`makeContext`'s skip), `js/portal.js` (`monthData`, `rowsByPid`), `js/dedcycle.js`, `js/attui.js`, `js/quality.js`, `js/core.js`
and `js/writer2.js` (the inactive rule), `js/mcibook.js` (`mciMissing`, `mciGateWhy`, the card, the box, `mciCorrFile`).

## Open points and inputs

- **The October 2026 test in full** (9.2). The final October 2026 workbook came on 3 December 2026 and is the model of the
  workbook for higher management, now delivered (phase 3). Building October again and comparing the result with that file cell by
  cell needs October's source exports (the four Genesys exports, the attendance, October's Final EVAL and DRC-CSAT). The
  calculation itself is checked person by person from the file's own inputs (phase 3; again on 7 December with the managers' base):
  the same for 91 of the 93 people, the other 2 being the typed ranks below. With October's data in Cadence, Results › Reconcile now
  reads the workbook and names the cause for each person (7 December).
- **Four ranks typed in October differ from the bands**: a Contact Rate under 100 typed as 5, which the bands give as 4 (6.6),
  and three quality ranks typed for an agent on leave with no EVAL values (Cadence leaves those KPIs out and scales the others).
  Cadence's workbook writes the ranks the bands give. The workbook's own Tele Sales table gives that Contact Rate a 4 (7 December).
- **The SM team's shifts** (8 December 2026): 06:00 and 14:00, read off October's fingerprint report, are in the code. If the SM
  shifts change, or another team works without a Genesys schedule, they become a setting.
- **The Agent Status Timeline of October** (10 December 2026): in the senior manager's October run, a CC agent with late logins
  had no late minutes from Genesys. The timeline export shows whether the first sign-on Cadence takes (any status but Offline, from
  2 hours before the shift) is the WFM team's first login. The FRiENDi CC agents have no attendance sheet, so theirs come from it too.
- **The roster's Scorecard and Supervisor columns** (10 December 2026): the roster export has no scorecard set for anyone, so the
  managers (Management team) have no card and no incentive, and the Complaint team's SPV and Control manager and the Digital
  Experience champion take their team's card. Only a third of the people have a Supervisor, so a leader's Team Performance averages
  few people or none. Both are set on People (each person's page, or the roster file's columns).
- **October, what still differs from the workbook** (10 December 2026): the months in the job before the incentive (four CC agents
  the workbook paid in their first months); an attitude critical error the workbook paid; late minutes the workbook typed as 0
  where a sheet has them (Virgin, Smart-Link, SM: one agent each); a Contact Rate rank typed by hand; one agent's National ID that
  differs from the roster's; the leaders' Team Performance until the roster has their teams; one agent's adherence (a later
  download of the Monthly Adherence); and Tele Sales' adherence days, which the workbook typed as 0 for October and Cadence now counts
  from the fingerprint report.
- **Four October exceptions the Virgin sheet did not take** and one SM agent's late minutes typed as 0 in the workbook: to confirm
  which way the senior manager wants them (Cadence takes the exceptions in Genesys, and the sheet's minutes).
- **Tele Sales and Digital Experience adherence from the fingerprint report** (9 December 2026): an 8-hour day, as their punches
  show it (first to last punch). To confirm with their manager: a day with a punch alone is NA (not counted), as Genesys treats a day
  under the cut-off; and in Ramadan, when the day is shorter, the 8 hours become a setting.
- **DRC-CSAT on the CC card**: settled on 9 December 2026: 85% and up ranks 5 (the KPIs file's 4.5 stays unticked).
- **The Digital Experience Champion's base**: settled on 9 December 2026: 1,600 SR (the KPIs file's 1,000 stays unticked).
- **The Daily run's AHT and Service Level as the month's figures** (9 December 2026): the month's row of the brands' history, else
  the average of its days, as the brand emails count it, and Virgin's prepaid brand only (Virgin Postpaid is left out). To check
  against the figures the senior manager's email has for November; a figure typed in Month figures still wins.
- **The WF, Quality and Digital experience managers' base**: settled on 7 December 2026: 1600 SR, as the October workbook pays them.
- The bands' edge readings (an AHT of exactly 170 s, an SM-AHT of 180 s, a resolution time of 35:00 or 45:00) are Cadence's, to
  confirm with the senior manager (6.4).
- **Quality of Work's bands** follow 6.4 on every card (98% and up is 5). Settled: the final October 2026 workbook ranks every
  Quality of Work this way (the September 2026 file had ranked the WF card's 95% as 5).
- **Send to WFM** (phase 5): where the entries a supervisor has typed but not sent are kept. The master's own suggestion is the
  team's file in Saved uploads, marked not sent (an existing record kind, with the permission decided on 2 December 2026); if you
  prefer another place, it is a new kind of record and needs your approval first (1.3).
- **A total of earned amounts** now adds the exact amounts (R15), so the Final result's total can differ by 1 SR from the sum of
  the amounts as shown, as in Excel. If payroll needs the total of the shown amounts, it is a one-line change.
