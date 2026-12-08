// SAE → AXIOM VISION：リール（音声つき動画）の録画と、投影用の窓（PROJECTOR）の実ブラウザ試験
// 前提：SAE（axiom-link/v2-hook）を http://localhost:8765/、このリポジトリを 127.0.0.1:8799 で配信
// ケース A：SAE で書き出し権限あり（試験では window.exportAllowedNow を true に差し替え）→ 音声つき
// ケース B：権限なし（無料）→ 映像だけ
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'results');
async function run(b, allowed) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const sae = await c.newPage(); const errs = [];
  sae.on('pageerror', e => errs.push('SAE ' + e.message));
  await sae.goto('http://localhost:8765/index.html'); await sae.waitForTimeout(1500);
  if (allowed) await sae.evaluate(() => { window.exportAllowedNow = () => true; });
  await sae.evaluate(() => { const g = document.getElementById('firstGuide'); if (g) g.hidden = true; });
  await sae.click('#play'); await sae.waitForTimeout(2500);
  const popP = c.waitForEvent('page'); await sae.click('#axiomVision'); const vis = await popP; vis.on('pageerror', e => errs.push('VIS ' + e.message));
  await vis.waitForFunction(() => window.axiomLinkInput && axiomLinkInput.stats().live, null, { timeout: 20000 });
  await vis.waitForTimeout(3000);
  const R = { allowed, pcmReady: await vis.evaluate(() => axiomLinkReel.allowed()), permissions: await vis.evaluate(() => axiomLinkInput.input.diagnostics().permissions) };
  await vis.selectOption('#format', 'wide'); await vis.selectOption('#length', '15');
  await vis.click('#rec'); await vis.waitForTimeout(6000); await vis.click('#stoprec');
  await vis.waitForFunction(() => !document.getElementById('clipout').hidden, null, { timeout: 30000 });
  R.reel = await vis.evaluate(async () => {
    const a = document.getElementById('cliplink'), buf = await (await fetch(a.href)).arrayBuffer(), info = axiomLinkReel.info();
    let audio = null; try { const ctx = new OfflineAudioContext(2, 48000, 48000); const ab = await ctx.decodeAudioData(buf.slice(0)); const d = ab.getChannelData(0); let s = 0, nz = 0; for (const x of d) { s += x * x; if (Math.abs(x) > 1e-4) nz++; } audio = { duration: ab.duration, rms: Math.sqrt(s / d.length), nonzeroShare: nz / d.length }; } catch (e) { audio = { error: String(e.message || e) }; }
    const u8 = new Uint8Array(buf); let bin = ''; for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return { b64: btoa(bin), name: a.download, bytes: buf.byteLength, status: document.getElementById('recstatus').textContent, info, audio };
  });
  fs.mkdirSync(path.join(OUT, 'tmp'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'tmp', allowed ? 'reel_with_audio.webm' : 'reel_video_only.webm'), Buffer.from(R.reel.b64, 'base64')); delete R.reel.b64;
  // 投影用の窓
  const projP = c.waitForEvent('page'); await vis.click('#projector'); const proj = await projP; await proj.waitForTimeout(3000);
  R.projector = { ...(await vis.evaluate(() => axiomProjector.stats())), video: await proj.evaluate(() => { const v = document.querySelector('video'); return v ? { w: v.videoWidth, h: v.videoHeight, paused: v.paused, t: v.currentTime } : null; }) };
  if (allowed) { await proj.screenshot({ path: path.join(OUT, 'projector_window.png') }); }
  await proj.close(); await vis.waitForTimeout(800); R.projectorAfterClose = await vis.evaluate(() => axiomProjector.stats().open);
  R.errors = errs; await c.close(); return R;
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const A = await run(b, true), B = await run(b, false);
  const okA = A.pcmReady && A.reel.info.mode === 'audio' && A.reel.audio && A.reel.audio.rms > 1e-4 && A.reel.audio.duration > 3 && A.projector.video && A.projector.video.w > 0 && !A.projectorAfterClose && !A.errors.length;
  const okB = !B.pcmReady && B.reel.info.mode === 'video-only' && B.reel.bytes > 10000 && !(B.reel.audio && B.reel.audio.rms > 1e-4) && !B.errors.length;
  const R = { withExportRight: A, free: B, pass: okA && okB };
  fs.writeFileSync(path.join(OUT, 'sae_reel_projector_e2e.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'REEL/PROJECTOR PASS' : 'REEL/PROJECTOR FAIL');
  await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
