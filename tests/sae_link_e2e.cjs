// SAE（作業ブランチ axiom-link/v2-hook）→ AXIOM VISION の実ブラウザ試験（別オリジン）
// 前提：SAE を http://localhost:8765/（python3 -m http.server 8765）、
//       このリポジトリを http://127.0.0.1:8799/（python3 -m http.server 8799 --bind 127.0.0.1）で配信
// 実行：node tests/sae_link_e2e.cjs   （PLAYWRIGHT=… CHROME=… で場所を変えられる）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const OUT = process.env.AV_OUT || path.join(__dirname, 'results'); fs.mkdirSync(OUT, { recursive: true });
const SAE = process.env.SAE_URL || 'http://localhost:8765/index.html';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const sae = await c.newPage();
  const errs = []; sae.on('pageerror', e => errs.push('SAE ' + e.message));
  await sae.goto(SAE); await sae.waitForTimeout(1500);
  const R = { btnVisible: await sae.isVisible('#axiomVision') };
  await sae.evaluate(() => { const g = document.getElementById('firstGuide'); if (g) g.hidden = true; });
  await sae.click('#play'); await sae.waitForTimeout(3000);
  // 操作 1：SAE の「◎ 映像」→ AXIOM VISION が開き、自動で SAE を音源にする
  const popP = c.waitForEvent('page'); const t0 = Date.now(); await sae.click('#axiomVision'); const vis = await popP;
  vis.on('pageerror', e => errs.push('VIS ' + e.message));
  await vis.waitForFunction(() => window.axiomLinkInput && window.axiomLinkInput.stats().live, null, { timeout: 20000 });
  R.connectToLiveMs = Date.now() - t0; R.visionUrl = vis.url();
  // AV_AUTOQ=0 で AUTO QUALITY を切り、出力解像度のまま描く（比較用）
  R.autoQuality = process.env.AV_AUTOQ !== '0';
  if (!R.autoQuality) await vis.evaluate(() => { if (perf18.quality) q18.click(); if (typeof gpuScale === 'function') gpuScale(1); });
  await vis.waitForTimeout(6000); await vis.evaluate(() => { const d = axiomLinkInput.input.r; d.latency.reset ? d.latency.reset() : null; });
  const frames0 = await vis.evaluate(() => matter18.stats().frames);
  await vis.waitForTimeout(8000);
  const snap = () => vis.evaluate(() => { const s = axiomLinkInput.stats(); const i = axiomLinkInput.input; const f = i.features(); const d = s.diagnostics;
    return { source, live: s.live, synth: s.synth, filled: s.filled, pcmFrames: s.pcm, synthFrames: s.synth, state: s.state, ui: document.getElementById('linkstate').textContent, help: document.getElementById('linkhelp').textContent, credit: document.getElementById('linkcredit').textContent,
      features: { rms: f && f.rms, centroidHz: f && f.centroidHz, sampleRate: f && f.sampleRate }, engine: { lo, mi, hi, energy, onset }, specMax: Math.max(...spec), frames: matter18.stats().frames, fps, gpuScale: matter18.stats().gpuScale, internal: matter18.stats().internal, gpu: axiomVision.gpu().active,
      latencyMs: d && d.latencyMs, jitterMs: d && d.jitterMs, counters: d && d.counters, rejected: d && d.rejected, permissions: d && d.permissions, app: i.metadata && i.metadata.app, channels: i.metadata && i.metadata.channels }; });
  R.playing = await snap(); R.playing.framesDuring8s = R.playing.frames - frames0;
  await vis.screenshot({ path: OUT + '/vision_sae_playing.png' });
  // 個別チャンネル（環境音）
  await vis.selectOption('#linkch', '2'); await vis.waitForTimeout(2000);
  R.channelField = await vis.evaluate(() => ({ ui: document.getElementById('linkstate').textContent, energy, f: axiomLinkInput.input.features(2) && axiomLinkInput.input.features(2).rms }));
  await vis.selectOption('#linkch', '65535');
  // SAE を止める → 自律生成へ（描画は止めない）
  await sae.click('#play'); await vis.waitForTimeout(5000);
  const f1 = await vis.evaluate(() => matter18.stats().frames); await vis.waitForTimeout(2000);
  R.stopped = await snap(); R.stopped.framesDuring2s = R.stopped.frames - f1;
  // 再生 → 復帰
  await sae.click('#play'); await vis.waitForTimeout(5000); R.resumed = await snap();
  // SAE を閉じる → 未接続の案内、描画は継続
  await sae.close(); await vis.waitForTimeout(6000);
  const f2 = await vis.evaluate(() => matter18.stats().frames); await vis.waitForTimeout(2000);
  R.closed = await snap(); R.closed.framesDuring2s = R.closed.frames - f2;
  await vis.screenshot({ path: OUT + '/vision_sae_closed.png' });
  R.errors = errs;
  const ok = R.btnVisible && R.playing.live && R.playing.features.rms > 0 && R.playing.energy !== 0 && R.playing.engine.energy > 0 && R.playing.specMax > 0
    && !R.stopped.live && R.stopped.framesDuring2s > 0 && R.resumed.live && !R.closed.live && R.closed.framesDuring2s > 0 && !errs.length;
  R.pass = ok;
  fs.writeFileSync(OUT + '/sae_link_e2e' + (R.autoQuality ? '' : '_autoq_off') + '.json', JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1)); console.log(ok ? 'E2E PASS' : 'E2E FAIL');
  await b.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
