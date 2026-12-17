// FUN・FLOW（m18）：文字化け・猫・フローに入れる／外す。使い方：node tests/fun.cjs [URL]
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const URL = process.argv[2] || 'http://127.0.0.1:8799/index.html';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(URL); await p.waitForFunction(() => window.axiomFun && window.axiomFlowUI, null, { timeout: 30000 }); await p.evaluate(() => { localStorage.removeItem('av.flow'); localStorage.removeItem('av.fun') }); await p.reload(); await p.waitForFunction(() => window.axiomFun && window.axiomFlowUI, null, { timeout: 30000 }); await p.waitForTimeout(800);
  const lum = () => p.evaluate(() => { const t = document.createElement('canvas'); t.width = 64; t.height = 36; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage($('gl'), 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let s = 0; for (let k = 0; k < d.length; k += 4)s += (d[k] * .2126 + d[k + 1] * .7152 + d[k + 2] * .0722) / 255; return +(s / (d.length / 4)).toFixed(3) });
  const R = { effects: {} };
  for (const [mo, ca, n] of [['off', 'off', 'none'], ['on', 'off', 'moji'], ['off', 'on', 'cat']]) { await p.evaluate(([mo, ca]) => { axiomFun.set('moji', 'mode', mo); axiomFun.set('cat', 'mode', ca) }, [mo, ca]); await p.waitForTimeout(3000); const s = await p.evaluate(() => axiomFun.stats()); R.effects[n] = { moji: +s.moji.toFixed(2), cat: +s.cat.toFixed(2), path: s.path, luma: await lum() }; await p.locator('#stage').screenshot({ path: `tests/results/fun_${n}.png` }) }
  // 流れ：時刻を進めて出番を数える（両方「流れで」）
  R.flow = await p.evaluate(() => { axiomFun.set('moji', 'mode', 'flow'); axiomFun.set('cat', 'mode', 'flow'); axiomFun.reset(); const T0 = clock, lvs = []; for (let i = 0; i < 8000; i++) { clock = T0 + i * .05; axiomFun.step(); lvs.push(axiomFun.levels()) } clock = T0; axiomFun.reset();
    return { mojiShare: +(lvs.filter(l => l.moji > .5).length / lvs.length).toFixed(2), catShare: +(lvs.filter(l => l.cat > .5).length / lvs.length).toFixed(2), maxStepPerFrame: +Math.max(...lvs.slice(1).map((l, i) => Math.max(Math.abs(l.moji - lvs[i].moji), Math.abs(l.cat - lvs[i].cat)))).toFixed(3) } });
  // フロー：テンプレートを 3 つだけ残すと DIRECTOR はその中からしか選ばない
  R.form = await p.evaluate(() => { const keep = [14, 24, 25]; axiomFlow.setAll('form', names.map((_, i) => i).filter(i => !keep.includes(i)), false); a = 14; const picks = new Set(); for (let i = 0; i < 300; i++) { a = keep[i % 3]; picks.add(choose()) } axiomFlow.setAll('form', [], true); return { picks: [...picks].sort((x, y) => x - y), onlyKept: [...picks].every(j => keep.includes(j)) } });
  // 光の形・配色・つまみ
  R.light = await p.evaluate(() => { axiomFlow.setAll('light', axiomDream.SHAPES.map(s => s.id).filter(x => x !== 'ring' && x !== 'band'), false); const seen = new Set(); for (let i = 0; i < 60; i++) { axiomDream.next(); seen.add(axiomDream.current()) } axiomFlow.setAll('light', [], true); return [...seen] });
  R.mod = await p.evaluate(() => { const ids = axiomMod.targets.map(t => t.id), keep = ids.slice(0, 3); axiomFlow.setAll('mod', ids.filter(x => !keep.includes(x)), false); const seen = new Set(); for (let i = 0; i < 20; i++) { axiomMod.reshuffle(); axiomMod.routes().forEach(r => seen.add(r.t.id)) } axiomFlow.setAll('mod', [], true); return { seen: [...seen], ok: [...seen].every(x => keep.includes(x)) } });
  // UI：ボタンを押すと外れる
  R.ui = await p.evaluate(() => { const bt = document.querySelector('#avFlow .avFlowSec[data-cat="form"] button[data-id="3"]'); bt.click(); const off = !axiomFlow.ok('form', 3) && !bt.classList.contains('on'); bt.click(); return { toggled: off, back: axiomFlow.ok('form', 3) } });
  await p.locator('#avFun').screenshot({ path: 'tests/results/fun_card.png' }); await p.locator('#avFlow').screenshot({ path: 'tests/results/flow_card.png' });
  R.errors = errs;
  const E = R.effects; R.pass = !errs.length && E.moji.moji > .5 && E.cat.cat > .5 && E.none.moji < .05 && E.none.cat < .05 && R.form.onlyKept && R.light.every(x => x === 'ring' || x === 'band') && R.mod.ok && R.ui.toggled && R.ui.back && R.flow.mojiShare > .03 && R.flow.catShare > .03 && R.flow.maxStepPerFrame < .1;
  fs.writeFileSync('tests/results/fun.json', JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'FUN PASS' : 'FUN FAIL'); await b.close(); process.exit(R.pass ? 0 : 1);
})();
