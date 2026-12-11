// m42 + SAE wire_axiom_link_v7 / SSA _build/wire_axiom_link_v3：SAE・SSA の画面のまま小窓で AXIOM VISION をプレビュー。前提：SAE :8765、SSA :8766、このリポジトリ 127.0.0.1:8799
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const R = {};
  for (const app of ['SAE', 'SSA']) {
    const c = await b.newContext({ viewport: { width: 1280, height: 860 } }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(app === 'SAE' ? 'http://localhost:8765/index.html' : 'http://localhost:8766/index.html'); await p.waitForTimeout(2500);
    await p.evaluate(() => { const g = document.getElementById('firstGuide'); if (g) g.hidden = true; });
    const r = { btnVisible: await p.isVisible('#axlPreviewBtn') };
    await p.click('#axlPreviewBtn'); await p.waitForTimeout(1500);
    const fr = () => p.frames().find(f => /mode=preview/.test(f.url()));
    const st = async () => { const f = fr(); if (!f) return null; try { return await f.evaluate(() => ({ state: axiomLinkInput.stats().state, live: axiomLinkInput.stats().live, label: (document.getElementById('axPrev') || {}).textContent })); } catch (e) { return String(e.message).slice(0, 80) } };
    for (let i = 0; i < 15; i++) { await p.waitForTimeout(1000); const s = await st(); if (s && s.state === 'CONNECTED') { r.connectedAfterS = i + 1; break; } }
    r.beforePlay = await st();
    if (app === 'SAE') await p.click('#play'); else await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Play from the start|最初から/.test(x.textContent)); if (b) b.click(); });
    for (let i = 0; i < 15; i++) { await p.waitForTimeout(1000); const s = await st(); if (s && s.live) { r.liveAfterPlayS = i + 1; break; } }
    r.playing = await st(); await p.waitForTimeout(1500);
    await p.screenshot({ path: require('path').join(__dirname, 'results', 'preview_' + app + '.png') });
    // 大きい窓で開く → 小窓は「大きい窓で表示中」
    const popP = c.waitForEvent('page', { timeout: 8000 }).catch(() => null);
    await p.click('#axlPreview button:nth-of-type(2)'); const big = await popP;
    if (big) { await big.waitForFunction(() => window.axiomLinkInput && axiomLinkInput.stats().live, null, { timeout: 30000 }).catch(() => { }); await p.waitForTimeout(2500); r.bigLive = await big.evaluate(() => axiomLinkInput.stats().live); r.previewAfterBig = await st();
      await big.close(); await p.waitForTimeout(1000); await fr().click('#axPrev button').catch(e => r.backErr = e.message); for (let i = 0; i < 12; i++) { await p.waitForTimeout(1000); const s = await st(); if (s && s.live) { r.backLiveS = i + 1; break; } } r.previewBack = await st(); }
    await p.click('#axlPreview button:nth-of-type(3)'); await p.waitForTimeout(500); r.closed = await p.evaluate(() => !document.getElementById('axlPreview'));
    r.errors = errs; R[app] = r; await c.close();
  }
  const ok = r => r && r.playing && r.playing.live && r.bigLive && r.previewBack && r.previewBack.live && r.closed && !r.errors.length;
  R.pass = ok(R.SAE) && ok(R.SSA);
  require('fs').writeFileSync(require('path').join(__dirname, 'results', 'preview_e2e.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'PREVIEW PASS' : 'PREVIEW FAIL'); await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
