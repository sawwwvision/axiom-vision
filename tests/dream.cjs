// DREAM（m16）：全画面・光のたまり・現れては消える・滑らかな移り変わり・新しいテンプレート。使い方：node tests/dream.cjs [URL]
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const URL = process.argv[2] || 'http://127.0.0.1:8799/index.html';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const R = { url: URL };
  // 1) 全画面：標準の全画面と、要素の全画面が無い環境（iPhone の Safari 相当）の疑似全画面
  for (const kind of ['native', 'noapi']) {
    const p = await b.newPage({ viewport: kind === 'noapi' ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: kind === 'noapi', hasTouch: kind === 'noapi' });
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    if (kind === 'noapi') await p.addInitScript(() => { delete Element.prototype.requestFullscreen; Element.prototype.requestFullscreen = undefined; Element.prototype.webkitRequestFullscreen = undefined; });
    await p.goto(URL); await p.waitForFunction(() => window.axiomFS, null, { timeout: 30000 }); await p.waitForTimeout(600);
    const before = await p.evaluate(() => $('format').value);
    await p.click('#full'); await p.waitForTimeout(1200);
    const on = await p.evaluate(() => { const r = $('stage').getBoundingClientRect(), c = (gpu ? $('gl') : $('cpu')).getBoundingClientRect(); return { state: axiomFS.state(), stage: [Math.round(r.width), Math.round(r.height)], canvas: [Math.round(c.width), Math.round(c.height)], view: [innerWidth, innerHeight], exitShown: getComputedStyle($('avFSExit')).display !== 'none', hudHidden: getComputedStyle($('hud')).display === 'none' } });
    await p.screenshot({ path: `tests/results/dream_fullscreen_${kind}.png` });
    await p.click('#avFSExit'); await p.waitForTimeout(800);
    const off = await p.evaluate(() => ({ state: axiomFS.state() }));
    R['fs_' + kind] = { before, on, off, errs };
    await p.close();
  }
  // 2) 光のたまり・現れては消える（時刻を進めて値を読む）・新しいテンプレートの描画
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(URL); await p.waitForFunction(() => window.axiomDream && window.axiom, null, { timeout: 30000 }); await p.waitForTimeout(600);
  R.dream = await p.evaluate(() => { const T0 = clock, xs = [], ks = [], es = []; for (let i = 0; i < 240; i++) { clock = T0 + i * .5; const d = axiomDream.frame(); xs.push(d.pool[0]); ks.push(d.pool[2]); es.push(d.emerge) } clock = T0;
    const rng = a => [Math.min(...a), Math.max(...a)].map(v => +v.toFixed(3)); return { poolX: rng(xs), focus: rng(ks), emerge: rng(es), emergeLowShare: +(es.filter(e => e < .5).length / es.length).toFixed(2) } });
  // 移り変わりの連続性：Director の進み具合 m の 1 フレームあたりの跳び（ハードカット・飛ばしが無いこと）
  // 面白エフェクト（m18）は別の試験で。ここでは描画の重さを揃えるため切る
  await p.evaluate(() => { if (window.axiomFun) { axiomFun.set('moji', 'mode', 'off'); axiomFun.set('cat', 'mode', 'off') } });
  R.morph = await p.evaluate(async () => { const ms = []; for (let i = 0; i < 160; i++) { await new Promise(r => requestAnimationFrame(r)); ms.push(+$('mix').value / 100) } let jump = 0; for (let i = 1; i < ms.length; i++) { const d = Math.abs(ms[i] - ms[i - 1]); if (d < .9) jump = Math.max(jump, d) } return { maxStep: +jump.toFixed(3), samples: ms.length, cutCode: String(axiomLumen.step).includes('advance()') } });
  await p.evaluate(() => { const f = $('format'); f.value = 'wide'; f.dispatchEvent(new Event('change')); if (axiom.getState().auto) $('auto').click() });
  R.engines = {};
  for (const i of [14, 23, 24, 25, 26]) {
    await p.evaluate(i => { for (const id of ['a', 'b']) { const e = $(id); e.value = i; e.dispatchEvent(new Event('input')) } const m = $('mix'); m.value = 0; m.dispatchEvent(new Event('input')) }, i); await p.waitForTimeout(3000);
    R.engines[i] = await p.evaluate(i => { const t = document.createElement('canvas'); t.width = 64; t.height = 36; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage($('gl'), 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let s = 0, s2 = 0; for (let k = 0; k < d.length; k += 4) { const l = (.2126 * d[k] + .7152 * d[k + 1] + .0722 * d[k + 2]) / 255; s += l; s2 += l * l } const n = d.length / 4, m = s / n; return { name: names[i], mean: +m.toFixed(3), sd: +Math.sqrt(Math.max(0, s2 / n - m * m)).toFixed(3) } }, i);
  }
  // 中央の光の形（形ごとに画面の明るさの分布が変わる）と、光のリバーブ・ディレイを最大にしても白く飛ばないこと
  await p.evaluate(() => { for (const id of ['a', 'b']) { const e = $(id); e.value = 2; e.dispatchEvent(new Event('input')) } });
  const lum = () => p.evaluate(() => { const t = document.createElement('canvas'); t.width = 48; t.height = 27; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage($('gl'), 0, 0, 48, 27); const d = x.getImageData(0, 0, 48, 27).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += (.2126 * d[k] + .7152 * d[k + 1] + .0722 * d[k + 2]) / 255; return +(s / (d.length / 4)).toFixed(3) });
  R.light = {};
  for (const sh of ['circle', 'ring', 'band', 'scatter', 'none']) { await p.evaluate(sh => { axiomDream.set('shape', sh); axiomDream.set('light', 1); axiomFX.set('reverb', 0); axiomFX.set('delay', 0) }, sh); await p.waitForTimeout(2200); R.light[sh] = await p.evaluate(() => { const d = axiomDream.stats(); return { name: d.shapeName, w: d.shape.map(v => +v.toFixed(2)), lamt: +d.lamt.toFixed(2) } }); R.light[sh].luma = await lum() }
  await p.evaluate(() => { axiomDream.set('shape', 'auto'); axiomDream.set('light', .55); axiomFX.set('reverb', 1); axiomFX.set('delay', 1) }); await p.waitForTimeout(5000); R.fxMax = { luma: await lum(), now: await p.evaluate(() => axiomFX.now()) };
  await p.evaluate(() => { axiomFX.set('reverb', .25); axiomFX.set('delay', .15) });
  R.names = await p.evaluate(() => ({ count: names.length, has14: names[14], structural: names.some(n => /構造色|STRUCTURAL/.test(n)), fam: fam.length, density: density.length }));
  R.errs = errs;
  const fsOK = k => R['fs_' + k].on.stage[0] >= R['fs_' + k].on.view[0] - 2 && R['fs_' + k].on.stage[1] >= R['fs_' + k].on.view[1] - 2 && R['fs_' + k].on.exitShown && !R['fs_' + k].off.state.native && !R['fs_' + k].off.state.pseudo && R['fs_' + k].errs.length === 0;
  R.pass = fsOK('native') && fsOK('noapi') && R['fs_noapi'].on.state.pseudo && R.dream.poolX[1] - R.dream.poolX[0] > .4 && R.dream.focus[0] < .05 && R.dream.emerge[0] < .3 && R.dream.emerge[1] > .95 && !R.morph.cutCode && R.morph.maxStep < .08
    && ['circle','ring','band','scatter'].every((k,i)=>R.light[k].w[i]>.9) && R.light.none.w.every(v=>v<.1) && R.fxMax.luma<.6 && Object.values(R.engines).every(e => e.mean > .02 && e.sd > .01) && !R.names.structural && R.names.count === 27 && R.names.fam === 27 && R.names.density === 27 && errs.length === 0;
  fs.writeFileSync('tests/results/dream.json', JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'DREAM PASS' : 'DREAM FAIL'); await b.close();
})();
