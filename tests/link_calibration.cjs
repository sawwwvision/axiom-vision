// 同じ音を (A) 従来の AnalyserNode 経路（AUDIO FILE）と (B) AXIOM LINK の特徴量・スペクトル経路で読み、
// エンジンが使う lo/mi/hi/energy/onset の平均を比べる。LINK_DB_OFFSET の妥当性の確認。
// 2.5：PULSE の入力（live / link）、1 秒あたりのキック検出数（素材は 0.5 秒ごと＝2 回/秒）、推定 BPM（120）も記録。
// 実行：python3 tests/make_fixture.py && node tests/link_calibration.cjs
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const URL = process.env.AV_URL || 'http://127.0.0.1:8799/index.html';
const WAV = path.resolve(__dirname, 'results/tmp/calib.wav');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--disable-webgl'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(URL); await p.waitForFunction(() => window.axiomLinkInput);
  const sample = async (sec) => p.evaluate(async (sec) => { const acc = { lo: 0, mi: 0, hi: 0, energy: 0, onsetMax: 0, n: 0, spec: new Array(8).fill(0), kicks: 0, pk: 0 };
    const t0 = performance.now(); while (performance.now() - t0 < sec * 1000) { await new Promise(r => setTimeout(r, 50)); acc.lo += lo; acc.mi += mi; acc.hi += hi; acc.energy += energy; acc.onsetMax = Math.max(acc.onsetMax, onset); if (window.axiomPulse) { const k = axiomPulse.stats().kick; if (k > acc.pk + .25) acc.kicks++; acc.pk = k; } for (let k = 0; k < 8; k++) acc.spec[k] += spec[[2, 5, 10, 20, 40, 80, 160, 320][k]]; acc.n++; }
    const o = {}; for (const k of ['lo', 'mi', 'hi', 'energy']) o[k] = acc[k] / acc.n; o.onsetMax = acc.onsetMax; o.specBins = acc.spec.map(v => Math.round(v / acc.n)); o.source = source; if (window.axiomPulse) { const s = axiomPulse.stats(); o.pulse = { fps, mode: s.mode, kicksPerSec: +(acc.kicks / sec).toFixed(2), bpm: Math.round(s.bpm), conf: +s.conf.toFixed(2), linkBeat: s.linkBeat }; } return o; }, sec);
  await p.setInputFiles('#upload', WAV); await p.waitForTimeout(1500);
  const A = await sample(5);
  await p.evaluate(async () => { const f = document.getElementById('upload').files[0]; detach(); await linkScript(); linkIn = await AxiomLinkReceiver.createLocalInput({ ctx: audioCtx(), kind: 'file', file: f, monitor: false }); source = 'SAE-CAL'; });
  await p.waitForTimeout(1500);
  const B = await sample(5); B.stats = await p.evaluate(() => { const s = axiomLinkInput.stats(); return { live: s.live, synth: s.synth, pcm: s.pcm, filled: s.filled }; });
  const ratio = {}; for (const k of ['lo', 'mi', 'hi', 'energy']) ratio[k] = +(B[k] / A[k]).toFixed(3);
  const R = { analyser: A, link: B, ratio, errors: errs };
  fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'results/link_calibration.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1)); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
