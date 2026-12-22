# Cadence

**Cadence** (Member Care performance; until November 2026 the *MC Monthly Report Builder*) is the Member Care Workforce Management tool: one offline HTML file that turns the month's Genesys Cloud exports and the
supervisors' attendance sheets into the monthly report, the incentive data and everything that follows (KPI results,
one-to-ones, objections, the senior manager's review and final, the month close, the daily Member Care reports).

This repository holds the v33 source restored from *MC Monthly Report Builder.md* (Part 2), with the **Option A**
layout built on top of it (following Apple's Human Interface Guidelines), now in the **Beyond One** brand (see below), and
the October and November 2026 additions below. Every calculation, output, email
template, role, permission and storage format is the same as v33 **by default** (except that no person's name or address ships
with the tool any more: see *No real names or addresses in the code*): the new counting settings start at what
v33 did (tests compare 10,000 synthetic people against the v33 code), and the only permissions added on request are that the
WFM analyst shares the Emails page with the WFM manager, that the WFM team (and admins) can export and import all the data, and
that the admin can view every role's interface (a preview that saves nothing) and has the Showcase page.
The tool still sends nothing and makes no network request; opened as a file, the browser itself now refuses any web
address (see the security review below).

**The built file:** [`final/Cadence.html`](final/Cadence.html). Open it in
Microsoft Edge or Google Chrome; it goes in the common folder next to the **MC Data** folder, as before.

## Edition 2.0: the redesigned workflows, phase by phase (December 2026)

The Master Document, Edition 2.0, redesigns every interface's workflow and is delivered in six phases, each proved by the same
acceptance tests (the outputs, every suite, text that cannot run, nothing new stored, the permissions, the effort walked again).
What each phase delivered is in [`docs/EDITION-2.md`](docs/EDITION-2.md).

**Phase 1, My work and hand-offs (delivered).** Every role's first page opens on **My work**: what is due for this person, late
first, each line with a chip for when (Late, Today, Tomorrow, a day, New, Done) and one action that opens its place. It is the
same list as the bell. Every hand-off reaches the next owner by itself, worked out from what the tool already keeps: the
incentive file built (the senior manager's review email) and built again after it, the month built (the WFM manager's deduction
email for review), the quality scores after the incentive file (the analyst's rebuild), someone waiting for a role or for
approval, the EVAL template when the month changes, the first day's setup, records that could not be opened. Hand-offs count in
the bell's number. Nothing new is stored. `test/mywork.cjs` checks it.

**Phase 2, the Daily run and the Weekly run (delivered).** The WFM team page is grouped by rhythm: **Daily run** (the analysts'
drop and builds, then **Check and send** for the manager and the analysts: the day's emails as a list with their SLA insights,
**Download all drafts** in one zip, each draft byte for byte its own Download, and **Mark all sent** as one change; the board stays
as a view), **Weekly run** (one drop routes each file to the deck that reads it; **Make both decks** gives both decks and both
drafts in one download). `test/dailyrun.cjs` checks it.

**Phase 3, Import with Resolve, and Build all (delivered).** The month is built in
two places: **1 Import**, where **Resolve** puts every decision the month's data needs in one queue under the drop (the sure fixes
in one line, Apply sure fixes, one Undo; then one card per question, names first, with its evidence and its choices; J and K move,
1 to 4 choose, S is Not now), and **2 Build**, where **Build all** makes the deduction workbook, the incentive data workbook, the
month in the history, the workbook for higher management and Smart-Link's file after one dialog, in one zip, each file the same
as its own button makes. **3 Deduction
email**'s corrections have **Apply and rebuild**. The roster and the history are under Keep. The rules of 2 December 2026 are in:
earned keeps its decimals and is shown as whole SR, totals add the exact amounts (R15); the bands are read as numbers (R11).
The **workbook for higher management** ("Member Care Monthly incentive - <Mon> <YYYY>", 3 December 2026) is the final October 2026
workbook's 15 sheets, built the same every month: the approval form, Virgin and FRiENDi (the incentive list's people), the seven
department sheets reading the data sheets by National ID, with the final rank, final %, days %, target and earned as live
formulas that give back Cadence's own numbers, and the data sheets. It has its own card on Build, is in Build all and in the month
close's stage E, and is kept in Saved workbooks. Only the October file's layout is in the code. `test/resolve.cjs`,
`test/mci.test.cjs` and `test/mcibook.cjs` check it.

**Phase 4, the Month page and the five stages (delivered).** The admin, the WFM roles and the senior manager have a **Month**
page: the month close as lanes, one per role, theirs open and the others folded, each step with its due day and where it stands.
The senior manager closes the month there in five stages, one action each: **A Review** (the incentive data for review), **B
Open** (the agents' pages, the deadline from the calendar and the ready email, after one dialog), **C Follow** (the board, the
objections, Remind the late ones), **D Approve** (VP review, Finalize) and **E Close** (both final emails and the workbook for higher management in one download). The
deduction email is one card in three stages: For review with its Period coverage line, Corrections, Final after the review
deadline. The same emails and records as before. `test/monthpage.cjs` checks it.

**Phase 5, supervisors and agents (delivered, but for Send to WFM).** A supervisor's Team page opens on a month strip (the
one-to-ones deadline, how many are done and signed, the objections to answer, the days corrected), and each agent's row says
where they are. One-to-ones start written: a suggested action for the weakest KPI, with its owner and due date, and the review
date. The final starts as Accepted once the agent's part is in, and the last final offers Finish my team. The agent's signature
starts typed with their name. Send to WFM, for the teams with no Genesys data, waits for a decision on where entries not yet sent
are kept. `test/spvagent.cjs` checks it.

**Phase 6, quality and getting in (delivered).** The quality page is the month's six steps in three stages (Prepare; Load and
link; Check and close), and the check starts with the exceptions: scores out of range, agents with no evaluation, critical
errors. Access requests are routed by what the person chose under "I am": each arrives in the admin's My work with that role and
one button, or all of them with Give all, after one dialog. `test/getin.cjs` checks it.

**After the six phases (6 December 2026).** Choosing a month on any page counts it from its saved uploads when its numbers do
not come from them yet, so what was uploaded for a month shows on Results without loading it again. An export of another month
than Build's is kept under its own month, and a Monthly Adherence export goes with the month of the files dropped with it. Saved
uploads is folded into one line on Import. Resolve's Not now, and a choice that opens another page, stays for the month after
another page, a reload or the next sign-in; Add as a new person asks the brand, team and National ID on the card. The Quality
results workbook has a sheet per department, with everyone who has a quality KPI. `test/monthups.cjs` checks it.

**Annual leave (6 December 2026).** WFM team › Keep › Leaves counts each person's annual leave balance. The WFM team types
HR's balance once (or pastes HR's list); from that day Cadence adds the days earned each month (Virgin 21 days a year, 30 from the
5th anniversary of the joining day; FRiENDi and FRiENDi Pay 30) and takes off every day of annual leave on the schedule as soon as
it is in Cadence, planned days too. On 31 December only 5 days (Virgin) or 20 days (FRiENDi, FRiENDi Pay) carry over. Each agent
sees their balance and their leave days on their page, in English or Arabic. The counter is `js/leaves.js` (`test/leaves.test.cjs`);
`test/leaves.cjs` checks the page.

**Paste IDs (7 December 2026).** The incentive list (Supervisors › the month close › Results for review) fills from pasted National
IDs: Cadence says who it found, who is on the list already and which IDs the roster does not have, then adds them in the pasted
order as one change, with Undo. The final result form with nobody on the list offers it. `test/incpaste.cjs` checks it.

**CSAT, fingerprints, who has left (7 December 2026).** Quality takes the Final EVAL and the DRC's CSAT results in one drop, and each
agent's own DRC-CSAT counts for them. The SM team's fingerprint reports count in the month's attendance (a punch proves the day).
Names Genesys marks "(Inactive)" are the same people; Resolve marks them as left, and People keeps those in no export under
Resigned people. Resolve can delete a name that is not one of ours (with a Deleted list to restore). Results' table scrolls, its
tiles follow the filters, and "CC · all brands" filters a department across the brands. `test/csatpunch.cjs` checks it.

**The October workbook and the fingerprint reports (7–8 December 2026).** The WF, Quality and Digital experience managers' cards pay
1600 SR, as the final October 2026 workbook does. Results › Reconcile reads that workbook (every department sheet, who is paid) and
names the KPI, base or days behind each difference. A fingerprint report belongs to the month most of its punches are in: it is kept
in Saved uploads under that month, a report of another month than Build's is not counted into Build's, and choosing its month on
Results counts it. Late minutes from a punch are whole minutes (the seconds dropped), as the workbook counts them. The SM team's late
minutes come from the fingerprint report against the scheduled shift: the Genesys start (by the shift's own punch in, since
21 December 2026: below), or with no Genesys schedule the SM shift start nearest the punch in (06:00 or 14:00); on a day the report
covers, a Genesys sign-on is never late for them. On a supervisor's
attendance sheet too: the sheet keeps the leaves and days off, the punches give the late minutes.
`test/recbook.cjs`, `test/monthups.cjs`, `test/punchshift.cjs` and `test/unit.cjs` check it.

**The corrections file (13 December 2026).** A month's data typed in one go, the rules untouched: a workbook with a sheet called
**Cadence corrections** (the month in its title; National ID, Name, What, Value, Why) dropped on Import (or placed with Recognise a
file). A KPI's name types that value by hand for the person; Eligible (Yes or No) is the senior manager's decision; Final % and Earned
SR are the senior manager's change of a final month. Each line only by whoever may make it on its screen; one Undo; lines already in
change nothing; lines not made are named in Import's log (`test/corrfile.cjs`; docs/EDITION-2.md has the format).

**Managers over supervisors (13 December 2026).** On the roster's Supervisor column a manager can lead supervisors: their account (the
Supervisor role) then has everyone under them, each agent with their supervisor and a Supervisor filter (their own people, or one
supervisor's team), and they can answer, correct and approve anywhere under them; Finish my team and their to-dos stay with the people
they lead themselves. Picking a supervisor anywhere (the Team page, Results, the Agents table, search) means everyone under them. The Teams Distribution (Name, Supervisor) sets the whole org in one drop, with one Undo, and now reads a table
pasted from Excel (`test/managers.cjs`; docs/EDITION-2.md).

**People's own sources (14 December 2026).** Agreed with the senior manager: in Settings › Scorecards, a leader's Team Performance
can be whole departments (a call center) instead of the people under them, and a person's KPIs can come by email (only the value
typed by hand counts; until then none). The WFM analyst's My work and the bell list the values by email not typed yet and every
other KPI value missing, until they are typed (`test/psrc.cjs`; docs/EDITION-2.md).

**Instagram on the Virgin email (14 December 2026).** Virgin's Inbound Non-Voice has an IG column after WA: the day's Answer of the
queues named Instagram (or IG) in the social/email export, in the monthly and daily tables, the MTD row and the "to date" band;
months and days counted before it show NA. Instagram's ASA (hours: messages answered later) is left out of the ASA, and the total
row is worked out without it, so the ASA stays what it was (`test/rbig.cjs`; docs/EDITION-2.md).

**Cadence in place of the incentive workbook (9 December 2026).** The final incentive workbook is the check, never the month's input:
dropped as the KPI file it gives only the KPIs typed per person that no system has (Staff Satisfaction, a leader's Quality of
Work…); AHT, adherence, attendance, tardiness, Team Performance, the month's figures and the rankings are Cadence's own, and Results ›
Reconcile compares them with it (`test/kpibook.cjs`). A KPI that ranks the month's figure (AHT, Service Level, Floor QoS…) takes that
figure, or a value typed for the person, and nothing else: with none typed it is left out, never replaced by the person's own AHT,
and Checks, the Month figures box, the person's KPI card and Import's checklist say so (`test/figwarn.cjs`). Team Performance is the
average final % of everyone under the person (the people they supervise, the people those supervise…). Checks names everyone with no
scorecard. **Settings › Scorecards › Settle the scorecards from a KPIs file**: the file with every role's KPIs, weights, bands and base
(one block per role) is lined up with the scorecards, each difference listed and ticked unless it needs a look (a ranking 5 that is
not the file's own target, a lower base, a KPI added or taken off); Apply puts the ticked ones into the rules shown, with Undo. The
same file dropped on Import, or anywhere, opens that list (`test/kpidefs.cjs`, `test/kpidefs.test.cjs`).

**The month's figures from the uploads, DRC-CSAT per agent (9 December 2026).** Nobody types the month's figures: Resources
Adherence is each brand's CC agents' average Genesys adherence, the Digital manager's Utilization the SM team's; each brand's AHT and
Service Level come from the Daily run's history (the month's row, else the average of its days); Floor QoS / Empowerment and the
Complaints and Digital resolution times come from the Month figures table of the quality sheet (a new sheet of the Final EVAL template;
the incentive workbook's brand table reads the same way). Review › KPI results › Month figures shows them in grey with where from;
a number typed there still wins (`test/figauto.cjs`, `test/figs.test.cjs`). With the month's CSAT results in, a Champion's DRC-CSAT is
their own; a FRiENDi Champion the file does not have is N/A (not counted yet); the floor cards take the score typed on Quality, the
quality sheet's figure or the file's overall. The Champions' DRC-CSAT stays 85% for a 5 and the Digital Experience Champion's base
1,600 SR, as decided.

**Tele Sales adherence from the fingerprint report (9 December 2026).** Tele Sales and the Digital Experience Champions take no
Genesys calls, so their "Adherence (days under 95%)" comes from the month's fingerprint report: each day is its first punch to its
last against 8 hours (a punch alone, or a day under the 50% cut-off, is NA), an exception counts as worked and a day corrected to a
leave is not counted. The KPI card lists the days under 95%, the person page shows the strip, and the month's rows keep the days
(`test/fpadh.cjs`).

**Late sign-ons as the WFM team counts them (10 December 2026).** A CC agent's Tardiness from Genesys is now counted the way the WFM
team's attendance sheets count it: the whole minutes (rounded) from the scheduled start to the first sign-on (every minute since
21 December 2026; up to 2 minutes was on time before), an exception that opens the shift (Tardy - PC, Excuse up to 180 minutes, Exceptions) taken off. A supervisor's sheet with the
minutes typed still wins. Checked on October's Virgin sheet day by day (`test/lategrace.test.cjs`). The CT team, which has no
Genesys adherence, has no day under 95% (`test/fpadh.cjs`). An SM supervisor's sheet with late minutes typed keeps them; a
sheet with none takes them from the fingerprint report (`test/punchshift.cjs`).

**The IVR scorecard from 8 AM to 12 AM (10 December 2026).** The IVR's calls, deflection and transfers count the calls from 8 AM to
midnight; a call before 8 AM is left out, and an outcome, milestone or data-action export by the hour is cut the same way
(`test/rb158.cjs`).

**The reporting line, enforced (16 December 2026).** A supervisor sees and changes only the agents they lead; a manager over
supervisors, only the agents under them (their supervisors' teams too); neither sees, changes or manages an agent under another
supervisor or manager. One rule (`inMyLine`, `js/portal.js`) decides it wherever a supervisor works: the Team page and its exports,
an agent's page and hover card, search, forms (open, save, send the final, arrange a one-to-one, email it, Undo and Redo),
attendance days, the corrections after the review, questions (answer, correct), an agent's own page shared, an agent's account
approved or turned off, and the attendance templates. The write itself is checked too: the write queue and both data stores (this
browser's and the shared folder's) refuse a supervisor's write of a record that is one person's (attendance and deduction
corrections, forms and their final copies, the agent's page and questions, annual leave) when that person is outside their line,
and of the roster (who leads whom) or another supervisor's Finish my team, whatever asks for it (a page, Undo, the console): *Not
saved: Hala E. is not in your team.* An account not linked to a name on the roster keeps the teams the admin gave it; the other
roles are as before. What a supervisor could do before and no longer can: answer a question from an agent who has since moved to
another team or has no supervisor on the roster any more, and, with nobody under them on the roster, download every department's
attendance template (it lists the people and their National IDs): the WFM team links their agents to them on People, or sends
them their department's template. `test/teamline.cjs` checks it.

**The WFM Daily Review's draft carries the day's exports (16 December 2026).** **Open in Outlook (.eml)** on WFM team › Report
builder › WFM Daily Review now attaches the files the review was made from, as the WFM team sends it: the agent performance and
status summaries, the Interactions export, the three HistoricalAdherence exports, the Virgin, FRiENDi and FRiENDi Pay calls
exports, and the Virgin PostPaid calls export (which the review does not read), byte for byte, with the names they were dropped
with, in the order they were dropped. The review itself is as before (its poster or its HTML). A file taken out of its slot, or
Clear, takes it off; a newer export of the same kind takes the place of the one before; a brand report's other files (the social
media export) do not go. The line under the buttons and the message after saving say how many files go. The files stay in the page
only: nothing new is stored. With **Mask customer numbers** on (off by default), the Interactions export is not attached, since it
has each call's number and caller and the review masks them; the note and the message say so. `test/wfmeml.cjs` checks it.

**The WFM Daily Review reads each day's own exports (20 December 2026).** On Sunday the WFM team drops Thursday to Saturday at
once. The agent performance and status summaries, the Interactions export and the three HistoricalAdherence exports are one day's
each; before, the first of each kind served every day's review, and the adherence files went to the brands in the order they came
(their numbers do not follow the brands from one day to the next). Now each of them is kept with its day (the summaries' Interval
Start, the Interactions export's Date, the date in the adherence file's name, "12_19"), each day's review reads that day's own, and
each day's three adherence files are paired with Virgin, FRiENDi and FRiENDi Pay by their agents: how the agents' calls split
between the brands' queues in the Interactions exports, all the days' together, the placement that agrees with the most of them
(FRiENDi Pay's agents answer FRiENDi's queues too). A day without one of its exports has that slot empty and says so, never
another day's; each day's .eml carries that day's files only. One day dropped on its own works as before. `test/wfmdays.cjs`
checks it.

**Late minutes from Genesys, as they are; an AHT over an hour named (21 December 2026).** A late sign-on from Genesys counts every
minute now (the whole minutes, rounded, from the scheduled start to the first sign-on, less an exception that opens the shift): the
2 minutes it forgave are not (`js/extras.js` `LATE_GRACE`, 0). And the late minutes come from Genesys for everyone it has, the
people on a supervisor's sheet too (the SM team's from the fingerprint report), as the WFM team decided: before, a sheet's days and
its Tardy column counted for everyone it listed. The sheets are still read: they keep each day's leave, absence and day off, every
day Genesys has nothing for (no sign-on, or three hours or more late: absent for Genesys), and everyone Genesys does not have; a
sheet's Tardy column no longer counts for someone Genesys has. Someone Genesys has in the Schedule with no sign-on all month (the
Agent Status Timeline does not have them) keeps their sheet, its Tardy too, and Review › Checks names them. The supervisors correct
the days in Cadence, on top of either. The
workbook for higher management keeps the final October 2026 workbook's order, the approval form first (checked on that workbook).
An agent whose AHT reads over an hour (no handle time) is named in Review › Checks and on the workbook's card, to be checked in the
Agent Performance Summary before the workbooks go out; the AHT sheets show it as it was read. `test/lategrace.test.cjs`,
`test/punchshift.cjs`, `test/mcibook.cjs` and `test/nosched.cjs` check it.

**The SM team's nights; an SM agent the fingerprint report does not have (21 December 2026).** The Activities exports have the SM
team's schedules now, and it works nights too (22:00–06:00). A scheduled shift's late minutes come from the shift's own punch in:
the first punch from two hours before its start to its end, not the day's first punch, which after a night shift is that night's
punch out (it made every night after the first look on time). A punch only after the shift's end is a punch out alone: Genesys has
the day. An SM agent the month's fingerprint report does not have at all is counted from Genesys, their late sign-ons too (before,
they had none). With no schedule, an SM agent's days are the days they punched in, against the day shift start nearest the punch
(06:00 or 14:00): the punch out the morning after a night shift is no day of theirs, and a night's late start needs the schedule.
Checked privately on the final October 2026 workbook. `test/punchshift.cjs` checks it.

**The data to another copy of Cadence (21 December 2026).** WFM team › Data has it: **Export all data** (one file locked with a
password you choose; tick "Also the files kept with the tool" for the uploads and saved workbooks too) on one copy, **Import data**
(the file and its password, Open the file, Import, then Reload) on the other: the same records are replaced, nothing else removed.
The day's emails with their sent marks and SLA insights, the months, the roster, the settings and the rest go with it; accounts,
passwords and keys do not. The search finds it now ("export data", "import data", "backup", "another copy"): before, the Data tab's
search words were another tab's. `test/datafolder.cjs` checks it.

**Nobody left out by mistake, nobody counted who should not be; the incentive waits until it is complete (22 December 2026).**
A person's page has **Leave out of every sheet** (Edit): someone on the roster no report counts (the department's VP, for one) is
then not in the month's build, its workbooks, the deduction, the emails or the templates, and their rows in a month built before are
left out too; their export rows are set aside, not "not on the roster"; the People table marks them, Undo brings them back. An
inactive person with no attended day in the month is never in the reports or the deduction, whatever Settings › Inactive days limit
says. The workbook for higher management is not built until every employee's data is complete: each KPI of their scorecard has a
value, or NA where it does not apply. Its card names who and what is missing (Build all and the month close say why), and has the
incentive's corrections box: the Cadence corrections file comes down with what is missing in it, filled and dropped back it is made
(one Undo takes it back). A Tardiness typed by hand shows on the department sheet and on Tardiness+attendenced the same.
`test/sheetout.cjs`, `test/mcibook.cjs` and `test/monthpage.cjs` check it.

## No real names or addresses in the code (November 2026)

The code no longer carries a colleague's name or work address as a default value. Those values live only in the shared data,
where the tool has always kept what was typed, and what is saved there wins over a default, so a team that has them saved sees no
change. What now ships empty, and where it is filled in once:

| What | Ships as | Filled in on | Kept in |
|---|---|---|---|
| The month close's addresses: the VP, the final result form, the senior manager, the management team, the WFM copy | empty | **Supervisors › Month close › Email addresses** (under *Set once*); Search finds it as *contacts* | the shared data (`config/contacts`) |
| Who signs the final result form | the four designations (VP-Group Member Care, HR Director, Finance Director, CEO), no names | the same card, *who signs*: one a line, `name \| designation`; `\| CEO` keeps the designation alone | `config/contacts` |
| The incentive list | empty | **Supervisors › Month close › Incentive list**: *Add a person* | `config/inclist` |
| The deduction and incentive emails' To and Cc | empty | **Emails** and **Supervisors › Incentive email**: To and Cc | `config/email`, `config/email-inc` |
| The manager who signs the final form | the title (*Member Care Senior Manager*), no name | **Settings › Final form: manager signing** (and each form's *Manager signing*) | `config/settings` |
| The WFM Daily Review's signature, email and Send to | empty (the signature then reads *WFM*) | **WFM team › Report builder**, the WFM Daily Review's settings | each browser (`wfm.console.v2`), as before |

Until one is filled in, nothing stops. Every draft still opens in Outlook, with nobody in To (or Cc), and the message after
saving it says the To line is empty, what is missing and where it is filled in; for the senior manager it has an **Email
addresses** button that opens the card on the first empty address. The card's title counts the addresses still empty, the
month close's steps say *(no address yet: …)*, the Emails page says *Nobody yet* under To, and the final result form and the
final form print the title with the name left blank to write in. A supervisor's *Finish my team* email greets the senior
manager by the first name in their address, else the one in Settings, else *Dear Senior Manager*.

On the way: a change in the Email addresses card is merged into the record as it is stored at that moment, so an address
another senior manager saved, or one this browser has not read yet, is kept (until now the record was written whole, and the
defaults hid that); the card redraws when the record arrives; a *who signs* line with no name keeps its designation in its own
column; the WFM Daily Review no longer rewrites one old Send to list. The comments and help texts that used colleagues' names as
spelling examples use made-up ones, the search words that were people's names are gone, and the tests stay synthetic (first name
and initial, example.com). The WFM Daily Review keeps its author's credit and watermark as they were.

Tests: `test/incmail.cjs` (To empty and said so; the drafts with nobody in To and the message with where; a made-up address
typed once and kept; the card's count, *who signs* as designations and its button), `test/onepage.cjs` (the final form with no
manager's name: the title alone, nothing else changed), `test/updparse.test.cjs`.

## The glass look (November 2026)

Since 15 November 2026 the tool wears the look the WFM team chose from three samples (`design/samples/hero-pack`, made with
the `cadence-look` skill): **glass**. Only the look and where the navigation sits changed. Every ID, class, data field,
workflow, calculation, email, workbook, permission and storage format is as it was. `js/ui6/00_tokens.css` names the values,
`js/ui6/98_glass.css` is the last layer, and `js/glass.js` does the little the CSS cannot.

| Part | How it looks |
|---|---|
| The ground | One clean, still wash of colour behind every page, nothing drawn on it: near-white with a little of the brand's blue in **Light**, a deep navy night in **Dark** (System, Light or Dark as before, in the account menu and Settings). |
| The glass | Every panel is translucent glass: a white tint in Light, smoked in Dark, a rim of light, a soft shadow, round corners and a soft light that follows the pointer. What floats over the page as it scrolls (the bar, menus, drawers, dialogs, sticky bars) blurs what is behind it. |
| The bar | The sidebar is a floating glass bar across the top: the logo, the role's pages with a blue pill that slides to the page you are on, Search, and the toolbar's buttons at its right end. When a role's pages do not fit, Search shrinks to its icon, then the pages go to icons with the name of the page you are on (pointing at an icon shows its name). |
| The Dashboard | A headline panel: the greeting, the month and where it stands in the wide headline ("SEPTEMBER, STILL A DRAFT."), what is next and **Continue**, the three latest months as tabs in the panel's notch, the latest data, and the team as a wall of tiles (one per agent, by team, brighter is better adherence, the five lowest in red). The KPI cards, Month close, Needs attention, Trend and Data status follow as before. |
| Motion | Each time you arrive at a page or a tab its panels float up in turn, the title comes out of a blur, the numbers count up and a chart's lines draw themselves; the Dashboard's headline words come out of a blur and the wall waves in, on arriving and when the month changes. A redraw, a filter or a sort stays still; with reduced motion nothing moves. A ripple where you click. |
| Emails › Daily brand emails | The day's four emails are a board: **To check** (the checks found something), **Ready to send** and **Sent**. A card opens its email below; drag it to Sent once it went out (it lifts and tilts on the way, the lane lights up, a toast offers **Undo**); drag it out of Sent to take that back; between To check and Ready nothing moves, the checks decide. The arrows move between the cards; **Mark as sent** under the opened email works as before. |
| Phones | A glass bar on top with the moving mark, and the pages in a glass tab bar at the bottom, where thumbs are. |
| Less transparency | Account menu › **Less transparency**: solid panels and no blur, for an older computer; kept in this browser and there before the first paint. A computer that asks for reduced transparency gets it by itself. |
| Type | The page titles and the Dashboard's headline are **Archivo Expanded** 800 (`vendor/fonts/archivo-expanded-latin-800-normal.woff2`, a static cut of Archivo, SIL Open Font License 1.1); Poppins and Geist as before. |

Text keeps 4.5:1 or better on its glass and on the ground (secondary text near 7:1), controls and focus rings 3:1; Windows
contrast themes, reduced motion and printing are handled. Tests: `test/glass.cjs` (the ground, the glass, the bar and its
pill, the headline panel, Less transparency, the phone, no network request), `test/mailboard.cjs` (the board) and
`test/motion.cjs` (the arrivals); `tools/runall.sh` runs every browser suite against one page.

## Corrections reach the incentive file (November 2026)

The corrections made on **WFM team › Emails › Deduction and absences** (and a supervisor's) were in the deduction email but could
be missing from the incentive file. The month being built only took them in when they arrived while Import, Review or Export
was open. Corrections waiting in the shared data when the page opened, or made on another computer, were left out, and so was
everything made from the month: the incentive file, the monthly workbook and their sheets. That is why corrected people could
show empty, with ⚠, in the incentive file's Attendance Report.

| Part | What you see now |
|---|---|
| The month being built | It is counted again whenever its corrections change: made here, made on another computer, or found when the page opens, whatever page is open. |
| Export › Incentive data workbook | When the month's corrections changed after the senior manager's incentive file was built, the card says so (when, by whom) and asks to build it again. |
| Supervisors › Incentive email | The senior manager sees the same thing among the notes before sending, with whom to ask. The newer file shows there by itself. |
| Apply in the Corrections box | When the senior manager already has the month's incentive file, the message says to build it again. |
| Build incentive file | It is always made from the month as it is now. Before, once the incentive email had a workbook open (the one kept for the senior manager, or one dropped there; an admin, or a preview of the senior manager's page), Build incentive file saved that same workbook again instead of making a new one. The Monthly Report was made from the month, so the two did not agree. After a build, the incentive email takes the newer file. |
| Refresh data | The round arrows at the top of every page, next to the bell (on a phone too). They read the shared data again at once (the data folder is otherwise looked at every 5 seconds, 30 when the window is in the background), look again for the saved workbooks and the senior manager's incentive file, count the month being built again and draw the page again. A preview (View as) only reads and draws. |

Each workbook kept with the shared data notes the corrections it was made with (`edits`) and that it was made from the month
(`made`), so every computer can tell when they changed. A file kept by an earlier Cadence cannot be trusted to have them: it may
be an older incentive file saved again. When its month has corrections, Export and the incentive email say it may not have every
one and ask for it to be built again, once.

## Report builder: Member Care Report Builder 15.8 (November 2026)

**WFM team › Report builder** is now Member Care Report Builder 15.8, inside Cadence and drawn in its style: the
stand-alone page's engine, email filler and IVR scorecard (`dt/`; its IVR box is no longer in the emails), its email templates and logos, and the brands'
history built into it. The stand-alone page's own screen is not used: Cadence draws the builder (`js/rbx.js`).

| Part | What you see now |
|---|---|
| IVR exports | The day's **Interactions** export filtered by the IVR's flow (its Filters column says *Flows: VirginMobilePhase2*), and Genesys's **Data Actions Performance**, **Flow Outcome Detail** and **Flow Milestone Detail** exports, are read like the other daily exports and listed by brand and day (*Virgin · IVR calls (Interactions) · 18-Nov*; the data actions cover all flows). The brand comes from the flow's name. The Interactions export of the IVR's flow goes to the IVR, not to the WFM Daily Review (its columns are those of the interactions export the Review reads), and of each call only what the card counts is kept: its date, its duration and whether it reached a queue; no caller's number, no agent's name. Recognise files calls them all *a daily IVR export* and sends them to the Report builder. |
| IVR box | Taken out of the emails (November 2026, at the WFM team's request): no brand email has it, and Check before sending says nothing of it. The IVR numbers are on the IVR scorecard only. |
| IVR daily record | Every day with an Interactions export of an IVR's flow in the Report builder is kept as that day's numbers (`ivr/<brand>/days/<day>`, with the shared data; Virgin Postpaid shares Virgin Mobile's IVR): the calls, those with no queue, those of them within 40 s, the deflected, the queued, and from the day's Data Actions export the flow's data action runs and errors, every action with its runs and errors; the top outcomes and milestones when their exports were dropped. Counts and the names of data actions only: no caller's number, no agent's name. Days dropped together are kept each on its own (a week's Interactions export is split by its Date column; the Data Actions export is one per day, as it totals its period), a day dropped again is written again, and a day that did not change is not. The record is kept until deleted (it holds no personal data). |
| IVR scorecard: the daily record | Under the tiles and above the top 5 lists, as the brand emails' daily table: **DAILY RECORD**, a dark heading row (Date, IVR calls, Within 40s, Deflection, Transfer, Errors, Error rate), the closed months of the year as their totals, *October — daily* between two rules, then the report month day by day up to the report day, the report day in red, and an **Average** row that closes the table, dark with white figures as in the brand emails (the mean of the month's days; each share the mean of the days' shares, as the brand emails' Ans % and SL; the errors over the days with a Data Actions export); a day without a Data Actions export shows – for its errors. The same table is in the IVR Summary Daily Report email and in the card's text description. The drawer says how many days of the month are recorded. |
| IVR scorecard: Download Excel | The drawer's **Download Excel** makes the month's record a workbook for the stakeholders (*IVR Daily Record - Virgin Mobile - Nov 2026.xlsx*), made by the tool itself (`js/ivrbook.js`): **Dashboard** (a navy band, the month's four numbers in cards worked out by formulas from the Daily record, the highs and the lows with their days found by formulas, the data actions that failed most, the earlier months of the year, and three native Excel charts: IVR calls by day, IVR deflection and Transfer to Agent by day, data action errors by day; one page when printed), **Daily record** (a row a day; deflected, the deflection, the transfers and the error rate as formulas; the month to date and the daily average; a bar in each day's calls and colour scales on the shares; filter and frozen headings), **Errors by action** (an action a row, a day a column, a heat map of the errors, the month's errors, runs, rate and share), **Error detail** (every action every day: runs, errors, rate, red from 5%), **Menus** (the top outcomes and milestones of each day, when recorded) and **About** (how each number is counted, where it comes from, the days recorded with who and when). |
| IVR scorecard | On **Emails › Daily brand emails**, the Virgin Mobile and Virgin Postpaid emails have an **IVR scorecard** button when the day's IVR exports are in. It opens the IVR numbers as a picture in a drawer (which says the days of a longer period that had no Interactions export). The numbers, as the WFM team counts them (since 23 November 2026): **IVR Calls** = the rows of the Interactions export of the IVR's flow; **IVR deflection · over 40s** = the calls with no queue (the Queue column blank), less those with a duration from 0 s to 40 s (40 s itself in), of all the calls, rounded to a whole % (as the team's sheet works it out: the blanks, less the 0–40 s ones, divided by the calls), the note under it showing the subtraction; **Transfer to Agent** = the calls that reached a queue (the Queue column not blank), of all the calls (the 60 s and 30 s deflections, counted of all the calls, and the transfers counted from the Users column, were taken out); **Errors** = the data action runs of the flow that failed, of all its runs, Customer Type included, with the number of errors under it (the export's Errors column when it has one; the actions of the flow's own Action Category only, so another category such as *Genesys Cloud Data Actions* and the roll-up rows are not counted). The **Data action errors** box under them lists every action that failed, Customer Type too, each with its errors (red from 5% of its runs) and the share of its runs that failed, the most errors first, so they add up to the tile. The tiles: the calls on the left, as tall as the deflection and the transfers beside it (one above the other), then the errors across the card. The top 5 outcomes (after the first menu) and milestones (without Customer Type, and without those that only say the call reached an agent: ReachedAgent, ReachAgent, a Transfer) are added when the Flow Outcome and Flow Milestone exports are dropped too. **Open in Outlook (.eml)** there makes the *IVR Summary Daily Report* email as the WFM team sends it: that subject, a white card on a light page with a navy header (MC Workforce, the title, the moving Beyond One mark), the card written into the body as text and tables (the tiles, the bars and the errors box in the shape Outlook's Word keeps: sharp at any zoom, and the numbers can be changed before sending; no picture of it), and the Beyond One footer with the Jeddah address; the mark travels inside the file and Outlook opens it as a new mail. The drawer also has **Copy for Teams** (then Ctrl+V in the message box) and **Download PNG** (`IVR-Scorecard-Virgin-Mobile-<day>.png`). The card uses the team's names: *IVR Summary daily report* with the day, **IVR Calls**, **IVR deflection**, **Transfer to Agent** and **Errors**. The picture has a text description for screen readers. |
| Tickets to exclude | The MC Leaders email has a **Tickets to exclude** box for its report day: paste ticket numbers, one a line, or the table from the email. Only numbers of 5 digits or more are read. They are left out of every MC Leaders figure, and the line under the box says how many were read, how many came out and which are not among the day's MC Leaders tickets. Each report day keeps its own list; **Clear the list** empties it. |
| FRiENDi Pay tickets | Also read from the **Ticket Summary Details** export (.csv) and from the FRiENDi Pay lines of the Crystal tickets export, besides the tickets sheet and the pasted table. The tickets export's line in the list says how many FRiENDi Pay tickets it holds. |
| History | The brands' history that 15.8 carries (numbers only: months from Jan 2024 to Aug 2026, fewer for some brands' non-voice, and the days 1–16 Sep 2026) is built in, under this browser's copy and the shared one: a month or day those have keeps their numbers, and the built-in history fills the rest. The Brands' history box and Export history count it too. An imported history file goes into the shared copy, so its months win over the built-in ones; the next day saved shares the built-in history with the team. The meeting kit's demo file leaves it out. |
| Templates and logos | The four brand emails use 15.8's templates and its Virgin Mobile, FRiENDi mobile, FRiENDi pay and Beyond One logos. |
| WFM Daily Review's .eml | The draft carries the day's exports as attachments (16 December 2026): every file the review was made from and the Virgin PostPaid calls export, byte for byte and named as dropped (see Edition 2.0, above); with Mask customer numbers on, not the Interactions export, which has each call's number and caller. |

`js/make_rb.py` puts the 15.8 modules, templates, logos and history into the page at build time (`dt/scorecard.js` is new).
`dt/wfm.js` stays Cadence's own (the WFM Daily Review with the security review's fixes).

## Interaction design: a quieter page, faster work (November 2026)

The approved look is kept; how the pages are worked changed. The brief, with before-and-after numbers, is
[`docs/UX-BRIEF.md`](docs/UX-BRIEF.md). The code is `js/ux.js` and `js/ui6/76_ux.css`; `test/ux.cjs` checks it.

| Part | What changed |
|---|---|
| Explanations | A page's lead, a step's caption and a card's caption sit behind an **ⓘ** next to their title (point at it, focus it, or click to pin it; Esc closes). Status, numbers, warnings and actions stay on the page. **Show guidance** (account menu, Shift H) puts every explanation back; remembered per browser (`mc-guide`). |
| Steps | Supervisors, Quality, Weekly commercial and Performance Review: each step is one line; its cards open when it is next (or always, where they are the working data: who finished, the tables); the chevron or the title opens and closes it (`mc-ux-open:<step>`); a progress bar above says how many are done, with **Go to step** and **Open all**. |
| Tables | A data card's header has **Copy** (a table for Outlook and Excel, and tab text) and, on a long table with no search, **Filter rows**; Team's Copy takes every agent shown on every page; a click on a National ID copies it. |
| Typing in a table | Enter saves and goes down, Shift Enter up, ↑ ↓ move, Esc puts the value back; the cursor comes back to the right box after the page redraws (it was lost after every value). |
| Results | **Show** (Not eligible, Decided by hand, Changed by hand, No earned SR, Below target, with counts); ticks and a bulk bar: Eligible, Not eligible, By the rules (each decision logged, Undo), Copy names, Copy IDs. |
| Quality | Team tabs over the grid (All still there; a search shows every match); a column pasted from Excel is checked, then saved as one logged change. |
| Import, Export, Review | A ready export is one slim line with its Ready chip, the drop zone a slim bar; Export's sheet list and after-download tips are disclosures; Review › People opens as the table; a long list to read shows 10 lines, then Show all. |
| Drawers and Settings | Settings' field notes, the KPI scorecards' explanation and the other drawers' help sit behind an ⓘ beside their label or title (Show guidance puts them back); a person's panel keeps its status lines. How to use, the shortcuts, How this was counted and the forms stay as they are. |
| Keys | ? the shortcuts; g then a letter a page (d w i e q c t r m); [ and ] the month; Shift H the guidance. S and Z stay the presenter's. How to use has a **Work faster** section. |
| Kept | The one-to-one form stays on one page (asked for earlier). No calculation, rule, saved format, email or permission changed. |

## UX round 2: Undo and Redo, and fewer steps (December 2026)

The approved look is kept; two buttons were added. The round's report, with every job measured before and after, the outputs
compared with the baseline and the decisions, is [`docs/UX-ROUND-2.md`](docs/UX-ROUND-2.md). The code is `js/undo.js` and small
changes in the page modules; `test/undo.cjs` and `test/ux2.cjs` check it.

| Part | What changed |
|---|---|
| Undo and Redo | Two arrows before Refresh data (in the account menu on a phone, and when the pages need the room), **Ctrl Z** and **Ctrl Y** (**⌘ Z**, **⌘ Shift Z**), Search, and the toast after a change. One history per person in the tab: the last 50 changes, in memory only (gone after a reload or a sign-out). Every change a person makes that can be put back is in it: people and their fields, links and names, attendance days and corrections, eligibility and adjustments, Quality values, the incentive rules and scorecards, the incentive list, the month close's deadline, due days and contacts, Finish and Reopen, a one-to-one saved, the emails' settings, Settings, the logo, Smart-Link's list, the KPI and IDs files, the history, and the Report builder's own settings. Before each: the person may still make it, the month is not final, its save went through, and nobody else changed it since (only those records are read again; **Keep their change** or **Undo anyway**). Only what a change touched is put back. In a box being typed in, Ctrl Z undoes the typing. Not for the agent; nothing in a preview. Not in it: finalizing or reopening a month, sending, signing, files made, accounts and access. |
| The month close | Each link from the bell, Today and the dashboard lands on its own step (a Supervisors step opened, Finalize focused, the board, the objections, the names to link); after Finalize the toast offers the final result form; step 5 says when the VP's address is missing and opens that box. |
| WFM analyst | A correction's "Choose who" starts on the exact roster name; the Link panel moves on to the next name not on the roster (Skip); Export says which of its four builds are done for the month, and the next one is the main button; the bell says when the incentive file is older than the month's last correction; when the day's exports are read, the toast opens the day's emails; the joining-date check offers **Import hire dates**; a file chosen in a box that does not take it goes to Recognise files. |
| WFM manager | The deduction email opens on the stage that comes next for its month (For review, then Final), remembered in this browser; the switch is still there. |
| Supervisor | The one-to-one form starts an action's owner as the one above it, and the next review date as the last action's due date; Team › One-to-ones has ticks, Select all and **Arrange on this day** (one change, with Undo). |
| Senior manager | Removing a rules set, resetting the supervisor scorecard, the usual incentive list and the Genesys names as names happen at the first click, with Undo (no second click, no dialog). |
| Kept | Every calculation, rule, saved format, email, workbook and permission. The tool still sends nothing and makes no network request. |

After the build, the flows not walked before were walked and measured (section 13 of the report): Match system names and
Duplicates, Reconcile with the old Excel, vacation cover, Saved uploads, opening the shared data (the first admin, and a second
person's access) and an agent's one-to-one (their part, the final, the signature, an objection and its answer). Two bugs were
fixed: a saved file moved to the wrong month and back is back in Build, and Ctrl Z after a supervisor's final no longer takes the
final back from the agent's page (a change sent to someone, or a backup imported, closes the history of the records it wrote).
`test/flows.cjs` runs the walks with their checks and the fixes. Six new entries in the register (R15 to R20) are proposals only.

Then three of them were built (section 14 of the report): the admin's bell counts the accounts waiting for a role (R19); Match
system names has a find button beside each name's picker, the Link panel's search by name, Genesys name or National ID (R16);
and Match lists the people of the teams the exports count, with the others folded (R15). **People › Fix the roster** is new: one
panel that finds what is wrong with the roster (rows that are not people, duplicates, names in the exports nobody matches,
missing or odd National IDs, a status the exports contradict, the IDs file's questions) with the evidence for each. The sure
fixes go in one click, as one change in the history; the others one by one; each can be undone (`js/rosterfix.js`,
`test/rosterfix.cjs`). The next step, every journey re-thought, waits for your approval: [`docs/UX-ROUND-3.md`](docs/UX-ROUND-3.md).

## Beyond One (November 2026)

Since 6 November 2026 the tool, and every deck it makes, wears the **Beyond One** brand: the *Beyond One - Template*
PowerPoint the team's decks are made with, and the company's logos. Only the look changed. Every ID, class, data field,
workflow, calculation, email, workbook, permission and storage format is as it was. The earlier glass layer went
(`js/ui6/97_glass.css` removed); the look was `js/ui6/00_tokens.css` (colours, type, spacing) and `js/ui6/98_beyond.css` as
the last layer, until the glass look of 15 November 2026 (above) was laid over it (`js/ui6/98_glass.css`).

**The idea.** People open this tool every working day, so it should feel like the company's own and stay calm, exact and
quick to read. The template gives it a black and white base, one blue for what can be done, and the logo's pixel squares as
the only ornament. Numbers come first and decoration last.

| Part | How it looks |
|---|---|
| Colour | The template's theme: ink 080808 and white, its blue 0D76BD for links, focus, selection and the current place, and its pixel colours (red, pink, lavender, orange, teal, teal blue) for the series of the charts and as small squares. The brands keep their own colours where a brand is named. Every text colour is at least 4.5:1 on its background in light and in dark, secondary text about 7:1. |
| Type | **Poppins**, the template's typeface (built in from `vendor/fonts`, SIL Open Font License 1.1), for headings, the greeting, KPI figures and the small-capital labels; **Geist** for text and tables, as before. The greeting is light with the name in bold, as the template writes its titles. |
| Navigation | A black sidebar in light and in dark with the white Beyond One logo at its top (the mark alone on the icon rail); the current page has a blue edge. The top bar is solid, with a hairline under it. |
| The moving logo | The logo moves as the company's own animated logo does: its mosaic steps through its eleven frames every 400 ms while the words stay, in the sidebar (and the rail), on the sign-in screen (the panel and the card) and on the Showcase. The frames are a strip the CSS steps through, so the words stay sharp and the logo keeps still on its first frame (the logo as printed) for anyone whose system asks for reduced motion. |
| Surfaces | White cards with a hairline and 12 px corners on a light grey page (in dark, near-black cards on black). No blur, no glow, almost no shadow. Sections are marked by small capitals with a blue square before them. |
| Controls | White buttons with a border and one main action in black (white in dark); a 3 px blue focus ring on every field and control; square chips and pills; buttons press in a little; table rows tint on hover. |
| Sign-in | On a computer, the template's title slide: a black panel with the moving logo and the pixel squares beside the sign-in card. |
| Report builder | Each brand box carries its brand's logo (Virgin Mobile, FRiENDi mobile, FRiENDi pay), and each brand's tab has a pixel of its colour. |
| System settings | Reduced motion, Windows contrast themes (forced colours) and printing are handled; the toolbar colour follows the page (`theme-color`). |

**The decks.** The MC performance Review and the stakeholder overview are made on the
template (`js/bodeck.js`, the kit the tool's decks share); the Weekly commercial presentation is in the team's own template since
14 December 2026 (see the Weekly Commercial Presentation below). The cover is the template's title slide: the black panel with the
logo, the title in a box of colour among the pixel squares. Every other slide has the logo at the top left, the deck's name (or
the slide's section) in small capitals beside a black square at the top right, and CONFIDENTIAL and the slide's number at the
foot. Titles are in capitals with the last word bold, key numbers sit in a flat box of colour, tables have a black heading and
charts are flat in the template's colours. The Beyond One logo on the slides moves too: the template's stacked logo with the
company's moving mosaic, as a GIF, which PowerPoint plays (`js/pptx.js` now writes GIF pictures as well as PNG). The official logos
of Beyond One, Virgin Mobile, FRiENDi mobile and FRiENDi pay are built in (`assets/brand`, turned into `js/bologos.js` and
`js/ui6/05_brand.css` by `python3 js/make_brand.py`). The Weekly commercial deck uses its template's own logos (`assets/template`,
turned into `js/tpllogos.js` by `python3 js/make_tpl_logos.py`).

**Left as they were, on purpose.** The emails (their templates byte for byte), the Excel workbooks and the KPI cards keep
their look, and the tool's logo setting (`js/brand_src.html`, Settings › Logo) stays empty, so none of those outputs change.
The Beyond One logo can go into the workbooks too, on request.

## View as and the Showcase (November 2026)

The admin can open every role's interface, and has a page that tells the tool's story in a meeting.

| Part | What it does |
|---|---|
| View as (admin only) | Account menu › **View as another role…**, or **View** on a Showcase role card: the WFM analyst's, the WFM manager's, the senior manager's, a chosen supervisor's (their own team), the quality team's or a chosen agent's own page, on the shared data, exactly as that role sees it. A black banner on every page says whose interface it is, with **Switch** and **Back to Admin**; Back to Admin returns to the page it started from. The WFM team's daily report stays with the real WFM accounts: no preview shows it, whatever role it shows (no Daily or Report builder tab, no Daily brand emails, no daily data or daily emails in Last data, the dashboard's shortcuts and data status, the bell, Search or How to use). |
| A preview | Nothing is saved while viewing. The data store refuses every write (`store.js`, and the browser's own store), `queueWrite` keeps nothing to try again, and the admin is told when something was not saved. If anything was refused, Back to Admin reads the watched data again and offers Reload. The account menu, the account checks and every record of who did what stay the admin's own (`auth.js`: the pages see the role chosen, the account does not change). Before a preview starts, the admin's own saves are let finish. |
| Showcase (admin only) | **Showcase** in the admin's navigation (`js/showcase.js`): the idea and what Member Care gets from it, in ten sections, built on a messaging framework: the main message (*Member Care's month, in one place*), the challenge (month end ran on people and spreadsheets: 10+ sources of numbers, 7 roles, 1 deadline), the idea in four parts (one source of truth, right before it counts, every number explained, the month at a glance), what Member Care gets (time back for people, fewer errors and disputes, fairness people can see, the month at a glance, no single point of failure, private by design), a page for every role (before and with Cadence, with View), today's figures (the dashboard's cards and a few counts from the shared data: totals only, never a name), trust, what changes, time back for Member Care (the hours each role gets back, as the team set them: 5 hours a day for the WFM analyst, 3 a day for the WFM manager, 2 a month for each QA, CT and TS supervisor and manager; with a month of 22 working days of 8 hours, 188 hours a month, 2,256 a year, 282 working days; a number can be changed while presenting and **Reset the hours** puts them back), and what's next. It never explains how files go in or out, nor the WFM team's daily reports (they stay internal). **Present** shows it full screen, one section at a time: ← and →, Home and End, **N** for the speaker notes, Esc to end. A role's View opens that interface live, out of the presentation. Other roles do not have the page; a link to `#/show` says it is not one of theirs. |
| Line figures | The Showcase's animated line figures (an app in layers, layers settling into one stack, sieves for the checks, a loupe for every number explained, a chart drawing itself for the month at a glance, a hub for the roles, a vault, a laptop) are [hairline](https://www.npmjs.com/package/@lucasmarkes/hairline) 0.5.1 (MIT), built into the file from `vendor/hairline.js`, its SHA-256 checked by `npm test` like GSAP's. They are drawn only while the Showcase is open, answer the pointer, and keep still with reduced motion. |
| How it was written | The brand skill's messaging framework gave the structure; the copy follows plain-language rules (no slogans, numbers that can be checked); hairline gave the figures; Beyond One's look and Poppins carry over from the rest of the tool. |

## The name: Cadence (November 2026)

The tool is now **Cadence** · Member Care performance: in the page title, the sign-in page, the sidebar, the footer, the
Showcase, the decks it makes (their application name; a deck made before the rename is still recognised as the tool's own),
the launch deck (*final/Cadence - Overview.pptx*), the meeting kit, the demo file and the video. The file is
*final/Cadence.html*. Unchanged on purpose: the data folder and every stored key (*MC Data*, `mc-report-builder`,
`mc-theme`), the names of the workbooks and emails (*MC Monthly Report*, *MC Monthly Deduction*…) and every email template.

## unslop (November 2026)

[unslop](https://github.com/MohamedAbdallah-14/unslop) (MIT) is installed for Claude Code: its six skills (`unslop`,
`unslop-file`, `unslop-commit`, `unslop-review`, `unslop-reasoning`, `unslop-help`) and its command-line checker
(`unslop --deterministic`), pinned to commit eaa3b92 in the environment's setup script; its always-on hooks are not installed.
Applied to the tool: every string of the page went through the checker (about 1,300 of them are sentences), and it found no
AI tell in the interface, so the wording stays. The judgment pass the skill describes changed three lines: the Showcase's
opening (three "every" clauses in a row), the same promise in the launch deck's notes, and the IT note's list of four
"no"s. "Showcase" is on unslop's word list but stays, because it is the page's name.

## The KPIs worked out in the tool (November 2026)

No KPI file is uploaded: the tool works every KPI out itself, and nothing asks for one.

| Part | What changed |
|---|---|
| Where the KPIs come from | Adherence, AHT, days under target and tardiness from the Genesys exports and the attendance; Quality Observations, FCR and Empowerment from the quality team's Final EVAL; DRC-CSAT is one number for the month (Quality); the month's figures (Service Level and the like) and one person's values are typed in Review › KPI results; the CT workbook's Utilization as before. |
| The month close | The **KPI file in** step is gone, so it is never late in the bell: the exports (day 2), the Final EVAL (day 3), then the results, the objections, the one-to-ones, the review and the final as before. |
| No more asks | Import, How to use, the WFM analyst's shortcut, the checks (*KPI values missing* now says where each value comes from), the KPI results page, the DRC-CSAT box, the data strip, Reconcile and the scorecard editor (*Entered value*, *Typed per person*) no longer ask for or name a KPI file. A KPI file dropped by mistake is still read. |
| The bell | A line with both **Mark done** and **Open** keeps both buttons whole, side by side; Open used to fall into the dot's column and was cut. |
| Results › How | Explains the month on the screen; it opened the month in Build before, so another month said there was nothing to explain. |
| Showcase | "1 month of history", not "1 months". |
| How this was counted | Fits the agent's panel (600 px) and the How drawer: the steps may shrink, the KPI names and headings wrap, and on a phone only the table scrolls sideways; **Who earns it** shows each mark once (it showed ✓ ✓ and ✗ ✗). |
| How this was counted, in fewer words | Each step is a short line or two. A number reads *before → after* only when the rounding changed it: *Points add up to 3.90* (was *The points add up to 3.9 → 3.90 (rounded to 2 decimals)*), *3.90 ÷ 5 = 78%* (was *78%, rounded to a whole % → 78%*), *Earned = 1000 × 95.5% × 78% = 744.55 → 745 SR (rounded)*. The checks say what they need (*final 78% (needs 80%)*, *21 days attended (needs 5)*), the result says *Not eligible: 0 SR paid (745 SR calculated)*, and the lines of each step sit right under its title. Nothing is counted differently. |

## The meeting kit (November 2026)

**final/Meeting kit/**: twelve weapons for the meeting where the tool is presented, made from the made-up test data only.
`bash tools/meeting/build.sh` makes them again from the current build (`tools/meeting`: the demo file, the video, the papers).

| # | Weapon | What it is |
|---|---|---|
| 00 | Start here | The twelve in the order they are used, and four rules (keep the tools hidden, show made-up people, let the room give the numbers, end with the ask). |
| 01 | Meeting-room checklist | The day before, 30 minutes and 5 minutes before, and what to do when something fails. |
| 02 | Who is in the room | For each person: what they worry about, the sentence to say, what to show, the likely question and its answer. |
| 03 | Demo run sheet | Twenty minutes, minute by minute: the idea and the benefits on the deck, the proof in the tool (the month at a glance, the checks, how a bonus was counted, every role, what it gives back), the ask; what to click, what to say, the way round each failure, the keys. |
| 04 | Hard questions | Twenty-three questions with short answers that are true today (accuracy, privacy, continuity, access, rollout). |
| 05 | Demo file | The tool itself on a made-up month (`make_demo.py`): opens on any computer as a made-up admin, with no folder and no sign-in; the September 2026 close on 8 October; every page, View as and the Showcase; light for the projector; nothing saved, not even in the browser (its storage lives only while the page is open). |
| 06 | Live drop pack | A spare: the four made-up Genesys exports of September 2026, only if someone asks how the numbers get in. |
| 07 | Spotlight and zoom | For the admin, on any page: **S** a spotlight that follows the pointer, **Z** a zoom where it points, **+** and **-** for the size, **Esc** off (while presenting, Esc first takes them off). |
| 08 | Time back | A Showcase section with the hours each role gets back, as the team set them (5 hours a day for the WFM analyst, 3 a day for the WFM manager, 2 a month for each QA, CT and TS supervisor and manager): 188 hours a month, 2,256 a year, 282 working days, more than one full-time person. A number can be changed live; never saved. |
| 09 | Backup video | About forty seconds with captions (`make_video.cjs`): the month at a glance (the senior manager's dashboard), the checks, how a bonus was counted, a supervisor's team, an agent's page in Arabic; the month's files go in off camera. Each role is shown signed in as itself, so the meeting tools never appear. |
| 10 | Leave-behind | One page for the room: the idea, what Member Care and each role get, privacy, what comes next. |
| 11 | IT and security | One page for IT: where the data goes, the controls, the known limits, what is asked of IT. |
| 12 | Pilot proposal and follow-up email | The ask (the November close, with its steps, success measures and risks) and an Outlook draft (.eml) that carries the leave-behind and the proposal. |

The papers for the room (10 to 12), the video and the deck never name the admin's meeting tools.

## The design: Option A, by Apple's guidelines

The layout, navigation, words and behaviour below still hold. The colours, type and surfaces are now Beyond One's (above),
so where the table says orange, grey fills or frosted, read the blue, white and black of Beyond One.

Option A was chosen from three samples and built by the rules of Apple's Human Interface Guidelines (as the
[apple-design-skill](https://github.com/dickwu/apple-design-skill) reviews them). What changed, and the guideline behind it:

| Area | What you see now |
|---|---|
| Look | Light: the system grey background, white cards with 16 px corners and a soft shadow, Apple's status colours (green, orange, red, blue) for good, warning, bad and information. Orange is kept for the main action, the current place and progress; text is contrast-checked (small text close to 7:1). Titles and numbers use **Geist**, body text the system font (San Francisco on a Mac or iPhone, Geist elsewhere). |
| Appearance | **System**, **Light** or **Dark**, chosen in the account menu (everyone, on a computer and on a phone), in Settings (the people who build the month) or with Search ("dark", "light", "theme"). System, the first choice, follows the computer and changes with it. The choice is kept in this browser (the `mc-theme` setting, as before) and applied before the first paint (`js/theme_boot.html`). Apple's guidelines prefer no setting of an app's own (*dark-mode*); it is offered because it was asked for. Increased contrast and reduced transparency in the system are followed. |
| Navigation (D1) | A frosted sidebar with each role's pages in the role's own order, icons in orange, Search at its top; a 72 px icon rail below 1,280 px (remembered in this browser). On a phone: a tab bar with every page when there are five or fewer (only the admin, with seven, gets **More**), no tab bar for a role with one page (the agent, the supervisor, the quality team), and How to use and Settings in the account menu (*tab-bars*: no overflow tab when everything fits). |
| Toolbar | Frosted; the page's large title moves into it as the page scrolls under it. The bell, the **reporting period** on every page except Build (D13; a final month shows a lock and is read-only), How to use, Settings and the account menu; on a phone the account and period menus open as sheets from the bottom. |
| Words | Buttons, menus, tabs, segmented controls, sidebar items and column headings use **title-style capitalization** ("Build the Month") on screen (`js/caps.js`); the emails, forms, files, toasts and the one-to-one forms keep their words exactly. |
| Controls | Grey-filled buttons and one orange filled main action; segmented controls with a white thumb for tabs and choices; pop-up buttons with the system's double chevron; fields with a 3.5 px orange focus ring; capsule chips. |
| Tables | Alternating rows instead of lines between rows (*lists-and-tables*), headings that stay on top. |
| Materials | Blur only on the layer that floats over the content: the sidebar, the toolbar, the tab bar, menus, popovers and the toast; the content itself is solid (*materials*). |
| Dashboard (D2, D6) | The first page of the admin, WFM analyst, WFM manager and senior manager: greeting, quick actions for the role, six KPI cards three to a row (Agents, Adherence, AHT, Absent days, Deduction minutes, Final %) with the change against the month before as a chip and a six-month sparkline, **Month close** with the senior manager's five steps only (a ring for how many are done, each step's state and due day, what is yours next), the trend chart (measure, team or brand, legend toggles, table view, keyboard), what needs attention, the lowest adherence and data status. Built only from data the tool already had. |
| Build (now WFM team › Import, Review, Export) | The month's steps are tabs of the WFM team page (see the second round below). Import shows what the workbook needs, a **session-only import log** (D7) and the **saved uploads**. Review opens on a **Checks** tab (D5) with five filter tiles; each check expands to what happened, why it matters and what happens until you act, and decisions are made in place (Link… opens a side panel). Build readiness lists the three real blockers. **Build the Workbook** asks first (Cancel has the focus), shows honest progress, then says "Saved … at 09:21. Nothing was sent or uploaded." Email steps record "Copied" or "Downloaded" with the time; the tool still never sends. |
| Team | A filter bar (brand, team, supervisor, search) with removable chips, Clear all and a line saying what the filters affect; tabs that keep the filters (Agents, One-to-Ones, Attendance, Objections, Calls, Team KPIs, Waiting for approval); a sortable agents table with eligibility and one-to-one badges, 25 per page (D11); a row opens the agent's panel and Esc returns to the row. Team KPIs show only the scorecard's KPIs. |
| Results, Supervisors, WFM | Finalize goes through a dialog that says what locks. The Supervisors page has a local list of its sections. The WFM analytics measures are tiles; the one shown below is tinted. |
| Motion (D9) | Still for everyday work (*motion*: nothing moves on what is done many times a day; a page or tab rises in only the first time it is shown in a visit). The dashboard's numbers count up on the first load of a visit and its rings fill; a finished build has its moment; progress bars (the Supervisors card, the month close) grow from where they were last shown, and a redraw with the same numbers stays still. On a phone a drawer swipes away to the right and the More sheet down, from where the finger lets go and at its speed: a flick closes from anywhere, a slow pull past half closes, anything less goes back (GSAP, Apple's momentum projection). Scrolling is the browser's own. Reduced motion turns movement into 120 ms fades. |
| Kept from before | "Not one of your pages" for links to a page the role cannot use, a leave-page warning only while a file is read or a save is in flight (D14), and "Try again" on a failed save. |

## October 2026 additions

| Area | What you see now |
|---|---|
| System names | **Match system names** (People) lists every Genesys name nobody matches, with the clear matches ticked: one click applies them all, the rest are picked from the registered system names (a list on every System name cell, no typing). Undo puts everything back. |
| Duplicate names | **Duplicates** finds people listed twice (one National ID or one Genesys name on two people, a system name that is someone else's name, the same name, two spellings of one name) and shows each group side by side; **Combine** keeps one person with every name they are known by, decided one by one or all the sure ones at once. The name shown everywhere is the system name. |
| How it is counted | The rules drawer has a **How it is counted** section (scheduled and late days, the absence penalty, the fewest days for the incentive, a KPI with no value, a value exactly on a band, ranking and Final % rounding, whole SR, the critical errors that stop the incentive); the pill says when a setting differs from the default. By default a percent KPI is rounded to a whole % before it is ranked (94.99% → 95%, half up as Excel shows it) and so is the Final %, as the old incentive files did; the days % is never rounded, because the old files pay with the exact days. Rules saved before this default follow it too, unless the senior manager picks "not rounded" again; final months keep their numbers. Every person's panel, and **How** beside each Final % in the results, shows **How this was counted**: each KPI's value, band, rank and points, the days, and the checks that decided eligibility. |
| One drop zone, Recognise files | **Build › Import** takes all the month's files in one drop: the Genesys exports and attendance sheets fill the month; the Final EVAL goes to Quality for its month, the KPI file to KPI results, the old Excel to Results › Reconcile, the incentive data of an open past month to the history. Anything that could do harm where it lands, or that needs a decision, opens **Recognise files**: what the file is and why (Sure, Likely, Not sure), its month (and when its name and content disagree), who in it is on the roster, and *Use it for …* the page that takes it. A drop anywhere on the other pages, Search › *Recognise a file* and *What is it?* on any rejected file open it too. It is worked out on the computer from the sheet names, columns, titles and dates (`js/recog_core.js`, in the parse worker): nothing is uploaded, and a choice is remembered by the shape of the columns only. |
| Reconcile with the old Excel | **Results › Reconcile with the old Excel** (it replaces the parallel run) takes up to three old files at once (the final incentive workbook, the final result, the incentive data workbook, the deduction workbook) or the results table pasted from the email. The final incentive workbook (the October 2026 layout) is read sheet by sheet and block by block: who is paid from the Virgin and FRiENDi sheets (0 with the Comment for someone not eligible), and from each person's department sheet the Final % the amount is worked out with, the days, the base (target ÷ days %) and every KPI with its ranking; the band tables are never read as people. Each file shows what it is and the month it holds (the deduction workbook named 2026-08 holds Sep 2026). Every person is lined up by national ID, then by name, and every difference is grouped by its cause (`js/recon.js`): no value in the tool, no scorecard for the team, an own incentive base, days taken off for absences (with the rules that fit and what the chosen one does to every absent person), days counted differently, a different Final % (with the KPIs that have no value, and with the final workbook the KPIs it ranks otherwise: "Contact Rate: 95 ranked 5 in the old Excel, 95 ranked 4 in the tool"), not eligible in the tool, not paid in the old Excel (with its Comment), other Genesys numbers, rounding. Someone the final workbook works out but lists on neither the Virgin nor the FRiENDi sheet has their worked-out amounts compared; a Final % or amount on the Virgin or FRiENDi sheet that is not their department sheet's is listed as a slip of the workbook. The senior manager or an admin fixes the cause (**Use these bases**, **Use this rule**) or takes the old value as a logged adjustment, each with Undo; the deduction workbook's typed-over Diff cells and the old workbook's slips are listed; everything exports to Excel. |
| Months in the job, absence penalty | **Who earns the incentive** has **Months in the job** (6 by default): the incentive starts with the sixth full month in the job; the month they joined counts only when they joined on the 1st (joined 1 Jan 2026: from Jun 2026; joined 18 Jan 2026, six months done on 18 Jun: from Jul 2026). It reads the **joining date** on the roster: a "Joining date" column in the roster file (18/01/2026, 2026-01-18, 18-Jan-2026 or an Excel date), HR's hire date file (below) or the person's page (Edit); the roster export has it. Without a joining date the rule is not checked, and Checks lists who has none. Results, How this was counted and the person's page say "joined 18 Apr 2026: earns from Oct 2026". 0 turns the rule off. The **absence penalty** (How it is counted) takes N days off the actual days for each Absent day, never for SL, AL or another leave: with 3 (Member Care's rule: one absent day costs 4 days in all), 22 scheduled and 1 absent gives 21 − 3 = 18 counted days. |
| Joining dates from HR | **People › Import roster** also reads HR's hire dates and changes **only the joining dates**: a workbook (*MC_hire_date.xlsx*: Full Name, Colleague ID on SF, National ID, New Username, First, Middle and Last Name, Position, Hire Date) or HR's email itself (*FRiENDi Champions Hire Dates.msg*: Employee ID, Employee Name and Hire Date in a table in its body, read from Outlook's text of it, a cell a line; day-first dates such as 28/3/2024; an empty cell does not shift the rows after it; the greeting and the signature are not rows). Each person is found by National ID (never the Colleague ID, an employee number), else by the email (New Username), else by the full name, by the first and last name alone, or by a name spelt another way when one person without a National ID comes clearly closest. An employee number (Employee ID, Colleague ID) is shown, never matched. Anyone found by name or email has a box to untick before saving (the FRiENDi email has no National IDs, so everyone in it is found by name), and Save counts only the people still ticked. The preview says what changes before anything is saved: the new dates, the changed ones (old → new), those already right, who is not on the roster (with their position: not added), a name that finds someone with another National ID (two people: nothing changes), a person twice, a row without a date, and the active people still without a joining date, the file's brand first. Names, National IDs, brands and teams stay as they are, nobody is added or taken off, and Undo puts every date back. Recognise files calls it *HR's joining dates* (an email too, when its body has the table) and sends it there; dropped on WFM team › Import it opens Recognise files (any other email stays the Teams Distribution). A sheet formatted down to row 1,048,576 is read only as far as its last value, so it opens as fast as its data. |
| Supervisors page | The top card shows only each supervisor and how many of their agents are finished; the month close steps fold away lower on the page (their deadlines are in the bell). |
| Every department's incentive | The scorecards follow the September 2026 incentive file for every department: CC, SM, CT, the QA and WF specialists, **TS** (Tele Sales: Quality Observations, Customer Feedback / Wrap-up Code, Utilization, Contact Rate, days under target; base 1000 SR), **DE** (Digital Experience champion) and **OP** (SPVs / leaders: Team Performance, Service Level, AHT, Quality of Work, Staff Satisfaction MC; base 1600 SR for Virgin, 1000 SR for FRiENDi), plus a card of their own for one role: **OP-DIG** (Digital Manager), **CT-SPV**, **CT-CCM** (Complaint and Control Manager), **CT-SGM** (Complaint Management & Service Governance Senior Manager), **QA-MGR**, **WF-MGR** and **DE-MGR** (these three pay 1600 SR, as the final October 2026 workbook does; a card's base cleared by hand stays the brand's). A role's card is set on the person's page (Edit › Scorecard) or with a "Scorecard" column in the roster file (the card's key or its name). **Team Performance** is the average final % of everyone under the person (the people they supervise on the roster's Supervisor column, the people those supervise, and so on), counted once their team is. **Month figures** (Review › KPI results): one number per brand, typed once a month, for the KPIs that rank a figure of the whole floor (Service Level, Floor QoS / Empowerment, AHT, Resources Adherence, Utilization, Digital resolution time, Complaints resolution time; with none typed the KPI is left out); a card ranks All brands (the all-brands figure, or the brands' average) or, for the QA specialists, the person's own brand. **Typed by hand**: a value for one person that is in no file (Staff Satisfaction, Digital projects, CST compliance…) wins over every source; NA means the KPI does not apply that month and ranks 5, as the file has it (How it is counted can leave it out instead). AHT and other seconds KPIs are ranked on whole seconds (150.29 s as 150, 159.97 s as 160), as the file shows them. A card can have its own base per brand (Scorecards › Base for this scorecard); the order is the person's own base for the rules' months, their own base on the roster, the card's base, the brand's. Rules saved before keep their cards and get the new ones; the QA and WF cards take the month figures. |
| Quality | The Quality page is the quality team's Final EVAL template, one table per team: Call QA, Ticket QA / Empowerment Utilization, Call Reason & FCR Accuracy and the Final Score (their average until someone types it); CT has the Evaluation score. **Call QA is Quality Observations** in the scorecards, not the Final Score (CT, with no Call QA: the Final Score); months saved before count Call QA too while they are open, and a final month stays as it was finalized. **DRC-CSAT** is one box: the score typed once counts for every agent whose scorecard has it (Undo in the toast). The EVAL template downloads with IDs. |
| Agent page | A month box with back and forward arrows to see any month the agent has (English and Arabic). |
| Deadlines | No banner or strip on the pages: the bell (every role) holds the to-do list with what is late and due soon, and a late item shows once a day as a toast. |
| Emails | One **Emails** tab on the WFM page for the WFM manager and the WFM analysts: the four daily brand emails and the month's deduction and absences emails, all editable (Edit in the preview) and sent the same way (copied or opened in Outlook; the tool sends nothing). |
| How to use | A guide for each department (WFM analyst, WFM manager, senior manager, supervisor, quality, agent in English and Arabic, admin). |

## October 2026, second round

| Area | What you see now |
|---|---|
| WFM team | Build is no longer a page of its own. One **WFM team** page holds the month's build and the WFM pages as tabs in three groups: **This month** (Import, Review, Export, Emails), **Every day** (Daily, Report builder) and **Insight** (Analytics, Agents, Interactions). Each role sees its own tabs, each tab says what it needs (4/4 exports, checks to look at, built, emails to send), and Build Excel and the month sit in the header. The sidebar's WFM team opens on the tab last used there. |
| Emails | WFM team › Emails › **Deduction and absences** is the WFM team's place for the month's deduction email, for review or final, from the **shared month** (with the supervisors' corrections) or from **this build** (or a dropped workbook). The **incentive email** is the senior manager's: **Supervisors › Incentive email** (a tab of the Supervisors page, and steps 1 and 8 of its month close), for review with its deadline and then final, to the champions. The final has its usual body: what changed since the review is shown to the sender to check, never in the email. Its attachment is the incentive file the WFM analysts build (WFM team › Export › Build incentive file): each build is kept with the shared data (Saved workbooks), so the month's newest file shows on the senior manager's page by itself; an edited file can be dropped there instead, and the recogniser sends a dropped incentive data workbook there. The review copy is kept per month to compare the final with, and the month close's steps say when each was copied or downloaded and by whom. Both emails use a card look close to the WFM team's own emails; **Classic look** brings back the plain email. |
| Vacation cover | The WFM manager ticks a WFM analyst who is on vacation and has the analysts' tabs and permissions (Import, Review, Export, Report builder, Settings) until it is unticked; an analyst ticks the WFM manager and has the manager's pages (Results, adding the interactions). The tick is shared, says who ticked it and since when, and is logged (`cover/now`); it counts only while that account is there with that role, and a stale tick can be cleared. The person on vacation sees "You are marked as on vacation" and an **I am back** button. |
| Saved uploads | Every Genesys export and supervisors' attendance sheet dropped on Import is kept as it was dropped, under the month of its own rows: in the data folder as locked files (`upmeta/`, `upfile/`), with the online page's data, or in this browser (IndexedDB). After a sign-out or a reload the latest month is back in Build by itself (not a month older than the one being closed: Build then starts empty for the new month). **Import › Saved uploads** lists them by month: load a month into Build, move a file to another month, replace it, delete it. A newer export replaces the saved copy of the same kind and month; another month's files stay saved. Taking a file out of Build deletes its saved copy (Undo brings it back). |
| Saved workbooks | Every build is kept as a locked copy with the shared data (`repmeta/`, `repfile/`): **Export › Saved workbooks** downloads the latest of each workbook for each month again (the monthly workbook, the incentive file, the workbook for higher management, Smart-Link's file), or deletes them. A plain copy in **MC Data › MC Reports**, to open in Excel from the folder, is off unless chosen in the build dialog, which says anyone who can open the shared folder (agents too) could open it. |
| No schedule | Someone the month's Schedule export has no day for, and with no attendance, is left out of every sheet of the monthly workbook and the incentive workbook (the Overview names them), of the months the tool saves, and of every Excel export; **Review › Checks** names them, and asks to check the names when the Schedule export has names nobody matches. The teams set up as having no Genesys data (the incentive's 100% adherence teams, CT by default) are never left out, and a month of leave counts as a schedule. **Settings › Leave out people with no schedule** (on by default) puts everyone back. The roster keeps everyone. |
| Attendance tab | Team › Attendance filters by department with chips (CC, SM, CT, QA…, several at once, each with its count) and hides the people with no schedule unless **Show the N people with no schedule** is ticked. |
| Dashboard | **Month close** shows the senior manager's five steps only (results on the agents' pages, the one-to-ones email, the review, finalizing, the final form), each with its state and due day. Recent activity is gone, and so is the Supervisors page's Changes by hand. |
| Manage accounts | Every account record in the data is listed, an old one with no username too; a search box and role chips with counts; **Edit** changes the name, username and email; access records left without an account, and account files that could not be read, are listed under **Records with no account** and can be removed. |
| Report builder | Resting the pointer on a brand box (Virgin Postpaid, Virgin Mobile, FRiENDi Mobile, FRiENDi Pay) shows its email small and whole beside it; the keyboard focus does too. |
| Look and motion | Every page and tab rises in the first time it is shown in a visit, as the dashboard does; every box answers the pointer (panels deepen their shadow, tiles rise 2 px). Fields have a blue focus ring and lists are readable in dark. Nothing moves with reduced motion. |

## October 2026, third round

| Area | What you see now |
|---|---|
| Deduction attachment | **Save attachment** on the deduction email gives *MC Monthly Deduction - Sep 2026.xlsx* with two sheets only, laid out like the old Monthly Deduction file, values only: **Attendance Report** (each person's day codes for the month, late days as Attend; **Tardy** as the attendance sheets count it, for everyone, CC too (never the Monthly Deduction's Total (min)): their Tardy column, which is the sum of the late minutes typed on the days, counted over the period's own days only (since 15 December 2026: a sheet of the whole period, or each month's tab, is split at the period's first day by its day cells; a sheet whose late minutes are only in its Tardy column counts that column, a month before's less what its own deduction already counted of its first days, said in Review Notes); then the counts: AL, SL, Paternity, Compassionate, EID / National Day, ML, Unpaid, Absent, Attend, scheduled and actual days) and **Monthly Deduction** (each day's Sched., Actual and Diff in minutes, Diff in red when above 0, and the Total). Months saved from now on keep each day's scheduled and actual minutes for it (`ds`, `da` on the month's deduction rows); a month saved before shows its total only, and the sheet says how many people that is. |
| Month close and Activity | The Supervisors page has no Month close card and no Activity box any more. The month close's due days stay as a settings card there (the senior manager sets them), each step's reminder is in the bell with **Mark done** (and Undo in the toast for a tick by mistake), and the dashboard keeps the senior manager's five steps. |
| WFM team › Data | A **Keep** group with one tab, **Data**, for the WFM manager, the WFM analysts and admins (`js/backup.js`): **Export all data** puts every record the tool keeps (the roster, the months, results, forms, rules, settings, emails and the rest; the kept files only if ticked) in one *.mcbak* file locked with a password chosen there (PBKDF2-SHA256, 250,000 rounds, AES-GCM). Accounts, passwords and keys are never in it. **Import data** opens such a file with its password, shows what is in it by kind, then writes every record back (the same records are replaced, nothing else is removed). |
| Attendance templates | For the departments whose supervisors take attendance by hand (**Settings › Attendance template for**: TS, MG, CT, QA, DE, WF by default), the tool makes one workbook a month for each supervisor (`js/atttpl.js`): **Attendance** has a row per exception only (Date, To for several days, Name from a list, ID filled in, Type from a list, Minutes late, Note), **Team** lists their people with their weekly days off (Fri, Sat unless changed), first and last day, and a hidden sheet names the month. Every day not written down counts as a working day; weekly days off count as OFF. **WFM team › Import › Attendance templates** downloads each supervisor's file for any month, or all as one .zip; a supervisor gets their own from **Team › Attendance › Get the template**. The filled file goes on Import like any attendance sheet; rows it cannot use (no date, another month, a name not on the Team sheet, a day written twice) are listed on the Import card. |
| CC and SM from Genesys | CC and SM need no attendance sheet: their days come from the Schedule and the Agent Status Timeline, as their supervisors already take it from Genesys (signed on: Attend, or the late minutes; no sign-on: Absent; a leave in the schedule: that leave; no shift: OFF). With templates or sheets dropped, the people they list are taken from them and everyone else from Genesys; only people of the template departments that nothing covers are called missing. Genesys shows a sick day as absent, so supervisors still correct SL on Team › Attendance. |
| Opening the shared data | Choosing MC Data now shows **Opening the shared data** with what it waits for and the seconds; after 10 seconds it says what usually holds it up (MC Data in OneDrive or SharePoint with its files not on the computer yet: *Always keep on this device*; a network drive). **Open the shared data** (the browser asks once per visit) shows **Allow the shared data** with where the browser's question is (a box at the top of the window, or an icon in the address bar) and *Choose a different folder* as a way out; an answer of no says so. A folder that does not answer in 20 seconds, a cancelled folder choice, a browser not allowed to open folders, and a data folder whose files cannot be read yet each say so with what to do, and the last is never offered to be set up again. Each file read gives up after 30 seconds, and other people's changes are looked for only after the sign-in, so a big folder no longer holds up the opening. |

## October 2026, fourth round

| Area | What you see now |
|---|---|
| Attendance templates | One template per **department** (TS, MG, CT, QA, DE, WF as set in Settings), split by supervisor only when a department's people have more than one supervisor in the roster: *Attendance - Oct 2026 - TS.xlsx*. Each looks like the tool's other workbooks (the title and the logo in row 1, a line under it, navy headings, yellow cells to fill, printed one page wide) and opens on a **How to fill** sheet: the steps, examples (a late day, an absence, a leave from a date to a date, a day off), what each type is for, and what turns a cell amber or red (Late without minutes, a To date before the Date, minutes on a day that is not Late). Every cell to fill shows a tip when chosen. A leave over several days keeps the person's weekly days off as days off. **Every supervisor** gets their department's template from Team › Attendance › Get the template or Search (every department's when their account is not linked to agents yet; none when their team comes from Genesys). |
| One-to-one form | The PDF fits on **one A4 page**: the same parts (details, results, follow-up, discussion with the root cause and the agent's comments side by side, actions, the supervisor's final, signatures), tighter; a form with very long writing shrinks a little, and only one that still does not fit runs on to a second page, so nothing is cut. The final form is as it was. |
| No IDs in the email attachments | The deduction email's workbook has no ID column (Name, Team and Dep first). The incentive email's workbook is the saved incentive file (or Build's) without the ID column (Build's own export keeps it); a dropped incentive workbook is attached with its ID columns emptied. The email bodies are as before. |
| Still reading | After the sign-in a pill under the toolbar says **Reading the shared data… N files** until the first read is in, **Putting Oct 2026 back in Build** while the saved uploads are opened, and **Reading 3 files…** while dropped files are read; the dashboard, Team and Supervisors pages say they are still reading instead of "No months yet". |
| Overview deck | **final/Cadence - Overview.pptx**: the Showcase as a deck, told and drawn as it is (November 2026). Nine slides, one for each section of the stand-alone Showcase, in its order: every bonus counted right (the made-up champion's ticket, 764 SR), the challenge (9 scorecards, 7 KPIs, 10+ sources), the five steps with the result bar, what moves her bonus (the engine's own what-ifs: 764, 745, 0, 0, 382 and 0 SR), checked before it counts (and 100 people at the same time), the receipt in English and in Arabic, every role has its own interface (the eight roles, with the complaint, digital experience and quality managers, in two rows of four), trust, and what's next. In the Showcase's look in Present: each slide a white card with soft corners on its sky gradient, the black square and the strip of the logo's colours, a label with a blue square, the title in capitals broken where the Showcase breaks it, the lead in grey, light cards; Poppins. Titles, words, cards and tiles are PowerPoint's own text; the ticket, the steps, the scorecard, the receipts, the role icons and the line figures are the Showcase's own drawings. The words and the speaker notes are read from the Showcase itself, so the two say the same. CONFIDENTIAL and the number at the foot; every slide fades in and its parts rise in. `bash tools/deck/build.sh` makes it again: the Showcase from the sources, its parts (`tools/deck/showcase_shots.cjs`), then the deck (`tools/deck/make_deck.cjs`). Made-up data only. |
| Technical deck | **final/Cadence - Technical.pptx**, for the Technology Operations and Cybersecurity teams (November 2026), in the overview deck's look (the shared look is `tools/deck/look.cjs`). Thirteen slides, every fact the code's and the October 2026 security review's: one file, no server, no network; six numbers (1 file, 0 servers, 0 web requests, 7 roles, 100 people at once, 31 security checks); the architecture (the browser, Cadence.html, the MC Data folder, the `_changes` markers); the technology (HTML, CSS and JavaScript with the browser's own APIs; its own readers and writers; build and test, not shipped); the data and how each part is locked; the data flow (import, check, count, review, out as drafts: Cadence sends nothing); access (the roles, and that all staff share one data key); the key hierarchy (PBKDF2-SHA256 600,000 rounds, RSA-OAEP 2048, AES-256-GCM per record bound to its path); the no-network rule; the review's nine areas; the 31 automated security checks and the 43 browser suites; operations; and what stays open with what would close it. Speaker notes on every slide; tables and diagrams are PowerPoint's own. `bash tools/deck/build.sh` makes both decks (`tools/deck/make_tech.cjs`). |
| Employee journeys | **final/Cadence - Employee journeys.docx** (December 2026), 18 pages: every role's journey through Cadence, from the first day to the end of the month (the admin, the WFM analyst, the WFM manager, the senior manager, the supervisor, the quality team, the agent, and a new person getting in). For each step: where it is, what the person does, what Cadence does for them, what they get and who is next; the month close drawn day by day; who hands off to whom; and the effort each job took in the walker on the made-up month. Made-up names and numbers only. Made by `tools/journeys/make_journeys.cjs` from the tool's own guide and month close. |
| Functions and processes | **final/Cadence - Functions and processes.docx** (December 2026), 29 pages: every function of Cadence (54, in seven parts: the platform, the roster, building and counting the month, emails and corrections, every day and every week, the month close and the people, accounts and meetings) and the process behind each: who uses it, where, what it takes in, what it gives, where it is kept, the code, the steps it runs and its rules (the deduction, adherence, attendance counts, KPI ranks, the final %, the incentive and eligibility as the engine counts them). Two diagrams (how the pieces fit, how the month is counted) and every kind of record in the shared data. Made by `tools/functions/make_functions.cjs`. |
| UI and UX | **final/Cadence - UI and UX.docx** (December 2026), 27 pages: the interface and the experience. The ideas behind it and the three design decisions it is built on (Option A, Beyond One, glass), the look (the ground and the glass, every colour token in Light and Dark, type, shape and space, depth and the layers, Less transparency), the bar and each role's pages, the patterns every page is made of (the Dashboard, numbered steps, tabs, tables, panels, dialogs, toasts, the board, files in), each role's interface with a picture, how it is worked (Undo and Redo, what asks first, Search, the keys, typing in tables, feedback), the words, motion, the sizes, accessibility, how the experience was measured in rounds 1 and 2 and the round 3 proposal, and where it lives in the code. Screenshots of made-up people. Made by `tools/uiux/make_uiux.cjs` (helpers shared in `tools/dockit.cjs`; the newer screenshots in `tools/uiux/shots`). |
| Backend | **final/Cadence - Backend.docx** (December 2026), 18 pages: what Cadence has instead of a server, and how it works underneath. What stands in for each part of a usual backend and the architecture; the build and what the page does as it opens; the 64 modules; the data layer (the store's calls, the three stores, paths and files, the locked file byte by byte, reading, saving and Try again, how other people's saves are seen through `_changes` markers, conflicts, what stays in the browser); security and keys (from the password to the records, grants, sessions, no network, backups, the open risks); every record and the key that locks it; the counting engine step by step with its rules; every file format in and out; workers, pools and the load test; Undo underneath; the tests and CI; deployment, updating, backing up; the limits. Five diagrams. Made by `tools/backend/make_backend.cjs`. |

## October 2026, security review

The review followed a security skill adapted for this project from **Claude Code Cybersecurity Skills** by **Riyan Pratama
(Masriyan / sudo3rs)** (MIT; <https://github.com/Masriyan/Claude-Code-CyberSecurity-Skill>). The adapted skill is in
`.claude/skills/mc-security-review/`, with the original LICENSE and NOTICE; it is a modified version, not the author's
release. Every finding was first shown on the build before the fix, with synthetic data, then fixed, and its test stays.

| Area | What changed |
|---|---|
| Accounts in the shared folder | **Fixed (high).** The account files in MC Data are plain files that anyone with the folder can write. A file saying `"builtIn": true` was believed: the next time an admin signed in, the tool gave that account the team's data key and the admin role by itself, and the Accounts list showed it as built in (cannot be changed). Now "built in" comes only from the team copy's own settings, never from the file. The team copy's built-in admins are now the real admins (the roles in the staff-only directory). Before, it took the role written in the account file, so a planted `"role": "admin"` became a built-in admin of the next team copy and the real admins were left out. |
| Backups | The .mcbak file is locked with 600 000 rounds (as the sign-in; OWASP's figure for PBKDF2-SHA256) instead of 250 000. The tool reads the count from the file, so backups made before still open, and a made-up count is refused. A backup made with this version needs this version or a later one to open. |
| CSV files | The roster export and the daily exceptions: a cell whose text starts with `=`, `+`, `-` or `@` gets a leading `'`, so Excel shows it as text instead of running it as a formula. Every other cell is as before. |
| Outlook drafts | A line break in an address or a file name can no longer start a header of its own. The addresses were already cleaned before; this guards the place that writes the headers. |
| No network | Opened as a file, the page tells the browser to refuse any web address: only what is inside the file (`data:` and `blob:`) can be used, so not even a mistake or planted text could send data out. Every page was checked for every role: nothing the tool itself does is refused. The online page keeps its host's rules. |
| Supply chain | The vendored GSAP is pinned by its SHA-256 (`npm test` fails if the file changes and the README does not); the CI workflow's token can only read. |
| Checked, nothing to fix | **Text from files and from people** is escaped on every page, in the previews and in the email bodies; a test plants HTML in every name and opens every page as every role. **Encryption:** passwords use PBKDF2-SHA256 at 600 000 rounds with 16-byte salts, records use AES-GCM-256 with a new IV each time, keys use RSA-OAEP 2048. **Limits:** a backup cannot replace accounts or keys, and record names cannot leave the data folder. |

**For the people who run it:**
- Keep the HTML in the common folder read-only for everyone but its owner: whoever can replace the file controls every
  session that signs in with it.
- Admins should use long passphrases.
- Keep backup passwords apart from sign-in passwords.

Some risks stay open by design, and the skill lists each one with what would close it:
- Staff share one data key.
- The data key is never rotated.
- Accounts moved from a browser's own storage are trusted on their first key.
- Reopening someone's access trusts the key in their account file.

## October 2026, brands' history on the daily emails page

| Area | What you see now |
|---|---|
| Brands' history | **WFM team › Emails › Daily brand emails** has a **Brands' history** box under the report day. It says what the shared history holds (for example *months Jan 2024 – Aug 2026 · days 1 Sep – 21 Oct 2026*, who saved it last and when). **Export history** saves it as `member-care-history-<day>.json`, the same file Report builder › Export backup and the stand-alone builder make. **Import history** reads such a file and shows it first: per brand, the months and days it would add, those already the same, and those with other numbers here, plus anything it leaves out (parts that are not one of the four brand emails, rows without a date or numbers). Nothing is written until **Import into the tool**. It then adds the months and days the tool does not have. Where both have a day or a month, the tool keeps its own numbers unless **Use the file's numbers** is ticked. A month with no data (every figure empty) comes in as it is, so the tables show it as –. The emails already made keep the history they were made with; the next ones, the Daily page and Search use the new one. |
| Report Builder page | **Import history** also takes the stand-alone **Member Care Report Builder** page itself (its `.html`): the history built into it (`window.HISTORY_SEED`) is read like a history file, shown first and then added. So is a page dropped on Recognise files. The Report builder's History card now has the same Brands' history box: its old **Import backup** replaced the shared history with whatever JSON it was given, without reading it first. A web page with no history in it is refused. Days the stand-alone page added after it was made live in that browser: there, **Export history** gives the file to import. |
| Daily brand emails arriving | A report day's four emails that arrive while the page is open now show by themselves. Since the two email pages became one, they waited on a grey placeholder until something was clicked. |

## October 2026, every page in the order the month is done

Every role's pages read in the order the work is done, the most urgent first, instead of a list of cards:

| Area | What you see now |
|---|---|
| Steps | A page that holds a month's work shows it as **numbered steps** down a line: each step has its title, what it is for, its button and its own cards, says when it is done (a tick, with when and by whom) and marks the **next** one. What is there to look things up, and what is set once, come after the steps under small headings. Due dates stay in the bell. |
| Supervisors (senior manager) | **Month close** is eight steps: 1 the incentive data for review, 2 the results on the agents' pages, 3 the one-to-one deadline and "One-to-ones are ready", 4 who finished and the objections (with the deadline reminder), 5 the results for review with the incentive list, 6 Finalize on Results, 7 the final result form (only the people on the incentive list who earned it: an earned SR of 0 or none is left off, and the page says how many), 8 the final incentive data. Then **To look things up** (the supervisors' results) and **Set once** (the scorecard, the email addresses, which ship empty and say how many are still to fill in, the due days). The page's list of sections starts with the numbered steps. |
| Quality | Six steps: the EVAL template with IDs, the Final EVAL (the drop zone), the names to link, the DRC-CSAT (when a scorecard has it), the check of the quality KPIs, the accepted objections to fix. |
| Results | The month's tiles and every agent first, then **By team and by supervisor**, then **Tools** (Reconcile with the old Excel, the changes by hand). |
| Numbered tabs | WFM team's month is **1 Import, 2 Review, 3 Export, 4 Emails**; a supervisor's Team is **1 Attendance, 2 Objections, 3 One-to-ones** (then Finish my team). Review's tabs follow the work: Checks, Issues, People, KPI results, Preview, History. Import groups its cards: 1 the four Genesys exports, 2 attendance, 3 IDs and KPI inputs. |
| Sidebar | Each role's pages in the month's order: the admin's WFM team, Quality, Supervisors, Team, Results; the senior manager's Supervisors, Team, Results, WFM team; the WFM analyst's WFM team before Team. The dashboard's quick actions follow the same order. |
| Dashboard | By priority: the month's numbers with the month close, then **Needs attention** and the lowest adherence, then the trend and the data status (on a phone too). |
| Agent page | A one-to-one waiting for the agent (their part to fill in, or the final to sign) comes straight after the month's status; otherwise after their results. |
| Incentive email | The final is the old body again, with no list of changes. What changed since the review shows only on the sender's page, under the email, to check before sending. |

Nothing that is counted or stored changed, and the only email that changed is the final incentive email, back to its old body. `test/steps.cjs` checks the order of every role's pages.

## November 2026, the CT team's incentive workbook

The CT team keeps its month in its own workbook (*CT - Incentive - October.xlsb*): a date over a block of columns for each day (TKT, hours, other, hours, %, Comment, Attendance), one row per agent, a legend of the codes and a list of National IDs, names, brands and departments. **WFM team › Import** now reads it (`Core.parseDayBlocks`):

| Part | What the tool does with it |
|---|---|
| Attendance | Each CT agent's day codes come from the Attendance column of each day's block (Attend, OFF, AL, SL, Exam, Absent, Unpaid…), matched to the roster by the National IDs in the workbook's own list (its ID column holds staff numbers). The file shows on the Attendance card like any attendance sheet: *used CT (6 people)*. |
| Utilization | Each day's % is (hours on tickets + hours on other tasks) ÷ 7, and the month's Utilization is their average, as the workbook's own formula has it. It is kept for the month (`ksrc/<month>` with the shared data) and counts in the CT scorecard's Utilization where the KPI file has no value; the KPI file's value wins, a value typed by hand wins over both. The Attendance card says, for example, *Utilization for 6 people*; Remove takes the days and the Utilization away, Undo brings both back. |
| Not the IDs file | Its list of IDs no longer makes the recogniser call it the HR IDs file (which would have replaced the IDs file): it is a supervisor's attendance sheet, sure, for the month of its dates. |

## November 2026, Smart-Link's attendance file

Smart-Link, the third party, takes the month's attendance of FRiENDi's agents in its own workbook. **WFM team › Export › Smart-Link attendance** now builds it (`Writer2.smartLink`): *Smart-Link Attendance -Sep 2026.xlsx*, one sheet named *SmartLink-Attendance Sep-2026*, laid out as Smart-Link's file:

| Part | What is in it |
|---|---|
| Who | Smart-Link's own list of its agents: **Set Smart-Link's list from its file** takes the ID and Name of every agent in one of Smart-Link's files (with its Team and Dep), and the file then holds exactly those agents, in that order, labelled as Smart-Link labels them, whatever their brand in the roster (its SM agents and two on Virgin are on Smart-Link's list). An agent on the list with no attendance in the month keeps an empty row, and the card names them. The list is kept with the shared data (`config/smartlink`), and Undo puts the previous one back. Without a list: the FRiENDi and FRiENDi Pay brands. |
| Columns | Row 2: ID (the National ID, as Smart-Link's file has it), Name, Team (the brand), Dep, every day of the month, then Tardy, AL leave, SL leaves, Exam, National Day, EID, Unpaid, Absent, Attend, Scheduled days and Actual days. |
| Days | Each day's code; a late day is Attend. Tardy is the month's late minutes: the minutes of the late days, or, when an attendance sheet gave them as one Tardy total, that total as the month keeps it (also after a supervisor corrects a day; the deduction email's workbook takes it the same way). The days come from the shared month, with the supervisors' corrections, or from Build while the month is not saved yet. |
| Formulas | Smart-Link's own: COUNTIF over the days for each code, Scheduled days the leaves, absences and attended days added up, Actual days what is left once the leaves and absences are taken off. Each formula carries its value. |
| Look | The navy headings with Actual days in red, AL green, SL yellow, Absent red, OFF grey, National Day green, ID and Name frozen with the headings, a filter on the table, and an ID written twice coloured. |

The file is downloaded and kept in Saved workbooks (*Smart-Link attendance*); the tool sends nothing, so it goes to Smart-Link from Outlook as before.

## November 2026, the deduction email's Absenteeism table

In the card look, the Absenteeism table (ID, Name, Total Absent and a column for each day someone was absent) no longer squeezes into the 600pt email: Outlook broke "Absent" over two lines and names over three or four. Every column now has a fixed width (the ID and Name as wide as the longest one, each day 36pt), no cell wraps (names keep their spaces as non-breaking ones), the cells are compact and carry their colour as `bgcolor` too, so Outlook shades the whole cell. When the table is wider than the email, the email widens with it (a month with 30 days of absences scrolls sideways). The classic look and the plain text are as they were.

## November 2026, the deduction period: the 13th of the month before to the 12th

The deduction email (**WFM team › Emails › Deduction and absences**) now runs over the payroll period, as the WFM team asked:
from the **13th of the month before to the 12th of the month**, and the month the email is named after is the month the
period **ends** in. November 2026's email, *MC Monthly Deduction | Nov 2026 For Review*, its own tables (the conformance
deduction and the absenteeism in its body) and its workbook (*MC Monthly Deduction - Nov 2026.xlsx*) all run
**13 Oct – 12 Nov**, and each day is in one month's file (13 Nov is December's: 13 Nov – 12 Dec). (Before, the file ran from the 13th of its month to the 12th of the next, and the email's tables kept
the calendar month.)

| Part | What it is now |
|---|---|
| The days | **Settings › Deduction period**: from day 13 of the month before to day 12 of the month, by default. Under the two days, Settings says what the current month's file runs and how one month meets the next: 13 and 12 counts each day once (so would 14 and 13, as one team's November template ran); a first day that is not the day after the last puts days in two files or in none, and Settings says which; 1 and 31 is the calendar month. Days saved by an earlier version are not used: only days set here. |
| The month | The email page has its own month, separate from the other pages (which keep the month being closed): it opens on the newest month whose period has ended (November from the 13th of November), and its picker shows each month with its period (*Nov 2026 · 13 Oct – 12 Nov*). It also offers the month after the newest one in the shared history, whose first days come in the box. |
| Attendance Report | The deduction brands' people (Settings › deduction scope: **Virgin**), every team: never FRiENDi or FRiENDi Pay. |
| Monthly Deduction | The deduction scope (**Virgin · CC**): each day's Sched., Actual and Diff, the total over the period. |
| The email's tables | The same days: each person's deduction is the total of the period's daily Diff (as the workbook's Total), the absences are listed with month-aware dates (*13-Oct*, *4-Nov*), and the email says *Period: 13 Oct – 12 Nov 2026*. |
| Review deadline | The month-close calendar's day for the deduction email, now three days after the period ends: the **15th** (the senior manager can change it; a day saved before the period ends is not used). The final email ticks the step of the month being closed (October's, for November's email). |

**Where the days come from.** Every day of the period comes from, in this order: the corrections made for that day, the files
dropped in the box beside the email, **The period: 13 Oct – 12 Nov** (the supervisors' attendance sheets, a sheet of the whole
period or each month's tab; the Schedule and Agent Status Timeline for the minutes; every day of the period they have is read,
the month before's too, since 15 December 2026), then that month in the tool. The box says which days of the period the dropped
Schedule and Timeline do not reach, and the page lists the days someone in the deduction's scope attended with no Sched. and the
days filled for others but not for someone. Several Schedules (or Timelines) can be dropped, one for each part of the period: they
count as one, each day from the newest file that has it. **Settings › Deduction: no attendance sheet** (MG and WF by default): every month,
those teams' people are listed with every day of the period Attend Sunday to Thursday and OFF Friday and Saturday, the corrections
made for them on top. What is dropped is kept with the shared data
(`dednext/<month>`), and **Clear what was dropped here** takes it away (with Undo).

**Corrections after the review, once the month before is final.** October is usually finalized (the incentive) by the time
November's deduction is reviewed. A correction for one of October's days in the period (*Omar SL 20 Oct*) is then kept as
the deduction's own (`dedfix/<month>`): it counts in the email and its workbook, says *for the deduction only (Oct 2026 is
final)*, and October's results stay as they were frozen. Undo and Remove work as for any correction. A day typed without a month
(*Omar SL on the 20th*) is the period's: the 20th is 20 Oct, the 5th is 5 Nov; and a name is matched among the people of both
months of the period. The top bar's month on the email page is the email's own month.

**An attendance sheet's legend is never a person.** A supervisor's sheet had its codes written under the names (Absent,
AL, Attend, OFF, Unpaid, Exam, compassion leave...) with another table beside them. Import read each code as a person, the
checks listed them as *Not on the roster*, and **Add to the roster** made them Virgin · CC people, so they showed among the
names of the deduction workbook with other people's names in their days. Now:

- Import (and the box, and a roster import) skips a row whose name is a day code, a legend line or a heading, and a row
  that repeats a table's headings in its day cells (`Core.notAPerson`);
- **Add to the roster** refuses such a word;
- the checks list the roster entries that are such words, with **Remove them** (and Undo);
- the deduction email, its workbook and every page leave out a saved row named after one, and the email page says what
  was left out.

The file sent in November was made with an older copy of the tool (1–30 Nov, with FRiENDi): the period and Virgin only need
this version. Code: `js/dedcycle.js` (the period, the month's days, the box, the email's tables, the deduction's own
corrections), `js/attupd.js`, `js/core.js` (`notAPerson`). Tests: `test/dedcycle.cjs` (the whole flow with made-up people and
files, October final), `test/legend.cjs` (the legend in a sheet and in the roster), `test/unit.cjs` (the reader),
`test/attupd.cjs`, `test/atttpl.cjs`.

## November 2026, the Showcase told around the bonus

The admin's **Showcase** now tells one idea, the core of the tool: **Cadence counts every bonus right**. Asked for by the WFM
team, with the Weekly Commercial and Performance Review tabs taken out of what the Showcase opens.

| Section | What it shows |
|---|---|
| Cadence | *Every bonus, counted right.* A made-up champion's ticket (Lina A., Member Care Champion): final 84% (4.2 of 5 on 7 KPIs), 20 of 22 days, base 1,000 SR, **764 SR**, its gates ticked; the numbers count up as it comes into view. |
| The challenge | A bonus used to be counted by hand: 9 scorecards (as the WFM team counts them; the tool has 15 built in, which is not this slide's point), 7 KPIs on a champion's card each with its bands and weight, 10+ sources. |
| How a bonus is counted | The five steps, with the champion's own numbers: the month's numbers (matched by National ID, then name); each KPI ranked 1 to 5 against its bands; weighted into the final; the days that count; the gates (final 80% or more, no attitude critical error, 5 days, 6 months in the job). Then *1,000 SR × 91% × 84% = 764 SR*. |
| Try it | A slider for every KPI of the card, the days attended, absent days, months in the job and an attitude error: every rank, the final, the gates and the bonus follow at once, counted by the tool's own engine. Back to her month. |
| Checked before it counts | Every person matched, nothing missing in silence, attendance settled, reviewed then final; **100 people using Cadence at the same time**, tested (see *How many people at the same time* below). |
| Every bonus explained | The receipt the agent sees (each KPI's value, rank and weight, the final, the days, the base, the gates, the bonus), in English or **Arabic** (right to left). |
| Every role | *Every role has its own interface.* Eight roles in two rows of four, each with its part in the bonus: the WFM analyst, the WFM manager, the senior manager, the supervisor, the **complaint manager** and the **digital experience manager** (each sends their team's attendance in one sheet a month, and their own bonus counts complaints resolved on time, or the digital projects achieved), the **quality manager** (the quality scores, entered once) and the agent. In the tool each has **View** (a live preview): the complaint and the digital experience managers are chosen among the supervisors of that department's people, open that one's own team, and the banner names the card; the admin's own part is a line under them. Fits a laptop's screen in Present. |
| This month | In the tool only: the shared month's bonus, totals only (people scored, those who earn a bonus, the average final, the riyals in bonuses). |
| Trust, What's next | Pay data that stays ours (0 web requests, encrypted shared data, no IDs in email attachments, every change logged, nothing to install), and the next bonus counted in Cadence beside the old spreadsheet. |

Every number of the made-up champion is counted by the tool's own engine (`Kpi.score`) with the month's rules in the tool (the
default rules in the file), so the page pays what the tool would. The story is one module, `js/showstory.js`, told in two places:

- the tool's **Showcase** page (`js/showcase.js`: Present, the speaker notes on N, S spotlight, Z zoom, View for every role, this month);
- **`final/Cadence - Showcase.html`**, the same story on its own (about 1 MB): opens anywhere as a file, offline (the browser refuses
  any web address), made-up only, with Present, the speaker notes, S and Z, Light or Dark. Made by `node tools/showcase/make_showcase.cjs`
  from the tool's own look, engine, motion and line figures.

**Previews.** A preview (View as, from the Showcase or the account menu) has no Weekly commercial and no Performance Review: no tab,
no page and no How-to step, as it already had no daily report. Tests: `test/showcase.cjs` (the tool and the file, every number
against the engine), `test/viewas.cjs`, `test/ux.cjs` and `test/meeting.cjs`.

## November 2026, how many people at the same time

The Showcase's *Checked before it counts* now says how many people can use Cadence at the same time without a problem: **100**,
from a load test, in place of the 10,000 made-up people (that check still runs in `npm test`, see `test/rules.cjs`). On request,
the time back (*What it gives back*, 188 hours a month) and the *browser test suites* tile in Trust were taken out of the Showcase,
in the tool and in the stand-alone file.

`node tools/loadtest/run.cjs [people=50] [seconds=120] [save every, s: min=15] [max=45] [old markers=3000]` opens that many people
in one browser, each a page with the tool's own shared-folder code (`js/store.js`): the team's data key, two collections watched as
the staff pages watch them, and a save of their own record every 15 to 45 seconds (as a team leader marks attendance), on a folder
that starts with a busy day's change markers in `_changes`. At the end it checks each person's last save as every other person sees
it, and counts failed saves, lost changes, the store's problems and page errors.

| People | Saves every | Old markers | Saves | Failed | Lost | Errors | A save reached each other person in (median / 95% / slowest) |
|---|---|---|---|---|---|---|---|
| 10 | 5–10 s | 500 | 45 | 0 | 0 | 0 | 3.0 / 5.0 / 5.0 s |
| 50 | 15–45 s | 0 | 167 | 0 | 0 | 0 | 2.8 / 5.0 / 5.5 s |
| 50 | 15–45 s | 3,000 | 166 | 0 | 0 | 0 | 10.3 / 16.8 / 19.2 s |
| 100 | 15–45 s | 3,000 | 262 | 0 | 0 | 0 | 23.1 / 40.3 / 63.0 s |

200 people could not be run here: 200 pages in one browser ran this computer out of memory (15 GB), which is the test's limit,
not the tool's (each person's own computer holds only their page). So the Showcase says 100, the most that was measured.

What it does not show: all the people ran on one 4-core computer, so they shared its processor and its storage (each person's
own computer would only do their own share), and the folder was that computer's disk, not the team's network share, whose speed
is not measured here. As before, two people saving the very same record within a few seconds of each other: the last save wins.

## November 2026, the Weekly Commercial Presentation

Every week the WFM team sends the VP the *Weekly Commercial Presentation* (Member Care Performance Review), a 7-slide PowerPoint. **WFM team › Weekly commercial** (in *Every week*, for the WFM manager and the analysts) now makes it in four steps, and the email with it:

| Step | What it does |
|---|---|
| 1 The month in the brands' history | The service level and the trends come from the history the daily brand emails keep, by themselves: the month up to the day before the presentation. Month to date: calls presented and handled a day on average, the service level the average of the days (as the daily emails show it). The monthly trend: this year's months (at least six) from the history's monthly rows, a month with only days worked out from them, then MTD. A brand with days missing says which. |
| 2 Drop the month's files | The month-to-date **Call history** export from Crystal (.xls) and the **complaints email**: the Complaint Management team's answer to *Weekly commercial meeting* (.msg from Outlook, or .eml). For each brand (Virgin, FRiENDi, FPAY) the email gives its month, *No. of Complaints* (complaints logged), *Resolution Time of Closed TKT* (resolved on time), *The Remaining Open TKT* (still open) and its *Top Complaints* (the top TKTs, with their totals and shares); the first block of each brand with a number is read, so the request quoted under the answer is left out. Its numbers come before the Tickets export's, one by one (what the email leaves out, such as FRiENDi Pay's resolution, which it gives only as targets in days, comes from the export, if any). When the email is for another month than the deck's, the page says so and the slides put its month beside its numbers (*Complaints logged · Oct 2026*). The **Tickets** export (.xls) and FRiENDi Pay's tickets sheet (.xlsx or .csv) still work without the email, and Postpaid's tickets come from the export. All read in the browser and not kept. The step's table shows each brand's top TKT beside its top call reason. Call history: the top 5 call reasons of each brand (the reasons the daily emails leave out stay out; FRiENDi Pay keeps Follow Up). Tickets: complaints logged, closed tickets resolved on time (closed within **72 hours** by default, set in Settings), tickets still open (Open and Pending) and the top 5 complaint drivers (Virgin without "Other"); Postpaid's tickets as the daily email counts them. FRiENDi Pay's complaints come from its tickets sheet when the export has none (still open then shows "–"). |
| 3 Outages | A list the team keeps in the shared data (`config/outages`): date, outage and issue, the brands it hit and a description, typed in once or pasted from Excel. The deck shows the month and the two before (a second slide past 17). |
| 4 The deck and the email | What each slide shows, then **Download deck** (*Beyond_One_Member_Care_Review - 25 Oct 2026.pptx*) and **Email with the deck**: an Outlook draft (.eml) to the VP, the final result form's contact in copy (from the senior manager's contacts, or typed in Settings), subject *Weekly Commercial Presentation*, the body as before, the deck attached. The tool sends nothing. |

The slides follow the team's own template, *Beyond One Member Care Review* (14 December 2026; before, the house look of Beyond One above): a navy cover with the Beyond One mark, the title in Cambria, the date, the presenter and their job title (Settings) and the pixel squares; Performance Insights for Virgin Mobile, FRiENDi Mobile and FRiENDi Pay (the title in navy Cambria with the brand and channel in grey italics, the presentation and its date at the top right under the brand's logo, the month's service level in a rounded box of the brand's colour, three figures on pale tiles, the daily and monthly trends as framed charts with grey columns of calls presented, the brand's of calls handled and the service level as a navy line with its values from 0, the top call reasons and complaint drivers in navy-headed tables; FRiENDi Pay's third tile is last month's service level, and its monthly trend has a green line with the calls handled labelled, as in the template), Postpaid Insights, Outages Insights (the date alone at the top right, the count in a navy box, the list under a dark navy heading) and a navy Thank You; "Beyond One | Member Care" and the slide's number at the foot. The brands' colours are the template's (Virgin's red, FRiENDi's teal, FRiENDi Pay's gold, Postpaid's slate blue). Each chart is a real PowerPoint chart with its data in an embedded workbook (Edit Data works). A number the files do not give shows "–". The logos are the template's own, built in at the analyst's request (each brand's at the top right of its slide, in the template's place and size, and the Beyond One mark on the cover and the last slide; `assets/template`, turned into `js/tpllogos.js` by `python3 js/make_tpl_logos.py`); Beyond One's logo at the top left is the moving one (the template's picture when still). `js/pptx.js` writes the PowerPoint (no library), `js/wcdeck.js` the numbers and the slides in the template (`deck`; the house-look slides it keeps are for the Performance Review deck), `js/weekly.js` the page.

## November 2026, corrections after the deduction email

After the deduction email for review, champions and supervisors send corrections ("kindly update the leave records below": a table with Name, Team, Dep and a column per day, like 27-Oct with *SL leaves*). **WFM team › Emails › Deduction and absences** now has a **Corrections after the review** box above the email:

| Way in | What the tool does |
|---|---|
| Paste the table from the email (or from Excel) | Read at once, with the cells apart (the email's HTML when the clipboard has it). |
| Drop the email (.msg or .eml) or a sheet (.xlsx, .csv) | The table in it read; a picture is refused with what to do instead (copy the table, or drop the email). |
| Type, one a line | *set Nawaf as absent on 10 Oct*, *Sara K. SL 27-29 Oct*, *Omar late 20 min on 5 Oct*, *clear Nawaf 10 Oct*: a day, a range (27-29 Oct, 27 Oct to 2 Nov) or a list (27, 28 and 31 Oct); Absent, Attend, OFF, AL, SL, any leave, late minutes, or clear (the correction taken away). |
| Paste the exceptions as the supervisors list them | A day, the name (with the approver and the reason after it) and what it was, with no header row: *Oct-22 · Name Approver-excuse · Excuse*, *11-oct · Name Approver-pc loading for 2 min · Pc loading*, *Thu 22-Oct · Name · 4:00 PM - 4:30 PM*; or with a header (Date, Name, Exception, Minutes). A line written out among the rows (*Thu 22-Oct Name 4:00 PM - 4:30 PM Approver 30mins*) and typed lines (*Omar PC loading 5 min on 11 Oct*) work too; a day may carry its weekday. |

**Exceptions** (an excuse, PC loading, a system, network or login issue, a meeting, training, coaching, a permission, or a time like *4:00 PM - 4:30 PM*) excuse the day: its lateness (a late day becomes Attend) and its minutes off the conformance deduction: the time window's minutes, the minutes written ("for 2 min", "1min only", "1 hour"), or the whole day when none is given (an excuse). They are kept on the day as `{ x: 1, exc, why }`, so the day otherwise stays as the data has it. **Leaves** change the month's attendance (the Attendance Report, *MC Monthly Attendance*), and a day corrected to a leave, OFF or a holiday is not a working day, so its deduction goes too (its Diff becomes 0). Every sheet follows: the month's row (deduction, conformance and each day's Actual), the deduction email's totals and its list of what changed, the email's workbook (Attendance Report; Monthly Deduction with the Actual and Diff excused and the exceptions in Review Notes), the monthly workbook's Deduction sheet (the excused Diff typed over, so it shows yellow, with Review Notes), the Build page's deduction and daily adherence export, the Attendance tab (its tooltip names the exception) and the agent's page.

Each person is matched to the month's people by ID, or by name (the email's full name against the roster's shorter one, a first name when only one person in the month has it); when two people fit, the box asks which. Each day shows now → new; a day already so, an OFF day inside a typed range and a final month's days are not ticked. **Apply** makes them the month's attendance corrections (`att/<month>/edits/<person>`, the same records as a supervisor's, marked `src: 'update'` with who and when), so the month's row, the deduction workbook, the final email's list of what changed and the agent's page follow; Undo takes them back, and the list of corrections made from here has Remove. `js/updparse.js` reads (no page code), `js/attupd.js` is the box.

**From the supervisors and managers themselves (16 December 2026).** Once the deduction email for review is made (its review version is kept with the shared data), a supervisor or a manager with people on it has the same **Corrections after the review** box at the top of their **Team** page, so they correct their own people there instead of emailing the WFM team:

- **Typing only**: one correction a line, in the words above (*set Nawaf as absent on 14 Oct*, *Sara K. SL 16-18 Oct*, *Omar late 20 min on 8 Nov*, *Nawaf PC loading 5 min on 10 Nov*, *clear Nawaf 14 Oct*). No file, no sheet, nothing dropped.
- **How to write one**: with the mouse on the box for 1.5 seconds (or the keyboard in its text box), a note shows the directions with the period's own days; it stays while the mouse is on the box or the note, and Escape puts it away. A screen reader hears the same words as the text box's description.
- **Only their own people and the period's days**: a name is matched among the people under them (a manager: everyone under their supervisors too); another person's name, or a day outside the period, is shown and cannot be applied.
- **Apply** makes the same records as the WFM team's box (`att/<month>/edits/<person>`, or the deduction's own `dedfix/<month>` for a final month's days, marked `src: 'update'` with who and when), so the final deduction email, its workbook, its list of what changed and the WFM team's box have them at once. Undo takes them back; their own list has Remove for the corrections they made (the WFM team's stay).
- The box closes once the final deduction email is made (the month close's step), and an admin's **View as** shows it without applying.

The WFM team's list of what was applied is now *Applied after the review for 13 Oct – 12 Nov*, since it holds the supervisors' corrections too, each with who made it. `js/spvupd.js` is the box.

## November 2026, the Member Care Performance Review

The Control and Complaint team sends the *MC performance Review* email: tables by month of Rebooking TKTs (Virgin, FRiENDi), Network Issues TKTs (No Network, Weak Coverage, MNP - Port In, Inbound, Outbound), Web + App TKTs, Social Media issue TKTs (Postpaid, Prepaid) and Vnet Complaints, each ending with the month to date ("Nov to 3"). **WFM team › Performance Review** (in *Every week*, after Weekly commercial) makes the team's *MC performance Review* deck from it, slide for slide as the team's own:

| Slide | From |
|---|---|
| Cover; Virgin Mobile, FRiENDi Mobile, Postpaid | The brands' history (as Weekly commercial); the Top Call Reasons from the month's Call history export (Crystal, .xls); the complaints logged, resolved on time, still open and Top Complaint Drivers from the complaints email (the answer to *Weekly commercial meeting*, .msg or .eml; dropped in step 2, or on Weekly commercial, it goes to these slides and not to the review's tables, its month beside its numbers when it is not the review's) or else the Tickets export (read in the browser, not kept; without them those places show –, and step 2 says what is missing); on the Beyond One template: Poppins, the brands' colours (Virgin E10A0A, FRiENDi 1E9AA3, Postpaid 0D76BD), the service level in a flat box, *Weekly Commercial Presentation* over them, *Monthly Trend*. |
| Complaints Insights | The email: Web + App, Network (this year) and Social media, 3-D shaded columns in framed charts, *MC Service Level Stabilization* over it. |
| Complaints Insights (Rebooking) | *Booking Code Reactivations by Day* (requests by brand, the average time to close in hours and minutes) from the MC KPIs workbook; *by Month* from the email. |
| OTP Calls, Final termination calls | The numbers of the team's old deck (or the MC KPIs workbook), kept as they are, completed with the Call history export (the raw call reasons): the OTP calls of the two months to the last day, day by day, with two trend lines; this year's final termination calls by month with a dotted trend. Without any of them the slide is left out. |
| Thank you | |

The **MC KPIs workbook** is the one the team's charts are linked to (*BeyondOne_MC_KPIs*): its *Reactivate the Booking code* and *OTP & Termination* sheets are read by their headings (Virgin, Friendi, Avg Time to Close; OTP Count; Final termination Count). **Logos**: the official Beyond One and brand logos are built into both decks. A deck (.pptx) dropped here still has its pictures kept (`config/decklogos`, as PNG, shown on the page with Remove), but the built-in logos are used in their place. Drop the email (.msg, .eml or its text), the workbook and a deck in the same box; the page lists what it read. **Email with the deck**: the Outlook draft to the VP (the Weekly commercial settings), subject *MC Performance Review*, the deck attached. A table the deck does not know gets a *More Insights* slide; Vnet is read but, as in the team's deck, not on a slide.

**OTP and final termination calls** come from the **Call history export** from Crystal (*Call Center History Report*, .xls: the raw call reasons), dropped in step 3 (or with the email). The tool counts, by day, the **OTP calls** (a Service or Sub Service that names OTP: *OTP is not received*, *App OTP isn't Received*) and the **final termination calls** (Type *Virgin Final Deactivation* and *FRiENDi Final Deactivation*), and keeps only those counts for everyone (`config/calldays`, the latest 800 days), so the exports dropped over the weeks fill the two months and the year: a day dropped again keeps its fuller export, and the page names the days of the two months still missing. *What counts* chooses every channel (calls, WhatsApp, email, social media; the default) or calls only (Contact Type CALL), and every Final Deactivation contact (the default) or only the terminations done (Sub Service *Termination Done*); each day is kept counted every way, so a change needs no new drop. **The old deck's numbers stay as they are.** Drop the team's last *MC performance Review* deck (.pptx) once, and the values its *OTP Count* and *Final termination Count* charts keep (the OTP calls by day, the final termination calls by month; Excel dates or labels) are kept for everyone with the Call history's days (`config/calldays`), as are the MC KPIs workbook's. On the slide they are shown as they are: the Call history only adds the days after them, and completes the month they have only part of (the deck's month to its last day, then the Call history's days after it). A day in two decks takes the newer number, a month the one that covers more of it; a deck the tool made is read for its logos only. The page names the days the slide still lacks (*No data yet for …*). *Clear* empties everything kept (with Undo).

`js/prdeck.js` reads the tables, the workbook, the Call history and a deck's logos and makes the slides (with WcDeck's, now in the template's exact layout), `js/perfrev.js` is the page, `js/pptx.js` gained 3-D columns, shaded fills, chart frames and titles, axis titles, round marks, trend lines, see-through squares and shadows; `test/msgfile.cjs` writes made-up .msg files for the tests.

GSAP 3.15.0 is built into the file from `vendor/` (see `vendor/README.md` for the licence), Geist from `js/fonts.css`, and Poppins
and the Beyond One logos from `js/ui6/05_brand.css` (Poppins from `vendor/fonts`, SIL Open Font License 1.1 in
`vendor/fonts/Poppins-OFL.txt`), so the page still works offline.

## Skills in this repo

Claude Code loads these from `.claude/skills/` in every session on this repository:

- `mc-security-review`: the security review above.
- `claude-council`: a four-agent council (Believer, Skeptic, Investor, Judge) that stress-tests an idea and rules BUILD,
  FIX FIRST or KILL. It keeps every verdict in `council/council.md` and each session in `council/sessions/`.

## Building

```bash
cd js
python3 combine.py > ../out/combined_main.js && node --check ../out/combined_main.js     # the main script parses
bash assemble_standalone.sh "../final/Cadence.html"                   # the common-folder file
bash assemble3.sh ../out/mc-report-builder.html                                         # the online page
```

Or from the top folder: `npm run build` (the same three steps into `out/mc.html`) and `npm test` (checks that need only Node;
GitHub Actions runs both on every push, see `.github/workflows/node.js.yml`).

`tools/build_fonts.py` rebuilds `js/fonts.css` from `tools/fontsrc/geist-latin.woff2` (Geist, the latin subset as Google Fonts
serves it, SIL Open Font License 1.1 in `tools/fontsrc/GEIST-OFL.txt`). It needs only Python.

`python3 js/make_brand.py` rebuilds `js/ui6/05_brand.css` (Poppins and the logos for the pages) and `js/bologos.js` (the logos
for the decks) from `assets/brand` and `vendor/fonts`. Run it after changing a logo; `npm run build` then picks both up. The moving
logo comes from the company's animated logos, `assets/brand/beyond-one-white.gif` and `beyond-one-black.gif`:
`python3 js/make_logo_frames.py` (needs Pillow) makes from them the mosaic's frame strip, the still words, the moving stacked
logos for the decks and the moving mark on navy for the IVR Summary Daily Report email, before `make_brand.py`.

### Parts the document described but did not print

The markdown printed every source file but left out encoded data. They are recreated here as follows; drop the
originals from your own project folder in their place to get them back byte for byte:

| File | Here | The original |
|---|---|---|
| `js/fonts.css` | Geist, rebuilt by `tools/build_fonts.py` (Option A) | Inter and Poppins |
| `js/brand_src.html` | An empty block: no logo is built into the workbooks and KPI cards (one can be chosen in Settings); the pages and decks show the Beyond One logos from `assets/brand` instead | The Beyond One logos |
| `dt/templates.js`, `dt/logos.js`, `dt/seed.js` | Since November 2026, Member Care Report Builder 15.8's own, taken from that page (see *Report builder: Member Care Report Builder 15.8* above) | The daily email templates, their logos and the report builder's history seed |

## Tests

The visual tests use only synthetic people (first name and initial, made-up IDs, example.com addresses):

```bash
export NODE_PATH=$(npm root -g)                     # Playwright
node test/shots.cjs  "final/Cadence.html" test/shots           # every role, light and dark (as the system is set), desktop, laptop, tablet, phone
node test/exports.cjs /tmp/exports                                                # synthetic September 2026 Genesys exports
node test/buildflow.cjs "final/Cadence.html" /tmp/exports test/shots   # Import → Checks → Link → Build → Email
node test/overlays.cjs "final/Cadence.html" test/shots          # menus, search, More sheet, blocked page, sign-in
node test/motion.cjs "final/Cadence.html" test/shots            # the arrivals (panels rise, the title out of a blur, the Dashboard's moment on arriving and on a month change), KPI rows level, Supervisors bars, the More sheet swipe, Team table speed
node test/glass.cjs "final/Cadence.html" test/shots             # the glass look: the clean ground, the glass, the bar and its pill (icons when the pages do not fit), the headline panel, Less transparency, the phone, no network request
node test/mailboard.cjs "final/Cadence.html" test/shots         # Emails › Daily brand emails as a board: drag to Sent (the lift, the lane light, the toast with Undo), out of Sent, not between To check and Ready; the arrows; reduced motion
bash tools/runall.sh out/mc.html /tmp/run                       # every browser suite against one page, four at a time: a summary line per suite
node test/quality.cjs "final/Cadence.html" test/shots           # Final EVAL template, DRC-CSAT box, scorecards
node test/signin.cjs "final/Cadence.html" test/shots            # sign-in, lock and unlock
node test/agent.cjs "final/Cadence.html" test/shots             # the agent's page and its month box, English and Arabic
node test/recon.cjs "final/Cadence.html" test/shots             # Results › Reconcile on synthetic old workbooks (test/oldbooks.cjs)
node test/recog.cjs "final/Cadence.html" /tmp/exports test/shots   # nine files in one drop, the Recognise files panel
node test/caps.cjs "final/Cadence.html"                         # title-style capitalization on buttons, menus, tabs and headings
node test/theme.cjs "final/Cadence.html" test/shots             # the appearance: System, Light, Dark, kept and applied before the first paint
node test/wfmteam.cjs "final/Cadence.html" test/shots           # the WFM team page and its tabs per role, the vacation cover, the month close, the removed boxes
node test/uploads.cjs "final/Cadence.html" /tmp/exports test/shots   # saved uploads: kept, back after a reload, moved, deleted, Undo
node test/folder.cjs "final/Cadence.html" /tmp/exports test/shots    # the shared data folder end to end (a browser-kept folder): locked uploads, MC Reports, sign in again
node test/accounts.cjs "final/Cadence.html" test/shots          # Manage accounts in the data folder: every record, search, roles, Edit, records with no account
node test/nosched.cjs "final/Cadence.html" /tmp/exports test/shots   # no schedule: the model, the workbook, the setting, the Attendance tab's chips
node test/peek.cjs "final/Cadence.html" test/shots              # the brand box's email preview on hover and focus
node test/rounding.cjs "final/Cadence.html" test/shots /tmp/exports   # 94.99% counts as 95%, How this was counted (and its rarer steps in few words), the rules' rounding, the exact days %, the Build month's KPI tab
node test/attflow.cjs "final/Cadence.html" /tmp/exports test/shots    # attendance templates out and back, CC and SM from Genesys, the two-sheet attachment, no Month close card
node test/datafolder.cjs "final/Cadence.html" test/shots           # a cancelled, slow, silent or unreadable data folder, allowing it again; WFM team › Data export and import; the reading pill
node test/xss.cjs "final/Cadence.html" test/shots               # HTML planted in every name: nothing runs on any page, preview or email; Outlook headers; CSV formulas; the no-network rule
node test/trust.cjs "final/Cadence.html" test/shots             # accounts planted in the shared folder ("builtIn", "role") get no key, no role and no place in a team copy
node test/joining.cjs "final/Cadence.html" test/shots          # HR's hire date file on People › Import roster: only the joining dates change (by National ID, email, full name, first and last name, a name spelt another way), not on the roster not added, a name with another ID left alone, Undo; Recognise files and WFM team › Import send it there; HR's email (.msg) with no National IDs: found by name, day-first dates, an unticked match not saved
node test/joining.test.cjs                                      # Node (in npm test): HR's joining dates read (the National ID, not the Colleague ID), from an email's text too (a cell a line or tabs, day-first, an empty cell), a roster stays a roster, the recogniser's verdict, a sheet formatted down to row 300,000 read up to its last value
node test/tenure.cjs "final/Cadence.html" test/shots           # months in the job (joined 18 Jan: from Jul), roster import and Edit of the joining date, the absence penalty of 4 days per Absent day
node test/depts.cjs "final/Cadence.html" test/shots exportsDir  # every department: the SPVs' card (Team Performance, month figures, typed by hand, its own base), a role's card from the person's page, NA ranks 5, Review › KPI results boxes, the card's base
node test/dailyhist.cjs "final/Cadence.html" test/shots         # Emails › Daily brand emails: emails arriving show by themselves; Brands' history export, import (read first, keep or replace), refusals
node test/dedcycle.cjs "final/Cadence.html" test/shots          # the deduction email over its period, 13 Oct – 12 Nov for November (Virgin only, no legend lines), the box for the month's first days, a correction for a November day and for a final October's day (the deduction's own), Clear and Undo, Settings › Deduction period
node test/legend.cjs "final/Cadence.html" /tmp/exports test/shots   # an attendance sheet's legend is never a person: Import skips it, the checks offer Remove them for the roster, Add to the roster refuses it
node test/showcase.cjs "final/Cadence.html" "final/Cadence - Showcase.html" test/shots   # the Showcase told around the bonus, in the tool and the stand-alone file: every number against the engine, Try it, the Arabic receipt, Present, offline, 100 people at once (no time back, no test-suite tile), every role with its own interface (eight, fitting a laptop's screen)
node tools/loadtest/run.cjs 100 120 15 45 3000                 # not a suite: how many people at the same time on one shared folder (saves lost, errors, how soon a save reaches the others)
node test/rb158.cjs "final/Cadence.html" test/shots             # Report builder as 15.8: built-in history under this browser's, IVR exports (the IVR flow's Interactions export kept to what the card counts; no IVR box in the emails), tickets to exclude, IVR scorecard (calls, deflection = the calls with no queue less those within 40 s, of all the calls, transfers = queued calls, the daily record under the tiles in the card and the email, Download Excel's workbook read back part by part, errors with Customer Type; drawer, Download PNG, the IVR Summary Daily Report .eml with the card as text and tables)
node test/ivrbook.test.cjs [out.xlsx]                          # Node (in npm test): the IVR daily record's workbook from a made-up week: its sheets, the Daily record's formulas, the dashboard's numbers and three charts, the errors' heat map, every part well formed
node test/mci.test.cjs [out.xlsx]                              # Node (in npm test): the workbook for higher management from made-up people on every card: the 15 sheets, the lookups by National ID, every formula worked out again (test/xlsxcalc.cjs) and compared with Cadence's number, R24, the approval form
node test/incedits.cjs "final/Cadence.html" /tmp/exports test/shots   # corrections from anywhere reach the month being built and the incentive file (also with the incentive email's file open); Export and the incentive email say when the kept file is older; Refresh data on every page
node test/incmail.cjs "final/Cadence.html" test/shots exportsDir   # Supervisors › Incentive email: the analysts' saved incentive file, review and final (the old body; what changed is the sender's to see); the final result form with only those who earned it; with no address in the tool, To empty and said so, the drafts with nobody in To and where to fill it in, the Email addresses card and its button, who signs as designations only
node test/steps.cjs "final/Cadence.html" test/shots            # every page in the month's order: the sidebar, the numbered steps (Supervisors, Quality), the dashboard's priority, the agent's waiting one-to-one first
node test/ctflow.cjs "final/Cadence.html" /tmp/exports test/shots   # the CT team's incentive workbook on Import: its days, its Utilization in the CT scorecard (the KPI file wins), never the IDs file, Remove and Undo
node test/smartlink.cjs "final/Cadence.html" /tmp/exports test/shots   # Export › Smart-Link attendance: FRiENDi and FRiENDi Pay only, Smart-Link's sheet and formulas, a late day as Attend with its minutes, the shared month's corrections, Saved workbooks
node test/mcibook.cjs "final/Cadence.html" test/shots           # Build › the workbook for higher management: the card's states, R24 on the fixture month, the file's 15 sheets with every formula giving back Cadence's number, Saved workbooks
node test/absgrid.cjs "final/Cadence.html" test/shots           # the deduction email's Absenteeism table: every cell on one line at any window width, fixed widths, the email as wide as the table
node test/weekly.cjs "final/Cadence.html" test/shots           # WFM team › Weekly commercial: the month from the history, the sheet read (another file refused, a drop read once), the exports' numbers, the complaints email's numbers first (another email refused), outages typed, pasted and undone, settings, the deck and the email to the VP, another day, the shared settings and outages, the senior manager without the tab, phone width
node test/attupd.cjs "final/Cadence.html" test/shots           # Emails › Deduction and absences › Corrections after the review: a champion's table pasted, typed lines (choose between two people, a range's OFF day, clear), exceptions as the supervisors list them (the deduction, the email and its workbook follow), Apply, Undo, Remove, an .eml chosen and dropped, a picture refused, a final month, text as text, the senior manager without the box
node test/teamline.cjs "final/Cadence.html" test/shots         # the reporting line: a supervisor's and a manager's own people only (pages, forms, attendance, questions, agents' pages, templates); the write queue and both data stores refuse a record of someone outside it, the roster too; the WFM team as before
node test/wfmeml.cjs "final/Cadence.html" test/shots           # WFM team › Report builder › WFM Daily Review's .eml: the day's exports attached byte for byte, in the order dropped (poster and HTML), a file taken out, a newer Virgin PostPaid export, Clear, a name in Arabic letters, Mask customer numbers on (the Interactions export not attached)
node test/wfmdays.cjs "final/Cadence.html" test/shots          # WFM team › Report builder › WFM Daily Review, a Sunday's drop (Thursday to Saturday at once): each day's review reads its own summaries, Interactions and adherence (paired with the brands by their agents), its .eml carries its own files, a day without one of them has that slot empty
node test/spvupd.cjs "final/Cadence.html" test/shots           # Team › Corrections after the review for a supervisor and a manager: no box before the review, typing only, the directions after 1.5 seconds (mouse and keyboard, Escape, a screen reader), their own people and the period only, Apply (a final month: the deduction's own), Undo, Remove of their own, the WFM team's box and the email follow, no box once the final is made, text as text, View as
node test/perfrev.cjs "final/Cadence.html" test/shots          # WFM team › Performance Review: a made-up .msg chosen and one dropped, its tables listed, the deck and the email to the VP, a made-up Call history (.xlsx, and an .xls) counted and kept with the shared days, what counts, Clear and Undo, a pasted text, a picture refused, the senior manager without the tab, phone width
node test/viewas.cjs "final/Cadence.html" test/shots           # the admin's View as (every role, a supervisor's team, the complaint manager's team, an agent's page, nothing saved while viewing, no daily report in a preview) and the Showcase (sections, figures, Present)
node test/ux.cjs "final/Cadence.html" test/shots /tmp/exports   # the interaction layer: ⓘ and Show guidance, keys, one-line steps, Copy and Filter, Results bulk decisions, Quality tabs, Enter and paste, slim Import, Show all, the drawers' ⓘ, the Showcase's words
node test/meeting.cjs "final/Meeting kit/05 Cadence - Demo.html" "final/Meeting kit/06 Live drop pack (made-up, Sep 2026)" test/shots   # the demo file (opens anywhere, nothing stored), no KPI file asked for, the bell's buttons, How on Results, the calculator, the presenter's keys, View as an agent, Import
bash tools/meeting/build.sh                                                        # the meeting kit from the current build (made-up data; needs ffmpeg)
bash tools/deck/build.sh /tmp/mc-deck                                              # the overview deck, as the Showcase (made-up data; needs Playwright and pptxgenjs)
npm test                                                                          # unit checks, the counting rules against v33 (test/ref), the reconcile engine, the recogniser, the attendance template, the CT incentive workbook, Smart-Link's attendance file, the weekly presentation's numbers and PowerPoint, the corrections read after the deduction email, the performance review's tables and deck, the emails' workbooks, the one-page one-to-one, the supply chain (GSAP's SHA-256, no npm code, the CI token, no web address in the page)
```

They load the page with `window.__NOLOCK__` and `window.__ROSTER__` (the existing test hooks) and `window.__mcUser`,
a test-only pretend person that `auth.js` honours only when there is no data store and sign-in is off.
