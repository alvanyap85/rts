// When the AI attacks and with how many units, over the first 15 minutes (the pressure a player has to defend against).
// Usage: node test/waves.cjs [page.html]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const page = process.argv[2] || path.join(__dirname, 'page.html');
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('file://' + page);
  for (const d of [0, 1, 2]) {
    const r = await pg.evaluate(d => [1, 2, 3].map(seed => {
      const cf = window.__cf; cf.setDifficulty(d); cf.setAuto(true); cf.newGame(seed); cf.setAuto(false);
      const G = cf.G; G.demo = true; const s = G.teams[1].ai_; const waves = []; let n0 = 0;
      for (let i = 0; i < 30 * 60 * 15; i++) {
        G.teams[0].ai_.nextAttack = 1e9; G.teams[0].ai_.waveIds.clear();
        cf.step();
        if (s.waveIds.size > n0) waves.push(((G.t / 60).toFixed(1)) + 'm:' + (s.waveIds.size - n0));
        n0 = s.waveIds.size;
        if (G.over) break;
      }
      return waves.join(' ');
    }), d);
    console.log(['easy  ', 'normal', 'hard  '][d], r.join('  ||  '));
  }
  await b.close();
})();
