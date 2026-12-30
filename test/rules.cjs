// Rule checks: tanks crush enemy infantry; attack-moving units turn on whoever shoots them; the MCV drives, turns and unfolds.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e.stack || e)));
  await pg.goto('file://' + path.join(__dirname, 'page.html'));
  const out = await pg.evaluate(() => {
    const cf = window.__cf, T = 32, res = {};
    const fresh = () => { cf.setAuto(true); cf.newGame(7); cf.setAuto(false); const G = cf.G; G.demo = true; for (const tm of G.teams) tm.ai = false; for (const e of G.ents) G.byId.delete(e.id); G.ents.length = 0; window.__clearBmap(); return G; };
    // 1. crush: a tank told to drive through a line of enemy riflemen that cannot hurt it fast enough
    let G = fresh();
    const tank = window.__addUnit(0, 'tank', 5 * T, 30 * T);
    const inf = []; for (let k = 0; k < 4; k++) { const u = window.__addUnit(1, 'rifle', (8 + k * 0.7) * T, 30 * T); u.hp = u.maxhp; inf.push(u); }
    window.__move(tank, 13 * T, 30 * T);
    for (let i = 0; i < 30 * 6; i++) cf.step();
    res.crushed = inf.filter(u => !G.byId.has(u.id)).length + '/4 riflemen crushed, tank hp ' + (tank.hp | 0) + '/' + tank.maxhp + ', squash decals ' + G.decals.filter(d => d.k === 'squash').length;
    // 2. retaliation: an enemy tank attack-moving past our tank should switch to it once shot
    G = fresh();
    const attacker = window.__addUnit(1, 'tank', 6 * T, 30 * T);
    const target = window.__addBuilding(0, 'power', 10, 24);   // a harmless building it goes for
    window.__attack(attacker, target); G.teams[1].ai = true;
    const shooter = window.__addUnit(0, 'tank', 9 * T, 33 * T);
    for (let i = 0; i < 30 * 3; i++) cf.step();
    res.retaliate = 'enemy tank (AI) now targets ' + (attacker.target === shooter ? 'our tank (good)' : attacker.target === target ? 'the power plant (bad)' : String(attacker.target && attacker.target.type));
    // 3. MCV: deploy drives to the spot, turns, unfolds into a yard
    G = fresh();
    const mcv = window.__addUnit(0, 'mcv', 9.3 * T, 30.4 * T); mcv.dir = 2.5;
    window.__deploy(mcv);
    const seen = new Set(); let t = 0;
    while (t < 30 * 8) { cf.step(); t++; const y = G.ents.find(e => e.type === 'hq'); if (G.byId.has(mcv.id)) seen.add(mcv.order.type); if (y) { seen.add(y.unfold !== undefined ? 'unfolding' : 'yard ready'); if (y.unfold === undefined) break; } }
    res.mcv = [...seen].join(' -> ') + ' in ' + (t / 30).toFixed(1) + 's';
    // ...and packs back up into an MCV
    const yard = G.ents.find(e => e.type === 'hq'); window.__pack(yard); let t2 = 0;
    while (t2 < 30 * 5 && !G.ents.some(e => e.type === 'mcv')) { cf.step(); t2++; }
    res.pack = G.ents.some(e => e.type === 'mcv') && !G.ents.some(e => e.type === 'hq') ? 'yard packed back into an MCV in ' + (t2 / 30).toFixed(1) + 's' : 'pack-up failed';
    // 4. ranks: a tank that keeps killing riflemen becomes veteran, then elite, and heals itself
    G = fresh();
    const vet = window.__addUnit(0, 'tank', 8 * T, 30 * T); const ranks = [];
    for (let k = 0; k < 60 && (vet.rank || 0) < 2; k++) {
      const r = window.__addUnit(1, 'rifle', 11 * T, (29 + (k % 3)) * T); r.hp = 20;
      for (let i = 0; i < 30 * 4 && G.byId.has(r.id); i++) cf.step();
      if (!ranks.length || ranks[ranks.length - 1] !== (vet.rank || 0)) ranks.push(vet.rank || 0);
    }
    vet.hp = vet.maxhp * 0.5; const h0 = vet.hp; for (let i = 0; i < 30 * 5; i++) cf.step();
    res.ranks = 'ranks seen ' + ranks.join(' -> ') + ' (xp ' + vet.xp + '), elite self-repair over 5 s: ' + (h0 | 0) + ' -> ' + (vet.hp | 0);
    // 5. deployed riflemen: hold still, out-range and out-last standing ones, stand up again on a move order, still get crushed
    G = fresh();
    const br = window.__addUnit(0, 'rifle', 8 * T, 30 * T), foe = window.__addUnit(1, 'rifle', 13.5 * T, 30 * T); foe.hp = foe.maxhp = 1e6; foe.order = { type: 'move', dest: 0, fx: foe.x, fy: foe.y };
    window.__stance(br, true); const bx = br.x; for (let i = 0; i < 30 * 3; i++) { foe.order = { type: 'idle' }; foe.target = null; foe.x = 13.5 * T; cf.step(); }
    res.brace = `deployed ${br.dep === 1}, held still ${br.x === bx}, hits at 5.5 tiles ${foe.hp < 1e6}`;
    window.__move(br, 6 * T, 33 * T); for (let i = 0; i < 30 * 4; i++) { foe.x = 40 * T; cf.step(); }
    res.standUp = `after a move order: deployed ${br.dep > 0}, moved ${Math.hypot(br.x - bx, br.y - 30 * T) > 40}`;
    const duel = [];
    for (let k = 0; k < 6; k++) {
      G = fresh(); for (let i = 0; i < 6; i++) { const u = window.__addUnit(0, 'rifle', 8 * T, (28 + i * 0.7) * T); u.dep = u.depGoal = 1; window.__amove(window.__addUnit(1, 'rifle', 17 * T, (28 + i * 0.7) * T), 8 * T, 30 * T); }
      for (let i = 0; i < 30 * 60 && G.ents.some(e => e.team === 0) && G.ents.some(e => e.team === 1); i++) cf.step();
      duel.push(G.ents.filter(e => e.team === 0).length + ':' + G.ents.filter(e => e.team === 1).length);
    }
    res.braceDuel = '6 deployed vs 6 attacking riflemen, survivors ' + duel.join(' ');
    G = fresh(); const cr = window.__addUnit(0, 'rifle', 10 * T, 30.5 * T); cr.hp = cr.maxhp = 1e4; cr.dep = cr.depGoal = 1; window.__move(window.__addUnit(1, 'tank', 6 * T, 30.5 * T), 13 * T, 30.5 * T);
    for (let i = 0; i < 30 * 5; i++) cf.step(); res.braceCrush = 'tank drives over a deployed rifleman: ' + (cr.crushed ? 'crushed' : 'not crushed, hp ' + (cr.hp | 0));
    const vs = (n, type, k) => { const out = []; for (let r = 0; r < 6; r++) { G = fresh(); for (let i = 0; i < 16; i++) { const u = window.__addUnit(0, 'rifle', (7 + (i % 2) * 0.7) * T, (27 + (i >> 1) * 0.7) * T); u.dep = u.depGoal = 1; } for (let i = 0; i < n; i++) window.__amove(window.__addUnit(1, type, 16 * T, (28 + i * k) * T), 8 * T, 30 * T);
      for (let i = 0; i < 30 * 90 && G.ents.some(e => e.team === 0) && G.ents.some(e => e.team === 1); i++) cf.step(); out.push(G.ents.filter(e => e.team === 0).length + ':' + G.ents.filter(e => e.team === 1).length); } return out.join(' '); };
    res.braceVsTanks = '16 deployed riflemen vs 2 tanks (same cost): ' + vs(2, 'tank', 1.5);
    res.braceVsRifles = '16 deployed vs 24 riflemen: ' + vs(24, 'rifle', 0.2);
    // 6. a harvester backs in and dumps its load; a building sells while it folds up
    G = fresh(); window.__addBuilding(0, 'refinery', 14, 24); const hv = window.__addUnit(0, 'harv', 15.5 * T, 28 * T); hv.carry = 800; hv.order = { type: 'harvest' }; hv.hs = 'ret';
    const c0 = G.teams[0].credits; let th = 0, tip = 0; while (hv.carry > 0 && th < 30 * 20) { cf.step(); th++; tip = Math.max(tip, hv.tip || 0); }
    res.dump = `unloaded $${G.teams[0].credits - c0 | 0} in ${(th / 30).toFixed(1)}s, bed tipped to ${(tip * 100) | 0}%`;
    return res;
  });
  console.log(out);
  console.log('ERRORS', errs);
  await b.close();
})();
