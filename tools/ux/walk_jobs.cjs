// Phase 2: each role's real jobs, walked through the built page with the synthetic month (made-up people only).
// Usage: NODE_PATH=$(npm root -g) node tools/ux/walk_jobs.cjs [page] [job id filter]
const fs = require('node:fs'), path = require('node:path');
const { walk, chromium } = require('./walk_lib.cjs');
const page = path.resolve(process.argv[2] || 'out/mc.html'), only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const EXP = path.resolve((process.env.UX_DIR || 'ux-baseline') + '/exports'), EXPORTS = fs.readdirSync(EXP).map(f => path.join(EXP, f));
const fresh = keep => p => p.evaluate(keep => { const M = window.__mc, F = window.__FIX__; M.state.history = keep === 'all' ? F.history : Object.fromEntries(Object.entries(F.history).filter(([k]) => k !== '2026-09')); M.state.finals = F.finals; M.state.histVer++; M.state.finVer++; M.state.wsMonth = '2026-09'; M.setWs('dash'); M.renderWs(); }, keep);
const JOBS = [
  { id: 'W1', role: 'user', job: 'Build the month: Import, Review, Export (the workbook, the incentive file, the history, Smart-Link)', freq: 'monthly', setup: fresh('noSep'),
    async run(H) {
      const { p } = H;
      await p.click('[data-tgo="step:import"]');
      await p.setInputFiles('#picker', EXPORTS); await H.waitFor('[data-unslot="timeline"]', 'reading the 5 exports');
      await H.fill('#csat-imp', '90%'); await p.press('#csat-imp', 'Tab'); H.remember('the DRC CSAT of the month, from another report');
      await p.click('#toReview'); await p.waitForTimeout(300);
      for (const nm of ['nour x.', 'zaid q.']) {
        await p.click(`[data-chk="gen:${nm}"]`); await p.click(`[data-linkp="${nm}"]`); await H.waitFor('#dLink:not([hidden])', 'Link drawer');
        H.decide(`who "${nm}" is among the likely people`); H.remember(`who "${nm}" is (ask the supervisor or look in Genesys)`);
        if (await p.$('#dLink [data-lto]')) await p.click('#dLink [data-lto]');
        else { H.note(`no likely person for "${nm}": added as a new person`); await p.click('#dLink [data-ladd]'); }
        await p.waitForTimeout(300);
        if (await p.$('#dLink:not([hidden])')) { H.note('the Link drawer stays open after a link: closed with Esc'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
      }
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
      if (who) { const opts = await p.$$eval('#wfmUpd [data-updwho] option', L => L.map(o => [o.value, o.textContent])); const pick = opts.find(o => o[0] && o[1].startsWith(nm)) || opts.find(o => o[0]); await p.selectOption('#wfmUpd [data-updwho]', pick[0]); H.decide(`who the name in the correction is (asked even for the roster's exact name: ${opts.length - 1} choices)`); await p.waitForTimeout(300); }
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
      await p.click('[data-wt="emails"]').catch(() => {}); await p.waitForTimeout(300);
      await p.click('[data-mailsub="daily"]').catch(() => {}); await p.waitForTimeout(400);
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
      await p.click('#mStage [data-f="final"], [data-f="final"]'); await p.waitForTimeout(300); H.remember('come back after the deadline for the final');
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
      if (!(await p.$('[data-contact="vp"]:visible')) && await p.$('[data-sec="cycleBody-s10"]')) { await p.click('[data-sec="cycleBody-s10"]'); await p.waitForTimeout(300); H.note('the VP\'s address is under Set once › Email addresses: opened it'); }
      if (await p.$('[data-contact="vp"]:visible')) { await H.fill('[data-contact="vp"]', 'VP Example <vp@example.com>'); await p.press('[data-contact="vp"]', 'Tab'); H.remember('the VP\'s address (Set once, the first month)'); }
      else H.note('the VP address box was not reachable in this walk');
      await H.tryDl(() => p.click('[data-mail4="review"]'), 'step 5: the review email'); H.leave('Outlook: step 5 email');
      await p.click('[data-cycgo="results"]'); await p.waitForTimeout(400);
      await p.click('[data-finalize]'); await H.waitFor('#dFinal:not([hidden])', 'the Finalize dialog'); H.decide('finalize the month');
      await p.click('#finalGo'); await p.waitForTimeout(800);
      await p.click('#wsSeg [data-ws="cycle"]').catch(async () => { await p.evaluate(() => window.__mc.setWs('cycle')); }); await p.waitForTimeout(400);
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
      for (let i = 0; i < 3; i++) { await H.fill(`#dForm [data-fa="${i}"][data-k="action"]`, `Action ${i + 1} for the month`); await H.fill(`#dForm [data-fa="${i}"][data-k="owner"]`, 'Omar H.'); await H.fill(`#dForm [data-fa="${i}"][data-k="due"]`, '2026-10-30'); }
      await H.fill('#dForm [data-ff="reviewDate"]', '2026-10-30'); H.decide('the actions and the review date');
      await p.click('#formSave'); await p.waitForTimeout(500);
      if (await p.$('#formPdf:visible')) await H.tryDl(() => p.click('#formPdf'), 'the one-to-one form as a PDF (an output, kept for the baseline)');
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
];
(async () => {
  const b = await chromium.launch(), out = [];
  for (const def of JOBS) { if (only && !only.test(def.id)) continue; const r = await walk(b, def, { page, shot: path.resolve(`ux-baseline/walk/${def.id}.png`) }); out.push(r); console.log(JSON.stringify(r)); }
  fs.writeFileSync(path.resolve((process.env.UX_DIR || 'ux-baseline') + '/walk/results' + (only ? '-' + process.argv[3].replace(/\W/g, '') : '') + '.json'), JSON.stringify(out, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
