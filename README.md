# Cold Front (冷锋)

A landscape real-time strategy game for phones by **Alvan's Studio**: deploy your base vehicle, mine ore, build a base, mass an army and flatten the enemy base. One match takes about ten minutes against the AI.

It is the game the "classic RTS" mobile ads promise. Everything (factions, units, buildings, art and sound) is original and drawn or synthesized in code. Don't use any name, unit, art or music from existing RTS games, and don't name other games in the store listing.

`Cold Front` is a working title. Check it for clashes before the first upload.

| | |
|---|---|
| App ID (never change after publishing) | `com.alvansstudio.coldfront`, still a placeholder: settle it before the first upload |
| Platform | Android, via [Capacitor](https://capacitorjs.com), landscape only |

## Project layout

| Path | What it is |
|---|---|
| `src/game.html` | The whole game: HTML, CSS and JavaScript in one file. Edit this. It is also the browser preview page. |
| `scripts/build.mjs` | Wraps the game into a full page and bundles the font so the app works offline. Output goes to `www/`. |
| `test/` | Headless checks with Playwright (see Tests). |
| `www/` | Built app files (generated, not committed). |
| `android/` | The Android Studio project that Capacitor generated. Locked to landscape (`sensorLandscape` in `AndroidManifest.xml`). |

## Build the Android app

You need [Node.js](https://nodejs.org) 22 or newer and [Android Studio](https://developer.android.com/studio).

```bash
npm install
```

```bash
npm run android
```

This builds `www/`, copies it into the Android project and opens Android Studio. Press **Run** with a phone plugged in (USB debugging on) or an emulator.

## Tests

```bash
node test/sim.cjs 1,2,3
```

Plays AI-vs-AI games at full speed for the given map seeds (optional second argument: difficulty 0-2) and prints each side's buildings, units and income per minute, how the game ended and the slowest simulation step. Since the AI's waves are capped, AI-vs-AI games on normal often don't finish in 30 minutes; that's expected. It also writes `test/page.html`, which the other scripts load.

```bash
node test/touch.cjs
```

Plays the start of a game by touch: deploy the base vehicle, build and place a power plant, select the tank and move it, try to train infantry without a barracks.

```bash
node test/shot.cjs
```

Saves screenshots of the start, the base after a few minutes and a fight (`test/*.png`).

```bash
node test/controls.cjs
```

Checks the touch gestures (long-press drag to box-select, drag and fling to pan), repair and sell.

```bash
node test/zoom.cjs
```

Saves a close-up of the base at high zoom (`test/zoom.png`) for checking the voxel art.

```bash
node test/anim.cjs
```

Saves a contact sheet of the other animations: rifleman deploying and walking, harvester unloading, each building going up (`test/anim-sheet.png`).

```bash
node test/stance-ui.cjs
```

Deploys riflemen by touch: double-tap, the 收起 button, 全军 + 展开.

```bash
node test/unfold.cjs
```

Saves a contact sheet of the MCV transforming into the construction yard, 9 moments (`test/unfold-sheet.png`).

```bash
node test/fx.cjs
```

Saves screenshots of a tank and a war factory blowing up, at a few moments (`test/fx-*.png`).

```bash
node test/winrate.cjs 1,2,3,4,5,6 0,1,2 casual
```

A stand-in player against the AI on each difficulty, one game per map seed; it prints win, lose or draw (still going after 25 minutes) and when. Without `casual` the stand-in plays with a perfect build order. Use it after changing `DIFF`.

```bash
node test/waves.cjs
```

Lists when the AI attacks and with how many units over the first 15 minutes, per difficulty. This is the pressure a player has to defend against; check it after changing `DIFF`.

```bash
node test/duel.cjs 10
```

Equal-cost fights on open ground (tanks vs rocket soldiers, riflemen vs rocket soldiers, tanks vs riflemen, tanks vs mixed infantry) and how much each side has left. Use it after changing unit numbers.

```bash
node test/rules.cjs
```

Checks that tanks crush enemy infantry, that an attacking AI unit turns on whoever shoots it, that the MCV drives, turns and unfolds and the yard packs back up, and that a unit ranks up to veteran and elite and that elites repair themselves.

`test/shot.cjs` takes an optional viewport after the scale (`node test/shot.cjs 1 1180 820`), to check the tablet layout.

## How the game works

- **View:** isometric 2:1. The simulation runs on a flat 72×48 grid of 32 px tiles; everything is drawn through the projection `screen = (x − y, (x + y) / 2 − z)`. Ground layers (terrain, fog, decals) use that projection as a canvas transform.
- **Voxel art:** vehicles and buildings are voxel models built in code (`MODEL_FN`: boxes, cylinders and paint passes with materials from `M`, 1 voxel = 1 world px). `renderVox` turns a model into a sprite at 2 px per voxel, with light from the upper left, specular highlights, ambient occlusion, edge shading and a baked ground shadow. Team colours are materials, so each team gets its own sprites. Vehicles and turrets are rendered for 32 facings, buildings once. Sprites are made the first time they're needed and cached (`unitSpr`, `bldSpr`). Moving parts (crane arm, doors, flags) and infantry are still drawn with plain canvas shapes on top.
- **Map:** generated per match and point-symmetric, so both sides get the same ground. A river runs between the bases with three fords. There are ore fields near each base and richer ones toward the middle, and blocking rock and tree clusters. Ore regrows slowly.
- **Start:** each side gets a base vehicle (MCV), a tank and three riflemen. Double-tap the MCV (or select it and press 展开) to deploy it. It drives to the middle of its tile and turns to face the yard's door side. Then it transforms (`yardFrame`, 2.6 s): outrigger legs swing out, the concrete pad spreads from under the truck, the hall's walls rise and push outwards while the truck sinks into them, the roof and team band go on, and the crane telescopes up. Each of the 24 stages is built as a real voxel model and rendered once per team the first time it's needed (`unfoldSpr`). Select the yard and press 收起 to pack it back into an MCV: the same frames play backwards, and any building in progress is cancelled. More MCVs come from the war factory. A side loses when it has no buildings and no MCV left. 
- **Buildings:** construction yard, power plant (+100 power), refinery (comes with a harvester), barracks, war factory, sentry gun. A new building must be within 4 tiles of one of your buildings. Low power halves production speed and slows sentry guns.
- **Units:** rifleman (beats rocket soldiers), rocket soldier (beats tanks, outranges them), tank (beats riflemen, fires on the move), harvester, MCV. Damage multipliers per armour class are in `WDEF`; `test/duel.cjs` shows the balance.
- **Ranks:** units with a weapon earn the value of what they destroy. At 3× their own cost they become 老兵 (veteran, one silver chevron); at 6× they become 精英 (elite, two gold chevrons and a star).
  - Veteran: +25% damage, −18% damage taken, +10% speed, 12% faster fire, +1 sight.
  - Elite: +50% damage, −35% damage taken, +20% speed, 25% faster fire, +1 sight, and it repairs itself (2% of its health per second).
  - The numbers are in `RANK`.
- **Deploying in place:** riflemen deploy where they stand (`UDEF.rifle.stance`, `stepStance`): double-tap one, or select any number and press 展开. A deployed rifleman kneels behind a folding ballistic shield. He has range 6 instead of 4.5, about a third more damage and takes 25% less, but can't move. A move order, or an attack order on something out of range, stands him up again. Tanks still crush him. `brace: true` in `DIFF` lets the AI do it too; it's off on every difficulty. Double-tapping a tank or rocket soldier selects that type; for riflemen and MCVs use a long press.
- **Animations:** all built as voxel frames and cached the first time they're needed.
  - Infantry (`infModel`): walk cycle, deploying in 10 stages.
  - Buildings (`buildFrame`, `BUILD_PARTS`): the pad spreads and each part telescopes out of the one below; selling plays it backwards.
  - Harvesters back up to the refinery and tip their bed to unload.
  - Tank and sentry gun barrels recoil.
- **Crushing:** moving vehicles (tanks, harvesters, MCVs) crush enemy infantry they drive over, and enemy infantry doesn't block them. The AI drives its tanks onto nearby infantry; your own units only crush when you drive them over infantry.
- **Fighting back:** a unit that is shot turns on its attacker if it is idle or attack-moving, unless its current target is already shooting back. AI units also drop their attack orders to do this; the player's own attack orders and move orders stand. Attack-moving and guarding units also switch from a harmless target (a building or a harvester) to an armed enemy in sight.
- **Production:** the cost is paid as progress is made, and progress stalls when money runs out. One building at a time; infantry and vehicles each have a queue of up to 9. Each extra barracks or war factory makes its queue 60% faster. Long-press an icon to cancel and get the money back.
- **Ore:** mined-out tiles slowly grow back, so the economy never runs dry.
- **Pathing:** flow fields (Dijkstra from the target, cached), plus straight-line moves when the way is clear, plus unit separation.
- **AI:** fixed opening build order, then power, turrets (up to the difficulty's limit), refineries and (hard only) a second barracks and war factory once it has money. It keeps its harvesters topped up and defends its base. It attacks in waves: each wave sends exactly the wave size (tanks first) and the rest stay home. Once its home army is `keep` units past the next wave's size, it stops training combat units. If it waits 100 s past an attack time without reaching the wave size, it attacks with what it has (at least 3 units). When a wave sets off, you get a radar warning.

  | | First attack | Waves | Gap | Kept at home | Sentry guns | Repairs above | AI production |
  |---|---|---|---|---|---|---|---|
  | 简单 easy | 6:00, 4 units | +1 each, up to 8 | 150 s | 2 | 2 | never | 55% |
  | 普通 normal | 4:30, 6 units | +2 each, up to 12 | 110 s | 4 | 3 | $2000 | 75% |
  | 困难 hard | 3:00, 8 units | +2 each, up to 16 | 90 s | 3 | 3 | $2000 | 80% |

  Tuned with `test/winrate.cjs`, against two stand-in players:
  - `CASUAL_PROXY` builds 35% slower, has 2 sentry guns and attacks every 100 s with everything. It beats easy and normal every time (in about 7 minutes) and loses to hard.
  - `PLAYER_PROXY` has a perfect build order and attacks every 75 s. It beat hard in 7 of 12 games. Results vary a lot between seeds, so use at least 12.
- **Base defence help:** when one of your buildings or harvesters is shot, your idle armed units within 10 tiles go after the attacker (and come back if they chase too far).
- **Explosions:**
  - Fireballs come from a procedural sprite sheet (`explosionSheet`: 2 variants × 22 frames of blobs that swell, rise and cool from white to orange to soot). Each fireball also gets a ground glow, sparks, smoke and, for small hits, a puff of dirt.
  - Bigger blasts add a shock ring, debris that arcs out trailing smoke, and screen shake when they're near the camera.
  - Destroyed vehicles leave a burnt wreck that burns and smokes for a few seconds, then fades.
  - A destroyed building goes off in a chain of blasts and one big one. It sinks into its rubble while blackening, and the rubble burns and smokes for 10 s.
- **Shroud:** unexplored ground is black. Once explored it stays fully visible, enemy units included, as in the classic games. The minimap works from the start.
- **Repair and sell:** select one of your buildings to get 维修 / 出售 buttons. Repair restores 5% of the building's health per second, and a full repair costs half its price; it pauses when money runs out. Selling takes two taps (the second shows the amount) and refunds half the price, scaled by health. The building packs up and 1-3 riflemen walk out. The AI repairs buildings below 70% health when it has the money.
- **Controls (touch):**
  - Selecting: tap a unit to select it; double-tap, or long-press it, to select all units of that type on screen (a double-tap on an MCV deploys it instead). To box-select, press and hold the ground until the ring fills (300 ms), then drag. A long press on empty ground clears the selection.
  - Commands: tap the ground to move, an enemy to attack, ore to send harvesters.
  - Camera: a quick one-finger drag pans, and a fling keeps the camera gliding; two fingers zoom; tapping the minimap jumps the camera.
  - The action bar at the bottom changes with the selection: 展开 (MCV), 停止 (units), 维修 / 出售 (your building), 收起 (construction yard), 取消选择. 全军 selects every combat unit.
  - Select a barracks or factory and tap the ground to set its rally point.
- **Layout:** on short landscape screens (under 520 px tall, i.e. phones) the sidebar shrinks to one narrow column, like the classic sidebar: money, time and power on top, the 建筑 / 部队 tabs, a small minimap (tap or drag it to move the camera), then one column of build icons that scrolls. Nothing covers the map. Buttons are 44 px tall and the camera starts closer. Tablets and foldables keep the full sidebar with the minimap in it.
- **Controls (mouse):** left-drag to box-select; right- or middle-drag to pan; the wheel zooms; right-click clears the selection or cancels placing.

## Still to do

1. Try it on real phones (frame rate on cheap phones, button sizes).
2. Campaign missions, superweapons, engineers, more unit types per side.
3. App icon, splash screen, store listing, privacy policy, then ads and "Remove ads" as in Block Crumble.
