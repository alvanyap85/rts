// By touch: double-tap a rifleman to deploy him, tap 收起 to stand him up, long-press + 展开 to deploy them all.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', e => errs.push(String(e.stack || e)));
  await pg.goto('file://' + path.join(__dirname, 'page.html')); await pg.tap('#startBtn'); await pg.waitForTimeout(200);
  const at = () => pg.evaluate(() => { const u = __cf.G.ents.find(e => e.type === 'rifle' && e.team === 0); return __w2s(u.x, u.y); });
  const state = () => pg.evaluate(() => __cf.G.ents.filter(e => e.type === 'rifle' && e.team === 0).map(u => +(u.dep || 0).toFixed(1)));
  let p = await at(); await pg.touchscreen.tap(p.x, p.y); await pg.waitForTimeout(100); await pg.touchscreen.tap(p.x, p.y);
  await pg.waitForTimeout(1100); console.log('after double-tap', await state(), 'button:', await pg.textContent('#deployBtn'));
  await pg.tap('#deployBtn'); await pg.waitForTimeout(1100); console.log('after 收起', await state());
  await pg.tap('#allBtn'); await pg.tap('#deployBtn'); await pg.waitForTimeout(1100); console.log('全军 + 展开', await state());
  await pg.screenshot({ path: path.join(__dirname, 'stance.png') });
  console.log('ERRORS', errs); await b.close();
})();
