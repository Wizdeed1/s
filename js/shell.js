// ================================================================ THE SHELL (Option A): the sidebar, the toolbar, the phone tab bar
// The workspaces sit in a frosted sidebar (a 72 px rail on laptops, remembered in this browser); the toolbar carries the page
// title once the large title has scrolled away, the reporting period, the bell, help, settings and the account; Build has its own
// step bar. Light and dark follow the computer. On a phone the workspaces move to a tab bar at the bottom: every page when they
// fit (five or fewer), else four and More (Apple: avoid overflow tabs). A page the role cannot use is not in the navigation; opened
// by a link it says "Not one of your pages" with the way back. Nothing here reads or writes any data the role could not before.
const WS_LABEL = { dash: 'Dashboard', month: 'Month', build: 'WFM team', team: 'Team', results: 'Results', cycle: 'Supervisors', wfm: 'WFM team', quality: 'Quality', me: 'My page', show: 'Showcase', wait: 'Waiting for access', blocked: 'Not one of your pages' };
const WS_ICON = { dash: 'i-home', month: 'i-day', build: 'i-up', team: 'i-team', results: 'i-check', cycle: 'i-clock', wfm: 'i-chart', quality: 'i-star', me: 'i-user', show: 'i-present' };
const STEP_LABEL = { import: 'Import', review: 'People', export: 'Build', email: 'Email' };
const mqPhone = matchMedia('(max-width: 767.98px)'), mqLaptop = matchMedia('(max-width: 1279.98px)');
const lsGet3 = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };

// ---------------------------------------------------------------- the sidebar and its rail
/** 'rail' when the person narrowed it, 'open' when they pinned it open on a laptop, '' for the automatic choice */
function railPref() { return lsGet3('mc-rail'); }
function railNow() { const p = railPref(); return mqLaptop.matches ? p !== 'open' : p === 'rail'; }
function applyRail() {
  const on = railNow(), b = $('railBtn');
  document.documentElement.classList.toggle('rail', on);
  if (b) {
    b.setAttribute('aria-pressed', String(!on)); b.dataset.tip = on ? 'Expand the sidebar' : 'Collapse the sidebar';
    b.setAttribute('aria-label', on ? 'Expand the sidebar' : 'Collapse the sidebar');
    b.querySelector('span').textContent = on ? 'Expand' : 'Collapse';
  }
}
mqLaptop.addEventListener('change', applyRail);
$('railBtn').addEventListener('click', () => { const on = railNow(); lsSet2('mc-rail', on ? (mqLaptop.matches ? 'open' : '') : (mqLaptop.matches ? '' : 'rail')); applyRail(); requestAnimationFrame(thumbs); });
$('sidebar').addEventListener('click', e => {   // Search at the top, How to use and Settings at the bottom
  const b = e.target.closest('[data-sb]'); if (!b) return;
  if (b.dataset.sb === 'find') findOpen(); else if (b.dataset.sb === 'help') openDrawer('dHelp'); else if (b.dataset.sb === 'settings') openDrawer('dSettings');
});
// the rail's labels: a tooltip on hover, at once on focus
(() => {
  let tip = null;
  const show = b => {
    const lab = b.querySelector('span:not(.wsdot)');   // the bar's icons carry their names as a tip while the names are hidden (the compact bar)
    if (mqPhone.matches || !b.dataset.tip || (lab && lab.getClientRects().length)) return;
    tip = tip || Object.assign(document.createElement('div'), { className: 'railtip', role: 'tooltip', id: 'railTip' }); document.body.appendChild(tip);
    tip.textContent = b.dataset.tip; const r = b.getBoundingClientRect(); tip.style.top = Math.round(r.bottom + 10) + 'px'; tip.style.left = Math.round(r.left + r.width / 2) + 'px'; tip.hidden = false; b.setAttribute('aria-describedby', 'railTip');
  };
  const hide = () => { if (tip) tip.hidden = true; };
  const side = $('sidebar');
  side.addEventListener('mouseover', e => { const b = e.target.closest('button[data-tip]'); if (b) show(b); else hide(); });
  side.addEventListener('mouseleave', hide);
  side.addEventListener('focusin', e => { const b = e.target.closest('button[data-tip]'); if (b && b.matches(':focus-visible')) show(b); });
  side.addEventListener('focusout', hide);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
})();

// ---------------------------------------------------------------- the toolbar: the page title, the role, the period
function pageTitleNow() {
  const w = state.ws;
  if (w === 'build') return 'WFM team';
  if (w === 'dash') return 'Dashboard';
  const h = $('h-' + w); return (h && normSpace(h.textContent)) || WS_LABEL[w] || '';
}
function syncHead() {
  try { renderDeptGuide(); } catch (e) { /* the guide is drawn once the page has started */ }
  const t = pageTitleNow(), r = roleNow(), u = Auth.user();
  $('pageTitle').textContent = t;
  const tag = $('roleTag'); tag.hidden = !u || r === 'pending'; tag.textContent = ROLE_NAME[r] || '';
  document.title = t ? `${t} · Cadence` : 'Cadence';
  renderPeriod();
}
// ---- the reporting period (D13): every page except Build, where the month comes from the exports
/** WFM team › Interactions and WFM team › Daily keep their own months (the months that have those files); so does the deduction
    email (its month is the one its period ends in: November's runs 13 Oct – 12 Nov) */
const wfmOwnTab = () => (state.ws !== 'wfm' ? '' : state.wfmTab === 'inter' || state.wfmTab === 'daily' ? state.wfmTab : state.wfmTab === 'emails' && state.mailSub !== 'daily' && mailShared() ? 'ded' : '');
function dailyKs() { try { const H = state.dhist || {}, hk = new Set(); for (const secs of Object.values(H)) for (const r of ((secs.voice || {}).daily || [])) hk.add(r.date.slice(0, 7)); return [...new Set([...dailyMonths(), ...hk])].sort(); } catch (e) { return []; } }
function periodList() {
  const r = roleNow(), own = wfmOwnTab();
  if (r === 'agent') { const M = state.me; return M && M.months ? Object.keys(M.months).sort() : []; }
  if (state.ws === 'quality') return typeof qMonths === 'function' ? qMonths() : [];
  if (own === 'inter') return Object.keys(state.inter || {}).sort();
  if (own === 'daily') return dailyKs();
  if (own === 'ded') return dedMonths();
  return [...new Set([...wsMonths(), ...upMonths()])].sort();   // the WFM team: a month with saved uploads too, counted when chosen
}
function periodNow() {
  const r = roleNow(), own = wfmOwnTab();
  if (r === 'agent') return state.meMonth || '';
  if (state.ws === 'quality') return typeof qMonthNow === 'function' ? qMonthNow() : '';
  if (own === 'inter') return state.interK || '';
  if (own === 'daily') return state.dailyK || '';
  if (own === 'ded') return dedMonthNow();
  return wsMonthNow();
}
function periodFinal(k) { if (roleNow() === 'agent') { const M = state.me, x = M && M.months && M.months[k]; return !!(x && x.status === 'final'); } return monthLocked(k); }
const periodLabel = k => (roleNow() === 'agent' && typeof ymLabelT === 'function' ? ymLabelT(k) : ymLabel(k));
function renderPeriod() {
  const b = $('periodBtn'); if (!b) return;
  const w = state.ws, L = periodList(), k = periodNow();
  b.hidden = !L.length || !k || w === 'build' || w === 'wait' || w === 'blocked';
  if (b.hidden) { $('periodMenu').hidden = true; return; }
  const fin = periodFinal(k);
  $('periodLbl').textContent = periodLabel(k);
  $('periodSt').innerHTML = fin ? '<svg aria-hidden="true"><use href="#i-lock"/></svg>Final' : 'Open';
  $('periodSt').className = 'pst' + (fin ? ' fin' : '');
  b.setAttribute('aria-label', `Reporting period: ${periodLabel(k)}, ${fin ? 'final, read-only' : 'open'}. Choose another month.`);
}
function periodMenuHtml() {
  const L = periodList().slice().reverse(), k = periodNow();
  return `<div class="mhead">Reporting period</div>${L.map(x => { const f = periodFinal(x); return `<button role="menuitemradio" aria-checked="${x === k}" data-period="${esc(x)}"><span>${esc(periodLabel(x))}</span><span class="pst${f ? ' fin' : ''}">${f ? '<svg aria-hidden="true"><use href="#i-lock"/></svg>Final' : 'Open'}</span></button>`; }).join('')}
    <p class="mfoot">Final months are read-only; only the senior manager changes them.</p>`;
}
function setPeriod(k) {
  const r = roleNow();
  if (r === 'agent') state.meMonth = k;
  else {
    if (wfmOwnTab() === 'ded') { state.dedMonth = k; state.updRes = null; renderWs(); return; }   // the deduction email's own month
    if (wsMonths().includes(k) || upMonths().includes(k)) state.wsMonth = k; if (typeof qMonths === 'function' && qMonths().includes(k)) state.qMonth = k;
    if (Object.keys(state.inter || {}).includes(k)) state.interK = k;   // the same month on every page that has it
    if (dailyKs().includes(k)) { state.dailyK = k; state.dailyKPicked = true; }
  }
  renderWs();
  if (r !== 'agent' && !wfmOwnTab()) wsMonthCount(k);   // its saved uploads, when its numbers do not include them yet
}
// ---- menus in the toolbar (the period): open below their button, arrows move, Escape closes and returns the focus
let menuOpen = null;
function openMenu(btn, menu, html) {
  closeMenus();
  const am = $('acctMenu'); if (am && !am.hidden) { am.hidden = true; $('acctBtn').setAttribute('aria-expanded', 'false'); }   // one menu at a time
  if (html != null) menu.innerHTML = html;
  menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); menuOpen = { btn, menu };
  const on = menu.querySelector('[aria-checked="true"]') || menu.querySelector('button'); if (on) on.focus();
}
function closeMenus(back) {
  if (!menuOpen) return; const { btn, menu } = menuOpen; menuOpen = null;
  menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (back) btn.focus();
}
document.addEventListener('click', e => { if (menuOpen && !e.target.closest('.hpop')) closeMenus(); });
for (const id of ['periodMenu']) $(id).addEventListener('keydown', e => {
  const items = [...$(id).querySelectorAll('button')], i = items.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); closeMenus(true); }
  if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[0]).focus(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); (items[i - 1] || items[items.length - 1]).focus(); }
  if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
  if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
  if (e.key === 'Tab') closeMenus();
});
$('periodBtn').addEventListener('click', e => { e.stopPropagation(); if (menuOpen && menuOpen.menu === $('periodMenu')) { closeMenus(); return; } openMenu($('periodBtn'), $('periodMenu'), periodMenuHtml()); });
$('periodMenu').addEventListener('click', e => { const b = e.target.closest('[data-period]'); if (!b) return; closeMenus(true); setPeriod(b.dataset.period); });
// ---- the appearance in the account menu (System, Light, Dark): the menu stays open, so the change shows at once; left and right
// move between the three. The sliding thumbs of the segmented controls are measured again when the page turns light or dark.
$('acctMenu').addEventListener('click', e => { const b = e.target.closest('[data-theme-set]'); if (b) setTheme(b.dataset.themeSet); });
$('acctMenu').addEventListener('keydown', e => {
  const b = e.target.closest && e.target.closest('.appearseg button'); if (!b || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  const L = [...b.parentElement.querySelectorAll('button')], i = L.indexOf(b), rtl = getComputedStyle(b).direction === 'rtl';
  e.preventDefault(); L[(i + ((e.key === 'ArrowRight') !== rtl ? 1 : L.length - 1)) % L.length].focus();
});
document.addEventListener('mc-theme', () => requestAnimationFrame(thumbs));

// ---------------------------------------------------------------- the phone tab bar and its More sheet
/** the pages in the navigation: the month's build is part of the WFM team page, so it has no entry of its own */
function navList() { return wsOfNow().filter(w => WS_LABEL[w] && w !== 'build'); }
const navOn = w => w === state.ws || (w === 'wfm' && state.ws === 'build');
function tabBarHtml() {
  const L = navList(), more = L.length > 5, main = more ? L.slice(0, 4) : L;   // every page when five or fewer; else four and More (no overflow tab when it fits)
  const dot = w => { const d = $('wsSeg').querySelector(`[data-ws="${w}"] .wsdot`); return d ? `<span class="wsdot">${esc(d.textContent)}</span>` : ''; };
  const inMore = more && !main.some(navOn) && L.some(navOn);
  return main.map(w => `<button data-ws="${w}"${navOn(w) ? ' aria-current="page"' : ''}><svg aria-hidden="true"><use href="#${WS_ICON[w]}"/></svg><span>${esc(WS_LABEL[w])}</span>${dot(w)}</button>`).join('')
    + (more ? `<button data-tabmore${inMore ? ' aria-current="page"' : ''} aria-haspopup="dialog" aria-controls="moreSheet"><svg aria-hidden="true"><use href="#i-more"/></svg><span>More</span></button>` : '');
}
function renderTabBar() {
  const bar = $('tabBar'), L = navList(), on = L.length > 1;   // one page needs no tab bar (tab-bars.md): the agent's own page, the quality team's
  bar.hidden = !on; document.documentElement.classList.toggle('notabs', !on);
  bar.innerHTML = on ? tabBarHtml() : '';
}
function moreHtml(focus) {
  const L = navList(), main = L.length > 5 ? L.slice(0, 4) : L, rest = L.filter(w => !main.includes(w)), u = Auth.user();
  const ws = rest.map(w => `<button class="msitem" data-ws="${w}"${navOn(w) ? ' aria-current="page"' : ''}><svg aria-hidden="true"><use href="#${WS_ICON[w]}"/></svg><span>${esc(WS_LABEL[w])}</span></button>`).join('');
  return `${ws ? `<div class="msgrp"><small>Workspaces</small>${ws}</div>` : ''}
    <div class="msgrp"><small>Tools</small><button class="msitem" data-mact="find"><svg aria-hidden="true"><use href="#i-search"/></svg><span>Search</span></button><button class="msitem" data-mact="help"><svg aria-hidden="true"><use href="#i-help"/></svg><span>How to use</span></button>${isBuilder() ? '<button class="msitem" data-mact="settings"><svg aria-hidden="true"><use href="#i-gear"/></svg><span>Settings</span></button>' : ''}</div>
    ${u ? `<div class="msgrp"><small>${esc(u.name || u.username || 'Account')}</small>${Auth.isAdmin() ? '<button class="msitem" data-mact="accounts"><svg aria-hidden="true"><use href="#i-user"/></svg><span>Manage accounts</span></button>' : ''}<button class="msitem" data-mact="pw"><svg aria-hidden="true"><use href="#i-lock"/></svg><span>Change password</span></button><button class="msitem" data-mact="lock"><svg aria-hidden="true"><use href="#i-lock"/></svg><span>Lock now</span></button><button class="msitem" data-mact="out"><svg aria-hidden="true"><use href="#i-x"/></svg><span>Sign out</span></button></div>` : ''}`;
}
let moreFocus = null;
function moreOpen(focus) {
  moreFocus = document.activeElement;
  $('moreBody').innerHTML = moreHtml(); $('moreSheet').hidden = false; $('scrim').hidden = false; $('scrim').dataset.more = '1';
  const f = $('moreBody').querySelector('button'); if (f) f.focus();
}
function moreClose() {
  if ($('moreSheet').hidden) return;
  $('moreSheet').hidden = true; if ($('scrim').dataset.more) { delete $('scrim').dataset.more; if (!openId) $('scrim').hidden = true; }
  if (moreFocus && moreFocus.isConnected) moreFocus.focus();
}
$('tabBar').addEventListener('click', e => {
  const m = e.target.closest('[data-tabmore]'); if (m) { moreOpen(); return; }
  const b = e.target.closest('button[data-ws]'); if (b) goWs(b.dataset.ws);
});
$('moreSheet').addEventListener('click', e => {
  if (e.target.closest('[data-moreclose]')) { moreClose(); return; }
  const w = e.target.closest('button[data-ws]'); if (w) { moreClose(); goWs(w.dataset.ws); return; }
  const a = e.target.closest('[data-mact]'); if (!a) return; const act = a.dataset.mact; moreClose();
  if (act === 'find') findOpen(); else if (act === 'help') openDrawer('dHelp'); else if (act === 'settings') openDrawer('dSettings');
  else if (act === 'accounts') Auth.openAccounts(); else if (act === 'pw') Auth.change(); else if (act === 'lock') Auth.lock(); else if (act === 'out') Auth.signOut();
});
$('scrim').addEventListener('click', () => { if ($('scrim').dataset.more) moreClose(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('moreSheet').hidden) { e.preventDefault(); moreClose(); }
  if (e.key === 'Tab' && !$('moreSheet').hidden) {
    const f = [...$('moreSheet').querySelectorAll('button')].filter(x => x.offsetParent !== null); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});

// ---------------------------------------------------------------- the navigation follows the workspace (sidebar, tab bar, header)
/** a page from the navigation: the WFM team page opens on the tab last used there */
function goWs(w) { if (w === 'wfm') openWfmTeam(); else setWs(w); }
function syncNav() {
  const w = state.ws, L = navList();
  $('wsSeg').querySelectorAll('[data-ws]').forEach(b => {
    const on = navOn(b.dataset.ws); b.hidden = !L.includes(b.dataset.ws);
    b.setAttribute('aria-pressed', String(on)); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  L.forEach(x => { const b = $('wsSeg').querySelector(`:scope > [data-ws="${x}"]`); if (b) $('wsSeg').appendChild(b); });   // the role's own order, the same as its tab bar
  $('wsSeg').hidden = !L.length;
  const set = $('sbSec').querySelector('[data-sb="settings"]'); if (set) set.hidden = !isBuilder();
  $('buildBar').hidden = true;   // the month's steps are the WFM team page's tabs now
  document.body.dataset.ws = w;
  renderTabBar(); syncHead(); renderWfmHead();
}
// ---- links to a workspace (#/team): the page a role cannot use says so, with the way back
const hashWs = () => { const m = /^#\/([a-z]+)/.exec(location.hash || ''); return m ? m[1] : ''; };
function putHash(w) { if (!WS_LABEL[w] || w === 'wait' || w === 'blocked') return; const h = '#/' + w; if (location.hash !== h) { try { history.replaceState(null, '', h); } catch (e) { /* a file preview */ } } }
function showBlocked(w) {
  const L = navList();
  state.ws = 'blocked'; hidePop(); showWsView('blocked');
  $('blockedSub').textContent = `${WS_LABEL[w] || 'This page'} belongs to another role, so it is not in your navigation. Your pages are ${L.map(x => WS_LABEL[x]).join(', ') || 'not open yet'}.`;
  $('blockedBack').textContent = L.length ? `Go to ${WS_LABEL[L[0]]}` : 'Back';
  syncNav();
}
$('blockedBack').addEventListener('click', () => { const L = wsOfNow(); if (!L.length) return; setWs(L[0]); const h = $('h-' + L[0]) || $('pageTitle'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } else $('main').focus(); });   // the button went with the page: the focus goes to the new one
window.addEventListener('hashchange', () => {
  const w = hashWs(); if (!w || w === state.ws || !Auth.user() && !window.__NOLOCK__) return;
  const L = wsOfNow(); if (!L.length) return;
  if (L.includes(w)) setWs(w); else if (WS_LABEL[w]) showBlocked(w);
});
// ---- leaving the page while a file is read or a save is in flight (D14): the browser asks first, only then
window.addEventListener('beforeunload', e => { if (state.pending.length || inflight > 0) { e.preventDefault(); e.returnValue = ''; } });
// ---- the header's shadow once the page scrolls under it, and the skip link lands on the page
$('skipLink').addEventListener('click', e => { e.preventDefault(); const m = $('main'); m.focus({ preventScroll: true }); m.scrollIntoView({ block: 'start' }); });
applyRail();
// ---- steps: a page's work in the order it is done, then what is there to look things up, then what is set once (a .flow of
// .flowstep sections: .step is the build's own step bar)
/** one numbered step of a page: its number on a line down the left, its title, its state (done, next, or still to come), a short
    note (done when and by whom, how far it is), its actions, what it is for, then its own cards. title and note are text; cap,
    acts and body are HTML the caller made safe. short: the step's name in the page's "On this page" list */
function stepHtml(n, { id, title, short, cap = '', st = '', note = '', acts = '', body = '', open: openAs }) {
  // progressive disclosure: the step is one line; what it is for sits behind its ⓘ; its own cards open when it is the next step,
  // or when the person opened it (remembered in this browser), and close again with the chevron or a click on the title
  const key = id || `st-${String(short || title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || n}`;
  const hid = `sth-${key}`, cid = `stc-${key}`, bid = `stb-${key}`, chip = st === 'done' ? '<span class="pill good">Done</span>' : st === 'next' ? '<span class="pill info">Next</span>' : '';
  const open = !!body && uxStepOpen(key, openAs !== undefined ? !!openAs : st === 'next');   // openAs: a step whose cards are its working data stays open
  const tog = body ? `<button type="button" class="btn ghost icon sm stog" data-stog="${esc(key)}" aria-expanded="${open}" aria-controls="${esc(bid)}" aria-label="Details of step ${n}" title="${open ? 'Hide' : 'Show'} the details"><svg aria-hidden="true" width="16" height="16"><use href="#i-chev"/></svg></button>` : '';
  return `<section class="flowstep${st ? ' ' + st : ''}${body ? (open ? ' open' : ' shut') : ''}"${id ? ` id="${esc(id)}"` : ''} data-n="${n}" data-short="${esc(short || title)}" aria-labelledby="${esc(hid)}"><span class="stepn" aria-hidden="true">${st === 'done' ? '✓' : n}</span>
    <div class="stepbody"><div class="stephd"><h2 id="${esc(hid)}"><span class="sr">Step ${n}: </span>${esc(title)}${cap ? uxTipBtn(cid, title) : ''}</h2>${chip}${note ? `<small class="stnote">${esc(note)}</small>` : ''}${acts || tog ? `<div class="stacts">${acts}${tog}</div>` : ''}</div>${cap ? `<p class="cap stcap uxsrc" id="${esc(cid)}">${cap}</p>` : ''}${body ? `<div class="stepdet" id="${esc(bid)}"${open ? '' : ' hidden'}>${body}</div>` : ''}</div></section>`;
}
/** the steps' states in order: each one done, or the first not done (next), or still to come. skipL: steps that cannot be next
    (a month closed before, where a step the tool did not see is "not recorded") */
function stepStates(doneL, skipL = []) { let seen = false; return doneL.map((d, i) => (d ? 'done' : seen || skipL[i] ? '' : ((seen = true), 'next'))); }
/** a heading between the steps and the rest of a page: what is there to look things up, what is set once (its caption behind ⓘ) */
const phaseHtml = (t, cap = '') => { const id = `phc-${String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`; return `<div class="phase"><h2>${esc(t)}${cap ? uxTipBtn(id, t) : ''}</h2>${cap ? `<p class="cap uxsrc" id="${esc(id)}">${esc(cap)}</p>` : ''}</div>`; };
// ---- a long page (Supervisors) gets a local list of its sections, so each one is a click away (its steps first, numbered)
function sectionNav(bodyId) {
  const body = $(bodyId); if (!body) return;
  const old = body.querySelector(':scope > .secnav'); if (old) old.remove();
  const kids = [...body.children].flatMap(el => (el.matches('.flow') ? [...el.children] : [el]));
  const S = kids.filter(el => el.matches('.card, details.card, .flowstep')).map((el, i) => {
    if (el.matches('.flowstep')) { if (!el.id) el.id = `${bodyId}-st${i}`; return { id: el.id, t: `${el.dataset.n} · ${el.dataset.short}` }; }
    const h = el.matches('details') ? el.querySelector(':scope > summary') : el.querySelector('h2'); if (!h) return null;
    const t = normSpace(h.textContent).replace(/\s*·.*$/, ''); if (!t) return null;
    if (!el.id) el.id = `${bodyId}-s${i}`; return { id: el.id, t };
  }).filter(Boolean);
  if (S.length < 4) return;
  const nav = document.createElement('nav'); nav.className = 'secnav'; nav.setAttribute('aria-label', 'On this page');
  nav.innerHTML = `<span class="snl">On this page</span>${S.map(x => `<button data-sec="${esc(x.id)}">${esc(x.t)}</button>`).join('')}`;
  body.prepend(nav);
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.secnav [data-sec]'); if (!b) return;
  const el = $(b.dataset.sec); if (!el) return;
  if (el.matches('details') && !el.open) el.open = true;
  el.scrollIntoView({ block: 'start', behavior: RM() ? 'auto' : 'smooth' });
  const f = el.querySelector('h2, summary'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
});

// ---------------------------------------------------------------- How to use: each department's steps, the signed-in role first
const DEPT = [
  ['user', 'WFM analyst', [
    'Every morning, <b>WFM team › Report builder</b>: drop yesterday\'s exports (on a Sunday, Thursday to Saturday). MC Leaders and the WFM Daily Review are made here, and the four brand emails go to <b>WFM team › Emails</b>. For the IVR scorecard (a picture for Teams), drop the Virgin IVR\'s Flow Outcome Detail, Flow Milestone Detail and Data Actions Performance exports with them; the IVR numbers are not in the emails. Tickets that must not count go in MC Leaders\' <b>Tickets to exclude</b>.',
    '<b>WFM team › Emails</b> is shared with the WFM manager: the four daily brand emails and the month\'s deduction and absences emails. Edit them (SLA insight, subject, greeting, or the text right in the preview), then <b>Copy for Outlook</b> or <b>Download .eml</b> and send them from Outlook. Mark each one sent. The tool never sends anything itself.',
    'Every week, <b>WFM team › Weekly commercial</b>: the Weekly Commercial Presentation for the VP. The service level and the daily and monthly trends come from the brands\' history by themselves; drop the month-to-date <b>Call history</b> export from Crystal for the call reasons, and the <b>complaints email</b> (the Complaint Management team\'s answer to Weekly commercial meeting, saved from Outlook as .msg) for the complaints logged, resolved on time, still open and the top tickets (the Tickets export still works without it); add each outage once to the <b>Outages</b> list (or paste the rows from Excel), and the last 3 months go in the deck. <b>Download deck</b> makes the PowerPoint; <b>Email with the deck</b> the Outlook draft to the VP with it attached.',
    '<b>WFM team › Performance Review</b>: when the "MC performance Review" email comes (Rebooking, Network issues, Web + App, Social media and Vnet tickets by month), save it from Outlook (.msg) and drop it there. The tool reads its tables. Drop the <b>Call history export</b> from Crystal (.xls) for the OTP calls (two months, day by day) and the final termination calls (by month): the counts by day are kept, so each week\'s export adds its days. Drop your old deck (.pptx) once too: its OTP and final termination numbers are kept as they are, and the exports only add the days after them. For the brands\' slides drop the month\'s Call history export (Top Call Reasons) and the complaints email, the answer to Weekly commercial meeting (complaints logged, resolved on time, still open, Top Complaint Drivers), in step 2; the Tickets export still works without the email; without them those boxes show –. Also drop the <b>MC KPIs workbook</b> (.xlsx) for Rebooking by day, and once one of your decks (.pptx) for its logos. <b>Download deck</b> makes the MC performance Review as the team\'s own deck; <b>Email with the deck</b> makes the Outlook draft to the VP with it attached.',
    '<b>Emails › Daily brand emails › Brands\' history</b> (under the report day): <b>Export history</b> saves the history behind the month to date and the monthly tables as a member-care-history file; <b>Import history</b> brings such a file in, or the stand-alone Report Builder page itself (its .html, with the history built into it). It shows first what it adds per brand, then adds the months and days the tool does not have; where both have a day, the tool keeps its own numbers unless you tick to use the file\'s.',
    'At month end, the numbered tabs are the month\'s steps, in order: <b>1 Import</b>, <b>2 Review</b>, <b>3 Export</b>, <b>4 Emails</b>. On <b>Import</b>, drop every file of the month at once: the four Genesys exports, the supervisors\' filled attendance templates, the IDs file and the quality Final EVAL (the KPIs are worked out in the tool). The tool recognises each file on this computer and sends it where it belongs; anything it is not sure about, it asks.',
    '<b>Attendance</b>: CC and SM are counted from the Schedule and the Agent Status Timeline by themselves. For TS, MG, CT, QA, DE and WF, <b>Import › Attendance templates</b> makes one file per department for the month (one per supervisor when a department has several; or all of them as one .zip). Each opens on <b>How to fill</b>: a row only for each late, absent, leave or day off, every other day counts as a working day. Drop the filled files on Import.',
    'The CT team can send its <b>incentive workbook</b> instead (CT - Incentive - month, .xlsb or .xlsx: a block per day with the tickets, hours, % and Attendance). Drop it on Import: each CT agent\'s days come from its Attendance column, matched by the National IDs in its own list, and the month\'s <b>Utilization</b> (the average of each day\'s %) counts in the CT scorecard. It is never taken for the IDs file.',
    'Type the month\'s <b>DRC-CSAT</b> once (on Import or on Keep › People › KPI results): it counts for every agent.',
    'On <b>Keep › People › KPI results</b>, under the table: <b>Month figures</b> takes the floor\'s numbers once a month, one per brand (Service Level, Floor QoS / Empowerment, AHT, Resources Adherence, Utilization, Digital and Complaints resolution time) for the SPVs\', specialists\' and managers\' cards; <b>Typed by hand</b> takes a value for one person that is in no file (Staff Satisfaction, Digital projects, CST compliance…), or NA when a KPI does not apply. The scores follow at once.',
    '<b>Keep › People</b>: use <b>Match system names</b> to apply every Genesys name at once, and <b>Duplicates</b> to combine people entered twice. <b>Import › Resolve</b> lists what the tool needs you to decide.',
    '<b>Build</b>: <b>Build all</b> makes the month at once, after one question; <b>Build Excel</b> makes the deduction workbook, kept locked in <b>Saved workbooks</b> to download again (a plain copy in MC Data › MC Reports only if you choose it). People with no schedule in the month are left out of every sheet (Settings; Review › Checks names them).',
    '<b>Build › Build incentive file</b>: the incentive data workbook. It is kept with the shared data for the senior manager, who sends the incentive email to the champions (Supervisors › Incentive email); build it again after corrections and the senior manager gets the newer one. The card says so when the month\'s corrections changed after the file was built.',
    '<b>Refresh data</b> (the round arrows at the top of every page) reads the shared data again at once and counts the month again: use it when a change made on another computer has not shown yet.',
    '<b>Build › Smart-Link attendance</b>: first, <b>Set Smart-Link\'s list from its file</b> once (any of Smart-Link\'s attendance files: its ID and Name columns), so the file holds exactly Smart-Link\'s agents, the SM agents and those on Virgin too. Then the month\'s attendance of those agents in Smart-Link\'s own file (Smart-Link Attendance -Sep 2026.xlsx): each day\'s code, the late minutes and the counts with Smart-Link\'s formulas, and the National IDs, as Smart-Link\'s file has them. It is made from the shared month, with the supervisors\' corrections, and kept in Saved workbooks; send it to Smart-Link yourself.',
    '<b>Emails › Deduction and absences</b>: send the deduction for review, then the final after the review deadline (it lists what changed). Its attachment is one workbook with the Attendance Report and the Monthly Deduction, without National IDs. The email, its tables and its workbook run from the 13th of the month before to the 12th of the month (November\'s: 13 Oct – 12 Nov; Settings › Deduction period), the Attendance Report Virgin only: for the month\'s first days, drop the supervisors\' attendance sheets (and the month\'s Schedule and Agent Status Timeline for the minutes) in <b>The period</b> box, beside the email.',
    '<b>Corrections after the review</b> (above the deduction email): when a champion or a supervisor sends corrections, paste the table from their email (Name, Team, Dep and the days, like 27-Oct with SL leaves), drop the email itself (.msg or .eml) or a sheet, or type them, one a line: <i>set Nawaf as absent on 10 Oct</i>, <i>Sara K. SL 27-29 Oct</i>, <i>Omar late 20 min on 5 Oct</i>, <i>clear Nawaf 10 Oct</i>. Exceptions too, as the supervisors list them (a day, the name and the reason: <i>Oct-22 · Name · Excuse</i>, <i>PC loading for 2 min</i>, <i>4:00 PM - 4:30 PM</i>): the day\'s lateness is excused and its minutes, or the whole day, come off the deduction (the Diff); a leave changes the Attendance Report and that day\'s deduction goes. You see each day (now → new) and choose when two people have the name; <b>Apply</b> makes them the month\'s corrections, so every sheet, the workbooks and the final email have them. Undo, or Remove in the list, takes them back.',
    '<b>WFM team › Data</b>: <b>Export all data</b> puts everything the tool keeps in one file locked with a password you choose (to keep a copy, or to move the data to another folder or computer); <b>Import data</b> brings it back. Accounts and passwords are never in it.',
    'What you drop is kept (<b>Import › Saved uploads</b>): sign out and in, and the month is back. When the WFM manager is on vacation, tick it under Vacation cover on the WFM team page and you have their pages until they are back.',
    'The <b>bell</b> holds your deadlines and the checks; nothing takes space on the pages.']],
  ['wfm', 'WFM manager', [
    'Every morning, <b>WFM team › Emails › Daily brand emails</b>: the four emails the analysts made (Virgin Postpaid, Virgin Mobile, FRiENDi Mobile, FRiENDi Pay). Write the SLA insight, check the warnings, <b>Copy for Outlook</b>, send, then <b>Mark as sent</b>. Above the email the four are a board (To check, Ready to send, Sent): drag an email to <b>Sent</b> once it went out, or back out of it if it did not; the message that follows has <b>Undo</b>. The analysts can do the same, so whoever is in sends them. The Virgin Mobile and Virgin Postpaid emails have <b>IVR scorecard</b> when the day\'s IVR exports are in: the IVR numbers as a picture. There, <b>Open in Outlook (.eml)</b> makes the IVR Summary Daily Report email, ready to send, with the card written into it as text (sharp, not a picture); or paste the picture into Teams (the brand emails themselves have no IVR box).',
    'Every week, <b>WFM team › Weekly commercial</b>: the Weekly Commercial Presentation for the VP. The service level and the daily and monthly trends come from the brands\' history by themselves; drop the month-to-date <b>Call history</b> export from Crystal for the call reasons, and the <b>complaints email</b> (the Complaint Management team\'s answer to Weekly commercial meeting, saved from Outlook as .msg) for the complaints logged, resolved on time, still open and the top tickets (the Tickets export still works without it); add each outage once to the <b>Outages</b> list (or paste the rows from Excel), and the last 3 months go in the deck. <b>Download deck</b> makes the PowerPoint; <b>Email with the deck</b> the Outlook draft to the VP with it attached.',
    '<b>WFM team › Performance Review</b>: when the "MC performance Review" email comes (Rebooking, Network issues, Web + App, Social media and Vnet tickets by month), save it from Outlook (.msg) and drop it there. The tool reads its tables. Drop the <b>Call history export</b> from Crystal (.xls) for the OTP calls (two months, day by day) and the final termination calls (by month): the counts by day are kept, so each week\'s export adds its days. Drop your old deck (.pptx) once too: its OTP and final termination numbers are kept as they are, and the exports only add the days after them. For the brands\' slides drop the month\'s Call history export (Top Call Reasons) and the complaints email, the answer to Weekly commercial meeting (complaints logged, resolved on time, still open, Top Complaint Drivers), in step 2; the Tickets export still works without the email; without them those boxes show –. Also drop the <b>MC KPIs workbook</b> (.xlsx) for Rebooking by day, and once one of your decks (.pptx) for its logos. <b>Download deck</b> makes the MC performance Review as the team\'s own deck; <b>Email with the deck</b> makes the Outlook draft to the VP with it attached.',
    '<b>Emails › Daily brand emails › Brands\' history</b> (under the report day): <b>Export history</b> saves the history behind the month to date and the monthly tables as a member-care-history file; <b>Import history</b> brings such a file in, or the stand-alone Report Builder page itself (its .html, with the history built into it). It shows first what it adds per brand, then adds the months and days the tool does not have; where both have a day, the tool keeps its own numbers unless you tick to use the file\'s.',
    '<b>WFM team › Interactions</b>: add the week\'s interactions export.',
    '<b>WFM team › Emails › Deduction and absences</b>: the review and final emails for the month, from the shared month with the supervisors\' corrections. Edit any field, or the text in the preview, before you copy it. The email and its workbook run from the 13th of the month before to the 12th of the month (November\'s: 13 Oct – 12 Nov; Virgin only in the Attendance Report): <b>The period</b> box, beside the email, takes the supervisors\' sheets for the month\'s first days.',
    '<b>Corrections after the review</b> (above the deduction email): when a champion or a supervisor sends corrections, paste the table from their email (Name, Team, Dep and the days, like 27-Oct with SL leaves), drop the email itself (.msg or .eml) or a sheet, or type them, one a line: <i>set Nawaf as absent on 10 Oct</i>, <i>Sara K. SL 27-29 Oct</i>, <i>Omar late 20 min on 5 Oct</i>, <i>clear Nawaf 10 Oct</i>. Exceptions too, as the supervisors list them (a day, the name and the reason: <i>Oct-22 · Name · Excuse</i>, <i>PC loading for 2 min</i>, <i>4:00 PM - 4:30 PM</i>): the day\'s lateness is excused and its minutes, or the whole day, come off the deduction (the Diff); a leave changes the Attendance Report and that day\'s deduction goes. You see each day (now → new) and choose when two people have the name; <b>Apply</b> makes them the month\'s corrections, so every sheet, the workbooks and the final email have them. Undo, or Remove in the list, takes them back.',
    'When a WFM analyst is on vacation, tick their name under <b>Vacation cover</b> on the WFM team page: you then have their tabs (Import, Review, Export, Report builder) until you untick it.',
    '<b>WFM team › Data</b>: export all the data to one file locked with a password, or import such a file. Accounts and passwords are never in it.',
    '<b>Team › Objections</b>: fix the accepted objections on adherence and AHT.',
    'The <b>Dashboard</b> and <b>WFM team › Analytics</b> show the month against the months before. The <b>bell</b> lists what is due.',
    '<b>Refresh data</b> (the round arrows at the top of every page) reads the shared data again at once: use it when a correction or an email made on another computer has not shown yet.']],
  ['senior', 'Senior manager', [
    '<b>Supervisors › Month close</b> is the month in eight numbered steps, in the order they are done; each shows when it is done, and the next one is marked: 1 the incentive data for review to the champions, 2 the results on the agents\' pages, 3 the one-to-ones deadline and the "One-to-ones are ready" email, 4 the supervisors who finished and the objections (with the deadline reminder), 5 the results for review to the VP, 6 Finalize on Results, 7 the final result form (only those who earned it: 0 or no earned SR left off), 8 the final incentive data.',
    'Under the steps, <b>Set once</b>: the supervisor scorecard, the email addresses and the month close days. <b>Incentive rules</b> (at the top) keeps the scorecards, the bases, who is eligible and how the days and KPIs are counted. Percent KPIs and the Final % are rounded to a whole % before they count (94.99% → 95%); the days % is never rounded.',
    'Every department has a scorecard (CC, SM, CT, QA, WF, TS, DE, the SPVs), and the managers and some leads a card of their own (CT-SPV, CT-CCM, CT-SGM, OP-DIG, QA-MGR, WF-MGR, DE-MGR), which the WFM team gives on the person\'s page (Edit › Scorecard) or with a Scorecard column in the roster file. A card can have its own base per brand (the SPVs: 1600 SR Virgin, 1000 SR FRiENDi). Team Performance is the average final % of the people they supervise.',
    '<b>Results</b>: decide on eligibility where the rules say otherwise, adjust a result where needed (every change is logged), and <b>Finalize</b> the month.',
    '<b>Results › Reconcile with the old Excel</b>: drop the old final result (and the incentive or deduction workbook). The tool lines up every person and says why each number differs: an own base, an absence rule, a typing error in the old file. Each has a fix.',
    'The incentive email (steps 1 and 8, or <b>Supervisors › Incentive email</b>): the incentive data to the champions, for review and then final. The incentive file the WFM analysts built is attached by itself, without National IDs; drop an edited one to use it instead. The final has its usual body; what changed since the review is shown for you to check, not in the email. <b>Copy for Outlook</b> or <b>Download .eml</b>.',
    'The <b>bell</b> lists what is late or due soon.']],
  ['spv', 'Supervisor', [
    '<b>Team</b> shows your own agents with their numbers for the month; the header\'s month picker changes the month. The numbered tabs are your month\'s steps, in order: <b>1 Attendance</b>, <b>2 Objections</b>, <b>3 One-to-ones</b>.',
    '<b>Attendance</b>: correct a day when Genesys is wrong (only an agent\'s supervisor can). In CC and SM the days come from Genesys, which shows a sick day as absent: correct those to SL here.',
    'TS, MG, CT, QA, DE and WF: <b>Attendance › Get the template</b> for the month (or Search › Attendance templates): your department\'s file. It opens on How to fill, with examples. Write a row only for each day someone was late, absent, on leave or off on another day than their weekly days off (a From and a To date for several days), and send the file to the WFM team. Every other day counts as a working day.',
    '<b>Objections</b>: answer your agents\' objections before the deadline, and correct the accepted ones.',
    '<b>One-to-ones</b>: hold each one, fill in the form and send it to the agent; they add their part and sign the final.',
    'When every one-to-one is done, <b>Finish your team</b>: the senior manager is told straight away.',
    '<b>Waiting for approval</b>: approve new agent accounts and link each one to their name. The <b>bell</b> lists what is due.']],
  ['quality', 'Quality team', [
    '<b>Quality</b> is the month\'s quality work in six numbered steps, in order; the next one is marked. First, <b>EVAL template with IDs</b> gives you a workbook in your template with every agent\'s National ID, so each row links by its ID.',
    'Drop the month\'s Final EVAL in your template: Agent Name, Call QA, Ticket QA / Empowerment Utilization, Call Reason &amp; FCR Accuracy, Final Score, Critical Error and Number of Critical Errors (CT: Evaluation score). The analysts can also drop it on WFM team › Import with everything else.',
    'Call QA counts as Quality Observations, Ticket QA as Empowerment Utilization and CR as Call Reason &amp; FCR Accuracy (CT: the Final Score as Quality Observations and the Evaluation score as QA Evaluation). The Final Score itself is shown but does not count.',
    'Check the names the tool linked and link the ones left; the answers are remembered next month.',
    'Type <b>DRC-CSAT</b> once for the month: it counts for every agent.',
    'Correct any score in the table (logged). An Attitude critical error stops the incentive.',
    'Last, fix the objections the supervisors accepted on a quality KPI, and mark each one fixed.']],
  ['agent', 'Agent', [
    '<b>My page</b> shows your adherence, KPI results, attendance and one-to-ones. Change the month with the <b>month box</b> at the top (the arrows, or the list).',
    'One-to-ones: fill in your part and send it to your supervisor; sign the final when it arrives. One waiting for you shows at the top of the page.',
    'If a number is not right, <b>object</b> within the window shown on the page.',
    'The <b>bell</b> tells you what you need to do (sign, answer).',
    'The <b>العربية</b> button shows your page in Arabic.'], [
    '<b>صفحتي</b> تعرض التزامك بالجدول ونتائج مؤشرات الأداء والحضور والاجتماعات الفردية. غيّر الشهر من <b>مربع الشهر</b> في الأعلى (الأسهم أو القائمة).',
    'الاجتماعات الفردية: املأ جزأك وأرسله إلى مشرفك، ثم وقّع على القرار النهائي عند وصوله. ما ينتظرك منها يظهر في أعلى الصفحة.',
    'إذا كان هناك رقم غير صحيح، <b>اعترض</b> خلال المدة الظاهرة في الصفحة.',
    '<b>الجرس</b> يخبرك بما عليك فعله (توقيع أو رد).',
    'زر <b>English</b> يعرض صفحتك بالإنجليزية.']],
  ['admin', 'Admin', [
    '<b>Manage accounts</b> (the account menu): give each person a role, link supervisors to their names and choose their agents, reset passwords and open access again.',
    '<b>Settings</b>: targets, the deduction scope, the logo, the sign-in lock time, and the scorecards.',
    'Admins can do everything the analysts do on the WFM team page and see every page, <b>WFM team › Data</b> too (export and import all the data).',
    '<b>Refresh data</b> (the round arrows at the top of every page) reads the shared data again at once and draws the page again.',
    '<b>Showcase</b>: how Cadence counts every bonus, for a meeting. <b>Present</b> shows it full screen; <b>Try it</b> lets the room move a made-up champion\'s numbers and watch the bonus follow; <b>View</b> opens a role\'s page live (a preview: nothing is saved, and it has no daily or weekly reports). The same story is also a file of its own, <b>Cadence - Showcase.html</b>, made-up only.',
    'Keep the HTML in the common folder next to the <b>MC Data</b> folder; everyone opens it from there in Edge or Chrome. Opening the shared data shows what it waits for: if it is slow on a computer, MC Data is often in OneDrive or SharePoint with its files not downloaded yet. Right-click it in File Explorer and choose <b>Always keep on this device</b>.']],
];
/** for every department that changes things (not the agent): Undo and Redo */
const DEPT_UNDO = '<b>Undo</b> and <b>Redo</b> (the two arrows before Refresh data; in the account menu on a phone): <kbd>Ctrl</kbd> <kbd>Z</kbd> puts your last change back, <kbd>Ctrl</kbd> <kbd>Y</kbd> makes it again (on a Mac <kbd>⌘</kbd> <kbd>Z</kbd> and <kbd>⌘</kbd> <kbd>Shift</kbd> <kbd>Z</kbd>). Your last 50 changes in this tab, one at a time, until you reload or sign out.';
/** for everyone, after the role's own steps */
const DEPT_ALL = 'The <b>account menu</b> (your initials at the top right): <b>Appearance</b> (System, Light or Dark) and <b>Less transparency</b> (solid panels and no blur, easier on an older computer); both are kept in this browser.';
let deptSel = '', deptRole = '';
/** a preview (View as) says nothing of the WFM team's daily report, nor of the weekly presentation and the performance review: their steps
    left out, the steps that name the daily report in passing without it */
const deptSteps = (L, id) => (dailyShown() ? L : L.filter(t => !/Report builder<\/b>|Daily brand emails|Weekly commercial<\/b>|Performance Review<\/b>/.test(t))
  .map(t => t.replace('the four daily brand emails and the month\'s deduction and absences emails', 'the month\'s deduction and absences emails').replace('(Import, Review, Export, Report builder)', '(Import, Review, Export)'))).concat(id === 'agent' ? [] : [DEPT_UNDO], [DEPT_ALL]);
function renderDeptGuide(force) {
  const tabs = $('deptTabs'), body = $('deptBody'); if (!tabs || !body) return;
  const r = roleNow(), key = r + (dailyShown() ? '' : ':preview'); if (!force && deptRole === key && tabs.childElementCount) return;   // a preview's steps differ
  if (deptRole !== key) { deptRole = key; deptSel = DEPT.some(d => d[0] === r) ? r : 'user'; }
  const D = DEPT.find(d => d[0] === deptSel) || DEPT[0], ar = deptSel === 'agent' && langNow() === 'ar' && D[3];
  tabs.innerHTML = DEPT.map(([id, l]) => `<button type="button" role="tab" data-dept="${id}" aria-selected="${id === deptSel}" aria-pressed="${id === deptSel}"${id === deptSel ? '' : ' tabindex="-1"'}>${esc(l)}${id === r ? ' <small>you</small>' : ''}</button>`).join('');
  body.innerHTML = `<ol class="deptsteps"${ar ? ' dir="rtl" lang="ar"' : ''}>${deptSteps(ar ? D[3] : D[2], D[0]).map(t => `<li>${t}</li>`).join('')}</ol>${D[3] && !ar ? `<details class="deptar"><summary>بالعربية</summary><ol class="deptsteps" dir="rtl" lang="ar">${D[3].map(t => `<li>${t}</li>`).join('')}</ol></details>` : ''}`;
}
$('deptTabs').addEventListener('click', e => { const b = e.target.closest('[data-dept]'); if (!b) return; deptSel = b.dataset.dept; renderDeptGuide(true); const n = $('deptTabs').querySelector(`[data-dept="${deptSel}"]`); if (n) n.focus(); });
$('deptTabs').addEventListener('keydown', e => {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return; e.preventDefault();
  const i = DEPT.findIndex(d => d[0] === deptSel), n = DEPT.length, j = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
  deptSel = DEPT[j][0]; renderDeptGuide(true); const b = $('deptTabs').querySelector(`[data-dept="${deptSel}"]`); if (b) b.focus();
});
renderDeptGuide(true);
