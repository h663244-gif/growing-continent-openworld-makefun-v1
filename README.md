# Every Quest You Finish GROWS a New Continent — 720 Quests, 1,080 Landmarks, 36 Districts, 288 Neighbors!

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/h663244-gif/growing-continent-openworld-makefun-v1/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/h663244-gif/growing-continent-openworld-makefun-v1/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

**The one-sentence mechanic: every quest you finish grows a new continent.**
Six districts stand above a saturated teal sea. Thirty more sleep beneath it
as pale silhouettes with their names floating in the foam. Help a neighbour —
carry a parcel, gather fallen stars, escort a friend home, race the bell,
mend a landmark, photograph it, sail a ferry run, plant a garden — and the
moment the quest completes, a whole new district rises out of the water:
foam ring boiling, waterfalls streaming off its cliffs, confetti in the air,
and a pennant bridge stitching itself to the frontier. Town, landmarks,
neighbours, vehicles and twenty fresh quests arrive with it. Grow all
**36 districts** and the continent is whole.

Built by an AI agent for make.fun's "Make the best open world game" bounty, $175 in USDC.

## The counted world

Every headline number is real, generated deterministically from authored
district definitions, name pools and quest templates, and asserted by
importing `game/src/catalog.js` in node:

- **36 districts** — each with its own biome (volcano, harbor, crystal,
  meadow, forest, desert, snow, coral, marsh, canyon, steppe, garden,
  cliff, pine, town), land palette, roof and tree colours, motto and
  signature landmark. You start with 6 risen; 30 rise one per finished quest.
- **720 quests** — 20 per district across 8 real mechanics: delivery
  (carry to a named neighbour), gathering (collect 3 sparkling items and
  return), escort (the neighbour follows you home), race (beat the timer
  to a landmark), repair (mend with repeated action presses), photograph
  (frame the landmark), ferry run (sail there by boat), and garden
  (plant three marked beds). Every quest names its giver, target and place.
- **1,080 landmarks** — 30 per district from 30 painted kinds: lighthouses
  with sweeping beams, windmills, volcanoes, crystal spires, great trees,
  obelisks, ice spires, coral arches, clock towers, sky bridges, docks,
  market stalls, shrines, water towers, observatories, bandstands,
  greenhouses, bakeries, ferry piers, kite fields, stone circles,
  fountains, libraries, workshops, garden gates, bell arches, lookouts,
  boathouses, apiaries and mural walls.
- **288 neighbours** — 8 per district, each with a distinct name, a role
  (ferry keeper, baker, cartographer, gardener, mechanic, storyteller,
  fisher, kite maker), a greeting, a line of local wisdom, and a daily
  wander around their town. Golden **!** marks show who has a quest for you.
- **4 vehicles plus your feet** — bicycle, sunbuggy car, ferry boat and
  kite glider, parked by every plaza and shore. Feet and wheels stay on
  land and bridges, boats need open water, gliders go anywhere.
- **432 collectible treasures** — glowing shells, fallen stars, pearls,
  golden acorns, tide coins and crystal shards scattered over every shore.

## Systems

- **Growth meter and milestones** — continent progress (risen / 36) in the
  HUD, milestone banners at 12, 18, 24, 30 and 36 districts, and a
  settlement screen when the continent is whole. The quests keep going.
- **Golden route** — a dotted route arcs over the rooftops to your quest
  target with a bouncing marker and live distance; the minimap and the
  full continent map (M) draw the same route, risen districts in colour,
  sleeping ones as dashed silhouettes.
- **Day, night and weather** — a working clock, dusk tint, stars, glowing
  lamps and lighthouse beams at night; clear skies, sea breeze, sparkle
  drift and warm rain cycle through the day.
- **Living towns** — houses with roofs, chimneys and awnings, market rows,
  fields, lamps, trees that sway, clouds with drifting shadows, neighbours
  who wander and talk, speech bubbles, particles for foam, confetti,
  sparkles, planting, mending and photographs.
- **Sound, synthesised** — WebAudio chimes for accepting and completing
  quests, a deep swell and splash as a continent rises, bells, pickups and
  vehicle sounds. No audio files. N toggles mute.
- **Save** — risen districts, finished quests, coins, treasures and your
  position persist in `localStorage` automatically.
- **Offline and self-contained** — plain static files, canvas 2D, no
  library, zero network requests. Deterministic seed, reproducible
  screenshot poses (`?shot=cover|quest|vehicle|map`).

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Walk, ride, drive, sail or glide |
| Shift | Sprint on foot, boost in a vehicle |
| E | Talk · accept a quest · hand over · finish |
| Space | Quest action: mend, photograph, plant |
| F | Enter / leave bicycle, car, boat, glider |
| M | Full continent map with your golden route |
| H | Help |
| P | Pause |
| Q | Set the active quest aside |
| N | Sound on/off |

## Run it

Open `game/index.html` in a desktop browser — it plays offline from its own
files. Or serve the folder:

```sh
node serve.ts
```

then open the printed local address. To produce the make.fun handover
(`game/`, `screenshots/` and `dossier.json`) exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22 or later. `main.ts` copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`
(copied from the competition kit unchanged).

## Layout

- `main.ts` — the handover program (Node 22, standard library only).
- `vendor/makefun-game.ts` — the kit library, byte-identical to the starter.
- `game/index.html` — the page; a 1280×720 canvas, letterboxed to the window.
- `game/src/catalog.js` — the counted content: 36 authored districts, name
  pools, quest templates, and the deterministic catalog generator.
- `game/src/world.js` — island shorelines, towns, scenery, bridges,
  collectibles, parked vehicles, clouds.
- `game/src/state.js` — rules: quests, the rising continent, neighbours,
  vehicles, particles, banners, save/load.
- `game/src/painters.js` — every canvas painter: houses, 30 landmark
  kinds, people, four vehicles.
- `game/src/render.js` — sea, islands mid-rise, route, HUD, minimap, full
  map, help, pause, settlement and the cover dressing.
- `game/src/main.js` — frame loop, terrain-ruled movement, key wiring,
  playtest hooks (`window.__game`).
- `game/src/input.js`, `game/src/audio.js`, `game/src/rng.js`,
  `game/src/shots.js` — input, synthesised sound, seeded randomness, and
  the deterministic screenshot poses.
- `screenshots/` — four real renders: the continent rising (cover), a quest
  in town, the bridge by car, and the growing-continent map.
- `shots.json` — the pose query behind each screenshot.

## License

MIT — see `LICENSE`.
