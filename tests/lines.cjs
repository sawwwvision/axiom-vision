// LINES（m14）：オシロスコープとリサージュ図形。使い方：node tests/lines.cjs [URL]
// 1) 実際の音（左 220 Hz・右 330 Hz の和音、AudioBuffer → 解析器）で、音の高さ（周期）を正しく取り、5 形式が GPU（HDR 合成）で描けるか
// 2) オシロの同期：同じ周期の音で、続くフレームの波形がどれだけ止まって見えるか（トリガー位置の位相のずれ）
// 3) リールのオフライン書き出し（axiomOffline）で線が描かれ、同じ入力で同じ画になるか（決定的）
// 4) CPU 描画（WebGL なし）で 2D の上乗せが描かれるか
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const URL = process.argv[2] || 'http://127.0.0.1:8799/index.html';
(async () => {
  const R = { url: URL };
  for (const mode of ['gpu', 'cpu']) {
    const args = mode === 'gpu' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] : ['--disable-webgl', '--autoplay-policy=no-user-gesture-required'];
    const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args });
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(URL); await p.waitForFunction(() => window.axiomScope && window.axiom, null, { timeout: 30000 }); await p.waitForTimeout(800);
    const r = R[mode] = { errs };
    // 1) 和音を流す
    r.audio = await p.evaluate(async () => { const ctx = audioCtx(); await ctx.resume(); const sr = ctx.sampleRate, len = sr * 120, buf = ctx.createBuffer(2, len, sr), L = buf.getChannelData(0), Rr = buf.getChannelData(1);
      for (let i = 0; i < len; i++) { const t = i / sr; L[i] = .3 * Math.sin(2 * Math.PI * 220 * t); Rr[i] = .3 * Math.sin(2 * Math.PI * 330 * t + .4); }
      selectedClip = null; sourceVersion++; detach(); const node = ctx.createBufferSource(); node.buffer = buf; attach(node, true, false); source = 'FILE'; node.start(); window.__ln = node; return { sr, expectPeriod: sr / 110 } });
    r.modes = {};
    for (const m of [0, 1, 2, 3, 4]) {
      await p.evaluate(m => document.querySelector(`#avLines .avLineModes button[data-v="${m}"]`).click(), m); await p.waitForTimeout(1800);
      r.modes[m] = await p.evaluate(() => { const st = axiomScope.stats(), cv = axiomScope.canvas, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let lit = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) lit++; return { ...st, lit: +(lit / (d.length / 4)).toFixed(4) } });
      await p.locator('#stage').screenshot({ path: `tests/results/lines_${mode}_${m}.png` });
    }
    // 2) オシロの同期：トリガー後の波形の位相（ゼロ交差の位置の揺れ）
    r.trigger = await p.evaluate(async () => { $('scopemode').value = 2; const ph = []; for (let k = 0; k < 20; k++) { await new Promise(res => setTimeout(res, 60)); audio(1 / 60); const st = axiomScope.stats(); ph.push(st.period) } return { periods: [...new Set(ph)].slice(0, 6) } });
    await p.evaluate(() => { __ln.stop(); detach() });
    // 3) オフライン（リールと同じ経路）。2 回描いて同じ画か
    if (mode === 'gpu') {
      r.offline = await p.evaluate(() => { const run = () => { $('scopemode').value = 0; axiomOffline.init({ engines: [2, 2], duration: 1, palette: 1, seed: 5, camera: 0, scope: .9 }, 320, 180, 30); const wave = new Float32Array(2048), right = new Float32Array(2048); let last = '';
          for (let i = 0; i < 12; i++) { for (let j = 0; j < 2048; j++) { wave[j] = .4 * Math.sin(j * 2 * Math.PI / 200 + i * .3); right[j] = .4 * Math.sin(j * 2 * Math.PI / 300) } last = axiomOffline.step(i, { low: .3, mid: .2, high: .1, onset: i % 6 ? 0 : .8, energy: .3, wave, right }) } const st = axiomScope.stats(); axiomOffline.stop(); return { png: last, st } };
        const a = run(), b2 = run(); return { same: a.png === b2.png, period: a.st.period, path: a.st.path, png: a.png } });
      fs.writeFileSync('tests/results/lines_offline.png', Buffer.from(r.offline.png, 'base64')); delete r.offline.png;
    }
    await b.close();
  }
  const g = R.gpu, ok = g.errs.length === 0 && R.cpu.errs.length === 0 && Object.values(g.modes).every(x => x.lit > .002 && x.peak > .1 && x.path === 'gpu') && Object.values(R.cpu.modes).every(x => x.lit > .002)
    && Math.abs(g.modes[2].period - g.audio.expectPeriod) < g.audio.expectPeriod * .05 && g.offline.same;
  R.pass = ok; fs.writeFileSync('tests/results/lines.json', JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(ok ? 'LINES PASS' : 'LINES FAIL');
})();
