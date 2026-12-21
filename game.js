/* ============================================================
   Emberlight — game.js
   Core game engine: Input, Save/Load, World Events & Quests,
   14 Chests, Dual Shops, Stepped Battle System (19 Enemies,
   6 Spells, 7 Items, Poison, Barrier, Boss Telegraph), & UI.
   ============================================================ */
"use strict";

/* ============================================================
   Input System (Keyboard + Touch + Gamepad + Mouse Click)
   ============================================================ */
const KEYS = ["up", "down", "left", "right", "a", "b", "menu"];
const Input = {
  keyHeld: {}, touchHeld: {}, padHeld: {},
  held: { up:false, down:false, left:false, right:false, a:false, b:false, menu:false },
  pressed: {}, prevPadDir: {}, prevPadBtn: {},
  keyMap: {
    ArrowUp:"up", ArrowDown:"down", ArrowLeft:"left", ArrowRight:"right",
    KeyW:"up", KeyS:"down", KeyA:"left", KeyD:"right",
    Enter:"a", Space:"a", KeyZ:"a",
    Escape:"b", Backspace:"b", KeyX:"b",
    KeyM:"menu", Tab:"menu"
  },
  syncHeld() { for (const k of KEYS) this.held[k] = !!(this.keyHeld[k] || this.touchHeld[k] || this.padHeld[k]); },
  clearAllHeld() { for (const k of KEYS) { this.keyHeld[k] = false; this.touchHeld[k] = false; this.padHeld[k] = false; this.held[k] = false; } },
  wire() {
    window.addEventListener("keydown", (e) => {
      AudioSys.unlock();
      const k = this.keyMap[e.code]; if (!k) return;
      e.preventDefault();
      if (!this.keyHeld[k]) this.pressed[k] = true;
      this.keyHeld[k] = true; this.syncHeld();
    });
    window.addEventListener("keyup", (e) => {
      const k = this.keyMap[e.code]; if (!k) return;
      this.keyHeld[k] = false; this.syncHeld();
    });
    window.addEventListener("blur", () => this.clearAllHeld());
    document.querySelectorAll(".tbtn").forEach(btn => {
      const k = btn.dataset.k;
      const down = (e) => {
        e.preventDefault(); AudioSys.unlock();
        if (!this.touchHeld[k]) this.pressed[k] = true;
        this.touchHeld[k] = true; btn.classList.add("active"); this.syncHeld();
      };
      const up = (e) => { e.preventDefault(); this.touchHeld[k] = false; btn.classList.remove("active"); this.syncHeld(); };
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointerleave", up);
      btn.addEventListener("pointercancel", up);
    });
    canvas.addEventListener("pointerdown", (e) => {
      AudioSys.unlock();
      const rect = canvas.getBoundingClientRect();
      handleCanvasClick((e.clientX - rect.left) * (VW / rect.width), (e.clientY - rect.top) * (VH / rect.height));
    });
    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      handleCanvasHover((e.clientX - rect.left) * (VW / rect.width), (e.clientY - rect.top) * (VH / rect.height));
    });
  },
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null;
    for (const p of pads) { if (p && p.connected) { gp = p; break; } }
    if (!gp) {
      for (const k of KEYS) this.padHeld[k] = false;
      this.prevPadDir = {};
      this.prevPadBtn = {};
      this.syncHeld();
      return;
    }
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    const dirs = {
      left:  ax < -0.45 || !!(gp.buttons[14] && gp.buttons[14].pressed),
      right: ax > 0.45  || !!(gp.buttons[15] && gp.buttons[15].pressed),
      up:    ay < -0.45 || !!(gp.buttons[12] && gp.buttons[12].pressed),
      down:  ay > 0.45  || !!(gp.buttons[13] && gp.buttons[13].pressed)
    };
    for (const k of ["left", "right", "up", "down"]) {
      if (dirs[k] && !this.prevPadDir[k]) { AudioSys.unlock(); this.pressed[k] = true; }
      this.prevPadDir[k] = dirs[k]; this.padHeld[k] = dirs[k];
    }
    const btn = (i, k) => {
      const on = !!(gp.buttons[i] && gp.buttons[i].pressed);
      if (on && !this.prevPadBtn[i]) { AudioSys.unlock(); this.pressed[k] = true; }
      this.prevPadBtn[i] = on;
    };
    btn(0, "a"); btn(1, "b"); btn(9, "menu"); btn(2, "menu"); btn(3, "b");
    this.syncHeld();
  },
  consume(k) { if (this.pressed[k]) { this.pressed[k] = false; return true; } return false; },
  clearPressed() { this.pressed = {}; }
};

let uiHits = [];
function clearHits() { uiHits = []; }
function addHit(x, y, w, h, onClick, onHover) { uiHits.push({ x, y, w, h, onClick, onHover }); }
function handleCanvasClick(cx, cy) {
  for (let i = uiHits.length - 1; i >= 0; i--) {
    const r = uiHits[i];
    if (cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) { if (r.onClick) r.onClick(); return; }
  }
  if (state === "dialog" || state === "gameover" || state === "victory" || (state === "battle" && battle && battle.phase === "victory")) {
    Input.pressed.a = true;
  }
}
function handleCanvasHover(cx, cy) {
  for (let i = uiHits.length - 1; i >= 0; i--) {
    const r = uiHits[i];
    if (cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) { if (r.onHover) r.onHover(); return; }
  }
}

/* ============================================================
   Hero Stats, Equipment & Save / Settings
   ============================================================ */
let hero = null;
let storageWarningShown = false;

function warnStorageFailure(error) {
  if (storageWarningShown) return;
  storageWarningShown = true;
  console.warn("Local storage is unavailable; game data may not persist.", error);
}
function readStorage(key) {
  try { return localStorage.getItem(key); }
  catch (e) { warnStorageFailure(e); return null; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, value); return true; }
  catch (e) { warnStorageFailure(e); return false; }
}

function defaultItems() {
  return { herb: 2, potion: 0, elixir: 0, magicdrop: 1, antidote: 1, firebomb: 0, thunderstone: 0 };
}
function defaultFlags() {
  return {
    metElder: false, smithDone: false,
    crestForest: false, crestSea: false,
    fairyReward: false, captainReward: false,
    ruinsUnsealed: false,
    chests: {}, defeated: {}
  };
}
function defaultHero() {
  return {
    lv: 1, exp: 0, hp: 36, maxhp: 36, mp: 14, maxmp: 14,
    atk: 8, def: 6, gold: 30, poison: false,
    items: defaultItems(),
    weapon: "none", armor: "none", acc: "none",
    ownedEquip: {},
    x: 5, y: 6, map: "town", facing: "down",
    bossDefeated: false, kills: 0,
    flags: defaultFlags()
  };
}

function accData()    { return EQUIP.acc[hero.acc] || EQUIP.acc.none; }
function weaponData() { return EQUIP.weapon[hero.weapon] || EQUIP.weapon.none; }
function armorData()  { return EQUIP.armor[hero.armor] || EQUIP.armor.none; }
function effMaxHp()   { return hero.maxhp + (accData().hp || 0); }
function effMaxMp()   { return hero.maxmp + (accData().mp || 0); }
function effAtk()     { return hero.atk + (weaponData().atk || 0) + (accData().atk || 0); }
function effDef()     { return hero.def + (armorData().def || 0) + (accData().def || 0); }
function effMag()     { return accData().mag || 0; }
function isPoisonImmune() { return !!(accData().immunePoison); }

function equipItem(slot, id) {
  const table = EQUIP[slot];
  if (!table || !table[id]) return;
  hero.ownedEquip[id] = true;
  const curTier = (table[hero[slot]] || { tier: 0 }).tier;
  if (table[id].tier >= curTier) {
    const prevMaxHp = effMaxHp(), prevMaxMp = effMaxMp();
    hero[slot] = id;
    const dHp = effMaxHp() - prevMaxHp, dMp = effMaxMp() - prevMaxMp;
    if (dHp > 0) hero.hp = Math.min(effMaxHp(), hero.hp + dHp);
    if (dMp > 0) hero.mp = Math.min(effMaxMp(), hero.mp + dMp);
    if (isPoisonImmune()) hero.poison = false;
  }
}

function saveGame() {
  if (!hero) return false;
  try { return writeStorage(SAVE_KEY, JSON.stringify({ v: 2, hero })); }
  catch (e) { warnStorageFailure(e); return false; }
}
function loadGame() {
  try {
    const raw = readStorage(SAVE_KEY); if (!raw) return false;
    const d = JSON.parse(raw); if (!d || !d.hero) return false;
    const def = defaultHero();
    hero = Object.assign(def, d.hero);
    hero.items = Object.assign(defaultItems(), d.hero.items || {});
    hero.ownedEquip = Object.assign({}, d.hero.ownedEquip || {});
    hero.flags = Object.assign(defaultFlags(), d.hero.flags || {});
    hero.flags.chests = Object.assign({}, (d.hero.flags && d.hero.flags.chests) || {});
    hero.flags.defeated = Object.assign({}, (d.hero.flags && d.hero.flags.defeated) || {});
    // Migrate v1 saves seamlessly
    if (d.hero.upgAtk && hero.weapon === "none") { hero.atk = Math.max(8, hero.atk - 3); equipItem("weapon", "emberblade"); }
    if (d.hero.upgDef && hero.armor === "none")  { hero.def = Math.max(6, hero.def - 3); equipItem("armor", "steelarmor"); }
    if (!MAPS[hero.map]) { hero.map = "town"; hero.x = 5; hero.y = 6; }
    updatePageLang();
    return true;
  } catch (e) {
    console.warn("Could not load the saved game.", e);
    return false;
  }
}
function hasSave() { return !!readStorage(SAVE_KEY); }
function saveSettings() { writeStorage(SET_KEY, JSON.stringify({ lang, sound: AudioSys.enabled })); }
function loadSettings() {
  try {
    const raw = readStorage(SET_KEY); if (!raw) return;
    const d = JSON.parse(raw);
    if (d.lang && I18N[d.lang]) lang = d.lang;
    if (d.sound !== undefined) AudioSys.enabled = !!d.sound;
  } catch (e) { console.warn("Could not load saved settings.", e); }
}

/* ============================================================
   Game State & World Navigation
   ============================================================ */
let state = "title";
let canvas, ctx;
let titleCursor = 0;
let dialog = null;
let shopState = null;
let menuState = null;
let battle = null;
let transitionFlash = 0;
let screenShake = 0;
let toast = null;
let moveAnim = null;
let encounterCooldown = 0;
let bumpCooldown = 0;
let frame = 0;
let timeSec = 0;
let rotateDismissed = false;

function resetSessionState() {
  dialog = null; shopState = null; menuState = null; battle = null;
  transitionFlash = 0; screenShake = 0; toast = null; moveAnim = null;
  encounterCooldown = 0; bumpCooldown = 0;
  worldParticles = []; battleVFX = []; floatNums = [];
  Input.clearAllHeld(); Input.clearPressed();
}

function titleItems() {
  const items = [];
  items.push({
    label: t("newGame"),
    fn() { resetSessionState(); hero = defaultHero(); state = "world"; saveGame(); syncMusic(); AudioSys.sfx("confirm"); }
  });
  if (hasSave()) {
    items.push({
      label: t("continueGame"),
      fn() { if (loadGame()) { resetSessionState(); state = "world"; syncMusic(); AudioSys.sfx("confirm"); } }
    });
  }
  items.push({ label: t("language") + ": " + t("langName"), fn() { cycleLang(); } });
  items.push({
    label: t("sound") + ": " + (AudioSys.enabled ? t("soundOn") : t("soundOff")),
    fn() { AudioSys.setEnabled(!AudioSys.enabled); AudioSys.sfx("confirm"); }
  });
  return items;
}

function chestAt(map, x, y) {
  for (const ch of CHESTS) { if (ch.map === map && ch.x === x && ch.y === y) return ch; }
  return null;
}
function npcAt(map, x, y) {
  const list = NPCS[map] || [];
  for (const n of list) {
    if (n.bossId && hero) {
      if (n.bossId === "dragonking" && hero.bossDefeated) continue;
      if (hero.flags && hero.flags.defeated[n.bossId]) continue;
    }
    if (n.x === x && n.y === y) return n;
  }
  return null;
}
function walkable(map, x, y) {
  const ch = tileAt(map, x, y);
  if (ch === "#" || ch === "~" || ch === "H" || ch === "P" || ch === "T" || ch === "O" || ch === "L" || ch === "F") return false;
  if (ch === "D" && !(hero && hero.flags && hero.flags.ruinsUnsealed)) return false;
  if (npcAt(map, x, y)) return false;
  if (chestAt(map, x, y)) return false;
  return true;
}
function dirDelta(f) {
  if (f === "up") return [0, -1]; if (f === "down") return [0, 1];
  if (f === "left") return [-1, 0]; return [1, 0];
}
function faceDir(dx, dy) {
  if (dx > 0) hero.facing = "right"; else if (dx < 0) hero.facing = "left";
  else if (dy > 0) hero.facing = "down"; else if (dy < 0) hero.facing = "up";
}
function startMove(fx, fy, nx, ny) { moveAnim = { fx, fy, tx: nx, ty: ny, t: 0, dur: 0.14 }; }

function openDialog(name, lines, onDone) {
  dialog = { name, lines, idx: 0, reveal: 0, talkTick: 0, onDone: onDone || null };
  state = "dialog";
  AudioSys.sfx("select");
}

function tryUnsealGate() {
  if (hero.flags.ruinsUnsealed) return;
  if (hero.flags.crestForest && hero.flags.crestSea) {
    hero.flags.ruinsUnsealed = true;
    transitionFlash = 0.65;
    screenShake = 0.25;
    AudioSys.sfx("unseal");
    saveGame();
    openDialog(t("ruins"), [t("sealBreak")]);
  } else {
    const missing = [];
    if (!hero.flags.crestForest) missing.push(t("crestForest"));
    if (!hero.flags.crestSea) missing.push(t("crestSea"));
    AudioSys.sfx("cancel");
    openDialog(t("ruins"), [fmt(t("sealLocked"), missing.join(" / "))]);
  }
}

function onArrive() {
  if (encounterCooldown > 0) encounterCooldown--;
  const map = hero.map;
  for (const tr of TRANSITIONS) {
    if (tr.m === map && tr.x === hero.x && tr.y === hero.y) {
      if (tr.reqFlag && !hero.flags[tr.reqFlag]) continue;
      hero.map = tr.to; hero.x = tr.tx; hero.y = tr.ty;
      if (tr.facing) hero.facing = tr.facing;
      moveAnim = null; transitionFlash = 0.42; worldParticles = [];
      AudioSys.sfx("transition");
      saveGame(); syncMusic();
      return;
    }
  }
  // Safe tiles never trigger random battles
  const ch = tileAt(map, hero.x, hero.y);
  const safeTile = ch === "X" || ch === "W" || ch === "N" || ch === "V" || ch === "E" || ch === "C" || ch === "R" || ch === "D" || ch === "A" || ch === "Q";
  if (!safeTile && (map === "field" || map === "forest" || map === "cave" || map === "ruins")) {
    const rate = map === "ruins" ? 0.14 : map === "cave" ? 0.13 : map === "forest" ? 0.12 : 0.10;
    if (encounterCooldown <= 0 && chance(rate)) {
      startRandomBattle(map);
      return;
    }
  }
}

function tryStep(dx, dy) {
  if (moveAnim) return;
  faceDir(dx, dy);
  const ox = hero.x, oy = hero.y, nx = ox + dx, ny = oy + dy;
  if (walkable(hero.map, nx, ny)) {
    hero.x = nx; hero.y = ny;
    startMove(ox, oy, nx, ny);
  } else {
    const n = npcAt(hero.map, nx, ny);
    if (n && n.bossId) { triggerBossNPC(n); return; }
    if (tileAt(hero.map, nx, ny) === "D" && !hero.flags.ruinsUnsealed) { tryUnsealGate(); return; }
    if (bumpCooldown <= 0) { AudioSys.sfx("bump"); bumpCooldown = 0.35; }
  }
}

function triggerBossNPC(n) {
  if (n.bossId === "dragonking") {
    const d = cur().npc.dragonTalk;
    openDialog(d.name, d.lines, () => startBattle(["dragonking"], true));
  } else {
    startBattle([n.bossId], true);
  }
}

function openChest(ch) {
  if (hero.flags.chests[ch.id]) {
    AudioSys.sfx("cancel");
    toast = { text: t("chestEmpty"), t: 1.4 };
    return;
  }
  hero.flags.chests[ch.id] = true;
  AudioSys.sfx("chest");
  if (ch.kind === "gold") {
    hero.gold += ch.amount;
    toast = { text: fmt(t("chestGold"), ch.amount), t: 2.2 };
  } else if (ch.kind === "item") {
    const cnt = ch.count || 1;
    hero.items[ch.itemId] = (hero.items[ch.itemId] || 0) + cnt;
    const label = cnt > 1 ? t(ch.itemId) + " ×" + cnt : t(ch.itemId);
    toast = { text: fmt(t("chestOpen"), label), t: 2.2 };
  } else if (ch.kind === "equip") {
    equipItem(ch.slot, ch.equipId);
    toast = { text: fmt(t("chestEquip"), t(ch.equipId)), t: 2.4 };
  }
  saveGame();
}

function interact() {
  const [dx, dy] = dirDelta(hero.facing);
  const fx = hero.x + dx, fy = hero.y + dy;
  for (const [x, y] of [[fx, fy], [hero.x, hero.y]]) {
    const chObj = chestAt(hero.map, x, y);
    if (chObj) { openChest(chObj); return; }

    const n = npcAt(hero.map, x, y);
    if (n) {
      if (n.shop) { openShop(n.shop); return; }
      if (n.bossId) { triggerBossNPC(n); return; }
      handleNPCTalk(n.id);
      return;
    }
    const tile = tileAt(hero.map, x, y);
    if (tile === "A") { doAltar(false); return; }
    if (tile === "Q") { doAltar(true); return; }
    if (tile === "S") { openShop(hero.map === "port" ? "port" : "town"); return; }
    if (tile === "D" && !hero.flags.ruinsUnsealed) { tryUnsealGate(); return; }
  }
}

function handleNPCTalk(id) {
  const d = cur().npc[id];
  if (!d) return;
  if (id === "elder") {
    hero.flags.metElder = true; saveGame();
    openDialog(d.name, hero.bossDefeated && d.afterLines ? d.afterLines : d.lines);
  } else if (id === "smith") {
    if (hero.flags.smithDone) openDialog(d.name, d.doneLines);
    else if ((hero.kills || 0) >= 5) {
      openDialog(d.name, d.readyLines, () => {
        hero.flags.smithDone = true;
        equipItem("acc", "flamecrest");
        AudioSys.sfx("chest");
        toast = { text: fmt(t("questReward"), t("flamecrest")), t: 2.4 };
        saveGame();
      });
    } else openDialog(d.name, d.lines);
  } else if (id === "fairy") {
    if (hero.flags.fairyReward) openDialog(d.name, d.doneLines);
    else if (hero.flags.crestForest) {
      openDialog(d.name, d.afterLines, () => {
        hero.flags.fairyReward = true;
        equipItem("acc", "sagering");
        hero.items.elixir = (hero.items.elixir || 0) + 1;
        AudioSys.sfx("chest");
        toast = { text: fmt(t("questReward"), t("sagering") + " & " + t("elixir")), t: 2.4 };
        saveGame();
      });
    } else openDialog(d.name, d.lines);
  } else if (id === "captain") {
    if (hero.flags.captainReward) openDialog(d.name, d.doneLines);
    else if (hero.flags.crestSea) {
      openDialog(d.name, d.afterLines, () => {
        hero.flags.captainReward = true;
        hero.gold += 200;
        hero.items.elixir = (hero.items.elixir || 0) + 1;
        AudioSys.sfx("chest");
        toast = { text: fmt(t("questReward"), "200 G & " + t("elixir")), t: 2.4 };
        saveGame();
      });
    } else openDialog(d.name, d.lines);
  } else {
    openDialog(d.name, hero.bossDefeated && d.afterLines ? d.afterLines : d.lines);
  }
}

function doAltar(isSpring) {
  hero.hp = effMaxHp(); hero.mp = effMaxMp(); hero.poison = false;
  const saved = saveGame();
  AudioSys.sfx(isSpring ? "heal" : "save");
  toast = { text: saved ? (isSpring ? t("springHealed") : (t("saved") + " " + t("healed"))) : t("saveError"), t: 2.2 };
}

function openShop(shopId) { shopState = { id: shopId || "town", cursor: 0 }; state = "shop"; AudioSys.sfx("select"); }

function getNearbyHint() {
  if (!hero) return null;
  const [dx, dy] = dirDelta(hero.facing);
  const fx = hero.x + dx, fy = hero.y + dy;
  for (const [x, y] of [[fx, fy], [hero.x, hero.y]]) {
    const chObj = chestAt(hero.map, x, y);
    if (chObj && !hero.flags.chests[chObj.id]) return t("hintChest");
    const n = npcAt(hero.map, x, y);
    if (n) {
      if (n.shop) return t("hintShop");
      if (n.bossId) return t("hintBoss");
      if (n.id === "sign" || n.id === "tablet1" || n.id === "tablet2") return t("hintRead");
      return t("hintTalk");
    }
    const tile = tileAt(hero.map, x, y);
    if (tile === "A") return t("hintAltar");
    if (tile === "Q") return t("hintSpring");
    if (tile === "S") return t("hintShop");
    if (tile === "D" && !hero.flags.ruinsUnsealed) return t("hintGate");
  }
  return null;
}

function syncMusic() {
  if (state === "title") AudioSys.setMusic("title");
  else if (state === "battle") { /* set in startBattle */ }
  else if (state === "gameover" || state === "victory") AudioSys.stopMusic();
  else if (hero) {
    const mapTrack = { town:"town", field:"field", forest:"forest", port:"port", cave:"cave", ruins:"ruins", sanctum:"ruins" };
    AudioSys.setMusic(mapTrack[hero.map] || "town");
  }
}

/* ============================================================
   Battle System (19 Enemies, 6 Spells, 7 Items, Status, Boss AI)
   ============================================================ */
function enemyDisplayName(e) { const base = t("enemy." + e.id); return e.suffix ? base + " " + e.suffix : base; }
function enemySlotPos(i, total) {
  const spacing = total === 3 ? 255 : 275;
  return { x: VW / 2 + (i - (total - 1) / 2) * spacing, y: total === 1 && battle && battle.boss ? 355 : 335 };
}

function startRandomBattle(map) {
  const pools = {
    field:  ["slime", "wolf", "goblin", "hornet"],
    forest: ["goblin", "hornet", "dryad", "shadowcat"],
    cave:   ["skeleton", "imp", "ghost", "magmaslime", "golem"],
    ruins:  ["golem", "wraith", "firewyvern", "demonknight"]
  };
  const pool = pools[map] || pools.field;
  const maxN = map === "ruins" ? 2 : 3;
  const n = 1 + rnd(maxN);
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(pool[rnd(pool.length)]);
  startBattle(ids, false);
}

function startBattle(ids, boss) {
  const counts = {};
  for (const id of ids) counts[id] = (counts[id] || 0) + 1;
  const seen = {};
  const enemies = ids.map((id) => {
    seen[id] = (seen[id] || 0) + 1;
    const suffix = counts[id] > 1 ? String.fromCharCode(64 + seen[id]) : "";
    const base = ENEMIES[id];
    return {
      id, suffix, hp: base.hp, maxhp: base.hp,
      atk: base.atk, def: base.def, exp: base.exp, gold: base.gold,
      hitFlash: 0, lunge: 0, deadFade: 1, charging: false
    };
  });
  const isFinal = ids.includes("dragonking");
  battle = {
    enemies, phase: "cmd", cursor: 0, magicCursor: 0, itemCursor: 0, targetCursor: 0,
    targetAction: null, defending: false, barrierTurns: 0,
    boss: !!boss, finalBoss: isFinal, bossId: boss ? ids[0] : null,
    log: [], queue: [], wait: 0,
    fxHero: 0, introFlash: 0.45, summary: null
  };
  battleVFX = []; floatNums = [];
  state = "battle";
  AudioSys.sfx("encounter");
  AudioSys.setMusic(boss ? "boss" : "battle");

  if (boss) battleLog(fmt(t("bossIntro"), t("enemy." + ids[0])));
  else if (ids.length === 1) battleLog(fmt(t("appeared"), t("enemy." + ids[0])));
  else if (Object.keys(counts).length === 1) battleLog(fmt(t("appearedGroup"), t("enemy." + ids[0])));
  else battleLog(t("appearedMulti"));
}

function aliveEnemies() { return battle.enemies.filter(e => e.hp > 0); }
function battleLog(msg) { if (!msg) return; battle.log.push(msg); if (battle.log.length > 5) battle.log.shift(); }
function queueStep(delay, fn) { battle.queue.push({ delay, fn }); }

function heroAttackDmg(e) {
  let dmg = effAtk() + rnd(5) - e.def;
  const crit = chance(0.11);
  if (crit) dmg = Math.max(dmg, Math.floor(effAtk() * 0.9)) * 2;
  return { dmg: Math.max(1, dmg), crit };
}
function enemyAttackDmg(e, mult) {
  let dmg = Math.round((e.atk + rnd(4)) * (mult || 1)) - effDef();
  dmg = Math.max(1, dmg);
  if (battle.barrierTurns > 0) dmg = Math.max(1, Math.ceil(dmg * 0.58));
  if (battle.defending) dmg = Math.max(1, Math.ceil(dmg * 0.48));
  return dmg;
}

function doAttack(idx) {
  battle.phase = "anim";
  const e = battle.enemies[idx];
  const pos = enemySlotPos(idx, battle.enemies.length);
  queueStep(0.05, () => {
    const { dmg, crit } = heroAttackDmg(e);
    e.hp = Math.max(0, e.hp - dmg); e.hitFlash = 0.34;
    if (crit) screenShake = 0.22;
    AudioSys.sfx(crit ? "crit" : "slash");
    spawnBattleFX(crit ? "crit" : "slash", pos.x, pos.y - 35);
    spawnFloatNum(pos.x, pos.y - 68, crit ? dmg + "!" : dmg, crit ? "#ffe066" : "#ffffff", crit);
    if (crit) battleLog(t("crit"));
    battleLog(fmt(t("hitMsg"), enemyDisplayName(e), dmg));
    if (e.hp <= 0) {
      queueStep(0.32, () => { battleLog(fmt(t("enemyDown"), enemyDisplayName(e))); finishHeroAction(); });
    } else finishHeroAction();
  });
}

function doMagic(key) {
  const sp = MAGIC[key];
  if (hero.mp < sp.cost) { AudioSys.sfx("cancel"); battleLog(t("noMp")); return; }
  if (sp.type === "heal" || sp.type === "megaheal") {
    hero.mp -= sp.cost; battle.phase = "anim";
    queueStep(0.05, () => {
      const before = hero.hp;
      if (sp.type === "megaheal") { hero.hp = effMaxHp(); hero.poison = false; }
      else { hero.hp = Math.min(effMaxHp(), hero.hp + 30 + hero.lv * 7 + effMag() * 2); }
      const gained = hero.hp - before;
      AudioSys.sfx("heal");
      spawnBattleFX("heal", 160, VH - 105);
      spawnFloatNum(160, VH - 140, "+" + gained, "#5ef59b", sp.type === "megaheal");
      battleLog(fmt(t("castSpell"), t(key)));
      battleLog(sp.type === "megaheal" ? t("fullHealAmt") : fmt(t("healAmt"), gained));
      finishHeroAction();
    });
  } else if (sp.type === "buff") {
    hero.mp -= sp.cost; battle.phase = "anim";
    queueStep(0.05, () => {
      battle.barrierTurns = 3;
      hero.poison = false;
      AudioSys.sfx("buff");
      spawnBattleFX("buff", 160, VH - 105);
      battleLog(fmt(t("castSpell"), t(key)));
      battleLog(t("barrierMsg"));
      finishHeroAction();
    });
  } else if (sp.type === "aoe") {
    applyAoEDamage(sp.power + hero.lv * 2 + effMag(), sp.elem, key, sp.cost, true);
  } else {
    const alive = aliveEnemies();
    if (alive.length > 1) { battle.phase = "target"; battle.targetAction = { type: "magic", key }; battle.targetCursor = 0; }
    else applyDamageMagic(key, battle.enemies.findIndex(e => e.hp > 0));
  }
}

function applyDamageMagic(key, idx) {
  const sp = MAGIC[key];
  if (hero.mp < sp.cost) { AudioSys.sfx("cancel"); battleLog(t("noMp")); battle.phase = "cmd"; return; }
  hero.mp -= sp.cost; battle.phase = "anim";
  const e = battle.enemies[idx];
  const pos = enemySlotPos(idx, battle.enemies.length);
  queueStep(0.05, () => {
    const weak = ENEMIES[e.id].weak === sp.elem;
    let dmg = Math.max(1, sp.power + hero.lv * 2 + effMag() * 2 + rnd(6) - Math.floor(e.def / 2));
    if (weak) dmg = Math.round(dmg * 1.45);
    e.hp = Math.max(0, e.hp - dmg); e.hitFlash = 0.42;
    screenShake = sp.elem === "thunder" ? 0.28 : 0.16;
    AudioSys.sfx(sp.elem === "thunder" ? "thunder" : "fire");
    spawnBattleFX(sp.elem === "thunder" ? "thunder" : "fire", pos.x, pos.y - 35);
    spawnFloatNum(pos.x, pos.y - 72, weak ? dmg + "!" : dmg, weak ? "#ffe066" : (sp.elem === "thunder" ? "#9ef0ff" : "#ffae42"), true);
    battleLog(fmt(t("castSpell"), t(key)));
    battleLog(fmt(t(weak ? "weakHitMsg" : "hitMsg"), enemyDisplayName(e), dmg));
    if (e.hp <= 0) queueStep(0.35, () => { battleLog(fmt(t("enemyDown"), enemyDisplayName(e))); finishHeroAction(); });
    else finishHeroAction();
  });
}

function applyAoEDamage(basePower, elem, nameKey, mpCost, isSpell) {
  if (isSpell) {
    if (hero.mp < mpCost) { AudioSys.sfx("cancel"); battleLog(t("noMp")); return; }
    hero.mp -= mpCost;
  }
  battle.phase = "anim";
  queueStep(0.05, () => {
    AudioSys.sfx(elem === "ice" ? "ice" : elem === "thunder" ? "thunder" : "fire");
    screenShake = 0.22;
    battleLog(isSpell ? fmt(t("castSpell"), t(nameKey)) : fmt(t("bombMsg"), t(nameKey)));
    const targets = battle.enemies.map((e, i) => ({ e, i })).filter(x => x.e.hp > 0);
    if (elem === "ice") spawnBattleFX("ice", VW / 2, 300);
    const downed = [];
    for (const { e, i } of targets) {
      const pos = enemySlotPos(i, battle.enemies.length);
      const weak = ENEMIES[e.id].weak === elem;
      let dmg = Math.max(1, basePower + rnd(7) - Math.floor(e.def / 3));
      if (weak) dmg = Math.round(dmg * 1.45);
      e.hp = Math.max(0, e.hp - dmg); e.hitFlash = 0.42;
      if (elem !== "ice") spawnBattleFX(elem === "thunder" ? "thunder" : "fire", pos.x, pos.y - 35);
      spawnFloatNum(pos.x, pos.y - 70, weak ? dmg + "!" : dmg, weak ? "#ffe066" : (elem === "ice" ? "#a8f6ff" : "#ffae42"), weak);
      battleLog(fmt(t(weak ? "weakHitMsg" : "hitMsg"), enemyDisplayName(e), dmg));
      if (e.hp <= 0) downed.push(e);
    }
    if (downed.length) {
      queueStep(0.35, () => {
        for (const e of downed) battleLog(fmt(t("enemyDown"), enemyDisplayName(e)));
        finishHeroAction();
      });
    } else finishHeroAction();
  });
}

function useItemBattle(id) {
  const it = ITEMS[id];
  if (!it || (hero.items[id] || 0) <= 0) { AudioSys.sfx("cancel"); battleLog(t("cannotUse")); return; }
  hero.items[id]--;
  if (it.aoe) {
    applyAoEDamage(it.aoe, it.elem, id, 0, false);
    return;
  }
  battle.phase = "anim";
  queueStep(0.05, () => {
    if (it.full) {
      hero.hp = effMaxHp(); hero.mp = effMaxMp(); hero.poison = false;
      AudioSys.sfx("heal");
      spawnBattleFX("heal", 160, VH - 105);
      spawnFloatNum(160, VH - 140, "MAX!", "#ffe066", true);
      battleLog(fmt(t("usedItem"), t(id)));
      battleLog(t("fullHealAmt"));
    } else {
      if (it.curePoison && hero.poison) {
        hero.poison = false;
        battleLog(t("curePoisonMsg"));
      }
      if (it.heal) {
        const before = hero.hp; hero.hp = Math.min(effMaxHp(), hero.hp + it.heal);
        const gained = hero.hp - before;
        AudioSys.sfx("heal");
        spawnBattleFX("heal", 160, VH - 105);
        spawnFloatNum(160, VH - 140, "+" + gained, "#5ef59b", false);
        battleLog(fmt(t("healMsg"), t(id), gained));
      }
      if (it.mp) {
        const before = hero.mp; hero.mp = Math.min(effMaxMp(), hero.mp + it.mp);
        const gained = hero.mp - before;
        AudioSys.sfx("heal");
        spawnBattleFX("heal", 160, VH - 80);
        spawnFloatNum(160, VH - 125, "+" + gained + " MP", "#6ed4ff", false);
        battleLog(fmt(t("mpMsg"), t(id), gained));
      }
    }
    finishHeroAction();
  });
}

function finishHeroAction() {
  if (aliveEnemies().length === 0) { queueStep(0.45, () => triggerBattleVictory()); return; }
  const attackers = battle.enemies.filter(e => e.hp > 0);
  attackers.forEach((e, idx) => {
    queueStep(idx === 0 ? 0.48 : 0.50, () => {
      if (hero.hp <= 0 || e.hp <= 0) return;
      const spec = ENEMIES[e.id];
      const pos = enemySlotPos(battle.enemies.indexOf(e), battle.enemies.length);

      // Dragon King Mega Flare telegraph & execution!
      if (e.id === "dragonking" && e.charging) {
        e.charging = false; e.lunge = 0.30; battle.fxHero = 0.45; screenShake = 0.42;
        const dmg = enemyAttackDmg(e, 1.85);
        hero.hp = Math.max(0, hero.hp - dmg);
        AudioSys.sfx("fire");
        spawnBattleFX("nova", VW / 2, 245);
        spawnFloatNum(175, VH - 135, "-" + dmg, "#ff5252", true);
        battleLog(fmt(t("bossNova"), dmg));
      } else if (e.id === "dragonking" && e.hp < e.maxhp * 0.85 && chance(0.28)) {
        e.charging = true;
        AudioSys.sfx("charge");
        screenShake = 0.16;
        battleLog(t("bossCharge"));
        return;
      } else if (spec.heal && e.hp < e.maxhp * 0.65 && chance(spec.heal)) {
        const amt = Math.round(e.maxhp * 0.22);
        e.hp = Math.min(e.maxhp, e.hp + amt);
        AudioSys.sfx("heal");
        spawnBattleFX("heal", pos.x, pos.y - 30);
        spawnFloatNum(pos.x, pos.y - 65, "+" + amt, "#5ef59b", false);
        battleLog(fmt(t("enemyHeal"), enemyDisplayName(e), amt));
        return;
      } else if (spec.drain && hero.mp > 0 && chance(spec.drain)) {
        const drained = Math.min(hero.mp, 3 + rnd(4));
        hero.mp -= drained; e.lunge = 0.24;
        AudioSys.sfx("poison");
        spawnFloatNum(175, VH - 110, "-" + drained + " MP", "#b680ff", false);
        battleLog(fmt(t("enemyDrain"), enemyDisplayName(e), drained));
        return;
      } else if (spec.skill && chance(spec.skillRate || 0.3)) {
        const dmg = enemyAttackDmg(e, spec.skillMult || 1.25);
        hero.hp = Math.max(0, hero.hp - dmg);
        e.lunge = 0.26; battle.fxHero = 0.36; screenShake = 0.24;
        if (spec.skill === "skillBreath" || spec.skill === "skillFlame") { AudioSys.sfx("fire"); spawnBattleFX("breath", VW / 2, 240); }
        else AudioSys.sfx("hurt");
        spawnFloatNum(175, VH - 135, "-" + dmg, "#ff6868", true);
        battleLog(fmt(t("enemySkill"), enemyDisplayName(e), t(spec.skill), dmg));
      } else {
        let dmg = enemyAttackDmg(e, spec.crit && chance(spec.crit) ? 1.45 : 1.0);
        hero.hp = Math.max(0, hero.hp - dmg);
        e.lunge = 0.24; battle.fxHero = 0.32; screenShake = 0.14;
        AudioSys.sfx("hurt");
        spawnFloatNum(175, VH - 135, "-" + dmg, "#ff6868", false);
        if (spec.poison && !hero.poison && !isPoisonImmune() && chance(spec.poison)) {
          hero.poison = true;
          AudioSys.sfx("poison");
          spawnBattleFX("poison", 160, VH - 105);
          battleLog(fmt(t("enemyPoison"), enemyDisplayName(e)));
        } else {
          battleLog(fmt(t("enemyHit"), enemyDisplayName(e), dmg));
        }
      }
      if (hero.hp <= 0) handleHeroDefeat();
    });
  });

  // End-of-round Poison tick & Barrier decrement
  queueStep(0.42, () => {
    if (hero.hp <= 0) return;
    if (hero.poison && !isPoisonImmune()) {
      const pdmg = Math.max(2, Math.floor(effMaxHp() * 0.06));
      hero.hp = Math.max(0, hero.hp - pdmg);
      AudioSys.sfx("poison");
      spawnBattleFX("poison", 160, VH - 105);
      spawnFloatNum(175, VH - 135, "-" + pdmg, "#c766ff", false);
      battleLog(fmt(t("poisonTick"), pdmg));
      if (hero.hp <= 0) { handleHeroDefeat(); return; }
    }
    if (battle.barrierTurns > 0) battle.barrierTurns--;
    battle.defending = false;
    battle.phase = "cmd";
    battle.cursor = 0;
  });
}

function handleHeroDefeat() {
  battle.queue = [];
  queueStep(0.55, () => { battleLog(t("youDie")); AudioSys.stopMusic(); AudioSys.sfx("gameover"); });
  queueStep(1.10, () => { hero.poison = false; state = "gameover"; });
}

function triggerBattleVictory() {
  let exp = 0, gold = 0;
  for (const e of battle.enemies) { exp += e.exp; gold += e.gold; }
  hero.exp += exp; hero.gold += gold;
  hero.kills = (hero.kills || 0) + battle.enemies.length;

  let dropId = null;
  if (!battle.boss && chance(0.34)) {
    const firstDrop = ENEMIES[battle.enemies[0].id].drop;
    dropId = firstDrop || (hero.map === "ruins" ? "potion" : "herb");
    hero.items[dropId] = (hero.items[dropId] || 0) + 1;
  }

  let keyItemKey = null;
  if (battle.boss && battle.bossId) {
    hero.flags.defeated[battle.bossId] = true;
    if (battle.bossId === "treant" && !hero.flags.crestForest) { hero.flags.crestForest = true; keyItemKey = "crestForest"; }
    if (battle.bossId === "seaserpent" && !hero.flags.crestSea) { hero.flags.crestSea = true; keyItemKey = "crestSea"; }
    if (battle.bossId === "dragonking") hero.bossDefeated = true;
  }

  const prevLv = hero.lv;
  const oldSpells = new Set(availableMagic());
  let hpGain = 0, mpGain = 0, atkGain = 0, defGain = 0;
  while (hero.exp >= needExp(hero.lv)) {
    hero.exp -= needExp(hero.lv);
    hero.lv++;
    hero.maxhp += 8; hero.maxmp += 4; hero.atk += 2; hero.def += 2;
    hpGain += 8; mpGain += 4; atkGain += 2; defGain += 2;
    hero.hp = effMaxHp(); hero.mp = effMaxMp(); hero.poison = false;
  }
  const newSpells = availableMagic().filter(k => !oldSpells.has(k));

  battleLog(t("battleWin"));
  battleLog(fmt(t("gotExp"), exp) + "  " + fmt(t("gotGold"), gold));
  if (keyItemKey) battleLog(fmt(t("crestGot"), t(keyItemKey)));
  else if (dropId) battleLog(fmt(t("gotItem"), t(dropId)));

  AudioSys.stopMusic();
  if (hero.lv > prevLv) AudioSys.sfx("levelup");
  else AudioSys.sfx("victory");

  battle.summary = {
    exp, gold, dropId, keyItemKey,
    leveled: hero.lv > prevLv, newLv: hero.lv,
    hpGain, mpGain, atkGain, defGain, newSpells
  };
  battle.phase = "victory";
  saveGame();
}

function closeBattleVictory() {
  const wasFinal = battle.finalBoss;
  battle = null;
  if (wasFinal) { state = "victory"; AudioSys.sfx("victory"); return; }
  state = "world";
  encounterCooldown = 4;
  transitionFlash = 0.25;
  syncMusic();
}

/* ============================================================
   Update Loop & Screen Controllers
   ============================================================ */
let last = 0;
function update(dt) {
  frame++; timeSec += dt;
  Input.pollGamepad();
  if (transitionFlash > 0) transitionFlash = Math.max(0, transitionFlash - dt);
  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
  if (bumpCooldown > 0) bumpCooldown = Math.max(0, bumpCooldown - dt);
  if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }
  updateParticles(dt);

  if (state === "world" && moveAnim) {
    moveAnim.t += dt;
    if (moveAnim.t >= moveAnim.dur) { moveAnim = null; onArrive(); }
  }

  switch (state) {
    case "title": updateTitle(); break;
    case "world": updateWorld(); break;
    case "dialog": updateDialog(dt); break;
    case "shop": updateShop(); break;
    case "menu": updateMenu(); break;
    case "battle": updateBattle(dt); break;
    case "gameover": case "victory": updateEnd(); break;
  }
  Input.clearPressed();
}

function updatePageLang() {
  document.documentElement.lang = lang;
  document.title = t("pageTitle");
  updateRotateText();
}
function cycleLang() {
  const order = ["ja", "en", "zh"];
  lang = order[(order.indexOf(lang) + 1) % order.length];
  saveSettings(); updatePageLang(); AudioSys.sfx("select");
}

function updateTitle() {
  const items = titleItems();
  titleCursor = clamp(titleCursor, 0, items.length - 1);
  if (Input.consume("up")) { titleCursor = (titleCursor - 1 + items.length) % items.length; AudioSys.sfx("select"); }
  if (Input.consume("down")) { titleCursor = (titleCursor + 1) % items.length; AudioSys.sfx("select"); }
  if (Input.consume("a")) items[titleCursor].fn();
}

function updateWorld() {
  if (!moveAnim) {
    if (Input.held.up) tryStep(0, -1);
    else if (Input.held.down) tryStep(0, 1);
    else if (Input.held.left) tryStep(-1, 0);
    else if (Input.held.right) tryStep(1, 0);
  }
  if (!moveAnim) {
    if (Input.consume("a")) interact();
    if (Input.consume("menu") || Input.consume("b")) {
      menuState = { cursor: 0, panel: null, subCursor: 0 };
      state = "menu"; AudioSys.sfx("select");
    }
  }
}

function updateDialog(dt) {
  const line = dialog.lines[dialog.idx] || "";
  if (dialog.reveal < line.length) {
    const prev = Math.floor(dialog.reveal);
    dialog.reveal = Math.min(line.length, dialog.reveal + dt * 44);
    if (Math.floor(dialog.reveal) > prev) { dialog.talkTick++; if (dialog.talkTick % 3 === 0) AudioSys.sfx("talk"); }
  }
  if (Input.consume("a")) {
    if (dialog.reveal < line.length) dialog.reveal = line.length;
    else {
      dialog.idx++; AudioSys.sfx("select");
      if (dialog.idx >= dialog.lines.length) {
        const cb = dialog.onDone;
        dialog = null; state = "world";
        if (cb) cb();
      } else { dialog.reveal = 0; dialog.talkTick = 0; }
    }
  }
  if (Input.consume("b")) {
    const cb = dialog.onDone;
    dialog = null; state = "world"; AudioSys.sfx("cancel");
    if (cb) cb();
  }
}

function purchaseShopIndex(idx) {
  const list = SHOPS[shopState.id].items;
  const it = list[idx]; if (!it) return;
  if (it.kind === "item") {
    if (hero.gold >= it.price) {
      hero.gold -= it.price; hero.items[it.id] = (hero.items[it.id] || 0) + 1;
      AudioSys.sfx("buy"); toast = { text: fmt(t("bought"), t(it.id)), t: 1.5 }; saveGame();
    } else { AudioSys.sfx("cancel"); toast = { text: t("notEnough"), t: 1.4 }; }
  } else if (it.kind === "equip") {
    if (hero.ownedEquip[it.id] || hero[it.slot] === it.id) {
      AudioSys.sfx("cancel"); toast = { text: t("owned"), t: 1.4 };
    } else if (hero.gold >= it.price) {
      hero.gold -= it.price; equipItem(it.slot, it.id);
      AudioSys.sfx("buy"); toast = { text: fmt(t("upgraded"), t(it.id)), t: 1.6 }; saveGame();
    } else { AudioSys.sfx("cancel"); toast = { text: t("notEnough"), t: 1.4 }; }
  }
}

function updateShop() {
  const list = SHOPS[shopState.id].items;
  const s = shopState;
  if (Input.consume("up")) { s.cursor = (s.cursor - 1 + list.length) % list.length; AudioSys.sfx("select"); }
  if (Input.consume("down")) { s.cursor = (s.cursor + 1) % list.length; AudioSys.sfx("select"); }
  if (Input.consume("a")) purchaseShopIndex(s.cursor);
  if (Input.consume("b")) { state = "world"; shopState = null; AudioSys.sfx("cancel"); }
}

function useItemField(id) {
  const it = ITEMS[id];
  if (!it || it.battleOnly || (hero.items[id] || 0) <= 0) { AudioSys.sfx("cancel"); toast = { text: t("cannotUse"), t: 1.3 }; return; }
  if (it.full) {
    if (hero.hp >= effMaxHp() && hero.mp >= effMaxMp() && !hero.poison) { AudioSys.sfx("cancel"); toast = { text: t("fullHp"), t: 1.3 }; return; }
    hero.items[id]--; hero.hp = effMaxHp(); hero.mp = effMaxMp(); hero.poison = false;
    AudioSys.sfx("heal"); toast = { text: t("fullHealAmt"), t: 1.6 }; saveGame();
  } else if (it.curePoison && hero.poison) {
    hero.items[id]--; hero.poison = false;
    if (it.heal) hero.hp = Math.min(effMaxHp(), hero.hp + it.heal);
    AudioSys.sfx("heal"); toast = { text: t("curePoisonMsg"), t: 1.5 }; saveGame();
  } else if (it.heal) {
    if (hero.hp >= effMaxHp()) { AudioSys.sfx("cancel"); toast = { text: t("fullHp"), t: 1.3 }; return; }
    hero.items[id]--; const before = hero.hp; hero.hp = Math.min(effMaxHp(), hero.hp + it.heal);
    AudioSys.sfx("heal"); toast = { text: fmt(t("healMsg"), t(id), hero.hp - before), t: 1.5 }; saveGame();
  } else if (it.mp) {
    if (hero.mp >= effMaxMp()) { AudioSys.sfx("cancel"); toast = { text: t("fullMp"), t: 1.3 }; return; }
    hero.items[id]--; const before = hero.mp; hero.mp = Math.min(effMaxMp(), hero.mp + it.mp);
    AudioSys.sfx("heal"); toast = { text: fmt(t("mpMsg"), t(id), hero.mp - before), t: 1.5 }; saveGame();
  }
}

function castFieldMagic(key) {
  const sp = MAGIC[key];
  if (!sp || !sp.field) { AudioSys.sfx("cancel"); toast = { text: t("cannotUse"), t: 1.3 }; return; }
  if (hero.hp >= effMaxHp() && !(sp.type === "megaheal" && hero.poison)) { AudioSys.sfx("cancel"); toast = { text: t("fullHp"), t: 1.3 }; return; }
  if (hero.mp < sp.cost) { AudioSys.sfx("cancel"); toast = { text: t("noMp"), t: 1.3 }; return; }
  hero.mp -= sp.cost;
  const before = hero.hp;
  if (sp.type === "megaheal") { hero.hp = effMaxHp(); hero.poison = false; toast = { text: t("fullHealAmt"), t: 1.6 }; }
  else {
    hero.hp = Math.min(effMaxHp(), hero.hp + 30 + hero.lv * 7 + effMag() * 2);
    toast = { text: fmt(t("healMsg"), t(key), hero.hp - before), t: 1.5 };
  }
  AudioSys.sfx("heal"); saveGame();
}

function updateMenu() {
  const m = menuState;
  const mainLen = 7;
  if (m.panel === "items") {
    const keys = Object.keys(ITEMS);
    if (Input.consume("up")) { m.subCursor = (m.subCursor - 1 + keys.length) % keys.length; AudioSys.sfx("select"); }
    if (Input.consume("down")) { m.subCursor = (m.subCursor + 1) % keys.length; AudioSys.sfx("select"); }
    if (Input.consume("a")) useItemField(keys[m.subCursor]);
    if (Input.consume("b") || Input.consume("menu")) { m.panel = null; AudioSys.sfx("cancel"); }
    return;
  }
  if (m.panel === "magic") {
    const keys = availableMagic();
    if (Input.consume("up")) { m.subCursor = (m.subCursor - 1 + keys.length) % keys.length; AudioSys.sfx("select"); }
    if (Input.consume("down")) { m.subCursor = (m.subCursor + 1) % keys.length; AudioSys.sfx("select"); }
    if (Input.consume("a")) castFieldMagic(keys[m.subCursor]);
    if (Input.consume("b") || Input.consume("menu")) { m.panel = null; AudioSys.sfx("cancel"); }
    return;
  }
  if (Input.consume("up")) { m.cursor = (m.cursor - 1 + mainLen) % mainLen; AudioSys.sfx("select"); }
  if (Input.consume("down")) { m.cursor = (m.cursor + 1) % mainLen; AudioSys.sfx("select"); }
  if (Input.consume("a")) triggerMenuOption(m.cursor);
  if (Input.consume("b") || Input.consume("menu")) {
    if (m.panel) { m.panel = null; AudioSys.sfx("cancel"); }
    else { state = "world"; menuState = null; AudioSys.sfx("cancel"); }
  }
}

function triggerMenuOption(i) {
  const m = menuState;
  if (i === 0)      { m.panel = m.panel === "status" ? null : "status"; AudioSys.sfx("select"); }
  else if (i === 1) { m.panel = "items"; m.subCursor = 0; AudioSys.sfx("select"); }
  else if (i === 2) { m.panel = "magic"; m.subCursor = 0; AudioSys.sfx("select"); }
  else if (i === 3) { m.panel = m.panel === "quest" ? null : "quest"; AudioSys.sfx("select"); }
  else if (i === 4) { AudioSys.setEnabled(!AudioSys.enabled); AudioSys.sfx("confirm"); }
  else if (i === 5) { cycleLang(); }
  else if (i === 6) { saveGame(); state = "title"; menuState = null; titleCursor = 0; syncMusic(); AudioSys.sfx("confirm"); }
}

function updateBattle(dt) {
  const b = battle;
  if (b.introFlash > 0) b.introFlash = Math.max(0, b.introFlash - dt);
  if (b.fxHero > 0) b.fxHero = Math.max(0, b.fxHero - dt);
  for (const e of b.enemies) {
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.lunge > 0) e.lunge = Math.max(0, e.lunge - dt);
    if (e.hp <= 0 && e.deadFade > 0) e.deadFade = Math.max(0, e.deadFade - dt * 2.4);
  }
  if (b.queue.length > 0) {
    b.wait += dt;
    if (b.wait >= b.queue[0].delay) { b.wait = 0; b.queue.shift().fn(); }
    return;
  }
  if (b.phase === "victory") {
    if (Input.consume("a") || Input.consume("b")) { AudioSys.sfx("confirm"); closeBattleVictory(); }
    return;
  }
  if (b.phase === "anim") return;

  if (b.phase === "cmd") {
    if (Input.consume("up")) { b.cursor = (b.cursor - 1 + 5) % 5; AudioSys.sfx("select"); }
    if (Input.consume("down")) { b.cursor = (b.cursor + 1) % 5; AudioSys.sfx("select"); }
    if (Input.consume("a")) executeBattleCmd(b.cursor);
  } else if (b.phase === "magic") {
    const list = availableMagic();
    if (Input.consume("up")) { b.magicCursor = (b.magicCursor - 1 + list.length) % list.length; AudioSys.sfx("select"); }
    if (Input.consume("down")) { b.magicCursor = (b.magicCursor + 1) % list.length; AudioSys.sfx("select"); }
    if (Input.consume("a")) doMagic(list[b.magicCursor]);
    if (Input.consume("b")) { b.phase = "cmd"; AudioSys.sfx("cancel"); }
  } else if (b.phase === "item") {
    const list = Object.keys(ITEMS).filter(k => (hero.items[k] || 0) > 0);
    if (list.length === 0) { b.phase = "cmd"; return; }
    b.itemCursor = clamp(b.itemCursor, 0, list.length - 1);
    if (Input.consume("up")) { b.itemCursor = (b.itemCursor - 1 + list.length) % list.length; AudioSys.sfx("select"); }
    if (Input.consume("down")) { b.itemCursor = (b.itemCursor + 1) % list.length; AudioSys.sfx("select"); }
    if (Input.consume("a")) useItemBattle(list[b.itemCursor]);
    if (Input.consume("b")) { b.phase = "cmd"; AudioSys.sfx("cancel"); }
  } else if (b.phase === "target") {
    const alive = aliveEnemies();
    b.targetCursor = clamp(b.targetCursor, 0, alive.length - 1);
    if (Input.consume("up") || Input.consume("left")) { b.targetCursor = (b.targetCursor - 1 + alive.length) % alive.length; AudioSys.sfx("select"); }
    if (Input.consume("down") || Input.consume("right")) { b.targetCursor = (b.targetCursor + 1) % alive.length; AudioSys.sfx("select"); }
    if (Input.consume("a")) {
      const idx = battle.enemies.indexOf(alive[b.targetCursor]);
      if (b.targetAction.type === "attack") doAttack(idx);
      else applyDamageMagic(b.targetAction.key, idx);
    }
    if (Input.consume("b")) { b.phase = b.targetAction.type === "magic" ? "magic" : "cmd"; AudioSys.sfx("cancel"); }
  }
}

function executeBattleCmd(c) {
  const b = battle;
  if (c === 0) {
    AudioSys.sfx("confirm");
    if (aliveEnemies().length > 1) { b.phase = "target"; b.targetAction = { type: "attack" }; b.targetCursor = 0; }
    else doAttack(battle.enemies.findIndex(e => e.hp > 0));
  } else if (c === 1) { AudioSys.sfx("confirm"); b.phase = "magic"; b.magicCursor = 0; }
  else if (c === 2) {
    const list = Object.keys(ITEMS).filter(k => (hero.items[k] || 0) > 0);
    if (list.length === 0) { AudioSys.sfx("cancel"); battleLog(t("noItems")); }
    else { AudioSys.sfx("confirm"); b.phase = "item"; b.itemCursor = 0; }
  } else if (c === 3) {
    b.defending = true; b.phase = "anim"; AudioSys.sfx("defend"); battleLog(t("defendMsg")); finishHeroAction();
  } else if (c === 4) {
    if (b.boss) { AudioSys.sfx("cancel"); b.phase = "anim"; battleLog(t("cantRun")); finishHeroAction(); }
    else if (chance(0.65)) {
      b.phase = "anim"; AudioSys.sfx("run"); battleLog(t("fled"));
      queueStep(0.55, () => { state = "world"; battle = null; encounterCooldown = 4; syncMusic(); });
    } else { AudioSys.sfx("cancel"); b.phase = "anim"; battleLog(t("runFail")); finishHeroAction(); }
  }
}

function updateEnd() {
  if (Input.consume("a")) {
    if (state === "gameover") { state = "title"; titleCursor = 0; syncMusic(); }
    else { state = "world"; syncMusic(); }
    AudioSys.sfx("confirm");
  }
}

/* ============================================================
   UI Primitives & Screen Rendering
   ============================================================ */
const UI_FONT = "'Hiragino Kaku Gothic ProN', 'Yu Gothic', 'Meiryo', 'Segoe UI', system-ui, sans-serif";

function roundRect(c, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad); c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad); c.closePath();
}
function box(c, x, y, w, h, opts) {
  const o = opts || {};
  c.save();
  c.fillStyle = "rgba(0,0,0,0.45)"; roundRect(c, x + 3, y + 5, w, h, 12); c.fill();
  const gr = c.createLinearGradient(x, y, x, y + h);
  gr.addColorStop(0, o.top || "rgba(18,28,62,0.95)"); gr.addColorStop(1, o.bot || "rgba(9,14,34,0.96)");
  c.fillStyle = gr; roundRect(c, x, y, w, h, 11); c.fill();
  c.strokeStyle = o.border || "#e7eefc"; c.lineWidth = 2.6; c.stroke();
  c.strokeStyle = o.inner || "rgba(255,215,112,0.38)"; c.lineWidth = 1.2;
  roundRect(c, x + 4.5, y + 4.5, w - 9, h - 9, 7.5); c.stroke();
  c.restore();
}
function measureUI(str, size) {
  ctx.save(); ctx.font = "bold " + (size || 20) + "px " + UI_FONT;
  const w = ctx.measureText(str).width; ctx.restore(); return w;
}
function wrapLines(str, maxW, size) {
  ctx.save(); ctx.font = "bold " + (size || 22) + "px " + UI_FONT;
  if (ctx.measureText(str).width <= maxW) { ctx.restore(); return [str]; }
  const lines = [];
  if (str.includes(" ")) {
    let curL = "";
    for (const w of str.split(" ")) {
      const test = curL ? curL + " " + w : w;
      if (ctx.measureText(test).width > maxW && curL) { lines.push(curL); curL = w; } else curL = test;
    }
    if (curL) lines.push(curL);
  } else {
    let curL = "";
    for (const ch of str) {
      const test = curL + ch;
      if (ctx.measureText(test).width > maxW && curL) { lines.push(curL); curL = ch; } else curL = test;
    }
    if (curL) lines.push(curL);
  }
  ctx.restore();
  return lines;
}
function text(c, str, x, y, size, color, align, maxW) {
  c.save();
  c.font = "bold " + (size || 20) + "px " + UI_FONT;
  c.textAlign = align || "left"; c.textBaseline = "middle";
  c.fillStyle = "rgba(0,0,0,0.65)";
  if (maxW) c.fillText(str, x + 1.5, y + 1.8, maxW); else c.fillText(str, x + 1.5, y + 1.8);
  c.fillStyle = color || "#ffffff";
  if (maxW) c.fillText(str, x, y, maxW); else c.fillText(str, x, y);
  c.restore();
}
function bar(c, x, y, w, h, frac, color) {
  const f = clamp(frac, 0, 1);
  c.save();
  c.fillStyle = "rgba(6,10,22,0.85)"; roundRect(c, x, y, w, h, h / 2); c.fill();
  c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = 1; c.stroke();
  if (f > 0) {
    c.save(); roundRect(c, x + 1, y + 1, w - 2, h - 2, Math.max(1, h / 2 - 1)); c.clip();
    c.fillStyle = color; c.fillRect(x + 1, y + 1, (w - 2) * f, h - 2);
    c.fillStyle = "rgba(255,255,255,0.26)"; c.fillRect(x + 1, y + 1, (w - 2) * f, (h - 2) * 0.42);
    c.restore();
  }
  c.restore();
}
function hpColor(frac) { return frac <= 0.25 ? "#ff5252" : frac <= 0.50 ? "#f5b841" : "#47d96c"; }

function countOpenedChests() { return Object.keys(hero.flags.chests || {}).length; }
function currentMainObjective() {
  if (hero.bossDefeated) return t("objPeace");
  if (!hero.flags.metElder) return t("objMeetElder");
  if (!hero.flags.crestForest || !hero.flags.crestSea) return t("objCrests");
  if (!hero.flags.ruinsUnsealed) return t("objCaveRuins");
  return t("objDragon");
}

/* ---------------- World Render ---------------- */
function renderWorld() {
  const map = hero.map, g = MAPS[map];
  const mw = g[0].length * TILE, mh = g.length * TILE;
  let hx = hero.x, hy = hero.y, walkProg = 0;
  if (moveAnim) {
    walkProg = clamp(moveAnim.t / moveAnim.dur, 0, 1);
    hx = lerp(moveAnim.fx, moveAnim.tx, walkProg);
    hy = lerp(moveAnim.fy, moveAnim.ty, walkProg);
  }
  let camX = hx * TILE + TILE / 2 - VW / 2, camY = hy * TILE + TILE / 2 - VH / 2;
  camX = mw <= VW ? (mw - VW) / 2 : clamp(camX, 0, mw - VW);
  camY = mh <= VH ? (mh - VH) / 2 : clamp(camY, 0, mh - VH);
  const rCamX = Math.round(camX), rCamY = Math.round(camY);

  ctx.fillStyle = (map === "cave" || map === "ruins" || map === "sanctum") ? "#09070f" : map === "forest" ? "#0d2419" : "#152619";
  ctx.fillRect(0, 0, VW, VH);

  ctx.save(); ctx.translate(-rCamX, -rCamY);
  const x0 = Math.max(0, Math.floor(rCamX / TILE) - 1), y0 = Math.max(0, Math.floor(rCamY / TILE) - 1);
  const x1 = Math.min(g[0].length - 1, Math.ceil((rCamX + VW) / TILE) + 1);
  const y1 = Math.min(g.length - 1, Math.ceil((rCamY + VH) / TILE) + 1);

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const ch = tileAt(map, x, y);
      if (map === "cave") drawCaveTile(ctx, ch, x, y);
      else drawTile(ctx, map, ch, x, y);
    }
  }

  // Depth-sort Chests + NPCs + Hero
  const actors = [];
  for (const ch of CHESTS) {
    if (ch.map === map) actors.push({ y: ch.y, draw: () => drawChest(ctx, ch.x * TILE, ch.y * TILE, !!hero.flags.chests[ch.id]) });
  }
  for (const n of (NPCS[map] || [])) {
    if (n.bossId && (n.bossId === "dragonking" ? hero.bossDefeated : hero.flags.defeated[n.bossId])) continue;
    actors.push({ y: n.y, draw: () => drawNPC(ctx, n.id, n.x * TILE, n.y * TILE) });
  }
  actors.push({ y: hy + 0.01, draw: () => drawHero(ctx, hx * TILE, hy * TILE, hero.facing, walkProg) });
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();

  for (const p of worldParticles) {
    if (p.screen) continue;
    ctx.save(); ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TWO_PI); ctx.fill(); ctx.restore();
  }
  ctx.restore();

  // Dynamic Biome Lighting
  if (map === "cave" || map === "ruins" || map === "sanctum") {
    const heroSX = hx * TILE + TILE / 2 - rCamX, heroSY = hy * TILE + TILE / 2 - rCamY;
    const flick = Math.sin(timeSec * 9) * 8 + Math.cos(timeSec * 14) * 4;
    const dark = ctx.createRadialGradient(heroSX, heroSY, 85, heroSX, heroSY, 380 + flick);
    dark.addColorStop(0, "rgba(255,185,95,0.06)");
    dark.addColorStop(0.58, "rgba(10,6,18,0.28)");
    dark.addColorStop(1, map === "sanctum" ? "rgba(24,6,8,0.62)" : "rgba(6,4,12,0.72)");
    ctx.fillStyle = dark; ctx.fillRect(0, 0, VW, VH);
  } else if (map === "forest") {
    const shade = ctx.createRadialGradient(VW / 2, VH / 2, 160, VW / 2, VH / 2, VW * 0.72);
    shade.addColorStop(0, "rgba(140,255,200,0.04)"); shade.addColorStop(1, "rgba(6,24,18,0.42)");
    ctx.fillStyle = shade; ctx.fillRect(0, 0, VW, VH);
  } else {
    const sun = ctx.createRadialGradient(VW * 0.2, 0, 80, VW * 0.5, VH * 0.5, VW * 0.85);
    sun.addColorStop(0, "rgba(255,244,196,0.07)"); sun.addColorStop(0.7, "rgba(0,0,0,0)"); sun.addColorStop(1, "rgba(8,14,26,0.26)");
    ctx.fillStyle = sun; ctx.fillRect(0, 0, VW, VH);
  }

  // Move the status HUD out of the hero's way while preserving the map view.
  const heroLeft = hx * TILE - rCamX, heroTop = hy * TILE - rCamY;
  const hudOverlap = heroLeft < 370 && heroLeft + TILE > 14 &&
    heroTop < 156 && heroTop + TILE > 12;
  ctx.save();
  if (hudOverlap) ctx.translate((VW - 348) / 2 - 18, 0);
  box(ctx, 18, 16, 348, 136);
  text(ctx, t(map), 34, 40, 19, "#ffd76a", "left", 215);
  text(ctx, hero.gold + " " + t("gold"), 348, 40, 17, "#ffd76a", "right");
  text(ctx, t("lv") + " " + hero.lv, 34, 67, 17, "#fff");
  bar(ctx, 102, 62, 118, 8, hero.exp / needExp(hero.lv), "#c084fc");
  if (hero.poison) {
    ctx.fillStyle = "#9c32d9"; roundRect(ctx, 290, 56, 56, 20, 6); ctx.fill();
    text(ctx, t("poisoned"), 318, 66, 12, "#fff", "center");
  } else {
    text(ctx, t("exp"), 228, 66, 12, "#c6b7e8");
  }
  const mhp = effMaxHp(), mmp = effMaxMp();
  text(ctx, t("hp"), 34, 94, 15, "#b6e3ff");
  bar(ctx, 72, 87, 168, 14, hero.hp / mhp, hpColor(hero.hp / mhp));
  text(ctx, hero.hp + "/" + mhp, 348, 94, 15, "#fff", "right");
  text(ctx, t("mp"), 34, 122, 15, "#b6e3ff");
  bar(ctx, 72, 115, 168, 14, hero.mp / mmp, "#48b9ff");
  text(ctx, hero.mp + "/" + mmp, 348, 122, 15, "#fff", "right");
  ctx.restore();

  // Top-right quick controls + Crest / Gear Badges
  const badgesW = 200;
  box(ctx, VW - badgesW - 18, 16, badgesW, 46);
  text(ctx, (AudioSys.enabled ? "♪ " : "× ") + t("sound"), VW - badgesW - 2, 39, 15, AudioSys.enabled ? "#ffd76a" : "#8e9bb8");
  addHit(VW - badgesW - 18, 16, 110, 46, () => { if (state === "world") { AudioSys.setEnabled(!AudioSys.enabled); AudioSys.sfx("select"); } });
  text(ctx, t("menu"), VW - 32, 39, 15, "#d8e3ff", "right");
  addHit(VW - 108, 16, 90, 46, () => { if (state === "world") { menuState = { cursor: 0, panel: null, subCursor: 0 }; state = "menu"; AudioSys.sfx("select"); } });

  // Crest & Equipped Gear indicator strip
  const hasAny = hero.weapon !== "none" || hero.armor !== "none" || hero.acc !== "none" || hero.flags.crestForest || hero.flags.crestSea;
  if (hasAny) {
    box(ctx, VW - 188, 70, 170, 38);
    let bx = VW - 166;
    if (hero.weapon !== "none") { drawItemIcon(ctx, hero.weapon, bx, 89); bx += 30; }
    if (hero.armor !== "none")  { drawItemIcon(ctx, hero.armor, bx, 89); bx += 30; }
    if (hero.acc !== "none")    { drawItemIcon(ctx, hero.acc, bx, 89); bx += 30; }
    if (hero.flags.crestForest) { ctx.fillStyle = "#5ef59b"; ctx.beginPath(); ctx.arc(VW - 64, 89, 7, 0, TWO_PI); ctx.fill(); }
    if (hero.flags.crestSea)    { ctx.fillStyle = "#5ec4ff"; ctx.beginPath(); ctx.arc(VW - 40, 89, 7, 0, TWO_PI); ctx.fill(); }
  }

  if (state === "world" && !toast) {
    const hint = getNearbyHint();
    if (hint) {
      const hw = Math.max(220, measureUI(hint, 17) + 56);
      const bob = Math.sin(timeSec * 5) * 2;
      box(ctx, VW / 2 - hw / 2, VH - 84 + bob, hw, 42, { border: "#ffd76a" });
      text(ctx, hint, VW / 2, VH - 63 + bob, 17, "#ffe680", "center");
    }
  }
  if (transitionFlash > 0) {
    ctx.fillStyle = `rgba(255,250,235,${clamp(transitionFlash * 1.4, 0, 0.88).toFixed(3)})`;
    ctx.fillRect(0, 0, VW, VH);
  }
  if (state === "world") {
    renderToast();
    text(ctx, t("controls"), VW / 2, VH - 18, 13, "rgba(210,222,255,0.78)", "center");
  }
}

function renderToast() {
  if (!toast) return;
  const tw = clamp(measureUI(toast.text, 18) + 64, 280, VW - 120);
  const alpha = clamp(toast.t * 3, 0, 1);
  ctx.save(); ctx.globalAlpha = alpha;
  box(ctx, VW / 2 - tw / 2, VH - 88, tw, 46, { border: "#ffd76a" });
  text(ctx, toast.text, VW / 2, VH - 65, 18, "#ffe27a", "center", tw - 32);
  ctx.restore();
}

/* ---------------- Title Screen ---------------- */
function renderTitle() {
  const sky = ctx.createLinearGradient(0, 0, 0, VH);
  sky.addColorStop(0, "#0b1330"); sky.addColorStop(0.48, "#1b244d"); sky.addColorStop(0.78, "#3b1d2e"); sky.addColorStop(1, "#120a14");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);

  for (let i = 0; i < 42; i++) {
    const sx = hash2(i, 1) * VW, sy = hash2(i, 2) * VH * 0.52;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(timeSec * (1.2 + hash2(i, 3) * 2) + i));
    ctx.fillStyle = `rgba(230,240,255,${tw.toFixed(2)})`;
    ctx.fillRect(sx, sy, i % 3 === 0 ? 2.4 : 1.6, i % 3 === 0 ? 2.4 : 1.6);
  }
  ctx.fillStyle = "#161124";
  ctx.beginPath(); ctx.moveTo(0, VH); ctx.lineTo(0, 500); ctx.lineTo(190, 410); ctx.lineTo(360, 470);
  ctx.lineTo(540, 385); ctx.lineTo(640, 430); ctx.lineTo(790, 365); ctx.lineTo(980, 455); ctx.lineTo(1160, 395);
  ctx.lineTo(VW, 465); ctx.lineTo(VW, VH); ctx.closePath(); ctx.fill();

  const glow = ctx.createRadialGradient(VW / 2, 290, 30, VW / 2, 290, 340);
  glow.addColorStop(0, "rgba(255,120,40,0.34)"); glow.addColorStop(0.6, "rgba(200,50,25,0.12)"); glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, VW, VH);

  for (const p of worldParticles) {
    if (!p.screen) continue;
    ctx.save(); ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 0.85);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TWO_PI); ctx.fill(); ctx.restore();
  }
  drawDragonKing(ctx, VW / 2, 268, 2.05, false);

  ctx.save();
  ctx.font = "bold 66px " + UI_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255,125,30,0.75)"; ctx.shadowBlur = 24;
  const tg = ctx.createLinearGradient(0, 68, 0, 140);
  tg.addColorStop(0, "#fff4bd"); tg.addColorStop(0.5, "#ffd252"); tg.addColorStop(1, "#e87e24");
  ctx.fillStyle = tg; ctx.fillText(t("title"), VW / 2, 102);
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(70,22,6,0.85)"; ctx.strokeText(t("title"), VW / 2, 102);
  ctx.restore();

  ctx.strokeStyle = "rgba(255,215,112,0.55)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(VW / 2 - 210, 150); ctx.lineTo(VW / 2 + 210, 150); ctx.stroke();
  text(ctx, t("subtitle"), VW / 2, 174, 23, "#e4ecff", "center");

  const items = titleItems();
  titleCursor = clamp(titleCursor, 0, items.length - 1);
  const bw = 400, bh = 50, startY = items.length === 4 ? 360 : 386;
  items.forEach((it, i) => {
    const y = startY + i * 62, sel = titleCursor === i;
    box(ctx, VW / 2 - bw / 2, y - bh / 2, bw, bh, sel ? {
      top: "rgba(56,42,92,0.96)", bot: "rgba(26,22,56,0.96)", border: "#ffd76a", inner: "rgba(255,220,120,0.75)"
    } : null);
    text(ctx, it.label, VW / 2, y, 22, sel ? "#ffe27a" : "#e8eeff", "center");
    if (sel) text(ctx, "▶", VW / 2 - bw / 2 + 28 + Math.sin(timeSec * 7) * 3, y, 19, "#ffd76a", "center");
    addHit(VW / 2 - bw / 2, y - bh / 2, bw, bh, () => { titleCursor = i; it.fn(); }, () => { if (titleCursor !== i) { titleCursor = i; AudioSys.sfx("select"); } });
  });
  text(ctx, t("controls"), VW / 2, VH - 26, 14, "#9eb0da", "center");
}

/* ---------------- Dialog ---------------- */
function renderDialog() {
  renderWorld();
  box(ctx, 84, VH - 208, VW - 168, 162, { border: "#f0f4ff" });
  const nw = Math.max(150, measureUI(dialog.name, 19) + 48);
  box(ctx, 108, VH - 234, nw, 40, { border: "#ffd76a" });
  text(ctx, dialog.name, 108 + nw / 2, VH - 214, 19, "#ffd76a", "center");

  const fullLine = dialog.lines[dialog.idx] || "";
  const wrapped = wrapLines(fullLine, VW - 248, 22);
  let remaining = Math.floor(dialog.reveal);
  const startY = wrapped.length > 1 ? VH - 152 : VH - 134;
  wrapped.forEach((line, li) => {
    const part = line.slice(0, Math.max(0, remaining));
    remaining -= line.length + (fullLine.includes(" ") ? 1 : 0);
    if (part) text(ctx, part, 118, startY + li * 34, 22, "#ffffff");
  });
  text(ctx, (dialog.idx + 1) + " / " + dialog.lines.length, 118, VH - 70, 14, "#8fa2cc");
  if (dialog.reveal >= fullLine.length) {
    text(ctx, "A ▼", VW - 118, VH - 70 + Math.sin(timeSec * 7) * 3, 18, "#ffd76a", "right");
  }
}

/* ---------------- Dual Shop UI ---------------- */
function renderShop() {
  renderWorld();
  const shop = SHOPS[shopState.id];
  const list = shop.items;
  const rowH = 58;
  const bh = 148 + list.length * rowH;
  const bx = VW / 2 - 380, by = Math.max(46, Math.floor((VH - bh) / 2) - 10), bw = 760;
  box(ctx, bx, by, bw, bh, { border: "#ffd76a" });
  text(ctx, t(shop.titleKey), VW / 2, by + 34, 25, "#ffd76a", "center");
  text(ctx, t("goldLabel") + ": " + hero.gold + " " + t("gold"), VW / 2, by + 68, 18, "#ffe596", "center");

  list.forEach((it, i) => {
    const ry = by + 98 + i * rowH;
    const sel = shopState.cursor === i;
    const isEquip = it.kind === "equip";
    const isEquipped = isEquip && hero[it.slot] === it.id;
    const isOwned = isEquip && (hero.ownedEquip[it.id] || isEquipped);
    const canAfford = hero.gold >= it.price && !isOwned;

    if (sel) {
      ctx.fillStyle = "rgba(255,215,106,0.14)"; roundRect(ctx, bx + 24, ry - 6, bw - 48, 50, 8); ctx.fill();
      ctx.strokeStyle = "rgba(255,215,106,0.6)"; ctx.lineWidth = 1.4; ctx.stroke();
    }
    if (sel) text(ctx, "▶", bx + 38, ry + 18, 18, "#ffd76a");
    drawItemIcon(ctx, it.id, bx + 74, ry + 18);

    const desc = isEquip ? t(EQUIP[it.slot][it.id].descKey) : t(ITEMS[it.id].descKey);
    text(ctx, t(it.id), bx + 102, ry + 10, 19, isOwned ? "#8e9bb8" : sel ? "#ffe27a" : "#fff");
    text(ctx, desc, bx + 102, ry + 32, 13, "#a6b8e0", "left", 420);

    if (!isEquip) {
      text(ctx, fmt(t("ownedCount"), hero.items[it.id] || 0), bx + bw - 165, ry + 18, 14, "#a6b8e0", "right");
      text(ctx, fmt(t("price"), it.price), bx + bw - 44, ry + 18, 18, canAfford ? "#ffd76a" : "#ff7b7b", "right");
    } else if (isOwned) {
      text(ctx, isEquipped ? t("soldOut") : t("ownedTag"), bx + bw - 44, ry + 18, 16, "#6be68a", "right");
    } else {
      text(ctx, fmt(t("price"), it.price), bx + bw - 44, ry + 18, 18, canAfford ? "#ffd76a" : "#ff7b7b", "right");
    }
    addHit(bx + 24, ry - 6, bw - 48, 50, () => { shopState.cursor = i; purchaseShopIndex(i); }, () => { if (shopState.cursor !== i) { shopState.cursor = i; AudioSys.sfx("select"); } });
  });

  text(ctx, "A: " + t("buy") + "     B: " + t("leave"), VW / 2, by + bh - 24, 15, "#b9c9f0", "center");
  addHit(VW / 2 - 90, by + bh - 40, 180, 32, () => { state = "world"; shopState = null; AudioSys.sfx("cancel"); });
  renderToast();
}

/* ---------------- Pause Menu + Quest Log ---------------- */
function renderMenu() {
  renderWorld();
  const opts = [
    t("status"), t("items"), t("magicMenu"), t("questMenu"),
    t("sound") + ": " + (AudioSys.enabled ? t("soundOn") : t("soundOff")),
    t("language") + ": " + t("langName"),
    t("toTitle")
  ];
  const mx = menuState.panel ? 110 : VW / 2 - 210;
  const my = 90, mw = 400, mh = 490;
  box(ctx, mx, my, mw, mh, { border: menuState.panel ? "#8ea4d6" : "#ffd76a" });
  text(ctx, t("menu"), mx + mw / 2, my + 36, 24, "#ffd76a", "center");

  opts.forEach((s, i) => {
    const y = my + 86 + i * 54, sel = menuState.cursor === i && !menuState.panel;
    if (sel) { ctx.fillStyle = "rgba(255,215,106,0.14)"; roundRect(ctx, mx + 22, y - 20, mw - 44, 40, 8); ctx.fill(); }
    text(ctx, s, mx + mw / 2, y, 20, sel ? "#ffe27a" : "#e8eeff", "center");
    if (menuState.cursor === i) text(ctx, "▶", mx + 40, y, 17, sel ? "#ffd76a" : "#7e90bd", "center");
    addHit(mx + 22, y - 20, mw - 44, 40, () => { menuState.cursor = i; triggerMenuOption(i); }, () => { if (!menuState.panel && menuState.cursor !== i) { menuState.cursor = i; AudioSys.sfx("select"); } });
  });

  const px = mx + mw + 24, py = 90, pw = 620;
  if (menuState.panel === "status") {
    box(ctx, px, py, pw, 490, { border: "#ffd76a" });
    text(ctx, t("status") + " — " + t("heroName"), px + 28, py + 36, 22, "#ffd76a");
    const rows = [
      [t("lv"), String(hero.lv)],
      [t("hp"), hero.hp + " / " + effMaxHp()],
      [t("mp"), hero.mp + " / " + effMaxMp()],
      [t("atk"), String(effAtk())],
      [t("def"), String(effDef())],
      [t("exp"), hero.exp + " / " + needExp(hero.lv)],
      [t("goldLabel"), hero.gold + " " + t("gold")]
    ];
    rows.forEach(([k, v], i) => {
      text(ctx, k, px + 32, py + 84 + i * 32, 18, "#a6b8e0");
      text(ctx, v, px + 265, py + 84 + i * 32, 18, "#ffffff", "right");
    });
    text(ctx, t("equip"), px + 305, py + 84, 18, "#ffd76a");
    text(ctx, t("weaponSlot") + ": " + (hero.weapon === "none" ? t("none") : t(hero.weapon)), px + 305, py + 116, 15, hero.weapon === "none" ? "#7c8bb0" : "#ffbc6b", "left", 295);
    text(ctx, t("armorSlot") + ": " + (hero.armor === "none" ? t("none") : t(hero.armor)), px + 305, py + 144, 15, hero.armor === "none" ? "#7c8bb0" : "#9cd0ff", "left", 295);
    text(ctx, t("accSlot") + ": " + (hero.acc === "none" ? t("none") : t(hero.acc)), px + 305, py + 172, 15, hero.acc === "none" ? "#7c8bb0" : "#80ffb8", "left", 295);

    text(ctx, t("spells"), px + 305, py + 220, 18, "#ffd76a");
    availableMagic().forEach((k, i) => {
      text(ctx, "• " + t(k) + " (MP " + MAGIC[k].cost + ")", px + 305, py + 250 + i * 26, 15, "#b8f0ff");
    });
    text(ctx, "B: " + t("back"), px + pw / 2, py + 460, 15, "#9eb0da", "center");
    addHit(px + pw / 2 - 80, py + 444, 160, 32, () => { menuState.panel = null; AudioSys.sfx("cancel"); });
  } else if (menuState.panel === "items") {
    const keys = Object.keys(ITEMS);
    box(ctx, px, py, pw, 490, { border: "#ffd76a" });
    text(ctx, t("items"), px + 28, py + 36, 22, "#ffd76a");
    keys.forEach((k, i) => {
      const ry = py + 84 + i * 52, sel = menuState.subCursor === i;
      const cnt = hero.items[k] || 0;
      const usable = cnt > 0 && !ITEMS[k].battleOnly;
      if (sel) { ctx.fillStyle = "rgba(255,215,106,0.14)"; roundRect(ctx, px + 20, ry - 18, pw - 40, 44, 8); ctx.fill(); }
      if (sel) text(ctx, "▶", px + 34, ry + 4, 16, "#ffd76a");
      drawItemIcon(ctx, k, px + 66, ry + 4);
      text(ctx, t(k), px + 92, ry - 4, 18, usable ? (sel ? "#ffe27a" : "#fff") : "#7a86a3");
      text(ctx, t(ITEMS[k].descKey), px + 92, ry + 16, 13, "#9eb0da", "left", 390);
      text(ctx, "×" + cnt, px + pw - 34, ry + 4, 18, cnt > 0 ? "#ffd76a" : "#7a86a3", "right");
      addHit(px + 20, ry - 18, pw - 40, 44, () => { menuState.subCursor = i; useItemField(k); }, () => { menuState.subCursor = i; });
    });
    text(ctx, "A: " + t("use") + "     B: " + t("back"), px + pw / 2, py + 462, 15, "#9eb0da", "center");
    addHit(px + pw / 2, py + 446, 130, 32, () => { menuState.panel = null; AudioSys.sfx("cancel"); });
  } else if (menuState.panel === "magic") {
    const keys = availableMagic();
    box(ctx, px, py, pw, 490, { border: "#ffd76a" });
    text(ctx, t("magicMenu"), px + 28, py + 36, 22, "#ffd76a");
    keys.forEach((k, i) => {
      const ry = py + 88 + i * 58, sel = menuState.subCursor === i;
      const usable = MAGIC[k].field && hero.mp >= MAGIC[k].cost;
      if (sel) { ctx.fillStyle = "rgba(255,215,106,0.14)"; roundRect(ctx, px + 20, ry - 18, pw - 40, 48, 8); ctx.fill(); }
      if (sel) text(ctx, "▶", px + 34, ry + 4, 16, "#ffd76a");
      text(ctx, t(k), px + 64, ry - 4, 18, usable ? (sel ? "#ffe27a" : "#fff") : "#7a86a3");
      text(ctx, t(MAGIC[k].descKey), px + 64, ry + 16, 13, "#9eb0da", "left", 420);
      text(ctx, "MP " + MAGIC[k].cost, px + pw - 34, ry + 4, 17, usable ? "#6ed4ff" : "#7a86a3", "right");
      addHit(px + 20, ry - 18, pw - 40, 48, () => { menuState.subCursor = i; castFieldMagic(k); }, () => { menuState.subCursor = i; });
    });
    text(ctx, "A: " + t("cast") + "     B: " + t("back"), px + pw / 2, py + 462, 15, "#9eb0da", "center");
    addHit(px + pw / 2, py + 446, 130, 32, () => { menuState.panel = null; AudioSys.sfx("cancel"); });
  } else if (menuState.panel === "quest") {
    box(ctx, px, py, pw, 490, { border: "#ffd76a" });
    text(ctx, t("questMenu"), px + 28, py + 36, 22, "#ffd76a");
    text(ctx, t("questMainTitle"), px + 32, py + 76, 16, "#9eb8eb");
    const objLines = wrapLines(currentMainObjective(), pw - 72, 18);
    objLines.forEach((l, li) => text(ctx, l, px + 36, py + 106 + li * 26, 18, "#ffe27a"));

    // Crest status pills
    const cy = py + 170;
    const fCol = hero.flags.crestForest ? "#5ef59b" : "#5a6680";
    const sCol = hero.flags.crestSea ? "#5ec4ff" : "#5a6680";
    text(ctx, (hero.flags.crestForest ? "★ " : "☆ ") + t("crestForest"), px + 36, cy, 17, fCol);
    text(ctx, (hero.flags.crestSea ? "★ " : "☆ ") + t("crestSea"), px + 300, cy, 17, sCol);

    // Side Quests list
    text(ctx, t("questSideTitle"), px + 32, py + 218, 16, "#9eb8eb");
    const sides = [
      [t("sideSmith"), !!hero.flags.smithDone],
      [t("sideFairy"), !!hero.flags.fairyReward],
      [t("sidePort"),  !!hero.flags.captainReward],
      [t("sideVault"), !!hero.flags.defeated.darkknight]
    ];
    sides.forEach(([label, done], i) => {
      const sy = py + 252 + i * 36;
      text(ctx, "• " + label, px + 36, sy, 16, done ? "#9eb8a8" : "#ffffff", "left", 440);
      text(ctx, done ? t("doneTag") : t("todoTag"), px + pw - 36, sy, 15, done ? "#5ef59b" : "#ffd76a", "right");
    });

    text(ctx, fmt(t("chestsFound"), countOpenedChests(), CHESTS.length), px + 36, py + 412, 16, "#c6d6ff");
    text(ctx, fmt(t("monstersSlain"), hero.kills || 0), px + 320, py + 412, 16, "#c6d6ff");
    text(ctx, "B: " + t("back"), px + pw / 2, py + 462, 15, "#9eb0da", "center");
    addHit(px + pw / 2 - 80, py + 446, 160, 32, () => { menuState.panel = null; AudioSys.sfx("cancel"); });
  }
  if (!menuState.panel) {
    text(ctx, "B: " + t("back"), mx + mw / 2, my + mh - 20, 14, "#9eb0da", "center");
    addHit(mx + mw / 2 - 70, my + mh - 36, 140, 30, () => { state = "world"; menuState = null; AudioSys.sfx("cancel"); });
  }
  renderToast();
}

/* ---------------- Battle Screen Render ---------------- */
function renderBattle() {
  const b = battle;
  ctx.save();
  if (screenShake > 0) {
    const mag = screenShake * 28;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  renderBattleBackground(b);

  if (b.boss && b.enemies[0]) {
    const boss = b.enemies[0];
    box(ctx, VW / 2 - 270, 20, 540, 64, { border: boss.charging ? "#ffe066" : "#ff8c42" });
    text(ctx, t("enemy." + boss.id), VW / 2, 40, 20, "#ffd76a", "center");
    bar(ctx, VW / 2 - 240, 56, 480, 14, boss.hp / boss.maxhp, "#e84338");
  }

  const alive = aliveEnemies();
  const targetedEnemy = b.phase === "target" ? alive[b.targetCursor] : null;
  const n = b.enemies.length;

  b.enemies.forEach((e, i) => {
    if (e.hp <= 0 && e.deadFade <= 0) return;
    const pos = enemySlotPos(i, n);
    const lungeY = e.lunge > 0 ? Math.sin((e.lunge / 0.25) * Math.PI) * 28 : 0;
    const hitX = e.hitFlash > 0 ? Math.sin(e.hitFlash * 55) * 9 : 0;
    const scale = e.id === "dragonking" ? 1.38 : b.boss ? 1.68 : 1.58;

    ctx.save();
    if (e.hp <= 0) ctx.globalAlpha = e.deadFade;
    if (targetedEnemy === e) {
      const g = ctx.createRadialGradient(pos.x, pos.y - 30, 10, pos.x, pos.y - 30, 95);
      g.addColorStop(0, "rgba(255,215,106,0.34)"); g.addColorStop(1, "rgba(255,215,106,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pos.x, pos.y - 30, 95, 0, TWO_PI); ctx.fill();
      const arrowY = pos.y - 122 + Math.sin(timeSec * 8) * 6;
      ctx.fillStyle = "#ffd76a";
      ctx.beginPath(); ctx.moveTo(pos.x - 14, arrowY - 14); ctx.lineTo(pos.x + 14, arrowY - 14); ctx.lineTo(pos.x, arrowY + 4); ctx.closePath(); ctx.fill();
    }
    drawEnemy(ctx, e.id, pos.x + hitX, pos.y + lungeY, scale, i, { charging: e.charging });
    if (e.hitFlash > 0.16 && e.hp > 0) {
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath(); ctx.arc(pos.x + hitX, pos.y - 30 + lungeY, b.boss ? 68 : 44, 0, TWO_PI); ctx.fill();
    }
    if (!b.boss && e.hp > 0) {
      const barW = 132;
      box(ctx, pos.x - barW / 2 - 10, pos.y + 22, barW + 20, 44, targetedEnemy === e ? { border: "#ffd76a" } : null);
      text(ctx, enemyDisplayName(e), pos.x, pos.y + 37, 15, targetedEnemy === e ? "#ffe27a" : "#fff", "center", barW + 10);
      bar(ctx, pos.x - barW / 2, pos.y + 50, barW, 8, e.hp / e.maxhp, hpColor(e.hp / e.maxhp));
    }
    ctx.restore();

    if (b.phase === "target" && e.hp > 0) {
      const aIdx = alive.indexOf(e);
      addHit(pos.x - 85, pos.y - 110, 170, 175, () => {
        b.targetCursor = aIdx;
        if (b.targetAction.type === "attack") doAttack(i); else applyDamageMagic(b.targetAction.key, i);
      }, () => { if (b.targetCursor !== aIdx) { b.targetCursor = aIdx; AudioSys.sfx("select"); } });
    }
  });

  renderBattleVFX();
  if (b.fxHero > 0) { ctx.fillStyle = `rgba(255,48,48,${clamp(b.fxHero * 1.1, 0, 0.45).toFixed(3)})`; ctx.fillRect(0, 0, VW, VH); }
  if (b.introFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${clamp(b.introFlash * 1.8, 0, 0.9).toFixed(3)})`; ctx.fillRect(0, 0, VW, VH); }
  ctx.restore();

  // Hero Status Panel
  const mhp = effMaxHp(), mmp = effMaxMp();
  box(ctx, 26, VH - 178, 286, 152, b.barrierTurns > 0 ? { border: "#7be8ff" } : b.defending ? { border: "#ffd76a" } : null);
  text(ctx, t("heroName") + "  " + t("lv") + "." + hero.lv, 46, VH - 148, 19, "#ffd76a");
  let badgeX = 290;
  if (hero.poison) {
    ctx.fillStyle = "#9c32d9"; roundRect(ctx, badgeX - 44, VH - 158, 44, 20, 5); ctx.fill();
    text(ctx, t("poisoned"), badgeX - 22, VH - 148, 11, "#fff", "center"); badgeX -= 50;
  }
  if (b.barrierTurns > 0) { text(ctx, "✦" + b.barrierTurns, badgeX, VH - 148, 15, "#7be8ff", "right"); badgeX -= 32; }
  if (b.defending)        { text(ctx, "🛡", badgeX, VH - 148, 17, "#ffd76a", "right"); }

  text(ctx, t("hp"), 46, VH - 114, 16, "#b6e3ff");
  text(ctx, hero.hp + "/" + mhp, 290, VH - 114, 16, "#fff", "right");
  bar(ctx, 46, VH - 96, 244, 15, hero.hp / mhp, hpColor(hero.hp / mhp));
  text(ctx, t("mp"), 46, VH - 66, 16, "#b6e3ff");
  text(ctx, hero.mp + "/" + mmp, 290, VH - 66, 16, "#fff", "right");
  bar(ctx, 46, VH - 48, 244, 15, hero.mp / mmp, "#48b9ff");

  // Battle Log
  box(ctx, 326, VH - 178, 576, 152);
  const shownLogs = b.log.slice(-4);
  shownLogs.forEach((m, i) => {
    const isLatest = i === shownLogs.length - 1;
    text(ctx, m, 348, VH - 148 + i * 31, isLatest ? 18 : 16, isLatest ? "#ffffff" : "#9eb2db", "left", 534);
  });

  // Command / Submenu Panels
  if (b.phase === "cmd") {
    const cmds = [t("attack"), t("magic"), t("item"), t("defend"), t("run")];
    box(ctx, 916, VH - 216, 338, 190, { border: "#ffd76a" });
    cmds.forEach((s, i) => {
      const y = VH - 186 + i * 33, sel = b.cursor === i;
      if (sel) { ctx.fillStyle = "rgba(255,215,106,0.16)"; roundRect(ctx, 932, y - 14, 306, 28, 6); ctx.fill(); }
      text(ctx, s, 966, y, 20, sel ? "#ffe27a" : "#ffffff");
      if (sel) text(ctx, "▶", 942, y, 17, "#ffd76a");
      addHit(932, y - 14, 306, 28, () => { b.cursor = i; executeBattleCmd(i); }, () => { if (b.cursor !== i) { b.cursor = i; AudioSys.sfx("select"); } });
    });
  } else if (b.phase === "magic") {
    const list = availableMagic();
    const rowH = 38, h = 92 + list.length * rowH;
    box(ctx, 916, VH - 26 - h, 338, h, { border: "#7be8ff" });
    text(ctx, t("magic"), 942, VH - 26 - h + 26, 19, "#7be8ff");
    list.forEach((s, i) => {
      const y = VH - 26 - h + 62 + i * rowH, sel = b.magicCursor === i, ok = hero.mp >= MAGIC[s].cost;
      if (sel) { ctx.fillStyle = "rgba(123,232,255,0.14)"; roundRect(ctx, 932, y - 15, 306, 34, 6); ctx.fill(); }
      text(ctx, t(s), 964, y - 3, 17, ok ? (sel ? "#ffe27a" : "#fff") : "#7a86a3");
      text(ctx, "MP " + MAGIC[s].cost, 1224, y - 3, 15, ok ? "#6ed4ff" : "#ff7b7b", "right");
      text(ctx, t(MAGIC[s].descKey), 964, y + 12, 11, "#9bb0d9", "left", 252);
      if (sel) text(ctx, "▶", 940, y, 15, "#ffd76a");
      addHit(932, y - 15, 306, 34, () => { b.magicCursor = i; doMagic(s); }, () => { if (b.magicCursor !== i) { b.magicCursor = i; AudioSys.sfx("select"); } });
    });
    text(ctx, "B: " + t("back"), 1085, VH - 44, 14, "#9eb0da", "center");
    addHit(1015, VH - 58, 140, 28, () => { b.phase = "cmd"; AudioSys.sfx("cancel"); });
  } else if (b.phase === "item") {
    const list = Object.keys(ITEMS).filter(k => (hero.items[k] || 0) > 0);
    const rowH = 38, h = 92 + list.length * rowH;
    box(ctx, 916, VH - 26 - h, 338, h, { border: "#5ef59b" });
    text(ctx, t("item"), 942, VH - 26 - h + 26, 19, "#5ef59b");
    list.forEach((s, i) => {
      const y = VH - 26 - h + 62 + i * rowH, sel = b.itemCursor === i;
      if (sel) { ctx.fillStyle = "rgba(94,245,155,0.14)"; roundRect(ctx, 932, y - 15, 306, 34, 6); ctx.fill(); }
      text(ctx, t(s), 964, y - 3, 17, sel ? "#ffe27a" : "#fff");
      text(ctx, "×" + hero.items[s], 1224, y - 3, 16, "#ffd76a", "right");
      text(ctx, t(ITEMS[s].descKey), 964, y + 12, 11, "#9bb0d9", "left", 252);
      if (sel) text(ctx, "▶", 940, y, 15, "#ffd76a");
      addHit(932, y - 15, 306, 34, () => { b.itemCursor = i; useItemBattle(s); }, () => { if (b.itemCursor !== i) { b.itemCursor = i; AudioSys.sfx("select"); } });
    });
    text(ctx, "B: " + t("back"), 1085, VH - 44, 14, "#9eb0da", "center");
    addHit(1015, VH - 58, 140, 28, () => { b.phase = "cmd"; AudioSys.sfx("cancel"); });
  } else if (b.phase === "target") {
    const h = 94 + alive.length * 36;
    box(ctx, 916, VH - 26 - h, 338, h, { border: "#ffd76a" });
    text(ctx, t("target"), 942, VH - 26 - h + 28, 19, "#ffd76a");
    alive.forEach((e, i) => {
      const y = VH - 26 - h + 62 + i * 36, sel = b.targetCursor === i;
      if (sel) { ctx.fillStyle = "rgba(255,215,106,0.16)"; roundRect(ctx, 932, y - 14, 306, 30, 6); ctx.fill(); }
      text(ctx, enemyDisplayName(e), 964, y, 18, sel ? "#ffe27a" : "#fff");
      if (sel) text(ctx, "▶", 940, y, 16, "#ffd76a");
      addHit(932, y - 14, 306, 30, () => {
        b.targetCursor = i;
        const idx = battle.enemies.indexOf(e);
        if (b.targetAction.type === "attack") doAttack(idx); else applyDamageMagic(b.targetAction.key, idx);
      }, () => { if (b.targetCursor !== i) { b.targetCursor = i; AudioSys.sfx("select"); } });
    });
    text(ctx, "B: " + t("back"), 1085, VH - 46, 14, "#9eb0da", "center");
    addHit(1015, VH - 60, 140, 28, () => { b.phase = b.targetAction.type === "magic" ? "magic" : "cmd"; AudioSys.sfx("cancel"); });
  }

  // Victory Summary Overlay
  if (b.phase === "victory" && b.summary) {
    const s = b.summary;
    let lines = 1 + (s.keyItemKey ? 1 : 0) + (s.dropId ? 1 : 0) + (s.leveled ? 2 : 0) + (s.newSpells.length ? 1 : 0);
    const sh = 148 + lines * 32, sy = Math.floor((VH - 150 - sh) / 2);
    box(ctx, VW / 2 - 330, sy, 660, sh, { border: "#ffd76a" });
    text(ctx, t("victoryWin"), VW / 2, sy + 38, 32, "#ffd76a", "center");
    let ny = sy + 86;
    text(ctx, fmt(t("gotExp"), s.exp) + "    " + fmt(t("gotGold"), s.gold), VW / 2, ny, 20, "#fff", "center"); ny += 34;
    if (s.keyItemKey) { text(ctx, fmt(t("crestGot"), t(s.keyItemKey)), VW / 2, ny, 20, "#7be8ff", "center"); ny += 34; }
    if (s.dropId) { text(ctx, fmt(t("gotItem"), t(s.dropId)), VW / 2, ny, 19, "#5ef59b", "center"); ny += 32; }
    if (s.leveled) {
      text(ctx, fmt(t("levelUp"), s.newLv), VW / 2, ny, 23, "#ffe066", "center"); ny += 32;
      text(ctx, fmt(t("levelUpStat"), s.hpGain, s.mpGain, s.atkGain, s.defGain), VW / 2, ny, 16, "#b6e3ff", "center"); ny += 30;
      if (s.newSpells.length) { text(ctx, fmt(t("learnedSpell"), s.newSpells.map(k => t(k)).join(" / ")), VW / 2, ny, 18, "#9ef0ff", "center"); }
    }
    ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(timeSec * 5);
    text(ctx, t("pressA"), VW / 2, sy + sh - 26, 16, "#ffd76a", "center");
    ctx.restore();
  }
}

/* ---------------- Ending / Game Over ---------------- */
function renderEnd() {
  const win = state === "victory";
  const gr = ctx.createLinearGradient(0, 0, 0, VH);
  if (win) { gr.addColorStop(0, "#1d2d5e"); gr.addColorStop(0.55, "#5c344a"); gr.addColorStop(1, "#1e1218"); }
  else     { gr.addColorStop(0, "#1c090c"); gr.addColorStop(1, "#080406"); }
  ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);

  if (win) {
    const sun = ctx.createRadialGradient(VW / 2, VH * 0.45, 20, VW / 2, VH * 0.45, 360);
    sun.addColorStop(0, "rgba(255,210,110,0.32)"); sun.addColorStop(1, "rgba(255,140,60,0)");
    ctx.fillStyle = sun; ctx.fillRect(0, 0, VW, VH);
    for (const p of worldParticles) {
      if (!p.screen) continue;
      ctx.save(); ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 0.85);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TWO_PI); ctx.fill(); ctx.restore();
    }
  }
  box(ctx, VW / 2 - 440, VH / 2 - 175, 880, 350, { border: win ? "#ffd76a" : "#ff6b6b" });
  text(ctx, win ? t("victoryWin") : t("gameOver"), VW / 2, VH / 2 - 96, 58, win ? "#ffd76a" : "#ff6e6e", "center");
  text(ctx, win ? t("victoryMsg") : t("gameoverMsg"), VW / 2, VH / 2 - 16, 22, "#e8eeff", "center", 820);
  if (win && hero) {
    text(ctx, fmt(t("statsSummary"), hero.lv, hero.kills || 0, countOpenedChests(), CHESTS.length, hero.gold), VW / 2, VH / 2 + 44, 18, "#ffe27a", "center");
  }
  ctx.save(); ctx.globalAlpha = 0.65 + 0.35 * Math.sin(timeSec * 5);
  text(ctx, t("pressA"), VW / 2, VH / 2 + 120, 18, "#b8c9f0", "center");
  ctx.restore();
}

function render() {
  clearHits();
  ctx.clearRect(0, 0, VW, VH);
  switch (state) {
    case "title": renderTitle(); break;
    case "world": renderWorld(); break;
    case "dialog": renderDialog(); break;
    case "shop": renderShop(); break;
    case "menu": renderMenu(); break;
    case "battle": renderBattle(); break;
    case "gameover": case "victory": renderEnd(); break;
  }
}

/* ============================================================
   Main Loop, Resize & Initialization
   ============================================================ */
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts; update(dt); render();
  requestAnimationFrame(loop);
}
function fit() {
  const w = window.innerWidth, h = window.innerHeight;
  const s = Math.min(w / VW, h / VH);
  canvas.style.width = Math.floor(VW * s) + "px";
  canvas.style.height = Math.floor(VH * s) + "px";
  document.getElementById("rotate").style.display = (h > w * 1.05 && !rotateDismissed) ? "flex" : "none";
}
function updateRotateText() {
  document.getElementById("rot-title").textContent = t("rotateTitle");
  document.getElementById("rot-body").textContent = t("rotateBody");
  document.getElementById("rot-dismiss").textContent = t("rotateDismiss");
}
function init() {
  canvas = document.getElementById("game");
  ctx = canvas.getContext("2d");
  loadSettings();
  if (!readStorage(SET_KEY)) {
    const nl = (navigator.language || "ja").toLowerCase();
    lang = nl.startsWith("en") ? "en" : nl.startsWith("zh") ? "zh" : "ja";
    saveSettings();
  }
  AudioSys.init();
  Input.wire();
  document.getElementById("rot-dismiss").addEventListener("click", () => {
    rotateDismissed = true; document.getElementById("rotate").style.display = "none";
  });
  updatePageLang();
  const isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
  if (!isTouch) {
    document.getElementById("dpad").style.display = "none";
    document.getElementById("abtns").style.display = "none";
  }
  window.addEventListener("resize", fit);
  fit();
  state = "title";
  syncMusic();
  requestAnimationFrame(loop);
}
window.addEventListener("load", init);

/* ---------------- Debug / Automation Hook ---------------- */
window.__EQ = {
  get state() { return state; },
  get hero() { return hero; },
  get lang() { return lang; },
  get battleState() { return battle; },
  get audio() { return AudioSys; },
  newGame() { resetSessionState(); hero = defaultHero(); state = "world"; saveGame(); syncMusic(); },
  press(k) { AudioSys.unlock(); Input.pressed[k] = true; },
  battle(id) { startBattle([id], !!(ENEMIES[id] && ENEMIES[id].boss)); },
  warp(m, x, y) { if (hero && MAPS[m]) { hero.map = m; hero.x = x; hero.y = y; syncMusic(); } },
  save() { saveGame(); },
  setLang(l) { if (I18N[l]) { lang = l; saveSettings(); updatePageLang(); } },
  sound(on) { AudioSys.setEnabled(on); },
  get saveData() { return readStorage(SAVE_KEY); }
};
