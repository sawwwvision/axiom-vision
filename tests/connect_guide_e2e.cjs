const { chromium } = require('playwright');
// 接続ガイド（m40）の実ブラウザ試験：SAE / SSA を開く → 手順カード → 押すとつながる → 窓を閉じる → 案内 → もう一度開く → やめる
// 前提：SAE :8765、sound archeology :8766、このリポジトリ 127.0.0.1:8799
const path = require('path'), fs = require('fs');
const OUT = process.env.AV_OUT || path.join(__dirname, 'results'); fs.mkdirSync(OUT, { recursive: true });
const O = path.join(OUT, 'connect_guide_');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const R = {};
  for (const app of ['SAE', 'SSA']) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const vis = await c.newPage(); const errs = []; vis.on('pageerror', e => errs.push(e.message));
    await vis.goto('http://127.0.0.1:8799/index.html'); await vis.waitForTimeout(1500);
    const popP = c.waitForEvent('page'); await vis.click(app === 'SAE' ? '#link' : '#linkssa'); const src = await popP;
    src.on('pageerror', e => errs.push(app + ' ' + e.message));
    await src.waitForLoadState('load'); await vis.waitForTimeout(2500);
    const card = () => vis.evaluate(() => { const c = document.getElementById('linkcard'); return { hidden: c.hidden, h: (c.querySelector('h3') || {}).textContent, now: (c.querySelector('li.now') || {}).textContent, buttons: [...c.querySelectorAll('button')].map(b => b.textContent), state: document.getElementById('linkstate').textContent }; });
    const r = { waiting: await card() }; await vis.screenshot({ path: O + app + '_waiting.png' });
    await src.waitForTimeout(1500); const t = Date.now(); await src.click('button.primary:has-text("AXIOM VISION")');
    await vis.waitForFunction(() => axiomLinkInput.stats().live, null, { timeout: 30000 }); r.clickToLiveMs = Date.now() - t;
    await vis.waitForTimeout(300); r.done = await card(); await vis.screenshot({ path: O + app + '_done.png' });
    await vis.waitForTimeout(3500); r.after = await card();
    // 窓を閉じる → 「閉じられました」
    await src.close(); await vis.waitForTimeout(6000); r.closed = await card(); await vis.screenshot({ path: O + app + '_closed.png' });
    // もう一度開く → 待ち
    const p2 = c.waitForEvent('page'); await vis.click('#linkcard button.primary'); const src2 = await p2; await src2.waitForLoadState('load'); await vis.waitForTimeout(2000); r.reopened = await card();
    // やめる
    await vis.click('#linkcard button:has-text("やめる")'); await vis.waitForTimeout(800); r.cancelled = { ...(await card()), source: await vis.evaluate(() => source) };
    r.errors = errs; R[app] = r; await c.close();
  }
  const ok = r => !r.waiting.hidden && /とつなぐ$/.test(r.waiting.h) && r.waiting.buttons.length === 3 && /つながりました/.test(r.done.h) && r.after.hidden && /閉じられました/.test(r.closed.h) && !r.reopened.hidden && r.cancelled.hidden && r.cancelled.source === 'DEMO' && !r.errors.length;
  R.pass = ok(R.SAE) && ok(R.SSA) && /^sound archeology/.test(R.SSA.waiting.state);
  fs.writeFileSync(path.join(OUT, 'connect_guide_e2e.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'CONNECT GUIDE PASS' : 'CONNECT GUIDE FAIL'); await b.close(); process.exit(R.pass ? 0 : 1);
})();
