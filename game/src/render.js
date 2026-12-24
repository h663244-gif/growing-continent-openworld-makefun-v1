// World and HUD rendering.
//
// The look is deliberate winner-cover chemistry: saturated teal sea
// against orange-gold land, dense real HUD in every corner, and the
// rising continent always the biggest thing on screen when it happens.

import { clamp, distance, formatCount } from "./rng.js";
import { CELL, WORLD_WIDTH, WORLD_HEIGHT, shorelineRadius } from "./world.js";
import { questTargetPoint, questGiversHere, playerVehicle, daylightFactor, riseProgress } from "./state.js";
import {
  shadow,
  roundedRect,
  shade,
  paintScenery,
  paintHouse,
  paintLandmark,
  paintPerson,
  neighbourLook,
  HERO_LOOK,
  paintVehicle,
} from "./painters.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;

export function cameraFor(state, shot) {
  if (shot && shot.camera) return shot.camera;
  return {
    x: clamp(state.player.x - VIEW_W / 2, -160, WORLD_WIDTH - VIEW_W + 160),
    y: clamp(state.player.y - VIEW_H / 2, -140, WORLD_HEIGHT - VIEW_H + 140),
    zoom: 1,
  };
}

function islandPath(ctx, island, scaleFactor = 1, yOffset = 0) {
  ctx.beginPath();
  const steps = 56;
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const radius = shorelineRadius(island, angle) * scaleFactor;
    const x = island.cx + Math.cos(angle) * radius;
    const y = island.cy + Math.sin(angle) * radius * 0.94 + yOffset;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function paintSea(ctx, camera, time, weather) {
  const gradient = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
  gradient.addColorStop(0, "#0e7c86");
  gradient.addColorStop(0.45, "#1199a8");
  gradient.addColorStop(1, "#0a5e73");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun glitter patches drifting on the water.
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const gx = ((i * 337 + time * 14) % (VIEW_W + 260)) - 130;
    const gy = (i * 173) % VIEW_H;
    const worldX = gx + camera.x;
    const worldY = gy + camera.y;
    const twinkle = 0.05 + 0.05 * Math.sin(time * 1.7 + i * 2.3 + worldX * 0.002);
    ctx.fillStyle = "rgba(160, 240, 240, " + twinkle + ")";
    ctx.beginPath();
    ctx.ellipse(gx, gy, 74 + (i % 4) * 22, 15 + (i % 3) * 5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    void worldY;
  }
  // Wave strokes in world space so they scroll with the camera.
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  const startCol = Math.floor(camera.x / 118);
  const startRow = Math.floor(camera.y / 86);
  for (let row = startRow; row < startRow + 11; row++) {
    for (let col = startCol; col < startCol + 13; col++) {
      const seed = Math.sin(col * 127.1 + row * 311.7) * 43758.5453;
      const jitter = (seed - Math.floor(seed)) * 46;
      const wx = col * 118 + jitter + Math.sin(time * 0.9 + col + row) * 7;
      const wy = row * 86 + jitter * 0.6;
      const sx = wx - camera.x;
      const sy = wy - camera.y;
      ctx.beginPath();
      ctx.arc(sx, sy, 13, Math.PI * 1.08, Math.PI * 1.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx + 17, sy + 3, 9, Math.PI * 1.08, Math.PI * 1.72);
      ctx.stroke();
    }
  }
  ctx.restore();
  if (weather === "rain") {
    ctx.fillStyle = "rgba(70, 110, 140, 0.14)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function paintSilhouette(ctx, island, district, time) {
  // A sleeping district: pale shape under the surface, foam breathing
  // around it, and its name floating like a promise.
  ctx.save();
  islandPath(ctx, island, 0.98);
  ctx.fillStyle = "rgba(190, 235, 225, 0.20)";
  ctx.fill();
  islandPath(ctx, island, 0.8);
  ctx.fillStyle = "rgba(220, 250, 240, 0.13)";
  ctx.fill();
  ctx.setLineDash([14, 12]);
  ctx.lineDashOffset = -time * 22;
  islandPath(ctx, island, 1.0);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "800 25px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(district.name.toUpperCase(), island.cx, island.cy - 8);
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillText("finish a quest to raise this continent", island.cx, island.cy + 20);
  ctx.restore();
}

function paintIsland(ctx, island, district, progress, time) {
  const rise = 1 - progress;
  const yOffset = rise * 150;
  const scaleFactor = 0.72 + progress * 0.28;
  ctx.save();
  if (progress < 1) {
    // Foam collar and spray while the land climbs out of the sea.
    for (let ring = 0; ring < 3; ring++) {
      ctx.beginPath();
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const wobble = Math.sin(angle * 9 + time * 5 + ring) * 9;
        const radius = shorelineRadius(island, angle) * scaleFactor + 14 + ring * 20 + wobble;
        const x = island.cx + Math.cos(angle) * radius;
        const y = island.cy + Math.sin(angle) * radius * 0.94;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(255,255,255," + (0.9 - ring * 0.24) + ")";
      ctx.lineWidth = 17 - ring * 4.2;
      ctx.stroke();
    }
    // Water streaming off the rising cliff skirt in white falls.
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2 + Math.sin(i * 7.3) * 0.06;
      if (Math.sin(angle) < -0.55) continue;
      const radius = shorelineRadius(island, angle) * scaleFactor;
      const fx = island.cx + Math.cos(angle) * radius;
      const fy = island.cy + Math.sin(angle) * radius * 0.94 + yOffset + 8;
      ctx.lineWidth = 3.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + Math.cos(angle) * 10, fy + 34, fx + Math.cos(angle) * 20, fy + 62 + (i % 4) * 9);
      ctx.stroke();
    }
  }
  // Cliff skirt: the island's side wall, deepest at the waterline.
  islandPath(ctx, island, scaleFactor, yOffset + 26);
  ctx.fillStyle = shade(district.land[0], -34);
  ctx.fill();
  islandPath(ctx, island, scaleFactor, yOffset + 13);
  ctx.fillStyle = shade(district.land[0], -12);
  ctx.fill();
  // Sand rim, main field, bright crest.
  islandPath(ctx, island, scaleFactor, yOffset);
  ctx.fillStyle = district.land[3];
  ctx.fill();
  islandPath(ctx, island, scaleFactor * 0.94, yOffset - 4);
  ctx.fillStyle = district.land[1];
  ctx.fill();
  islandPath(ctx, island, scaleFactor * 0.72, yOffset - 8);
  ctx.fillStyle = district.land[2];
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Meadow mottling so the field is never one flat colour.
  ctx.save();
  islandPath(ctx, island, scaleFactor * 0.94, yOffset - 4);
  ctx.clip();
  for (let i = 0; i < 34; i++) {
    const seed = Math.sin(island.districtId * 91 + i * 47.3) * 10000;
    const frac = seed - Math.floor(seed);
    const angle = frac * Math.PI * 2 + i;
    const radius = (0.18 + frac * 0.72) * 320 * scaleFactor;
    const mx = island.cx + Math.cos(angle) * radius;
    const my = island.cy + Math.sin(angle) * radius * 0.92 + yOffset;
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.10)" : "rgba(0,60,30,0.10)";
    ctx.beginPath();
    ctx.ellipse(mx, my, 42 + frac * 54, 17 + frac * 20, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
  return yOffset;
}

function paintRoads(ctx, island, district, world, risen) {
  ctx.save();
  ctx.lineCap = "round";
  // Plaza disc and ring road.
  ctx.fillStyle = "rgba(255, 246, 220, 0.85)";
  ctx.beginPath();
  ctx.ellipse(island.cx, island.cy, 74, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(160, 115, 70, 0.55)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 240, 205, 0.75)";
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.ellipse(island.cx, island.cy, 148, 126, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Spokes to the four bridge landings.
  ctx.lineWidth = 19;
  const spokes = [
    [island.cx + 330, island.cy],
    [island.cx - 330, island.cy],
    [island.cx, island.cy + 312],
    [island.cx, island.cy - 312],
  ];
  for (const [sx, sy] of spokes) {
    ctx.beginPath();
    ctx.moveTo(island.cx, island.cy);
    ctx.quadraticCurveTo(
      island.cx + (sx - island.cx) * 0.55,
      island.cy + (sy - island.cy) * 0.55 + 16,
      sx,
      sy,
    );
    ctx.stroke();
  }
  // Dashed centre lines.
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 3;
  ctx.setLineDash([13, 15]);
  for (const [sx, sy] of spokes) {
    ctx.beginPath();
    ctx.moveTo(island.cx, island.cy);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Plaza fountain heart and bunting poles.
  ctx.fillStyle = district.accent;
  ctx.beginPath();
  ctx.arc(island.cx, island.cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✿", island.cx, island.cy + 1);
  void world;
  void risen;
  ctx.restore();
}

// A bridge still stitching itself to a rising district: bold separate
// planks with dark outlines, sagging rope rails, then a clear gap where
// loose planks float and sparkle their way toward the new shore, so
// "new land connecting" reads at thumbnail size.
function paintFormingBridge(ctx, bridge, districtA, districtB, time, forming) {
  const dx = bridge.x2 - bridge.x1;
  const dy = bridge.y2 - bridge.y1;
  const fullLength = Math.hypot(dx, dy);
  const ux = dx / fullLength;
  const uy = dy / fullLength;
  const nx = -uy;
  const ny = ux;
  const angle = Math.atan2(dy, dx);
  const built = fullLength * forming;
  const pointAt = (dist, side = 0) => ({
    x: bridge.x1 + ux * dist + nx * side,
    y: bridge.y1 + uy * dist + ny * side,
  });
  ctx.save();
  ctx.lineCap = "round";
  // Water shadow under the built deck.
  const start = pointAt(0);
  const end = pointAt(built);
  ctx.strokeStyle = "rgba(6, 50, 64, 0.28)";
  ctx.lineWidth = 60;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y + 15);
  ctx.lineTo(end.x, end.y + 15);
  ctx.stroke();
  // Individual deck planks, alternating shades, gaps between them.
  for (let dist = 14, i = 0; dist < built; dist += 29, i++) {
    const p = pointAt(dist);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = i % 2 ? "#d99a5b" : "#c47f45";
    roundedRect(ctx, -12, -27, 24, 54, 5);
    ctx.fill();
    ctx.strokeStyle = "rgba(70, 40, 16, 0.85)";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 226, 180, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -18);
    ctx.lineTo(-7, 18);
    ctx.stroke();
    ctx.restore();
  }
  // Posts with pennants, and rope rails sagging between them.
  for (const side of [-27, 27]) {
    for (const [style, width] of [["#5d3a1a", 5], ["#b9834c", 2.2]]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let dist = 0; dist <= built; dist += 16) {
        const p = pointAt(dist, side);
        const sag = Math.sin(((dist % 64) / 64) * Math.PI) * 8;
        if (dist === 0) ctx.moveTo(p.x, p.y - 16 + sag);
        else ctx.lineTo(p.x, p.y - 16 + sag);
      }
      ctx.stroke();
    }
    for (let dist = 0, i = 0; dist <= built + 1; dist += 64, i++) {
      const p = pointAt(Math.min(dist, built), side);
      ctx.fillStyle = "#6d4c2f";
      ctx.fillRect(p.x - 3, p.y - 30, 6, 30);
      ctx.fillStyle = i % 2 ? districtA.accent : districtB.accent;
      const wave = Math.sin(time * 4 + i * 1.6 + side) * 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30);
      ctx.lineTo(p.x + 18 * (ux >= 0 ? 1 : -1), p.y - 25 + wave);
      ctx.lineTo(p.x, p.y - 19);
      ctx.closePath();
      ctx.fill();
    }
    // Rope end dangling off the built edge into the gap.
    const tip = pointAt(built, side);
    ctx.strokeStyle = "#5d3a1a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y - 16);
    ctx.quadraticCurveTo(tip.x + ux * 26, tip.y - 2, tip.x + ux * 34, tip.y + 16);
    ctx.stroke();
  }
  // Longitudinal side beams over the built planks, so the deck reads as
  // one bridge surface rather than a row of slats.
  for (const side of [-24, 24]) {
    const a = pointAt(0, side);
    const b = pointAt(built, side);
    ctx.strokeStyle = "#7a4a26";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = "#a9743f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 2);
    ctx.lineTo(b.x, b.y - 2);
    ctx.stroke();
  }
  // Guide ropes already strung across the gap to the new shore, sagging
  // under the floating planks — the line the eye follows to the island.
  const gap = fullLength - built;
  for (const side of [-27, 27]) {
    const a = pointAt(built, side);
    const b = pointAt(fullLength + 26, side);
    const mid = pointAt(built + gap / 2, side);
    for (const [style, width] of [["rgba(93, 58, 26, 0.95)", 5], ["#d9a45c", 2.2]]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - 14);
      ctx.quadraticCurveTo(mid.x, mid.y + 16, b.x, b.y - 10);
      ctx.stroke();
    }
  }
  // Floating planks bridging the gap, foam and sparkles around them.
  const tilts = [-0.13, 0.09, -0.07, 0.05];
  [0.2, 0.44, 0.67, 0.88].forEach((fraction, i) => {
    const dist = built + gap * fraction;
    const bob = Math.sin(time * 2.2 + i * 1.7) * 3;
    const p = pointAt(dist, i % 2 ? 7 : -7);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 16 + bob, 30, 8, angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(angle + tilts[i]);
    ctx.globalAlpha = 0.98 - i * 0.05;
    ctx.fillStyle = "#eab26c";
    roundedRect(ctx, -13, -28, 26, 56, 5);
    ctx.fill();
    ctx.strokeStyle = "rgba(70, 40, 16, 0.9)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  });
  [0.08, 0.32, 0.56, 0.8].forEach((fraction, i) => {
    const p = pointAt(built + gap * fraction, i % 2 ? -48 : 48);
    const r = 14 + (i % 2) * 5;
    const twinkle = 0.75 + Math.sin(time * 5 + i * 2.1) * 0.25;
    ctx.save();
    ctx.translate(p.x, p.y - 14);
    ctx.scale(twinkle, twinkle);
    ctx.fillStyle = "#ffd54f";
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r);
    ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

function paintBridge(ctx, bridge, districtA, districtB, time, forming = 1) {
  if (forming < 1) {
    paintFormingBridge(ctx, bridge, districtA, districtB, time, forming);
    return;
  }
  const x2 = bridge.x1 + (bridge.x2 - bridge.x1) * forming;
  const y2 = bridge.y1 + (bridge.y2 - bridge.y1) * forming;
  ctx.save();
  ctx.lineCap = "round";
  shadow(ctx, (bridge.x1 + x2) / 2, (bridge.y1 + y2) / 2 + 16, Math.abs(x2 - bridge.x1) / 2 + 30, 15, 0.16);
  ctx.strokeStyle = "#8d5a3a";
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.moveTo(bridge.x1, bridge.y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = "#c98a5a";
  ctx.lineWidth = 38;
  ctx.beginPath();
  ctx.moveTo(bridge.x1, bridge.y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  // Planks.
  const length = distance(bridge.x1, bridge.y1, x2, y2);
  const steps = Math.floor(length / 26);
  ctx.strokeStyle = "rgba(90,55,25,0.45)";
  ctx.lineWidth = 3;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = bridge.x1 + (x2 - bridge.x1) * t;
    const py = bridge.y1 + (y2 - bridge.y1) * t;
    const angle = Math.atan2(y2 - bridge.y1, x2 - bridge.x1) + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(angle) * 19, py + Math.sin(angle) * 19);
    ctx.lineTo(px - Math.cos(angle) * 19, py - Math.sin(angle) * 19);
    ctx.stroke();
  }
  // Rails with pennant flags in both districts' accents.
  const angle = Math.atan2(y2 - bridge.y1, x2 - bridge.x1) + Math.PI / 2;
  for (const side of [-1, 1]) {
    ctx.strokeStyle = "#6d4c2f";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bridge.x1 + Math.cos(angle) * 22 * side, bridge.y1 + Math.sin(angle) * 22 * side - 8);
    ctx.lineTo(x2 + Math.cos(angle) * 22 * side, y2 + Math.sin(angle) * 22 * side - 8);
    ctx.stroke();
    const posts = Math.max(2, Math.floor(length / 64));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const px = bridge.x1 + (x2 - bridge.x1) * t + Math.cos(angle) * 22 * side;
      const py = bridge.y1 + (y2 - bridge.y1) * t + Math.sin(angle) * 22 * side;
      ctx.fillStyle = "#6d4c2f";
      ctx.fillRect(px - 2.5, py - 22, 5, 22);
      ctx.fillStyle = i % 2 ? districtA.accent : districtB.accent;
      const wave = Math.sin(time * 4 + i * 1.6 + side) * 3;
      ctx.beginPath();
      ctx.moveTo(px, py - 22);
      ctx.lineTo(px + 17, py - 18 + wave);
      ctx.lineTo(px, py - 13);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function paintRoute(ctx, state, catalog, world, time) {
  const target = questTargetPoint(state, catalog, world);
  if (!target) return;
  const from = state.player;
  ctx.save();
  ctx.lineCap = "round";
  const midX = (from.x + target.x) / 2;
  const midY = (from.y + target.y) / 2 - Math.min(150, distance(from.x, from.y, target.x, target.y) * 0.16);
  for (const [style, width] of [["rgba(255,255,255,0.85)", 10], ["rgba(255, 180, 0, 0.95)", 6.5]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.setLineDash([2, 16]);
    ctx.lineDashOffset = -time * 46;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y - 8);
    ctx.quadraticCurveTo(midX, midY, target.x, target.y - 10);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Pulsing target beacon with a bouncing marker.
  const pulse = 1 + Math.sin(time * 4.2) * 0.16;
  ctx.strokeStyle = "rgba(255, 180, 0, 0.85)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 4, 34 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  const bounce = Math.abs(Math.sin(time * 3.4)) * 14;
  ctx.fillStyle = "#ffb400";
  ctx.beginPath();
  ctx.arc(target.x, target.y - 64 - bounce, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(target.x - 10, target.y - 52 - bounce);
  ctx.lineTo(target.x + 10, target.y - 52 - bounce);
  ctx.lineTo(target.x, target.y - 34 - bounce);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5d3a00";
  ctx.font = "900 19px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", target.x, target.y - 63 - bounce);
  ctx.restore();
}

function paintCollectible(ctx, item, time) {
  const bob = Math.sin(time * 2.6 + item.bobPhase) * 4;
  ctx.save();
  ctx.fillStyle = "rgba(255, 224, 102, 0.35)";
  ctx.beginPath();
  ctx.arc(item.x, item.y - 12 + bob, 17 + Math.sin(time * 3 + item.bobPhase) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(item.x, item.y - 12 + bob);
  ctx.rotate(Math.sin(time * 2 + item.bobPhase) * 0.35);
  ctx.fillStyle = item.color;
  if (item.kind === "star") {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 5.5 : 12;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === "shell") {
    ctx.beginPath();
    ctx.arc(0, 2, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(160,90,140,0.6)";
    ctx.lineWidth = 1.8;
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(Math.sin(a) * 10, 3 - Math.cos(a) * 10);
      ctx.stroke();
    }
  } else if (item.kind === "crystal") {
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(7, 2);
    ctx.lineTo(0, 11);
    ctx.lineTo(-7, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(-2, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.arc(-3, -3.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintQuestSpots(ctx, state, time) {
  for (const spot of state.questSpots) {
    if (spot.done) continue;
    const pulse = 1 + Math.sin(time * 4.6 + spot.x * 0.01) * 0.18;
    ctx.save();
    ctx.strokeStyle = "rgba(255, 180, 0, 0.95)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y + 4, 30 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffe066";
    for (let i = 0; i < 5; i++) {
      const a = time * 2.2 + (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(spot.x + Math.cos(a) * 20, spot.y - 16 + Math.sin(a) * 7, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function paintParticles(ctx, state) {
  for (const particle of state.particles) {
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    if (particle.shape === "foam") {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * (1.6 - alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.shape === "spark") {
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.life * 6);
      ctx.fillRect(-particle.size, -1.6, particle.size * 2, 3.2);
      ctx.fillRect(-1.6, -particle.size, 3.2, particle.size * 2);
    } else {
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.life * 7 + particle.x * 0.01);
      ctx.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * 0.66);
    }
    ctx.restore();
  }
}

function paintClouds(ctx, world, camera, time, weather) {
  for (const cloud of world.clouds) {
    const drift = (cloud.x + time * cloud.speed) % (WORLD_WIDTH + 400);
    const sx = drift - camera.x - 200;
    const sy = cloud.y - camera.y;
    if (sx < -260 || sx > VIEW_W + 260 || sy < -160 || sy > VIEW_H + 160) continue;
    ctx.save();
    ctx.fillStyle = "rgba(8, 50, 60, 0.13)";
    ctx.beginPath();
    ctx.ellipse(sx + 34, sy + 66, 92 * cloud.scale, 20 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = weather === "rain" ? "rgba(210,225,235,0.6)" : "rgba(255,255,255,0.58)";
    for (const [bx, by, br] of [[0, 0, 42], [-40, 8, 30], [42, 7, 33], [-14, -16, 30], [20, -13, 27]]) {
      ctx.beginPath();
      ctx.arc(sx + bx * cloud.scale * 0.78, sy + by * cloud.scale * 0.78, br * cloud.scale * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function paintWeather(ctx, state, time) {
  if (state.weather === "rain") {
    ctx.save();
    ctx.strokeStyle = "rgba(190, 230, 255, 0.55)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 130; i++) {
      const rx = (i * 173 + time * 330) % (VIEW_W + 80) - 40;
      const ry = (i * 251 + time * 640) % (VIEW_H + 60) - 30;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 19);
      ctx.stroke();
    }
    ctx.restore();
  } else if (state.weather === "sparkle" || state.weather === "breeze") {
    ctx.save();
    for (let i = 0; i < 44; i++) {
      const px = (i * 211 + time * (state.weather === "breeze" ? 90 : 34)) % (VIEW_W + 60) - 30;
      const py = (i * 137 + Math.sin(time * 1.8 + i) * 26 + VIEW_H) % VIEW_H;
      ctx.fillStyle = state.weather === "sparkle" ? "rgba(255,240,170,0.85)" : "rgba(255,255,255,0.6)";
      ctx.beginPath();
      ctx.arc(px, py, state.weather === "sparkle" ? 2.8 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderWorld(ctx, state, catalog, world, shot = null) {
  const camera = cameraFor(state, shot);
  const time = state.time;
  const daylight = shot ? 1 : daylightFactor(state);
  paintSea(ctx, camera, time, state.weather);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  const visibleDistricts = catalog.districts.filter((district) => {
    const island = world.islands[district.id];
    return (
      island.cx > camera.x - CELL &&
      island.cx < camera.x + VIEW_W + CELL &&
      island.cy > camera.y - CELL &&
      island.cy < camera.y + VIEW_H + CELL
    );
  });

  // Sleeping silhouettes first, then bridges, then risen land.
  for (const district of visibleDistricts) {
    if (riseProgress(state, district.id) === 0) {
      paintSilhouette(ctx, world.islands[district.id], district, time);
    }
  }
  for (const bridge of world.bridges) {
    const aRisen = state.risen.has(bridge.a);
    const bRisen = state.risen.has(bridge.b);
    const aRising = state.rising && state.rising.districtId === bridge.a;
    const bRising = state.rising && state.rising.districtId === bridge.b;
    if (aRisen && bRisen) {
      paintBridge(ctx, bridge, catalog.districts[bridge.a], catalog.districts[bridge.b], time, 1);
    } else if ((aRisen && bRising) || (bRisen && aRising)) {
      const progress = riseProgress(state, aRising ? bridge.a : bridge.b);
      // The deck starts stitching once the land is well up and finishes
      // last, so mid-rise there is a real gap with floating planks.
      const forming = clamp((progress - 0.42) / 0.68, 0, 1);
      if (forming > 0) {
        const oriented = aRisen ? bridge : { ...bridge, x1: bridge.x2, y1: bridge.y2, x2: bridge.x1, y2: bridge.y1 };
        paintBridge(ctx, oriented, catalog.districts[bridge.a], catalog.districts[bridge.b], time, forming);
      }
    }
  }

  const islandOffsets = new Map();
  for (const district of visibleDistricts) {
    const progress = riseProgress(state, district.id);
    if (progress <= 0) continue;
    const yOffset = paintIsland(ctx, world.islands[district.id], district, progress, time);
    islandOffsets.set(district.id, yOffset);
    if (progress > 0.55) paintRoads(ctx, world.islands[district.id], district, world, state.risen);
  }

  paintQuestSpots(ctx, state, time);

  // Depth-sorted entities: scenery, houses, landmarks, collectibles,
  // vehicles, neighbours and the hero share one painter's order.
  const drawables = [];
  for (const item of world.scenery) {
    if (!state.risen.has(item.districtId)) continue;
    if (item.x < camera.x - 90 || item.x > camera.x + VIEW_W + 90) continue;
    if (item.y < camera.y - 120 || item.y > camera.y + VIEW_H + 90) continue;
    drawables.push({ y: item.y + (item.kind === "field" ? -40 : 0), draw: () => paintScenery(ctx, item, catalog.districts[item.districtId], time, daylight) });
  }
  for (const house of world.houses) {
    if (!state.risen.has(house.districtId)) continue;
    if (house.x < camera.x - 110 || house.x > camera.x + VIEW_W + 110) continue;
    if (house.y < camera.y - 130 || house.y > camera.y + VIEW_H + 110) continue;
    drawables.push({ y: house.y + 18, draw: () => paintHouse(ctx, house, catalog.districts[house.districtId], time) });
  }
  for (const landmark of catalog.landmarks) {
    const progress = riseProgress(state, landmark.districtId);
    if (progress <= 0.35) continue;
    const spot = world.landmarkSpots.get(landmark.id);
    if (spot.x < camera.x - 190 || spot.x > camera.x + VIEW_W + 190) continue;
    if (spot.y < camera.y - 260 || spot.y > camera.y + VIEW_H + 190) continue;
    const yOffset = islandOffsets.get(landmark.districtId) || 0;
    drawables.push({
      y: spot.y + 10,
      draw: () => {
        ctx.save();
        ctx.translate(0, yOffset * 0.55);
        paintLandmark(ctx, landmark, spot, catalog.districts[landmark.districtId], time, daylight);
        ctx.restore();
        if (landmark.signature && progress >= 1) {
          paintNamePlate(ctx, spot.x, spot.y - 196 * spot.scale, landmark.name, catalog.districts[landmark.districtId].accent);
        }
      },
    });
  }
  for (const item of state.collectibles) {
    if (item.taken || !state.risen.has(item.districtId)) continue;
    if (item.x < camera.x - 60 || item.x > camera.x + VIEW_W + 60) continue;
    if (item.y < camera.y - 60 || item.y > camera.y + VIEW_H + 60) continue;
    drawables.push({ y: item.y, draw: () => paintCollectible(ctx, item, time) });
  }
  const givers = questGiversHere(state, catalog);
  for (const vehicle of state.vehicles) {
    if (!state.risen.has(vehicle.districtId) && vehicle.kind !== "boat") continue;
    if (vehicle.x < camera.x - 150 || vehicle.x > camera.x + VIEW_W + 150) continue;
    if (vehicle.y < camera.y - 150 || vehicle.y > camera.y + VIEW_H + 150) continue;
    const occupied = state.player.vehicleId === vehicle.id;
    const speedRatio = occupied ? clamp(state.player.speedNow / 560, 0, 1) : 0;
    // Cover pose: foreground car and bicycle scaled up so the vehicle
    // reads at thumbnail size (round 4).
    const vehicleScale =
      shot && shot.cover && vehicle.kind === "car"
        ? 1.5
        : shot && shot.cover && vehicle.kind === "bicycle"
          ? 1.45
          : 1;
    drawables.push({
      y: vehicle.y + 16,
      draw: () => {
        if (vehicleScale === 1) {
          paintVehicle(ctx, vehicle, time, occupied, speedRatio);
          return;
        }
        ctx.save();
        ctx.translate(vehicle.x, vehicle.y);
        ctx.scale(vehicleScale, vehicleScale);
        ctx.translate(-vehicle.x, -vehicle.y);
        paintVehicle(ctx, vehicle, time, occupied, speedRatio);
        ctx.restore();
      },
    });
  }
  for (const person of state.neighbours) {
    if (!state.risen.has(person.districtId)) continue;
    if (person.x < camera.x - 80 || person.x > camera.x + VIEW_W + 80) continue;
    if (person.y < camera.y - 110 || person.y > camera.y + VIEW_H + 80) continue;
    drawables.push({
      y: person.y + 4,
      draw: () => {
        paintPerson(ctx, person.x, person.y, {
          ...neighbourLook(person),
          angle: person.angle,
          moving: person.moving,
          walkPhase: person.walkPhase,
          time,
          scale: 1,
        });
        if (givers.has(person.id) && !state.activeQuest) {
          const bounce = Math.abs(Math.sin(time * 3.6 + person.id)) * 8;
          ctx.fillStyle = "#ffb400";
          ctx.beginPath();
          ctx.arc(person.x, person.y - 86 - bounce, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.fillStyle = "#5d3a00";
          ctx.font = "900 16px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("!", person.x, person.y - 85 - bounce);
        }
        if (person.bubbleTimer > 0 && person.bubble) {
          paintSpeechBubble(ctx, person.x, person.y - 104, person.bubble);
        }
      },
    });
  }
  if (state.player.vehicleId === null) {
    const heroScale = shot && shot.heroScale ? shot.heroScale : 1.12;
    drawables.push({
      y: state.player.y + 5,
      draw: () => {
        paintPerson(ctx, state.player.x, state.player.y, {
          ...HERO_LOOK,
          angle: state.player.angle,
          moving: state.player.moving,
          walkPhase: state.player.walkPhase,
          time,
          scale: heroScale,
          carrying: Boolean(state.player.carrying),
        });
        paintNamePlate(
          ctx,
          state.player.x,
          state.player.y - (62 * heroScale + 14),
          "YOU · continent grower",
          "#ff6b35",
        );
      },
    });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const drawable of drawables) drawable.draw();

  // The golden route rides above rooftops so it is never lost in town.
  paintRoute(ctx, state, catalog, world, time);
  paintParticles(ctx, state);
  ctx.restore();

  paintClouds(ctx, world, camera, time, state.weather);
  if (daylight < 1) {
    ctx.fillStyle = "rgba(16, 24, 72, " + (1 - daylight) * 0.42 + ")";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (daylight < 0.55) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 0; i < 70; i++) {
        const sx = (i * 337) % VIEW_W;
        const sy = (i * 149) % 300;
        ctx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(time * 1.4 + i * 2.1));
        ctx.beginPath();
        ctx.arc(sx, sy, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  paintWeather(ctx, state, time);
  if (state.photoFlash > 0) {
    ctx.fillStyle = "rgba(255,255,255," + clamp(state.photoFlash * 2.2, 0, 0.85) + ")";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  return camera;
}

function paintNamePlate(ctx, x, y, text, accent) {
  ctx.save();
  ctx.font = "800 14px system-ui, sans-serif";
  const width = ctx.measureText(text).width + 22;
  ctx.fillStyle = "rgba(18, 38, 46, 0.78)";
  roundedRect(ctx, x - width / 2, y - 13, width, 26, 13);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x - width / 2 + 13, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 6, y + 1);
  ctx.restore();
}

function paintSpeechBubble(ctx, x, y, text) {
  ctx.save();
  ctx.font = "600 14.5px system-ui, sans-serif";
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > 34 && line) {
      lines.push(line);
      line = word;
    } else {
      line = (line + " " + word).trim();
    }
    if (lines.length >= 2) break;
  }
  if (line && lines.length < 3) lines.push(line);
  const width = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 26;
  const height = lines.length * 19 + 18;
  ctx.fillStyle = "rgba(255,255,255,0.96)";
  roundedRect(ctx, x - width / 2, y - height, width, height, 12);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 2);
  ctx.lineTo(x + 8, y - 2);
  ctx.lineTo(x, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#263238";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, x, y - height + 17 + i * 19));
  ctx.restore();
}

// ---- HUD -------------------------------------------------------------
// Dense on purpose: every corner carries real game state, so a thumbnail
// still reads as a deep open world.

function hudPanel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.fillStyle = "rgba(10, 34, 44, " + alpha + ")";
  roundedRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function renderHud(ctx, state, catalog, world, shot = null) {
  const time = state.time;
  const district = catalog.districts[state.districtHere];
  const vehicle = playerVehicle(state);
  const coverShot = Boolean(shot && shot.cover);
  if (coverShot) {
    ctx.save();
    ctx.translate(0, 122);
  }

  // Top-left: district identity + growth meter.
  hudPanel(ctx, 16, 14, 356, 104);
  ctx.fillStyle = district.accent;
  ctx.beginPath();
  ctx.arc(44, 42, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#10222c";
  ctx.font = "900 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✿", 44, 43);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 23px system-ui, sans-serif";
  ctx.fillText(district.name, 66, 38);
  ctx.font = "600 13.5px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.fillText(district.motto, 66, 60);
  // Growth bar: risen districts out of 36.
  ctx.fillStyle = "rgba(255,255,255,0.34)";
  roundedRect(ctx, 32, 78, 324, 22, 11);
  ctx.fill();
  const growth = state.risen.size / catalog.districts.length;
  const barGradient = ctx.createLinearGradient(32, 0, 356, 0);
  barGradient.addColorStop(0, "#2ec4b6");
  barGradient.addColorStop(0.6, "#ffd54f");
  barGradient.addColorStop(1, "#ff6b35");
  ctx.fillStyle = barGradient;
  if (growth > 0) {
    roundedRect(ctx, 32, 78, Math.max(24, 324 * growth), 22, 11);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 13.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.save();
  ctx.shadowColor = "rgba(6,30,42,0.9)";
  ctx.shadowBlur = 4;
  ctx.fillText(
    "CONTINENT " + state.risen.size + " / 36 DISTRICTS RISEN",
    194,
    90,
  );
  ctx.restore();

  // Top-right: clock, weather, coins, treasures, quest tally.
  hudPanel(ctx, VIEW_W - 372, 14, 356, 104);
  const hour = Math.floor(state.clockMinutes / 60);
  const minute = Math.floor(state.clockMinutes % 60);
  const clockText = String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
  const isDay = hour >= 6 && hour < 19;
  ctx.fillStyle = isDay ? "#ffd54f" : "#cfd8ff";
  ctx.beginPath();
  ctx.arc(VIEW_W - 336, 44, 15, 0, Math.PI * 2);
  ctx.fill();
  if (!isDay) {
    ctx.fillStyle = "rgba(10,34,44,0.9)";
    ctx.beginPath();
    ctx.arc(VIEW_W - 329, 39, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 26px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(clockText, VIEW_W - 312, 40);
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  const weatherLabel = { clear: "Clear skies", breeze: "Sea breeze", sparkle: "Sparkle drift", rain: "Warm rain" }[state.weather];
  ctx.fillText(weatherLabel + " · Day " + (1 + Math.floor(state.questsDone / 6)), VIEW_W - 312, 64);
  const stats = [
    ["🪙", formatCount(state.coins), "coins"],
    ["🐚", formatCount(state.shells), "treasures"],
    ["✓", state.questsDone + " / 720", "quests done"],
  ];
  stats.forEach(([icon, value, label], i) => {
    const sx = VIEW_W - 348 + i * 116;
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    roundedRect(ctx, sx, 78, 106, 28, 9);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 14.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(icon + " " + value, sx + 53, 90);
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.fillText(label, sx + 53, 101);
  });

  if (coverShot) ctx.restore();

  // Bottom-left: quest card (or the invitation to take one).
  hudPanel(ctx, 16, VIEW_H - 168, 430, 152);
  const quest = state.activeQuest;
  if (quest) {
    const target = questTargetPoint(state, catalog, world);
    const targetDist = target ? Math.round(distance(state.player.x, state.player.y, target.x, target.y)) : 0;
    ctx.fillStyle = "#ffb400";
    roundedRect(ctx, 32, VIEW_H - 152, 118, 26, 13);
    ctx.fill();
    ctx.fillStyle = "#5d3a00";
    ctx.font = "900 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★ " + quest.typeLabel.toUpperCase(), 91, VIEW_H - 138);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(targetDist + " m · follow the golden route", 430, VIEW_H - 138);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 21px system-ui, sans-serif";
    ctx.textAlign = "left";
    wrapText(ctx, quest.title, 32, VIEW_H - 112, 398, 24, 2);
    ctx.font = "600 13.5px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    wrapText(ctx, quest.brief, 32, VIEW_H - 66, 398, 18, 2);
    if (quest.needed > 1) {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      roundedRect(ctx, 32, VIEW_H - 34, 300, 14, 7);
      ctx.fill();
      ctx.fillStyle = "#ffd54f";
      roundedRect(ctx, 32, VIEW_H - 34, Math.max(14, 300 * (state.questProgress / quest.needed)), 14, 7);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.fillText(state.questProgress + " / " + quest.needed, 344, VIEW_H - 26);
    } else if (quest.type === "race") {
      ctx.fillStyle = state.questTimer < 10 ? "#ff8a80" : "#ffd54f";
      ctx.font = "900 19px system-ui, sans-serif";
      ctx.fillText("⏱ " + Math.max(0, state.questTimer).toFixed(1) + " s to the landmark!", 32, VIEW_H - 26);
    } else {
      ctx.fillStyle = "#ffd54f";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.fillText("Finish it and a NEW CONTINENT RISES →", 32, VIEW_H - 26);
    }
  } else {
    ctx.fillStyle = "#ffb400";
    roundedRect(ctx, 32, VIEW_H - 152, 150, 26, 13);
    ctx.fill();
    ctx.fillStyle = "#5d3a00";
    ctx.font = "900 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★ NO QUEST YET", 107, VIEW_H - 138);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 21px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Help a neighbour, grow the world", 32, VIEW_H - 112);
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    wrapText(
      ctx,
      "Find a neighbour with a golden ! and press E. Every finished quest raises a whole new district from the sea — 720 quests, 36 districts, one growing continent.",
      32,
      VIEW_H - 84,
      398,
      19,
      3,
    );
    ctx.fillStyle = "#ffd54f";
    ctx.font = "800 14px system-ui, sans-serif";
    ctx.fillText(state.risen.size < 36 ? 36 - state.risen.size + " districts still sleep under the sea" : "The continent is whole!", 32, VIEW_H - 26);
  }

  // Bottom-right: minimap + vehicle/speed chip.
  paintMinimap(ctx, state, catalog, world, VIEW_W - 252, VIEW_H - 252, 236, 196, time);
  hudPanel(ctx, VIEW_W - 252, VIEW_H - 48, 236, 34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 14.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  if (vehicle) {
    const kmh = Math.round(state.player.speedNow * 0.14);
    ctx.fillText(vehicle.label + " · " + kmh + " km/h · F exit", VIEW_W - 134, VIEW_H - 30);
  } else {
    ctx.fillText("On foot · F ride · M map · H help", VIEW_W - 134, VIEW_H - 30);
  }

  // Bottom-centre: control strip (the cover pose puts its big counted
  // numbers here instead).
  if (!coverShot) hudPanel(ctx, VIEW_W / 2 - 252, VIEW_H - 48, 504, 34, 0.68);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = "700 13.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  if (!coverShot) ctx.fillText("WASD move · Shift sprint · E talk / quest · Space action · F vehicle · M map", VIEW_W / 2, VIEW_H - 30);

  if (state.districtBannerTimer > 0 && !shot) {
    const alpha = clamp(state.districtBannerTimer, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(10,34,44,0.72)";
    const label = district.name + " — " + district.motto;
    ctx.font = "800 19px system-ui, sans-serif";
    const width = ctx.measureText(label).width + 44;
    roundedRect(ctx, VIEW_W / 2 - width / 2, 132, width, 42, 21);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(label, VIEW_W / 2, 154);
    ctx.restore();
  }

  if (state.toastTimer > 0 && state.toast) {
    ctx.save();
    ctx.font = "800 16.5px system-ui, sans-serif";
    const width = Math.min(860, ctx.measureText(state.toast).width + 48);
    ctx.fillStyle = "rgba(255, 183, 0, 0.95)";
    roundedRect(ctx, VIEW_W / 2 - width / 2, VIEW_H - 104, width, 40, 20);
    ctx.fill();
    ctx.fillStyle = "#4a2e00";
    ctx.textAlign = "center";
    ctx.fillText(state.toast, VIEW_W / 2, VIEW_H - 83, width - 30);
    ctx.restore();
  }

  for (const [index, entry] of state.banners.entries()) {
    const appear = clamp((entry.maxTimer - entry.timer) * 2.4, 0, 1);
    const fade = clamp(entry.timer, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(appear, fade);
    const y = 196 + index * 96;
    ctx.fillStyle = "rgba(10,34,44,0.78)";
    roundedRect(ctx, VIEW_W / 2 - 360, y - 42, 720, 84, 20);
    ctx.fill();
    ctx.strokeStyle = "#ffd54f";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffd54f";
    ctx.font = "900 34px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(entry.title, VIEW_W / 2, y - 8);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 16.5px system-ui, sans-serif";
    ctx.fillText(entry.line, VIEW_W / 2, y + 24);
    ctx.restore();
  }

  if (state.dialog && state.dialog.timer > 0) {
    hudPanel(ctx, VIEW_W / 2 - 330, VIEW_H - 196, 660, 78, 0.9);
    ctx.fillStyle = "#ffd54f";
    ctx.font = "900 16px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(state.dialog.name, VIEW_W / 2 - 306, VIEW_H - 168);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 15px system-ui, sans-serif";
    wrapText(ctx, state.dialog.text, VIEW_W / 2 - 306, VIEW_H - 144, 612, 20, 2);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(" ");
  let line = "";
  let drawn = 0;
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn += 1;
      line = word;
      if (drawn >= maxLines) return;
    } else {
      line = trial;
    }
  }
  if (line && drawn < maxLines) ctx.fillText(line, x, y + drawn * lineHeight);
}

export function paintMinimap(ctx, state, catalog, world, x, y, w, h, time) {
  hudPanel(ctx, x, y, w, h, 0.86);
  const pad = 12;
  const mapX = x + pad;
  const mapY = y + 30;
  const mapW = w - pad * 2;
  const mapH = h - 42;
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 13px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("🗺 CONTINENT MAP", x + 14, y + 17);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffd54f";
  ctx.fillText(state.risen.size + "/36 risen", x + w - 14, y + 17);
  ctx.save();
  roundedRect(ctx, mapX, mapY, mapW, mapH, 10);
  ctx.clip();
  ctx.fillStyle = "#0e7c86";
  ctx.fillRect(mapX, mapY, mapW, mapH);
  const sx = mapW / WORLD_WIDTH;
  const sy = mapH / WORLD_HEIGHT;
  for (const bridge of world.bridges) {
    if (!state.risen.has(bridge.a) || !state.risen.has(bridge.b)) continue;
    ctx.strokeStyle = "rgba(255,240,205,0.85)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(mapX + bridge.x1 * sx, mapY + bridge.y1 * sy);
    ctx.lineTo(mapX + bridge.x2 * sx, mapY + bridge.y2 * sy);
    ctx.stroke();
  }
  for (const district of catalog.districts) {
    const island = world.islands[district.id];
    const progress = riseProgress(state, district.id);
    const cx = mapX + island.cx * sx;
    const cy = mapY + island.cy * sy;
    const r = 345 * sx * 0.96;
    if (progress >= 1) {
      ctx.fillStyle = district.land[1];
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = district.land[2];
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.62, r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (progress > 0) {
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * progress, r * 0.94 * progress, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * (0.5 + 0.5 * ((time * 0.8) % 1)), r * 0.47 * (0.5 + 0.5 * ((time * 0.8) % 1)), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(200,240,235,0.28)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  const target = questTargetPoint(state, catalog, world);
  if (target) {
    ctx.strokeStyle = "#ffb400";
    ctx.lineWidth = 2.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(mapX + state.player.x * sx, mapY + state.player.y * sy);
    ctx.lineTo(mapX + target.x * sx, mapY + target.y * sy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffb400";
    ctx.beginPath();
    ctx.arc(mapX + target.x * sx, mapY + target.y * sy, 5 + Math.sin(time * 5) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const px = mapX + state.player.x * sx;
  const py = mapY + state.player.y * sy;
  ctx.fillStyle = "#ff6b35";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---- Full map, help, pause, settlement, cover ------------------------

export function renderFullMap(ctx, state, catalog, world) {
  const time = state.time;
  ctx.fillStyle = "rgba(6, 30, 42, 0.82)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  hudPanel(ctx, 70, 34, VIEW_W - 140, VIEW_H - 68, 0.94);
  ctx.fillStyle = "#ffd54f";
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("THE GROWING CONTINENT", 104, 78);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText(
    state.risen.size + " of 36 districts risen · " + state.questsDone + " quests finished · every quest raises new land",
    104,
    104,
  );
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText("M or Esc to close", VIEW_W - 104, 78);

  const mapX = 104;
  const mapY = 124;
  const mapW = 760;
  const mapH = 512;
  ctx.save();
  roundedRect(ctx, mapX, mapY, mapW, mapH, 16);
  ctx.clip();
  const seaGradient = ctx.createLinearGradient(mapX, mapY, mapX + mapW, mapY + mapH);
  seaGradient.addColorStop(0, "#1199a8");
  seaGradient.addColorStop(1, "#0a5e73");
  ctx.fillStyle = seaGradient;
  ctx.fillRect(mapX, mapY, mapW, mapH);
  const sx = mapW / WORLD_WIDTH;
  const sy = mapH / WORLD_HEIGHT;
  for (const bridge of world.bridges) {
    if (!state.risen.has(bridge.a) || !state.risen.has(bridge.b)) continue;
    ctx.strokeStyle = "rgba(255,240,205,0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mapX + bridge.x1 * sx, mapY + bridge.y1 * sy);
    ctx.lineTo(mapX + bridge.x2 * sx, mapY + bridge.y2 * sy);
    ctx.stroke();
  }
  for (const district of catalog.districts) {
    const island = world.islands[district.id];
    const progress = riseProgress(state, district.id);
    const cx = mapX + island.cx * sx;
    const cy = mapY + island.cy * sy;
    const r = 345 * sx;
    if (progress >= 1) {
      ctx.fillStyle = district.land[3];
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * sy / sx * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = district.land[1];
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.9, r * sy / sx * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = district.land[2];
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.58, r * sy / sx * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = district.roof;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (progress > 0) {
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * progress, r * sy / sx * progress, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(200,240,235,0.24)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * sy / sx * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = progress >= 1 ? "#ffffff" : "rgba(255,255,255,0.72)";
    ctx.font = "800 11.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    const shortName = district.name.replace(" District", "").replace(" Village", "");
    const labelY = district.row >= 5 ? cy + r * sy / sx - 4 : cy + r * sy / sx + 13;
    ctx.save();
    ctx.shadowColor = "rgba(6,30,42,0.85)";
    ctx.shadowBlur = 3;
    ctx.fillText(shortName, cx, labelY);
    ctx.restore();
  }
  const target = questTargetPoint(state, catalog, world);
  if (target) {
    ctx.strokeStyle = "#ffb400";
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -time * 30;
    ctx.beginPath();
    ctx.moveTo(mapX + state.player.x * sx, mapY + state.player.y * sy);
    ctx.quadraticCurveTo(
      mapX + (state.player.x + target.x) / 2 * sx,
      mapY + (state.player.y + target.y) / 2 * sy - 34,
      mapX + target.x * sx,
      mapY + target.y * sy,
    );
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffb400";
    ctx.beginPath();
    ctx.arc(mapX + target.x * sx, mapY + target.y * sy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5d3a00";
    ctx.font = "900 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", mapX + target.x * sx, mapY + target.y * sy + 1);
  }
  const px = mapX + state.player.x * sx;
  const py = mapY + state.player.y * sy;
  ctx.fillStyle = "#ff6b35";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("YOU", px, py - 16);
  ctx.restore();

  // Right column: legend + district ledger.
  const legendX = 892;
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd54f";
  ctx.font = "900 18px system-ui, sans-serif";
  ctx.fillText("LEGEND", legendX, 150);
  const legend = [
    ["#43b581", "Risen district — town, quests, neighbours"],
    ["rgba(200,240,235,0.5)", "Sleeping district — finish a quest to raise it"],
    ["#ffb400", "Golden route to your quest target"],
    ["#ff6b35", "You, the continent grower"],
  ];
  legend.forEach(([color, label], i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(legendX + 9, 178 + i * 34, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "600 13.5px system-ui, sans-serif";
    wrapText(ctx, label, legendX + 26, 182 + i * 34, 252, 17, 2);
  });
  ctx.fillStyle = "#ffd54f";
  ctx.font = "900 18px system-ui, sans-serif";
  ctx.fillText("THE WORLD SO FAR", legendX, 342);
  const ledger = [
    ["Districts risen", state.risen.size + " / 36"],
    ["Quests finished", state.questsDone + " / 720"],
    ["Landmarks standing", formatCount(state.risen.size * 30) + " / 1,080"],
    ["Neighbours met", formatCount(state.risen.size * 8) + " / 288"],
    ["Coins", formatCount(state.coins)],
    ["Treasures", formatCount(state.shells)],
  ];
  ledger.forEach(([label, value], i) => {
    const ly = 372 + i * 36;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundedRect(ctx, legendX, ly - 17, 284, 30, 9);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 13.5px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, legendX + 12, ly);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 15px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(value, legendX + 272, ly);
  });
  if (state.activeQuest) {
    ctx.fillStyle = "#ffb400";
    ctx.font = "900 15px system-ui, sans-serif";
    ctx.textAlign = "left";
    wrapText(ctx, "Active quest: " + state.activeQuest.title, legendX, 606, 284, 20, 3);
  }
}

export function renderHelp(ctx, state) {
  ctx.fillStyle = "rgba(6, 30, 42, 0.8)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  hudPanel(ctx, VIEW_W / 2 - 430, 52, 860, VIEW_H - 104, 0.96);
  ctx.fillStyle = "#ffd54f";
  ctx.font = "900 36px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EVERY QUEST GROWS A CONTINENT!", VIEW_W / 2, 108);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 16.5px system-ui, sans-serif";
  wrapText(
    ctx,
    "Six districts stand above the sea. Thirty more sleep beneath it. Take quests from neighbours with a golden ! — deliveries, gatherings, escorts, races, repairs, photographs, ferry runs and gardens. Finish one, and a whole new district rises: town, landmarks, neighbours, vehicles and twenty fresh quests.",
    VIEW_W / 2 - 380,
    142,
    760,
    23,
    4,
  );
  const rows = [
    ["WASD / Arrows", "Walk, ride, drive, sail or glide"],
    ["Shift", "Sprint on foot, boost in a vehicle"],
    ["E", "Talk · accept a quest · hand over · finish"],
    ["Space", "Quest action: mend, photograph, plant"],
    ["F", "Enter / leave bicycle, car, boat, glider"],
    ["M", "Full continent map with your golden route"],
    ["H", "This help · P pause · Q set quest aside"],
    ["N", "Sound on/off · progress saves automatically"],
  ];
  rows.forEach(([key, label], i) => {
    const ry = 262 + i * 42;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    roundedRect(ctx, VIEW_W / 2 - 380, ry - 19, 760, 34, 10);
    ctx.fill();
    ctx.fillStyle = "#ffd54f";
    ctx.font = "900 15.5px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(key, VIEW_W / 2 - 356, ry);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 15.5px system-ui, sans-serif";
    ctx.fillText(label, VIEW_W / 2 - 120, ry);
  });
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "720 quests · 1,080 landmarks · 36 districts · 288 neighbours — press H or Esc to play",
    VIEW_W / 2,
    VIEW_H - 84,
  );
  void state;
}

export function renderPause(ctx, state) {
  ctx.fillStyle = "rgba(6, 30, 42, 0.62)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  hudPanel(ctx, VIEW_W / 2 - 300, VIEW_H / 2 - 150, 600, 300, 0.95);
  ctx.fillStyle = "#ffd54f";
  ctx.font = "900 44px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PAUSED", VIEW_W / 2, VIEW_H / 2 - 78);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 17px system-ui, sans-serif";
  ctx.fillText("The sea waits. The continent keeps its shape.", VIEW_W / 2, VIEW_H / 2 - 36);
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText(
    state.risen.size + " / 36 districts · " + state.questsDone + " quests · " + state.coins + " coins",
    VIEW_W / 2,
    VIEW_H / 2 + 6,
  );
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "600 15.5px system-ui, sans-serif";
  ctx.fillText("P resume · H help · M map", VIEW_W / 2, VIEW_H / 2 + 58);
  ctx.fillText("Progress is saved in this browser automatically.", VIEW_W / 2, VIEW_H / 2 + 90);
}

export function renderSettlement(ctx, state, catalog) {
  ctx.fillStyle = "rgba(6, 30, 42, 0.66)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  hudPanel(ctx, VIEW_W / 2 - 420, VIEW_H / 2 - 220, 840, 440, 0.96);
  ctx.fillStyle = "#ffd54f";
  ctx.font = "900 52px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("THE CONTINENT, WHOLE!", VIEW_W / 2, VIEW_H / 2 - 138);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 18px system-ui, sans-serif";
  wrapText(
    ctx,
    "All 36 districts stand above the waves — every town, landmark and neighbour you grew, quest by quest. The map is finished; the helping never has to be.",
    VIEW_W / 2 - 360,
    VIEW_H / 2 - 92,
    720,
    25,
    3,
  );
  const stats = [
    ["36", "districts risen"],
    [String(state.questsDone), "quests finished"],
    ["1,080", "landmarks standing"],
    ["288", "neighbours home"],
    [formatCount(state.coins), "coins earned"],
    [formatCount(state.shells), "treasures found"],
  ];
  stats.forEach(([value, label], i) => {
    const sx = VIEW_W / 2 - 360 + (i % 3) * 250;
    const sy = VIEW_H / 2 + 6 + Math.floor(i / 3) * 92;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    roundedRect(ctx, sx, sy - 34, 220, 76, 14);
    ctx.fill();
    ctx.fillStyle = "#ffd54f";
    ctx.font = "900 34px system-ui, sans-serif";
    ctx.fillText(value, sx + 110, sy);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.fillText(label, sx + 110, sy + 27);
  });
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText("Press Enter to keep exploring your continent", VIEW_W / 2, VIEW_H / 2 + 188);
  void catalog;
}

// Cover-only dressing: the slogan band and the big counted numbers that
// make the mechanic readable at thumbnail size. The world underneath is
// the real game mid-rise; this is the same banner language the game uses
// for milestones, scaled up for the cover pose.
export function renderCoverDressing(ctx, state, catalog) {
  ctx.save();
  // Slogan band across the top. Round 4: set at 106px and squeezed
  // horizontally to fit one line, so cap height is ~76px — about 10.5%
  // of the 720px frame (winner-cover formula wants 10-25%) instead of
  // the old ~62px / 8.6%.
  const bandGradient = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  bandGradient.addColorStop(0, "rgba(178, 62, 18, 0.94)");
  bandGradient.addColorStop(0.55, "rgba(230, 106, 28, 0.94)");
  bandGradient.addColorStop(1, "rgba(255, 159, 28, 0.94)");
  ctx.fillStyle = bandGradient;
  ctx.fillRect(0, 0, VIEW_W, 118);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillRect(0, 118, VIEW_W, 5);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const slogan = "EVERY QUEST GROWS A CONTINENT!";
  const sloganSize = 106;
  ctx.font = "900 " + sloganSize + "px system-ui, sans-serif";
  const squeeze = Math.min(1, (VIEW_W - 32) / ctx.measureText(slogan).width);
  ctx.save();
  ctx.translate(VIEW_W / 2, 60);
  ctx.scale(squeeze, 1);
  ctx.fillStyle = "rgba(90, 34, 0, 0.55)";
  ctx.fillText(slogan, 3 / squeeze, 3);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(slogan, 0, 0);
  ctx.restore();
  // Big counted numbers along the bottom, above the control strip.
  const chips = [
    ["720", "QUESTS"],
    ["36", "DISTRICTS"],
    ["1,080", "LANDMARKS"],
    ["288", "NEIGHBORS"],
  ];
  chips.forEach(([value, label], i) => {
    const cx = 516 + i * 144;
    const cy = VIEW_H - 88;
    ctx.fillStyle = "rgba(10, 34, 44, 0.9)";
    roundedRect(ctx, cx - 70, cy - 46, 140, 92, 18);
    ctx.fill();
    ctx.strokeStyle = "#ffd54f";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffd54f";
    ctx.font = "900 42px system-ui, sans-serif";
    ctx.fillText(value, cx, cy - 10);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 15px system-ui, sans-serif";
    ctx.fillText(label, cx, cy + 28);
  });
  void state;
  void catalog;
  ctx.restore();
}
