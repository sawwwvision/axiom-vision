// FLASH GUARD の試験：描画キャンバスを強制的に白黒で点滅させ、画面に出る結果（MOTION SOFTEN の重ね）の
// 点滅回数／秒と明暗の振幅を、ガードと独立の数え方で測る。通常の映像での誤作動（作動回数）も測る。
// 実行：node tests/flash_guard.cjs  （CPU 描画。AV_URL で場所を変えられる）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const URL = process.env.AV_URL || 'http://127.0.0.1:8799/index.html';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--disable-webgl'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(URL); await p.waitForFunction(() => window.axiomFlashGuard);
  const R = { errors: errs };
  // 通常の映像（DEMO・Director）で 12 秒：ガードが作動した回数（誤作動の目安）
  await p.waitForTimeout(12000); R.normalContent = await p.evaluate(() => axiomVision.flashGuard());
  const strobe = (hz, guard, soften) => p.evaluate(async ([hz, guard, soften]) => {
    axiomWorld.freeze(true); axiomFlashGuard.on = guard; axiomFlashGuard.reset();
    if (comfortOn17 !== soften) comfortButton17.click();
    const out = document.createElement('canvas'); out.width = 16; out.height = 9; const oq = out.getContext('2d', { willReadFrequently: true });
    const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
    const series = []; const t0 = performance.now(); let last = t0;
    while (performance.now() - t0 < 4000) {
      await new Promise(r => requestAnimationFrame(r)); const now = performance.now(); const dt = (now - last) / 1000; last = now;
      const white = Math.floor((now - t0) / 1000 * hz * 2) % 2 === 0; cc.fillStyle = white ? '#fff' : '#000'; cc.fillRect(0, 0, cpu.width, cpu.height);
      comfortStep17(dt);
      const shown = (comfortOn17 || axiomFlashGuard.engaged) ? comfort17 : cpu; oq.drawImage(shown, 0, 0, 16, 9);
      const d = oq.getImageData(0, 0, 16, 9).data; let L = 0; for (let i = 0; i < d.length; i += 4) L += .2126 * lin(d[i]) + .7152 * lin(d[i + 1]) + .0722 * lin(d[i + 2]);
      series.push([now - t0, L / (d.length / 4)]);
    }
    // 独立の数え方：相対輝度 0.1 以上・暗い側 < 0.8 の向きが逆の変化＝遷移、2 遷移＝1 点滅（最初の 1 秒は除く）
    let ext = series[0][1], dir = 0; const ev = [];
    for (const [t, L] of series) { const dl = L - ext; if (Math.abs(dl) >= .1 && Math.min(L, ext) < .8) { const s = Math.sign(dl); if (s !== dir) ev.push(t); dir = s; ext = L; } else if ((dir > 0 && L > ext) || (dir < 0 && L < ext)) ext = L; }
    let maxFlash = 0; for (const t of ev) if (t >= 1000) maxFlash = Math.max(maxFlash, ev.filter(u => u > t - 1000 && u <= t).length / 2);
    const tail = series.filter(([t]) => t >= 1500).map(x => x[1]); const swing = Math.max(...tail) - Math.min(...tail);
    axiomWorld.freeze(false); return { hz, guard, soften, frames: series.length, flashesPerSecMax: maxFlash, swingAfter1_5s: +swing.toFixed(3), guardStats: axiomFlashGuard.stats() };
  }, [hz, guard, soften]);
  R.strobe = [];
  for (const [hz, guard, soften] of [[10, false, true], [10, true, true], [10, true, false], [4, false, true], [4, true, true], [3, true, true]]) R.strobe.push(await strobe(hz, guard, soften));
  R.pass = R.strobe.filter(x => x.guard).every(x => x.flashesPerSecMax <= 3) && R.strobe.filter(x => !x.guard && x.hz >= 4).some(x => x.flashesPerSecMax > 3) && !errs.length;
  fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'results/flash_guard.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R.strobe.map(({ guardStats, ...x }) => ({ ...x, engages: guardStats.engages })), null, 0).replace(/},/g, '},\n'));
  console.log('normal content:', JSON.stringify(R.normalContent)); console.log(R.pass ? 'FLASH PASS' : 'FLASH FAIL'); await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
