// Game state and rules: the player, neighbours, quests, vehicles, the
// rising-continent animation, particles, banners, and the save file.
//
// The one-sentence mechanic lives here: finish any quest and a whole new
// district rises from the sea — town, landmarks, neighbours, quests and
// all — with foam, confetti and a bridge stitching it to the frontier.

import { makeRng, clamp, distance, easeOutCubic } from "./rng.js";
import { VEHICLE_DEFS, MILESTONES, WEATHER_KINDS } from "./catalog.js";
import {
  START_RISEN,
  HOME_DISTRICT,
  CELL,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  islandContains,
  isLandAt,
  nextDistrictToRise,
  nearestDistrictId,
} from "./world.js";

export const SAVE_KEY = "growing-continent-save-v1";

export function createState(catalog, world, seed = 20261224) {
  const home = world.islands[HOME_DISTRICT];
  const rng = makeRng(seed ^ 0x9a7e);
  const neighbours = catalog.neighbours.map((person) => {
    const island = world.islands[person.districtId];
    const angle = (person.slot / 8) * Math.PI * 2 + rng.range(-0.3, 0.3);
    const radius = rng.range(55, 165);
    return {
      ...person,
      x: island.cx + Math.cos(angle) * radius,
      y: island.cy + Math.sin(angle) * radius * 0.9,
      homeX: island.cx + Math.cos(angle) * radius,
      homeY: island.cy + Math.sin(angle) * radius * 0.9,
      angle: rng.range(0, Math.PI * 2),
      wanderTimer: rng.range(1, 5),
      targetX: island.cx,
      targetY: island.cy,
      walkPhase: rng.range(0, Math.PI * 2),
      moving: false,
      bubble: "",
      bubbleTimer: 0,
    };
  });

  return {
    seed,
    time: 0,
    clockMinutes: 9 * 60 + 24,
    weather: "clear",
    weatherTimer: 75,
    risen: new Set(START_RISEN),
    rising: null,
    player: {
      x: home.cx,
      y: home.cy + 40,
      angle: -Math.PI / 2,
      walkPhase: 0,
      moving: false,
      speedNow: 0,
      vehicleId: null,
      carrying: "",
    },
    neighbours,
    vehicles: world.vehicles.map((v) => ({ ...v })),
    collectibles: world.collectibles.map((c) => ({ ...c })),
    completedQuests: new Set(),
    activeQuest: null,
    questProgress: 0,
    questTimer: 0,
    questSpots: [],
    escortId: null,
    coins: 0,
    shells: 0,
    questsDone: 0,
    districtsRisen: START_RISEN.length,
    particles: [],
    banners: [],
    toast: "",
    toastTimer: 0,
    dialog: null,
    mode: "play",
    mapOpen: false,
    helpOpen: false,
    paused: false,
    settlement: null,
    districtHere: HOME_DISTRICT,
    districtBannerTimer: 0,
    photoFlash: 0,
    rng,
  };
}

export function vehicleDef(kind) {
  return VEHICLE_DEFS.find((v) => v.kind === kind);
}

export function playerVehicle(state) {
  if (state.player.vehicleId === null) return null;
  return state.vehicles.find((v) => v.id === state.player.vehicleId) || null;
}

export function toast(state, text, seconds = 3.2) {
  state.toast = text;
  state.toastTimer = seconds;
}

export function banner(state, title, line, seconds = 4.5) {
  state.banners.push({ title, line, timer: seconds, maxTimer: seconds });
}

export function burst(state, x, y, options = {}) {
  const count = options.count || 26;
  const colors = options.colors || ["#ffe066", "#ff9f1c", "#2ec4b6", "#ff7b9c", "#ffffff"];
  for (let i = 0; i < count; i++) {
    const angle = state.rng.range(0, Math.PI * 2);
    const speed = state.rng.range(30, options.speed || 190);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (options.lift || 60),
      life: state.rng.range(0.7, 1.8),
      maxLife: 1.8,
      size: state.rng.range(2.5, 6.5),
      color: colors[i % colors.length],
      gravity: options.gravity ?? 150,
      shape: options.shape || "rect",
    });
  }
}

export function foamRing(state, island, count = 90) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + state.rng.range(-0.05, 0.05);
    const radius = 345 * island.scale * state.rng.range(0.92, 1.08);
    state.particles.push({
      x: island.cx + Math.cos(angle) * radius,
      y: island.cy + Math.sin(angle) * radius * 0.94,
      vx: Math.cos(angle) * state.rng.range(18, 55),
      vy: Math.sin(angle) * state.rng.range(14, 42),
      life: state.rng.range(1.2, 2.6),
      maxLife: 2.6,
      size: state.rng.range(5, 13),
      color: "#ffffff",
      gravity: -12,
      shape: "foam",
    });
  }
}

export function availableQuestsIn(state, catalog, districtId) {
  return catalog.quests.filter(
    (q) =>
      q.districtId === districtId &&
      !state.completedQuests.has(q.id) &&
      (!state.activeQuest || state.activeQuest.id !== q.id),
  );
}

export function questGiversHere(state, catalog) {
  const ids = new Set();
  for (const districtId of state.risen) {
    for (const quest of availableQuestsIn(state, catalog, districtId)) {
      ids.add(quest.giverId);
    }
  }
  return ids;
}

export function questTargetPoint(state, catalog, world) {
  const quest = state.activeQuest;
  if (!quest) return null;
  if (quest.type === "collect" && state.questProgress < quest.needed) {
    const spot = state.questSpots.find((s) => !s.done);
    if (spot) return { x: spot.x, y: spot.y, label: quest.item };
  }
  if (quest.type === "garden" && state.questProgress < quest.needed) {
    const spot = state.questSpots.find((s) => !s.done);
    if (spot) return { x: spot.x, y: spot.y, label: "garden bed" };
  }
  if (quest.type === "deliver" || quest.type === "escort") {
    const person = state.neighbours[quest.targetNeighbourId];
    return { x: person.x, y: person.y, label: person.name };
  }
  if (quest.type === "collect") {
    const giver = state.neighbours[quest.giverId];
    return { x: giver.x, y: giver.y, label: giver.name };
  }
  const spot = world.landmarkSpots.get(quest.landmarkId);
  const landmark = catalog.landmarks[quest.landmarkId];
  return { x: spot.x, y: spot.y, label: landmark.name };
}

export function acceptQuest(state, catalog, world, quest) {
  state.activeQuest = quest;
  state.questProgress = 0;
  state.questTimer = quest.timeLimit || 0;
  state.questSpots = [];
  state.escortId = null;
  const island = world.islands[quest.districtId];
  if (quest.type === "deliver") {
    state.player.carrying = quest.item;
  }
  if (quest.type === "collect" || quest.type === "garden") {
    for (let i = 0; i < quest.needed; i++) {
      const angle = state.rng.range(0, Math.PI * 2);
      const radius = state.rng.range(90, 265);
      state.questSpots.push({
        x: island.cx + Math.cos(angle) * radius,
        y: island.cy + Math.sin(angle) * radius * 0.92,
        done: false,
      });
    }
  }
  if (quest.type === "escort") {
    state.escortId = quest.targetNeighbourId;
    const person = state.neighbours[quest.targetNeighbourId];
    person.bubble = "Lead the way, friend!";
    person.bubbleTimer = 3;
  }
  const giver = state.neighbours[quest.giverId];
  giver.bubble = "Thank you! Follow the golden route.";
  giver.bubbleTimer = 3.4;
  toast(state, "Quest accepted: " + quest.title, 3.6);
  burst(state, giver.x, giver.y - 30, { count: 16, speed: 120, shape: "spark" });
}

export function abandonQuest(state) {
  if (!state.activeQuest) return;
  toast(state, "Quest set aside: " + state.activeQuest.title);
  state.activeQuest = null;
  state.questSpots = [];
  state.escortId = null;
  state.player.carrying = "";
}

// The heart of the game. Completing a quest pays coins, then — if any
// district still sleeps under the sea — raises the next continent.
export function completeQuest(state, catalog, world) {
  const quest = state.activeQuest;
  if (!quest) return null;
  state.completedQuests.add(quest.id);
  state.questsDone += 1;
  state.coins += quest.reward;
  state.activeQuest = null;
  state.questSpots = [];
  state.escortId = null;
  state.player.carrying = "";
  const giver = state.neighbours[quest.giverId];
  giver.bubble = "Wonderful! Feel that? The world is growing!";
  giver.bubbleTimer = 4;
  burst(state, state.player.x, state.player.y - 24, { count: 42, speed: 240 });
  toast(state, "Quest complete! +" + quest.reward + " coins — " + quest.title, 4);

  const nextId = nextDistrictToRise(world, catalog, state.risen, state.player.x, state.player.y);
  if (nextId !== null && !state.rising) {
    state.rising = { districtId: nextId, t: 0, duration: 3.4 };
    const district = catalog.districts[nextId];
    banner(state, "A NEW CONTINENT RISES!", district.name + " — " + district.motto, 5.2);
    return { quest, risingDistrictId: nextId };
  }
  if (state.risen.size >= catalog.districts.length) {
    banner(state, "THE CONTINENT, WHOLE", "All 36 districts risen. Keep helping — the quests go on.", 5);
  }
  return { quest, risingDistrictId: null };
}

export function updateRising(state, catalog, world, dt) {
  if (!state.rising) return;
  const rising = state.rising;
  rising.t += dt / rising.duration;
  const island = world.islands[rising.districtId];
  if (state.rng.chance(0.85)) foamRing(state, island, 7);
  if (rising.t >= 1) {
    state.risen.add(rising.districtId);
    state.districtsRisen = state.risen.size;
    state.rising = null;
    foamRing(state, island, 130);
    burst(state, island.cx, island.cy - 60, { count: 90, speed: 320, lift: 130 });
    const district = catalog.districts[rising.districtId];
    toast(state, district.name + " has risen! New neighbours, landmarks and quests await.", 5);
    const milestone = MILESTONES.find((m) => m.risen === state.risen.size);
    if (milestone) {
      banner(state, milestone.title.toUpperCase(), milestone.line, 5.5);
      if (milestone.risen >= 36) {
        state.settlement = { title: milestone.title, line: milestone.line };
      }
    }
    saveGame(state);
  }
}

export function riseProgress(state, districtId) {
  if (state.risen.has(districtId)) return 1;
  if (state.rising && state.rising.districtId === districtId) {
    return easeOutCubic(clamp(state.rising.t, 0, 1));
  }
  return 0;
}

export function nearestNeighbour(state, x, y, maxDist = 64) {
  let best = null;
  let bestDist = maxDist;
  for (const person of state.neighbours) {
    if (!state.risen.has(person.districtId)) continue;
    const d = distance(x, y, person.x, person.y);
    if (d < bestDist) {
      bestDist = d;
      best = person;
    }
  }
  return best;
}

export function nearestVehicle(state, x, y, maxDist = 78) {
  let best = null;
  let bestDist = maxDist;
  for (const vehicle of state.vehicles) {
    if (vehicle.occupied) continue;
    if (!state.risen.has(vehicle.districtId) && vehicle.kind !== "boat") continue;
    const d = distance(x, y, vehicle.x, vehicle.y);
    if (d < bestDist) {
      bestDist = d;
      best = vehicle;
    }
  }
  return best;
}

export function toggleVehicle(state, world) {
  const current = playerVehicle(state);
  if (current) {
    current.occupied = false;
    state.player.vehicleId = null;
    const exitAngle = current.angle + Math.PI / 2;
    const exitX = current.x + Math.cos(exitAngle) * 44;
    const exitY = current.y + Math.sin(exitAngle) * 44;
    if (current.kind === "boat" || current.kind === "glider" || isLandAt(world, state.risen, exitX, exitY)) {
      state.player.x = clamp(exitX, 30, WORLD_WIDTH - 30);
      state.player.y = clamp(exitY, 30, WORLD_HEIGHT - 30);
    }
    toast(state, "You step out of the " + current.label + ".");
    return { exited: current };
  }
  const vehicle = nearestVehicle(state, state.player.x, state.player.y);
  if (!vehicle) {
    toast(state, "No vehicle nearby. Bicycles, cars, boats and gliders wait by every plaza.");
    return null;
  }
  vehicle.occupied = true;
  state.player.vehicleId = vehicle.id;
  state.player.x = vehicle.x;
  state.player.y = vehicle.y;
  state.player.angle = vehicle.angle;
  toast(state, "Riding the " + vehicle.label + " — Shift to boost, F to step out.");
  burst(state, vehicle.x, vehicle.y - 18, { count: 14, speed: 110, shape: "spark" });
  return { entered: vehicle };
}

// E key: talk, accept, hand over, finish — context decides.
export function interact(state, catalog, world) {
  const quest = state.activeQuest;
  const target = questTargetPoint(state, catalog, world);
  if (quest && target) {
    const near = distance(state.player.x, state.player.y, target.x, target.y);
    if (quest.type === "deliver" && near < 70) return completeQuest(state, catalog, world);
    if (quest.type === "collect" && state.questProgress >= quest.needed && near < 70) {
      return completeQuest(state, catalog, world);
    }
    if (quest.type === "escort" && near < 76) {
      const escort = state.neighbours[state.escortId];
      if (escort && distance(escort.x, escort.y, target.x, target.y) < 110) {
        return completeQuest(state, catalog, world);
      }
      toast(state, "Wait for " + state.neighbours[quest.targetNeighbourId].name + " to catch up.");
      return null;
    }
    if (quest.type === "race" && near < 80) return completeQuest(state, catalog, world);
    if (quest.type === "ferry" && near < 95) {
      const vehicle = playerVehicle(state);
      if (vehicle && vehicle.kind === "boat") return completeQuest(state, catalog, world);
      toast(state, "This crossing wants a boat under you. Sail here, then press E.");
      return null;
    }
  }
  const person = nearestNeighbour(state, state.player.x, state.player.y);
  if (person) {
    if (!quest) {
      const offers = availableQuestsIn(state, catalog, person.districtId).filter(
        (q) => q.giverId === person.id,
      );
      if (offers.length > 0) {
        acceptQuest(state, catalog, world, offers[0]);
        return { accepted: offers[0] };
      }
    }
    person.bubble = person.greeting + " " + person.line;
    person.bubbleTimer = 5;
    state.dialog = { name: person.name + " · " + person.role, text: person.greeting + " " + person.line, timer: 5 };
    return { talked: person };
  }
  toast(state, "Find a neighbour with a golden ! to take a quest. Every quest grows the world.");
  return null;
}

// Space key: the quest action verb (mend, photograph, plant, gather).
export function questAction(state, catalog, world) {
  const quest = state.activeQuest;
  if (!quest) {
    burst(state, state.player.x, state.player.y - 26, { count: 10, speed: 90, shape: "spark" });
    return null;
  }
  const target = questTargetPoint(state, catalog, world);
  if (!target) return null;
  const near = distance(state.player.x, state.player.y, target.x, target.y);
  if (quest.type === "repair") {
    if (near > 96) {
      toast(state, "Stand beside the landmark to mend it.");
      return null;
    }
    state.questProgress += 1;
    burst(state, target.x, target.y - 40, { count: 18, speed: 150, shape: "spark" });
    toast(state, "Mending… " + state.questProgress + " / " + quest.needed);
    if (state.questProgress >= quest.needed) return completeQuest(state, catalog, world);
    return { progress: state.questProgress };
  }
  if (quest.type === "photograph") {
    if (near > 150) {
      toast(state, "Get closer to frame the photograph.");
      return null;
    }
    state.photoFlash = 0.35;
    burst(state, target.x, target.y - 50, { count: 22, speed: 130, shape: "spark" });
    return completeQuest(state, catalog, world);
  }
  if (quest.type === "garden") {
    const spot = state.questSpots.find((s) => !s.done);
    if (!spot || distance(state.player.x, state.player.y, spot.x, spot.y) > 70) {
      toast(state, "Stand on a marked garden bed to plant.");
      return null;
    }
    spot.done = true;
    state.questProgress += 1;
    burst(state, spot.x, spot.y - 14, { count: 24, speed: 140, colors: ["#7bc47f", "#f9c5d5", "#ffe066"] });
    toast(state, "Planted! " + state.questProgress + " / " + quest.needed + " beds");
    if (state.questProgress >= quest.needed) return completeQuest(state, catalog, world);
    return { progress: state.questProgress };
  }
  burst(state, state.player.x, state.player.y - 26, { count: 10, speed: 90, shape: "spark" });
  return null;
}

export function updateNeighbours(state, world, dt) {
  for (const person of state.neighbours) {
    if (person.bubbleTimer > 0) person.bubbleTimer -= dt;
    if (!state.risen.has(person.districtId)) continue;
    const island = world.islands[person.districtId];
    if (state.escortId === person.id) {
      const dx = state.player.x - person.x;
      const dy = state.player.y - person.y;
      const d = Math.hypot(dx, dy);
      if (d > 54) {
        const speed = Math.min(250, 90 + d * 0.9);
        person.x += (dx / d) * speed * dt;
        person.y += (dy / d) * speed * dt;
        person.angle = Math.atan2(dy, dx);
        person.moving = true;
        person.walkPhase += dt * 11;
      } else {
        person.moving = false;
      }
      continue;
    }
    person.wanderTimer -= dt;
    if (person.wanderTimer <= 0) {
      person.wanderTimer = state.rng.range(2.5, 6.5);
      const angle = state.rng.range(0, Math.PI * 2);
      const radius = state.rng.range(30, 210);
      person.targetX = island.cx + Math.cos(angle) * radius;
      person.targetY = island.cy + Math.sin(angle) * radius * 0.9;
    }
    const dx = person.targetX - person.x;
    const dy = person.targetY - person.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      const speed = 52;
      person.x += (dx / d) * speed * dt;
      person.y += (dy / d) * speed * dt;
      person.angle = Math.atan2(dy, dx);
      person.moving = true;
      person.walkPhase += dt * 8;
    } else {
      person.moving = false;
    }
    if (!islandContains(island, person.x, person.y, 26)) {
      person.x += (island.cx - person.x) * dt * 1.4;
      person.y += (island.cy - person.y) * dt * 1.4;
    }
  }
}

export function updatePickups(state, catalog, world) {
  for (const item of state.collectibles) {
    if (item.taken || !state.risen.has(item.districtId)) continue;
    if (distance(state.player.x, state.player.y, item.x, item.y) < 40) {
      item.taken = true;
      state.shells += 1;
      state.coins += 3;
      burst(state, item.x, item.y - 12, { count: 14, speed: 120, colors: [item.color, "#ffffff"] });
      toast(state, item.label + " collected! (" + state.shells + " treasures)", 2.2);
    }
  }
  const quest = state.activeQuest;
  if (quest && quest.type === "collect" && state.questProgress < quest.needed) {
    for (const spot of state.questSpots) {
      if (spot.done) continue;
      if (distance(state.player.x, state.player.y, spot.x, spot.y) < 46) {
        spot.done = true;
        state.questProgress += 1;
        burst(state, spot.x, spot.y - 16, { count: 20, speed: 150 });
        toast(state, "Gathered " + quest.item + ": " + state.questProgress + " / " + quest.needed, 2.6);
        if (state.questProgress >= quest.needed) {
          toast(state, "That is all of them — return to " + state.neighbours[quest.giverId].name + ".", 3.6);
        }
      }
    }
  }
  void catalog;
  void world;
}

export function updateClockAndWeather(state, dt) {
  state.clockMinutes = (state.clockMinutes + dt * 2.2) % (24 * 60);
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = state.rng.range(55, 110);
    const totalWeight = WEATHER_KINDS.reduce((sum, w) => sum + w.weight, 0);
    let roll = state.rng.range(0, totalWeight);
    for (const entry of WEATHER_KINDS) {
      roll -= entry.weight;
      if (roll <= 0) {
        state.weather = entry.kind;
        break;
      }
    }
    const label = WEATHER_KINDS.find((w) => w.kind === state.weather).label;
    toast(state, "Weather: " + label, 2.4);
  }
}

export function daylightFactor(state) {
  const hour = state.clockMinutes / 60;
  if (hour >= 7 && hour <= 17.5) return 1;
  if (hour > 17.5 && hour < 20) return 1 - (hour - 17.5) / 2.5 * 0.72;
  if (hour >= 5 && hour < 7) return 0.28 + (hour - 5) / 2 * 0.72;
  return 0.28;
}

export function updateDistrictHere(state, catalog, world) {
  const id = nearestDistrictId(world, catalog, state.player.x, state.player.y);
  if (id !== state.districtHere && state.risen.has(id)) {
    state.districtHere = id;
    state.districtBannerTimer = 3.4;
  } else if (state.districtBannerTimer > 0) {
    state.districtBannerTimer -= 1 / 60;
  }
  return id;
}

export function saveGame(state) {
  try {
    const data = {
      risen: [...state.risen],
      completedQuests: [...state.completedQuests],
      coins: state.coins,
      shells: state.shells,
      questsDone: state.questsDone,
      player: { x: state.player.x, y: state.player.y },
      takenCollectibles: state.collectibles.filter((c) => c.taken).map((c) => c.id),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!Array.isArray(data.risen) || data.risen.length === 0) return false;
    state.risen = new Set(data.risen);
    state.districtsRisen = state.risen.size;
    state.completedQuests = new Set(data.completedQuests || []);
    state.coins = data.coins || 0;
    state.shells = data.shells || 0;
    state.questsDone = data.questsDone || 0;
    if (data.player) {
      state.player.x = clamp(data.player.x, 40, WORLD_WIDTH - 40);
      state.player.y = clamp(data.player.y, 40, WORLD_HEIGHT - 40);
    }
    const taken = new Set(data.takenCollectibles || []);
    for (const item of state.collectibles) item.taken = taken.has(item.id);
    return true;
  } catch {
    return false;
  }
}

export function resetSave(state, catalog, world) {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Storage may be unavailable; the in-memory reset still applies.
  }
  const fresh = createState(catalog, world, state.seed);
  Object.assign(state, fresh);
  toast(state, "A fresh sea, six districts, and every quest still to grow.");
}

export { CELL };
