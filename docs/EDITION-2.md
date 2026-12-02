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
| 3 · Import with Resolve, and Build all | One decision queue; Build all; Apply and rebuild; R10, R11, R15; the 15-sheet workbook for higher management | Waits for the final October 2026 workbook (the model, 6.3) |
| 4 · The Month page and the five stages | Every role's lane; the senior manager's stages A to E; the deduction email's three stages | |
| 5 · Supervisors and agents | The month strip; attendance in plain words; Send to WFM; forms that start written; Question this | |
| 6 · Quality and getting in | The three quality stages; requests routed by "I am …"; Give all | |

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

## Open points and inputs

- **The final October 2026 incentive workbook** ("Member Care Monthly incentive - Oct 2026", the version sent to higher
  management) is the model of phase 3's workbook: the same 15 sheets, columns, blocks and formulas (6.3), and the phase 3
  acceptance test compares October 2026 built again with it. It is needed before phase 3's workbook is built. Only its layout
  goes into the code; names, IDs and figures stay out of the repository.
- The bands' edge readings (an AHT of exactly 170 s, an SM-AHT of 180 s, a resolution time of 35:00 or 45:00) are Cadence's, to
  confirm with the senior manager (6.4).
