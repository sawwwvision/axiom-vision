// SAE（v1.16：build/wire_axiom_link_v3.py）→ AXIOM VISION：無料プランのまま、リール欄の「◎ AXIOM VISION で映像を作る」から音つきリールを録る。
// 前提：SAE を http://localhost:8765/、このリポジトリを 127.0.0.1:8799 で配信（音源リポジトリが無くても、鳴る音があれば試せる）。
// ケース A：商用モード「すべての素材」で押す → 「BY-SAを除く」に切り替わり、音つき
// ケース B：接続したまま「すべての素材」に戻す → 映像のみ（BY-SA の理由つき）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'results');
async function grabEnd(vis, tag) {
  await vis.waitForTimeout(1600);
  const url = await vis.evaluate(() => { try { return recCtx && recCtx.canvas.toDataURL('image/jpeg', .85); } catch (e) { return null; } });
  if (!url) return false; fs.writeFileSync(path.join(OUT, 'endcard_' + tag + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); return true;
}
async function record(vis) {
  await vis.selectOption('#length', '15'); await vis.click('#rec'); await vis.waitForTimeout(6000); await vis.click('#stoprec');
  const endcard = await grabEnd(vis, 'sae');
  await vis.waitForFunction(() => !document.getElementById('clipout').hidden, null, { timeout: 30000 });
  const r = await vis.evaluate(async () => {
    const buf = await (await fetch(document.getElementById('cliplink').href)).arrayBuffer();
    let audio; try { const ab = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(buf.slice(0)); const d = ab.getChannelData(0); let s = 0; for (const x of d) s += x * x; audio = { duration: ab.duration, rms: Math.sqrt(s / d.length) }; } catch (e) { audio = { error: String(e) }; }
    return { bytes: buf.byteLength, info: axiomLinkReel.info(), audio, status: document.getElementById('recstatus').textContent, caption: axiomLinkReel.caption() };
  });
  r.endcard = endcard;
  await vis.evaluate(() => { document.getElementById('clipout').hidden = true; });
  return r;
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const sae = await c.newPage(); const errs = [];
  sae.on('pageerror', e => errs.push('SAE ' + e.message));
  await sae.addInitScript(() => { try { localStorage.setItem('ae-rights', 'all'); } catch (e) { } });
  await sae.goto('http://localhost:8765/index.html'); await sae.waitForTimeout(2000);
  await sae.evaluate(() => { const g = document.getElementById('firstGuide'); if (g) g.hidden = true; });
  const R = { exportAllowedNow: await sae.evaluate(() => !!(window.exportAllowedNow && window.exportAllowedNow())) };
  try {
    await sae.evaluate(() => document.getElementById('axiomVisionReel').scrollIntoView());
    const popP = c.waitForEvent('page', { timeout: 15000 }); await sae.click('#axiomVisionReel'); const vis = await popP; vis.on('pageerror', e => errs.push('VIS ' + e.message));
    await vis.waitForFunction(() => window.axiomLinkInput && axiomLinkInput.stats().live, null, { timeout: 30000 });
    await vis.waitForTimeout(4000);
    R.message = await sae.evaluate(() => document.getElementById('message').textContent);
    R.vision = await vis.evaluate(() => { const i = axiomLinkInput.input, f = i.features(); return { app: i.metadata && i.metadata.app, rightsMode: i.metadata && i.metadata.rightsMode, rms: f && f.rms, format: document.getElementById('format').value, permissions: i.diagnostics().permissions }; });
    R.a = await record(vis);
    await sae.evaluate(() => { const sel = document.getElementById('rightsMode'); sel.value = 'all'; sel.dispatchEvent(new Event('change', { bubbles: true })); });
    await sae.waitForTimeout(300);
    R.rightsAfter = await sae.evaluate(() => localStorage.getItem('ae-rights'));
    await vis.waitForFunction(() => axiomLinkInput.input.metadata && axiomLinkInput.input.metadata.rightsMode === 'all', null, { timeout: 5000 }).catch(() => { });
    R.b = await record(vis);
    await vis.screenshot({ path: path.join(OUT, 'sae_free_reel_vision.png') });
  } catch (e) { R.failure = String(e); }
  R.errors = errs;
  R.pass = !!(!R.exportAllowedNow && R.vision && R.vision.rightsMode === 'nosa' && R.a && R.a.info.mode === 'audio' && R.a.audio.rms > 1e-4 && R.a.endcard && /#sawwaudioecosystem/.test(R.a.caption) && R.b && R.b.info.mode === 'video-only' && R.b.info.bysa && !errs.length);
  fs.writeFileSync(path.join(OUT, 'sae_free_reel_e2e.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'SAE FREE REEL PASS' : 'SAE FREE REEL FAIL');
  await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
