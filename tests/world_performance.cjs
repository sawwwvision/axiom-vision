// CHROME=/usr/bin/chromium node tests/world_performance.cjs
// Serve the project on 127.0.0.1:8799, or pass AV_URL. Set AV_GPU=1 for WebGL.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.AV_GPU ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-webgl']
  });
  try {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(process.env.AV_URL || 'http://127.0.0.1:8799/');
    await page.waitForFunction(() => window.axiomWorld);
    const result = await page.evaluate(() => {
      axiomWorld.freeze(true);
      // Include active crossfades and multiple overlapping audio assignments.
      axiomMod.step(.1);
      axiomMod.reshuffle();
      axiomMod.step(.1);
      axiomLumen.nextLook();
      axiomLumen.step(.1);
      axiomLumen.set('bloom', 1.34);
      axiomPulse.set('impact', 1.61);
      axiomDream.set('melt', .84);
      axiomScope.set('width', .61);
      axiomFX.set('delay', .32);
      axiomMod.set('amount', 1.39);
      const before = JSON.parse(JSON.stringify(axiomWorld.snapshot()));
      axiomMod.reshuffle();
      axiomLumen.nextLook();
      for (const [m, k] of [[axiomLumen,'bloom'],[axiomPulse,'impact'],[axiomDream,'melt'],
                            [axiomScope,'width'],[axiomFX,'delay'],[axiomMod,'amount']]) m.set(k, 0);
      axiomWorld.restore(before);
      const after = performanceState();
      const controls = ['#avLook [aria-label="発光"]','#avPulse [aria-label="衝撃"]',
                        '#avLook [aria-label="溶け合い"]','#avLines [aria-label="太さ"]',
                        '#avFX [aria-label="ディレイ"]','#avMod [aria-label="自動の量"]']
        .map(selector => +document.querySelector(selector).value);
      const invalid = structuredClone(before);
      invalid.performance.params.look.bloom = 0;
      invalid.performance.mod.routes[0].s = 'bad-id';
      let rejected = false;
      try { axiomWorld.restore(invalid); } catch { rejected = axiomLumen.params.bloom === 1.34; }
      const legacy = {...before};
      delete legacy.performance;
      axiomWorld.restore(legacy);

      // Simulate 32 bars, alternating kicks and rests, while HOLD is on.
      const pulse = axiomPulse.stats;
      $('hold').click();
      const info = () => [viewTime(clock), axiomLumen.look(), {...axiomLumen.shot},
        axiomMod.stats().routes, axiomMod.stats().changes, axiomDream.stats().shapeChanges];
      const start = info(), levels = [];
      for (let i=0; i<640; ++i) {
        const phase = (i % 20) / 20;
        axiomPulse.stats = () => ({...pulse(),bpm:120,conf:1,barPhase:phase,kick:phase===0?1:0});
        clock += .1;
        axiomLumen.step(.1);
        axiomMod.step(.1);
        axiomDream.frame();
        levels.push(axiomMod.sources.kick);
      }
      const end = info();
      $('hold').click();
      const resume = viewTime(clock);
      axiomPulse.stats = pulse;
      return {before:before.performance,after,controls,rejected,start,end,resume,
              backend:before.backend,reacted: Math.max(...levels)-Math.min(...levels)>.1};
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(result.after, result.before);
    assert.deepEqual(result.controls, [134,161,84,61,32,139]);
    assert.ok(result.rejected);
    assert.deepEqual(result.end, result.start);
    assert.ok(Math.abs(result.resume-result.start[0])<1e-8);
    assert.ok(result.reacted);
    console.log('WORLD roundtrip, legacy load, invalid route rejection and 32-bar HOLD passed', result.backend);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
