// 音と映像の同期の計測（AV SYNC）。既知の打楽器クリックを流し、解析値が反応するまでの時間を測る。
// 実行：node tests/av_sync.cjs [label] [gain]   （AXIOM VISION を http://127.0.0.1:8799/ で配信）
// 1) 解析の遅延：描画ループを止め（worldFrozen）、8 ms ごとに解析だけを回す（フレームレートに左右されない値）
//    キック = 60 Hz 付近の減衰サイン、スネア = 2・4 拍の雑音、ハット = 8 分の高域雑音、背景に和音のパッド（120 BPM）
//    遅延 = 音の立ち上がり（AudioContext の時刻）→ 特徴量がしきい値を超えた時刻。誤検出 = 打撃の無い所での反応。
// 2) 画面の反応：実際に描画し（内部解像度 0.3 倍でフレームレートを確保）、32×32 の縮小画像の変化量と明るさを
//    「キック直後 100 ms」と「キックから離れた所（−50〜+300 ms の外）」で比べる（動きの強さ・拍との一致）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const OUT = process.env.AV_OUT || path.join(__dirname, 'results'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.AV_URL || 'http://127.0.0.1:8799/index.html';
const label = process.argv[2] || 'current', GAIN = +(process.argv[3] || 1);
const BPM = 120, BEAT = 60 / BPM, SECONDS = 16, LEAD = 1.0;
function stats(a) { if (!a.length) return { n: 0 }; const s = [...a].sort((x, y) => x - y), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { n: a.length, p50: +q(.5).toFixed(1), p95: +q(.95).toFixed(1), max: +s[s.length - 1].toFixed(1) }; }
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 960, height: 600 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await page.waitForTimeout(2500);
  // 打楽器の譜面を作って流す（ページ内）
  const setup = async (render) => page.evaluate(async ({ BPM, SECONDS, LEAD, GAIN, render }) => {
    const ctx = audioCtx(); await ctx.resume(); const sr = ctx.sampleRate, beat = 60 / BPM, len = Math.ceil((SECONDS + LEAD + 1) * sr);
    const buf = ctx.createBuffer(2, len, sr), L = buf.getChannelData(0), R = buf.getChannelData(1); let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
    const hits = []; let hp = 0;
    for (let i = 0; i < len; i++) { const t = i / sr; const pad = .05 * (Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 277.2 * t) + Math.sin(2 * Math.PI * 329.6 * t)) * (.8 + .2 * Math.sin(t * 1.3)); L[i] = R[i] = pad; }
    const add = (t0, fn, dur) => { const a = Math.floor(t0 * sr), n = Math.floor(dur * sr); for (let j = 0; j < n && a + j < len; j++) { const v = fn(j / sr); L[a + j] += v; R[a + j] += v; } };
    for (let k = 0; k * beat < SECONDS; k++) {
      const t = LEAD + k * beat; let ph = 0;
      add(t, x => { ph += 2 * Math.PI * (50 + 110 * Math.exp(-x * 30)) / sr; return .9 * Math.sin(ph) * Math.exp(-x * 9); }, .35); hits.push({ t, kind: 'kick' });
      if (k % 2 === 1) { add(t, x => (.55 * rnd() + .3 * Math.sin(2 * Math.PI * 190 * x)) * Math.exp(-x * 22), .2); hits.push({ t, kind: 'snare' }); }
      const th = t + beat / 2; add(th, x => { const v = rnd(); const o = v - hp; hp = v; return .35 * o * Math.exp(-x * 90); }, .05); hits.push({ t: th, kind: 'hat' });
    }
    for (let i = 0; i < len; i++) { L[i] *= GAIN; R[i] *= GAIN; }
    selectedClip = null; sourceVersion++; detach(); const node = ctx.createBufferSource(); node.buffer = buf; attach(node, true, false); source = 'FILE';
    window.__av = { log: [], hits, t0: 0, node };
    const sample = () => { const v = { t: ctx.currentTime - window.__av.t0, onset, lo, mi, hi, energy }; if (window.axiomPulse) Object.assign(v, axiomPulse.probe()); window.__av.log.push(v); };
    if (!render) { worldFrozen = true; let lastT = performance.now(); window.__av.timer = setInterval(() => { const now = performance.now(), dt = Math.min(.1, (now - lastT) / 1000); lastT = now; audio(dt); updateTimbre16(dt); musicIntel(dt); if (window.axiomPulse) axiomPulse.step(dt); sample(); }, 8); }
    else { if (perf18.quality) q18.click(); if (gpu) gpuScale(.3); const c2 = document.createElement('canvas'); c2.width = c2.height = 32; const x2 = c2.getContext('2d', { willReadFrequently: true }); let prevL = null; window.__av.vis = [];
      const tick = () => { if (!window.__av.running) return; requestAnimationFrame(tick); const src = (typeof comfort17 !== 'undefined' && comfort17.style.display !== 'none') ? comfort17 : (gpu ? c : cpu); x2.drawImage(src, 0, 0, 32, 32); const d = x2.getImageData(0, 0, 32, 32).data; const Lm = new Float32Array(1024); let diff = 0, mean = 0; for (let i = 0; i < 1024; i++) { Lm[i] = (.2126 * d[4 * i] + .7152 * d[4 * i + 1] + .0722 * d[4 * i + 2]) / 255; mean += Lm[i] / 1024; if (prevL) diff += Math.abs(Lm[i] - prevL[i]) / 1024; } prevL = Lm; window.__av.vis.push({ t: ctx.currentTime - window.__av.t0, diff, mean }); sample(); };
      window.__av.running = true; requestAnimationFrame(tick); }
    window.__av.t0 = ctx.currentTime + .05; node.start(window.__av.t0); return { sr, outputLatency: ctx.outputLatency || 0, baseLatency: ctx.baseLatency || 0 };
  }, { BPM, SECONDS, LEAD, GAIN, render });
  const R = { label, gain: GAIN, url: URL, bpm: BPM };
  // ---- 1) 解析の遅延
  R.audio = await setup(false); await page.waitForTimeout((SECONDS + LEAD + .5) * 1000);
  let d = await page.evaluate(() => { clearInterval(__av.timer); worldFrozen = false; const o = { log: __av.log, hits: __av.hits }; __av.node.stop(); return o; });
  const feats = { onset: .3, kick: .5, snare: .5, hat: .5, beatPulse: .5 };
  const out = {};
  for (const [key, th] of Object.entries(feats)) {
    if (!d.log.some(v => key in v)) continue;
    const kinds = key === 'onset' || key === 'beatPulse' ? ['kick'] : [key];
    const lat = [], miss = []; let hitsN = 0;
    for (const h of d.hits.filter(h => kinds.includes(h.kind))) { hitsN++; const w = d.log.filter(v => v.t >= h.t - .06 && v.t <= h.t + .2); const prior = d.log.filter(v => v.t >= h.t - .1 && v.t < h.t - .06); const armed = !prior.length || prior.every(v => v[key] < th); const first = w.find(v => v[key] >= th); if (first && armed) lat.push((first.t - h.t) * 1000); else miss.push(h.t); }
    // 誤検出：どの打撃からも 0.2 秒以上離れた所で立ち上がった回数
    let fa = 0, above = false; const own = d.hits.filter(h => kinds.includes(h.kind)).map(h => h.t);
    for (const v of d.log) { const on = v[key] >= th; if (on && !above && !own.some(t => v.t >= t - .06 && v.t <= t + .25)) fa++; above = on; }
    out[key] = { threshold: th, hits: hitsN, detected: lat.length, latencyMs: stats(lat), falseTriggers: fa };
  }
  // エンベロープ（lo、kickEnv）が各キックのピークの 50% / 90% に届くまで
  for (const key of ['lo', 'kickEnv', 'energy', 'energyEnv']) {
    if (!d.log.some(v => key in v)) continue; const l50 = [], l90 = [], fall = [];
    for (const h of d.hits.filter(h => h.kind === 'kick')) { const w = d.log.filter(v => v.t >= h.t - .03 && v.t <= h.t + .45); if (w.length < 5) continue; const base = w[0][key], pk = Math.max(...w.map(v => v[key])), ip = w.findIndex(v => v[key] === pk); if (pk - base < 1e-4) continue;
      const f50 = w.find(v => v[key] >= base + .5 * (pk - base)), f90 = w.find(v => v[key] >= base + .9 * (pk - base)); l50.push((f50.t - h.t) * 1000); l90.push((f90.t - h.t) * 1000); fall.push((pk - Math.min(...w.slice(ip).map(v => v[key]))) / Math.max(1e-6, pk)); }
    out[key + '_rise'] = { to50Ms: stats(l50), to90Ms: stats(l90), modulationDepth: +(fall.reduce((a, b) => a + b, 0) / Math.max(1, fall.length)).toFixed(3) };
  }
  R.analysis = out;
  // ---- 2) 画面の反応（実描画）
  await page.waitForTimeout(500); await setup(true); await page.waitForTimeout((SECONDS + LEAD + .5) * 1000);
  d = await page.evaluate(() => { __av.running = false; __av.node.stop(); return { vis: __av.vis, hits: __av.hits }; });
  const kicks = d.hits.filter(h => h.kind === 'kick').map(h => h.t);
  const on = [], off = [], lOn = [], lOff = []; for (const v of d.vis) { if (v.t < 1) continue; const near = kicks.some(t => v.t >= t && v.t <= t + .1), far = !kicks.some(t => v.t >= t - .05 && v.t <= t + .3); if (near) { on.push(v.diff); lOn.push(v.mean) } else if (far) { off.push(v.diff); lOff.push(v.mean) } }
  const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const fpsVis = d.vis.length / Math.max(1e-3, d.vis[d.vis.length - 1].t - d.vis[0].t);
  R.visual = { fps: +fpsVis.toFixed(1), frames: d.vis.length, changeOnKick: +mean(on).toFixed(4), changeElsewhere: +mean(off).toFixed(4), kickContrast: +(mean(on) / Math.max(1e-6, mean(off))).toFixed(2), kickLumaLift: +(mean(lOn) / Math.max(1e-6, mean(lOff))).toFixed(2), meanLuma: +mean(d.vis.map(v => v.mean)).toFixed(3) };
  await page.screenshot({ path: path.join(OUT, `av_sync_${label}.png`) });
  R.errors = errs; fs.writeFileSync(path.join(OUT, `av_sync_${label}.json`), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); await b.close();
})();
