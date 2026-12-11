// 打撃に対する画面の反応（決定的）：オフライン書き出し（axiomOffline、リールと同じ経路）で 30 fps・120 BPM のキックを与え、
// PULSE オフ（2.4 相当）とオン（2.5）で同じ場面を描いて比べる。フレームレートに左右されない。
// 指標：kickDiff = キックのフレームの画面変化 ÷ キックから離れたフレームの画面変化、motion = 全体の平均変化量、
//       lumaLift = キックのフレームの明るさ ÷ 離れたフレームの明るさ、kickCoverage = キックのフレームで明るさが 1% 以上変わった画面の割合（全体が反応しているか）。
//       設定：off（2.4 相当）／ pulse（m10）／ pulse+lumen（m13、光と色・全体反応）。各エンジンで測る。
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const OUT = process.env.AV_OUT || path.join(__dirname, 'results'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.AV_URL || 'http://127.0.0.1:8799/index.html';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 960, height: 600 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await page.waitForTimeout(2500);
  const run = (engine, on, lumen) => page.evaluate(({ engine, on, lumen }) => {
    const fps = 30, n = 90, beat = 15, P = window.axiomPulse ? axiomPulse.params : null; const was = P ? P.on : null; if (P) P.on = on; const LP = window.axiomLumen ? axiomLumen.params : null; const wasL = LP ? LP.on : null; if (LP) LP.on = lumen;
    axiomOffline.init({ engines: [engine, engine], duration: n / fps, palette: 1, seed: 11, camera: 0 }, 320, 180, fps);
    const c2 = document.createElement('canvas'); c2.width = c2.height = 32; const x2 = c2.getContext('2d', { willReadFrequently: true }); let prev = null; const rows = [];
    const wave = new Float32Array(2048), right = new Float32Array(2048);
    for (let i = 0; i < n; i++) { const k = i % beat, kick = Math.exp(-k / 2.5), t = i / fps; for (let j = 0; j < 2048; j++) { wave[j] = .3 * kick * Math.sin(j * .02) + .05 * Math.sin(j * .11 + t); right[j] = wave[j] }
      axiomOffline.step(i, { low: .25 + .6 * kick, mid: .2 + .1 * kick, high: .1 + .05 * (k === 7 ? 1 : 0), onset: k === 0 ? .9 : 0, energy: .1 + .3 * kick, wave, right });
      x2.drawImage(offlineCanvas, 0, 0, 32, 32); const d = x2.getImageData(0, 0, 32, 32).data; let L = new Float32Array(1024), mean = 0, diff = 0, cover = 0; for (let p = 0; p < 1024; p++) { L[p] = (.2126 * d[4 * p] + .7152 * d[4 * p + 1] + .0722 * d[4 * p + 2]) / 255; mean += L[p] / 1024; if (prev) { const dd = Math.abs(L[p] - prev[p]); diff += dd / 1024; if (dd > .01) cover += 1 / 1024 } } prev = L; rows.push({ i, k, mean, diff, cover }) }
    axiomOffline.stop(); if (P) P.on = was; if (LP) LP.on = wasL; return rows }, { engine, on, lumen });
  const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const R = { engines: {} }; const has = await page.evaluate(() => !!window.axiomPulse);
  for (const e of [1, 2, 6, 11, 13, 15]) {
    const r = {}; const cfgs = has ? [['off', false, false], ['pulse', true, false], ['pulse+lumen', true, true]] : [['off', false, false]];
    for (const [name, on, lumen] of cfgs) { const rows = (await run(e, on, lumen)).filter(x => x.i >= 15); const kk = rows.filter(x => x.k <= 1), far = rows.filter(x => x.k >= 6 && x.k <= 12);
      r[name] = { motion: +mean(rows.map(x => x.diff)).toFixed(4), kickDiff: +(mean(kk.map(x => x.diff)) / Math.max(1e-6, mean(far.map(x => x.diff)))).toFixed(2), lumaLift: +(mean(kk.map(x => x.mean)) / Math.max(1e-6, mean(far.map(x => x.mean)))).toFixed(2), luma: +mean(rows.map(x => x.mean)).toFixed(3), kickCoverage: +mean(kk.map(x => x.cover)).toFixed(2) } }
    R.engines[e] = r }
  R.errors = errs; const label = process.argv[2] || 'current'; fs.writeFileSync(path.join(OUT, `pulse_offline_${label}.json`), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); await b.close();
})();
