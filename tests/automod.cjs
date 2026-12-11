// AUTO MOD（m15）：音で作ったパラメーターを動かす・自然音は柔らかく。使い方：node tests/automod.cjs [URL]
// 素材 2 つ（AudioBuffer → 解析器、実時間）：
//  nature … 風・水のような帯域ノイズのゆっくりした うねり ＋ 鳥のさえずり（2〜4 kHz の滑らかな上昇音）
//  beat   … 120 BPM のキック・スネア・ハット＋和音
// 測る：音の性格（soft 0〜1）、打撃演出（揺れ・露光・グリッチ・RGB ずれ）の最大、動いたパラメーターの数と幅、配色（AUTO）の系統。
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const URL = process.argv[2] || 'http://127.0.0.1:8799/index.html', SECONDS = 14;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(URL); await p.waitForFunction(() => window.axiomMod && window.axiom, null, { timeout: 30000 }); await p.waitForTimeout(800);
  const R = { url: URL, seconds: SECONDS, errs };
  for (const kind of ['nature', 'beat']) {
    await p.evaluate(async ({ kind, SECONDS }) => {
      const ctx = audioCtx(); await ctx.resume(); const sr = ctx.sampleRate, len = Math.ceil((SECONDS + 1) * sr), buf = ctx.createBuffer(2, len, sr), L = buf.getChannelData(0), Rr = buf.getChannelData(1);
      let seed = 3; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
      if (kind === 'nature') { let b1 = 0, b2 = 0, c1 = 0, c2 = 0; for (let i = 0; i < len; i++) { const t = i / sr, n = rnd(), m = rnd(); b1 = .995 * b1 + .05 * n; b2 = .9 * b2 + .1 * n; c1 = .995 * c1 + .05 * m; c2 = .9 * c2 + .1 * m; const sw = .55 + .45 * Math.sin(t * .7) * Math.sin(t * .23 + 1); L[i] = (b1 * .9 + b2 * .25) * sw * .5; Rr[i] = (c1 * .9 + c2 * .25) * sw * .5; }
        for (let k = 0; k < SECONDS * 1.3; k++) { const t0 = .6 + k * .77 + .3 * Math.sin(k * 2.1), a = Math.floor(t0 * sr), n = Math.floor(.28 * sr); let ph = 0; for (let j = 0; j < n && a + j < len; j++) { const x = j / n, f = 2200 + 1600 * x + 300 * Math.sin(x * 30); ph += 2 * Math.PI * f / sr; const env = Math.sin(Math.PI * x) ** 2 * .12; L[a + j] += env * Math.sin(ph); Rr[a + j] += env * .7 * Math.sin(ph); } } }
      else { const beat = .5; for (let i = 0; i < len; i++) { const t = i / sr; L[i] = Rr[i] = .05 * (Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 277.2 * t) + Math.sin(2 * Math.PI * 329.6 * t)); }
        const add = (t0, fn, dur) => { const a = Math.floor(t0 * sr), n = Math.floor(dur * sr); for (let j = 0; j < n && a + j < len; j++) { const v = fn(j / sr); L[a + j] += v; Rr[a + j] += v; } };
        let hp = 0; for (let k = 0; k * beat < SECONDS; k++) { const t = .3 + k * beat; let ph = 0; add(t, x => { ph += 2 * Math.PI * (50 + 110 * Math.exp(-x * 30)) / sr; return .9 * Math.sin(ph) * Math.exp(-x * 9); }, .35);
          if (k % 2) add(t, x => (.55 * rnd() + .3 * Math.sin(2 * Math.PI * 190 * x)) * Math.exp(-x * 22), .2); add(t + beat / 2, x => { const v = rnd(), o = v - hp; hp = v; return .35 * o * Math.exp(-x * 90); }, .05); } }
      selectedClip = null; sourceVersion++; detach(); const node = ctx.createBufferSource(); node.buffer = buf; attach(node, true, false); source = 'FILE';
      worldFrozen = true; window.__am = { node, log: [], fx: { shake: 0, flash: 0, glitch: 0, rgb: 0, shockA: 0 }, mod: {} }; let last = performance.now();
      __am.timer = setInterval(() => { const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt; audio(dt); musicIntel(dt); axiomPulse.step(dt); axiomMod.step(dt); axiomLumen.step(dt);
        const f = axiomPulse.fx, A = __am.fx; A.shake = Math.max(A.shake, Math.hypot(f.shakeX, f.shakeY)); A.flash = Math.max(A.flash, f.flash); A.glitch = Math.max(A.glitch, f.glitch); A.rgb = Math.max(A.rgb, f.rgb); A.shockA = Math.max(A.shockA, f.shockA);
        const st = axiomMod.stats(); for (const [k, v] of Object.entries({ ...st.off, ...st.out })) { const m = __am.mod[k] || (__am.mod[k] = { min: 1e9, max: -1e9 }); m.min = Math.min(m.min, v); m.max = Math.max(m.max, v); }
        __am.log.push(st.soft); }, 8);
      node.start();
    }, { kind, SECONDS });
    await p.waitForTimeout(SECONDS * 1000);
    R[kind] = await p.evaluate(() => { clearInterval(__am.timer); worldFrozen = false; __am.node.stop(); detach(); const st = axiomMod.stats(), lg = __am.log, tail = lg.slice(Math.floor(lg.length * .5));
      const moved = Object.entries(__am.mod).map(([k, m]) => [k, +(m.max - m.min).toFixed(3)]).filter(([, d]) => d > .03);
      return { softEnd: st.soft, softMeanLastHalf: +(tail.reduce((a, b) => a + b, 0) / tail.length).toFixed(3), isSoft: st.isSoft, onsetRate: st.onsetRate, jag: st.jag, punchScale: +axiomMod.punchScale().toFixed(3), fxMax: Object.fromEntries(Object.entries(__am.fx).map(([k, v]) => [k, +v.toFixed(4)])), moved, routeChanges: st.changes, routes: st.routes, look: axiomLumen.lookName(), lookSoft: axiomLumen.soft() } });
    // 画：同じ音で実際に描く
    await p.evaluate(() => { axiomMod.set('character', 'auto') });
  }
  // スクリーンショット：やわらか固定／はっきり固定（DEMO の音）
  for (const ch of ['soft', 'hard']) { await p.evaluate(ch => { axiomMod.set('character', ch); $('demo').click() }, ch); await p.waitForTimeout(5000); await p.locator('#stage').screenshot({ path: `tests/results/automod_${ch}.png` }); }
  await p.evaluate(() => axiomMod.set('character', 'auto'));
  await p.locator('#avMod').screenshot({ path: 'tests/results/automod_card.png' });
  const n = R.nature, bt = R.beat;
  R.pass = errs.length === 0 && n.softMeanLastHalf > .6 && bt.softMeanLastHalf < .35 && n.lookSoft && !bt.lookSoft && n.fxMax.flash <= bt.fxMax.flash * .3 + 1e-4 && n.fxMax.shake < bt.fxMax.shake * .4 + 1e-4 && n.moved.length >= 4 && bt.moved.length >= 4;
  fs.writeFileSync('tests/results/automod.json', JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); console.log(R.pass ? 'AUTOMOD PASS' : 'AUTOMOD FAIL'); await b.close();
})();
