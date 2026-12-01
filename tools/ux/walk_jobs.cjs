// Phase 2: each role's real jobs, walked through the built page with the synthetic month (made-up people only).
// Usage: NODE_PATH=$(npm root -g) node tools/ux/walk_jobs.cjs [page] [job id filter]
const fs = require('node:fs'), path = require('node:path');
const { walk, chromium } = require('./walk_lib.cjs');
// the made-up exports: UX_EXPORTS, else <UX_DIR>/exports (the jobs are also run by test/flows.cjs, which passes its own)
const EXP = path.resolve(process.env.UX_EXPORTS || (process.env.UX_DIR || 'ux-baseline') + '/exports'), EXPORTS = fs.existsSync(EXP) ? fs.readdirSync(EXP).map(f => path.join(EXP, f)) : [];
// the shared folder walks: sign out (the page loads again) after forgetting the folder the browser remembers: reopening a remembered
// folder of the browser's own kind crashes the browser in this container, and the next person, at their own computer, chooses it anyway
const OD_PW = 'Tq7#mVx2!pLr';
async function odOut(p) {
  await p.evaluate(() => new Promise(res => { const q = indexedDB.open('mc-report-builder', 1); q.onsuccess = () => { const d = q.result; if (!d.objectStoreNames.contains('kv')) { d.close(); res(); return; } const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete('folder'); t.oncomplete = () => { d.close(); res(); }; }; q.onerror = () => res(); }));
  await p.click('#acctBtn'); await p.click('[data-acct="out"]'); await p.waitForSelector('[data-conn="pick"]', { timeout: 30000 });
}
async function odIn(p, user, pw) {
  await p.click('[data-conn="pick"]'); await p.waitForSelector('#acEmail:not([hidden])', { timeout: 20000 });
  await p.fill('#acEmail', user); await p.fill('#pwCur', pw); await p.click('#lockGo');
  await p.waitForFunction(() => document.getElementById('lock').hidden && window.__mc && window.__mc.state.rosterReady, null, { timeout: 90000 });
}
const fresh = keep => p => p.evaluate(keep => { const M = window.__mc, F = window.__FIX__; M.state.history = keep === 'all' ? F.history : Object.fromEntries(Object.entries(F.history).filter(([k]) => k !== '2026-09')); M.state.finals = F.finals; M.state.histVer++; M.state.finVer++; M.state.wsMonth = '2026-09'; M.setWs('dash'); M.renderWs(); }, keep);
const JOBS = [
  { id: 'W1', role: 'user', job: 'Build the month: Import, Review, Export (the workbook, the incentive file, the history, Smart-Link)', freq: 'monthly', setup: fresh('noSep'),
    async run(H) {
      const { p } = H;
      await p.click('[data-tgo="step:import"]');
      await p.setInputFiles('#picker', EXPORTS); await H.waitFor('[data-unslot="timeline"]', 'reading the 5 exports');
      await H.fill('#csat-imp', '90%'); await p.press('#csat-imp', 'Tab'); H.remember('the DRC CSAT of the month, from another report');
      await p.click('#toReview'); await p.waitForTimeout(300);
      let still = false;   // the Link panel moved on to the next name by itself (UX round 2, P07)
      for (const nm of ['nour x.', 'zaid q.']) {
        if (still && (await p.textContent('#linkSub')).toLowerCase().includes(nm)) H.note(`the Link panel moved on to "${nm}" by itself`);
        else { if (still) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); } await p.click(`[data-chk="gen:${nm}"]`); await p.click(`[data-linkp="${nm}"]`); await H.waitFor('#dLink:not([hidden])', 'Link drawer'); }
        H.decide(`who "${nm}" is among the likely people`); H.remember(`who "${nm}" is (ask the supervisor or look in Genesys)`);
        if (await p.$('#dLink [data-lto]')) await p.click('#dLink [data-lto]');
        else { H.note(`no likely person for "${nm}": added as a new person`); await p.click('#dLink [data-ladd]'); }
        await p.waitForTimeout(300);
        still = !!(await p.$('#dLink:not([hidden])'));
      }
      if (still) { H.note('the Link drawer stays open after the last name: closed with Esc'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
      await p.click('#t-issues'); await p.waitForTimeout(200); await p.click('#t-kpi'); await p.waitForTimeout(200); await p.click('#t-preview'); await p.waitForTimeout(300);
      await p.click('[data-wt="export"]'); await p.waitForTimeout(300);
      await p.click('#build'); await H.waitFor('#dBuild:not([hidden])', 'the Build dialog'); H.decide('build now (the dialog)');
      await H.dl(() => p.click('#buildGo'), 'building the monthly workbook'); H.leave('Excel: open the workbook to check it');
      await H.dl(() => p.click('#buildInc'), 'building the incentive file');
      await p.click('#histAdd'); await p.waitForTimeout(300);
      await H.dl(() => p.click('#buildSl'), 'building the Smart-Link file');
    } },
  { id: 'W2', role: 'user', job: 'Attendance templates: one per supervisor, made and sent', freq: 'monthly', setup: fresh('noSep'),
    async run(H) {
      const { p } = H;
      await p.click('[data-tgo="step:import"]'); await p.waitForTimeout(300);
      await p.click('#attTplBtn'); await H.waitFor('#dAttTpl:not([hidden])', 'Attendance templates drawer');
      const n = await p.$$eval('#attTplBody [data-tpldl]', L => L.length); H.note(`${n} templates to make, one per supervisor`);
      if (await p.$('#attTplBody [data-tplall]')) { await H.dl(() => p.click('#attTplBody [data-tplall]'), 'making every template'); H.note('Download all: one file for every supervisor'); }
      else { for (let i = 0; i < n; i++) await H.dl(() => p.click(`#attTplBody [data-tpldl] >> nth=${i}`), 'a template'); }
      H.leave('Outlook: send each supervisor their template'); H.remember('which supervisor gets which template');
    } },
  { id: 'W3', role: 'user', job: 'A correction after the review, then the incentive file again', freq: 'monthly (several times)', scale: 'per correction',
    setup: async p => { await fresh('noSep')(p); await p.evaluate(() => { const M = window.__mc; M.setWs('build'); M.setStep('import'); }); await p.setInputFiles('#picker', EXPORTS); await p.waitForSelector('[data-unslot="timeline"]'); await p.evaluate(() => { const M = window.__mc; M.setWs('dash'); M.renderWs(); }); },
    async run(H) {
      const { p } = H;
      const nm = await p.evaluate(() => (window.__FIX__.roster.find(x => x.brand === 'Virgin' && x.team === 'CC') || {}).name);
      await p.click('[data-tgo="step:import"]').catch(() => {}); await p.waitForTimeout(200);
      await p.click('[data-wt="emails"]'); await p.waitForTimeout(300);
      await p.click('[data-mailsub="month"]'); await p.waitForTimeout(300);
      await H.fill('#wfmUpd [data-updtext]', `${nm} SL 5 Sep`); H.remember('the correction as words the box reads (name, code, day)');
      await p.click('#wfmUpd [data-updread]'); await p.waitForTimeout(300);
      const who = await p.$('#wfmUpd [data-updwho]');
      const pre = who ? await p.$eval('#wfmUpd [data-updwho]', s => s.value) : '';
      if (who && pre) H.note('the box starts on the person whose name is exactly the one written (UX round 2, P02)');
      else if (who) { const opts = await p.$$eval('#wfmUpd [data-updwho] option', L => L.map(o => [o.value, o.textContent])); const pick = opts.find(o => o[0] && o[1].startsWith(nm)) || opts.find(o => o[0]); await p.selectOption('#wfmUpd [data-updwho]', pick[0]); H.decide(`who the name in the correction is (asked even for the roster's exact name: ${opts.length - 1} choices)`); await p.waitForTimeout(300); }
      await p.click('#wfmUpd [data-updapply]'); await p.waitForTimeout(400); H.decide('apply the correction');
      await p.click('[data-wt="export"]'); await p.waitForTimeout(300);
      await H.dl(() => p.click('#buildInc'), 'building the incentive file again');
      H.leave('Outlook: send the incentive file again'); H.risk('the incentive file is built again by hand after each correction; an old copy may be sent');
    } },
  { id: 'W4', role: 'user', job: 'The day\'s reports: drop the day\'s exports, then the IVR scorecard and its email', freq: 'daily', setup: async p => { await fresh('all')(p); },
    async run(H) {
      const { p } = H, dir = path.resolve((process.env.UX_DIR || 'ux-baseline') + '/outputs/rb158/out'), files = fs.readdirSync(dir).filter(f => /2026-10-08T/.test(f)).map(f => path.join(dir, f));
      await p.click('[data-tgo="wfm:builder"]').catch(async () => { await p.evaluate(() => { const M = window.__mc; M.state.wfmTab = 'builder'; M.setWs('wfm'); M.renderWs(); }); H.note('no direct way from the dashboard: opened WFM team › Report builder'); });
      await p.waitForTimeout(300);
      if (!(await p.$('#wfmRb [data-rbpick]'))) { await p.click('[data-wt="builder"]'); await p.waitForTimeout(400); }
      await p.setInputFiles('#wfmRb [data-rbpick]', files); await p.waitForTimeout(1500); H.note(`${files.length} exports for the day dropped together`);
      if ((await p.$('#toast:not([hidden]) #toastAct:not([hidden])')) && /day's emails/.test(await p.textContent('#toastAct'))) { await p.click('#toastAct'); await p.waitForTimeout(400); H.note('the toast opened the day\'s emails (UX round 2, P12)'); }
      else { await p.click('[data-wt="emails"]').catch(() => {}); await p.waitForTimeout(300); await p.click('[data-mailsub="daily"]').catch(() => {}); await p.waitForTimeout(400); }
      H.note('board: ' + (await p.$$eval('#wfmDm button', L => L.map(e => Object.entries(e.dataset).map(([k, v]) => k + '=' + v).join('&') || e.textContent.trim().slice(0, 20)).slice(0, 14).join(' | '))));
      if (await p.$('#wfmDm .mcard[data-dmtab="virgin"]')) { await p.click('#wfmDm .mcard[data-dmtab="virgin"]'); await p.waitForTimeout(400); }
      await p.click('#wfmDm [data-rba="ivr"]'); await H.waitFor('#dIvr:not([hidden]) #ivrImg', 'the IVR scorecard');
      await H.dl(() => p.click('#dIvr [data-ivr="eml"]'), 'the IVR email'); H.leave('Outlook: send the IVR email');
      await p.keyboard.press('Escape');
    } },
  { id: 'M1', role: 'wfm', job: 'Deduction and absences email: for review, then final', freq: 'monthly', setup: fresh('all'),
    async run(H) {
      const { p } = H;
      await p.click('#wsSeg [data-ws="wfm"], [data-tgo="wfm:mail"]').catch(async () => { await p.evaluate(() => window.__mc.setWs('wfm')); }); await p.waitForTimeout(300);
      await p.click('[data-wt="emails"]'); await p.waitForTimeout(300);
      await p.click('[data-mailsub="month"]'); await p.waitForTimeout(300);
      await p.click('#mStage [data-f="review"], [data-f="review"]'); await p.waitForTimeout(200);
      await H.fill('#mDeadline', '2026-10-15'); H.decide('the deadline for the supervisors');
      await H.dl(() => p.click('#attBtn'), 'the deduction workbook'); await H.dl(() => p.click('#emlBtn'), 'the review email');
      H.leave('Outlook: send the email for review, with the workbook');
      H.remember('come back after the deadline for the final');
      await p.evaluate(() => { window.__mc.setWs('dash'); }); await p.waitForTimeout(200); await p.evaluate(() => { const M = window.__mc; M.state.wfmTab = 'emails'; M.state.mailSub = 'month'; M.setWs('wfm'); M.renderWs(); }); await p.waitForTimeout(300);   // back on the page later (not counted: the same in both)
      if ((await p.$eval('#mStage [aria-pressed="true"]', b => b.dataset.f).catch(() => '')) === 'final') H.note('back after the deadline, the email is on Final already (UX round 2, P11)');
      else { await p.click('#mStage [data-f="final"], [data-f="final"]'); await p.waitForTimeout(300); }
      await H.dl(() => p.click('#attBtn'), 'the final workbook'); await H.dl(() => p.click('#emlBtn'), 'the final email');
      H.leave('Outlook: send the final email, with the workbook');
    } },
  { id: 'S1', role: 'senior', job: 'The month close: 8 steps from the incentive data to the final incentive data', freq: 'monthly', setup: fresh('all'),
    async run(H) {
      const { p } = H;
      await p.evaluate(() => window.__mc.setWs('cycle')).then(() => H.note('opened Supervisors from the page list'));
      await p.click('#wsSeg [data-ws="cycle"]').catch(() => {}); await p.waitForTimeout(300);
      await p.click('[data-cycmail="review"]'); await p.waitForTimeout(400);
      await H.tryDl(() => p.click('#attBtn'), 'step 1: the incentive data'); await H.tryDl(() => p.click('#emlBtn'), 'step 1: its email');
      H.leave('Outlook: step 1 email');
      await p.click('#cycleBar [data-cyctab="close"]'); await p.waitForTimeout(300);
      for (const sec of ['st-shared', 'st-ready']) { if (await p.$(`[data-stog="${sec}"]`) && !(await p.$(`#${sec} [data-cyc="publish"]:visible, #${sec} [data-mail4]:visible`))) { await p.click(`[data-stog="${sec}"]`); H.note(`opened step ${sec} to reach its button`); } }
      await p.click('[data-cyc="publish"]'); await p.waitForTimeout(600); H.decide('put the results on the agents\' pages now');
      await H.fill('[data-deadline]', '2026-10-09'); await p.press('[data-deadline]', 'Tab'); H.decide('the one-to-ones deadline');
      await H.tryDl(() => p.click('[data-mail4="ready"]'), 'step 3: the ready email'); H.leave('Outlook: step 3 email');
      if (await p.$('#st-review [data-cycct="vp"]')) { await p.click('#st-review [data-cycct="vp"]'); await p.waitForTimeout(400); H.note('step 5 said there is no address in To, and its button opened the VP\'s box (UX round 2, P05)'); }
      else if (!(await p.$('[data-contact="vp"]:visible')) && await p.$('[data-sec="cycleBody-s10"]')) { await p.click('[data-sec="cycleBody-s10"]'); await p.waitForTimeout(300); H.note('the VP\'s address is under Set once › Email addresses: opened it'); }
      if (await p.$('[data-contact="vp"]:visible')) { await H.fill('[data-contact="vp"]', 'VP Example <vp@example.com>'); await p.press('[data-contact="vp"]', 'Tab'); H.remember('the VP\'s address (Set once, the first month)'); }
      else H.note('the VP address box was not reachable in this walk');
      await H.tryDl(() => p.click('[data-mail4="review"]'), 'step 5: the review email'); H.leave('Outlook: step 5 email');
      await p.click('[data-cycgo="results"]'); await p.waitForTimeout(400);
      await p.click('[data-finalize]'); await H.waitFor('#dFinal:not([hidden])', 'the Finalize dialog'); H.decide('finalize the month');
      await p.click('#finalGo'); await p.waitForTimeout(800);
      if ((await p.$('#toast:not([hidden]) #toastAct:not([hidden])')) && /final result form/.test(await p.textContent('#toastAct'))) { await p.click('#toastAct'); await p.waitForTimeout(500); H.note('the toast after Finalize led to step 7 (UX round 2, P04)'); }
      else { await p.click('#wsSeg [data-ws="cycle"]').catch(async () => { await p.evaluate(() => window.__mc.setWs('cycle')); }); await p.waitForTimeout(400); }
      await H.tryDl(() => p.click('[data-mail4="final"]'), 'step 7: the final result form'); H.leave('Outlook: step 7 email');
      await p.click('[data-cycmail="final"]'); await p.waitForTimeout(400);
      await H.tryDl(() => p.click('#attBtn'), 'step 8: the final incentive data'); await H.tryDl(() => p.click('#emlBtn'), 'step 8: its email');
      H.leave('Outlook: step 8 email');
    } },
  { id: 'P1', role: 'spv', job: 'One agent\'s one-to-one: arrange it, fill the form after it, save', freq: 'monthly, × each agent (14 in the made-up team)', setup: fresh('all'), scale: '× 14 agents',
    async run(H) {
      const { p } = H;
      await p.click('#tt-one'); await p.waitForTimeout(300);
      await H.fill('[data-arrdate="p12"]', '2026-10-05'); H.decide('the day');
      await p.click('[data-arrange="p12"]'); await p.waitForTimeout(400);
      await p.click('[data-openf="1to1_2026-09_p12"]'); await H.waitFor('#dForm:not([hidden])', 'the form');
      await p.click('#dForm [data-fstatus="held"]'); await p.waitForTimeout(200);
      await H.fill('#dForm [data-ff="date"]', '2026-10-05');
      for (let i = 0; i < 3; i++) {
        const a = `#dForm [data-fa="${i}"][data-k="action"]`, o = `#dForm [data-fa="${i}"][data-k="owner"]`;
        await H.fill(a, `Action ${i + 1} for the month`); await p.dispatchEvent(a, 'change');   // leaving the box, as the next fill does (not counted, as before)
        if ((await p.inputValue(o)) === 'Omar H.') H.note(`action ${i + 1}: the owner started as the one above (UX round 2, P08a)`); else await H.fill(o, 'Omar H.');
        await H.fill(`#dForm [data-fa="${i}"][data-k="due"]`, '2026-10-30'); await p.dispatchEvent(`#dForm [data-fa="${i}"][data-k="due"]`, 'change');
      }
      if ((await p.inputValue('#dForm [data-ff="reviewDate"]')) === '2026-10-30') H.note('the review date started as the last action\'s due date (UX round 2, P08a)'); else await H.fill('#dForm [data-ff="reviewDate"]', '2026-10-30');
      H.decide('the actions and the review date');
      await p.click('#formSave'); await p.waitForTimeout(500);
      if (await p.$('#formPdf:visible')) await H.tryDl(() => p.click('#formPdf'), 'the one-to-one form as a PDF (an output, kept for the baseline)');
    } },
  { id: 'P8B', role: 'spv', job: 'Arrange the whole team\'s one-to-ones on one day', freq: 'monthly', setup: fresh('all'),
    async run(H) {
      const { p } = H;
      await p.click('#tt-one'); await p.waitForTimeout(300);
      const n = await p.$$eval('#teamBody .bcol.none [data-arrange]', L => L.length);
      if (await p.$('#teamBody .bcol.none [data-arrsel="*"]')) {
        await p.click('#teamBody .bcol.none [data-arrsel="*"]'); await p.waitForTimeout(300);
        await H.fill('#teamBody [data-arrbulkd]', '2026-10-05'); H.decide('the day for everyone');
        await p.click('#teamBody [data-arrbulk]'); await p.waitForTimeout(600); H.note(`${n} agents arranged at once (UX round 2, P08b)`);
      } else {
        const ids = await p.$$eval('#teamBody .bcol.none [data-arrange]', L => L.map(b => b.dataset.arrange));
        for (const id of ids) { await H.fill(`[data-arrdate="${id}"]`, '2026-10-05'); await p.click(`[data-arrange="${id}"]`); await p.waitForTimeout(300); }
        H.decide('the day, for each agent'); H.note(`${ids.length} agents arranged one by one`);
      }
    } },
  { id: 'P3', role: 'spv', job: 'Finish my team', freq: 'monthly', setup: fresh('all'),
    async run(H) { const { p } = H; const can = await p.$('[data-spvdone]:not([disabled])'); H.note(can ? 'Finish my team can be pressed' : 'Finish my team is disabled until every one-to-one is done'); if (can) { await p.click('[data-spvdone]'); await p.waitForTimeout(400); } } },
  { id: 'Q1', role: 'quality', job: 'The Final EVAL: the template, the filled EVAL dropped, names linked', freq: 'monthly', setup: fresh('all'),
    async run(H) {
      const { p } = H;
      await H.dl(() => p.click('[data-qtpl]'), 'the EVAL template'); H.leave('Excel: fill the EVAL template');
      const ev = path.resolve((process.env.UX_DIR || 'ux-baseline') + '/outputs/quality/out/Final EVAL - September 2026.xlsx');
      const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 10000 }), p.click('[data-qdrop]')]); await fc.setFiles(ev); await p.waitForTimeout(1500);
      const links = await p.$$('#qualityBody [data-qlink], #qualityBody [data-linkp]'); H.note(`${links.length} names to link after the drop`);
    } },
  { id: 'AD1', role: 'admin', job: 'View as a supervisor, then back', freq: 'as needed', setup: fresh('all'),
    async run(H) {
      const { p } = H;
      await p.click('#acctBtn'); await p.waitForTimeout(200);
      await p.click('[data-acct="viewas"]'); await H.waitFor('#dViewAs:not([hidden])', 'View as');
      H.note('View as controls: ' + (await p.$$eval('#dViewAs button, #dViewAs select', L => L.map(e => (e.dataset && Object.keys(e.dataset)[0]) || e.tagName).slice(0, 8).join(', '))));
      const first = await p.$('#dViewAs [data-varole="spv"], #dViewAs [data-vas]'); if (first) await first.click(); await p.waitForTimeout(600); H.decide('which role and which person');
      const back = await p.$('[data-vaend], #vaBack, [data-viewasend]'); if (back) await back.click(); await p.waitForTimeout(400);
    } },
  // ---------------------------------------------------------------- the flows walked after the build (UX round 2, section 13)
  { id: 'MN1', role: 'user', job: 'Match system names: the names in the month\'s exports that match nobody on the roster', freq: 'monthly',
    setup: async p => { await fresh('noSep')(p); await p.evaluate(() => { const M = window.__mc; M.setWs('build'); M.setStep('import'); }); await p.setInputFiles('#picker', EXPORTS.filter(f => !/Book1/.test(f))); await p.waitForFunction(() => window.__mc.state.ctx && Object.keys(window.__mc.state.slots).length >= 4, null, { timeout: 60000 }); await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('checks'); }); },
    async run(H) {
      const { p } = H;
      await p.click('#t-people'); await p.waitForTimeout(300);
      await p.click('#matchSys'); await H.waitFor('#dMatch:not([hidden])', 'Match system names');
      const rows = await p.$$eval('#matchBody li[data-mk]', L => L.map(li => li.dataset.mk)); H.note(`${rows.length} names in the exports match nobody: ${rows.join(', ')}`);
      const nf = await p.evaluate(() => { const s = [...document.querySelectorAll('#matchBody .msec')].find(x => /not found in any export/.test(x.querySelector('h3').textContent)); return s ? { listed: s.querySelectorAll(':scope > .mlist > li').length, folded: s.querySelectorAll('details.mfold li').length } : { listed: 0, folded: 0 }; });
      H.note(nf.folded ? `the roster people not found in any export: ${nf.listed} of the teams the exports count, listed; ${nf.folded} in teams with nobody in the exports, folded (R15)` : `and ${nf.listed} roster people are listed as not found in any export, most of them in teams Genesys does not count`);
      // the first is a new joiner: added; the second is someone the analyst knows by another name: picked from the list
      H.decide(`"${rows[0]}" is a new joiner, not on the roster yet`); H.remember(`who "${rows[0]}" is (ask the supervisor)`);
      await p.click(`#matchBody li[data-mk="${rows[0]}"] [data-madd]`); await p.waitForTimeout(300);
      const added = await H.look(() => p.evaluate(n => window.__mc.state.roster.some(x => x.name.toLowerCase() === n), rows[0]));
      H.check(added, `"${rows[0]}" added as a new person`);
      const opts = await p.$$eval(`#matchBody li[data-mk="${rows[1]}"] [data-mpid] option`, L => L.map(o => o.value).filter(Boolean));
      const who = opts[3], fb = await p.$(`#matchBody li[data-mk="${rows[1]}"] [data-mfind]`);
      H.decide(`who "${rows[1]}" is`); H.remember(`who "${rows[1]}" is (ask the supervisor or look in Genesys)`);
      if (fb) {   // the finder (R16): the person's name typed, picked from the few that match
        const nm = await H.look(() => p.evaluate(id => window.__mc.state.roster.find(x => x._id === id).name, who));
        await fb.click(); await H.waitFor('#mfList', 'the finder'); await H.fill('#matchBody [data-mfq]', nm); await p.waitForTimeout(250);
        const n = await H.look(() => p.$$eval('#mfList [data-mfto]', L => L.length));
        await p.click(`#mfList [data-mfto="${who}"]`); await p.waitForTimeout(300);
        H.note(`found with the finder (R16): the name typed, ${n} on the roster match; the list holds ${opts.length} people`);
      } else {
        H.note(`the list to choose from has ${opts.length} people, in alphabetical order, with no search`);
        await p.selectOption(`#matchBody li[data-mk="${rows[1]}"] [data-mpid]`, who); await p.waitForTimeout(300);
      }
      await p.click('#matchGo'); await p.waitForTimeout(400);
      const sys = () => H.look(() => p.evaluate(id => (window.__mc.state.roster.find(x => x._id === id) || {}).sys || '', who));
      H.check((await sys()).toLowerCase() === rows[1], `"${rows[1]}" saved as that person's system name`);
      H.check(!(await p.$('#dMatch:not([hidden])')), 'the drawer closes after Apply selected');
      await H.look(async () => { await p.keyboard.press('Control+z'); await p.waitForTimeout(400); });
      H.check((await sys()) === '', 'Ctrl Z puts the system name back');
      await H.look(async () => { await p.keyboard.press('Control+y'); await p.waitForTimeout(400); });
      H.check((await sys()).toLowerCase() === rows[1], 'Ctrl Y saves it again');
    } },
  { id: 'DU1', role: 'user', job: 'Duplicates: a person entered twice (the same National ID), and one person under two spellings', freq: 'when it happens (after a roster import)',
    setup: async p => {
      await fresh('noSep')(p);
      await p.evaluate(() => { const S = window.__mc.state, by = id => S.roster.find(x => x._id === id);
        const h = by('p17'); S.roster.push({ ...JSON.parse(JSON.stringify(h)), _id: 'pdup1', name: h.name.replace(/\.$/, ''), order: 999 });   // re-added without the dot
        const w = by('p19'); w.name = 'Waleed Example Saleh'; S.roster.push({ ...JSON.parse(JSON.stringify(w)), _id: 'pdup2', name: 'Walid Example Saleh', nid: '', order: 1000 });   // the same person, spelt another way
        S.ver++; window.__mc.refresh(); });
      await p.evaluate(() => { const M = window.__mc; M.setWs('build'); M.setStep('import'); }); await p.setInputFiles('#picker', EXPORTS.filter(f => !/Book1/.test(f))); await p.waitForFunction(() => window.__mc.state.ctx && Object.keys(window.__mc.state.slots).length >= 4, null, { timeout: 60000 });
      await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('checks'); });
    },
    async run(H) {
      const { p } = H;
      const chk = await p.$$eval('#checksBody [data-chk]', L => L.map(x => x.textContent.replace(/\s+/g, ' ').trim()).filter(t => /National ID|Same person/i.test(t)));
      H.note(`the checks name them: ${chk.join(' | ').slice(0, 200)}`);
      const head = await p.$('#checksBody [data-chk*="dup"]'); if (head && (await head.getAttribute('aria-expanded')) === 'false') await head.click();
      await p.waitForTimeout(200);
      const go = await p.$('#checksBody [data-gonote="dups"]');
      if (go) await go.click(); else { await p.click('#t-people'); await p.click('[data-f="dup"]'); H.note('no Review duplicates on the check: opened People › Duplicates'); }
      await p.waitForTimeout(400);
      const groups = await p.$$eval('#dupPanel [data-dg]', L => L.map(x => x.dataset.dg)); H.note(`${groups.length} groups: ${groups.join(', ')}`);
      H.decide('the same National ID: one person, keep the record with the ID'); 
      await p.click(`#dupPanel [data-dg="${groups[0]}"] [data-dcomb]`); await p.waitForTimeout(500);
      const gone = id => H.look(() => p.evaluate(i => !window.__mc.state.roster.some(x => x._id === i), id));
      H.check(await gone('pdup1'), 'the copy entered twice is combined into the record with the National ID');
      const g2 = await p.$$eval('#dupPanel [data-dg]', L => L.map(x => x.dataset.dg));
      H.decide('"Waleed" and "Walid" Example Saleh: the same person (look in Genesys or ask the supervisor)'); H.remember('whether the two spellings are one person');
      await p.click(`#dupPanel [data-dg="${g2[0]}"] [data-dcomb]`); await p.waitForTimeout(500);
      H.check(await gone('pdup2'), 'the second spelling is combined too');
      H.check(await H.look(() => p.evaluate(() => (window.__mc.state.roster.find(x => x._id === 'p19').aka || []).some(a => /walid/i.test(a)))), 'the other spelling is kept with the person, so files that use it still match');
      await H.look(async () => { await p.keyboard.press('Control+z'); await p.waitForTimeout(500); });
      H.check(!(await gone('pdup2')), 'Ctrl Z: the second spelling is back, with its own id');
      await H.look(async () => { await p.keyboard.press('Control+y'); await p.waitForTimeout(500); });
      H.check(await gone('pdup2'), 'Ctrl Y: combined again');
    } },
  { id: 'RC1', role: 'senior', job: 'Reconcile with the old Excel: the old workbooks of August against the tool\'s August', freq: 'during the parallel run (monthly)',
    setup: async p => {
      const { oldBooks } = require('../../test/oldbooks.cjs'), B = await oldBooks(), dir = path.resolve((process.env.UX_DIR || 'ux-baseline') + '/outputs/walk/RC1-in'); fs.mkdirSync(dir, { recursive: true });
      p.__rcFiles = ['inc', 'final', 'ded'].map(x => { const f = path.join(dir, B.names[x]); fs.writeFileSync(f, B[x]); return f; });
      await p.evaluate(people => {
        const M = window.__mc, F = window.__FIX__, H = JSON.parse(JSON.stringify(F.history)), A = H['2026-08'];
        for (const x of people) {
          let r = A.rows.find(z => String(z.id) === String(x.nid));
          if (!r) { const q = F.roster.find(z => String(z.nid) === String(x.nid)); r = { id: x.nid, n: q.name, brand: q.brand, team: q.team, adh: 0.96, aht: 180, tardy: 0, fin: x.F, earned: Math.round(1000 * x.ka / x.ks * x.F) }; A.rows.push(r); }
          Object.assign(r, { ks: x.ks, ka: x.ka, kat: x.ka, absent: x.absent, kr: x.absent ? 1 : 0, worked: x.ka });
        }
        M.state.history = H; M.state.finals = {}; M.state.histVer++; M.state.finVer++; M.state.wsMonth = '2026-08'; M.setWs('results'); M.renderWs();
      }, B.expect.people.map(x => ({ nid: x.nid, ks: x.ks, ka: x.ka, F: x.F, absent: x.cut === 8 ? 2 : x.cut === 12 ? 4 : 0 })));
      await p.waitForSelector('#reconCard');
    },
    async run(H) {
      const { p } = H;
      H.remember('where last month\'s three workbooks are (incentive data, final result, deduction)');
      await p.setInputFiles('#cmpPicker', p.__rcFiles); await H.waitFor('#reconCard .rchips .rchip:nth-child(3)', 'reading the three old workbooks');
      await p.waitForTimeout(300);
      const groups = await p.$$eval('#reconCard details.rgroup[data-rcg]', L => L.map(d => `${d.dataset.rcg} (${d.querySelector('table tbody').rows.length})`)); H.note(`differences by reason: ${groups.join(', ')}`);
      const tiles = await p.$$eval('#reconCard .cmptiles .tile', L => L.map(t => t.textContent.replace(/\s+/g, ' ').trim())); H.note(`tiles: ${tiles.join(' | ')}`);
      H.decide('the old own bases are right: save them into August\'s rules');
      await p.click('#reconCard [data-rcfix="bases|base"]'); await p.waitForTimeout(400);
      const bases = () => H.look(() => p.evaluate(() => { const M = window.__mc, R = M.rulesFor('2026-08'), C = R ? R.cards : M.state.cards; return Object.keys((C && C.people) || {}).length; }));
      H.check((await bases()) === 3, 'three own bases saved in the rules');
      H.decide('the old earned SR of the two absence cases: take them as adjustments');
      await p.click('#reconCard [data-rcfix="earned|absence"]'); await p.waitForTimeout(400);
      const adj = () => H.look(() => p.evaluate(() => { const F = window.__mc.state.finals['2026-08']; return F && F.adj ? Object.values(F.adj).filter(a => a.src === 'old-excel').length : 0; }));
      H.check((await adj()) === 2, 'two adjustments taken from the old earned SR');
      await H.look(async () => { await p.keyboard.press('Control+z'); await p.waitForTimeout(400); });
      H.check((await adj()) === 0, 'Ctrl Z takes the adjustments back');
      await H.look(async () => { await p.keyboard.press('Control+y'); await p.waitForTimeout(400); });
      H.check((await adj()) === 2, 'Ctrl Y takes them again');
      await H.look(async () => { await p.keyboard.press('Control+z'); await p.waitForTimeout(400); await p.keyboard.press('Control+z'); await p.waitForTimeout(400); });
      H.check((await adj()) === 0 && (await bases()) === 0, 'two Ctrl Z: the adjustments and the bases are back as they were');
    } },
  { id: 'VC1', role: 'user', job: 'Vacation cover: the WFM manager is away, the analyst has their work too, then the manager is back', freq: 'a few times a year',
    setup: async p => { await fresh('all')(p); await p.evaluate(() => { window.__mc.state.people = [{ id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }, { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, { id: 'u3', name: 'Faisal M.', username: 'faisal.m', role: 'senior' }]; window.__mc.renderWs(); }); },
    async run(H) {
      const { p } = H;
      await p.click('#wsSeg [data-ws="wfm"]'); await p.waitForTimeout(300);
      const box = await p.$('#coverNote:not([hidden]) [data-cover="u2"]'); H.note(box ? 'the vacation box is under the WFM team page\'s tabs' : 'no vacation box found on the WFM team page');
      H.decide('the WFM manager is on vacation: tick it');
      await p.check('#coverNote [data-cover="u2"]'); await p.waitForTimeout(400);
      const side = () => H.look(() => p.evaluate(() => [...document.querySelectorAll('#wsSeg [data-ws]')].filter(x => !x.hidden).map(x => x.dataset.ws)));
      H.check((await side()).includes('results'), 'the manager\'s Results is in the analyst\'s sidebar');
      H.check(await H.look(() => p.evaluate(() => !!(window.__mc.state.cover.away.u2 && window.__mc.state.cover.away.u2.byName === 'Yousef T.'))), 'the tick is shared, with who ticked it');
      await p.click('#wsSeg [data-ws="results"]'); await p.waitForTimeout(300); H.note('opened Results to do the manager\'s work');
      await p.click('#wsSeg [data-ws="wfm"]'); await p.waitForTimeout(300);
      H.decide('the manager is back: untick it');
      await p.uncheck('#coverNote [data-cover="u2"]'); await p.waitForTimeout(400);
      H.check(!(await side()).includes('results'), 'unticked: the analyst\'s own pages again');
      H.check(await H.look(() => p.evaluate(() => (window.__mc.state.cover.log || []).length === 2)), 'both are logged (away, back)');
    } },
  { id: 'SU1', role: 'user', job: 'Saved uploads: the month\'s exports kept, the page opened again, a file moved to its month, one deleted', freq: 'monthly', clock: '2026-10-20T10:00:00',
    setup: async p => { await p.evaluate(() => window.__mc.setStep('import')); },
    async run(H) {
      const { p } = H, files = EXPORTS.filter(f => /\.(csv|xlsx)$/i.test(f) && !/Book1/.test(f));
      await p.setInputFiles('#picker', files); await H.waitFor('#upCard .uplist li:nth-child(4)', 'reading and keeping the four exports', { timeout: 30000 });
      const slots = () => H.look(() => p.evaluate(() => Object.entries(window.__mc.state.slots).filter(([, v]) => v && v.upId).length));
      H.check((await slots()) === 4, 'the four exports are kept as they are dropped');
      await H.reload(); await H.waitUntil(() => Object.keys(window.__mc.state.slots).length >= 4 && window.__mc.state.ctx, 'the page opened again: the month is put back in Build');
      H.check((await slots()) === 4, 'opened again the next day: the month is back in Build by itself, read and ready');
      H.check(await H.look(() => p.evaluate(() => /back in Build/.test(document.getElementById('toastMsg').textContent))), 'a message says so');
      await p.click('#wsSeg [data-ws="wfm"]'); await p.waitForTimeout(250);
      if (!(await p.$('#wfmTabs [data-wt="import"][aria-current="page"]'))) { await p.click('#wfmTabs [data-wt="import"]'); await p.waitForTimeout(250); }
      await H.waitFor('#upCard .uplist li:nth-child(4)', 'the saved uploads list');
      const sel = await p.$('#upCard [data-upk]'), other = sel ? await sel.evaluate(el => [...el.options].map(o => o.value).find(v => v !== el.value)) : '';
      H.decide('one file belongs to another month: move it there');
      if (sel) { await sel.selectOption(other); await p.waitForTimeout(400); }
      H.check(await H.look(() => p.evaluate(() => document.querySelectorAll('#upCard .upmonth').length === 2)), `moved to ${other}: two months in the list`);
      const del = await p.$('#upCard [data-updel]'), did = del ? await del.getAttribute('data-updel') : '';
      H.decide('a file dropped by mistake: delete it');
      await del.click(); await p.waitForTimeout(150); await p.click(`#upCard [data-updel="${did}"]`); await p.waitForTimeout(500);
      H.check(await H.look(() => p.evaluate(i => !document.querySelector(`#upCard [data-updel="${i}"]`), did)), 'deleted after "Delete it?" (no Undo: the saved copy is gone)');
    } },
  { id: 'OD1', role: 'admin', folder: true, job: 'Opening the shared data the first time: the data folder set up and the first account (the admin)', freq: 'once',
    async run(H) {
      const { p } = H, PW = 'Tq7#mVx2!pLr', title = () => H.look(() => p.textContent('#lockTitle'));
      H.note(`the first screen: ${await title()}`);
      await p.click('[data-conn="pick"]');
      H.leave('the browser\'s folder picker: the data folder next to the HTML in the common folder'); H.leave('the browser asks to let the page edit the files in it (Edit files)');
      H.decide('which folder is the data folder'); H.remember('where the common folder is, and that the data folder sits next to the HTML');
      await H.waitFor('[data-conn="create"]', 'checking the folder');
      H.note(`then: ${await title()}`);
      H.decide('set up the shared data in this empty folder');
      await p.click('[data-conn="create"]');
      await H.waitFor('#acName:not([hidden])', 'the first account form');
      H.note(`then: ${await title()}`);
      await H.fill('#acName', 'Sara K.'); await H.fill('#acUser', 'sara.k'); await H.fill('#pwNew', PW); await H.fill('#pwConf', PW);
      H.decide('a username, and a password that meets every rule'); H.remember('the username and the password');
      await p.click('#lockGo');
      await H.waitUntil(() => document.getElementById('lock').hidden && window.__mc && window.__mc.state.rosterReady, 'making the data key and the first account', undefined, { timeout: 90000 });
      H.check(await H.look(() => p.evaluate(() => !!(window.__mc.state.db && window.__mc.state.db.folder))), 'the data folder is set up');
      H.check(await H.look(() => p.evaluate(() => document.getElementById('acctRole').textContent === 'Admin')), 'the first account is the admin');
      H.check(await H.look(() => p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('MC Data'), n = []; for await (const [k] of r.entries()) n.push(k); return n.includes('accounts') && n.includes('meta'); })), 'the folder holds the accounts and the keys\' record');
      H.note(`then: ${await H.look(() => p.evaluate(() => window.__mc.state.ws))}; the message: ${await H.look(() => p.textContent('#toastMsg'))}`);
    } },
  { id: 'OD2', role: 'admin', folder: true, job: 'A second person opens the shared data: makes an account, the admin gives the role, the person signs in', freq: 'each new member of the team',
    setup: async p => {   // the first admin, as in OD1 (not counted), then signed out: the next person's computer, where the folder is not open yet
      await p.click('[data-conn="pick"]'); await p.waitForSelector('[data-conn="create"]'); await p.click('[data-conn="create"]'); await p.waitForSelector('#acName:not([hidden])', { timeout: 20000 });
      await p.fill('#acName', 'Sara K.'); await p.fill('#acUser', 'sara.k'); await p.fill('#pwNew', OD_PW); await p.fill('#pwConf', OD_PW); await p.click('#lockGo');
      await p.waitForFunction(() => document.getElementById('lock').hidden && window.__mc.state.rosterReady, null, { timeout: 90000 });
      await odOut(p);
    },
    async run(H) {
      const { p } = H, PW2 = 'Wn4$kRz8!qPd', title = () => H.look(() => p.textContent('#lockTitle'));
      H.note(`the person's first screen: ${await title()}`);
      await p.click('[data-conn="pick"]'); H.leave('the browser\'s folder picker: the data folder in the common folder'); H.leave('the browser asks to let the page edit the files in it (Edit files)');
      H.decide('which folder is the data folder'); H.remember('where the common folder is');
      await H.waitFor('[data-go="create"]', 'opening the folder');
      H.note(`then: ${await title()}`);
      H.decide('no account yet: Create an account');
      await p.click('[data-go="create"]'); await H.waitFor('#acName:not([hidden])', 'the account form');
      await H.fill('#acName', 'Yousef T.'); await H.fill('#acUser', 'yousef.t');
      await p.selectOption('#acKind', 'wfm'); H.decide('who I am: In the WFM team (6 choices)');
      await H.fill('#pwNew', PW2); await H.fill('#pwConf', PW2); H.decide('a username, and a password that meets every rule'); H.remember('the username and the password');
      await p.click('#lockGo');
      await H.waitUntil(() => document.getElementById('lock').hidden && window.__mc && window.__mc.state.ws === 'wait', 'making the account and its keys', undefined, { timeout: 90000 });
      H.check(await H.look(() => p.evaluate(() => /Waiting for access/.test(document.getElementById('h-wait').textContent))), 'the person waits for access, and the page says so');
      H.note(`the waiting page: ${await H.look(() => p.evaluate(() => document.getElementById('waitSub').textContent))}`);
      H.leave('the person tells the admin they made an account (a message or a call)');
      await H.mark('the person asks for access');
      // the admin, at their own computer and signed in already
      await H.offstage(async () => { await odOut(p); await odIn(p, 'sara.k', OD_PW); });
      await p.waitForFunction(() => (window.__mc.state.people || []).some(a => a.role === 'pending'), null, { timeout: 20000 }).catch(() => {});
      const bell = await H.look(async () => { await p.waitForTimeout(600); const n = await p.evaluate(() => { const b = document.getElementById('bellN'); return b && !b.hidden ? b.textContent : ''; });
        await p.click('#bell'); await p.waitForTimeout(400); const item = await p.evaluate(() => { const g = document.querySelector('#dNotes [data-tgo="accounts"]'); const li = g && (g.closest('li') || g.parentElement); return li ? li.textContent.replace(/\s+/g, ' ').trim() : ''; });
        await p.keyboard.press('Escape'); await p.waitForTimeout(200); return { n, item }; });
      H.check(!!bell.item, `the admin's bell lists it: ${bell.item}`);
      H.check(bell.n === '1', `the bell's number counts it too (R19): ${bell.n || 'no number'}`);
      await p.click('#acctBtn'); await p.click('[data-acct="accounts"]'); await H.waitFor('#accList .accrow', 'the accounts');
      H.note(`Manage accounts: ${await H.look(() => p.textContent('#accSub'))}`);
      const row = await H.look(() => p.evaluate(() => { const r = [...document.querySelectorAll('#accList .accrow')].find(x => /Yousef/.test(x.textContent)); return r ? r.dataset.id : ''; }));
      const rowText = () => H.look(() => p.evaluate(id => { const r = document.querySelector(`#accList [data-id="${id}"]`); return r ? r.textContent : ''; }, row));
      H.check(!!row && /Waiting for access/.test(await rowText()) && /In the WFM team/.test(await rowText()), 'the admin sees the person waiting, first in the list, with what they said they are');
      await p.selectOption(`#accList [data-id="${row}"] select[data-role]`, 'user'); H.decide('the role: WFM analyst or WFM manager (they said In the WFM team; 7 roles to choose from)');
      await p.waitForTimeout(1200);
      const pills = await H.look(() => p.evaluate(id => document.querySelector(`#accList [data-id="${id}"] .pills`).textContent, row));
      H.check(/WFM analyst/.test(pills) && !/Signs in once|Access to open again/.test(pills), `the role is given and the data key with it, at once (${pills})`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      H.leave('the admin tells the person their access is open');
      await H.mark('the admin gives the role');
      // the person: the waiting page opens by itself when it is still open ("Your access is open"); here they sign in again
      await H.offstage(async () => { await odOut(p); await p.click('[data-conn="pick"]'); await p.waitForSelector('#acEmail:not([hidden])', { timeout: 20000 }); });
      H.note('on the person\'s own computer: Open the shared data and the browser\'s Allow (the folder is remembered), then sign in');
      await H.fill('#acEmail', 'yousef.t'); await H.fill('#pwCur', PW2); await p.click('#lockGo');
      await H.waitUntil(() => document.getElementById('lock').hidden && window.__mc && window.__mc.state.rosterReady && window.__mc.state.ws !== 'wait', 'opening the data with the new key', undefined, { timeout: 90000 });
      H.check(await H.look(() => p.evaluate(() => document.getElementById('acctRole').textContent === 'WFM analyst' && !!window.__mc.state.db.folder && window.__mc.state.ws !== 'wait')), 'signed in: in, as WFM analyst, with the shared data open');
      H.note(`the person lands on: ${await H.look(() => p.evaluate(() => window.__mc.state.ws))}; the message: ${await H.look(() => p.textContent('#toastMsg'))}`);
      await H.mark('the person signs in');
    } },
  { id: 'RF1', role: 'user', job: 'Fix the roster: every problem the month shows, in one place (the same problems test/rosterfix.cjs plants)', freq: 'monthly, and after each roster import',
    setup: async p => {
      await p.evaluate(() => {
        const M = window.__mc, S = M.state, F = window.__FIX__, by = id => S.roster.find(x => x._id === id);
        S.history = Object.fromEntries(Object.entries(F.history).filter(([k]) => k !== '2026-09')); S.finals = F.finals; S.histVer++; S.finVer++;
        S.roster.push({ _id: 'pnp1', name: 'Absent', nid: '', brand: 'Virgin', team: 'CC', status: 'Active', order: 990 }, { _id: 'pnp2', name: 'AL', nid: '', brand: 'Virgin', team: 'CC', status: 'Active', order: 991 });
        const h = by('p17'); h.sys = h.name; h.name = 'Hassan Example Mansour'; S.roster.push({ ...JSON.parse(JSON.stringify(h)), _id: 'pdup1', order: 999 });
        const w = by('p19'); w.name = 'Waleed Example Saleh'; S.roster.push({ ...JSON.parse(JSON.stringify(w)), _id: 'pdup2', name: 'Walid Example Saleh', nid: '', order: 1000 });
        const a = by('p22'), aId = a.nid; a.sys = a.name; for (const k of Object.keys(S.history)) for (const r of S.history[k].rows) if (r.id === aId) r.gn = a.name; a.nid = '';
        by('p27').nid = ''; by('p32').nid = '12345';
        const q = by('p42'), t = by('p47');
        S.idsFile = { name: 'IDs - made up.xlsx', at: '2026-10-01T09:00:00Z', keep: [], rows: [{ id: '1999000777', name: q.name, brand: q.brand, team: q.team }, { id: t.nid, name: t.name, brand: t.brand, team: 'SM' }, { id: '1999000888', name: 'Rana Example Test', brand: 'Virgin', team: 'CC' }] };
        S.ver++; M.refresh(); M.setWs('build'); M.setStep('import');
      });
      await p.setInputFiles('#picker', EXPORTS.filter(f => !/Book1/.test(f))); await p.waitForFunction(() => window.__mc.state.ctx && Object.keys(window.__mc.state.slots).length >= 4, null, { timeout: 60000 });
      await p.evaluate(() => { const S = window.__mc.state, m = S.model.find(x => x.shown && S.byId.get(x.p._id) && S.byId.get(x.p._id).any && !['p17', 'p19', 'p22', 'p27', 'p32', 'p42', 'p47'].includes(x.p._id)); m.p.status = 'Inactive'; window.__rfInact = m.p._id; window.__mc.refresh(); window.__mc.setStep('review'); window.__mc.setTab('people'); });
    },
    async run(H) {
      const { p } = H, items = () => H.look(() => p.$$eval('#rfBody .rfitem', L => L.map(li => li.dataset.rfid)));
      const pick = async (id, i, what) => { H.decide(what); await p.click(`#rfBody [data-rfid="${id}"] [data-rfdo="${i}"]`); await p.waitForTimeout(500); };
      await p.click('#rosterFix'); await H.waitFor('#dRoster:not([hidden]) #rfBody .rfitem', 'the scan');
      const L0 = await items(); H.note(`${L0.length} findings in one place: ${(await H.look(() => p.textContent('#rfSub'))).replace(/ Nothing changes.*/, '')}`);
      H.decide('the sure ones (rows that are not people, the person entered twice, the ID next to their own Genesys name): fix them all');
      await p.click('#rfBody [data-rfall]'); await p.waitForTimeout(800);
      const inact = await H.look(() => p.evaluate(() => window.__rfInact));
      await pick(`on:${inact}`, 0, 'Inactive but working this month: Active');
      await pick('sys:nour x.', 0, '"Nour X." is a new joiner: add'); H.remember('who "Nour X." is (ask the supervisor)');
      await pick('idfill:p27', 0, 'the ID an incentive file has next to the same name: the same person, fill it');
      await pick('dup:same:p19|pdup2', 0, '"Waleed" and "Walid" Example Saleh are one person: combine'); H.remember('whether the two spellings are one person');
      await pick('ids:clash:p42', 0, 'the IDs file\'s ID is the right one');
      const diff = (await items()).find(x => /^ids:diff:p47/.test(x)); await pick(diff, 1, 'the IDs file\'s team is out of date: keep the roster');
      await pick('ids:noton:1999000888', 0, 'in the IDs file, a new joiner: add to the roster');
      H.decide('"12345" is not an ID: the right one is with HR (later)'); await p.click('#rfBody [data-rfid="idbad:p32"] [data-rfskip]'); await p.waitForTimeout(300);
      // the name nobody matches that the analyst knows: Match's finder
      H.decide('"Zaid Q." is someone on the roster under another name'); H.remember('who "Zaid Q." is (ask the supervisor or look in Genesys)');
      await p.click('#rfBody [data-rfid="sys:zaid q."] [data-rfdo="1"]'); await H.waitFor('#dMatch:not([hidden]) li[data-mk="zaid q."]', 'Match');
      const who = await H.look(() => p.evaluate(() => window.__mc.state.roster.find(x => x._id === 'p52').name));
      await p.click('#matchBody li[data-mk="zaid q."] [data-mfind]'); await H.waitFor('#mfList', 'the finder'); await H.fill('#matchBody [data-mfq]', who); await p.waitForTimeout(250);
      await p.click('#mfList [data-mfto="p52"]'); await p.waitForTimeout(250); await p.click('#matchGo'); await p.waitForTimeout(600);
      await p.click('#rosterFix'); await H.waitFor('#dRoster:not([hidden]) #rfBody', 'back to Fix the roster');
      const left = await items();
      H.check(!left.some(x => /^(np|dup:|idfill:p22|sys:|on:|idfill:p27|ids:)/.test(x)), `everything but the odd ID is fixed (left: ${left.join(', ') || 'nothing'})`);
      H.check(await H.look(() => p.evaluate(() => { const S = window.__mc.state, by = id => S.roster.find(x => x._id === id); return !by('pnp1') && !by('pdup1') && !by('pdup2') && !!by('p22').nid && !!by('p27').nid && (by('p52').sys || '').toLowerCase() === 'zaid q.' && S.roster.some(x => x.name === 'Nour X.') && S.roster.some(x => x.name === 'Rana Example Test'); })), 'the roster is fixed: nobody twice, the IDs filled, the names linked or added');
      const lab = await H.look(() => p.evaluate(() => window.__mc.undoList().map(e => e.label).slice(-12).join(' | ')));
      H.note(`the history: ${lab}`);
    } },
  { id: 'AG1', role: 'spv', job: 'An agent\'s one-to-one with an account: their part, the supervisor\'s final, the signature; then an objection and its answer', freq: 'monthly, × each agent with an account', clock: '2026-10-05T10:00:00',
    setup: async p => {
      await fresh('all')(p);
      await p.evaluate(() => {   // a shared store in memory, live as the real one (its listeners are called after each write)
        const M = window.__mc, S = M.state, mem = {}, subs = [], cp = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
        const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => cp(mem[k]) })) });
        const tell = id => subs.forEach(x => { if (id.startsWith(x.path + '/') && !id.slice(x.path.length + 1).includes('/')) setTimeout(() => x.cb(snap(x.path)), 0); });
        S.db = { local: true, persistent: true, doc: id => ({ set: async v => { mem[id] = cp(v); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...cp(v) }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: id in mem, data: () => cp(mem[id]) }) }),
          collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }) };
        window.__mem = mem;
        M.peopleSet([{ id: 'a12', name: 'Omar H.', username: 'omar.h', role: 'agent', pid: 'p12' }]);
      });
      await p.evaluate(() => window.__mc.publishAgent('p12', '2026-09'));   // September on Omar's page (the month the supervisor's page shows)
      // the supervisor arranges the one-to-one and fills their part (P1), leaving the agent's places empty
      await p.click('#tt-one'); await p.waitForTimeout(300);
      await p.fill('[data-arrdate="p12"]', '2026-10-05'); await p.click('[data-arrange="p12"]'); await p.waitForTimeout(400);
      await p.click('[data-openf="1to1_2026-09_p12"]'); await p.waitForSelector('#dForm:not([hidden])');
      await p.click('#dForm [data-fstatus="held"]'); await p.waitForTimeout(200); await p.fill('#dForm [data-ff="date"]', '2026-10-05');
      await p.fill('#dForm [data-fa="0"][data-k="action"]', 'Keep the hold time under a minute'); await p.fill('#dForm [data-fa="0"][data-k="owner"]', 'Omar H.'); await p.fill('#dForm [data-fa="0"][data-k="due"]', '2026-10-30');
      await p.click('#formSave'); await p.waitForTimeout(600); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    },
    async run(H) {
      const { p } = H, FID = '1to1_2026-09_p12', mem = id => H.look(() => p.evaluate(i => window.__mem[i] || null, id));
      const AGENT = { id: 'a12', name: 'Omar H.', username: 'omar.h', role: 'agent', pid: 'p12' }, SPV = { id: 'u4', name: '', username: 'spv.one', role: 'spv', pid: 'p0' };
      const as = u => H.offstage(async () => { await p.keyboard.press('Escape'); await p.evaluate(u => { window.__mcUser = u; window.__mc.state.me = null; window.__mc.roleApply(); }, u); await p.waitForTimeout(700); });
      H.check(!!(await mem('agent/p12/forms/' + FID)), 'the saved form is on Omar\'s page (the supervisor\'s save shares it)');
      // A. Omar fills his part
      await as(AGENT);
      await H.waitFor(`[data-meform="${FID}"]`, 'Omar\'s page');
      H.note(`Omar's page says: ${await H.look(() => p.evaluate(i => { const b = document.querySelector(`[data-meform="${i}"]`); const li = b && (b.closest('li, tr, .card') || b.parentElement); return li ? li.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : ''; }, FID))}`);
      await p.click(`[data-meform="${FID}"]`); await H.waitFor('#rpSend', 'the form, with his places to fill');
      const places = await H.look(() => p.evaluate(() => [...document.querySelectorAll('#signBody [data-rf]')].map(x => x.dataset.rf)));
      H.note(`his places: ${places.join(', ')}`);
      await H.fill('#signBody [data-rf="discussion"]', 'We went over the hold times of the last two weeks.'); await H.fill('#signBody [data-rf="agentComments"]', 'The long holds were system outages; I will log them next time.');
      H.decide('what to write in his part');
      await p.click('#rpSend'); await p.waitForTimeout(500);
      H.check(!!(await mem('agent/p12/reply/' + FID)), 'his part is sent to the supervisor');
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      await H.mark('Omar sends his part');
      // B. the supervisor reads it and sends the final
      await as(SPV);
      const bellB = await H.look(async () => { await p.click('#bell'); await p.waitForTimeout(400); const t = await p.evaluate(() => [...document.querySelectorAll('#dNotes [data-tgo]')].map(g => (g.closest('li') || g.parentElement).textContent.replace(/\s+/g, ' ').trim()).join(' | ')); await p.keyboard.press('Escape'); await p.waitForTimeout(200); return t; });
      H.note(`the supervisor's bell: ${bellB.slice(0, 260) || 'nothing'}`);
      await p.click('#tt-one'); await p.waitForTimeout(300);
      await p.click(`[data-openf="${FID}"]`); await H.waitFor('#dForm:not([hidden]) [data-fsendfinal]', 'the form with Omar\'s part in it');
      H.check(await H.look(() => p.evaluate(() => /system outages/.test(document.getElementById('formBody').textContent) || [...document.querySelectorAll('#formBody textarea')].some(t => /system outages/.test(t.value)))), 'Omar\'s part is in the form');
      await p.click('#dForm [data-fvd="accepted"]'); await H.fill('#dForm [data-ff="vc"]', 'Agreed: log every outage in the ticket.'); H.decide('accept or reject, and the final comment');
      await p.click('#dForm [data-fsendfinal]'); await p.waitForTimeout(600);
      const f1 = await mem('agent/p12/forms/' + FID);
      H.check(!!(f1 && f1.verdict && f1.verdict.d === 'accepted'), 'the final is on Omar\'s page');
      // Undo after a final sent: the final stays out of the history; Ctrl Z must not take it back from the agent without asking
      const z = await H.look(async () => { await p.keyboard.press('Control+z'); await p.waitForTimeout(700); const dlg = await p.evaluate(() => { const d = document.getElementById('dUndo'); return !!(d && !d.hidden); }); const toast = await p.textContent('#toastMsg');
        const f = await p.evaluate(i => window.__mem['agent/p12/forms/' + i] || null, FID), st = await p.evaluate(i => (window.__mc.state.forms.find(x => x.id === i) || {}).verdict || null, FID); return { dlg, toast, agentHas: !!(f && f.verdict), here: !!st, gone: !f }; });
      H.note(`Ctrl Z after Send the final: ${z.dlg ? 'asks first (dialog)' : 'no dialog'}; toast "${z.toast}"; the agent's copy ${z.gone ? 'deleted' : z.agentHas ? 'keeps the final' : 'lost the final'}; the supervisor's form ${z.here ? 'keeps the final' : 'lost the final'}`);
      H.check(z.dlg || (z.agentHas && z.here), 'Ctrl Z after the final: the final stays, on Omar\'s page too (the same session, with a save before it: test/flows.cjs)');
      if (z.dlg) await H.look(async () => { await p.click('#uhKeep'); await p.waitForTimeout(400); });
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      H.leave('the supervisor may tell Omar the final is there (the page shows it to him)');
      await H.mark('the supervisor sends the final');
      // C. Omar reads the final and signs
      await as(AGENT);
      await H.waitFor(`[data-meform="${FID}"]`, 'Omar\'s page');
      await p.click(`[data-meform="${FID}"]`); await H.waitFor('#sigGo', 'the form, to sign');
      H.check(await H.look(() => p.evaluate(() => /Accepted/.test(document.querySelector('#signBody .verdictbox').textContent))), 'he sees the final: Accepted, with the comment');
      await H.fill('#sigTyped', 'Omar H.'); await p.check('#sigAgree'); H.decide('sign: draw or type the name, and tick that he read it');
      await p.click('#sigGo'); await p.waitForTimeout(600);
      const g = await mem('agent/p12/sign/' + FID);
      H.check(!!(g && g.agree && g.typed === 'Omar H.' && g.hash), 'signed: the signature is kept with the version he signed');
      await H.tryDl(() => p.click('#sigPdf'), 'the signed PDF');
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      await H.mark('Omar signs');
      // D. Omar objects to his AHT
      await p.click('[data-objnew]'); await H.waitFor('#dObj:not([hidden]) #objKind', 'the objection form');
      await p.selectOption('#objKind', 'aht'); await p.waitForTimeout(250); H.decide('what is not right: My AHT (7 kinds)');
      const nowV = await H.look(() => p.evaluate(() => { const h = [...document.querySelectorAll('#objBody .hint')].find(x => /In the tool now/.test(x.textContent)); return h ? h.textContent : ''; }));
      H.note(`the form shows the value: ${nowV || 'no value shown'}`);
      await H.fill('#objText', 'My AHT counts the outage calls of 14 Sep, when the system was down for an hour.'); H.decide('why');
      await p.click('#objSend'); await p.waitForTimeout(600);
      const oid = await H.look(() => p.evaluate(() => Object.keys(window.__mem).filter(k => k.startsWith('agent/p12/obj/')).map(k => k.split('/').pop())[0] || ''));
      H.check(!!oid && (await mem('agent/p12/obj/' + oid)).status === 'open', 'the objection is sent to the supervisor');
      await H.mark('Omar objects');
      // E. the supervisor answers it
      await as(SPV);
      const t0 = await H.look(() => p.evaluate(() => [...document.querySelectorAll('#teamTabs button, [id^="tt-"]')].map(b => b.textContent.replace(/\s+/g, ' ').trim()).join(' | ')));
      H.note(`the supervisor's tabs: ${t0}`);
      await p.click('#tt-obj'); await p.waitForTimeout(300);
      await p.click(`[data-objopen="${oid}"]`); await H.waitFor('#dObj:not([hidden]) [data-objact]', 'the objection');
      const acts = await H.look(() => p.evaluate(() => [...document.querySelectorAll('#dObj [data-objact]')].map(b => b.dataset.objact + ':' + b.textContent.trim())));
      H.note(`the answers offered: ${acts.join(', ')}`);
      await H.fill('#objNote', 'The outage hour is taken out of AHT by the WFM team.'); H.decide('accept, not accept, or ask the senior manager; and the note');
      await p.click('#dObj [data-objact="accept"]'); await p.waitForTimeout(600);
      const o2 = await mem('agent/p12/obj/' + oid);
      H.check(!!o2 && o2.status === 'accepted' && /outage hour/.test(o2.decided.note), `answered: ${o2 && o2.status}, to fix by ${o2 && o2.fixBy}`);
      await H.mark('the supervisor answers');
      // F. Omar sees the answer on his page
      await as(AGENT);
      H.check(await H.look(() => p.evaluate(() => /Accepted/.test((document.getElementById('meObj') || {}).textContent || ''))), 'Omar sees the answer on his page');
    } },
];
module.exports = { JOBS };
if (require.main === module) (async () => {
  const page = path.resolve(process.argv[2] || 'out/mc.html'), only = process.argv[3] ? new RegExp(process.argv[3]) : null;
  const b = await chromium.launch(), out = [];
  for (const def of JOBS) { if (only && !only.test(def.id)) continue; const r = await walk(b, def, { page, shot: path.resolve(`${process.env.UX_DIR || 'ux-baseline'}/walk/${def.id}.png`) }); out.push(r); console.log(JSON.stringify(r)); }
  fs.writeFileSync(path.resolve((process.env.UX_DIR || 'ux-baseline') + '/walk/results' + (only ? '-' + process.argv[3].replace(/\W/g, '') : '') + '.json'), JSON.stringify(out, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
