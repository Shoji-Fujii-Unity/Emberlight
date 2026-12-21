/* ============================================================
   Emberlight — art.js
   7 Biome tilesets, Treasure Chests, Particles, Battle VFX,
   Hero equipment visuals, all NPCs, 19 Monsters & Bosses,
   and 6 Scenic Battle Backgrounds.
   ============================================================ */
"use strict";

/* ---------------- Particles & Battle VFX ---------------- */
let worldParticles = [];
let battleVFX = [];
let floatNums = [];

function spawnWorldParticles(dt) {
  if (worldParticles.length > 75) return;
  if (state === "title" || state === "victory") {
    if (chance(dt * 18)) {
      worldParticles.push({
        x: Math.random() * VW, y: VH + 10,
        vx: (Math.random() - 0.5) * 26, vy: -32 - Math.random() * 55,
        r: 1.5 + Math.random() * 2.8, life: 4 + Math.random() * 4, maxLife: 8,
        color: state === "victory" ? (chance(0.5) ? "#ffe57a" : "#7be8ff") : (chance(0.5) ? "#ffb84d" : "#ff6b35"),
        screen: true
      });
    }
    return;
  }
  if (!hero) return;
  const m = hero.map;
  if (m === "town") {
    if (chance(dt * 10)) {
      worldParticles.push({
        x: 11 * TILE + 15 + Math.random() * 10, y: 6 * TILE + 8,
        vx: (Math.random() - 0.5) * 10, vy: -18 - Math.random() * 22,
        r: 1.5 + Math.random() * 1.8, life: 1.4, maxLife: 1.8,
        color: chance(0.6) ? "#ffd76a" : "#ff7832", screen: false
      });
    }
    if (chance(dt * 4)) {
      const chimneys = [[4,2],[9,2],[16,2],[4,9],[18,7]];
      const [cx, cy] = chimneys[rnd(chimneys.length)];
      worldParticles.push({
        x: (cx + 1.3) * TILE, y: cy * TILE + 2,
        vx: 6 + Math.random() * 6, vy: -12 - Math.random() * 8,
        r: 3.5 + Math.random() * 3, life: 2.0, maxLife: 2.0,
        color: "rgba(235,240,255,0.34)", smoke: true, screen: false
      });
    }
  } else if (m === "field" || m === "port") {
    if (chance(dt * 7)) {
      worldParticles.push({
        x: Math.random() * MAPS[m][0].length * TILE, y: Math.random() * MAPS[m].length * TILE,
        vx: 12 + Math.random() * 14, vy: -4 + Math.random() * 8,
        r: 1.5 + Math.random() * 1.6, life: 3.2, maxLife: 3.2,
        color: m === "port" ? "rgba(220,245,255,0.62)" : "rgba(255,250,200,0.62)", screen: false
      });
    }
  } else if (m === "forest") {
    if (chance(dt * 14)) {
      worldParticles.push({
        x: Math.random() * 28 * TILE, y: Math.random() * 20 * TILE,
        vx: (Math.random() - 0.5) * 14, vy: -10 - Math.random() * 16,
        r: 1.8 + Math.random() * 2.2, life: 2.8, maxLife: 2.8,
        color: chance(0.55) ? "#96ffbe" : "#8ce8ff", screen: false
      });
    }
  } else if (m === "cave" || m === "ruins" || m === "sanctum") {
    const rate = m === "sanctum" ? 22 : 13;
    if (chance(dt * rate)) {
      worldParticles.push({
        x: Math.random() * MAPS[m][0].length * TILE, y: Math.random() * MAPS[m].length * TILE,
        vx: (Math.random() - 0.5) * 16, vy: -18 - Math.random() * 26,
        r: 1.6 + Math.random() * 2.3, life: 2.6, maxLife: 2.6,
        color: m === "ruins" ? (chance(0.5) ? "#ffd76a" : "#b88cff") : (chance(0.6) ? "#ff7733" : "#ffd266"),
        screen: false
      });
    }
  }
}

function updateParticles(dt) {
  spawnWorldParticles(dt);
  for (let i = worldParticles.length - 1; i >= 0; i--) {
    const p = worldParticles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.smoke) p.r += dt * 2.8;
    if (p.life <= 0) worldParticles.splice(i, 1);
  }
  for (let i = battleVFX.length - 1; i >= 0; i--) {
    const v = battleVFX[i];
    v.t += dt;
    if (v.parts) {
      for (const p of v.parts) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.g) p.vy += p.g * dt;
      }
    }
    if (v.t >= v.dur) battleVFX.splice(i, 1);
  }
  for (let i = floatNums.length - 1; i >= 0; i--) {
    const f = floatNums[i];
    f.t += dt; f.y += f.vy * dt; f.vy += 120 * dt;
    if (f.t >= f.dur) floatNums.splice(i, 1);
  }
}

function spawnFloatNum(x, y, textStr, color, big) {
  floatNums.push({ x, y, text: String(textStr), color, big: !!big, vy: big ? -115 : -85, t: 0, dur: 0.95 });
}

function spawnBattleFX(kind, x, y) {
  const parts = [];
  if (kind === "slash" || kind === "crit") {
    const count = kind === "crit" ? 24 : 12;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TWO_PI, sp = 70 + Math.random() * (kind === "crit" ? 210 : 130);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2 + Math.random() * 3, c: kind === "crit" ? "#ffe066" : "#fff4cc", g: 180 });
    }
    battleVFX.push({ kind, x, y, t: 0, dur: kind === "crit" ? 0.45 : 0.30, parts });
  } else if (kind === "fire") {
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * TWO_PI, sp = 50 + Math.random() * 190;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, r: 5 + Math.random() * 8, c: i % 2 ? "#ff6b2b" : "#ffd24c", g: -60 });
    }
    battleVFX.push({ kind, x, y, t: 0, dur: 0.54, parts });
  } else if (kind === "ice") {
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * TWO_PI, sp = 60 + Math.random() * 200;
      parts.push({ x: x + (Math.random() - 0.5) * 260, y: y + (Math.random() - 0.5) * 90, vx: Math.cos(a) * sp * 0.5, vy: Math.sin(a) * sp * 0.5 + 30, r: 4 + Math.random() * 5, c: i % 2 ? "#9ef4ff" : "#ffffff", g: 30 });
    }
    battleVFX.push({ kind, x, y, t: 0, dur: 0.56, parts });
  } else if (kind === "thunder") {
    const segs = [];
    let lx = x + (Math.random() - 0.5) * 40, ly = 20;
    segs.push([lx, ly]);
    while (ly < y + 10) {
      ly += 34 + Math.random() * 24;
      lx = lerp(lx, x, 0.35) + (Math.random() - 0.5) * 46;
      segs.push([lx, Math.min(y + 10, ly)]);
    }
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * TWO_PI, sp = 80 + Math.random() * 180;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2.5 + Math.random() * 2.5, c: "#b8f2ff", g: 90 });
    }
    battleVFX.push({ kind, x, y, t: 0, dur: 0.48, segs, parts });
  } else if (kind === "heal" || kind === "buff") {
    for (let i = 0; i < 22; i++) {
      parts.push({
        x: x + (Math.random() - 0.5) * 180, y: y + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 20, vy: -50 - Math.random() * 75, r: 3 + Math.random() * 3.5,
        c: kind === "buff" ? (i % 2 ? "#7be8ff" : "#ffe066") : (i % 2 ? "#5ef59b" : "#fff2a8"), g: -10
      });
    }
    battleVFX.push({ kind, x, y, t: 0, dur: 0.64, parts });
  } else if (kind === "poison") {
    for (let i = 0; i < 18; i++) {
      parts.push({ x: x + (Math.random() - 0.5) * 140, y: y + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 45, r: 4 + Math.random() * 4, c: i % 2 ? "#b44dff" : "#6ee65e", g: -15 });
    }
    battleVFX.push({ kind, x, y, t: 0, dur: 0.52, parts });
  } else if (kind === "breath" || kind === "nova") {
    const cnt = kind === "nova" ? 68 : 40;
    for (let i = 0; i < cnt; i++) {
      const a = kind === "nova" ? Math.random() * TWO_PI : (Math.PI * 0.28 + Math.random() * Math.PI * 0.44);
      const sp = (kind === "nova" ? 220 : 170) + Math.random() * 320;
      parts.push({ x: VW / 2, y: 245, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8 + Math.random() * 14, c: i % 3 === 0 ? "#ffe066" : i % 3 === 1 ? "#ff6b2b" : "#d92626", g: 20 });
    }
    battleVFX.push({ kind, x: VW / 2, y: 245, t: 0, dur: kind === "nova" ? 0.80 : 0.60, parts });
  }
}

/* ---------------- Tile Artwork (All 7 Biomes) ---------------- */
function tileAt(map, x, y) {
  const g = MAPS[map];
  if (!g || y < 0 || y >= g.length || x < 0 || x >= g[0].length) return "#";
  return g[y][x];
}

function drawGrassBase(c, px, py, tx, ty, forestMode) {
  const alt = (tx + ty) % 2 === 0;
  c.fillStyle = forestMode ? (alt ? "#2d6b47" : "#296341") : (alt ? "#4ea14b" : "#499946");
  c.fillRect(px, py, TILE, TILE);
  const h1 = hash2(tx, ty), h2 = hash2(tx + 31, ty + 17);
  c.fillStyle = forestMode ? "#1f5236" : "#3a8139";
  const gx = px + 5 + Math.floor(h1 * 24), gy = py + 8 + Math.floor(h2 * 22);
  c.fillRect(gx, gy, 2, 5); c.fillRect(gx + 3, gy + 1, 2, 4);
  c.fillStyle = forestMode ? "#3f8c5c" : "#62b85c";
  c.fillRect(px + 2 + Math.floor(h2 * 28), py + 4 + Math.floor(h1 * 26), 2, 3);

  if (forestMode && h1 > 0.84) {
    // Glowing fairy mushroom!
    const fx = px + 10 + Math.floor(h2 * 18), fy = py + 12 + Math.floor(h1 * 14);
    c.fillStyle = "#e6f5ff"; c.fillRect(fx - 1, fy + 2, 2.5, 4);
    c.fillStyle = h1 > 0.92 ? "#7be8ff" : "#c58cff";
    c.beginPath(); c.arc(fx, fy + 2, 4, Math.PI, 0); c.fill();
  } else if (!forestMode && h1 > 0.80) {
    const sway = Math.sin(timeSec * 2.2 + tx + ty) * 1.1;
    const fx = px + 10 + Math.floor(h2 * 20) + sway, fy = py + 10 + Math.floor(hash2(tx * 3, ty * 5) * 18);
    c.fillStyle = h1 > 0.93 ? "#ff9ec4" : h1 > 0.86 ? "#fff07c" : "#ffffff";
    c.beginPath(); c.arc(fx, fy, 2.3, 0, TWO_PI); c.fill();
    c.fillStyle = "#f2a629"; c.fillRect(fx - 0.8, fy - 0.8, 1.6, 1.6);
  }
}

function drawHouseTile(c, map, tx, ty, px, py, ch, roofTop, roofMid, roofBot) {
  drawGrassBase(c, px, py, tx, ty, false);
  const isTop = tileAt(map, tx, ty - 1) !== ch;
  const isLeft = tileAt(map, tx - 1, ty) !== ch;
  const isRight = tileAt(map, tx + 1, ty) !== ch;
  const isMidX = !isLeft && !isRight;

  if (isTop) {
    c.fillStyle = "rgba(0,0,0,0.22)"; c.fillRect(px, py + TILE - 4, TILE, 4);
    c.fillStyle = "#e3d3b4";
    c.fillRect(px + (isLeft ? 2 : 0), py + 24, TILE - (isLeft ? 2 : 0) - (isRight ? 2 : 0), 16);
    const grad = c.createLinearGradient(px, py, px, py + 30);
    grad.addColorStop(0, roofTop); grad.addColorStop(0.55, roofMid); grad.addColorStop(1, roofBot);
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(px + (isLeft ? 4 : 0), py + 6);
    c.lineTo(px + TILE - (isRight ? 4 : 0), py + 6);
    c.lineTo(px + TILE + (isRight ? -1 : 0), py + 30);
    c.lineTo(px + (isLeft ? 1 : 0), py + 30);
    c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,0.22)";
    c.fillRect(px + (isLeft ? 4 : 0), py + 5, TILE - (isLeft ? 4 : 0) - (isRight ? 4 : 0), 3.5);
    c.fillStyle = "rgba(15,10,20,0.28)";
    for (let ry = 14; ry <= 26; ry += 6) c.fillRect(px + (isLeft ? 2 : 0), py + ry, TILE - (isLeft ? 2 : 0) - (isRight ? 2 : 0), 2);
    if (isMidX) {
      c.fillStyle = "#6c6472"; c.fillRect(px + 22, py - 2, 10, 14);
      c.fillStyle = "#8a8291"; c.fillRect(px + 20, py - 3, 14, 3);
    }
  } else {
    c.fillStyle = "rgba(0,0,0,0.28)";
    c.fillRect(px + (isLeft ? 4 : 0), py + TILE - 4, TILE - (isLeft ? 4 : 0) + (isRight ? 2 : 0), 6);
    const wx = px + (isLeft ? 2 : 0);
    const ww = TILE - (isLeft ? 2 : 0) - (isRight ? 2 : 0);
    c.fillStyle = ch === "P" ? "#eef0e6" : "#e6d7b9";
    c.fillRect(wx, py, ww, TILE - 3);
    c.fillStyle = "#857d76"; c.fillRect(wx, py + TILE - 10, ww, 7);
    c.fillStyle = "#6e472b"; c.fillRect(wx, py, ww, 3);
    if (isLeft) c.fillRect(wx, py, 4, TILE - 3);
    if (isRight) c.fillRect(wx + ww - 4, py, 4, TILE - 3);

    if (isMidX) {
      c.fillStyle = "#4d2f1b";
      c.beginPath(); c.arc(px + 20, py + 18, 9, Math.PI, 0);
      c.lineTo(px + 29, py + TILE - 3); c.lineTo(px + 11, py + TILE - 3); c.closePath(); c.fill();
      c.fillStyle = "#6f4528"; c.fillRect(px + 13, py + 18, 14, 18);
      c.fillStyle = "#f2c64d"; c.beginPath(); c.arc(px + 24, py + 27, 1.8, 0, TWO_PI); c.fill();
    } else {
      const cx = px + (isLeft ? 13 : 9);
      c.fillStyle = "#5c3b22"; c.fillRect(cx - 2, py + 8, 18, 16);
      c.fillStyle = "#ffe596"; c.fillRect(cx, py + 10, 14, 12);
      c.fillStyle = "#fff5cc"; c.fillRect(cx + 1, py + 11, 5, 4);
      c.fillStyle = "#5c3b22"; c.fillRect(cx + 6, py + 10, 2, 12); c.fillRect(cx, py + 15, 14, 2);
    }
  }
}

function drawDirectionArrow(c, px, py, dir) {
  const pulse = 0.55 + 0.45 * Math.sin(timeSec * 4.2);
  c.fillStyle = `rgba(255,224,112,${pulse.toFixed(2)})`;
  c.beginPath();
  if (dir === "E") { c.moveTo(px + 14, py + 14); c.lineTo(px + 27, py + 20); c.lineTo(px + 14, py + 26); }
  else if (dir === "W") { c.moveTo(px + 26, py + 14); c.lineTo(px + 13, py + 20); c.lineTo(px + 26, py + 26); }
  else if (dir === "N") { c.moveTo(px + 14, py + 26); c.lineTo(px + 20, py + 13); c.lineTo(px + 26, py + 26); }
  else { c.moveTo(px + 14, py + 14); c.lineTo(px + 20, py + 27); c.lineTo(px + 26, py + 14); }
  c.closePath(); c.fill();
}

function drawTile(c, map, ch, tx, ty) {
  const px = tx * TILE, py = ty * TILE;
  const h = hash2(tx, ty);
  const isForest = map === "forest";
  switch (ch) {
    case ".": drawGrassBase(c, px, py, tx, ty, false); break;
    case "f": drawGrassBase(c, px, py, tx, ty, true); break;
    case "d": { // Warm sandy beach
      c.fillStyle = (tx + ty) % 2 === 0 ? "#e6d29c" : "#dec992";
      c.fillRect(px, py, TILE, TILE);
      c.fillStyle = "#cbb37c";
      c.fillRect(px + 6 + Math.floor(h * 20), py + 10 + Math.floor(hash2(ty, tx) * 16), 4, 3);
      if (h > 0.82) { c.fillStyle = "#fff4dc"; c.beginPath(); c.arc(px + 24, py + 24, 2.5, 0, TWO_PI); c.fill(); }
      break;
    }
    case "B": { // Wooden Harbor Pier over ocean
      drawTile(c, map, "~", tx, ty);
      c.fillStyle = "#7a512c"; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.fillStyle = "#9e6b3b";
      for (let i = 0; i < 4; i++) c.fillRect(px + 3, py + 3 + i * 9, TILE - 6, 7);
      c.fillStyle = "#5c3b1e"; c.fillRect(px + 2, py + 2, 4, 4); c.fillRect(px + TILE - 6, py + 2, 4, 4);
      break;
    }
    case "=": {
      drawGrassBase(c, px, py, tx, ty, isForest);
      const isRoad = (k) => k === "=" || k === "E" || k === "W" || k === "N" || k === "V" || k === "A" || k === "S" || k === "C" || k === "Q" || k === "B";
      const padT = isRoad(tileAt(map, tx, ty - 1)) ? 0 : 4;
      const padB = isRoad(tileAt(map, tx, ty + 1)) ? 0 : 4;
      const padL = isRoad(tileAt(map, tx - 1, ty)) ? 0 : 4;
      const padR = isRoad(tileAt(map, tx + 1, ty)) ? 0 : 4;
      c.fillStyle = isForest ? "#8c7f5a" : "#b8965d";
      c.fillRect(px + padL, py + padT, TILE - padL - padR, TILE - padT - padB);
      c.fillStyle = isForest ? "#a3966d" : "#cca96e";
      c.fillRect(px + padL + 2, py + padT + 2, TILE - padL - padR - 4, TILE - padT - padB - 4);
      c.fillStyle = isForest ? "#7d714e" : "#b49056";
      c.fillRect(px + 8 + Math.floor(h * 14), py + 9 + Math.floor(hash2(ty, tx) * 16), 5, 4);
      break;
    }
    case "~": {
      c.fillStyle = map === "port" ? "#1e63b8" : "#2b68b8";
      c.fillRect(px, py, TILE, TILE);
      c.fillStyle = map === "port" ? "#2876cc" : "#3679cc";
      c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      const wave = Math.sin(timeSec * 2.5 + tx * 0.8 + ty * 0.5) * 3;
      c.fillStyle = "rgba(165,220,255,0.55)";
      c.fillRect(px + 6 + wave, py + 11, 13, 2.5);
      c.fillRect(px + 18 - wave, py + 27, 11, 2.5);
      const edgeCol = map === "port" ? "#e0cb96" : isForest ? "#3a7d56" : "#79a857";
      c.fillStyle = edgeCol;
      if (tileAt(map, tx, ty - 1) !== "~" && tileAt(map, tx, ty - 1) !== "B") c.fillRect(px, py, TILE, 3);
      if (tileAt(map, tx, ty + 1) !== "~" && tileAt(map, tx, ty + 1) !== "B") c.fillRect(px, py + TILE - 3, TILE, 3);
      if (tileAt(map, tx - 1, ty) !== "~" && tileAt(map, tx - 1, ty) !== "B") c.fillRect(px, py, 3, TILE);
      if (tileAt(map, tx + 1, ty) !== "~" && tileAt(map, tx + 1, ty) !== "B") c.fillRect(px + TILE - 3, py, 3, TILE);
      break;
    }
    case "#":
    case "T": {
      drawGrassBase(c, px, py, tx, ty, ch === "T");
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.beginPath(); c.ellipse(px + 20, py + 35, 13, 5, 0, 0, TWO_PI); c.fill();
      c.fillStyle = ch === "T" ? "#452e22" : "#5c3b1e";
      c.fillRect(px + 16, py + 22, 8, 14);
      c.fillStyle = ch === "T" ? "#134736" : "#205c27";
      c.beginPath(); c.arc(px + 20, py + 17, 15, 0, TWO_PI); c.fill();
      c.fillStyle = ch === "T" ? "#1f6b51" : "#2d7a36";
      c.beginPath(); c.arc(px + 18, py + 14, 13, 0, TWO_PI); c.fill();
      c.beginPath(); c.arc(px + 26, py + 18, 9, 0, TWO_PI); c.fill();
      c.fillStyle = ch === "T" ? "#34a179" : "#459e49";
      c.beginPath(); c.arc(px + 15, py + 11, 7, 0, TWO_PI); c.fill();
      break;
    }
    case "H": drawHouseTile(c, map, tx, ty, px, py, "H", "#b84433", "#9c3527", "#7c271c"); break;
    case "P": drawHouseTile(c, map, tx, ty, px, py, "P", "#3a7bd5", "#2b5fa8", "#1d4580"); break;
    case "A": {
      if (map === "ruins") drawTile(c, map, "r", tx, ty); else drawTile(c, map, "=", tx, ty);
      const flick = Math.sin(timeSec * 11) * 1.4 + Math.cos(timeSec * 17) * 0.8;
      const aura = c.createRadialGradient(px + 20, py + 14, 4, px + 20, py + 18, 34 + flick);
      aura.addColorStop(0, "rgba(255,196,82,0.52)"); aura.addColorStop(1, "rgba(255,140,40,0)");
      c.fillStyle = aura; c.fillRect(px - 18, py - 18, TILE + 36, TILE + 36);
      c.fillStyle = "rgba(0,0,0,0.3)"; c.beginPath(); c.ellipse(px + 20, py + 35, 14, 5, 0, 0, TWO_PI); c.fill();
      c.fillStyle = "#8a94a8"; c.fillRect(px + 8, py + 20, 24, 14);
      c.fillStyle = "#bac4d6"; c.fillRect(px + 10, py + 14, 20, 8);
      c.fillStyle = "#ffd76a"; c.fillRect(px + 14, py + 24, 12, 3);
      c.fillStyle = "#ff5b1f";
      c.beginPath(); c.moveTo(px + 13, py + 15); c.quadraticCurveTo(px + 20 + flick * 0.6, py - 3 - flick, px + 27, py + 15); c.closePath(); c.fill();
      c.fillStyle = "#ffd454";
      c.beginPath(); c.moveTo(px + 16, py + 15); c.quadraticCurveTo(px + 20 - flick * 0.4, py + 2 - flick * 0.6, px + 24, py + 15); c.closePath(); c.fill();
      break;
    }
    case "Q": { // Fairy Healing Spring!
      drawGrassBase(c, px, py, tx, ty, true);
      const pulse = Math.sin(timeSec * 4) * 2;
      const glow = c.createRadialGradient(px + 20, py + 20, 4, px + 20, py + 20, 32 + pulse);
      glow.addColorStop(0, "rgba(120,245,255,0.65)"); glow.addColorStop(1, "rgba(100,220,255,0)");
      c.fillStyle = glow; c.fillRect(px - 14, py - 14, TILE + 28, TILE + 28);
      c.fillStyle = "#b8c7d9"; c.beginPath(); c.ellipse(px + 20, py + 22, 17, 13, 0, 0, TWO_PI); c.fill();
      c.fillStyle = "#48d8ff"; c.beginPath(); c.ellipse(px + 20, py + 22, 13, 9.5, 0, 0, TWO_PI); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.6;
      c.beginPath(); c.ellipse(px + 20, py + 22, 6 + (timeSec * 8 % 6), 4 + (timeSec * 5 % 4), 0, 0, TWO_PI); c.stroke();
      break;
    }
    case "S": {
      drawTile(c, map, "=", tx, ty);
      c.fillStyle = "rgba(0,0,0,0.26)"; c.fillRect(px + 3, py + 34, 34, 5);
      c.fillStyle = "#7d4f2c"; c.fillRect(px + 4, py + 18, 32, 17);
      c.fillStyle = "#a36c3e"; c.fillRect(px + 3, py + 17, 34, 4);
      c.fillStyle = "#4ee37b"; c.fillRect(px + 9, py + 13, 4, 5);
      c.fillStyle = "#ff5c6c"; c.fillRect(px + 17, py + 12, 4, 6);
      c.fillStyle = "#52b8ff"; c.fillRect(px + 25, py + 13, 4, 5);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i % 2 === 0 ? (map === "port" ? "#2663b8" : "#c8322b") : "#f5ebd6";
        c.fillRect(px + 2 + i * 6, py + 3, 6, 10);
      }
      break;
    }
    case "E": case "W": case "N": case "V": {
      drawTile(c, map, "=", tx, ty);
      drawDirectionArrow(c, px, py, ch);
      break;
    }
    case "C": {
      drawGrassBase(c, px, py, tx, ty, false);
      c.fillStyle = "#484554";
      c.beginPath(); c.arc(px + 20, py + 28, 19, Math.PI, 0); c.lineTo(px + 39, py + 36); c.lineTo(px + 1, py + 36); c.closePath(); c.fill();
      c.fillStyle = "#0b0912";
      c.beginPath(); c.arc(px + 20, py + 30, 11, Math.PI, 0); c.lineTo(px + 31, py + 36); c.lineTo(px + 9, py + 36); c.closePath(); c.fill();
      const fl = Math.sin(timeSec * 12) * 1.2;
      c.fillStyle = "#ff8533";
      c.beginPath(); c.arc(px + 6, py + 22, 3.2 + fl * 0.4, 0, TWO_PI); c.arc(px + 34, py + 22, 3.2 - fl * 0.4, 0, TWO_PI); c.fill();
      break;
    }
    // Ancient Ruins & Volcanic Sanctum tiles
    case "r": {
      c.fillStyle = (tx + ty) % 2 === 0 ? "#473d52" : "#40374a";
      c.fillRect(px, py, TILE, TILE);
      c.strokeStyle = "rgba(20,14,28,0.45)"; c.lineWidth = 1;
      c.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
      break;
    }
    case "u": { // Glowing golden rune corridor
      c.fillStyle = "#50445e"; c.fillRect(px, py, TILE, TILE);
      const glow = 0.4 + 0.35 * Math.sin(timeSec * 3 + tx * 0.6);
      c.strokeStyle = `rgba(255,212,102,${glow.toFixed(2)})`; c.lineWidth = 1.6;
      c.strokeRect(px + 6, py + 6, TILE - 12, TILE - 12);
      c.fillStyle = `rgba(255,215,112,${(glow * 0.6).toFixed(2)})`;
      c.fillRect(px + 18, py + 18, 4, 4);
      break;
    }
    case "O": { // Ornate Ancient Pillar / Wall
      c.fillStyle = "#221b2b"; c.fillRect(px, py, TILE, TILE);
      c.fillStyle = "#3a3047"; c.fillRect(px + 2, py + 2, TILE - 4, 28);
      c.fillStyle = "#544666"; c.fillRect(px + 4, py + 4, TILE - 8, 8);
      c.fillStyle = "rgba(255,200,90,0.28)"; c.fillRect(px + 8, py + 18, TILE - 16, 2);
      break;
    }
    case "L": { // Bubbling Molten Lava Sea
      const p = Math.sin(timeSec * 2.8 + tx * 0.7 + ty * 0.9);
      c.fillStyle = "#a82414"; c.fillRect(px, py, TILE, TILE);
      c.fillStyle = "#e34f1c"; c.fillRect(px + 2, py + 4 + p * 2, TILE - 4, TILE - 8);
      c.fillStyle = "#ffb838";
      c.beginPath(); c.ellipse(px + 14 + p * 3, py + 16, 7, 3.5, 0, 0, TWO_PI); c.fill();
      c.beginPath(); c.ellipse(px + 28 - p * 2, py + 28, 5, 2.5, 0, 0, TWO_PI); c.fill();
      break;
    }
    case "F": { // Blazing Volcanic Brazier
      drawTile(c, map, "r", tx, ty);
      const fl = Math.sin(timeSec * 12 + tx) * 1.5;
      const g = c.createRadialGradient(px + 20, py + 14, 3, px + 20, py + 16, 36);
      g.addColorStop(0, "rgba(255,140,40,0.55)"); g.addColorStop(1, "rgba(255,60,10,0)");
      c.fillStyle = g; c.fillRect(px - 16, py - 16, TILE + 32, TILE + 32);
      c.fillStyle = "#332a38"; c.fillRect(px + 10, py + 18, 20, 16);
      c.fillStyle = "#ff5c1f";
      c.beginPath(); c.moveTo(px + 11, py + 18); c.quadraticCurveTo(px + 20 + fl, py - 4, px + 29, py + 18); c.closePath(); c.fill();
      c.fillStyle = "#ffe066";
      c.beginPath(); c.moveTo(px + 15, py + 18); c.quadraticCurveTo(px + 20 - fl * 0.5, py + 3, px + 25, py + 18); c.closePath(); c.fill();
      break;
    }
    case "D": { // Sealed Ancient Dragon Gate!
      drawTile(c, map, "u", tx, ty);
      const open = hero && hero.flags && hero.flags.ruinsUnsealed;
      c.fillStyle = open ? "#221230" : "#3a2d45";
      c.fillRect(px + 4, py + 2, 32, 36);
      c.strokeStyle = "#ffd76a"; c.lineWidth = 2.5; c.strokeRect(px + 4, py + 2, 32, 36);
      if (open) {
        const g = c.createRadialGradient(px + 20, py + 20, 3, px + 20, py + 20, 18);
        g.addColorStop(0, "#fff2a8"); g.addColorStop(0.6, "#ff7832"); g.addColorStop(1, "rgba(120,20,10,0)");
        c.fillStyle = g; c.beginPath(); c.arc(px + 20, py + 20, 16, 0, TWO_PI); c.fill();
      } else {
        // Two crest sockets (Green Forest + Blue Tide)
        const hasF = hero && hero.flags && hero.flags.crestForest;
        const hasS = hero && hero.flags && hero.flags.crestSea;
        c.fillStyle = hasF ? "#5ef59b" : "#1a1421";
        c.beginPath(); c.arc(px + 13, py + 19, 4.5, 0, TWO_PI); c.fill();
        c.fillStyle = hasS ? "#5ec4ff" : "#1a1421";
        c.beginPath(); c.arc(px + 27, py + 19, 4.5, 0, TWO_PI); c.fill();
      }
      break;
    }
    case "X": {
      c.fillStyle = "#484252"; c.fillRect(px, py, TILE, TILE);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = `rgb(${95 + i * 16},${90 + i * 15},${106 + i * 14})`;
        c.fillRect(px + 5, py + 6 + i * 7, 30, 6);
      }
      const g = c.createRadialGradient(px + 20, py + 14, 3, px + 20, py + 20, 26);
      g.addColorStop(0, "rgba(255,244,196,0.58)"); g.addColorStop(1, "rgba(255,244,196,0)");
      c.fillStyle = g; c.fillRect(px - 6, py - 6, TILE + 12, TILE + 12);
      break;
    }
    default: drawGrassBase(c, px, py, tx, ty, false);
  }
}

function drawCaveTile(c, ch, tx, ty) {
  const px = tx * TILE, py = ty * TILE;
  const h = hash2(tx, ty);
  if (ch === "#") {
    c.fillStyle = "#1c1824"; c.fillRect(px, py, TILE, TILE);
    c.fillStyle = "#2d2738"; c.fillRect(px + 1, py + 1, TILE - 2, 26);
    c.fillStyle = "#3a3247"; c.fillRect(px + 3, py + 3, TILE - 6, 8);
    if (h > 0.72) {
      const glow = 0.55 + 0.45 * Math.sin(timeSec * 2.8 + tx + ty);
      c.strokeStyle = `rgba(255,95,36,${(glow * 0.75).toFixed(2)})`; c.lineWidth = 2;
      c.beginPath(); c.moveTo(px + 8, py + 12); c.lineTo(px + 18, py + 22); c.lineTo(px + 28, py + 18); c.stroke();
    }
  } else if (ch === "X") {
    drawTile(c, "cave", "X", tx, ty);
  } else if (ch === "R") { // Ancient Ruins Archway Portal inside Ember Cave
    c.fillStyle = "#474152"; c.fillRect(px, py, TILE, TILE);
    c.fillStyle = "#3a2d47";
    c.beginPath(); c.arc(px + 20, py + 26, 17, Math.PI, 0); c.lineTo(px + 37, py + 38); c.lineTo(px + 3, py + 38); c.closePath(); c.fill();
    const g = c.createRadialGradient(px + 20, py + 24, 2, px + 20, py + 24, 15);
    g.addColorStop(0, "#ffd76a"); g.addColorStop(0.6, "#8c4dff"); g.addColorStop(1, "#180d29");
    c.fillStyle = g;
    c.beginPath(); c.arc(px + 20, py + 26, 11, Math.PI, 0); c.lineTo(px + 31, py + 38); c.lineTo(px + 9, py + 38); c.closePath(); c.fill();
  } else {
    c.fillStyle = (tx + ty) % 2 === 0 ? "#474152" : "#423c4c";
    c.fillRect(px, py, TILE, TILE);
    c.fillStyle = "#363140";
    c.fillRect(px + 6 + Math.floor(h * 18), py + 8 + Math.floor(hash2(ty, tx) * 18), 5, 4);
    if (tx >= 20 && h > 0.65) {
      const p = 0.35 + 0.3 * Math.sin(timeSec * 3.5 + tx * 2 + ty);
      c.fillStyle = `rgba(255,90,30,${p.toFixed(2)})`; c.fillRect(px + 10, py + 18, 12, 2);
    }
  }
}

function drawChest(c, px, py, opened) {
  c.save();
  c.fillStyle = "rgba(0,0,0,0.34)";
  c.beginPath(); c.ellipse(px + 20, py + 34, 13, 5, 0, 0, TWO_PI); c.fill();
  // Base wooden chest
  c.fillStyle = "#7a441e"; c.fillRect(px + 8, py + 17, 24, 16);
  c.strokeStyle = "#d9a738"; c.lineWidth = 2; c.strokeRect(px + 8, py + 17, 24, 16);
  if (opened) {
    c.fillStyle = "#2b1608"; c.fillRect(px + 10, py + 18, 20, 7);
    c.fillStyle = "#945424"; c.fillRect(px + 8, py + 8, 24, 9);
    c.strokeStyle = "#d9a738"; c.strokeRect(px + 8, py + 8, 24, 9);
  } else {
    c.fillStyle = "#9e5a28"; c.fillRect(px + 8, py + 12, 24, 9);
    c.strokeStyle = "#ffd76a"; c.strokeRect(px + 8, py + 12, 24, 9);
    c.fillStyle = "#ffd76a"; c.fillRect(px + 17, py + 18, 6, 6);
    // Subtle unopened treasure glint!
    const sp = Math.max(0, Math.sin(timeSec * 4.5 + px) - 0.4) * 1.6;
    if (sp > 0) {
      c.fillStyle = `rgba(255,250,180,${sp.toFixed(2)})`;
      c.beginPath(); c.arc(px + 28, py + 11, 3.2 * sp, 0, TWO_PI); c.fill();
    }
  }
  c.restore();
}

/* ---------------- Hero & NPC Sprites ---------------- */
function drawHero(c, px, py, facing, walkProg) {
  const cx = px + 20, cy = py + 20;
  const stepSin = walkProg ? Math.sin(walkProg * Math.PI * 2) : 0;
  const bob = walkProg ? Math.abs(stepSin) * 3 : Math.sin(timeSec * 3.5) * 0.8;
  const legL = stepSin * 3, legR = -stepSin * 3;
  const wId = hero ? hero.weapon : "none";
  const aId = hero ? hero.armor : "none";

  c.fillStyle = "rgba(0,0,0,0.34)";
  c.beginPath(); c.ellipse(cx, cy + 16, 11, 4.5, 0, 0, TWO_PI); c.fill();
  const y = cy - bob;

  if (facing !== "up") {
    const capeSway = Math.sin(timeSec * 5 + (walkProg || 0) * 6) * 2;
    c.fillStyle = aId === "dragonmail" ? "#8c1d2c" : "#b8292f";
    c.beginPath();
    c.moveTo(cx - 8, y - 2); c.lineTo(cx + 8, y - 2);
    c.lineTo(cx + 10 + capeSway, y + 12); c.lineTo(cx - 10 + capeSway, y + 12);
    c.closePath(); c.fill();
  }

  c.fillStyle = "#3a281d";
  c.fillRect(cx - 6, y + 11 + legL * 0.4, 5, 6);
  c.fillRect(cx + 1, y + 11 + legR * 0.4, 5, 6);

  // Armor visual tier
  const armorCol = aId === "dragonmail" ? "#9e3838" : aId === "knightarmor" ? "#96b3d6" : aId === "steelarmor" ? "#6c87a8" : "#2b6cb0";
  c.fillStyle = armorCol; c.fillRect(cx - 8, y - 2, 16, 14);
  if (aId !== "none") {
    c.fillStyle = aId === "dragonmail" ? "#ffd76a" : "#dbe9fa";
    c.fillRect(cx - 8, y - 2, 16, 4); c.fillRect(cx - 3, y + 1, 6, 7);
  }
  c.fillStyle = "#5c3b1e"; c.fillRect(cx - 8, y + 7, 16, 3);
  c.fillStyle = "#ffd76a"; c.fillRect(cx - 2, y + 7, 4, 3);

  // Weapon visual tier
  if (wId !== "none") {
    c.save();
    c.translate(cx + (facing === "left" ? -10 : 10), y + 4);
    c.rotate(facing === "left" ? -0.35 : 0.35);
    c.fillStyle = wId === "sunblade" ? "#ffe066" : wId === "flamesword" ? "#ff5226" : "#ff8533";
    c.fillRect(-1.8, -14, 3.6, 13);
    c.fillStyle = "#fff8cc"; c.fillRect(-0.7, -13, 1.4, 11);
    c.fillStyle = "#ffd76a"; c.fillRect(-4.5, -1, 9, 2.5);
    c.fillStyle = "#5c3b1e"; c.fillRect(-1.5, 1.5, 3, 4);
    c.restore();
  }

  c.fillStyle = "#f5cca3"; c.beginPath(); c.arc(cx, y - 9, 8.2, 0, TWO_PI); c.fill();
  c.fillStyle = "#5c361a";
  if (facing === "up") {
    c.beginPath(); c.arc(cx, y - 10, 8.6, 0, TWO_PI); c.fill();
  } else {
    c.beginPath(); c.arc(cx, y - 11.5, 8.5, Math.PI * 0.92, Math.PI * 0.08); c.fill();
    c.fillRect(cx - 8, y - 12, 3, 5); c.fillRect(cx + 5, y - 12, 3, 5);
  }
  c.fillStyle = "#f2b838"; c.fillRect(cx - 8, y - 13, 16, 2.4);

  if (facing !== "up") {
    c.fillStyle = "#1a1a24";
    if (facing === "left") c.fillRect(cx - 5.5, y - 9, 2.4, 3);
    else if (facing === "right") c.fillRect(cx + 3.2, y - 9, 2.4, 3);
    else { c.fillRect(cx - 4.5, y - 9, 2.3, 3); c.fillRect(cx + 2.2, y - 9, 2.3, 3); }
  } else {
    c.fillStyle = aId === "dragonmail" ? "#a62435" : "#c93036";
    c.fillRect(cx - 8, y - 1, 16, 13);
    c.fillStyle = "#f2b838"; c.fillRect(cx - 8, y - 1, 16, 2);
  }
}

function drawQuestBadge(c, cx, cy, col) {
  const qy = cy - 26 + Math.sin(timeSec * 5) * 2.5;
  c.fillStyle = col || "#ffd76a";
  c.beginPath(); c.arc(cx, qy, 7, 0, TWO_PI); c.fill();
  c.fillStyle = "#1c1005";
  c.font = "bold 11px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("!", cx, qy + 0.5);
}

function drawNPC(c, id, px, py) {
  const cx = px + 20, cy = py + 20;
  const idle = Math.sin(timeSec * 2.6 + px * 0.1) * 1.1;

  // Boss overworld sprites
  if (id === "boss")       { drawDragonKing(c, cx, cy + 8, 1.05); return; }
  if (id === "treant")     { drawEnemy(c, "treant", cx, cy + 12, 0.72, 0); return; }
  if (id === "seaserpent") { drawEnemy(c, "seaserpent", cx, cy + 10, 0.72, 0); return; }
  if (id === "magmagolem") { drawEnemy(c, "magmagolem", cx, cy + 12, 0.72, 0); return; }
  if (id === "darkknight") { drawEnemy(c, "darkknight", cx, cy + 12, 0.74, 0); return; }

  if (id === "sign") {
    c.fillStyle = "rgba(0,0,0,0.28)"; c.beginPath(); c.ellipse(cx, cy + 16, 10, 4, 0, 0, TWO_PI); c.fill();
    c.fillStyle = "#5c3b1e"; c.fillRect(cx - 2.5, cy - 2, 5, 18);
    c.fillStyle = "#c99f62"; c.fillRect(cx - 14, cy - 16, 28, 16);
    c.strokeStyle = "#5c3b1e"; c.lineWidth = 2; c.strokeRect(px + 6, py + 4, 28, 16);
    c.fillStyle = "#5c3b1e"; c.fillRect(cx - 9, cy - 11, 18, 2.2); c.fillRect(cx - 9, cy - 6, 13, 2.2);
    return;
  }
  if (id === "tablet1" || id === "tablet2") {
    c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(cx, cy + 16, 12, 5, 0, 0, TWO_PI); c.fill();
    c.fillStyle = "#6e657a"; c.fillRect(cx - 10, cy - 16, 20, 32);
    c.fillStyle = "#8a7f99"; c.fillRect(cx - 8, cy - 14, 16, 26);
    c.fillStyle = "#ffd76a"; c.fillRect(cx - 5, cy - 8, 10, 2); c.fillRect(cx - 5, cy - 3, 10, 2); c.fillRect(cx - 4, cy + 2, 8, 2);
    return;
  }
  if (id === "fairy") {
    const hover = Math.sin(timeSec * 4.5) * 4;
    const g = c.createRadialGradient(cx, cy - 6 + hover, 2, cx, cy - 6 + hover, 24);
    g.addColorStop(0, "rgba(140,255,220,0.65)"); g.addColorStop(1, "rgba(140,255,220,0)");
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy - 6 + hover, 24, 0, TWO_PI); c.fill();
    // Translucent fairy wings
    const wf = Math.sin(timeSec * 14) * 3;
    c.fillStyle = "rgba(210,255,250,0.75)";
    c.beginPath(); c.ellipse(cx - 9, cy - 8 + hover, 8, 5 + wf * 0.3, -0.4, 0, TWO_PI); c.fill();
    c.beginPath(); c.ellipse(cx + 9, cy - 8 + hover, 8, 5 + wf * 0.3, 0.4, 0, TWO_PI); c.fill();
    c.fillStyle = "#69e8a8"; c.beginPath(); c.moveTo(cx, cy - 6 + hover); c.lineTo(cx - 7, cy + 9 + hover); c.lineTo(cx + 7, cy + 9 + hover); c.closePath(); c.fill();
    c.fillStyle = "#ffe2c6"; c.beginPath(); c.arc(cx, cy - 11 + hover, 6, 0, TWO_PI); c.fill();
    c.fillStyle = "#ffe66d"; c.beginPath(); c.arc(cx, cy - 13 + hover, 6.2, Math.PI, 0); c.fill();
    if (hero && !hero.flags.fairyReward) drawQuestBadge(c, cx, cy, hero.flags.crestForest ? "#5ef59b" : "#ffd76a");
    return;
  }

  // Humanoid NPCs
  c.fillStyle = "rgba(0,0,0,0.28)"; c.beginPath(); c.ellipse(cx, cy + 16, 10, 4, 0, 0, TWO_PI); c.fill();
  const y = cy - idle * 0.5;
  const styles = {
    elder:      { body:"#5c4a7d", trim:"#ffd76a", hair:"#e8ecf2", beard:true, staff:true },
    shopkeeper: { body:"#b8362c", trim:"#f5ecd7", hair:"#6e4320" },
    portshop:   { body:"#255ea8", trim:"#f5ecd7", hair:"#4a2e18" },
    child:      { body:"#27a85d", trim:null,      hair:"#754721", small:true },
    smith:      { body:"#594842", trim:"#332724", hair:"#8f8a87", beard:true, hammer:true },
    bard:       { body:"#288a7a", trim:"#ffd76a", hair:"#b85a28", hat:"#206e60" },
    captain:    { body:"#1f3b6e", trim:"#ffd76a", hair:"#5e4a38", hat:"#1a2338", beard:true },
    scholar:    { body:"#4a3b7a", trim:"#9cd4ff", hair:"#c7843c" },
    explorer:   { body:"#7a603b", trim:"#c9a25e", hair:"#4a301a", hat:"#9c452b" }
  };
  const st = styles[id] || styles.shopkeeper;
  const r = st.small ? 6.2 : 7.5;
  c.fillStyle = st.body; c.fillRect(cx - (st.small ? 6 : 8), y - (st.small ? 0 : 2), st.small ? 12 : 16, st.small ? 13 : 16);
  if (st.trim) { c.fillStyle = st.trim; c.fillRect(cx - 5, y + 2, 10, 11); }
  if (st.staff) {
    c.fillStyle = "#7a512c"; c.fillRect(cx + 9, y - 12, 3, 27);
    c.fillStyle = "#7be8ff"; c.beginPath(); c.arc(cx + 10.5, y - 13, 3.2, 0, TWO_PI); c.fill();
  }
  if (st.hammer) {
    c.fillStyle = "#7a512c"; c.fillRect(cx + 9, y - 8, 3, 18);
    c.fillStyle = "#8a96a3"; c.fillRect(cx + 6, y - 11, 9, 5);
  }
  c.fillStyle = "#f2c9a0"; c.beginPath(); c.arc(cx, y - (st.small ? 6 : 9), r, 0, TWO_PI); c.fill();
  c.fillStyle = st.hair; c.beginPath(); c.arc(cx, y - (st.small ? 8 : 11.5), r + 0.3, Math.PI, 0); c.fill();
  if (st.hat) {
    c.fillStyle = st.hat;
    c.fillRect(cx - 10, y - 15, 20, 4);
    c.fillRect(cx - 7, y - 20, 14, 6);
  }
  if (st.beard) {
    c.fillStyle = st.hair;
    c.beginPath(); c.moveTo(cx - 5, y - 5); c.lineTo(cx, y + 2); c.lineTo(cx + 5, y - 5); c.closePath(); c.fill();
  }
  c.fillStyle = "#222"; c.fillRect(cx - 3.5, y - (st.small ? 6.5 : 9.5), 2, 2); c.fillRect(cx + 1.5, y - (st.small ? 6.5 : 9.5), 2, 2);

  if (hero) {
    if (id === "elder" && !hero.flags.metElder) drawQuestBadge(c, cx, cy, "#ffd76a");
    if (id === "smith" && !hero.flags.smithDone) drawQuestBadge(c, cx, cy, (hero.kills || 0) >= 5 ? "#5ef59b" : "#ffd76a");
    if (id === "captain" && !hero.flags.captainReward) drawQuestBadge(c, cx, cy, hero.flags.crestSea ? "#5ef59b" : "#ffd76a");
  }
}

/* ---------------- 19 Handcrafted Monsters & Bosses ---------------- */
function drawDragonKing(c, cx, cy, s, charging) {
  const flap = Math.sin(timeSec * (charging ? 7.5 : 3.8)) * 10;
  const breath = Math.sin(timeSec * 2.4) * 2.2;
  c.save(); c.translate(cx, cy); c.scale(s, s);

  const auraR = charging ? 82 + Math.sin(timeSec * 14) * 8 : 66;
  const aura = c.createRadialGradient(0, -18, 8, 0, -18, auraR);
  aura.addColorStop(0, charging ? "rgba(255,230,80,0.75)" : "rgba(255,110,30,0.42)");
  aura.addColorStop(0.55, charging ? "rgba(255,60,20,0.45)" : "rgba(210,36,20,0.16)");
  aura.addColorStop(1, "rgba(210,36,20,0)");
  c.fillStyle = aura; c.beginPath(); c.arc(0, -18, auraR, 0, TWO_PI); c.fill();

  c.fillStyle = "rgba(0,0,0,0.45)"; c.beginPath(); c.ellipse(0, 18, 36, 10, 0, 0, TWO_PI); c.fill();

  for (const dir of [-1, 1]) {
    c.save(); c.scale(dir, 1);
    c.fillStyle = "#6e1714";
    c.beginPath(); c.moveTo(10, -22 + breath * 0.4); c.lineTo(54, -52 - flap);
    c.lineTo(48, -16 - flap * 0.5); c.quadraticCurveTo(34, -22 - flap * 0.3, 26, -8);
    c.quadraticCurveTo(18, -14, 10, -6); c.closePath(); c.fill();
    c.strokeStyle = charging ? "#ffe066" : "#ff7828"; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(14, -20); c.lineTo(50, -47 - flap); c.moveTo(18, -17); c.lineTo(44, -24 - flap * 0.5); c.stroke();
    c.strokeStyle = "#9e251e"; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(10, -22); c.lineTo(54, -52 - flap); c.stroke();
    c.restore();
  }
  c.strokeStyle = "#9c221b"; c.lineWidth = 8; c.lineCap = "round";
  c.beginPath(); c.moveTo(-18, 2); c.quadraticCurveTo(-46, 0, -48, -22 + Math.sin(timeSec * 5) * 4); c.stroke();
  c.fillStyle = "#ff8528"; c.beginPath(); c.arc(-48, -24 + Math.sin(timeSec * 5) * 4, 6.5, 0, TWO_PI); c.fill();
  c.fillStyle = "#ffe57a"; c.beginPath(); c.arc(-48, -24 + Math.sin(timeSec * 5) * 4, 3.2, 0, TWO_PI); c.fill();

  c.fillStyle = "#8a1e18"; c.fillRect(-20, 4, 11, 14); c.fillRect(9, 4, 11, 14);
  c.fillStyle = "#f2dfb0";
  for (const lx of [-20, 9]) { c.fillRect(lx, 15, 3, 4); c.fillRect(lx + 4, 15, 3, 4); c.fillRect(lx + 8, 15, 3, 4); }

  const bodyG = c.createLinearGradient(0, -34, 0, 14);
  bodyG.addColorStop(0, charging ? "#ff5233" : "#d93629"); bodyG.addColorStop(1, "#7d1814");
  c.fillStyle = bodyG; c.beginPath(); c.ellipse(0, -10 + breath * 0.3, 25, 22, 0, 0, TWO_PI); c.fill();
  c.fillStyle = "#f5a442"; c.beginPath(); c.ellipse(0, -6 + breath * 0.3, 13, 15, 0, 0, TWO_PI); c.fill();

  c.fillStyle = "#c92d22"; c.beginPath(); c.arc(0, -34 + breath, 15, 0, TWO_PI); c.fill();
  c.fillStyle = "#a8221a"; c.beginPath(); c.ellipse(0, -27 + breath, 12, 7, 0, 0, TWO_PI); c.fill();
  c.fillStyle = "#fff8e8";
  c.beginPath(); c.moveTo(-7, -23 + breath); c.lineTo(-5, -18 + breath); c.lineTo(-3, -23 + breath); c.fill();
  c.beginPath(); c.moveTo(3, -23 + breath); c.lineTo(5, -18 + breath); c.lineTo(7, -23 + breath); c.fill();

  c.fillStyle = "#ffd24c";
  c.beginPath(); c.moveTo(-10, -42 + breath); c.lineTo(-22, -60 + breath); c.lineTo(-4, -46 + breath); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(10, -42 + breath); c.lineTo(22, -60 + breath); c.lineTo(4, -46 + breath); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-5, -46 + breath); c.lineTo(0, -58 + breath); c.lineTo(5, -46 + breath); c.closePath(); c.fill();

  c.fillStyle = "#ffec70";
  c.beginPath(); c.moveTo(-10, -37 + breath); c.lineTo(-3, -34 + breath); c.lineTo(-9, -32 + breath); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(10, -37 + breath); c.lineTo(3, -34 + breath); c.lineTo(9, -32 + breath); c.closePath(); c.fill();
  c.fillStyle = "#330800"; c.fillRect(-7, -36 + breath, 1.8, 3); c.fillRect(5.2, -36 + breath, 1.8, 3);
  c.restore();
}

function drawEnemy(c, id, cx, cy, s, idx, opts) {
  const phase = timeSec * 3.6 + (idx || 0) * 1.4;
  c.save(); c.translate(cx, cy); c.scale(s, s);
  if (id !== "dragonking") {
    c.fillStyle = "rgba(0,0,0,0.34)"; c.beginPath(); c.ellipse(0, 6, 26, 7, 0, 0, TWO_PI); c.fill();
  }

  switch (id) {
    case "slime":
    case "magmaslime": {
      const magma = id === "magmaslime";
      const sq = 1 + Math.sin(phase * 1.4) * 0.08;
      c.scale(sq, 2 - sq);
      const g = c.createRadialGradient(-8, -28, 4, 0, -16, 32);
      if (magma) { g.addColorStop(0, "#ffe066"); g.addColorStop(0.5, "#ff5c1f"); g.addColorStop(1, "#8f1910"); }
      else       { g.addColorStop(0, "#8ce8ff"); g.addColorStop(0.5, "#2fa8dc"); g.addColorStop(1, "#17679e"); }
      c.fillStyle = g;
      c.beginPath(); c.moveTo(0, -40); c.bezierCurveTo(10, -28, 30, -20, 28, -4);
      c.bezierCurveTo(26, 6, -26, 6, -28, -4); c.bezierCurveTo(-30, -20, -10, -28, 0, -40); c.closePath(); c.fill();
      c.strokeStyle = magma ? "#4a0e06" : "#0e4369"; c.lineWidth = 2.2; c.stroke();
      c.fillStyle = "rgba(255,255,255,0.6)"; c.beginPath(); c.ellipse(-10, -22, 6, 3.5, -0.5, 0, TWO_PI); c.fill();
      c.fillStyle = magma ? "#ffec70" : "#fff";
      c.beginPath(); c.arc(-9, -12, 5, 0, TWO_PI); c.arc(9, -12, 5, 0, TWO_PI); c.fill();
      c.fillStyle = "#111"; c.beginPath(); c.arc(-8.5, -12, 2.5, 0, TWO_PI); c.arc(8.5, -12, 2.5, 0, TWO_PI); c.fill();
      c.strokeStyle = magma ? "#ffe066" : "#b82d46"; c.lineWidth = 2.2; c.lineCap = "round";
      c.beginPath(); c.arc(0, -6, 8, 0.2, Math.PI - 0.2); c.stroke();
      break;
    }
    case "wolf":
    case "shadowcat": {
      const cat = id === "shadowcat";
      const br = Math.sin(phase) * 1.5;
      c.fillStyle = cat ? "#2f2445" : "#69717d";
      c.beginPath(); c.moveTo(-22, -16); c.quadraticCurveTo(-46, -34 + br, -34, -4); c.closePath(); c.fill();
      c.fillStyle = cat ? "#241b36" : "#59606b";
      c.fillRect(-19, -8, 7, 14); c.fillRect(10, -8, 7, 14);
      c.fillStyle = cat ? "#3d2e5c" : "#7a828f";
      c.fillRect(-12, -6, 7, 13); c.fillRect(16, -6, 7, 13);
      const g = c.createLinearGradient(0, -32, 0, -4);
      if (cat) { g.addColorStop(0, "#4b3870"); g.addColorStop(1, "#1e162e"); }
      else     { g.addColorStop(0, "#97a0ad"); g.addColorStop(1, "#5d6570"); }
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -16 + br * 0.5, 26, 13, -0.05, 0, TWO_PI); c.fill();
      c.fillStyle = cat ? "#694f99" : "#cfd6e0"; c.beginPath(); c.ellipse(15, -14 + br * 0.5, 10, 9, 0.2, 0, TWO_PI); c.fill();
      c.fillStyle = cat ? "#3d2e5c" : "#87909e"; c.beginPath(); c.arc(20, -26 + br, 12, 0, TWO_PI); c.fill();
      c.fillStyle = cat ? "#281c3d" : "#626a75";
      c.beginPath(); c.moveTo(12, -34 + br); c.lineTo(15, -47 + br); c.lineTo(20, -36 + br); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(21, -35 + br); c.lineTo(27, -46 + br); c.lineTo(29, -33 + br); c.closePath(); c.fill();
      c.fillStyle = cat ? "#32244a" : "#767e8a"; c.fillRect(26, -27 + br, 11, 7);
      c.fillStyle = cat ? "#ff52e5" : "#ffdf4d"; c.beginPath(); c.arc(24, -28 + br, 2.8, 0, TWO_PI); c.fill();
      break;
    }
    case "goblin": {
      const bob = Math.sin(phase * 1.3) * 2;
      // Spiked wooden club
      c.save(); c.translate(20, -14 + bob); c.rotate(0.4 + Math.sin(phase) * 0.12);
      c.fillStyle = "#6e4726"; c.fillRect(-3, -24, 7, 26);
      c.fillStyle = "#d9d9d9"; c.fillRect(-5, -20, 3, 3); c.fillRect(4, -14, 3, 3);
      c.restore();
      // Leather tunic & body
      c.fillStyle = "#7a512c"; c.fillRect(-13, -18 + bob, 26, 18);
      c.fillStyle = "#4d8c3f"; c.fillRect(-11, 0, 7, 6); c.fillRect(4, 0, 7, 6);
      // Pointy ears & green head
      c.fillStyle = "#5aa349";
      c.beginPath(); c.moveTo(-10, -28 + bob); c.lineTo(-26, -34 + bob); c.lineTo(-10, -22 + bob); c.fill();
      c.beginPath(); c.moveTo(10, -28 + bob); c.lineTo(26, -34 + bob); c.lineTo(10, -22 + bob); c.fill();
      c.beginPath(); c.arc(0, -28 + bob, 13, 0, TWO_PI); c.fill();
      c.fillStyle = "#ffdf4d"; c.beginPath(); c.arc(-5, -29 + bob, 3, 0, TWO_PI); c.arc(5, -29 + bob, 3, 0, TWO_PI); c.fill();
      c.fillStyle = "#111"; c.fillRect(-5.5, -30 + bob, 1.6, 2.5); c.fillRect(4.5, -30 + bob, 1.6, 2.5);
      c.fillStyle = "#fff"; c.fillRect(-5, -22 + bob, 10, 3);
      break;
    }
    case "hornet": {
      const hov = Math.sin(phase * 2.2) * 6;
      const wf = Math.sin(phase * 6) * 8;
      c.translate(0, hov - 14);
      // Translucent wings
      c.fillStyle = "rgba(210,245,255,0.68)";
      c.beginPath(); c.ellipse(-10, -24 - wf * 0.4, 16, 7, -0.45, 0, TWO_PI); c.fill();
      c.beginPath(); c.ellipse(10, -24 + wf * 0.4, 16, 7, 0.45, 0, TWO_PI); c.fill();
      // Striped abdomen + purple venom stinger
      c.fillStyle = "#f2b824"; c.beginPath(); c.ellipse(-8, -8, 18, 12, 0.25, 0, TWO_PI); c.fill();
      c.fillStyle = "#1c1816";
      c.fillRect(-17, -18, 5, 19); c.fillRect(-7, -19, 5, 21);
      c.fillStyle = "#a838e8"; c.beginPath(); c.moveTo(-24, -4); c.lineTo(-36, 4); c.lineTo(-22, 1); c.closePath(); c.fill();
      // Head & red eyes
      c.fillStyle = "#2b2420"; c.beginPath(); c.arc(14, -14, 10, 0, TWO_PI); c.fill();
      c.fillStyle = "#ff3b4e"; c.beginPath(); c.ellipse(18, -15, 4, 5, 0, 0, TWO_PI); c.fill();
      break;
    }
    case "dryad": {
      const sw = Math.sin(phase) * 2.5;
      // Leafy skirt & body
      c.fillStyle = "#2d7d47";
      c.beginPath(); c.moveTo(0, -24); c.lineTo(22 + sw, 5); c.lineTo(-22 + sw, 5); c.closePath(); c.fill();
      c.fillStyle = "#52b86a";
      c.beginPath(); c.moveTo(0, -20); c.lineTo(14 + sw * 0.5, 4); c.lineTo(-14 + sw * 0.5, 4); c.closePath(); c.fill();
      // Blooming pink petal collar & crown
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + Math.sin(phase * 0.5) * 0.1;
        c.fillStyle = i % 2 ? "#ff70a6" : "#ff9ec4";
        c.beginPath(); c.ellipse(Math.cos(a) * 14, -34 + Math.sin(a) * 10, 8, 5, a, 0, TWO_PI); c.fill();
      }
      c.fillStyle = "#e6f5d0"; c.beginPath(); c.arc(0, -32, 10, 0, TWO_PI); c.fill();
      c.fillStyle = "#27693a"; c.beginPath(); c.arc(-4, -32, 2.2, 0, TWO_PI); c.arc(4, -32, 2.2, 0, TWO_PI); c.fill();
      break;
    }
    case "skeleton": {
      const sway = Math.sin(phase) * 2;
      c.fillStyle = "#5c2536";
      c.beginPath(); c.moveTo(-14, -28); c.lineTo(14, -28); c.lineTo(20 + sway, 4); c.lineTo(-18 + sway, 4); c.closePath(); c.fill();
      c.save(); c.translate(22, -16); c.rotate(0.35 + Math.sin(phase) * 0.08);
      c.fillStyle = "#b8c2cc"; c.fillRect(-2, -28, 4.5, 26);
      c.fillStyle = "#8a6838"; c.fillRect(-6, -2, 12, 3); c.fillRect(-2, 1, 4, 6);
      c.restore();
      c.fillStyle = "#755233"; c.beginPath(); c.arc(-20, -16, 12, 0, TWO_PI); c.fill();
      c.strokeStyle = "#b8b4a8"; c.lineWidth = 2.6; c.stroke();
      c.strokeStyle = "#ede9df"; c.lineWidth = 3.6; c.lineCap = "round";
      c.beginPath(); c.moveTo(0, -28); c.lineTo(0, -2); c.stroke();
      for (const ry of [-22, -16, -10]) { c.beginPath(); c.moveTo(-11, ry); c.quadraticCurveTo(0, ry + 3, 11, ry); c.stroke(); }
      c.fillStyle = "#f2eee4"; c.beginPath(); c.arc(0, -37, 13, 0, TWO_PI); c.fill();
      c.fillRect(-7, -28, 14, 7);
      c.fillStyle = "#18141a"; c.beginPath(); c.arc(-5, -38, 3.6, 0, TWO_PI); c.arc(5, -38, 3.6, 0, TWO_PI); c.fill();
      c.fillStyle = "#ff4a5a"; c.beginPath(); c.arc(-5, -38, 1.5, 0, TWO_PI); c.arc(5, -38, 1.5, 0, TWO_PI); c.fill();
      break;
    }
    case "imp": {
      const hover = Math.sin(phase * 1.4) * 5, wFlap = Math.sin(phase * 2.8) * 8;
      c.translate(0, hover - 8);
      for (const dir of [-1, 1]) {
        c.save(); c.scale(dir, 1);
        c.fillStyle = "#56256e"; c.beginPath(); c.moveTo(10, -18); c.lineTo(36, -34 - wFlap); c.lineTo(30, -10 - wFlap * 0.4); c.lineTo(12, -10); c.closePath(); c.fill();
        c.restore();
      }
      const g = c.createRadialGradient(-4, -24, 3, 0, -16, 22);
      g.addColorStop(0, "#b864d9"); g.addColorStop(1, "#6b2687");
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -12, 15, 14, 0, 0, TWO_PI); c.fill();
      c.beginPath(); c.arc(0, -28, 12, 0, TWO_PI); c.fill();
      c.fillStyle = "#ffd24c";
      c.beginPath(); c.moveTo(-8, -36); c.lineTo(-14, -48); c.lineTo(-3, -38); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(8, -36); c.lineTo(14, -48); c.lineTo(3, -38); c.closePath(); c.fill();
      c.fillStyle = "#ffec66"; c.beginPath(); c.arc(-4.5, -28, 2.8, 0, TWO_PI); c.arc(4.5, -28, 2.8, 0, TWO_PI); c.fill();
      c.fillStyle = "#ff8033"; c.beginPath(); c.arc(-22, -12 + Math.cos(phase * 2) * 3, 5, 0, TWO_PI); c.fill();
      break;
    }
    case "ghost":
    case "wraith": {
      const wr = id === "wraith";
      const fl = Math.sin(phase * 1.1) * 6;
      c.translate(0, fl - 8);
      const aura = c.createRadialGradient(0, -18, 6, 0, -18, 40);
      aura.addColorStop(0, wr ? "rgba(180,85,255,0.48)" : "rgba(130,230,255,0.45)"); aura.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = aura; c.beginPath(); c.arc(0, -18, 40, 0, TWO_PI); c.fill();
      if (wr) {
        // Spectral Scythe!
        c.strokeStyle = "#8a7a99"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(22, 6); c.lineTo(22, -44); c.stroke();
        c.fillStyle = "#d9c4ff"; c.beginPath(); c.moveTo(22, -44); c.quadraticCurveTo(2, -48, -4, -32); c.quadraticCurveTo(10, -36, 22, -36); c.closePath(); c.fill();
      }
      const g = c.createLinearGradient(0, -42, 0, 8);
      if (wr) { g.addColorStop(0, "rgba(68,36,105,0.95)"); g.addColorStop(1, "rgba(28,14,48,0.5)"); }
      else    { g.addColorStop(0, "rgba(236,248,255,0.92)"); g.addColorStop(1, "rgba(148,205,235,0.42)"); }
      c.fillStyle = g;
      const wv = Math.sin(phase * 2) * 3;
      c.beginPath(); c.arc(0, -24, 20, Math.PI, 0); c.lineTo(22, 4);
      c.quadraticCurveTo(14, -4 + wv, 7, 5); c.quadraticCurveTo(0, -4 - wv, -7, 5);
      c.quadraticCurveTo(-14, -4 + wv, -22, 4); c.closePath(); c.fill();
      c.fillStyle = wr ? "#12061c" : "#17324d";
      c.beginPath(); c.ellipse(-7, -24, 4, 5, 0, 0, TWO_PI); c.ellipse(7, -24, 4, 5, 0, 0, TWO_PI); c.fill();
      c.fillStyle = wr ? "#e066ff" : "#8ef6ff";
      c.beginPath(); c.arc(-7, -24, 2.2, 0, TWO_PI); c.arc(7, -24, 2.2, 0, TWO_PI); c.fill();
      break;
    }
    case "golem":
    case "magmagolem": {
      const mg = id === "magmagolem";
      const sc = mg ? 1.25 : 1.0;
      c.scale(sc, sc);
      const hv = Math.sin(phase * 0.7) * 1.5;
      c.fillStyle = mg ? "#3a242b" : "#6c787a";
      c.fillRect(-34, -22 + hv, 14, 22); c.fillRect(20, -22 - hv, 14, 22);
      c.strokeStyle = mg ? "#ff6b24" : "#394245"; c.lineWidth = 2;
      c.strokeRect(-34, -22 + hv, 14, 22); c.strokeRect(20, -22 - hv, 14, 22);
      c.fillStyle = mg ? "#2e1c22" : "#5a6669";
      c.fillRect(-16, -6, 12, 13); c.fillRect(4, -6, 12, 13);
      const g = c.createLinearGradient(-22, -40, 22, 0);
      if (mg) { g.addColorStop(0, "#4f2d33"); g.addColorStop(1, "#241418"); }
      else    { g.addColorStop(0, "#97a5a8"); g.addColorStop(1, "#5c686b"); }
      c.fillStyle = g; c.fillRect(-22, -38, 44, 34);
      c.strokeStyle = mg ? "#ff7a2b" : "#394245"; c.lineWidth = 2.4; c.strokeRect(-22, -38, 44, 34);
      c.fillStyle = mg ? "#3d2329" : "#869496"; c.fillRect(-13, -50, 26, 14); c.strokeRect(-13, -50, 26, 14);
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 4.5);
      c.fillStyle = mg ? `rgba(255,100,25,${pulse})` : `rgba(255,152,36,${pulse})`;
      c.beginPath(); c.moveTo(0, -32); c.lineTo(10, -21); c.lineTo(0, -10); c.lineTo(-10, -21); c.closePath(); c.fill();
      c.fillStyle = "#ffec80"; c.beginPath(); c.arc(-5, -43, 2.8, 0, TWO_PI); c.arc(5, -43, 2.8, 0, TWO_PI); c.fill();
      if (!mg) { c.fillStyle = "#4c8a4b"; c.fillRect(-20, -37, 10, 4); c.fillRect(10, -10, 9, 4); }
      break;
    }
    case "firewyvern": {
      const fl = Math.sin(phase * 1.8) * 12;
      c.translate(0, Math.sin(phase) * 5 - 10);
      for (const dir of [-1, 1]) {
        c.save(); c.scale(dir, 1);
        c.fillStyle = "#b8351d";
        c.beginPath(); c.moveTo(8, -18); c.lineTo(44, -40 - fl); c.lineTo(34, -10 - fl * 0.4); c.lineTo(8, -8); c.closePath(); c.fill();
        c.strokeStyle = "#ffb84d"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(10, -16); c.lineTo(40, -36 - fl); c.stroke();
        c.restore();
      }
      c.fillStyle = "#d94e26"; c.beginPath(); c.ellipse(0, -14, 16, 14, 0, 0, TWO_PI); c.fill();
      c.fillStyle = "#ffb84d"; c.beginPath(); c.ellipse(0, -10, 9, 10, 0, 0, TWO_PI); c.fill();
      c.fillStyle = "#c93b1c"; c.beginPath(); c.arc(0, -32, 11, 0, TWO_PI); c.fill();
      c.fillStyle = "#ffe570"; c.beginPath(); c.arc(-4, -33, 2.5, 0, TWO_PI); c.arc(4, -33, 2.5, 0, TWO_PI); c.fill();
      break;
    }
    case "demonknight":
    case "darkknight": {
      const dk = id === "darkknight";
      const sc = dk ? 1.22 : 1.0;
      c.scale(sc, sc);
      const sw = Math.sin(phase) * 2;
      // Flowing cloak
      c.fillStyle = dk ? "#381859" : "#6e1a28";
      c.beginPath(); c.moveTo(-16, -34); c.lineTo(16, -34); c.lineTo(26 + sw, 6); c.lineTo(-26 + sw, 6); c.closePath(); c.fill();
      // Greatblade
      c.save(); c.translate(24, -16); c.rotate(0.28 + Math.sin(phase * 0.8) * 0.08);
      c.fillStyle = dk ? "#b66bff" : "#ff6b4a"; c.fillRect(-3, -36, 6, 34);
      c.fillStyle = "#fff"; c.fillRect(-1, -34, 2, 30);
      c.fillStyle = "#ffd76a"; c.fillRect(-8, -2, 16, 4); c.fillRect(-2, 2, 4, 8);
      c.restore();
      // Armored torso & pauldrons
      c.fillStyle = dk ? "#1e1a29" : "#3a252e";
      c.fillRect(-16, -34, 32, 32);
      c.beginPath(); c.arc(-18, -30, 9, 0, TWO_PI); c.arc(18, -30, 9, 0, TWO_PI); c.fill();
      c.strokeStyle = dk ? "#a36bff" : "#d94e4e"; c.lineWidth = 2; c.strokeRect(-16, -34, 32, 32);
      // Horned helmet
      c.fillStyle = dk ? "#282238" : "#4a2e38";
      c.beginPath(); c.arc(0, -44, 12, 0, TWO_PI); c.fill();
      c.fillStyle = dk ? "#ffd76a" : "#e8d8c0";
      c.beginPath(); c.moveTo(-10, -48); c.lineTo(-22, -62); c.lineTo(-6, -52); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(10, -48); c.lineTo(22, -62); c.lineTo(6, -52); c.closePath(); c.fill();
      c.fillStyle = dk ? "#c47aff" : "#ff4d5e";
      c.fillRect(-7, -45, 5, 2.6); c.fillRect(2, -45, 5, 2.6);
      break;
    }
    case "treant": { // Forest Mid-Boss!
      const sw = Math.sin(phase * 0.7) * 2.5;
      // Wide sprawling roots
      c.fillStyle = "#543620";
      c.beginPath(); c.moveTo(-22, -4); c.lineTo(-36, 10); c.lineTo(-14, 6); c.lineTo(0, 12); c.lineTo(14, 6); c.lineTo(36, 10); c.lineTo(22, -4); c.closePath(); c.fill();
      // Massive gnarled trunk
      c.fillStyle = "#694328"; c.fillRect(-24, -46, 48, 46);
      c.strokeStyle = "#3d2514"; c.lineWidth = 2.5; c.strokeRect(-24, -46, 48, 46);
      // Branch arms
      c.strokeStyle = "#694328"; c.lineWidth = 8; c.lineCap = "round";
      c.beginPath(); c.moveTo(-22, -30); c.lineTo(-44, -42 + sw); c.moveTo(22, -30); c.lineTo(44, -42 - sw); c.stroke();
      // Lush emerald canopy crown with glowing runes
      c.fillStyle = "#1d6338";
      c.beginPath(); c.arc(0, -60, 28, 0, TWO_PI); c.arc(-24, -50, 18, 0, TWO_PI); c.arc(24, -50, 18, 0, TWO_PI); c.fill();
      c.fillStyle = "#329958";
      c.beginPath(); c.arc(-6, -64, 18, 0, TWO_PI); c.arc(14, -56, 14, 0, TWO_PI); c.fill();
      // Glowing ancient eyes & bark mouth
      c.fillStyle = "#ffe066";
      c.beginPath(); c.arc(-10, -32, 4, 0, TWO_PI); c.arc(10, -32, 4, 0, TWO_PI); c.fill();
      c.fillStyle = "#2b160a"; c.beginPath(); c.ellipse(0, -18, 9, 5, 0, 0, TWO_PI); c.fill();
      break;
    }
    case "seaserpent": { // Port Mid-Boss!
      const wv = Math.sin(phase * 1.2) * 5;
      // Swirling sea foam base
      c.fillStyle = "rgba(180,238,255,0.65)";
      c.beginPath(); c.ellipse(0, 6, 42, 11, 0, 0, TWO_PI); c.fill();
      // Coiling sapphire serpent body
      c.strokeStyle = "#1e7fb8"; c.lineWidth = 18; c.lineCap = "round";
      c.beginPath(); c.moveTo(-30, 0); c.bezierCurveTo(-36, -24, 34, -18, 22, -40 + wv * 0.5); c.quadraticCurveTo(10, -54, -2, -46 + wv); c.stroke();
      c.strokeStyle = "#5ee6ff"; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-26, -2); c.bezierCurveTo(-30, -20, 28, -16, 18, -38 + wv * 0.5); c.stroke();
      // Fin crest & fierce sea dragon head
      c.fillStyle = "#36d9c4";
      c.beginPath(); c.moveTo(-8, -56 + wv); c.lineTo(-22, -68 + wv); c.lineTo(-4, -48 + wv); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(4, -56 + wv); c.lineTo(18, -68 + wv); c.lineTo(6, -46 + wv); c.closePath(); c.fill();
      c.fillStyle = "#1b6fa3"; c.beginPath(); c.ellipse(-4, -46 + wv, 16, 12, 0, 0, TWO_PI); c.fill();
      c.fillStyle = "#ffe866"; c.beginPath(); c.arc(-10, -48 + wv, 3.2, 0, TWO_PI); c.arc(2, -48 + wv, 3.2, 0, TWO_PI); c.fill();
      c.fillStyle = "#fff";
      c.beginPath(); c.moveTo(-12, -38 + wv); c.lineTo(-9, -32 + wv); c.lineTo(-6, -38 + wv); c.fill();
      c.beginPath(); c.moveTo(-2, -38 + wv); c.lineTo(1, -32 + wv); c.lineTo(4, -38 + wv); c.fill();
      break;
    }
    case "dragonking":
      drawDragonKing(c, 0, 4, 1.72, opts && opts.charging);
      break;
  }
  c.restore();
}

/* ---------------- Item & Equipment Icons ---------------- */
function drawItemIcon(c, kind, x, y) {
  c.save(); c.translate(x, y);
  if (kind === "herb" || kind === "antidote") {
    c.fillStyle = kind === "antidote" ? "#3cc4b8" : "#48c768";
    c.beginPath(); c.ellipse(-3, 0, 5, 8, -0.45, 0, TWO_PI); c.fill();
    c.fillStyle = kind === "antidote" ? "#88f2e8" : "#6ee68c";
    c.beginPath(); c.ellipse(4, 1, 4.5, 7, 0.45, 0, TWO_PI); c.fill();
  } else if (kind === "potion" || kind === "elixir") {
    c.fillStyle = "#c8d6e5"; c.fillRect(-3, -9, 6, 4);
    c.fillStyle = kind === "elixir" ? "#ffd24c" : "#e8435a";
    c.beginPath(); c.arc(0, 2, 7.5, 0, TWO_PI); c.fill();
    c.fillStyle = "rgba(255,255,255,0.55)"; c.beginPath(); c.arc(-2.5, 0, 2.2, 0, TWO_PI); c.fill();
  } else if (kind === "magicdrop") {
    c.fillStyle = "#48b9ff";
    c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(8, 2, 0, 9); c.quadraticCurveTo(-8, 2, 0, -9); c.fill();
    c.fillStyle = "#ccf0ff"; c.beginPath(); c.arc(-2, 1, 2, 0, TWO_PI); c.fill();
  } else if (kind === "firebomb") {
    c.fillStyle = "#ff5c26"; c.beginPath(); c.arc(0, 1, 7.5, 0, TWO_PI); c.fill();
    c.fillStyle = "#ffe066"; c.beginPath(); c.arc(-2, -1, 3.5, 0, TWO_PI); c.fill();
  } else if (kind === "thunderstone") {
    c.fillStyle = "#ffe066";
    c.beginPath(); c.moveTo(2, -10); c.lineTo(-5, 0); c.lineTo(1, 0); c.lineTo(-2, 10); c.lineTo(6, -1); c.lineTo(0, -1); c.closePath(); c.fill();
  } else if (kind === "emberblade" || kind === "flamesword" || kind === "sunblade") {
    c.rotate(-0.6);
    c.fillStyle = kind === "sunblade" ? "#ffe066" : kind === "flamesword" ? "#ff4a26" : "#ff8a33";
    c.fillRect(-2, -10, 4, 14);
    c.fillStyle = "#fff8cc"; c.fillRect(-0.8, -9, 1.6, 12);
    c.fillStyle = "#ffd76a"; c.fillRect(-5, 3, 10, 2.5);
    c.fillStyle = "#6b4226"; c.fillRect(-1.5, 5.5, 3, 4.5);
  } else if (kind === "steelarmor" || kind === "knightarmor" || kind === "dragonmail") {
    c.fillStyle = kind === "dragonmail" ? "#c23b3b" : kind === "knightarmor" ? "#9ec2e8" : "#8aa7c9";
    c.beginPath(); c.moveTo(0, -9); c.lineTo(8, -5); c.lineTo(6, 5); c.lineTo(0, 9); c.lineTo(-6, 5); c.lineTo(-8, -5); c.closePath(); c.fill();
    c.strokeStyle = kind === "dragonmail" ? "#ffd76a" : "#e4f0ff"; c.lineWidth = 1.6; c.stroke();
  } else {
    // Charm / Ring
    c.strokeStyle = kind === "flamecrest" ? "#ff7832" : kind === "sagering" ? "#7be8ff" : "#5ef59b";
    c.lineWidth = 3; c.beginPath(); c.arc(0, 1, 6.5, 0, TWO_PI); c.stroke();
    c.fillStyle = "#fff4bd"; c.beginPath(); c.arc(0, -6, 3, 0, TWO_PI); c.fill();
  }
  c.restore();
}

/* ---------------- 6 Scenic Battle Backgrounds ---------------- */
function renderBattleBackground(b) {
  const m = hero.map;
  if (b.finalBoss || m === "sanctum") {
    const sky = ctx.createLinearGradient(0, 0, 0, VH);
    sky.addColorStop(0, "#1c070b"); sky.addColorStop(0.55, "#421113"); sky.addColorStop(0.72, "#7d2215"); sky.addColorStop(1, "#1e090a");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);
    const lava = ctx.createLinearGradient(0, 390, 0, 500);
    lava.addColorStop(0, `rgba(255,130,36,${(0.55 + 0.25 * Math.sin(timeSec * 3.2)).toFixed(2)})`);
    lava.addColorStop(1, "rgba(120,20,10,0)");
    ctx.fillStyle = lava; ctx.fillRect(0, 390, VW, 120);
    ctx.fillStyle = "#14070c";
    [[70,95],[220,62],[1030,68],[1160,105]].forEach(([px,w]) => ctx.fillRect(px, 0, w, 460));
    ctx.fillStyle = "#261217"; ctx.beginPath(); ctx.ellipse(VW / 2, 460, 540, 100, 0, 0, TWO_PI); ctx.fill();
  } else if (m === "ruins") {
    const bg = ctx.createLinearGradient(0, 0, 0, VH);
    bg.addColorStop(0, "#130e24"); bg.addColorStop(0.55, "#2b2042"); bg.addColorStop(0.56, "#3a2e4d"); bg.addColorStop(1, "#1c1529");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = "#201733";
    [[80,74],[260,52],[960,52],[1120,74]].forEach(([px,w]) => ctx.fillRect(px, 0, w, 430));
    ctx.strokeStyle = "rgba(255,215,106,0.22)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(VW / 2, 430, 340, 58, 0, 0, TWO_PI); ctx.stroke();
  } else if (m === "port") {
    // Sunset Harbor Ocean
    const sky = ctx.createLinearGradient(0, 0, 0, 360);
    sky.addColorStop(0, "#2b4d8c"); sky.addColorStop(0.6, "#cf7a57"); sky.addColorStop(1, "#ffd28a");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, 360);
    const sea = ctx.createLinearGradient(0, 340, 0, VH);
    sea.addColorStop(0, "#1f68b0"); sea.addColorStop(1, "#0f3263");
    ctx.fillStyle = sea; ctx.fillRect(0, 340, VW, VH - 340);
    ctx.fillStyle = "rgba(255,220,140,0.28)";
    for (let i = 0; i < 6; i++) ctx.fillRect(VW / 2 - 90 + Math.sin(timeSec * 2 + i) * 14, 355 + i * 24, 180 - i * 16, 5);
  } else if (m === "forest") {
    const bg = ctx.createLinearGradient(0, 0, 0, VH);
    bg.addColorStop(0, "#0f2e24"); bg.addColorStop(0.52, "#1f543d"); bg.addColorStop(0.53, "#256641"); bg.addColorStop(1, "#123823");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);
    // Sunbeams through forest canopy
    ctx.fillStyle = "rgba(180,255,210,0.06)";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(180 + i * 280, 0); ctx.lineTo(290 + i * 280, 0); ctx.lineTo(140 + i * 280, 440); ctx.lineTo(40 + i * 280, 440); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#123626";
    [[40,86],[190,60],[1030,64],[1160,90]].forEach(([px,w]) => ctx.fillRect(px, 0, w, 430));
  } else if (m === "cave") {
    const bg = ctx.createLinearGradient(0, 0, 0, VH);
    bg.addColorStop(0, "#12101f"); bg.addColorStop(0.55, "#231e36"); bg.addColorStop(0.56, "#322b42"); bg.addColorStop(1, "#191524");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = "#161324";
    for (let i = 0; i < 12; i++) {
      const sx = i * 115 + 20, sh = 50 + (hash2(i, 4) * 90);
      ctx.beginPath(); ctx.moveTo(sx - 28, 0); ctx.lineTo(sx, sh); ctx.lineTo(sx + 28, 0); ctx.closePath(); ctx.fill();
    }
    [[140,380,"#5ad4ff"],[1110,365,"#b36bff"],[950,400,"#ff9248"]].forEach(([cx,cy,col]) => {
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 65);
      g.addColorStop(0, col + "44"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(cx - 65, cy - 65, 130, 130);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx, cy - 34); ctx.lineTo(cx + 12, cy); ctx.lineTo(cx - 12, cy); ctx.closePath(); ctx.fill();
    });
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, 420);
    sky.addColorStop(0, "#3b8beb"); sky.addColorStop(0.65, "#8fd3fa"); sky.addColorStop(1, "#dcf5ff");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, 420);
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 340 + timeSec * (8 + i * 2)) % (VW + 240)) - 120, cy = 78 + (i % 2) * 48;
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, TWO_PI); ctx.arc(cx + 28, cy - 10, 36, 0, TWO_PI); ctx.arc(cx + 62, cy, 26, 0, TWO_PI); ctx.fill();
    }
    ctx.fillStyle = "#5c7ca8";
    ctx.beginPath(); ctx.moveTo(0, 385); ctx.lineTo(180, 215); ctx.lineTo(380, 340); ctx.lineTo(590, 195);
    ctx.lineTo(820, 330); ctx.lineTo(1040, 220); ctx.lineTo(VW, 340); ctx.lineTo(VW, 420); ctx.lineTo(0, 420); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#58a84b";
    ctx.beginPath(); ctx.moveTo(0, 390); ctx.quadraticCurveTo(320, 320, 640, 375); ctx.quadraticCurveTo(960, 420, VW, 350);
    ctx.lineTo(VW, VH); ctx.lineTo(0, VH); ctx.closePath(); ctx.fill();
    const fg = ctx.createLinearGradient(0, 385, 0, VH);
    fg.addColorStop(0, "#6dc253"); fg.addColorStop(1, "#3b7d34");
    ctx.fillStyle = fg; ctx.fillRect(0, 405, VW, VH - 405);
  }
}

function renderBattleVFX() {
  for (const v of battleVFX) {
    const p = clamp(v.t / v.dur, 0, 1), alpha = 1 - p;
    ctx.save();
    if (v.kind === "slash" || v.kind === "crit") {
      ctx.strokeStyle = v.kind === "crit" ? `rgba(255,232,102,${alpha})` : `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = (v.kind === "crit" ? 12 : 7) * (1 - p * 0.5); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(v.x - 62, v.y - 54); ctx.quadraticCurveTo(v.x + 12, v.y - 12, v.x + 62, v.y + 52); ctx.stroke();
      if (v.kind === "crit") {
        ctx.beginPath(); ctx.moveTo(v.x + 56, v.y - 48); ctx.quadraticCurveTo(v.x - 8, v.y, v.x - 56, v.y + 48); ctx.stroke();
      }
    } else if (v.kind === "fire") {
      const r = 24 + easeOut(p) * 95;
      const g = ctx.createRadialGradient(v.x, v.y, 4, v.x, v.y, r);
      g.addColorStop(0, `rgba(255,248,170,${(alpha * 0.95).toFixed(2)})`);
      g.addColorStop(0.5, `rgba(255,112,32,${(alpha * 0.8).toFixed(2)})`);
      g.addColorStop(1, "rgba(200,30,10,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v.x, v.y, r, 0, TWO_PI); ctx.fill();
    } else if (v.kind === "ice") {
      ctx.fillStyle = `rgba(170,240,255,${(alpha * 0.25).toFixed(2)})`;
      ctx.fillRect(0, 0, VW, VH);
    } else if (v.kind === "nova") {
      ctx.fillStyle = `rgba(255,120,30,${(alpha * 0.45).toFixed(2)})`;
      ctx.fillRect(0, 0, VW, VH);
    } else if (v.kind === "thunder" && v.segs) {
      if (p < 0.25) { ctx.fillStyle = `rgba(210,245,255,${(0.38 * (1 - p * 4)).toFixed(2)})`; ctx.fillRect(0, 0, VW, VH); }
      ctx.strokeStyle = `rgba(120,232,255,${alpha})`; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); v.segs.forEach(([lx, ly], idx) => idx === 0 ? ctx.moveTo(lx, ly) : ctx.lineTo(lx, ly)); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 4; ctx.stroke();
    }
    if (v.parts) {
      ctx.globalAlpha = alpha;
      for (const pt of v.parts) { ctx.fillStyle = pt.c; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (1 - p * 0.4), 0, TWO_PI); ctx.fill(); }
    }
    ctx.restore();
  }
  for (const f of floatNums) {
    const alpha = clamp(1 - Math.max(0, f.t - 0.45) / 0.5, 0, 1);
    ctx.save(); ctx.globalAlpha = alpha;
    text(ctx, f.text, f.x, f.y, f.big ? 38 : 28, f.color, "center");
    ctx.restore();
  }
}
