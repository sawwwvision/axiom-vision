// 23 エンジンの見本画像（assets/forms/NN.jpg、240×135）を GPU 描画（SwiftShader）から作る。
// 実行：python3 -m http.server 8799 --bind 127.0.0.1 & node tools/make_form_thumbs.cjs（一部だけ：ONLY=14,23 node …）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); await p.goto(process.env.AV_URL || 'http://127.0.0.1:8799/index.html');
  await p.waitForFunction(() => window.axiomVision);
  await p.evaluate(() => { const f = document.getElementById('format'); f.value = 'wide'; f.dispatchEvent(new Event('change')); if (window.axiom.getState().auto) document.getElementById('auto').click(); if (perf18.quality) q18.click(); gpuScale(1); });
  const n = await p.evaluate(() => document.getElementById('a').options.length); const out = path.join(__dirname, '..', 'assets', 'forms'); fs.mkdirSync(out, { recursive: true });
  const only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
  for (let i = 0; i < n; i++) {
    if (only && !only.includes(i)) continue;
    await p.evaluate(i => { for (const id of ['a', 'b']) { const e = document.getElementById(id); e.value = i; e.dispatchEvent(new Event('input')); } const m = document.getElementById('mix'); m.value = 0; m.dispatchEvent(new Event('input')); }, i);
    await p.waitForTimeout(4000);
    const url = await p.evaluate(() => { const src = document.getElementById('gl') || document.getElementById('cpu'); const t = document.createElement('canvas'); t.width = 240; t.height = 135; const x = t.getContext('2d'); x.filter = 'brightness(1.35) contrast(1.1)'; x.drawImage(src, 0, 0, 240, 135); return t.toDataURL('image/jpeg', .82); });
    fs.writeFileSync(path.join(out, String(i).padStart(2, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('thumbs', n); await b.close();
})();
