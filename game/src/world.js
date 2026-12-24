// World geometry for the growing continent.
//
// The world is a 6x6 grid of districts. Each district is an island whose
// shoreline is a wobbled radial blob; unrisen districts exist only as a
// pale silhouette under the sea until a finished quest raises them.
// Towns, roads, bridges, scenery, collectibles and parked vehicles are
// all placed deterministically from the seed.

import { makeRng, clamp, distance } from "./rng.js";
import {
  DISTRICT_COLUMNS,
  DISTRICT_ROWS,
  COLLECTIBLE_KINDS,
  VEHICLE_DEFS,
} from "./catalog.js";

export const CELL = 920;
export const WORLD_WIDTH = DISTRICT_COLUMNS * CELL;
export const WORLD_HEIGHT = DISTRICT_ROWS * CELL;
export const ISLAND_RADIUS = 345;

// The six districts that start above the waves: a friendly cluster around
// Homecoming Green (index 14) so the first minutes already cross bridges.
export const START_RISEN = [8, 13, 14, 15, 20, 21];
export const HOME_DISTRICT = 14;

export function districtCenter(district) {
  return {
    x: district.col * CELL + CELL / 2,
    y: district.row * CELL + CELL / 2,
  };
}

// Shoreline radius in a given direction: three sine lobes per island so
// no two coasts match, but the shape is stable for a seed.
export function shorelineRadius(island, angle) {
  const wobble =
    Math.sin(angle * 3 + island.phaseA) * 0.13 +
    Math.sin(angle * 5 + island.phaseB) * 0.08 +
    Math.sin(angle * 2 + island.phaseC) * 0.06;
  return ISLAND_RADIUS * island.scale * (1 + wobble);
}

export function islandContains(island, x, y, margin = 0) {
  const dx = x - island.cx;
  const dy = y - island.cy;
  const dist = Math.hypot(dx, dy);
  if (dist > ISLAND_RADIUS * 1.35) return false;
  const angle = Math.atan2(dy, dx);
  return dist <= shorelineRadius(island, angle) - margin;
}

export function buildWorld(catalog, seed = 20261224) {
  const rng = makeRng(seed ^ 0x5eed);
  const islands = catalog.districts.map((district) => {
    const center = districtCenter(district);
    const islandRng = rng.fork("island-" + district.id);
    return {
      districtId: district.id,
      cx: center.x,
      cy: center.y,
      scale: islandRng.range(0.92, 1.05),
      phaseA: islandRng.range(0, Math.PI * 2),
      phaseB: islandRng.range(0, Math.PI * 2),
      phaseC: islandRng.range(0, Math.PI * 2),
      townAngle: islandRng.range(0, Math.PI * 2),
    };
  });

  // Landmarks: signature near the town heart, the rest ringed and
  // scattered over the island at readable spacing.
  const landmarkSpots = new Map();
  for (const landmark of catalog.landmarks) {
    const island = islands[landmark.districtId];
    const spotRng = rng.fork("landmark-spot-" + landmark.id);
    let x;
    let y;
    if (landmark.signature) {
      x = island.cx + Math.cos(island.townAngle) * 120;
      y = island.cy + Math.sin(island.townAngle) * 105 - 40;
    } else {
      const angle = spotRng.range(0, Math.PI * 2);
      const radius = ISLAND_RADIUS * island.scale * spotRng.range(0.25, 0.82);
      x = island.cx + Math.cos(angle) * radius;
      y = island.cy + Math.sin(angle) * radius * 0.92;
    }
    landmarkSpots.set(landmark.id, {
      x,
      y,
      scale: landmark.signature ? 1.5 : spotRng.range(0.8, 1.15),
      flip: spotRng.chance(0.5) ? -1 : 1,
    });
  }

  // Towns: a ring of houses around a plaza, plus a market row.
  const houses = [];
  for (const district of catalog.districts) {
    const island = islands[district.id];
    const townRng = rng.fork("town-" + district.id);
    const houseCount = 14;
    for (let i = 0; i < houseCount; i++) {
      const angle = (i / houseCount) * Math.PI * 2 + townRng.range(-0.12, 0.12);
      const radius = townRng.range(95, 185);
      houses.push({
        districtId: district.id,
        x: island.cx + Math.cos(angle) * radius,
        y: island.cy + Math.sin(angle) * radius * 0.9,
        w: townRng.range(44, 66),
        h: townRng.range(36, 52),
        roof: district.roof,
        wall: townRng.pick(["#fff6e5", "#ffe8c8", "#f7f3e8", "#ffe3d3", "#e8f4f8"]),
        chimney: townRng.chance(0.6),
        awning: townRng.chance(0.45),
        seed: townRng.nextFloat(),
      });
    }
  }

  // Scenery scatter per biome: trees, rocks, flowers, fields, lamps.
  const scenery = [];
  for (const district of catalog.districts) {
    const island = islands[district.id];
    const scatterRng = rng.fork("scenery-" + district.id);
    const treeCount = district.biome === "forest" || district.biome === "pine" ? 90 : 52;
    for (let i = 0; i < treeCount; i++) {
      const angle = scatterRng.range(0, Math.PI * 2);
      const radius = ISLAND_RADIUS * island.scale * Math.sqrt(scatterRng.nextFloat()) * 0.88;
      const x = island.cx + Math.cos(angle) * radius;
      const y = island.cy + Math.sin(angle) * radius * 0.92;
      if (distance(x, y, island.cx, island.cy) < 70) continue;
      scenery.push({
        kind: district.biome === "pine" || district.biome === "snow" ? "pine" : "tree",
        districtId: district.id,
        x,
        y,
        scale: scatterRng.range(0.75, 1.45),
        seed: scatterRng.nextFloat(),
      });
    }
    for (let i = 0; i < 26; i++) {
      const angle = scatterRng.range(0, Math.PI * 2);
      const radius = ISLAND_RADIUS * island.scale * scatterRng.range(0.55, 0.95);
      scenery.push({
        kind: scatterRng.pick(["rock", "bush", "flowers", "grass", "flowers"]),
        districtId: district.id,
        x: island.cx + Math.cos(angle) * radius,
        y: island.cy + Math.sin(angle) * radius * 0.92,
        scale: scatterRng.range(0.7, 1.3),
        seed: scatterRng.nextFloat(),
      });
    }
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      scenery.push({
        kind: "lamp",
        districtId: district.id,
        x: island.cx + Math.cos(angle) * 150,
        y: island.cy + Math.sin(angle) * 135,
        scale: 1,
        seed: scatterRng.nextFloat(),
      });
    }
    for (let i = 0; i < 5; i++) {
      const angle = scatterRng.range(0, Math.PI * 2);
      const radius = ISLAND_RADIUS * island.scale * scatterRng.range(0.45, 0.75);
      scenery.push({
        kind: "field",
        districtId: district.id,
        x: island.cx + Math.cos(angle) * radius,
        y: island.cy + Math.sin(angle) * radius * 0.92,
        scale: scatterRng.range(0.9, 1.5),
        seed: scatterRng.nextFloat(),
        rotation: scatterRng.range(0, Math.PI),
      });
    }
  }
  scenery.sort((a, b) => a.y - b.y);

  // Bridges join orthogonal neighbours; a bridge is walkable only when
  // both ends have risen, which is how growth visibly stitches the map.
  const bridges = [];
  for (const district of catalog.districts) {
    const island = islands[district.id];
    if (district.col + 1 < DISTRICT_COLUMNS) {
      const other = islands[district.id + 1];
      bridges.push({
        a: district.id,
        b: district.id + 1,
        x1: island.cx + ISLAND_RADIUS * island.scale * 0.82,
        y1: island.cy,
        x2: other.cx - ISLAND_RADIUS * other.scale * 0.82,
        y2: other.cy,
      });
    }
    if (district.row + 1 < DISTRICT_ROWS) {
      const other = islands[district.id + DISTRICT_COLUMNS];
      bridges.push({
        a: district.id,
        b: district.id + DISTRICT_COLUMNS,
        x1: island.cx,
        y1: island.cy + ISLAND_RADIUS * island.scale * 0.8,
        x2: other.cx,
        y2: other.cy - ISLAND_RADIUS * other.scale * 0.8,
      });
    }
  }

  // Collectibles: twelve sparkles per district, some on the shore.
  const collectibles = [];
  for (const district of catalog.districts) {
    const island = islands[district.id];
    const collectRng = rng.fork("collectibles-" + district.id);
    for (let i = 0; i < 12; i++) {
      const angle = collectRng.range(0, Math.PI * 2);
      const radius = ISLAND_RADIUS * island.scale * collectRng.range(0.2, 0.9);
      const kind = COLLECTIBLE_KINDS[(district.id + i) % COLLECTIBLE_KINDS.length];
      collectibles.push({
        id: district.id * 12 + i,
        districtId: district.id,
        kind: kind.kind,
        label: kind.label,
        color: kind.color,
        x: island.cx + Math.cos(angle) * radius,
        y: island.cy + Math.sin(angle) * radius * 0.92,
        taken: false,
        bobPhase: collectRng.range(0, Math.PI * 2),
      });
    }
  }

  // Parked vehicles: every district keeps a bicycle and a car by the
  // plaza, a boat at the shore, and every third district a glider.
  const vehicles = [];
  for (const district of catalog.districts) {
    const island = islands[district.id];
    const vehicleRng = rng.fork("vehicles-" + district.id);
    const spots = [
      { kind: "bicycle", x: island.cx + 70, y: island.cy + 58 },
      { kind: "car", x: island.cx - 86, y: island.cy + 72 },
      {
        kind: "boat",
        x: island.cx + Math.cos(island.townAngle + 2.4) * (ISLAND_RADIUS * island.scale + 46),
        y: island.cy + Math.sin(island.townAngle + 2.4) * (ISLAND_RADIUS * island.scale * 0.92 + 40),
      },
    ];
    if (district.id % 3 === 0) {
      spots.push({ kind: "glider", x: island.cx + 30, y: island.cy - 128 });
    }
    for (const spot of spots) {
      const def = VEHICLE_DEFS.find((v) => v.kind === spot.kind);
      vehicles.push({
        id: vehicles.length,
        districtId: district.id,
        kind: spot.kind,
        label: def.label,
        color: def.color,
        x: spot.x,
        y: spot.y,
        homeX: spot.x,
        homeY: spot.y,
        angle: vehicleRng.range(0, Math.PI * 2),
        occupied: false,
      });
    }
  }

  // Clouds drift over the whole world and cast soft shadows.
  const clouds = [];
  const cloudRng = rng.fork("clouds");
  for (let i = 0; i < 46; i++) {
    clouds.push({
      x: cloudRng.range(0, WORLD_WIDTH),
      y: cloudRng.range(0, WORLD_HEIGHT),
      scale: cloudRng.range(0.7, 1.9),
      speed: cloudRng.range(4, 11),
      seed: cloudRng.nextFloat(),
    });
  }

  return { islands, landmarkSpots, houses, scenery, bridges, collectibles, vehicles, clouds };
}

export function nearestDistrictId(world, catalog, x, y) {
  let best = 0;
  let bestDist = Infinity;
  for (const district of catalog.districts) {
    const island = world.islands[district.id];
    const d = distance(x, y, island.cx, island.cy);
    if (d < bestDist) {
      bestDist = d;
      best = district.id;
    }
  }
  return best;
}

export function bridgeAt(world, risen, x, y) {
  for (const bridge of world.bridges) {
    if (!risen.has(bridge.a) || !risen.has(bridge.b)) continue;
    const lengthSq = (bridge.x2 - bridge.x1) ** 2 + (bridge.y2 - bridge.y1) ** 2;
    const t = clamp(
      ((x - bridge.x1) * (bridge.x2 - bridge.x1) + (y - bridge.y1) * (bridge.y2 - bridge.y1)) / lengthSq,
      0,
      1,
    );
    const px = bridge.x1 + (bridge.x2 - bridge.x1) * t;
    const py = bridge.y1 + (bridge.y2 - bridge.y1) * t;
    if (distance(x, y, px, py) < 34) return bridge;
  }
  return null;
}

export function isLandAt(world, risen, x, y) {
  for (const id of risen) {
    if (islandContains(world.islands[id], x, y, 4)) return true;
  }
  return bridgeAt(world, risen, x, y) !== null;
}

export function isWaterAt(world, risen, x, y) {
  return !isLandAt(world, risen, x, y);
}

// Where the next continent rises: the unrisen district nearest to the
// risen frontier, so growth always feels connected to where you stand.
export function nextDistrictToRise(world, catalog, risen, fromX, fromY) {
  let best = null;
  let bestScore = Infinity;
  for (const district of catalog.districts) {
    if (risen.has(district.id)) continue;
    const island = world.islands[district.id];
    let frontierDist = Infinity;
    for (const id of risen) {
      const other = world.islands[id];
      frontierDist = Math.min(frontierDist, distance(island.cx, island.cy, other.cx, other.cy));
    }
    const playerDist = distance(island.cx, island.cy, fromX, fromY);
    const score = frontierDist * 1.6 + playerDist * 0.25;
    if (score < bestScore) {
      bestScore = score;
      best = district.id;
    }
  }
  return best;
}
