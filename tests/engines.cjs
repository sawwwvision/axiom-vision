// Renders each engine alone and records pixel stats + JS errors. Usage: node engines.cjs URL gpu|cpu out.json
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const [url, mode = 'gpu', out = '/tmp/engines.json', shotDir] = process.argv.slice(2);
  const args = mode === 'gpu' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-webgl'];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url); await p.waitForFunction(() => window.axiom && window.matter21, null, { timeout: 20000 });
  await p.evaluate(() => { const f = document.getElementById('format'); f.value = 'wide'; f.dispatchEvent(new Event('change')); if (window.axiom.getState().auto) document.getElementById('auto').click(); });
  const n = await p.evaluate(() => document.getElementById('a').options.length);
  const rows = [];
  for (let i = 0; i < n; i++) {
    const before = errs.length;
    await p.evaluate(i => { for (const id of ['a', 'b']) { const e = document.getElementById(id); e.value = i; e.dispatchEvent(new Event('input')); } const m = document.getElementById('mix'); m.value = 0; m.dispatchEvent(new Event('input')); }, i);
    await p.waitForTimeout(mode === 'gpu' ? 2500 : 1500);
    const st = await p.evaluate(() => {
      const src = document.getElementById('gl') || document.getElementById('cpu');
      const t = document.createElement('canvas'); t.width = 64; t.height = 36; const x = t.getContext('2d'); x.drawImage(src, 0, 0, 64, 36);
      const d = x.getImageData(0, 0, 64, 36).data; let s = 0, s2 = 0, nan = 0; const n = d.length / 4;
      for (let k = 0; k < d.length; k += 4) { const L = (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255; s += L; s2 += L * L; }
      const st = window.axiom.getState(); return { name: document.getElementById('a').options[st.a].text, a: st.a, mean: s / n, sd: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)), fps: st.fps };
    });
    st.newErrors = errs.slice(before); rows.push(st);
    if (shotDir) { const bb = await p.locator('#stage').boundingBox(); await p.screenshot({ path: `${shotDir}/engine_${String(i).padStart(2, '0')}.png`, clip: bb, timeout: 60000 }); }
  }
  const res = { mode, engines: n, diag: await p.evaluate(() => window.matter21.diagnostics()), rows, errors: errs };
  require('fs').writeFileSync(out, JSON.stringify(res, null, 1));
  console.log(rows.map(r => `${String(r.a).padStart(2)} ${r.name.padEnd(36)} mean=${r.mean.toFixed(3)} sd=${r.sd.toFixed(3)} err=${r.newErrors.length}`).join('\n'), '\nerrors:', errs.length, 'diag:', JSON.stringify(res.diag));
  await b.close();
})();
