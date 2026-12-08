// saww sound archeology（公開ビルド・未改変）に AXIOM LINK の Source Adapter（axiom-link リポジトリの adapters/sound-archeology-hook.js、
// 接続先だけ AXIOM VISION に置き換え）を外から差し込み、AXIOM VISION で受ける試験。
// 前提：sound-archeology の index.html と axiom-link-sender.js を http://localhost:8766/ で、このリポジトリを 127.0.0.1:8799 で配信
// 実行：ADAPTER=…/sound-archeology-hook.js node tests/archeology_link_e2e.cjs
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const fs = require('fs'), path = require('path');
const ADAPTER = process.env.ADAPTER;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--disable-webgl'] });
  const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('ARC ' + e.message));
  await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2000);
  const code = fs.readFileSync(ADAPTER, 'utf8');
  await p.addScriptTag({ content: code });
  const R = { hookPresent: await p.evaluate(() => !!window.sawwAxiomLink), globals: await p.evaluate(() => ({ audio: typeof audio, ctxAudio: typeof ctxAudio, liveRack: typeof liveRack, rebuildLiveRack: typeof rebuildLiveRack })) };
  await p.evaluate(() => { const b = document.getElementById('playCurrent') || document.getElementById('openingPlay') || document.querySelector('[data-action=play],button#play'); b && b.click(); }); await p.waitForTimeout(4000);
  try {
    const popP = c.waitForEvent('page', { timeout: 10000 }); await p.evaluate(() => sawwAxiomLink.open()); const vis = await popP; vis.on('pageerror', e => errs.push('VIS ' + e.message));
    await vis.waitForFunction(() => window.axiomLinkInput && axiomLinkInput.input && axiomLinkInput.input.metadata, null, { timeout: 20000 });
    await vis.waitForTimeout(6000);
    R.vision = await vis.evaluate(() => { const i = axiomLinkInput.input, f = i.features(); return { state: i.state, live: axiomLinkInput.stats().live, ui: document.getElementById('linkstate').textContent, help: document.getElementById('linkhelp').textContent, app: i.metadata.app, rms: f && f.rms, frames: i.r.counters.frames, transport: (i.sourceState || {}).transport, engine: { lo, mi, hi, energy } }; });
    await vis.screenshot({ path: path.join(__dirname, 'results/vision_archeology.png') });
    // リール：sound archeology の音つき（本体の音声書き出しと同じ方針で許可される）
    await vis.selectOption('#length', '15'); await vis.click('#rec'); await vis.waitForTimeout(5000); await vis.click('#stoprec');
    await vis.waitForFunction(() => !document.getElementById('clipout').hidden, null, { timeout: 30000 });
    R.reel = await vis.evaluate(async () => { const buf = await (await fetch(document.getElementById('cliplink').href)).arrayBuffer(); let audio; try { const ab = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(buf.slice(0)); const d = ab.getChannelData(0); let s = 0; for (const x of d) s += x * x; audio = { duration: ab.duration, rms: Math.sqrt(s / d.length) }; } catch (e) { audio = { error: String(e) }; }
      return { bytes: buf.byteLength, info: axiomLinkReel.info(), audio, status: document.getElementById('recstatus').textContent }; });
  } catch (e) { R.failure = String(e); }
  R.errors = errs; R.pass = !!(R.vision && R.vision.app === 'saww-sound-archeology' && R.vision.state === 'CONNECTED' && R.reel && R.reel.info.mode === 'audio' && R.reel.audio.rms > 1e-4 && !errs.length);
  fs.writeFileSync(path.join(__dirname, 'results/archeology_link_e2e.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'ARCHEOLOGY PASS' : 'ARCHEOLOGY FAIL');
  await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
