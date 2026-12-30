// A stand-in player (PLAYER_PROXY: builds like the AI, attacks every 75 s with everything) against the AI on each difficulty.
// Usage: node test/winrate.cjs [seeds] [difficulties] [casual]   ('casual' uses CASUAL_PROXY: slower building, fewer attacks)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const seeds = (process.argv[2] || '1,2,3,4').split(',').map(Number);
  const diffs = (process.argv[3] || '0,1,2').split(',').map(Number);
  const casual = process.argv[4] === 'casual';
  const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e.stack || e)));
  await pg.goto('file://' + path.join(__dirname, 'page.html'));
  for (const d of diffs) {
    const r = await pg.evaluate(([d, seeds, casual]) => seeds.map(seed => {
      const cf = window.__cf; cf.setDifficulty(d); cf.setAuto(true); cf.newGame(seed); cf.setAuto(false);
      const G = cf.G; G.demo = true; window.__proxy(casual);
      for (let i = 0; i < 30 * 60 * 25 && !G.over; i++) cf.step();
      return (G.over === 'win' ? 'WIN ' : G.over === 'lose' ? 'lose ' : 'draw ') + (G.t / 60).toFixed(1) + 'm';
    }), [d, seeds, casual]);
    console.log(['easy  ', 'normal', 'hard  '][d], r.join('  '), ' -> wins', r.filter(x => x.startsWith('WIN')).length + '/' + r.length);
  }
  console.log('ERRORS', errs.slice(0, 3));
  await b.close();
})();
