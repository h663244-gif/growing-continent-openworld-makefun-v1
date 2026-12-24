// Canvas painters: every visible thing in the world is drawn here with
// plain 2D canvas shapes — houses with roofs and awnings, thirty kinds of
// landmark, trees, fields, lamps, neighbours, the hero, and four vehicles.
// A soft ellipse shadow under everything keeps the top-down world grounded.

export function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  ctx.fillStyle = "rgba(10, 40, 50, " + alpha + ")";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

export function paintTree(ctx, x, y, scale, color, seed, time) {
  const sway = Math.sin(time * 1.3 + seed * 20) * 2;
  shadow(ctx, x + 6, y + 8, 20 * scale, 7 * scale, 0.2);
  ctx.fillStyle = "#6d4c2f";
  ctx.fillRect(x - 3 * scale, y - 14 * scale, 6 * scale, 16 * scale);
  const blobs = [
    [0, -34, 22],
    [-16, -22, 16],
    [16, -22, 16],
    [0, -48, 16],
  ];
  for (const [bx, by, br] of blobs) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + bx * scale + sway, y + by * scale, br * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.arc(x - 7 * scale + sway, y - 42 * scale, 10 * scale, 0, Math.PI * 2);
  ctx.fill();
  if (seed > 0.72) {
    ctx.fillStyle = "#ff8fa3";
    for (let i = 0; i < 6; i++) {
      const a = seed * 40 + i * 1.1;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 15 * scale + sway, y - 32 * scale + Math.sin(a) * 11 * scale, 2.6 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function paintPine(ctx, x, y, scale, color, seed) {
  shadow(ctx, x + 6, y + 8, 17 * scale, 6 * scale, 0.2);
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(x - 3 * scale, y - 10 * scale, 6 * scale, 12 * scale);
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * scale;
    const top = y - (58 - i * 15) * scale;
    ctx.fillStyle = i === 2 ? color : shade(color, -14 + i * 8);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x - w / 2, top + 26 * scale);
    ctx.lineTo(x + w / 2, top + 26 * scale);
    ctx.closePath();
    ctx.fill();
  }
  if (seed > 0.6) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(x, y - 58 * scale);
    ctx.lineTo(x - 6 * scale, y - 46 * scale);
    ctx.lineTo(x + 6 * scale, y - 46 * scale);
    ctx.closePath();
    ctx.fill();
  }
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return "rgb(" + r + "," + g + "," + b + ")";
}

export function paintHouse(ctx, house, district, time) {
  const { x, y, w, h } = house;
  shadow(ctx, x + 8, y + h * 0.42, w * 0.62, 11, 0.24);
  ctx.fillStyle = house.wall;
  roundedRect(ctx, x - w / 2, y - h / 2, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,30,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Roof: two slabs meeting at a ridge, with a bright crest line.
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 7, y - h / 2 + 4);
  ctx.lineTo(x, y - h / 2 - h * 0.52);
  ctx.lineTo(x + w / 2 + 7, y - h / 2 + 4);
  ctx.lineTo(x + w / 2, y - h / 2 + 12);
  ctx.lineTo(x - w / 2, y - h / 2 + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade(house.roof.startsWith("#") ? house.roof : "#b5522a", 46);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 5, y - h / 2 + 3);
  ctx.lineTo(x, y - h / 2 - h * 0.52);
  ctx.lineTo(x + w / 2 + 5, y - h / 2 + 3);
  ctx.stroke();
  if (house.chimney) {
    ctx.fillStyle = "#8d6e63";
    ctx.fillRect(x + w * 0.24, y - h / 2 - h * 0.42, 9, 16);
    const puff = (time * 0.5 + house.seed) % 1;
    ctx.fillStyle = "rgba(255,255,255," + (0.5 - puff * 0.4) + ")";
    ctx.beginPath();
    ctx.arc(x + w * 0.24 + 5 + puff * 9, y - h / 2 - h * 0.42 - 6 - puff * 22, 4 + puff * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Door and glowing windows.
  ctx.fillStyle = "#6d4c2f";
  roundedRect(ctx, x - 6, y + h / 2 - 20, 12, 20, 5);
  ctx.fill();
  ctx.fillStyle = "#ffd54f";
  ctx.fillRect(x - w / 2 + 8, y - 4, 10, 10);
  ctx.fillRect(x + w / 2 - 18, y - 4, 10, 10);
  ctx.strokeStyle = "rgba(90,60,30,0.5)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x - w / 2 + 8, y - 4, 10, 10);
  ctx.strokeRect(x + w / 2 - 18, y - 4, 10, 10);
  if (house.awning) {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#ffffff" : district.accent;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + 4 + i * (w - 8) / 5, y + h / 2 - 24);
      ctx.lineTo(x - w / 2 + 4 + (i + 1) * (w - 8) / 5, y + h / 2 - 24);
      ctx.lineTo(x - w / 2 + 8 + (i + 1) * (w - 8) / 5, y + h / 2 - 14);
      ctx.lineTo(x - w / 2 + 8 + i * (w - 8) / 5, y + h / 2 - 14);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function paintField(ctx, item, district) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rotation || 0);
  const w = 118 * item.scale;
  const h = 72 * item.scale;
  ctx.fillStyle = item.seed > 0.5 ? "#e9c46a" : "#a7c957";
  roundedRect(ctx, -w / 2, -h / 2, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,70,20,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 8, i * h / 8);
    ctx.lineTo(w / 2 - 8, i * h / 8);
    ctx.stroke();
  }
  ctx.fillStyle = district.accent;
  for (let i = 0; i < 9; i++) {
    const fx = -w / 2 + 12 + ((i * 37 + item.seed * 60) % (w - 24));
    const fy = -h / 2 + 10 + ((i * 23) % (h - 20));
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function paintScenery(ctx, item, district, time, daylight) {
  const { x, y, scale, seed } = item;
  if (item.kind === "tree") paintTree(ctx, x, y, scale, district.tree, seed, time);
  else if (item.kind === "pine") paintPine(ctx, x, y, scale, district.tree, seed);
  else if (item.kind === "field") paintField(ctx, item, district);
  else if (item.kind === "rock") {
    shadow(ctx, x + 4, y + 5, 15 * scale, 5 * scale, 0.2);
    ctx.fillStyle = "#9aa5a8";
    ctx.beginPath();
    ctx.moveTo(x - 15 * scale, y + 6 * scale);
    ctx.lineTo(x - 8 * scale, y - 11 * scale);
    ctx.lineTo(x + 4 * scale, y - 16 * scale);
    ctx.lineTo(x + 15 * scale, y - 4 * scale);
    ctx.lineTo(x + 13 * scale, y + 7 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(x - 8 * scale, y - 11 * scale);
    ctx.lineTo(x + 4 * scale, y - 16 * scale);
    ctx.lineTo(x + 7 * scale, y - 6 * scale);
    ctx.lineTo(x - 3 * scale, y - 3 * scale);
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === "bush") {
    shadow(ctx, x + 3, y + 5, 14 * scale, 5 * scale, 0.18);
    ctx.fillStyle = shade(district.tree, 22);
    for (const [bx, by, br] of [[-9, -4, 10], [8, -5, 11], [0, -12, 12]]) {
      ctx.beginPath();
      ctx.arc(x + bx * scale, y + by * scale, br * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ff8fa3";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(seed * 30 + i * 1.7) * 11 * scale, y - 8 * scale + Math.sin(i * 2.3) * 6 * scale, 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.kind === "flowers") {
    const colors = ["#ff7b9c", "#ffe066", "#c77dff", "#ffffff", "#ff9f1c"];
    for (let i = 0; i < 12; i++) {
      const fx = x + Math.cos(seed * 50 + i * 2.4) * 20 * scale;
      const fy = y + Math.sin(seed * 40 + i * 1.9) * 12 * scale;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath();
      ctx.arc(fx, fy, 1.3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.kind === "grass") {
    ctx.strokeStyle = shade(district.tree, 40);
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const gx = x + Math.cos(seed * 60 + i * 1.4) * 15 * scale;
      ctx.beginPath();
      ctx.moveTo(gx, y + 4);
      ctx.quadraticCurveTo(gx + 3, y - 8 * scale, gx + Math.sin(time * 2 + i) * 4, y - 14 * scale);
      ctx.stroke();
    }
  } else if (item.kind === "lamp") {
    shadow(ctx, x + 3, y + 4, 8, 3, 0.2);
    ctx.strokeStyle = "#37474f";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 34);
    ctx.stroke();
    const glow = 0.35 + (1 - daylight) * 0.65;
    ctx.fillStyle = "rgba(255, 213, 79, " + glow * 0.35 + ")";
    ctx.beginPath();
    ctx.arc(x, y - 40, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd54f";
    ctx.beginPath();
    ctx.arc(x, y - 40, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#37474f";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// ---- Landmarks -------------------------------------------------------
// Thirty kinds, each a small recognisable silhouette. Signature landmarks
// are drawn at 1.5x and carry a golden name plate in the world renderer.

export function paintLandmark(ctx, landmark, spot, district, time, daylight) {
  const x = spot.x;
  const y = spot.y;
  const s = spot.scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(spot.flip * s, s);
  shadow(ctx, 8, 10, 44, 13, 0.24);
  const kind = landmark.kind;
  if (kind === "lighthouse") paintLighthouse(ctx, district, time, daylight);
  else if (kind === "windmill") paintWindmill(ctx, district, time);
  else if (kind === "volcano") paintVolcano(ctx, district, time);
  else if (kind === "crystal") paintCrystal(ctx, district, time);
  else if (kind === "greatTree") paintGreatTree(ctx, district, time);
  else if (kind === "obelisk") paintObelisk(ctx, district);
  else if (kind === "iceSpire") paintIceSpire(ctx, district, time);
  else if (kind === "coralArch") paintCoralArch(ctx, district, time);
  else if (kind === "clockTower") paintClockTower(ctx, district, time);
  else if (kind === "skyBridge") paintSkyBridge(ctx, district);
  else if (kind === "harborDock" || kind === "ferryPier" || kind === "boathouse") paintDock(ctx, district, kind, time);
  else if (kind === "marketStall" || kind === "bakery" || kind === "workshop" || kind === "library") paintShop(ctx, district, kind);
  else if (kind === "shrine" || kind === "stoneCircle" || kind === "bellArch" || kind === "gardenGate") paintStonework(ctx, district, kind, time);
  else if (kind === "waterTower" || kind === "observatory" || kind === "lookout") paintTower(ctx, district, kind, time);
  else if (kind === "bandstand" || kind === "greenhouse" || kind === "apiary") paintPavilion(ctx, district, kind, time);
  else if (kind === "kiteField") paintKiteField(ctx, district, time);
  else if (kind === "fountain") paintFountain(ctx, district, time);
  else if (kind === "muralWall") paintMural(ctx, district);
  else paintObelisk(ctx, district);
  ctx.restore();
}

function paintLighthouse(ctx, district, time, daylight) {
  ctx.fillStyle = "#f7f3e8";
  ctx.beginPath();
  ctx.moveTo(-17, 8);
  ctx.lineTo(-11, -96);
  ctx.lineTo(11, -96);
  ctx.lineTo(17, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e63946";
  for (const [yy, hh] of [[-78, 17], [-44, 17], [-10, 17]]) {
    ctx.beginPath();
    ctx.moveTo(-14 + (yy + 96) * 0.045, yy);
    ctx.lineTo(14 - (yy + 96) * 0.045, yy);
    ctx.lineTo(14 - (yy + hh + 96) * 0.045, yy + hh);
    ctx.lineTo(-14 + (yy + hh + 96) * 0.045, yy + hh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#263238";
  ctx.fillRect(-14, -112, 28, 17);
  ctx.fillStyle = "#ffd54f";
  ctx.fillRect(-8, -109, 16, 11);
  ctx.fillStyle = "#e63946";
  ctx.beginPath();
  ctx.moveTo(-17, -112);
  ctx.lineTo(0, -130);
  ctx.lineTo(17, -112);
  ctx.closePath();
  ctx.fill();
  const beamAlpha = 0.1 + (1 - daylight) * 0.3;
  const sweep = Math.sin(time * 0.7) * 0.5;
  ctx.save();
  ctx.translate(0, -103);
  ctx.rotate(sweep);
  const gradient = ctx.createLinearGradient(0, 0, 190, 0);
  gradient.addColorStop(0, "rgba(255, 240, 170, " + beamAlpha + ")");
  gradient.addColorStop(1, "rgba(255, 240, 170, 0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(190, -34);
  ctx.lineTo(190, 34);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#6d4c2f";
  roundedRect(ctx, -6, -16, 12, 24, 5);
  ctx.fill();
  void district;
}

function paintWindmill(ctx, district, time) {
  ctx.fillStyle = "#fff6e5";
  ctx.beginPath();
  ctx.moveTo(-20, 8);
  ctx.lineTo(-12, -78);
  ctx.lineTo(12, -78);
  ctx.lineTo(20, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,30,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = district.roof;
  ctx.beginPath();
  ctx.moveTo(-16, -78);
  ctx.lineTo(0, -100);
  ctx.lineTo(16, -78);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(0, -82);
  ctx.rotate(time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#8d6e63";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(9, -14);
    ctx.lineTo(11, -58);
    ctx.lineTo(-2, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = district.accent;
    ctx.fillRect(0, -58, 10, 12);
  }
  ctx.restore();
  ctx.fillStyle = "#6d4c2f";
  ctx.beginPath();
  ctx.arc(0, -82, 6, 0, Math.PI * 2);
  ctx.fill();
  roundedRect(ctx, -6, -18, 12, 26, 5);
  ctx.fill();
  ctx.fillStyle = "#ffd54f";
  ctx.fillRect(-13, -52, 9, 11);
  ctx.fillRect(5, -38, 9, 11);
}

function paintVolcano(ctx, district, time) {
  ctx.fillStyle = "#7a4a3a";
  ctx.beginPath();
  ctx.moveTo(-78, 12);
  ctx.lineTo(-24, -88);
  ctx.lineTo(24, -88);
  ctx.lineTo(78, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#96604a";
  ctx.beginPath();
  ctx.moveTo(-24, -88);
  ctx.lineTo(0, -88);
  ctx.lineTo(16, 12);
  ctx.lineTo(-38, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ff7043";
  ctx.beginPath();
  ctx.ellipse(0, -88, 25, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath();
  ctx.ellipse(0, -89, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ff7043";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-8, -84);
  ctx.quadraticCurveTo(-20, -40, -30, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, -84);
  ctx.quadraticCurveTo(26, -46, 40, 4);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const puff = (time * 0.24 + i * 0.27) % 1;
    ctx.fillStyle = "rgba(255,255,255," + (0.55 - puff * 0.45) + ")";
    ctx.beginPath();
    ctx.arc(Math.sin(i * 3 + time) * 8 + puff * 26, -98 - puff * 58, 9 + puff * 17, 0, Math.PI * 2);
    ctx.fill();
  }
  void district;
}

function paintCrystal(ctx, district, time) {
  const shards = [
    [0, -118, 21, "#9ff5ff"],
    [-30, -78, 15, district.accent],
    [30, -88, 17, "#c77dff"],
    [-14, -52, 11, "#ffffff"],
    [16, -44, 10, "#7fd8c8"],
  ];
  for (const [sx, top, w, color] of shards) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx + w, -6);
    ctx.lineTo(sx + w * 0.3, 8);
    ctx.lineTo(sx - w * 0.7, 8);
    ctx.lineTo(sx - w, -20);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx + w * 0.35, -10);
    ctx.lineTo(sx - w * 0.25, -10);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.4 + i * 1.7));
    ctx.fillStyle = "rgba(255,255,255," + twinkle + ")";
    const tx = Math.cos(i * 2.2) * 42;
    const ty = -30 - (i % 4) * 24;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 7);
    ctx.lineTo(tx + 2.4, ty - 2.4);
    ctx.lineTo(tx + 7, ty);
    ctx.lineTo(tx + 2.4, ty + 2.4);
    ctx.lineTo(tx, ty + 7);
    ctx.lineTo(tx - 2.4, ty + 2.4);
    ctx.lineTo(tx - 7, ty);
    ctx.lineTo(tx - 2.4, ty - 2.4);
    ctx.closePath();
    ctx.fill();
  }
}

function paintGreatTree(ctx, district, time) {
  ctx.fillStyle = "#6d4c2f";
  ctx.beginPath();
  ctx.moveTo(-11, 10);
  ctx.quadraticCurveTo(-7, -52, -16, -82);
  ctx.lineTo(16, -82);
  ctx.quadraticCurveTo(7, -52, 11, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#6d4c2f";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  for (const [ex, ey] of [[-52, -104], [52, -108], [-30, -126], [34, -130]]) {
    ctx.beginPath();
    ctx.moveTo(0, -78);
    ctx.quadraticCurveTo(ex * 0.5, -96, ex, ey);
    ctx.stroke();
  }
  const sway = Math.sin(time * 0.9) * 2.5;
  const canopy = [
    [0, -138, 47],
    [-48, -112, 34],
    [48, -114, 35],
    [-22, -158, 32],
    [26, -156, 30],
  ];
  for (const [cx, cy, r] of canopy) {
    ctx.fillStyle = district.tree;
    ctx.beginPath();
    ctx.arc(cx + sway, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.arc(-18 + sway, -150, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = district.accent;
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 52 + sway, -128 + Math.sin(a * 1.3) * 30, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // A little door in the trunk: someone lives here.
  ctx.fillStyle = "#4e342e";
  roundedRect(ctx, -8, -18, 16, 28, 7);
  ctx.fill();
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath();
  ctx.arc(4, -4, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function paintObelisk(ctx, district) {
  ctx.fillStyle = "#cfd8dc";
  ctx.beginPath();
  ctx.moveTo(-13, 8);
  ctx.lineTo(-8, -104);
  ctx.lineTo(0, -122);
  ctx.lineTo(8, -104);
  ctx.lineTo(13, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.beginPath();
  ctx.moveTo(0, -122);
  ctx.lineTo(8, -104);
  ctx.lineTo(13, 8);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = district.accent;
  ctx.beginPath();
  ctx.arc(0, -82, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(60,70,80,0.5)";
  ctx.lineWidth = 2;
  for (const yy of [-58, -38, -18]) {
    ctx.beginPath();
    ctx.moveTo(-7, yy);
    ctx.lineTo(7, yy);
    ctx.stroke();
  }
  ctx.fillStyle = "#90a4ae";
  ctx.fillRect(-24, 4, 48, 9);
}

function paintIceSpire(ctx, district, time) {
  const spikes = [
    [0, -126, 20, "#e1f5fe"],
    [-30, -84, 14, "#b3e5fc"],
    [30, -94, 15, "#ffffff"],
    [-13, -56, 10, "#81d4fa"],
  ];
  for (const [sx, top, w, color] of spikes) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx + w, 8);
    ctx.lineTo(sx - w, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx + w * 0.3, 8);
    ctx.lineTo(sx - w * 0.3, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = district.accent;
  ctx.globalAlpha = 0.55 + 0.3 * Math.sin(time * 1.6);
  ctx.beginPath();
  ctx.arc(0, -132, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function paintCoralArch(ctx, district, time) {
  ctx.strokeStyle = "#ff7b9c";
  ctx.lineWidth = 17;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, -6, 52, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = "#ff9eb5";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, -6, 52, Math.PI * 1.05, Math.PI * 1.7);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    const cx = Math.cos(a) * 52;
    const cy = -6 + Math.sin(a) * 52;
    ctx.fillStyle = i % 2 ? "#ffb74d" : district.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ff7b9c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15 - 5);
    ctx.stroke();
  }
  const bob = Math.sin(time * 2) * 3;
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath();
  ctx.ellipse(0, -72 + bob, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, -72 + bob);
  ctx.lineTo(24, -80 + bob);
  ctx.lineTo(24, -64 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.arc(-6, -74 + bob, 2, 0, Math.PI * 2);
  ctx.fill();
}

function paintClockTower(ctx, district, time) {
  ctx.fillStyle = "#fff6e5";
  ctx.fillRect(-19, -104, 38, 112);
  ctx.strokeStyle = "rgba(90,60,30,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(-19, -104, 38, 112);
  ctx.fillStyle = district.roof;
  ctx.beginPath();
  ctx.moveTo(-26, -104);
  ctx.lineTo(0, -140);
  ctx.lineTo(26, -104);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = district.accent;
  ctx.beginPath();
  ctx.moveTo(0, -140);
  ctx.lineTo(24, -133);
  ctx.lineTo(0, -126);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, -80, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#37474f";
  ctx.lineWidth = 3;
  ctx.stroke();
  const minute = time * 0.5;
  const hour = time * 0.06 + 2;
  ctx.strokeStyle = "#263238";
  ctx.lineCap = "round";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -80);
  ctx.lineTo(Math.sin(hour) * 9, -80 - Math.cos(hour) * 9);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -80);
  ctx.lineTo(Math.sin(minute) * 13, -80 - Math.cos(minute) * 13);
  ctx.stroke();
  ctx.fillStyle = "#ffd54f";
  ctx.fillRect(-6, -48, 12, 15);
  ctx.fillStyle = "#6d4c2f";
  roundedRect(ctx, -7, -18, 14, 26, 6);
  ctx.fill();
}

function paintSkyBridge(ctx, district) {
  ctx.fillStyle = "#8d9aa5";
  for (const px of [-56, 44]) {
    ctx.beginPath();
    ctx.moveTo(px, 10);
    ctx.lineTo(px + 6, -64);
    ctx.lineTo(px + 18, -64);
    ctx.lineTo(px + 24, 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = "#a9744f";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-58, -62);
  ctx.quadraticCurveTo(0, -88, 58, -62);
  ctx.stroke();
  ctx.strokeStyle = district.accent;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-58, -72);
  ctx.quadraticCurveTo(0, -99, 58, -72);
  ctx.stroke();
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const bx = -58 + t * 116;
    const by = -62 - Math.sin(t * Math.PI) * 24;
    ctx.strokeStyle = "#8d6e63";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, by - 11);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? "#ff7b9c" : "#ffd54f";
    ctx.beginPath();
    ctx.moveTo(bx, by - 11);
    ctx.lineTo(bx + 10, by - 8);
    ctx.lineTo(bx, by - 5);
    ctx.closePath();
    ctx.fill();
  }
}

function paintDock(ctx, district, kind, time) {
  ctx.fillStyle = "#a9744f";
  for (let i = 0; i < 6; i++) ctx.fillRect(-58 + i * 19, -8, 16, 22);
  ctx.fillStyle = "#8d5a3a";
  ctx.fillRect(-62, -12, 124, 7);
  for (const px of [-54, -18, 18, 54]) {
    ctx.fillStyle = "#6d4c2f";
    ctx.fillRect(px - 3, -26, 7, 34);
    ctx.fillStyle = district.accent;
    ctx.beginPath();
    ctx.arc(px, -30, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (kind === "boathouse") {
    ctx.fillStyle = "#fff6e5";
    ctx.fillRect(-34, -66, 68, 54);
    ctx.fillStyle = district.roof;
    ctx.beginPath();
    ctx.moveTo(-42, -66);
    ctx.lineTo(0, -94);
    ctx.lineTo(42, -66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#37474f";
    roundedRect(ctx, -17, -48, 34, 36, 6);
    ctx.fill();
  }
  const bob = Math.sin(time * 1.8) * 2.5;
  ctx.save();
  ctx.translate(34, 22 + bob);
  ctx.fillStyle = "#2ec4b6";
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(26, 0);
  ctx.lineTo(17, 13);
  ctx.lineTo(-17, 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#6d4c2f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -34);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(2, -34);
  ctx.lineTo(2, -4);
  ctx.lineTo(22, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function paintShop(ctx, district, kind) {
  ctx.fillStyle = "#fff6e5";
  roundedRect(ctx, -38, -58, 76, 66, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,30,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = district.roof;
  ctx.beginPath();
  ctx.moveTo(-46, -58);
  ctx.lineTo(0, -88);
  ctx.lineTo(46, -58);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff" : district.accent;
    ctx.beginPath();
    ctx.moveTo(-38 + i * 12.6, -34);
    ctx.lineTo(-38 + (i + 1) * 12.6, -34);
    ctx.lineTo(-34 + (i + 1) * 12.6, -20);
    ctx.lineTo(-34 + i * 12.6, -20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#b3e5fc";
  ctx.fillRect(-30, -16, 24, 18);
  ctx.fillStyle = "#6d4c2f";
  roundedRect(ctx, 8, -18, 17, 26, 5);
  ctx.fill();
  const icons = { marketStall: "#ff9f1c", bakery: "#d7a05a", workshop: "#90a4ae", library: "#7b5ea7" };
  ctx.fillStyle = icons[kind] || district.accent;
  ctx.beginPath();
  ctx.arc(0, -66, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const letters = { marketStall: "M", bakery: "B", workshop: "W", library: "L" };
  ctx.fillText(letters[kind] || "S", 0, -65);
}

function paintStonework(ctx, district, kind, time) {
  if (kind === "stoneCircle") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sx = Math.cos(a) * 46;
      const sy = Math.sin(a) * 18 - 6;
      const hgt = 34 + (i % 3) * 9;
      ctx.fillStyle = i % 2 ? "#9aa5a8" : "#b0bec5";
      roundedRect(ctx, sx - 8, sy - hgt, 16, hgt, 5);
      ctx.fill();
    }
    ctx.fillStyle = district.accent;
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time * 2);
    ctx.beginPath();
    ctx.arc(0, -34, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  ctx.fillStyle = "#cfd8dc";
  ctx.fillRect(-40, -72, 13, 80);
  ctx.fillRect(27, -72, 13, 80);
  ctx.fillStyle = district.roof;
  ctx.beginPath();
  ctx.moveTo(-50, -72);
  ctx.lineTo(0, -98);
  ctx.lineTo(50, -72);
  ctx.lineTo(42, -62);
  ctx.lineTo(-42, -62);
  ctx.closePath();
  ctx.fill();
  if (kind === "bellArch") {
    const swing = Math.sin(time * 1.7) * 0.22;
    ctx.save();
    ctx.translate(0, -64);
    ctx.rotate(swing);
    ctx.fillStyle = "#ffd54f";
    ctx.beginPath();
    ctx.moveTo(-11, 22);
    ctx.quadraticCurveTo(-11, 2, 0, 0);
    ctx.quadraticCurveTo(11, 2, 11, 22);
    ctx.lineTo(14, 27);
    ctx.lineTo(-14, 27);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 31, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (kind === "shrine") {
    ctx.fillStyle = "#fff6e5";
    roundedRect(ctx, -16, -34, 32, 40, 5);
    ctx.fill();
    ctx.fillStyle = district.accent;
    ctx.beginPath();
    ctx.arc(0, -18, 8, 0, Math.PI * 2);
    ctx.fill();
    for (const lx of [-26, 26]) {
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      ctx.arc(lx, -8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = district.tree;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -30, 30, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#ff8fa3";
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 30, -30 + Math.sin(a) * 30, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintTower(ctx, district, kind, time) {
  ctx.strokeStyle = "#78909c";
  ctx.lineWidth = 6;
  for (const [lx, rx] of [[-26, 26], [-18, 18]]) {
    ctx.beginPath();
    ctx.moveTo(lx, 8);
    ctx.lineTo(rx * 0.45, -62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx, 8);
    ctx.lineTo(lx * 0.45, -62);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  for (const yy of [-16, -38]) {
    ctx.beginPath();
    ctx.moveTo(-22, yy);
    ctx.lineTo(22, yy);
    ctx.stroke();
  }
  if (kind === "waterTower") {
    ctx.fillStyle = "#4fc3f7";
    roundedRect(ctx, -30, -102, 60, 42, 12);
    ctx.fill();
    ctx.fillStyle = district.roof;
    ctx.beginPath();
    ctx.moveTo(-34, -100);
    ctx.lineTo(0, -122);
    ctx.lineTo(34, -100);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillRect(-30, -88, 60, 7);
  } else if (kind === "observatory") {
    ctx.fillStyle = "#eceff1";
    ctx.beginPath();
    ctx.arc(0, -66, 30, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-30, -66, 60, 8);
    ctx.save();
    ctx.translate(6, -84);
    ctx.rotate(-0.65 + Math.sin(time * 0.4) * 0.08);
    ctx.fillStyle = "#37474f";
    roundedRect(ctx, 0, -7, 52, 14, 6);
    ctx.fill();
    ctx.fillStyle = district.accent;
    ctx.fillRect(44, -7, 8, 14);
    ctx.restore();
  } else {
    ctx.fillStyle = "#fff6e5";
    roundedRect(ctx, -30, -96, 60, 36, 6);
    ctx.fill();
    ctx.fillStyle = district.roof;
    ctx.beginPath();
    ctx.moveTo(-38, -96);
    ctx.lineTo(0, -120);
    ctx.lineTo(38, -96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#b3e5fc";
    ctx.fillRect(-22, -88, 44, 16);
    ctx.fillStyle = district.accent;
    ctx.beginPath();
    ctx.moveTo(0, -120);
    ctx.lineTo(22, -114);
    ctx.lineTo(0, -108);
    ctx.closePath();
    ctx.fill();
  }
}

function paintPavilion(ctx, district, kind, time) {
  if (kind === "greenhouse") {
    ctx.fillStyle = "rgba(179, 229, 252, 0.75)";
    ctx.beginPath();
    ctx.arc(0, 4, 46, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#4a7a5b";
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      const a = Math.PI + (i / 4) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(Math.cos(a) * 46, 4 + Math.sin(a) * 46);
      ctx.stroke();
    }
    ctx.fillStyle = district.tree;
    for (const [px, pr] of [[-24, 13], [0, 17], [24, 12]]) {
      ctx.beginPath();
      ctx.arc(px, -6, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ff8fa3";
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(-30 + i * 9, -14 - (i % 3) * 7, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (kind === "apiary") {
    for (let i = 0; i < 3; i++) {
      const bx = -34 + i * 34;
      for (let level = 0; level < 3; level++) {
        ctx.fillStyle = level % 2 ? "#f5d76e" : "#e9c46a";
        roundedRect(ctx, bx - 14, -14 - level * 17, 28, 16, 3);
        ctx.fill();
        ctx.strokeStyle = "rgba(120,85,20,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = district.roof;
      ctx.beginPath();
      ctx.moveTo(bx - 17, -64);
      ctx.lineTo(bx, -78);
      ctx.lineTo(bx + 17, -64);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 7; i++) {
      const bx = Math.sin(time * 2.6 + i * 2.1) * 44;
      const by = -52 + Math.cos(time * 3.4 + i * 1.7) * 16;
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      ctx.ellipse(bx, by, 4.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.beginPath();
      ctx.ellipse(bx, by - 4, 4, 2, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Bandstand.
  ctx.fillStyle = "#d7ccc8";
  ctx.beginPath();
  ctx.ellipse(0, 6, 50, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8d6e63";
  ctx.lineWidth = 5;
  for (const px of [-40, -14, 14, 40]) {
    ctx.beginPath();
    ctx.moveTo(px, 2);
    ctx.lineTo(px, -52);
    ctx.stroke();
  }
  ctx.fillStyle = district.roof;
  ctx.beginPath();
  ctx.moveTo(-56, -52);
  ctx.lineTo(0, -92);
  ctx.lineTo(56, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = district.accent;
  ctx.beginPath();
  ctx.arc(0, -94, 6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const fx = -48 + t * 96;
    const fy = -50 + Math.sin(t * Math.PI) * 9;
    ctx.fillStyle = ["#ff7b9c", "#ffd54f", "#2ec4b6", "#c77dff"][i % 4];
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 9, fy + 2);
    ctx.lineTo(fx + 4, fy + 12);
    ctx.closePath();
    ctx.fill();
  }
}

function paintKiteField(ctx, district, time) {
  ctx.strokeStyle = "#8d6e63";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(0, -34);
  ctx.stroke();
  const kiteColors = [district.accent, "#ff7b9c", "#2ec4b6", "#ffd54f"];
  for (let i = 0; i < 4; i++) {
    const kx = -48 + i * 32 + Math.sin(time * 1.4 + i * 1.8) * 7;
    const ky = -88 - (i % 2) * 30 + Math.cos(time * 1.9 + i) * 6;
    ctx.strokeStyle = "rgba(60,60,60,0.45)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.quadraticCurveTo(kx * 0.5, -58, kx, ky + 14);
    ctx.stroke();
    ctx.fillStyle = kiteColors[i];
    ctx.beginPath();
    ctx.moveTo(kx, ky - 18);
    ctx.lineTo(kx + 14, ky);
    ctx.lineTo(kx, ky + 20);
    ctx.lineTo(kx - 14, ky);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.moveTo(kx, ky - 18);
    ctx.lineTo(kx + 14, ky);
    ctx.lineTo(kx, ky);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = kiteColors[i];
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(kx, ky + 20);
    ctx.quadraticCurveTo(kx + 8, ky + 34, kx - 4, ky + 46);
    ctx.stroke();
  }
}

function paintFountain(ctx, district, time) {
  ctx.fillStyle = "#b0bec5";
  ctx.beginPath();
  ctx.ellipse(0, 4, 52, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4fc3f7";
  ctx.beginPath();
  ctx.ellipse(0, 1, 44, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#90a4ae";
  ctx.fillRect(-6, -42, 12, 44);
  ctx.beginPath();
  ctx.ellipse(0, -42, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = district.accent;
  ctx.beginPath();
  ctx.arc(0, -56, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(179, 229, 252, 0.9)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.quadraticCurveTo(dir * 26, -66, dir * 40, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.quadraticCurveTo(dir * 18, -52, dir * 30, -2);
    ctx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const phase = (time * 0.9 + i * 0.13) % 1;
    ctx.fillStyle = "rgba(255,255,255," + (0.9 - phase * 0.7) + ")";
    ctx.beginPath();
    ctx.arc(Math.cos(i * 2.5) * 34, -2 - phase * 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintMural(ctx, district) {
  ctx.fillStyle = "#eceff1";
  roundedRect(ctx, -52, -74, 104, 82, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,30,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#7fd8e8";
  ctx.fillRect(-46, -68, 92, 44);
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath();
  ctx.arc(28, -54, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = district.land[1];
  ctx.beginPath();
  ctx.ellipse(-12, -26, 34, 13, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = district.roof;
  ctx.beginPath();
  ctx.moveTo(-24, -34);
  ctx.lineTo(-12, -48);
  ctx.lineTo(0, -34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  for (const wy of [-14, -4]) {
    ctx.beginPath();
    for (let x = -44; x <= 44; x += 8) {
      const yy = wy + Math.sin(x * 0.3) * 2.4;
      if (x === -44) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

// ---- People ----------------------------------------------------------

const SKIN_TONES = ["#ffdbb4", "#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#ffcf9f"];

export function paintPerson(ctx, x, y, options) {
  const scale = options.scale || 1;
  const walk = options.moving ? Math.sin(options.walkPhase) : 0;
  const bob = options.moving ? Math.abs(Math.sin(options.walkPhase)) * 3 : Math.sin(options.time * 2 + x * 0.01) * 0.8;
  shadow(ctx, x + 3, y + 4, 14 * scale, 5 * scale, 0.26);
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(scale, scale);
  const facing = Math.cos(options.angle || 0) < -0.25 ? -1 : 1;
  ctx.scale(facing, 1);
  // Legs with a walking swing.
  ctx.strokeStyle = options.trousers || "#37474f";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-3, -14);
  ctx.lineTo(-3 + walk * 7, -1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(3, -14);
  ctx.lineTo(3 - walk * 7, -1);
  ctx.stroke();
  // Shoes.
  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.ellipse(-3 + walk * 7 + 2, 0, 5, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(3 - walk * 7 + 2, 0, 5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: rounded shirt with a belt stripe.
  ctx.fillStyle = options.shirt;
  roundedRect(ctx, -10, -36, 20, 24, 8);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(-10, -20, 20, 4);
  // Arms swing opposite the legs.
  ctx.strokeStyle = options.shirt;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-9, -32);
  ctx.lineTo(-13 - walk * 6, -16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(9, -32);
  ctx.lineTo(13 + walk * 6, -16);
  ctx.stroke();
  ctx.fillStyle = options.skin;
  ctx.beginPath();
  ctx.arc(-13 - walk * 6, -15, 3.4, 0, Math.PI * 2);
  ctx.arc(13 + walk * 6, -15, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Head, hair, face.
  ctx.fillStyle = options.skin;
  ctx.beginPath();
  ctx.arc(0, -46, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = options.hair;
  ctx.beginPath();
  ctx.arc(0, -49, 10.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(0, -42, -10.5, -49);
  ctx.closePath();
  ctx.fill();
  if (options.hat) {
    ctx.fillStyle = options.hat;
    ctx.beginPath();
    ctx.ellipse(0, -53, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    roundedRect(ctx, -8, -63, 16, 11, 5);
    ctx.fill();
  }
  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.arc(3.6, -45, 1.5, 0, Math.PI * 2);
  ctx.arc(-2.4, -45, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#263238";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0.6, -41.5, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 138, 158, 0.55)";
  ctx.beginPath();
  ctx.arc(7, -41, 2.6, 0, Math.PI * 2);
  ctx.arc(-6, -41, 2.6, 0, Math.PI * 2);
  ctx.fill();
  if (options.carrying) {
    ctx.fillStyle = "#d7a05a";
    roundedRect(ctx, 8, -30, 15, 13, 3);
    ctx.fill();
    ctx.strokeStyle = "#8d5a3a";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -23.5);
    ctx.lineTo(23, -23.5);
    ctx.moveTo(15.5, -30);
    ctx.lineTo(15.5, -17);
    ctx.stroke();
  }
  if (options.scarf) {
    ctx.fillStyle = options.scarf;
    roundedRect(ctx, -9, -38, 18, 6, 3);
    ctx.fill();
    const flutter = Math.sin(options.time * 6 + x * 0.02) * 3;
    ctx.beginPath();
    ctx.moveTo(-9, -36);
    ctx.quadraticCurveTo(-20, -32 + flutter, -26, -24 + flutter);
    ctx.lineTo(-18, -22);
    ctx.quadraticCurveTo(-12, -28, -8, -30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function neighbourLook(person) {
  return {
    shirt: "hsl(" + person.shirtHue + ", 72%, 52%)",
    trousers: "hsl(" + ((person.shirtHue + 140) % 360) + ", 32%, 30%)",
    skin: SKIN_TONES[person.id % SKIN_TONES.length],
    hair: ["#3e2723", "#5d4037", "#212121", "#8d6e63", "#b0bec5", "#6a1b4d"][person.id % 6],
    hat: person.slot % 3 === 0 ? "hsl(" + ((person.shirtHue + 60) % 360) + ", 80%, 55%)" : null,
  };
}

export const HERO_LOOK = {
  shirt: "#ff6b35",
  trousers: "#1d5f7a",
  skin: "#f1c27d",
  hair: "#263238",
  hat: "#ffd54f",
  scarf: "#2ec4b6",
};

// ---- Vehicles --------------------------------------------------------

export function paintVehicle(ctx, vehicle, time, occupied, speedRatio = 0) {
  const { x, y, angle, kind, color } = vehicle;
  if (kind === "glider") {
    shadow(ctx, x + 26, y + 74, 52, 13, 0.2);
  } else if (kind === "boat") {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const ripple = ((time * 0.7 + i / 3) % 1) * 26;
      ctx.globalAlpha = 0.55 - ripple / 60;
      ctx.beginPath();
      ctx.ellipse(x, y + 12, 40 + ripple, 13 + ripple * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    shadow(ctx, x + 5, y + 12, kind === "car" ? 40 : 26, 10, 0.26);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (kind === "bicycle") paintBicycle(ctx, color, time, occupied, speedRatio);
  else if (kind === "car") paintCar(ctx, color, time, occupied, speedRatio);
  else if (kind === "boat") paintBoat(ctx, color, time, occupied, speedRatio);
  else if (kind === "glider") paintGlider(ctx, color, time, occupied, speedRatio);
  ctx.restore();
}

function wheel(ctx, x, y, r, spin) {
  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#eceff1";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#78909c";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = spin + (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85);
    ctx.stroke();
  }
}

function paintBicycle(ctx, color, time, occupied, speedRatio) {
  const spin = time * (2 + speedRatio * 16);
  wheel(ctx, -24, 8, 13, spin);
  wheel(ctx, 26, 8, 13, spin);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-24, 8);
  ctx.lineTo(-4, -14);
  ctx.lineTo(20, -12);
  ctx.lineTo(26, 8);
  ctx.moveTo(-4, -14);
  ctx.lineTo(2, 8);
  ctx.lineTo(-24, 8);
  ctx.moveTo(2, 8);
  ctx.lineTo(20, -12);
  ctx.stroke();
  ctx.strokeStyle = "#37474f";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(20, -12);
  ctx.lineTo(24, -22);
  ctx.moveTo(16, -24);
  ctx.lineTo(30, -21);
  ctx.stroke();
  ctx.fillStyle = "#6d4c2f";
  roundedRect(ctx, -14, -20, 15, 5, 2.5);
  ctx.fill();
  // Front basket with flowers.
  ctx.fillStyle = "#d7a05a";
  ctx.beginPath();
  ctx.moveTo(26, -16);
  ctx.lineTo(42, -16);
  ctx.lineTo(38, -2);
  ctx.lineTo(29, -2);
  ctx.closePath();
  ctx.fill();
  for (const [fx, fc] of [[30, "#ff7b9c"], [35, "#ffd54f"], [39, "#c77dff"]]) {
    ctx.fillStyle = fc;
    ctx.beginPath();
    ctx.arc(fx, -18, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (occupied) {
    paintPerson(ctx, -2, -12, {
      ...HERO_LOOK,
      angle: 0,
      moving: true,
      walkPhase: time * 10,
      time,
      scale: 0.92,
    });
  }
}

function paintCar(ctx, color, time, occupied, speedRatio) {
  const bounce = occupied ? Math.sin(time * 18) * speedRatio * 1.6 : 0;
  ctx.translate(0, bounce);
  wheel(ctx, -27, 15, 11, time * (2 + speedRatio * 20));
  wheel(ctx, 28, 15, 11, time * (2 + speedRatio * 20));
  ctx.fillStyle = color;
  roundedRect(ctx, -44, -14, 88, 30, 13);
  ctx.fill();
  ctx.fillStyle = shade(color, 26);
  roundedRect(ctx, -44, -14, 88, 12, 10);
  ctx.fill();
  ctx.fillStyle = "#b3e5fc";
  roundedRect(ctx, -24, -32, 50, 24, 10);
  ctx.fill();
  ctx.strokeStyle = shade(color, -30);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, -32);
  ctx.lineTo(2, -8);
  ctx.stroke();
  if (occupied) {
    ctx.fillStyle = HERO_LOOK.skin;
    ctx.beginPath();
    ctx.arc(13, -19, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = HERO_LOOK.hat;
    ctx.beginPath();
    ctx.ellipse(13, -24, 11, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fff9c4";
  ctx.beginPath();
  ctx.ellipse(43, -2, 5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e63946";
  ctx.beginPath();
  ctx.ellipse(-43, -2, 4, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  roundedRect(ctx, -40, 4, 80, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = "#37474f";
  ctx.font = "bold 9px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GROW-1", 0, 11.5);
  // Roof luggage: a tiny continent in a crate.
  ctx.fillStyle = "#d7a05a";
  roundedRect(ctx, -34, -40, 22, 12, 3);
  ctx.fill();
  ctx.fillStyle = "#43b581";
  ctx.beginPath();
  ctx.ellipse(-23, -41, 10, 5, 0, Math.PI, 0);
  ctx.fill();
}

function paintBoat(ctx, color, time, occupied, speedRatio) {
  const bob = Math.sin(time * 2.1) * 2;
  ctx.translate(0, bob);
  if (speedRatio > 0.05) {
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-40, side * 8);
      ctx.quadraticCurveTo(-70 - speedRatio * 40, side * 20, -104 - speedRatio * 60, side * 30);
      ctx.stroke();
    }
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-46, -16);
  ctx.lineTo(34, -16);
  ctx.quadraticCurveTo(56, -8, 58, 0);
  ctx.quadraticCurveTo(56, 8, 34, 16);
  ctx.lineTo(-46, 16);
  ctx.quadraticCurveTo(-54, 0, -46, -16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff6e5";
  ctx.beginPath();
  ctx.moveTo(-40, -11);
  ctx.lineTo(32, -11);
  ctx.quadraticCurveTo(48, -5, 49, 0);
  ctx.quadraticCurveTo(48, 5, 32, 11);
  ctx.lineTo(-40, 11);
  ctx.quadraticCurveTo(-46, 0, -40, -11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a9744f";
  for (const bx of [-28, -6, 16]) ctx.fillRect(bx, -11, 7, 22);
  ctx.strokeStyle = "#6d4c2f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(4, -58);
  ctx.stroke();
  const billow = Math.sin(time * 2.6) * 4;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(7, -58);
  ctx.quadraticCurveTo(34 + billow, -34, 7, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,30,0.3)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = "#ff7b9c";
  ctx.beginPath();
  ctx.moveTo(7, -52);
  ctx.quadraticCurveTo(24 + billow, -36, 7, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath();
  ctx.moveTo(4, -58);
  ctx.lineTo(24, -53);
  ctx.lineTo(4, -48);
  ctx.closePath();
  ctx.fill();
  if (occupied) {
    paintPerson(ctx, -18, -2, { ...HERO_LOOK, angle: 0, moving: false, walkPhase: 0, time, scale: 0.9 });
  }
}

function paintGlider(ctx, color, time, occupied, speedRatio) {
  const flap = Math.sin(time * 3.2) * (3 + speedRatio * 5);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(2, -52 - flap, -38, -64 - flap);
  ctx.quadraticCurveTo(-18, -22, -30, 0);
  ctx.quadraticCurveTo(-18, 22, -38, 64 + flap);
  ctx.quadraticCurveTo(2, 52 + flap, 34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ff7b9c";
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(6, -34 - flap * 0.6, -22, -42 - flap * 0.6);
  ctx.quadraticCurveTo(-8, -14, -14, 0);
  ctx.quadraticCurveTo(-8, 14, -22, 42 + flap * 0.6);
  ctx.quadraticCurveTo(6, 34 + flap * 0.6, 34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(12, -16, -4, -18);
  ctx.quadraticCurveTo(2, 0, -4, 18);
  ctx.quadraticCurveTo(12, 16, 34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(60,30,90,0.5)";
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.quadraticCurveTo(0, side * 30, -34, side * (60 + flap));
    ctx.stroke();
  }
  // Tail ribbons.
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = ["#2ec4b6", "#ffd54f", "#ff7b9c"][i];
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-30, (i - 1) * 6);
    ctx.quadraticCurveTo(-52, (i - 1) * 12 + Math.sin(time * 5 + i) * 5, -72, (i - 1) * 16 + Math.cos(time * 4 + i) * 7);
    ctx.stroke();
  }
  if (occupied) {
    paintPerson(ctx, 2, 10, { ...HERO_LOOK, angle: 0, moving: false, walkPhase: 0, time, scale: 0.9 });
  }
}
