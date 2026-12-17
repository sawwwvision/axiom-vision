// FLOW（m18、m19 で文字化け・猫は外した）：自動の流れに入れる／外す。使い方：node tests/flow.cjs [URL]
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const URL = process.argv[2] || 'http://127.0.0.1:8799/index.html';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(URL); await p.waitForFunction(() => window.axiomFlow && window.axiomFlowUI, null, { timeout: 30000 }); await p.evaluate(() => { localStorage.removeItem('av.flow'); 0 }); await p.reload(); await p.waitForFunction(() => window.axiomFlow && window.axiomFlowUI, null, { timeout: 30000 }); await p.waitForTimeout(800);
  const lum = () => p.evaluate(() => { const t = document.createElement('canvas'); t.width = 64; t.height = 36; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage($('gl'), 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let s = 0; for (let k = 0; k < d.length; k += 4)s += (d[k] * .2126 + d[k + 1] * .7152 + d[k + 2] * .0722) / 255; return +(s / (d.length / 4)).toFixed(3) });
  const R = {};
  R.noFun = await p.evaluate(() => !window.axiomFun && !document.getElementById('avFun') && !document.querySelector('#avFlow [data-cat="fun"]'));
  // フロー：テンプレートを 3 つだけ残すと DIRECTOR はその中からしか選ばない
  R.form = await p.evaluate(() => { const keep = [14, 24, 25]; axiomFlow.setAll('form', names.map((_, i) => i).filter(i => !keep.includes(i)), false); a = 14; const picks = new Set(); for (let i = 0; i < 300; i++) { a = keep[i % 3]; picks.add(choose()) } axiomFlow.setAll('form', [], true); return { picks: [...picks].sort((x, y) => x - y), onlyKept: [...picks].every(j => keep.includes(j)) } });
  // 光の形・配色・つまみ
  R.light = await p.evaluate(() => { axiomFlow.setAll('light', axiomDream.SHAPES.map(s => s.id).filter(x => x !== 'ring' && x !== 'band'), false); const seen = new Set(); for (let i = 0; i < 60; i++) { axiomDream.next(); seen.add(axiomDream.current()) } axiomFlow.setAll('light', [], true); return [...seen] });
  R.mod = await p.evaluate(() => { const ids = axiomMod.targets.map(t => t.id), keep = ids.slice(0, 3); axiomFlow.setAll('mod', ids.filter(x => !keep.includes(x)), false); const seen = new Set(); for (let i = 0; i < 20; i++) { axiomMod.reshuffle(); axiomMod.routes().forEach(r => seen.add(r.t.id)) } axiomFlow.setAll('mod', [], true); return { seen: [...seen], ok: [...seen].every(x => keep.includes(x)) } });
  // UI：ボタンを押すと外れる
  R.ui = await p.evaluate(() => { const bt = document.querySelector('#avFlow .avFlowSec[data-cat="form"] button[data-id="3"]'); bt.click(); const off = !axiomFlow.ok('form', 3) && !bt.classList.contains('on'); bt.click(); return { toggled: off, back: axiomFlow.ok('form', 3) } });
  await p.locator('#avFlow').screenshot({ path: 'tests/results/flow_card.png' });
  R.errors = errs;
  R.pass = !errs.length && R.noFun && R.form.onlyKept && R.light.every(x => x === 'ring' || x === 'band') && R.mod.ok && R.ui.toggled && R.ui.back;
  fs.writeFileSync('tests/results/flow.json', JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'FLOW PASS' : 'FLOW FAIL'); await b.close(); process.exit(R.pass ? 0 : 1);
})();
