// ライブ録画（MediaRecorder）の短い試験：AUDIO FILE を音源に 4 秒録って止め、動画ができるか・FLASH GUARD の状態を見る
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(process.env.AV_URL || 'http://127.0.0.1:8799/index.html'); await p.waitForFunction(() => window.axiomVision);
  await p.setInputFiles('#upload', path.join(__dirname, 'results/tmp/calib.wav')); await p.waitForTimeout(1500);
  await p.click('#rec'); await p.waitForTimeout(4500); const during = await p.evaluate(() => ({ internal: matter18.stats().internal, status: document.getElementById('recstatus').textContent }));
  await p.click('#stoprec'); await p.waitForFunction(() => !document.getElementById('clipout').hidden, null, { timeout: 20000 });
  const R = await p.evaluate(async () => { const v = document.getElementById('clipvideo'); const a = document.getElementById('cliplink'); const blob = await (await fetch(a.href)).blob(); await new Promise(r => { if (v.readyState >= 1) r(); else v.onloadedmetadata = r; });
    return { name: a.download, bytes: blob.size, type: blob.type, w: v.videoWidth, h: v.videoHeight, duration: v.duration }; });
  Object.assign(R, { during, errors: errs, pass: R.bytes > 10000 && R.w > 0 && !errs.length });
  fs.writeFileSync(path.join(__dirname, 'results/record_smoke.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
