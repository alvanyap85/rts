// Screenshots of explosions: a tank and a war factory blowing up, at a few moments.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', e => errs.push(String(e.stack || e)));
  await pg.goto('file://' + path.join(__dirname, 'page.html'));
  await pg.click('#startBtn');
  await pg.evaluate(() => {
    const cf = __cf, G = cf.G, T = 32;
    G.teams[0].ai = true; cf.fast(30 * 5); G.teams[0].ai = false;
    window.__fxT = [window.__addUnit(1, 'tank', 14 * T, 30 * T), window.__addBuilding(1, 'factory', 16, 26)];
    __zoom(1.3); __cam(16 * T, 29 * T); G.reveal = true; cf.fast(2);
  });
  const shots = [['fx-1-tank', () => { window.__kill(window.__fxT[0]); }, 6], ['fx-2-tank', null, 14], ['fx-3-factory', () => { window.__kill(window.__fxT[1]); }, 12], ['fx-4-factory', null, 18], ['fx-5-after', null, 45]];
  for (const [name, act, steps] of shots) {
    if (act) await pg.evaluate(act);
    await pg.evaluate(n => __cf.fast(n), steps);
    await pg.waitForTimeout(80);
    await pg.screenshot({ path: path.join(__dirname, name + '.png') });
  }
  console.log('ERRORS', errs);
  await b.close();
})();
