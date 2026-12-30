// Contact sheet of the unit and building animations (test/anim-sheet.png): one row per animation.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1000, height: 600 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e.stack || e)));
  await pg.goto('file://' + path.join(__dirname, 'page.html'));
  await pg.click('#startBtn');
  await pg.evaluate(() => {
    const G = __cf.G, T = 32; G.teams[1].ai = false; G.reveal = true; for (const e of G.ents) G.byId.delete(e.id); G.ents.length = 0; __clearBmap();
    __addUnit(1, 'mcv', 60 * T, 8 * T); __addBuilding(0, 'power', 20, 44); __cf.fast(1);
  });
  const rows = [];
  const row = async (name, setup, n, steps, zoom, cw, ch) => {
    const at = await pg.evaluate(setup); const shots = [];
    for (let i = 0; i < n; i++) {
      await pg.evaluate(([x, y, z]) => { __zoom(z); __cam(x, y); }, [...at, zoom]); await pg.waitForTimeout(60);
      const c = await pg.evaluate(([x, y]) => __w2s(x, y), at);
      shots.push((await pg.screenshot({ clip: { x: c.x - cw / 2, y: c.y - ch * 0.6, width: cw, height: ch } })).toString('base64'));
      await pg.evaluate(k => __cf.fast(k), steps);
    }
    rows.push([name, shots, cw, ch]);
  };
  await row('rifle deploy', () => { const u = __addUnit(0, 'rifle', 12 * 32, 35 * 32); u.dir = 0.4; __stance(u, true); window.__r = u; return [u.x, u.y]; }, 7, 4, 2.2, 150, 120);
  await row('rifle walking', () => { const u = window.__r; __move(u, u.x + 60, u.y - 60); __cf.fast(28); return [u.x + 12, u.y - 12]; }, 7, 4, 2.2, 150, 120);
  await row('harvester dumps', () => { const f = __addBuilding(0, 'refinery', 8, 32); const h = __addUnit(0, 'harv', 9.5 * 32, 36 * 32); h.carry = 800; h.order = { type: 'harvest' }; h.hs = 'ret'; return [9.5 * 32, 34.5 * 32]; }, 7, 12, 1.4, 150, 130);
  for (const [t, x, y] of [['power', 4, 33], ['refinery', 12, 32], ['barracks', 4, 39], ['factory', 8, 38], ['turret', 13, 37]])
    await row(t, `(() => { const b = __build(0, '${t}', ${x}, ${y}); return [b.x, b.y]; })()`, 7, 9, 1, 210, 170);
  const sheet = await b.newPage({ viewport: { width: 1500, height: 1250 } });
  await sheet.setContent('<body style="margin:0;background:#111;color:#fff;font:13px sans-serif">' + rows.map(([n, s, w, h]) => `<div style="display:flex">${s.map(d => `<img src="data:image/png;base64,${d}" style="width:${w}px;height:${h}px">`).join('')}<b>${n}</b></div>`).join('') + '</body>');
  await sheet.screenshot({ path: path.join(__dirname, 'anim-sheet.png') });
  console.log('ERRORS', errs); await b.close();
})();
