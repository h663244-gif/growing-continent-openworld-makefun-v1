// Deterministic screenshot poses (?shot=cover|quest|vehicle|map).
// Each pose arranges the real game state — risen districts, an active
// quest with its golden route, a vehicle under the hero, a continent
// mid-rise — and freezes time, so screenshots are honest renders of the
// game's own code, reproducible from the seed.

import { acceptQuest, burst, foamRing, toast } from "./state.js";
import { HOME_DISTRICT } from "./world.js";

export const SHOT_NAMES = ["cover", "quest", "vehicle", "map"];

function riseDistricts(state, ids) {
  for (const id of ids) state.risen.add(id);
  state.districtsRisen = state.risen.size;
}

function giveQuest(state, catalog, world, questId) {
  const quest = catalog.quests[questId];
  acceptQuest(state, catalog, world, quest);
  state.toast = "";
  state.toastTimer = 0;
  state.banners = [];
  return quest;
}

function placePlayer(state, x, y, angle) {
  state.player.x = x;
  state.player.y = y;
  state.player.angle = angle;
  state.player.moving = false;
  state.player.speedNow = 0;
}

function parkVehicle(state, kind, districtId, x, y, angle) {
  const vehicle = state.vehicles.find((v) => v.kind === kind && v.districtId === districtId);
  if (vehicle) {
    vehicle.x = x;
    vehicle.y = y;
    vehicle.angle = angle;
  }
  return vehicle;
}

// Cover: the mechanic mid-action. A finished quest has just raised
// Saltwind Steppe (district 16); it climbs out of the teal sea filling
// the right half of the frame, foam ring boiling, bridge stitching
// itself from Orchard of Bells, hero and sunbuggy in the foreground.
function poseCover(state, catalog, world) {
  riseDistricts(state, [9, 10, 19]);
  const risingIsland = world.islands[16];
  const homeIsland = world.islands[15];
  state.rising = { districtId: 16, t: 0.42, duration: 3.4 };
  state.questsDone = 4;
  state.coins = 186;
  state.shells = 23;
  state.districtHere = 15;
  state.clockMinutes = 10 * 60 + 12;
  state.weather = "clear";
  giveQuest(state, catalog, world, 15 * 20 + 1);
  for (const person of state.neighbours) person.bubbleTimer = 0;
  // Foreground actors pushed into frame and scaled up (cover round 4):
  // hero ~113px tall at screen (270, 535), bicycle up the shore path,
  // and the sunbuggy out on the forming bridge, floating planks and
  // sparkles carrying the eye across the gap to the rising shore.
  placePlayer(state, homeIsland.cx + 306, homeIsland.cy + 163, 0.35);
  parkVehicle(state, "car", 15, homeIsland.cx + 371, homeIsland.cy - 2, 0.05);
  parkVehicle(state, "bicycle", 15, homeIsland.cx + 150, homeIsland.cy + 96, -0.4);
  parkVehicle(state, "boat", 15, homeIsland.cx + 420, homeIsland.cy + 300, -0.7);
  foamRing(state, risingIsland, 230);
  burst(state, risingIsland.cx, risingIsland.cy - 190, { count: 90, speed: 320, lift: 170 });
  burst(state, state.player.x, state.player.y - 40, { count: 30, speed: 180 });
  return {
    cover: true,
    heroScale: 1.8,
    camera: {
      x: risingIsland.cx - 884,
      y: risingIsland.cy - 372,
      zoom: 1,
    },
  };
}

// Quest: Homecoming Green plaza, neighbours with golden marks, an active
// delivery with its route arcing across town, houses and clock tower.
function poseQuest(state, catalog, world) {
  const home = world.islands[HOME_DISTRICT];
  state.questsDone = 2;
  state.coins = 74;
  state.shells = 9;
  state.districtHere = HOME_DISTRICT;
  state.clockMinutes = 9 * 60 + 24;
  state.weather = "breeze";
  const quest = giveQuest(state, catalog, world, HOME_DISTRICT * 20 + 2);
  const giver = state.neighbours[quest.giverId];
  placePlayer(state, home.cx - 128, home.cy + 148, -0.7);
  parkVehicle(state, "bicycle", HOME_DISTRICT, home.cx + 120, home.cy + 96, 0.4);
  parkVehicle(state, "car", HOME_DISTRICT, home.cx - 150, home.cy + 118, -0.15);
  burst(state, giver.x, giver.y - 60, { count: 18, speed: 130, shape: "spark" });
  return {
    camera: { x: home.cx - 640, y: home.cy - 380, zoom: 1 },
  };
}

// Vehicle: the sunbuggy mid-bridge between two risen districts, race
// quest running, boat below, glider parked on the far shore.
function poseVehicle(state, catalog, world) {
  riseDistricts(state, [9, 19]);
  const west = world.islands[14];
  const east = world.islands[15];
  state.questsDone = 7;
  state.coins = 243;
  state.shells = 31;
  state.districtHere = 15;
  state.clockMinutes = 16 * 60 + 40;
  state.weather = "clear";
  giveQuest(state, catalog, world, 15 * 20 + 4);
  for (const person of state.neighbours) person.bubbleTimer = 0;
  state.questTimer = 31.4;
  const bridgeX = (west.cx + east.cx) / 2;
  const car = parkVehicle(state, "car", 15, bridgeX - 40, west.cy + 6, 0.03);
  if (car) {
    car.occupied = true;
    state.player.vehicleId = car.id;
  }
  placePlayer(state, bridgeX - 40, west.cy + 6, 0.03);
  state.player.moving = true;
  state.player.speedNow = 512;
  parkVehicle(state, "boat", 14, bridgeX + 150, west.cy + 206, -0.5);
  parkVehicle(state, "glider", 15, east.cx - 262, east.cy - 86, 0.8);
  parkVehicle(state, "bicycle", 14, west.cx + 250, west.cy + 120, 0.2);
  return {
    camera: { x: bridgeX - 640, y: west.cy - 404, zoom: 1 },
  };
}

// Map: fourteen districts risen, the rest sleeping silhouettes, golden
// route to the active quest target, ledger of the world so far.
function poseMap(state, catalog, world) {
  riseDistricts(state, [2, 3, 7, 9, 10, 16, 19, 22]);
  state.questsDone = 9;
  state.coins = 318;
  state.shells = 44;
  state.districtHere = HOME_DISTRICT;
  state.clockMinutes = 11 * 60 + 5;
  state.weather = "clear";
  giveQuest(state, catalog, world, 16 * 20 + 0);
  const home = world.islands[HOME_DISTRICT];
  placePlayer(state, home.cx + 40, home.cy + 60, -0.6);
  state.mapOpen = true;
  return {
    camera: { x: home.cx - 640, y: home.cy - 360, zoom: 1 },
  };
}

export function applyShotPose(name, state, catalog, world) {
  state.time = 12.5;
  state.particles = [];
  state.banners = [];
  state.toast = "";
  state.toastTimer = 0;
  state.dialog = null;
  if (name === "cover") return poseCover(state, catalog, world);
  if (name === "quest") return poseQuest(state, catalog, world);
  if (name === "vehicle") return poseVehicle(state, catalog, world);
  if (name === "map") return poseMap(state, catalog, world);
  return null;
}
