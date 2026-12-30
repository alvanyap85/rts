// Contact sheet of the MCV unfolding into the construction yard (test/unfold-sheet.png).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push(String(e.stack || e)));
  await pg.goto('file://' + path.join(__dirname, 'page.html'));
  await pg.click('#startBtn');
  const mcv = await pg.evaluate(() => { const u = __cf.G.ents.find(e => e.type === 'mcv' && e.team === 0); __zoom(1.8); __cam(u.x, u.y - 20); window.__deploy(u); return u.id; });
  // let it turn, then grab frames through the unfold
  const shots = [];
  for (let k = 0; k < 60; k++) { const done = await pg.evaluate(() => { __cf.fast(3); return __cf.G.ents.some(e => e.type === 'hq' && e.team === 0); }); if (done) break; }
  const clip = await pg.evaluate(() => {
    const y = __cf.G.ents.find(e => e.type === 'hq' && e.team === 0); __cam(y.x, y.y + 20);
    const p = __w2s(y.x, y.y), cv = document.getElementById('cv').getBoundingClientRect();
    return null;
  });
  for (let i = 0; i < 9; i++) {
    shots.push((await pg.screenshot({ clip: { x: 0, y: 0, width: 760, height: 600 } })).toString('base64'));
    await pg.evaluate(() => __cf.fast(9));
  }
  const sheet = await b.newPage({ viewport: { width: 1140, height: 900 } });
  await sheet.setContent('<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(3,380px)">' + shots.map((s, i) => `<div style="position:relative"><img src="data:image/png;base64,${s}" style="width:380px;height:300px;display:block"><b style="position:absolute;left:6px;top:4px;color:#fff;font:14px sans-serif">${i + 1}</b></div>`).join('') + '</body>');
  await sheet.screenshot({ path: path.join(__dirname, 'unfold-sheet.png') });
  console.log('ERRORS', errs);
  await b.close();
})();
