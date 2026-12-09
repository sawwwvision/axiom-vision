// 逆向きの接続とリール欄からの起動（AXIOM LINK 1.0.0-draft.3）の実ブラウザ試験
// 前提：SAE（axiom-link/v4-reel）を http://localhost:8765/、このリポジトリを 127.0.0.1:8799 で配信
// 1. AXIOM VISION 単独 →「SAE」で SAE を開く → SAE で「▶ 音を流して…」を押すまでは繋がらない → 押すと演奏が始まり接続、UI を操作しても接続が続く
// 2. SAE のリール欄「◎ AXIOM VISION で映像を作る」→ 9:16・REEL タブで開き、演奏が始まり接続
// 3. 許可していないオリジン（http://localhost:8799）から開かれた SAE は、押しても応答しない
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'results');
const live = p => p.evaluate(() => !!(window.axiomLinkInput && axiomLinkInput.stats().live));
const hideGuide = p => p.evaluate(() => { const g = document.getElementById('firstGuide'); if (g) g.hidden = true; });
const saePlaying = p => p.evaluate(() => document.getElementById('play').getAttribute('aria-pressed') === 'true' || /停止|Stop|■/.test(document.getElementById('play').textContent));
async function reverse(b, base) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const errs = []; const vis = await c.newPage(); vis.on('pageerror', e => errs.push('VIS ' + e.message));
  await vis.goto(base + '/index.html'); await vis.waitForTimeout(1500);
  const popP = c.waitForEvent('page'); await vis.click('#link'); const sae = await popP; sae.on('pageerror', e => errs.push('SAE ' + e.message));
  await sae.waitForLoadState('load'); await sae.waitForTimeout(2000); await hideGuide(sae);
  const R = { url: sae.url(), overlay: await sae.isVisible('#axlOpenerBar button.primary') };
  await vis.waitForTimeout(5000); R.liveBeforeConsent = await live(vis); R.helpBefore = await vis.textContent('#linkhelp');
  if (R.overlay) await sae.click('#axlOpenerBar button.primary');
  try { await vis.waitForFunction(() => axiomLinkInput.stats().live, null, { timeout: 25000 }); R.liveAfterConsent = true; } catch (e) { R.liveAfterConsent = false; }
  R.saePlaying = await saePlaying(sae);
  // 接続したまま AXIOM VISION を操作
  const box = await (await vis.$('#avTouch')).boundingBox();
  await vis.mouse.move(box.x + box.width * .5, box.y + box.height * .5); await vis.mouse.down(); await vis.mouse.move(box.x + box.width * .2, box.y + box.height * .7, { steps: 6 }); await vis.mouse.up();
  await vis.evaluate(() => axiomUI.morphTo(9)); await vis.waitForTimeout(3000);
  R.afterControls = { live: await live(vis), a: await vis.inputValue('#a'), detail: await vis.inputValue('#detail'), state: await vis.textContent('#linkstate') };
  await vis.screenshot({ path: path.join(OUT, base.includes('127.0.0.1') ? 'reverse_link_vision.png' : 'reverse_link_bad_origin.png') });
  R.errors = errs; await c.close(); return R;
}
async function reelButton(b) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const errs = []; const sae = await c.newPage(); sae.on('pageerror', e => errs.push('SAE ' + e.message));
  await sae.goto('http://localhost:8765/index.html'); await sae.waitForTimeout(1500); await hideGuide(sae);
  await sae.evaluate(() => document.getElementById('axiomVisionReel').scrollIntoView());
  const popP = c.waitForEvent('page'); await sae.click('#axiomVisionReel'); const vis = await popP; vis.on('pageerror', e => errs.push('VIS ' + e.message));
  let ok = true; try { await vis.waitForFunction(() => window.axiomLinkInput && axiomLinkInput.stats().live, null, { timeout: 25000 }); } catch (e) { ok = false; }
  await vis.waitForTimeout(1000);
  const R = { url: vis.url(), live: ok, saePlaying: await saePlaying(sae), format: await vis.inputValue('#format'), tab: await vis.evaluate(() => (document.querySelector('#avTabs button.on') || {}).dataset?.k), portrait: await vis.evaluate(() => document.getElementById('stage').classList.contains('portrait')) };
  await vis.screenshot({ path: path.join(OUT, 'reel_button_vision.png') });
  R.errors = errs; await c.close(); return R;
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  fs.mkdirSync(OUT, { recursive: true });
  const rev = await reverse(b, 'http://127.0.0.1:8799'), reel = await reelButton(b), bad = await reverse(b, 'http://localhost:8799');
  const okRev = rev.overlay && !rev.liveBeforeConsent && rev.liveAfterConsent && rev.saePlaying && rev.afterControls.live && rev.afterControls.a === '9' && !rev.errors.length;
  const okReel = reel.live && reel.saePlaying && reel.format === 'portrait' && reel.tab === 'reel' && reel.portrait && !reel.errors.length;
  const okBad = bad.overlay && !bad.liveAfterConsent && !bad.afterControls.live;
  const R = { reverse: rev, reelButton: reel, disallowedOrigin: bad, pass: okRev && okReel && okBad, okRev, okReel, okBad };
  fs.writeFileSync(path.join(OUT, 'reverse_link_e2e.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'REVERSE LINK PASS' : 'REVERSE LINK FAIL');
  await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
