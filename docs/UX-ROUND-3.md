# UX round 3: the whole journey, and a better way to do it (proposal)

**Status: a proposal for your approval. Nothing in it is built.** What was built in this round (R19, R16, R15 and the roster
engine) is in [`UX-ROUND-2.md`](UX-ROUND-2.md), section 14. Measured with the same walker as rounds 1 and 2, on the current build,
with made-up people only (176 on the roster, 12 supervisors, about 14 agents each; 22 working days a month).

## 1. The journey today, from the first day to the month's end

| When | Who | Job (walk) | Clicks | Keys | Out of Cadence | Places | Looked up |
|---|---|---|---|---|---|---|---|
| Once | Admin | Open the shared data, the first account (OD1) | 3 | 37 | 2 (the browser's folder picker, Edit files) | 2 | 2 |
| Each new person | Person, admin | An account, the role, in (OD2) | 6 (person 4, admin 2) | 62 | 4 (two browser boxes; the person tells the admin, the admin tells the person) | 3 | 2 |
| Every day | WFM analyst | The day's reports: exports in, four brand emails and the IVR email to Outlook (W4, suites) | about 17 actions | 0 | 5 (Outlook) | 2 | 0 |
| Day 1–2 | WFM analyst | Build the month (W1) | 15 | 4 | 1 | 7 | 3 |
| | WFM analyst | Fix the roster: names, duplicates, IDs, status (RF1) | 15 | 7 | 0 | 1 | 3 |
| | WFM analyst | Attendance templates to the supervisors (W2) | 3 | 0 | 1 | 2 | 1 |
| Day 3 | Quality | The Final EVAL (Q1) | 2 | 0 | 1 | 1 | 0 |
| Day 5–10 | Senior manager | The month close: 8 steps (S1) | 17 | 39 | 5 (Outlook) | 3 | 1 |
| Day 5–9 | Supervisor | The team's one-to-ones arranged (P8B) | 3 | 10 | 0 | 2 | 0 |
| | Supervisor | One agent's one-to-one (P1), × 14 agents | 6 (84) | 123 (1,722) | 0 | 2 | 0 |
| | Supervisor | The final on an agent's part, × agents with an account (AG1) | 4 | 40 | 1 (tell the agent) | 1 | 0 |
| | Agent | Their part, the signature, an objection (AG1) | 8 | 200 | 0 | 1 | 0 |
| Day 8 | Supervisor | An objection answered (AG1) | 3 | 52 | 0 | 1 | 0 |
| Day 10 | WFM manager | The deduction and absences email (M1) | 8 | 10 | 2 (Outlook) | 3 | 1 |
| After the review | WFM analyst | A correction, then the incentive file again (W3) | 7 | 16 | 1 | 3 | 1 |

**Where the effort goes, a month:**

1. **The supervisors' typing.** One-to-ones are about 1,700 keys a month per supervisor (123 a form, 14 agents), over 20,000 for
   the 12. Most of it restates what Cadence already knows: the results, last month's actions, the weakest KPI.
2. **The analyst's daily emails.** About 17 actions and 5 trips to Outlook every working day: about 370 actions and 110 trips a
   month, for the same four brand emails and one IVR email each day.
3. **The hand-offs.** The month close is 10 steps over 6 roles. Each step waits for the one before, and people are told by
   emails and messages from outside Cadence (5 Outlook trips for the senior manager alone; "it's ready" between people). Nobody
   sees the whole month in one place: each role has its own page.
4. **Building the month across 7 places.** Import, Review's Checks, Issues, KPI results, Preview, Export (four separate
   builds), plus the roster fixes. The roster now has one place (section 14 of round 2).

## 2. The new way, change by change

Each change keeps every calculation, rule, workbook, email, deck, form and permission as it is. The tool still sends nothing and
makes no network request: emails stay Outlook drafts. Every change made with these is in the Undo history.

### N1. The month on one page, for everyone (the biggest change)

**Today:** the 10 close steps live on the senior manager's Supervisors page; each role sees its own steps in its bell and Today
list, on its own pages.
**New:** a **This month** page, the same for every role: the 10 steps as one timeline (day 1 to 10), each with its owner, its
state (done, ticked by the tool when it sees it done; due; late), and the **one button** that does it for the person whose step
it is. Above it, for the person looking: *What is mine now* and *What I am waiting for, and from whom*. During the close
(days 1 to 10) it is everyone's first page; the rest of the month, their usual first page.
**Effect:** no searching for the step; everyone sees who the month is waiting for, so fewer "is it ready?" messages.
**Size:** large (a new page; the steps, their auto-ticks and their links exist). **Risk:** low; it shows what is there.

### N2. Hand-offs inside Cadence: the next person is told, and the bell counts it

**Today:** the bell's number counts only what is late or due soon; a hand-off (the results are on the agents' pages, an agent's
part came in, the final waits for the agent's signature, an account waits for a role) is a line in the list, or a message
someone sends from outside.
**New:** when a step is done, the next owner's bell counts it, as R19 now does for accounts waiting for a role: the supervisors
when the results are shared ("one-to-ones can start"), the senior manager when the EVAL is in and when every team is finished,
the agent when the final is there to sign, the supervisor when agents wait for approval. The "ready" email stays possible but
is no longer needed for people who use Cadence.
**Effect:** most "it's ready" messages go: about 1 trip out of Cadence per hand-off, 6 or more a month per role.
**Size:** small to medium (the items exist; their count and their wording change). **Risk:** a busier bell: only hand-offs
for the person count.

### N3. The day's reports in one action

**Today:** after the day's exports, for each of the four brands: open its card, save or copy the email, drag it to Sent; then
the IVR scorecard and its email: about 17 actions and 5 trips to Outlook.
**New:** after the day's exports, one button **Prepare the day's emails** makes the four brand emails and the IVR email together
(five Outlook drafts in one download, with the same content as today), and **Mark all sent** moves the five to Sent together
(one Undo). The board stays for the day something needs looking at.
**Effect:** about 17 actions to 3, and 5 Outlook trips to 1, every working day: about 300 actions a month for the analyst.
**Size:** medium. **Risk:** low; the drafts are byte for byte today's.

### N4. One-to-ones that start written

**Today:** the form has the results; the supervisor types what was discussed, the root cause, three actions (an action, an
owner, a due date) and the review date: 123 keys an agent.
**New:** the form starts as a draft the supervisor edits: *What was discussed* names the agent's results below target and above
it (from the month's row); last month's agreed actions come with their status (the follow-up exists); each KPI below target
proposes an action from a short list the senior manager keeps (Settings, one line per KPI, written by your team, no AI); the
owner and the review date as today (P08a). The agent's part stays theirs.
**Effect:** about 123 keys an agent to about 30 (an estimate, to be measured): about 1,300 keys a month per supervisor.
**Size:** medium. **Risk:** forms that all read alike; the draft is plainly marked as a draft until edited, and the PDF is the
same form.

### N5. Build the month in one pass

**Today:** 7 places and 15 clicks: files in on Import, then Review's tabs one by one, then Export's four builds.
**New:** one drop takes everything for the month (the exports, the attendance sheets, the EVAL, the IDs file, HR's hire
dates; Recognise files already routes each). Then **Before you build**: one list (Fix the roster, the attendance clashes, the
KPI gaps), the sure fixes in one click. Then **Build everything**: the workbook, the incentive file, the history and Smart-Link
in one go, each file saved as today.
**Effect:** 7 places to 2, about 15 clicks to 6.
**Size:** medium. **Risk:** building everything at once hides a step someone wanted to look at; Export's four buttons stay.

### N6. The senior manager's close, step by step on N1

**Today:** 17 clicks, 39 keys, 5 trips to Outlook over 3 places; the VP's address is set once, folded.
**New:** from N1's timeline, each of the senior manager's steps is one button that opens the email draft with its recipients
(from Set once) and its attachment already in it; Finalize, the final result form and the final incentive data come one after
the other.
**Effect:** about 17 clicks to 10; the 5 sends stay in Outlook, one click each.
**Size:** small (on N1). **Risk:** low.

### N7. Access by invitation

**Today:** a new person makes an account and waits; they or the admin message each other twice.
**New:** the admin lists who is coming (name, username, role) once; when that person makes their account with that username,
their role is waiting for them, and the data key is given the next time any admin opens Cadence (as the tool already does for
a role given before the person had a key). Agents keep choosing their supervisor, who is told by N2.
**Effect:** the messages go; the person is in the same day without anyone being asked.
**Size:** medium. **Risk and decision:** this stores something new in the shared data (the invitations). The brief says nothing
new is stored without your approval, so it is a separate yes or no. An invitation gives no access by itself: the role takes
effect only for that username, and only an admin session gives the data key.

### N8. The roster kept right, not fixed later

**Today (after this round):** Fix the roster finds the problems when the analyst opens it.
**New:** the scan runs when files come in: the analyst's bell counts the sure fixes, and the IDs file, HR's hire dates and the
Teams Distribution become sources the engine proposes from when they are dropped, instead of separate imports to remember.
**Effect:** problems are caught on the day they arrive, before the build.
**Size:** small. **Risk:** low.

## 3. Order, if you approve

| # | Change | Who gains | Size | Effect (estimated, measured again after) |
|---|---|---|---|---|
| 1 | N3 The day's reports in one action | WFM analyst | medium | about 300 actions and 90 Outlook trips a month |
| 2 | N4 One-to-ones that start written | Supervisors | medium | about 1,300 keys a month per supervisor |
| 3 | N2 Hand-offs counted in the bell | Everyone | small to medium | most "it's ready" messages |
| 4 | N1 The month on one page | Everyone | large | the month in one place |
| 5 | N6 The senior manager's close on N1 | Senior manager | small | about 7 clicks a month |
| 6 | N5 Build the month in one pass | WFM analyst | medium | 5 places and 9 clicks a month |
| 7 | N8 The roster kept right | WFM analyst | small | problems caught on arrival |
| 8 | N7 Access by invitation | New people, admin | medium | the waiting and the messages (needs your yes on new stored data) |

Each is built and proved as before: its own test, every suite, the outputs compared with today's, the jobs walked again.

## 4. For your decision

1. Which of N1 to N8, and in this order?
2. N7 stores invitations in the shared data: yes or no?
3. N4: who writes the short list of actions per KPI (the senior manager in Settings is proposed)?
4. N1: should This month be everyone's first page during the close (days 1 to 10), or a page in the sidebar only?

## 5. A second opinion

You asked for a second opinion from another model on this. It could not be reached from this session: the service answered that
the model needs usage credits on the account. When it is available, its review will be added here before anything is built.
