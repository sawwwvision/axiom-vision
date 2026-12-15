// ライブ録画（MediaRecorder）の短い試験：AUDIO FILE を音源に 4 秒録って止め、動画ができるか・FLASH GUARD の状態を見る
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', ...(process.env.AV_CPU ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(process.env.AV_URL || 'http://127.0.0.1:8799/index.html'); await p.waitForFunction(() => window.axiomVision);
  await p.setInputFiles('#upload', path.join(__dirname, 'results/tmp/calib.wav'));
  await p.waitForFunction(() => source==='FILE' && Number.isFinite($('player').duration));
  // Measure inside the page. Under SwiftShader the two Playwright clicks can take
  // longer than the entire 8-second fixture, leaving STOP disabled by auto-stop.
  await p.evaluate(() => {
    window.testCapture = new Promise((resolve,reject) => {
      const stop = $('stoprec');
      const timeout = setTimeout(() => reject(Error('Recorder did not start: '+$('recstatus').textContent)),15000);
      const observer = new MutationObserver(() => {
        if(stop.disabled) return;
        observer.disconnect();
        clearTimeout(timeout);
        setTimeout(() => {
          const during = {internal:matter18.stats().internal,status:$('recstatus').textContent,guard:axiomVision.flashGuard()};
          if(stop.disabled) return reject(Error('Recorder stopped early: '+during.status));
          stop.click();
          resolve(during)
        },4000)
      });
      observer.observe(stop,{attributes:true,attributeFilter:['disabled']})
    })
  });
  await p.click('#avRec');
  const during = await p.evaluate(() => window.testCapture);
  await p.waitForFunction(() => !document.getElementById('clipout').hidden, null, { timeout: 20000 });
  const R = await p.evaluate(async () => { const v = document.getElementById('clipvideo'); const a = document.getElementById('cliplink'); const blob = await (await fetch(a.href)).blob(); await new Promise(r => { if (v.readyState >= 1) r(); else v.onloadedmetadata = r; });
    return { name: a.download, bytes: blob.size, type: blob.type, w: v.videoWidth, h: v.videoHeight, duration: v.duration }; });
  Object.assign(R, { during, errors: errs, pass: R.bytes > 10000 && R.w > 0 && !errs.length });
  fs.writeFileSync(process.env.AV_REPORT || path.join(__dirname, 'results/record_smoke.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); await b.close(); process.exit(R.pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
