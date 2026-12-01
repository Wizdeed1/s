// Cadence - UI and UX.docx: the interface and the experience of Cadence. The principles, the look (Beyond One's colours under
// glass), the layout and navigation, the page patterns, each role's interface, how it is worked (Undo, confirmations, Search,
// keys, typing in tables), the words, motion, sizes, accessibility, how the experience is measured, and where it lives in the code.
// The facts come from the code (js/ui6/00_tokens.css and the other layers, js/shell.js, js/ux.js, js/undo.js, js/caps.js,
// js/i18n.js), the README's design sections, docs/UX-BRIEF.md and docs/UX-ROUND-2.md / -3.md. The screenshots are of made-up
// people only (ux-after/shots, tools/uiux/shots).
// Usage: NODE_PATH=$(npm root -g) node tools/uiux/make_uiux.cjs [out.docx]
const path = require('node:path');
const K = require('../dockit.cjs');
const { P, H1, H2, H3, caption, label, bullets, steps, table, card, note, gap, img, imgRow, W } = K;
const root = path.join(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(root, 'final', 'Cadence - UI and UX.docx'));
const SHOT = n => path.join(root, 'ux-after', 'shots', n + '.png'), NEW = n => path.join(root, 'tools', 'uiux', 'shots', n + '.png');

// ------------------------------------------------------------------------------------------------ the diagrams
async function layersDiagram() {
  const Wd = 900, Hd = 520, L = [
    ['The ground', 'one still wash of colour: near-white with blue (Light), deep navy (Dark)', '#EEF4FC', '#9DB4D6'],
    ['Glass panels', 'every card and panel: translucent, a rim of light, round corners', '#E3F0FA', '#4A90C8'],
    ['Floating glass (z 32–34)', 'the bar, sticky bars: blur what scrolls under them', '#D7E9F8', '#2F7FC0'],
    ['Menus, sheets, dialogs (z 40–65)', 'menus 40 · scrim 50 · sheets 55 · dialogs 60 · popovers 65', '#CFE3F5', '#1F6FB2'],
    ['Tooltips, toasts, Search (z 70–90)', 'tooltips 70 · toasts 75 · Search 90', '#C3DBF1', '#155FA0'],
    ['The lock (z 100)', 'the sign-in and the lock screen: the page behind cannot be used', '#1E2A44', '#0A1222'],
  ];
  const bw = 760, bh = 58, x = 70;
  const body = L.map(([t, s, f, st], i) => {
    const y = Hd - 20 - (i + 1) * (bh + 12), dark = i === L.length - 1;
    return `<rect x="${x + i * 6}" y="${y}" width="${bw - i * 12}" height="${bh}" rx="14" fill="${f}" stroke="${st}" stroke-width="1.6"/>` +
      K.txt(x + 24 + i * 6, y + 25, t, { a: 'start', fs: 16, b: true, c: dark ? '#FFFFFF' : '#111827' }) + K.txt(x + 24 + i * 6, y + 45, s, { a: 'start', fs: 13.5, c: dark ? '#D6DBE7' : '#374151' });
  }).join('');
  return K.svgShot(K.svgDoc(Wd, Hd, `${K.txt(450, 26, 'Each layer floats over the one below it', { fs: 15, b: true, c: '#111827' })}${body}<path d="M40,${Hd - 40} L40,60" class="ar"/>${K.txt(30, 52, 'up', { fs: 12 })}`), Wd, Hd);
}

// ------------------------------------------------------------------------------------------------ the content
(async () => {
  const layers = await layersDiagram();
  const ph = {};
  for (const [k, f] of [['dash', SHOT('admin-dash-light-desktop')], ['dashDark', SHOT('admin-dash-dark-desktop')], ['dashPhone', SHOT('admin-dash-light-phone')],
    ['spvPhone', SHOT('spv-team-dark-phone')], ['agentAr', NEW('agent-me-dark-phone-arabic')], ['agent', NEW('agent-me-dark-desktop')], ['build', SHOT('user-build-light-desktop')],
    ['analytics', SHOT('user-wfm-light-desktop')], ['cycle', SHOT('senior-cycle-light-desktop')], ['team', SHOT('spv-team-light-desktop')], ['quality', SHOT('quality-quality-light-desktop')],
    ['results', SHOT('wfm-results-light-desktop')], ['wait', SHOT('pending-wait-light-desktop')], ['show', SHOT('admin-show-light-desktop')],
    ['fix', NEW('fix-the-roster-light-desktop')], ['match', NEW('match-finder-light-desktop')]]) ph[k] = await K.photo(f);
  const D = 620, shot = (k, t, c) => [img(ph[k], D, t), caption(c || t)];

  const C = [];
  C.push(...K.cover('The interface, and the experience', 'How Cadence, the Member Care workforce tool, looks and is worked: the ideas behind it, the look, the layout and the navigation, the patterns every page is made of, each role\'s interface, the words, the motion, the sizes, accessibility, how the experience is measured, and where it all lives in the code.',
    ['Every name and number in the pictures is made up. The pictures are 1,440 × 900 (a computer) and 390 × 844 (a phone).']));

  // contents
  const parts = [['1', 'The ideas behind it'], ['2', 'The look'], ['3', 'Layout and navigation'], ['4', 'The patterns every page is made of'], ['5', 'Each role\'s interface'],
    ['6', 'How it is worked'], ['7', 'The words'], ['8', 'Motion'], ['9', 'Sizes: computer, tablet, phone'], ['10', 'Accessibility'], ['11', 'How the experience is measured'], ['12', 'Where it lives in the code']];
  C.push(new K.Paragraph({ heading: K.HeadingLevel.HEADING_1, children: [new K.TextRun('Contents')], pageBreakBefore: true }),
    table([['Part', 'What it covers'], ...parts.map(([n, t], i) => [`${n}. ${t}`, [
      'Who it is for, the principles, the three design decisions it is built on',
      'The ground and the glass, colour, type, shape and space, depth, Light and Dark, Less transparency',
      'The bar, each role\'s pages, the toolbar, the page frame, the phone',
      'The Dashboard, numbered steps, tabs, tables, panels, dialogs, toasts, the board, drop zones, status',
      'The admin, the WFM analyst, the WFM manager, the senior manager, the supervisor, the quality team, the agent, a person waiting',
      'A quiet page, Undo and Redo, what asks first, Search, the keys, typing in tables, files in, feedback',
      'Title case, plain English, what the messages say, Arabic for the agents',
      'What moves, how fast, and what stays still',
      'How the page changes from a wide screen to a phone',
      'Contrast, focus, the keyboard, screen readers, motion and transparency settings, right to left',
      'The walker, the two rounds measured, and the proposal waiting for a decision',
      'The style layers, the interface modules, the rules for changing the look, the tests that hold it'][i]])], [3300, W - 3300]));

  // 1 ideas
  C.push(H1('1. The ideas behind it'),
    P('Cadence is opened every working day by the people who run Member Care\'s month: the WFM analysts and the WFM manager, the senior manager, about a dozen supervisors, the quality team, the admin, and the agents for their own page. Most of them use it for minutes at a time between other work. So the interface is built to be calm, exact and quick to read, and to put back anything done by mistake.'),
    H2('The principles'),
    table([['Principle', 'What it means on the page'],
      ['Numbers first, decoration last', 'A page leads with what someone acts on: the figures, what is due, what is wrong. The only ornament is the logo\'s pixel squares.'],
      ['One colour for what can be done', 'Blue marks links, focus, selection, the current place and the main action. Green, orange, red and blue are kept for good, warning, bad and information.'],
      ['The month\'s order', 'Each role\'s pages, tabs and steps read in the order the work is done, the most urgent first: numbered steps, numbered tabs, the next step marked.'],
      ['A quiet page', 'A page\'s lead, a step\'s caption and a card\'s caption sit behind an ⓘ next to the title. Status, numbers, warnings and actions stay on the page. Show guidance puts every explanation back for someone learning.'],
      ['Everything can be put back', 'Each change a person makes is in their Undo history; the toast after it offers Undo. So most actions happen at the first click, without a dialog.'],
      ['Ask only when it cannot be put back', 'Finalize, Reopen, building the workbook, sending and access ask first; everything else does not.'],
      ['Nothing leaves without the person', 'The tool sends nothing: every email is an Outlook draft the person sends, every file a download they keep.'],
      ['Still for everyday work', 'Movement marks arriving somewhere new; a redraw, a filter or a sort stays still, and nothing moves for someone whose computer asks for less motion.'],
      ['One interface per role', 'Each role sees its own pages, built around its own month. The admin can preview any of them (View as).']], [2700, W - 2700]),
    H2('Three decisions it is built on'),
    P('Each was chosen from samples and laid over the one before; what a later one did not change still holds.'),
    table([['Decision', 'When', 'What it set', 'Where it lives'],
      ['Option A, by Apple\'s Human Interface Guidelines', 'October 2026', 'The layout, the navigation, the words (title case), the controls\' behaviour, tables, materials (blur only on what floats), motion for everyday work', '`js/shell.js`, `js/caps.js`, `js/ui6/20_shell.css` to `95_responsive.css`'],
      ['Beyond One', '6 November 2026', 'The company\'s colours (ink, white, the blue 0D76BD, the pixel colours), Poppins, the moving logo, the decks\' look', '`js/ui6/05_brand.css`, `98_beyond.css`, `js/bodeck.js`'],
      ['Glass', '15 November 2026', 'The ground, translucent panels with a rim of light, the floating bar across the top, the Dashboard\'s headline panel, Archivo Expanded titles, Less transparency', '`js/ui6/00_tokens.css`, `98_glass.css` (the last layer), `js/glass.js`'],
      ['Interaction design', 'November 2026', 'A quieter page (ⓘ), steps one line each, table tools, typing in tables, keys', '`js/ux.js`, `js/ui6/76_ux.css`'],
      ['UX round 2', 'December 2026', 'Undo and Redo, fewer steps, Fix the roster, the Match finder', '`js/undo.js`, `js/rosterfix.js`, `js/sysnames.js`']], [2500, 1500, 3600, W - 7600]));

  // 2 look
  C.push(H1('2. The look'),
    P('One clean, still wash of colour behind every page, nothing drawn on it, and every panel on it is glass: translucent, with a rim of light, a soft shadow, round corners and a soft light that follows the pointer. What floats over the page as it scrolls (the bar, menus, drawers, dialogs, sticky bars) blurs what is behind it.'),
    ...shot('dash', 'The admin\'s Dashboard in Light', 'The Dashboard in Light: the headline panel ("September, still a draft."), the wall of tiles, the quick actions, the KPI cards and the month close.'),
    ...shot('dashDark', 'The admin\'s Dashboard in Dark', 'The same page in Dark: a deep navy night under smoked glass. Every colour has its dark value; nothing else changes.'),
    H2('Colour'),
    P('The colours are named once, as tokens in `js/ui6/00_tokens.css`, and every layer uses the names. Dark redefines the same names. The main ones:'),
    table([['Token', 'Light', 'Dark', 'Used for'],
      ['`--bg` and `--sky`', '#EAF1FB, a wash from #F7FAFF to #DFE9F9', '#070B14', 'The ground behind every page'],
      ['`--surface`, `--raised`', 'white at 70 % and 84 %', 'smoked navy at 60 %', 'Glass panels; a panel lifted over another'],
      ['`--ink`, `--muted`', '#0A1222, #41506A', '#F3F5FA, #B3BBCB', 'Text; secondary text (about 7:1)'],
      ['`--accent`, `--accent-text`', '#1273D4, #0B5CAE', '#4AA3FF, #7CC0FF', 'Links, focus, selection, the current place, the main action'],
      ['`--good`, `--warn`, `--bad`, `--info`', '#0A6A4D, #93450A, #BD1219, #0B5CAE', 'lighter values of each', 'Status text, each with a tint (`-bg`), a line (`-line`) and a mark (`-mark`)'],
      ['`--px1` … `--px9`', '#ED1C24 red, #ED7D31 orange, #F6ADCC pink, #0D76BD blue, #9693C8 lavender, #BF9DCA lilac, #0C7B6C teal, #007FA2 teal blue, #080808 ink', 'the same', 'The logo\'s pixel squares; marks'],
      ['`--c1` … `--c6`', '#1273D4, #0C9B80, #6E68B8, #D6438A, #D2691A, #0A8FC2', 'lighter values', 'The series of the charts'],
      ['`--brand-virgin`, `--brand-friendi`, `--brand-fpay`', '#D7141A, #1E9AA3, #0B6E78', 'the same', 'Where a brand is named'],
      ['Attendance codes', 'At work, off, AL, SL, absent, overtime: a tint and an ink each', 'darker tints', 'The attendance grid']], [2350, 2700, 1800, W - 6850]),
    gap(80), note('Contrast', ['Text keeps 4.5:1 or better on its glass and on the ground, in Light and in Dark; secondary text near 7:1; controls and focus rings 3:1. The checks are in `test/glass.cjs` and `test/theme.cjs`.']),
    H2('Type'),
    table([['Typeface', 'Where', 'Built in'],
      ['**Archivo Expanded** 800', 'Page titles in capitals ("WFM TEAM"), the Dashboard\'s headline', '`vendor/fonts/archivo-expanded-latin-800-normal.woff2`, SIL Open Font License 1.1'],
      ['**Poppins** 300 to 700', 'Headings, the greeting (light, the name in bold), KPI figures, small-capital labels', '`vendor/fonts/poppins-latin-*.woff2`, the Beyond One template\'s typeface'],
      ['**Geist** 100 to 900 (variable)', 'Text and tables', '`js/fonts.css`; body text uses San Francisco on a Mac or iPhone'],
      ['Noto Sans Arabic (else Segoe UI, Tahoma)', 'The agent\'s page in Arabic', 'The computer\'s own']], [2700, 3700, W - 6400]),
    P('Figures in tables use tabular numbers, so columns of numbers line up.', { before: 80 }),
    H2('Shape and space'),
    table([['Token', 'Value', 'Used for'],
      ['`--r-ctl`, `--r-card`, `--r-dlg`, `--r-chip`', '12 px, 20 px, 24 px, round', 'Controls; cards and widgets; dialogs and sheets; chips and pills'],
      ['`--s1` … `--s10`', '4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px', 'Every gap and padding (a 4 px grid)'],
      ['`--ctl`, `--ctl-sm`, `--ctl-lg`', '36, 30, 44 px', 'Control heights; 44 px where fingers touch'],
      ['`--row`, `--row-h`', '44, 38 px', 'List rows; table rows'],
      ['`--bar-height`, `--tab-h`', '64 px', 'The floating bar; the phone\'s tab bar'],
      ['`--maxw`, `--prose`, `--gutter`', '1,440, 820, 32 px', 'The widest page; the widest paragraph; the page\'s side margin']], [3100, 2600, W - 5700]),
    H2('Depth'),
    P('Glass is translucent white over the ground, its blur `blur(26px) saturate(1.7)` (`14px` on small pieces), with a sheen from the top left and a rim of light. Shadows are long and soft, tinted with the brand\'s navy: a card, a raised card, a hovered card, a popover, a dialog and a sheet each have their own. The layers float in a fixed order:'),
    img(layers, 560, 'The layers of the page'), caption('The order things float in, from the ground up (the layer tokens, --z-bar to --z-lock).'),
    H2('Light, Dark and Less transparency'),
    ...bullets(['**System**, **Light** or **Dark**: in the account menu (everyone), in Settings, or by Search ("dark", "light", "theme"). System follows the computer and changes with it. The choice is kept in this browser and applied before the first paint, so the page never flashes the wrong colours (`js/theme_boot.html`).',
      '**Less transparency** (account menu): solid panels and no blur, for an older computer; kept in this browser and there before the first paint. A computer that asks for reduced transparency gets it by itself.',
      'The browser\'s toolbar colour follows the page (`theme-color`).']));

  // 3 layout
  C.push(H1('3. Layout and navigation'),
    H2('The bar'),
    P('A floating glass bar runs across the top of every page: the moving Beyond One logo, the role\'s pages with a blue pill that slides to the page you are on, Search, and the toolbar\'s buttons at its right end. When a role\'s pages do not fit, Search shrinks to its icon, then the pages go to icons with the name of the page you are on (pointing at an icon shows its name).'),
    table([['In the toolbar', 'What it does'],
      ['Search (Ctrl K)', 'One box that guesses what you want: a person, a measure, a page, a setting'],
      ['The reporting period', 'The month every page shows (not on Build). A final month shows a lock and is read-only'],
      ['Undo, Redo', 'Put back the last change, make it again (in the account menu on a phone, and when the pages need the room)'],
      ['Refresh data', 'Read the shared data again now, instead of within a few seconds'],
      ['The bell', 'What is late or due soon for this person, with a count; for the admin, accounts waiting for a role'],
      ['How to use', 'Each department\'s steps; the shortcuts; Work faster'],
      ['Settings', 'For the people who build the month'],
      ['The account menu', 'Appearance (System, Light, Dark), Less transparency, Show guidance, Keyboard shortcuts, Manage accounts and View as another role (admin), Change username, Change password, How to use, Settings, Lock now, Sign out; on a phone also Undo and Redo']], [2400, W - 2400]),
    H2('Each role\'s pages'),
    P('The role decides the pages, in the order the month is done. A link to a page the role cannot use says "Not one of your pages".'),
    table([['Role', 'Pages in the bar', 'First page'],
      ['Admin', 'Dashboard, WFM team, Quality, Supervisors, Team, Results, Showcase', 'Dashboard'],
      ['WFM analyst', 'Dashboard, WFM team, Team', 'Dashboard'],
      ['WFM manager', 'Dashboard, WFM team, Results, Team', 'Dashboard'],
      ['Senior manager', 'Dashboard, Supervisors, Team, Results, WFM team', 'Dashboard'],
      ['Supervisor', 'Team (My team)', 'Team'],
      ['Quality team', 'Quality', 'Quality'],
      ['Agent', 'My page', 'My page'],
      ['Waiting for a role', 'None', 'Waiting for access']], [2200, 5000, W - 7200]),
    H2('The page frame'),
    ...bullets(['**The title**: a small eyebrow with the role ("WFM ANALYST"), then the page\'s title in Archivo Expanded capitals, then its ⓘ. The tabs or the steps come right under it.',
      '**The status line**: under the title, what the month is ("Draft · saved by the tool as the month was built…"; a final month says so).',
      '**Today**: on a person\'s first page, what they have to do now, built from what the tool already knows.',
      '**The foot**: Search, How to use and Back to top; "Workforce Management · one set of data, a page for every role".',
      '**The save state**: Saving…, All changes saved, or Not saved with **Try again**. While the shared data is still being read, a pill at the top says what is being read and how far it is.']),
    H2('On a phone'),
    P('A glass bar on top with the moving mark, Search, the period, the bell and the account; the pages in a glass tab bar at the bottom, where thumbs are. A role with five pages or fewer has every page in the tab bar; the admin, with seven, gets **More**; a role with one page (the supervisor, the quality team, the agent) has no tab bar. The account and period menus open as sheets from the bottom; a drawer swipes away to the right.'),
    imgRow([{ d: ph.dashPhone, w: 190, title: 'The admin on a phone', cap: 'The admin: the tab bar with More' }, { d: ph.spvPhone, w: 190, title: 'A supervisor on a phone, Dark', cap: 'A supervisor in Dark: one page, no tab bar' }, { d: ph.agentAr, w: 190, title: 'An agent on a phone, in Arabic', cap: 'An agent in Arabic: right to left' }]));

  // 4 patterns
  C.push(H1('4. The patterns every page is made of'),
    P('Every page is built from the same small set of patterns, so what is learned on one page works on the next.'),
    H2('The Dashboard'),
    P('The first page of the admin, the WFM analyst, the WFM manager and the senior manager. A headline panel: the greeting and the date, the month and where it stands in the wide headline ("SEPTEMBER, STILL A DRAFT."), how many of the month\'s steps are recorded, **Every deadline**, the three latest months as tabs in the panel\'s notch, and the team as a wall of tiles (one per agent, by team, brighter is better adherence, the five lowest in red). Then the quick actions for the role, the KPI cards (Agents, Adherence, AHT, Absent days, Deduction minutes, Final %, each with the change against the month before and a six-month line), **Month close** (a ring for the senior manager\'s steps done), Needs attention, the trend chart (by measure, team or brand, with a table view) and Data status.'),
    H2('Numbered steps'),
    P('A page that holds a month\'s work shows it as numbered steps down a line. Each step is one line: its number, its title with its state (done with when and by whom, next, not recorded), its ⓘ and its button. Its cards open when it is next, or always where they are the working data; the chevron or the title opens and closes it, remembered in this browser. A progress bar above says how many are done, with **Go to step** and **Open all**. What is there to look things up, and what is set once, come after the steps under small headings.'),
    ...shot('cycle', 'The senior manager\'s Supervisors page: the month close as eight numbered steps', 'Supervisors: the month close as eight numbered steps, each one line with its button; step 4 is open with the teams that finished.'),
    H2('Tabs and segmented controls'),
    ...bullets(['**Numbered tabs** where the order matters: WFM team\'s month is 1 Import, 2 Review, 3 Export, 4 Emails; a supervisor\'s Team is 1 Attendance, 2 Objections, 3 One-to-ones.', '**Tab groups** under small labels: WFM team\'s This month, Every day, Every week, Insight and Keep.', '**Segmented controls** for a choice of view: a pill with a white thumb.', 'Tabs keep the filters chosen above them.']),
    ...shot('build', 'The WFM analyst\'s WFM team page, on Import', 'WFM team › Import: the numbered tabs, the tab groups, the drop zone for the month\'s files, the four Genesys exports with their state, and what the workbook still needs.'),
    H2('Filters and tables'),
    ...bullets(['A **filter bar** (brand, team, supervisor, search by name, Genesys name or National ID) with removable chips, Clear all, and a line saying what the filters affect.',
      'Tables: alternating rows instead of lines, headings that stay on top, sortable columns, 25 rows a page, a row opens the person\'s panel and Esc returns to the row.',
      'A data card\'s header has **Copy** (a table for Outlook and Excel, and tab text) and, on a long table with no search, **Filter rows**. A click on a National ID copies it.',
      'Chips for status (Eligible; Final 80% is under 80%; Not arranged), in the status colours.',
      'A long list to read shows 10 lines, then **Show all**.']),
    ...shot('team', 'A supervisor\'s Team page', 'A supervisor\'s Team: the filter bar, the team\'s tiles, the tabs and the agents\' table with its chips.'),
    H2('Panels from the right, dialogs, toasts'),
    table([['Pattern', 'When it is used', 'How it behaves'],
      ['A panel from the right (drawer)', 'Work on one thing beside the page: a person, Link a name, Fix the roster, Match system names, Recognise files, Settings, the rules', 'A floating sheet with soft corners, the page dimmed behind; Esc or the close button returns the focus to where it was; on a phone it swipes away to the right'],
      ['A dialog', 'Only for what cannot be put back: Finalize, Reopen, Build the workbook, sending, access', 'Says what will happen (Finalize: what locks); building the workbook asks first with Cancel focused'],
      ['A toast', 'After a change, a download, a copy', 'A dark pill at the bottom (a light pill in Dark) with what happened and an action: **Undo**, **Open**, **See**'],
      ['A popover (ⓘ)', 'An explanation', 'Point at it, focus it, or click to pin it; Esc closes'],
      ['A sheet from the bottom', 'The account and period menus, More, on a phone', 'Swipes down to close']], [2300, 3400, W - 5700]),
    ...shot('fix', 'Fix the roster, a panel from the right', 'People › Fix the roster: what is wrong with the roster, grouped Sure, To check and For information, each with its evidence and its buttons; the sure fixes in one click.'),
    H2('The board'),
    P('WFM team › Emails › Daily brand emails is a board: **To check** (the checks found something), **Ready to send** and **Sent**. A card opens its email below. A card is dragged to Sent once it went out: it lifts and tilts on the way, the lane lights up and a toast offers Undo; dragging it out of Sent takes that back. Between To check and Ready nothing moves: the checks decide. The arrows move between the cards, and **Mark as sent** under the opened email does the same without dragging.'),
    H2('Files in'),
    P('A drop zone takes every file of the month at once, in any order: "Drop files here, or click to choose". Each file goes to its place (the four Genesys exports, the attendance sheets, the IDs file); a file the tool is not sure of, or one that could do harm where it lands, opens **Recognise files**: one card per file saying what it is and why, its month, the people in it and where it goes. A ready export is one slim line with its Ready chip.'),
    H2('Status and progress'),
    ...bullets(['A **busy pill** at the top while the shared data is read.', 'Honest progress on a build, then "Saved … at 09:21. Nothing was sent or uploaded."', 'Email steps record "Copied" or "Downloaded" with the time.', 'A step\'s tick says when and by whom.', 'The leave-page warning only while a file is read or a save is in flight.']));

  // 5 roles
  C.push(H1('5. Each role\'s interface'),
    P('Each role has its own interface, built around its own part of the month. The pictures are of made-up people.'));
  const role = (t, rows, k, c) => [H2(t), ...(k ? shot(k, t, c) : []), card(rows, 1800), gap(80)];
  C.push(...role('The WFM analyst', [['Pages', 'Dashboard, WFM team, Team'], ['Built around', 'Building the month: files in, the checks, the roster, the four builds, the emails; the day\'s reports every day'], ['Patterns', 'Numbered tabs, the drop zone, Recognise files, Review\'s Checks with filter tiles, the Link panel, Fix the roster, the board, Export\'s next build as the main button']], 'analytics', 'WFM team › Analytics: the month\'s measures as tiles (the one shown below is tinted), adherence by month, and each team against its target.'),
    ...shot('match', 'Match system names with the finder', 'Match system names: the names in the exports that match nobody, each with its picker and a find button; the people of the teams the exports count come first, the others folded.'),
    ...role('The WFM manager', [['Pages', 'Dashboard, WFM team, Results, Team'], ['Built around', 'The deduction and absences email (for review, then final), the analysts\' work, the results; vacation cover for an analyst'], ['Patterns', 'The deduction email opens on the stage that comes next; Results\' Show filters and bulk bar']], 'results', 'Results: the month\'s tiles, every agent with Show filters, ticks and a bulk bar (Eligible, Not eligible, By the rules, Copy names, Copy IDs).'),
    ...role('The senior manager', [['Pages', 'Dashboard, Supervisors, Team, Results, WFM team'], ['Built around', 'The month close: eight numbered steps from the incentive data for review to the final incentive data; the rules and scorecards'], ['Patterns', 'Numbered steps with their buttons, Finalize through a dialog that says what locks, Set once (addresses, due days, the scorecard)']]),
    ...role('The supervisor', [['Pages', 'Team (My team)'], ['Built around', 'The team: attendance, objections, the one-to-ones, Finish my team'], ['Patterns', 'Numbered tabs, the filter bar, the agents\' table, the one-to-one form on one page, ticks and Arrange on this day']]),
    ...role('The quality team', [['Pages', 'Quality'], ['Built around', 'Six steps: the EVAL template, the Final EVAL, the names, the DRC-CSAT, the quality KPIs, the accepted objections'], ['Patterns', 'Numbered steps with a progress bar, team tabs over the grid, a column pasted from Excel checked then saved as one change']], 'quality', 'Quality: six steps, the progress bar with the next step, and Go to step.'),
    ...role('The agent', [['Pages', 'My page'], ['Built around', 'Their own month: results, attendance, the one-to-one to fill in or sign, objections; in English or Arabic'], ['Patterns', 'The month\'s status first, then a one-to-one waiting for them, then the results; the language switch (العربية / English); the month arrows']], 'agent', 'An agent\'s page in Dark: who they are, the month\'s status (final), the KPI cards and the performance figures.'),
    ...role('The admin', [['Pages', 'Every page, and the Showcase'], ['Built around', 'Accounts and access, every role\'s work when needed, the meeting'], ['Patterns', 'Manage accounts (search, role chips, waiting first), View as (a preview that saves nothing), the Showcase (Present, Try it, View a role)']], 'show', 'The Showcase: how Cadence counts every bonus, told for a meeting, with a made-up champion.'),
    ...role('A person waiting for access', [['Pages', 'Waiting for access'], ['Built around', 'Telling the person what happens next: an admin gives the role (an agent waits for their supervisor)'], ['Patterns', 'One page, no bar of pages; the account menu to sign out']], 'wait', 'Waiting for access: the page says who gives the role and that it opens by itself.'));

  // 6 working
  C.push(H1('6. How it is worked'),
    H2('A quiet page, help on demand'),
    P('The main view keeps what someone acts on. Explanations sit behind an ⓘ next to the title they explain: point at it, focus it or click to pin it; Esc closes. **Show guidance** (account menu, Shift H, or the shortcuts sheet) puts every explanation back under its title, remembered in this browser, for someone learning. How to use, the shortcuts, How this was counted and the forms stay as they are.'),
    H2('Undo and Redo'),
    ...bullets(['Two arrows before Refresh data, **Ctrl Z** and **Ctrl Y** (**⌘ Z**, **⌘ Shift Z**), Search, and the toast after each change.',
      'One history per person in the tab: the last 50 changes, in memory only (gone after a reload or a sign-out).',
      'Before each: the person may still make it, the month is not final, its save went through, and nobody else changed it since. If someone did, a dialog asks: **Keep their change** or **Undo anyway**.',
      'Only what the change touched is put back. In a box being typed in, Ctrl Z undoes the typing.',
      'Not in it: finalizing or reopening a month, sending, signing, files made, accounts and access. A change sent to someone (a supervisor\'s final) or a data import closes the history of what it wrote.']),
    H2('What asks first'),
    P('Because almost everything can be undone, almost nothing asks. Dialogs are kept for what cannot be put back: **Finalize** and **Reopen** a month (the dialog says what locks), **Build the workbook** (Cancel has the focus), sending, and access. Removing a rules set, resetting the supervisor scorecard and similar changes happen at the first click, with Undo.'),
    H2('Search'),
    P('**Ctrl K** (or **/**) opens one box on every page that guesses what you want: a person, a measure, a page or a setting ("dark", "theme"). ↑ ↓ choose, Enter opens, Tab completes; recent searches can be cleared.'),
    H2('The keys'),
    table([['Keys', 'What they do'],
      ['Ctrl K or /', 'Search'], ['?', 'The shortcuts sheet'], ['Shift H', 'Show or hide the guidance on the pages'],
      ['g then a letter', 'A page: d Dashboard, w WFM team, i Import, e Export, q Quality, c Supervisors, t Team, r Results, m My page (only the role\'s own pages)'],
      ['[ and ]', 'The month before, the month after'], ['Ctrl Z, Ctrl Y', 'Undo, Redo'], ['Esc', 'Close a panel, a popover or a menu, and return to where you were']], [2400, W - 2400]),
    H2('Typing in tables'),
    P('Enter saves and goes down, Shift Enter up, ↑ ↓ move, Esc puts the value back; the cursor comes back to the right box after the page redraws. A column pasted from Excel (Ctrl V) is checked, then saved as one logged change.'),
    H2('Feedback'),
    table([['Moment', 'What the person sees'],
      ['A change', 'The page shows it at once; the save state says Saving…, then All changes saved; a toast with Undo'],
      ['A save that failed', 'Not saved (the reason). Check your connection. **Try again** sends the latest of each failed save once more'],
      ['A file read', 'The file\'s line turns Ready, with what was found; a file that cannot be placed opens Recognise files'],
      ['A build', 'Honest progress, then where it was saved and "Nothing was sent or uploaded."'],
      ['Someone else\'s change', 'The page updates within seconds, by itself'],
      ['A preview (View as)', 'Nothing is saved; the admin is told now and then']], [2400, W - 2400]));

  // 7 words
  C.push(H1('7. The words'),
    ...bullets(['**Plain English**, short sentences, the words the team uses ("the deduction email", "one-to-ones", "the incentive data").',
      '**Title-style capitalization** on buttons, menus, tabs, segmented controls, the bar\'s items and column headings ("Build the Month"), done on screen by `js/caps.js`. The emails, forms, files, toasts and the one-to-one forms keep their words exactly.',
      '**Messages say what happened and what to do next**: "Not saved (timeout). Check your connection and try again."; "The browser did not allow the folder. Try again and choose Allow."',
      '**Reassurance where it matters**: "Nothing was sent or uploaded." after a build; "Numbers can still change until the senior manager finalizes the month." on a draft.',
      '**Numbers with their units**: SR, %, minutes, days; dates written out ("Tuesday 1 December 2026").',
      '**Arabic for the agents**: their own page, the forms to sign, objections and Today can be read in Arabic (`js/i18n.js`); the page then reads right to left, with numbers kept left to right.']),
    note('Kept word for word', ['The emails (their templates byte for byte), the Excel workbooks, the PDF forms and the decks keep their words whatever the interface does. The interface changes how they are reached, never what they say.']));

  // 8 motion
  C.push(H1('8. Motion'),
    P('Movement marks arriving somewhere new and the moments that matter; what is done many times a day stays still.'),
    table([['What moves', 'How'],
      ['Arriving at a page or a tab', 'Its panels float up in turn (40 ms apart), the title comes out of a blur, the numbers count up and a chart\'s lines draw themselves'],
      ['The Dashboard', 'The headline\'s words come out of a blur and the wall of tiles waves in, on arriving and when the month changes'],
      ['A click', 'A ripple where you click; buttons press in a little'],
      ['The board', 'A card lifts and tilts as it is dragged; the lane lights up'],
      ['A drawer or the More sheet on a phone', 'Follows the finger and closes from where it lets go, at its speed (a flick closes from anywhere, a slow pull past half closes)'],
      ['The logo', 'Its mosaic steps through eleven frames every 400 ms while the words stay']], [3000, W - 3000]),
    gap(80),
    table([['Token', 'Value', 'Token', 'Value'],
      ['`--t-micro`, `--t-press`', '120 ms', '`--t-ws` (a page)', '380 ms'], ['`--t-hover`', '180 ms', '`--t-chart` (a chart drawing)', '620 ms'],
      ['`--t-small`', '220 ms', '`--t-exit`', '200 ms'], ['`--t-panel`', '320 ms', '`--stagger`', '40 ms'],
      ['`--ease-out`', 'cubic-bezier(.22, 1, .36, 1)', '`--ease-drawer`', 'cubic-bezier(.32, .72, 0, 1)']], [2400, 2419, 2400, 2419]),
    gap(80), note('What stays still', ['A redraw, a filter, a sort, typing, a save. Scrolling is the browser\'s own. With reduced motion on the computer, nothing moves (a fade at most) and the logo keeps still on its first frame. The motion library (GSAP) is built into the page.']));

  // 9 sizes
  C.push(H1('9. Sizes: computer, tablet, phone'),
    P('The page is one layout that changes with the room it has. The bar fits itself first (Search to its icon, then the pages to icons); then the page changes at three widths, with smaller changes in between.'),
    table([['Width', 'What changes'],
      ['1,440 px and wider', 'The page stops widening (`--maxw`); the ground fills the rest'],
      ['Below 1,280 px', 'Search shrinks to its icon; the KPI cards go three to a row'],
      ['Below 1,024 px', 'The Dashboard\'s grid, Import and Review\'s checks go to one column; their side cards stop following the scroll'],
      ['Below 768 px (a phone)', 'The tab bar at the bottom, rows on two lines, menus as sheets from the bottom, Undo and Redo in the account menu'],
      ['Between', 'Smaller changes at 1,180, 1,100, 900, 860, 720, 640, 600 and 420 px wide, and at 860 and 640 px high']], [2600, W - 2600]),
    ...bullets(['Hover effects only where there is a mouse (`hover: hover` and `pointer: fine`); buttons at least 44 px high where fingers touch (`pointer: coarse`).', 'Printing has its own rules: no bar, no panels, no toasts, black on white.']),
    imgRow([{ d: await K.photo(SHOT('user-build-light-tablet')), w: 300, title: 'WFM team on a tablet', cap: 'WFM team on a tablet (768 × 1,024)' }, { d: ph.dashPhone, w: 200, title: 'The Dashboard on a phone', cap: 'The Dashboard on a phone (390 × 844)' }]));

  // 10 accessibility
  C.push(H1('10. Accessibility'),
    table([['Need', 'What the interface does'],
      ['Seeing the text', '4.5:1 or better for text on glass and on the ground, near 7:1 for secondary text, 3:1 for controls and focus rings, in Light and in Dark'],
      ['Seeing where you are', 'A visible blue focus ring on every field and control; the current page has the pill; the next step is marked'],
      ['The keyboard', 'Every action works from the keyboard: Tab, Enter, Esc, the arrows in tables and lists, the shortcuts; the board has arrows and Mark as sent instead of dragging; Esc returns the focus to where it was'],
      ['Screen readers', 'Each ⓘ is a real button with a name ("About Results") and its explanation as the description; toggles say whether they are open (`aria-expanded`) or on (`aria-pressed`); boxes have labels ("Role of …"); live regions announce toasts and status'],
      ['The lock', 'The sign-in and the lock screen sit over everything, and the page behind cannot be reached'],
      ['Motion', 'Reduced motion turns movement into a fade or nothing'],
      ['Transparency', 'Less transparency, or the computer\'s reduced transparency, gives solid panels and no blur'],
      ['Contrast settings', 'More contrast is followed; Windows contrast themes (forced colours) are handled'],
      ['Language', 'The agent\'s page in Arabic reads right to left, with numbers kept left to right'],
      ['Touch', '44 px targets where fingers touch; the tab bar where thumbs are']], [2300, W - 2300]),
    P('`test/glass.cjs`, `test/theme.cjs`, `test/overlays.cjs`, `test/ux.cjs` and `test/caps.cjs` check these on every change.', { before: 100 }));

  // 11 measured
  C.push(H1('11. How the experience is measured'),
    P('A small walker (`tools/ux/walk_jobs.cjs`) opens the built page as a role and does a job the way a person does: real clicks, real typing, real files. A counter inside the page records the clicks and keys, the files chosen, every page, tab, panel and dialog passed through, and the toasts; the walker writes down each decision, each look-up, and each trip out of Cadence to Outlook or Excel. It walks one person\'s path with made-up people.'),
    H2('Round 1: a quieter page (November 2026)'),
    table([['Measured on every role\'s pages', 'Before', 'After'],
      ['Words of prose', '7,522', '4,083'], ['Page height', '103,675 px', '87,256 px'], ['Quality (admin)', '273 words, 4,712 px', '14 words, 1,760 px'], ['Review › People', '40 words, 10,499 px', '23 words, 1,247 px']], [4638, 2500, 2500]),
    H2('Round 2: Undo and Redo, and fewer steps (December 2026)'),
    table([['Job', 'Before', 'After', 'What made the difference'],
      ['Build the month', '17 clicks, 4 keys', '15 clicks, 4 keys', 'The second name came up in the Link panel by itself'],
      ['A correction after the review', '2 decisions', '1 decision', 'The box started on the exact name'],
      ['The deduction email, review then final', '9 clicks', '8 clicks', 'The email opened on the stage that comes next'],
      ['One agent\'s one-to-one', '147 keys', '123 keys', 'Two owners and the review date start filled'],
      ['The team\'s one-to-ones arranged (14 agents)', '15 clicks, 140 keys', '3 clicks, 10 keys', 'Select all, one day, one click'],
      ['A mistake', 'Undo in the next 7 seconds, if at all', 'Undo at any time, and Redo', 'One history per person']], [3000, 1900, 1900, W - 6800]),
    P('Then **Fix the roster** put the roster\'s problems in one panel, and the Match finder and the folded list made matching names quicker.', { before: 100 }),
    H2('Round 3: the whole journey (a proposal, waiting for a decision)'),
    P('Every role\'s journey was walked from the first day to the month\'s end. The proposal (`docs/UX-ROUND-3.md`) is waiting for approval; nothing in it is built.'),
    table([['Change', 'Who gains', 'Effect (estimated)'],
      ['N3 The day\'s reports in one action', 'WFM analyst', 'about 17 actions to 3, and 5 Outlook trips to 1, every working day'],
      ['N4 One-to-ones that start written', 'Supervisors', 'about 123 keys an agent to about 30'],
      ['N2 Hand-offs counted in the bell', 'Everyone', 'most "it\'s ready" messages go'],
      ['N1 The month on one page', 'Everyone', 'the month close in one place, for every role'],
      ['N6 The senior manager\'s close on N1', 'Senior manager', 'about 17 clicks to 10'],
      ['N5 Build the month in one pass', 'WFM analyst', '7 places to 2, about 15 clicks to 6'],
      ['N8 The roster kept right', 'WFM analyst', 'problems caught when the files arrive'],
      ['N7 Access by invitation', 'New people, the admin', 'no waiting and no messages (stores something new: a separate yes or no)']], [3600, 2100, W - 5700]));

  // 12 code
  C.push(H1('12. Where it lives in the code'),
    H2('The style layers'),
    P('The look is 26 style sheets in `js/ui6/`, applied in the order of their numbers; the last layers win.'),
    table([['Layer', 'What it holds'],
      ['`00_tokens.css`', 'Every value named once: colours (Light and Dark), type, space, radii, shadows, glass, motion, layers'],
      ['`05_brand.css`', 'Beyond One\'s logos and Poppins (made by `js/make_brand.py`)'],
      ['`10_base.css`, `20_shell.css`', 'The base; the sign-in, the bar, the toolbar, the tab bar'],
      ['`30_controls.css`, `40_surfaces.css`, `50_overlays.css`', 'Buttons, fields, chips; the page head, cards, tables; panels, dialogs, menus, toasts'],
      ['`60_build.css` … `68_recog.css`', 'Build, Quality, People, How to use, the rules, Reconcile, Recognise files'],
      ['`70_ws.css`, `72_dash.css`, `74_steps.css`', 'Team and the other pages; the Dashboard; numbered steps'],
      ['`76_ux.css`', 'The quiet page (ⓘ), guidance, keys, table tools, and every layout rule added since'],
      ['`80_rb.css`, `82_weekly.css`, `83_upd.css`', 'The Report builder and the daily emails; Weekly commercial; corrections'],
      ['`90_motion.css`, `95_responsive.css`', 'Motion; the sizes, Arabic'],
      ['`98_beyond.css`, `98_glass.css`', 'Beyond One\'s look, then the glass, the last layer'],
      ['`99_showcase.css`', 'View as and the Showcase']], [3700, W - 3700]),
    H2('The interface\'s modules'),
    table([['Module', 'What it does'],
      ['`js/ui3_body.html`', 'The page\'s markup: the bar, every page\'s frame, the panels and dialogs'],
      ['`js/shell.js`', 'The bar, the toolbar, the phone\'s tab bar'],
      ['`js/glass.js`', 'The little the glass needs beyond the styles: the bar\'s pill, the light that follows the pointer'],
      ['`js/motion.js`', 'The arrivals, the counting numbers, the drawn charts, the swipes'],
      ['`js/ux.js`', 'The ⓘ, Show guidance, the keys, the steps\' opening and closing, Copy and Filter rows, typing in tables'],
      ['`js/caps.js`', 'Title case on the controls'],
      ['`js/undo.js`', 'Undo and Redo: the history, the buttons, the checks'],
      ['`js/find.js`, `js/today.js`, `js/busy.js`', 'Search; Today and the bell; the busy pill'],
      ['`js/dash.js`', 'The Dashboard'],
      ['`js/i18n.js`', 'Arabic for the agents'],
      ['`js/viewas.js`, `js/showcase.js`', 'View as; the Showcase'],
      ['`js/theme_boot.html`', 'Light, Dark and Less transparency before the first paint']], [3700, W - 3700]),
    H2('Rules for changing the look'),
    ...bullets(['A colour, a size or a time is changed in `00_tokens.css`, never in a layer.', 'New layout rules go in `76_ux.css`; `05_brand.css`, `98_beyond.css`, `98_glass.css`, `js/glass.js`, the fonts and `assets/brand` stay as they are.', 'Every text from a file or a person is escaped before it is shown.', 'A change to the look must not change a calculation, an output, a stored record or a permission; the outputs are compared with the baseline after each round.', 'The tool makes no network request; the page refuses any web address.']),
    H2('The tests that hold it'),
    table([['Suite', 'What it checks'],
      ['`test/glass.cjs`', 'The ground, the glass, the bar and its pill, the headline panel, Less transparency, the phone, no network request'],
      ['`test/theme.cjs`, `test/caps.cjs`', 'Light and Dark; title case'],
      ['`test/motion.cjs`, `test/mailboard.cjs`', 'The arrivals; the board, its drag and Undo'],
      ['`test/ux.cjs`, `test/ux2.cjs`, `test/undo.cjs`', 'The quiet page and its tools; round 2\'s changes; Undo and Redo'],
      ['`test/steps.cjs`, `test/overlays.cjs`, `test/shots.cjs`', 'The order of every role\'s pages; panels and dialogs; screenshots of every page'],
      ['`test/flows.cjs`, `test/rosterfix.cjs`', 'The flows walked end to end; Fix the roster']], [3700, W - 3700]),
    gap(), P('All 48 browser suites run against one built page with `bash tools/runall.sh`.', { run: { color: K.MUTED } }));

  const d = K.doc({ title: 'Cadence - UI and UX', description: 'The interface and the experience of Cadence', header: 'Cadence · The interface, and the experience', children: C });
  const kb = await K.write(OUT, d); await K.close();
  console.log(`${path.relative(process.cwd(), OUT)}: ${kb} KB`);
})().catch(async e => { console.error(e); await K.close(); process.exit(1); });
