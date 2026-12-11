// m43：録画中に AXIOM VISION のタブが隠れても（別のタブやアプリへ切り替え）録画が止まらず、戻ってからも続くこと。
// ヘッドレスでは本当にタブを隠せないため、隠れた状態をまねる：document.hidden を true にし、requestAnimationFrame を止め、visibilitychange を出す。
// 前提：SAE を http://localhost:8765/、このリポジトリを 127.0.0.1:8799 で配信。
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'results');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const sae = await c.newPage(); const errs = [];
  sae.on('pageerror', e => errs.push('SAE ' + e.message));
  await sae.addInitScript(() => { try { localStorage.setItem('ae-rights', 'nosa'); } catch (e) { } });
  await sae.goto('http://localhost:8765/index.html'); await sae.waitForTimeout(2000);
  await sae.evaluate(() => { const g = document.getElementById('firstGuide'); if (g) g.hidden = true; });
  const R = {};
  try {
    await sae.evaluate(() => document.getElementById('axiomVisionReel').scrollIntoView());
    const popP = c.waitForEvent('page', { timeout: 15000 }); await sae.click('#axiomVisionReel'); const vis = await popP; vis.on('pageerror', e => errs.push('VIS ' + e.message));
    await vis.addInitScript(() => { });
    await vis.waitForFunction(() => window.axiomLinkInput && axiomLinkInput.stats().live, null, { timeout: 30000 });
    console.error('live'); await vis.waitForTimeout(3000);
    await vis.selectOption('#length', '15'); await vis.click('#rec'); await vis.waitForTimeout(2500);
    // 隠す
    R.before = await vis.evaluate(() => {
      window.__raf = window.requestAnimationFrame; window.__q = [];
      window.requestAnimationFrame = f => { window.__q.push(f); return 0; };
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
      return { frames: matter18.stats().frames, rec: !!rec };
    });
    console.error('hidden', JSON.stringify(R.before)); await vis.waitForTimeout(4000);
    R.hidden = await vis.evaluate(() => ({ rec: !!rec, bg: axvBackground.stats(), frames: matter18.stats().frames }));
    // 戻す
    await vis.evaluate(() => {
      delete document.hidden; delete document.visibilityState; window.requestAnimationFrame = window.__raf;
      document.dispatchEvent(new Event('visibilitychange')); const q = window.__q.splice(0); for (const f of q) requestAnimationFrame(f);
    });
    await vis.waitForTimeout(2500);
    R.back = await vis.evaluate(() => ({ rec: !!rec, bg: axvBackground.stats(), frames: matter18.stats().frames }));
    console.error('back', JSON.stringify(R.back)); await vis.evaluate(() => { const s = document.getElementById('stoprec'); if (!s.disabled) s.click(); }); // 15 秒に達して終わりのカードに入っていれば押せない
    await vis.waitForFunction(() => !document.getElementById('clipout').hidden, null, { timeout: 30000 });
    R.clip = await vis.evaluate(async () => {
      const buf = await (await fetch(document.getElementById('cliplink').href)).arrayBuffer();
      let audio; try { const ab = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(buf.slice(0)); const d = ab.getChannelData(0); let s = 0; for (const x of d) s += x * x; audio = { duration: ab.duration, rms: Math.sqrt(s / d.length) }; } catch (e) { audio = { error: String(e) }; }
      return { bytes: buf.byteLength, info: axiomLinkReel.info(), audio };
    });
  } catch (e) { R.failure = String(e); }
  R.errors = errs;
  const hf = R.hidden && R.before ? R.hidden.frames - R.before.frames : 0;
  R.hiddenFrames = hf;
  R.pass = !!(R.hidden && R.hidden.rec && R.hidden.bg.running && hf >= 5 && R.back && R.back.rec && !R.back.bg.running && R.back.frames > R.hidden.frames && R.clip && R.clip.audio.duration > 7 && !errs.length);
  fs.writeFileSync(path.join(OUT, 'background_rec_e2e.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'BACKGROUND REC PASS' : 'BACKGROUND REC FAIL');
  await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
