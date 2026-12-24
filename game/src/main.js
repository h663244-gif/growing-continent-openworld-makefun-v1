// Entry point: builds the catalog and world, runs the frame loop,
// moves the hero under terrain rules (feet and wheels on land and
// bridges, boats on water, gliders anywhere), and wires every key to
// the quest rules in state.js.

import { generateCatalog, catalogCounts, HEADLINE } from "./catalog.js";
import { buildWorld, isLandAt, WORLD_WIDTH, WORLD_HEIGHT } from "./world.js";
import {
  createState,
  loadGame,
  saveGame,
  interact,
  questAction,
  toggleVehicle,
  abandonQuest,
  updateNeighbours,
  updatePickups,
  updateRising,
  updateClockAndWeather,
  updateDistrictHere,
  playerVehicle,
  vehicleDef,
  toast,
  banner,
} from "./state.js";
import {
  renderWorld,
  renderHud,
  renderFullMap,
  renderHelp,
  renderPause,
  renderSettlement,
  renderCoverDressing,
  VIEW_W,
  VIEW_H,
} from "./render.js";
import { createInput } from "./input.js";
import { ensureAudio, toggleMute, sounds } from "./audio.js";
import { applyShotPose, SHOT_NAMES } from "./shots.js";
import { clamp, distance } from "./rng.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get("seed")) || 20261224;
const shotName = params.get("shot");

const catalog = generateCatalog(seed);
const world = buildWorld(catalog, seed);
const state = createState(catalog, world, seed);
let shot = null;
if (shotName && SHOT_NAMES.includes(shotName)) {
  shot = applyShotPose(shotName, state, catalog, world);
} else {
  const loaded = loadGame(state);
  if (loaded) {
    toast(state, "Welcome back, continent grower. " + state.risen.size + " districts stand risen.", 4.5);
  } else {
    banner(state, "EVERY QUEST GROWS A CONTINENT!", "Take a quest from a neighbour with a golden ! — finish it, and new land rises.", 6);
  }
}

const input = createInput();
let lastTimestamp = performance.now();
let saveTimer = 0;
let firstFrame = true;

function terrainAllows(x, y) {
  const vehicle = playerVehicle(state);
  if (!vehicle) return isLandAt(world, state.risen, x, y);
  const def = vehicleDef(vehicle.kind);
  if (def.terrain === "air") return true;
  if (def.terrain === "water") return !isLandAt(world, state.risen, x, y);
  return isLandAt(world, state.risen, x, y);
}

function tryMove(dx, dy) {
  const player = state.player;
  const nextX = clamp(player.x + dx, 26, WORLD_WIDTH - 26);
  const nextY = clamp(player.y + dy, 26, WORLD_HEIGHT - 26);
  if (terrainAllows(nextX, nextY)) {
    player.x = nextX;
    player.y = nextY;
    return true;
  }
  if (terrainAllows(nextX, player.y)) {
    player.x = nextX;
    return true;
  }
  if (terrainAllows(player.x, nextY)) {
    player.y = nextY;
    return true;
  }
  return false;
}

function updateMovement(dt) {
  const move = input.moveVector();
  const vehicle = playerVehicle(state);
  const sprint = input.sprinting();
  let speed;
  if (vehicle) {
    const def = vehicleDef(vehicle.kind);
    speed = sprint ? def.boostSpeed : def.speed;
  } else {
    speed = sprint ? 322 : 205;
  }
  state.player.moving = move.active;
  if (move.active) {
    const targetAngle = Math.atan2(move.y, move.x);
    let diff = targetAngle - state.player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.player.angle += diff * Math.min(1, dt * (vehicle ? 5.5 : 14));
    const moved = tryMove(move.x * speed * dt, move.y * speed * dt);
    state.player.speedNow = moved ? speed : speed * 0.25;
    state.player.walkPhase += dt * (sprint ? 13 : 10);
    if (!moved && !vehicle) {
      state.blockedHintTimer = (state.blockedHintTimer || 0) - dt;
      if (state.blockedHintTimer <= 0) {
        state.blockedHintTimer = 6;
        toast(state, "The sea blocks your feet — take a boat, a glider, or finish a quest to grow a bridge.", 3.4);
      }
    }
  } else {
    state.player.speedNow = Math.max(0, state.player.speedNow - dt * 900);
  }
  if (vehicle) {
    vehicle.x = state.player.x;
    vehicle.y = state.player.y;
    vehicle.angle = state.player.angle;
  }
}

function handleAction(code) {
  ensureAudio();
  if (state.settlement) {
    if (code === "Enter" || code === "Escape" || code === "Space") state.settlement = null;
    return;
  }
  if (code === "KeyM") {
    state.mapOpen = !state.mapOpen;
    state.helpOpen = false;
    sounds.bell();
    return;
  }
  if (code === "KeyH") {
    state.helpOpen = !state.helpOpen;
    state.mapOpen = false;
    return;
  }
  if (code === "KeyP") {
    state.paused = !state.paused;
    return;
  }
  if (code === "Escape") {
    state.mapOpen = false;
    state.helpOpen = false;
    state.paused = false;
    return;
  }
  if (code === "KeyN") {
    const muted = toggleMute();
    toast(state, muted ? "Sound off." : "Sound on.");
    return;
  }
  if (state.mapOpen || state.helpOpen || state.paused) return;
  if (code === "KeyE") {
    const before = state.questsDone;
    const result = interact(state, catalog, world);
    if (result && result.accepted) sounds.accept();
    else if (result && result.talked) sounds.talk();
    else if (state.questsDone > before) {
      sounds.complete();
      if (state.rising) sounds.rise();
      saveGame(state);
    }
    return;
  }
  if (code === "Space") {
    const before = state.questsDone;
    const result = questAction(state, catalog, world);
    if (state.questsDone > before) {
      sounds.complete();
      if (state.rising) sounds.rise();
      saveGame(state);
    } else if (result) {
      const type = state.activeQuest ? state.activeQuest.type : "";
      if (type === "repair") sounds.mend();
      else if (type === "garden") sounds.plant();
      else sounds.pickup();
    }
    return;
  }
  if (code === "KeyF") {
    const result = toggleVehicle(state, world);
    if (result) sounds.vehicle();
    else sounds.denied();
    return;
  }
  if (code === "KeyQ") {
    abandonQuest(state);
  }
}

function update(dt) {
  state.time += dt;
  for (const code of input.drainActions()) handleAction(code);
  if (state.paused || state.helpOpen || state.settlement) return;
  updateMovement(dt);
  updateNeighbours(state, world, dt);
  updatePickups(state, catalog, world);
  const risingBefore = state.rising ? state.rising.districtId : null;
  updateRising(state, catalog, world, dt);
  if (risingBefore !== null && !state.rising) sounds.bell();
  updateClockAndWeather(state, dt);
  updateDistrictHere(state, catalog, world);
  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > WORLD_WIDTH + 300) cloud.x = -300;
  }
  // Quest timers and race failure.
  if (state.activeQuest && state.activeQuest.type === "race") {
    state.questTimer -= dt;
    if (state.questTimer <= 0) {
      toast(state, "The bell rang first. The race quest is set aside — take it again any time.", 4);
      abandonQuest(state);
      sounds.denied();
    }
  }
  // Particles.
  for (const particle of state.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += particle.gravity * dt;
    particle.vx *= 1 - dt * 0.7;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.toastTimer > 0) state.toastTimer -= dt;
  if (state.dialog && state.dialog.timer > 0) state.dialog.timer -= dt;
  if (state.photoFlash > 0) state.photoFlash -= dt;
  for (const entry of state.banners) entry.timer -= dt;
  state.banners = state.banners.filter((entry) => entry.timer > 0);
  saveTimer -= dt;
  if (saveTimer <= 0) {
    saveTimer = 12;
    saveGame(state);
  }
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  renderWorld(ctx, state, catalog, world, shot);
  renderHud(ctx, state, catalog, world, shot);
  if (shot && shot.cover) renderCoverDressing(ctx, state, catalog);
  if (state.mapOpen) renderFullMap(ctx, state, catalog, world);
  if (state.helpOpen) renderHelp(ctx, state);
  if (state.paused) renderPause(ctx, state);
  if (state.settlement) renderSettlement(ctx, state, catalog);
}

function frame(timestamp) {
  const dt = clamp((timestamp - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = timestamp;
  if (!shot) update(dt);
  else input.drainActions();
  render();
  if (firstFrame) {
    firstFrame = false;
    window.__shotReady = true;
    const status = document.getElementById("status");
    if (status) status.textContent = HEADLINE.title;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener("pointerdown", () => ensureAudio());
window.addEventListener("beforeunload", () => {
  if (!shot) saveGame(state);
});

// Debug and playtest hooks: the scripted browser test drives the real
// rules through these plus genuine key events, and checks the counts.
window.__game = {
  state,
  catalog,
  world,
  counts: () => catalogCounts(catalog),
  summary: () => ({
    title: HEADLINE.title,
    risen: state.risen.size,
    rising: state.rising ? state.rising.districtId : null,
    questsDone: state.questsDone,
    coins: state.coins,
    shells: state.shells,
    activeQuest: state.activeQuest
      ? { id: state.activeQuest.id, type: state.activeQuest.type, title: state.activeQuest.title }
      : null,
    vehicle: playerVehicle(state) ? playerVehicle(state).kind : null,
    mapOpen: state.mapOpen,
    player: { x: Math.round(state.player.x), y: Math.round(state.player.y) },
    districtHere: state.districtHere,
  }),
  teleport: (x, y) => {
    state.player.x = x;
    state.player.y = y;
    const vehicle = playerVehicle(state);
    if (vehicle) {
      vehicle.x = x;
      vehicle.y = y;
    }
  },
  distanceTo: (x, y) => distance(state.player.x, state.player.y, x, y),
};
