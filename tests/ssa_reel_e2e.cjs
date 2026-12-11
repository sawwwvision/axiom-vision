// sound archeology（SSA）→ AXIOM VISION：SSA の「書き出す」から AXIOM VISION を開き、音つきのリールを録る実ブラウザ試験。
// 前提：sound-archeology（_build/wire_axiom_link.py を当てた index.html と axiom-link-sender.js）を http://localhost:8766/、
//       このリポジトリを 127.0.0.1:8799 で配信。
// ケース A：SSA の「◎ AXIOM VISION で映像を作る」→ 9:16・REEL タブで開く → 音つきリール（クレジット焼き込み）
// ケース B：AXIOM VISION の「SSA」ボタン → SSA が #axl=vision で開く →「▶ 音を流して AXIOM VISION とつなぐ」→ 接続
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'results');
async function grabEnd(vis, tag) {
  await vis.waitForTimeout(1600);
  const url = await vis.evaluate(() => { try { return recCtx && recCtx.canvas.toDataURL('image/jpeg', .85); } catch (e) { return null; } });
  if (!url) return false; fs.writeFileSync(path.join(OUT, 'endcard_' + tag + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); return true;
}
const SSA = process.env.SSA_URL || 'http://localhost:8766/index.html', VIS = process.env.VIS_URL || 'http://127.0.0.1:8799/index.html';
const ARGS = ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function forward(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('SSA ' + e.message));
  await p.goto(SSA); await p.waitForTimeout(2500);
  const R = { button: await p.evaluate(() => { const b = document.getElementById('axiomVisionReel'); return b ? b.textContent : null; }) };
  const popP = c.waitForEvent('page', { timeout: 15000 });
  await p.evaluate(() => document.getElementById('axiomVisionReel').scrollIntoView());
  await p.click('#axiomVisionReel'); const vis = await popP; vis.on('pageerror', e => errs.push('VIS ' + e.message));
  try {
    await vis.waitForFunction(() => window.axiomLinkInput && axiomLinkInput.stats().live, null, { timeout: 30000 });
    await vis.waitForTimeout(4000);
    R.url = vis.url();
    R.vision = await vis.evaluate(() => { const i = axiomLinkInput.input, f = i.features(); return { app: i.metadata && i.metadata.app, state: i.state, rms: f && f.rms, format: document.getElementById('format').value, sources: Object.values((i.sourceState || {}).sources || {}).map(v => [v.jp, v.author, v.license].filter(Boolean).join(' · ')), permissions: i.diagnostics().permissions }; });
    R.ssaStatus = await p.evaluate(() => document.getElementById('axiomVisionStatus').textContent);
    await vis.selectOption('#length', '15');
    await vis.click('#rec'); await vis.waitForTimeout(6000); await vis.click('#stoprec');
    R.endcard = await grabEnd(vis, 'ssa');
    await vis.waitForFunction(() => !document.getElementById('clipout').hidden, null, { timeout: 30000 });
    R.caption = await vis.evaluate(() => axiomLinkReel.caption());
    R.reel = await vis.evaluate(async () => {
      const a = document.getElementById('cliplink'), buf = await (await fetch(a.href)).arrayBuffer();
      let audio; try { const ab = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(buf.slice(0)); const d = ab.getChannelData(0); let s = 0; for (const x of d) s += x * x; audio = { duration: ab.duration, rms: Math.sqrt(s / d.length) }; } catch (e) { audio = { error: String(e) }; }
      return { bytes: buf.byteLength, info: axiomLinkReel.info(), audio, status: document.getElementById('recstatus').textContent };
    });
    await vis.waitForTimeout(500);
    await vis.screenshot({ path: path.join(OUT, 'ssa_reel_vision.png') });
  } catch (e) { R.failure = String(e); }
  R.errors = errs;
  R.pass = !!(R.button && R.vision && R.vision.app === 'saww-sound-archeology' && R.vision.format === 'portrait' && R.vision.sources.length >= 2 && R.reel && R.reel.info.mode === 'audio' && R.reel.audio.rms > 1e-4 && R.reel.audio.duration > 8 && R.endcard && /#soundarcheology/.test(R.caption || '') && /Salamander/.test(R.caption || '') && !errs.length);
  await c.close(); return R;
}
async function reverse(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const vis = await c.newPage(); const errs = [];
  vis.on('pageerror', e => errs.push('VIS ' + e.message));
  await vis.goto(VIS); await vis.waitForTimeout(2000);
  const R = { button: await vis.evaluate(() => { const b = document.getElementById('linkssa'); return b ? b.textContent : null; }) };
  try {
    const popP = c.waitForEvent('page', { timeout: 15000 }); await vis.evaluate(() => document.getElementById('linkssa').click()); const ssa = await popP; ssa.on('pageerror', e => errs.push('SSA ' + e.message));
    R.ssaUrl = ssa.url();
    await ssa.waitForSelector('#axlOpenerBar button', { timeout: 15000 }); await ssa.waitForTimeout(1500);
    await ssa.click('#axlOpenerBar button.primary');
    await vis.waitForFunction(() => window.axiomLinkInput && axiomLinkInput.stats().live, null, { timeout: 30000 });
    await vis.waitForTimeout(2500);
    R.vision = await vis.evaluate(() => { const i = axiomLinkInput.input, f = i.features(); return { app: i.metadata && i.metadata.app, state: i.state, rms: f && f.rms, ui: document.getElementById('linkstate').textContent }; });
  } catch (e) { R.failure = String(e); }
  R.errors = errs;
  R.pass = !!(R.button && R.vision && R.vision.app === 'saww-sound-archeology' && R.vision.rms > 1e-4 && !errs.length);
  await c.close(); return R;
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ARGS });
  const R = { forward: await forward(b) };
  if (!process.env.SKIP_REVERSE) R.reverse = await reverse(b);
  R.pass = R.forward.pass && (!R.reverse || R.reverse.pass);
  fs.writeFileSync(path.join(OUT, 'ssa_reel_e2e.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'SSA REEL PASS' : 'SSA REEL FAIL');
  await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
