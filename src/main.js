import { TILE, VIEW_W, VIEW_H, overlap, charAt, clamp, isFloor } from './world.js';
import { Input } from './input.js';
import { buildLevel, buildBossRoom, hasBoss, LEVELS } from './levels.js';
import { Player } from './player.js';
import { Enemy } from './enemies.js';
import { Boss, GroundBoss } from './boss.js?v=1';
import { POWERS, randomPower, firePower } from './powers.js';
import { drawWorld } from './render.js?v=1';
import { unlockAudio, playSfx, playMusic } from './audio.js?v=6';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const input = new Input();

const ui = {
  hud: document.getElementById('hud'),
  hearts: document.getElementById('hearts'),
  livesCount: document.getElementById('livesCount'),
  fishCount: document.getElementById('fishCount'),
  powerIcon: document.getElementById('powerIcon'),
  powerName: document.getElementById('powerName'),
  cooldownBar: document.getElementById('cooldownBar'),
  levelName: document.getElementById('levelName'),
  banner: document.getElementById('banner'),
  deviceScreen: document.getElementById('deviceScreen'),
  titleScreen: document.getElementById('titleScreen'),
  introScreen: document.getElementById('introScreen'),
  introCrawl: document.getElementById('introCrawl'),
  powerScreen: document.getElementById('powerScreen'),
  clearScreen: document.getElementById('clearScreen'),
  clearTitle: document.getElementById('clearTitle'),
  clearStats: document.getElementById('clearStats'),
  overScreen: document.getElementById('overScreen'),
  overStats: document.getElementById('overStats'),
  winScreen: document.getElementById('winScreen'),
  winStats: document.getElementById('winStats'),
  pauseScreen: document.getElementById('pauseScreen'),
  keepBtn: document.getElementById('keepBtn'),
  swapBtn: document.getElementById('swapBtn'),
  keepIcon: document.getElementById('keepIcon'),
  keepName: document.getElementById('keepName'),
  keepBlurb: document.getElementById('keepBlurb'),
  swapIcon: document.getElementById('swapIcon'),
  swapName: document.getElementById('swapName'),
  swapBlurb: document.getElementById('swapBlurb'),
};

const game = {
  state: 'title',
  deviceChosen: false,
  levelIndex: 0,
  level: null,
  player: null,
  enemies: [],
  pickups: [],
  projectiles: [],
  particles: [],
  boss: null,
  cheeses: [],
  waves: [],
  camX: 0,
  time: 0,
  fish: 0,
  hearts: 5,
  maxHearts: 5,
  lives: 5,
  maxLives: 5,
  power: 'claw',
  pendingPower: null,
  powerPick: 1,
  shake: 0,
  fishAtLevelStart: 0,
};

let bannerTimer = 0;

/* ------------------------------------------------------------------ */
/* Setup                                                              */
/* ------------------------------------------------------------------ */

/** The boss that follows a room: the kitchen's angel hovers, the living
 *  room's organist stays planted on the floor. */
function makeBoss(index, level) {
  if (index === 1) return new GroundBoss((level.width * TILE) / 2 - 16, 12 * TILE);
  return new Boss((level.width * TILE) / 2 - 15, 52);
}

/** The state a room (or its boss arena) needs; an arena has no mice or pickups. */
function setupLevel(index, boss = false) {
  const level = boss ? buildBossRoom(index) : buildLevel(index);
  game.levelIndex = index;
  game.level = level;
  game.enemies = level.enemies.map((data) => new Enemy(data));
  game.pickups = level.pickups.map((data) => ({
    type: data.type,
    kind: data.type === 'power' ? (data.kind === 'random' ? randomPower(game.power) : data.kind) : null,
    x: data.x + 1,
    y: data.y + 1,
    w: 14,
    h: 14,
    taken: false,
  }));
  game.projectiles = [];
  game.particles = [];
  game.cheeses = [];
  game.waves = [];
  game.boss = boss ? makeBoss(index, level) : null;
  game.player = new Player(level.spawn.x, level.spawn.y);
  game.camX = clamp(level.spawn.x - VIEW_W * 0.42, 0, level.width * TILE - VIEW_W);
  game.time = 0;
  game.shake = 0;
  game.fishAtLevelStart = game.fish;
  ui.levelName.textContent = level.name;
  updateHud();
}

// Every room has its own tune. Rooms without one yet keep the kitchen's,
// so the music always says where you are.
const ROOM_MUSIC = ['kitchen', 'living'];

function roomMusic(index) {
  return ROOM_MUSIC[index] || 'kitchen';
}

// Each boss room has its own fight tune, so a fight never sounds like its room.
const BOSS_TUNES = ['boss', 'hearth'];

function bossMusic(index) {
  return BOSS_TUNES[index] || 'boss';
}

/** Load a room or its boss arena and start play in it, with its own tune. */
function enterLevel(index, boss = false) {
  setupLevel(index, boss);
  // Each tune has its own channel, so this replaces the room loop rather
  // than letting it play on over the boss fight.
  playMusic(boss ? bossMusic(index) : roomMusic(index));
  hideOverlays();
  game.state = 'playing';
  showBanner(game.level.name, game.level.subtitle);
  canvas.focus();
}

function startRun() {
  game.fish = 0;
  game.hearts = game.maxHearts;
  game.lives = game.maxLives;
  game.power = 'claw';
  ui.hud.classList.remove('hidden');
  enterLevel(0);
}

/** Out of lives: the run goes back to the start of the room you fell in,
 *  not all the way to the kitchen, with a full stock of lives again. */
function retryRun() {
  game.hearts = game.maxHearts;
  game.lives = game.maxLives;
  ui.hud.classList.remove('hidden');
  enterLevel(game.levelIndex);
}

/** The kitchen's angel mouse: one screen wide, no door, just the fight. */
function startBossFight() {
  enterLevel(game.levelIndex, true);
}

/** One tick of the boss: its attacks, their damage and the floor it sends. */
function updateBoss() {
  // A hit from anywhere that empties the boss bar must end the fight.
  if (game.boss.hp === 0) {
    finishBoss();
    return;
  }

  const spawned = game.boss.update(game.level, game.player.x + game.player.w / 2);
  if (spawned) {
    // The angel drops one cheese; the hearth mouse slams out two floor waves.
    for (const item of Array.isArray(spawned) ? spawned : [spawned]) {
      if (item.kind === 'wave') {
        game.waves.push(item);
        playSfx('slam');
        game.shake = 9;
      } else {
        game.cheeses.push(item);
        playSfx('drop');
      }
    }
  }

  const p = game.player;

  // It is solid: standing in its fur costs a heart, swing or no swing.
  if (overlap(p, game.boss)) {
    hurtPlayer(game.boss.x + game.boss.w / 2, false);
    if (game.state !== 'playing') return;
  }

  // The paw only bites while it is out, and it stays low to the boards.
  const paw = game.boss.hitbox;
  if (paw && overlap(p, paw)) {
    hurtPlayer(paw.x + paw.w / 2, false);
    if (game.state !== 'playing') return;
  }

  for (const ch of game.cheeses) {
    ch.vy = Math.min(ch.vy + 0.26, 6);
    ch.y += ch.vy;
    const col = Math.floor((ch.x + ch.w / 2) / TILE);
    const row = Math.floor((ch.y + ch.h - 1) / TILE);
    if (overlap(p, ch)) {
      ch.dead = true;
      playSfx('splat');
      hurtPlayer(ch.x + ch.w / 2, false);
    } else if (isFloor(game.level, col, row)) {
      ch.dead = true;
      playSfx('splat');
      burst(ch.x + ch.w / 2, ch.y + ch.h, 6, {
        color: '#ffd166',
        speed: 1.6,
        life: 20,
        grav: 0.06,
        size: 2,
      });
    }
    if (ch.y > game.level.height * TILE + 20) ch.dead = true;
  }
  game.cheeses = game.cheeses.filter((ch) => !ch.dead);

  const arenaW = game.level.width * TILE;
  for (const wv of game.waves) {
    wv.x += wv.vx;
    if (wv.x + wv.w < 0 || wv.x > arenaW) {
      wv.dead = true;
      burst(wv.x + wv.w / 2, wv.y + wv.h, 4, {
        color: '#ffb35c',
        speed: 1.2,
        life: 16,
        grav: 0.06,
      });
    } else if (overlap(p, wv)) {
      wv.dead = true;
      playSfx('flare');
      hurtPlayer(wv.x + wv.w / 2, false);
    }
  }
  game.waves = game.waves.filter((wv) => !wv.dead);
}

function finishBoss() {
  playSfx('bossDown');
  game.boss = null;
  game.cheeses = [];
  game.waves = [];
  burst(game.player.x + game.player.w / 2, game.player.y + 8, 30, {
    color: '#ffe9a8',
    speed: 3,
    life: 50,
    grav: 0.1,
    shape: 'star',
    size: 2,
  });
  clearLevel();
}

/** Start button: show the backstory crawl, then run once it ends or is skipped. */
function beginRun() {
  unlockAudio();
  playMusic('title');
  game.state = 'intro';
  hide(ui.titleScreen);
  show(ui.introScreen);
}

/** The title theme starts on the first gesture, since audio needs one. */
function wakeTitleMusic() {
  unlockAudio();
  playMusic('title');
}

function endIntro() {
  if (game.state !== 'intro') return;
  hide(ui.introScreen);
  startRun();
}

function advanceLevel() {
  if (game.levelIndex + 1 >= LEVELS.length) {
    winRun();
    return;
  }
  enterLevel(game.levelIndex + 1);
}

function clearLevel() {
  game.state = 'levelClear';
  game.hearts = Math.min(game.maxHearts, game.hearts + 1);
  game.player.vx = 0;
  const gained = game.fish - game.fishAtLevelStart;
  ui.clearTitle.textContent = game.level.name;
  ui.clearStats.innerHTML =
    `Fish collected here: <b>${gained}</b><br>` +
    `Fish in the run: <b>${game.fish}</b><br>` +
    `Power carried: <b>${POWERS[game.power].name}</b>`;
  for (let i = 0; i < 26; i++) {
    burst(game.player.x + 6, game.player.y, 1, {
      color: i % 2 ? '#ffd166' : '#7ef0d6',
      speed: 2.5,
      life: 60,
      grav: 0.12,
      shape: 'star',
      size: 2,
    });
  }
  show(ui.clearScreen);
  updateHud();
}

function winRun() {
  game.state = 'victory';
  ui.winStats.innerHTML =
    `Rooms cleared: <b>${LEVELS.length}</b><br>` +
    `Fish collected: <b>${game.fish}</b><br>` +
    `Power at the end: <b>${POWERS[game.power].name}</b>`;
  show(ui.winScreen);
}

function gameOver() {
  game.state = 'gameOver';
  ui.overStats.innerHTML =
    `Reached: <b>${game.level.name}</b><br>` +
    `Fish collected: <b>${game.fish}</b>`;
  show(ui.overScreen);
}

/* ------------------------------------------------------------------ */
/* Overlays                                                           */
/* ------------------------------------------------------------------ */

function show(el) {
  el.classList.remove('hidden');
}

function hide(el) {
  el.classList.add('hidden');
}

function hideOverlays() {
  for (const el of [ui.deviceScreen, ui.titleScreen, ui.powerScreen, ui.clearScreen, ui.overScreen, ui.winScreen, ui.pauseScreen]) {
    hide(el);
  }
}

function updateHud() {
  [...ui.hearts.children].forEach((el, i) => el.classList.toggle('off', i >= game.hearts));
  ui.livesCount.textContent = String(game.lives);
  ui.fishCount.textContent = String(game.fish);
  const power = POWERS[game.power];
  ui.powerIcon.textContent = power.icon;
  ui.powerIcon.style.color = power.color;
  ui.powerName.textContent = power.name;
}

function showBanner(title, subtitle) {
  ui.banner.innerHTML = '';
  const strong = document.createElement('strong');
  strong.textContent = title;
  const span = document.createElement('span');
  span.textContent = subtitle;
  ui.banner.append(strong, span);
  ui.banner.classList.remove('hidden', 'show');
  void ui.banner.offsetWidth;
  ui.banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => ui.banner.classList.add('hidden'), 2000);
}

function openPowerChoice(kind) {
  game.pendingPower = kind;
  game.state = 'powerChoice';
  const current = POWERS[game.power];
  const next = POWERS[kind];
  ui.keepIcon.textContent = current.icon;
  ui.keepIcon.style.color = current.color;
  ui.keepName.textContent = current.name;
  ui.keepBlurb.textContent = current.blurb;
  ui.swapIcon.textContent = next.icon;
  ui.swapIcon.style.color = next.color;
  ui.swapName.textContent = next.name;
  ui.swapBlurb.textContent = next.blurb;
  game.powerPick = 1;
  paintPowerPick();
  show(ui.powerScreen);
}

/** The pad highlights one of the two cards; A takes the highlighted one. */
function setPowerPick(index) {
  game.powerPick = index;
  paintPowerPick();
}

function paintPowerPick() {
  ui.keepBtn.classList.toggle('picked', game.powerPick === 0);
  ui.swapBtn.classList.toggle('picked', game.powerPick === 1);
}

function choosePower(takeNew) {
  if (game.state !== 'powerChoice') return;
  if (takeNew && game.pendingPower) game.power = game.pendingPower;
  game.pendingPower = null;
  hide(ui.powerScreen);
  game.state = 'playing';
  updateHud();
  const p = game.player;
  if (p) {
    for (let i = 0; i < 14; i++) {
      burst(p.x + p.w / 2, p.y + p.h / 2, 1, {
        color: POWERS[game.power].color,
        speed: 2,
        life: 34,
        grav: 0.02,
        shape: 'star',
        size: 2,
      });
    }
  }
  canvas.focus();
}

/** Xbox controller: A confirms through the menus, B backs out of the power choice, Start pauses. */
function handlePadMenu() {
  const pause = input.menuWasPressed('pause');
  const confirm = input.menuWasPressed('confirm');
  const cancel = input.menuWasPressed('cancel');
  input.endMenu();

  if (pause) {
    togglePause();
    return;
  }
  if (game.state === 'powerChoice') {
    if (input.wasPressed('left')) setPowerPick(0);
    else if (input.wasPressed('right')) setPowerPick(1);
    if (confirm) choosePower(game.powerPick === 1);
    else if (cancel) choosePower(false);
    return;
  }
  if (confirm) {
    if (game.state === 'title') {
      if (game.deviceChosen) beginRun();
    } else if (game.state === 'gameOver') retryRun();
    else if (game.state === 'victory') startRun();
    else if (game.state === 'levelClear') advanceLevel();
    else if (game.state === 'intro') endIntro();
  }
}

function togglePause() {
  if (game.state === 'playing') {
    game.state = 'paused';
    show(ui.pauseScreen);
  } else if (game.state === 'paused') {
    game.state = 'playing';
    hide(ui.pauseScreen);
    canvas.focus();
  }
}

/* ------------------------------------------------------------------ */
/* Effects                                                            */
/* ------------------------------------------------------------------ */

function burst(x, y, count, opts) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = (opts.speed || 2) * (0.4 + Math.random());
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 0.4,
      life: opts.life || 30,
      max: opts.life || 30,
      color: opts.color || '#ffffff',
      size: opts.size || 2,
      grav: opts.grav === undefined ? 0.14 : opts.grav,
      shape: opts.shape || 'rect',
    });
  }
}

function dust(x, y) {
  for (let i = 0; i < 4; i++) {
    game.particles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y - 1,
      vx: (Math.random() - 0.5) * 1.2,
      vy: -Math.random() * 0.8,
      life: 18,
      max: 18,
      color: 'rgba(255,255,255,0.7)',
      size: 2,
      grav: 0.04,
      shape: 'rect',
    });
  }
}

/* ------------------------------------------------------------------ */
/* Player damage                                                      */
/* ------------------------------------------------------------------ */

/** The danger in a spot: a wall, water, flame or the boss in the body. */
function dangerAt(x, y) {
  const p = game.player;
  if (game.boss && overlap({ x, y, w: p.w, h: p.h }, game.boss)) return 'boss';

  // A wall counts only when the body is well inside the tile.
  const c0 = Math.floor((x + 1) / TILE);
  const c1 = Math.floor((x + p.w - 1) / TILE);
  const r0 = Math.floor((y + 1) / TILE);
  const r1 = Math.floor((y + p.h - 1) / TILE);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const ch = charAt(game.level, c, r);
      if (ch === '#' || ch === 'B') return 'wall';
    }
  }

  // A flame or water tile counts as soon as the body touches it, the same as
  // the hazard check in step().
  const hc0 = Math.floor(x / TILE);
  const hc1 = Math.floor((x + p.w - 1) / TILE);
  const hr0 = Math.floor(y / TILE);
  const hr1 = Math.floor((y + p.h - 1) / TILE);
  let hit = null;
  for (let r = hr0; r <= hr1; r++) {
    for (let c = hc0; c <= hc1; c++) {
      const ch = charAt(game.level, c, r);
      if (ch === '~') return 'water';
      if (ch === '^') hit = 'flame';
    }
  }
  return hit;
}

/** Standing room: no wall, water, flame or boss in the body, and a floor to
 *  stand on under the feet. */
function standingRoom(x, y) {
  if (dangerAt(x, y)) return false;

  const p = game.player;
  const c0 = Math.floor((x + 1) / TILE);
  const c1 = Math.floor((x + p.w - 1) / TILE);
  // A floor under the feet, from the feet row down a row: a spot kept two
  // pixels above the boards still counts as standing on them.
  const row = Math.floor((y + p.h - 1) / TILE);
  for (let r = row; r <= row + 1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (isFloor(game.level, c, r)) return true;
    }
  }
  return false;
}

/** A lost life starts again on the spot where Mittens fell, in the air or not.
 *  Only a spot that is inside the boss or over a flame is left: one step off a
 *  flame, or the shortest clear step out of the boss. */
function stepOutOfDanger() {
  const p = game.player;
  const danger = dangerAt(p.x, p.y);
  if (!danger) return;

  const boss = game.boss;
  // Step to the nearer side of the boss, then try the other side.
  const prefer = boss && overlap(p, boss) && p.x + p.w / 2 < boss.x + boss.w / 2 ? -1 : 1;
  const reach = danger === 'flame' ? 2 : 6;
  for (let step = 1; step <= reach; step++) {
    for (const dir of [prefer, -prefer]) {
      const x = p.x + dir * step * TILE;
      if (x < 0 || x > game.level.width * TILE - p.w) continue;
      if (!dangerAt(x, p.y)) {
        p.x = x;
        return;
      }
    }
  }

  // No clear step nearby: the last tile that was safe is the only spot left.
  if (standingRoom(p.lastSafe.x, p.lastSafe.y)) {
    p.x = p.lastSafe.x;
    p.y = p.lastSafe.y;
  }
}

function hurtPlayer(sourceX, respawn) {
  const p = game.player;
  if (!p || p.invuln > 0 || game.state !== 'playing') return;

  playSfx('hurt');
  game.hearts -= 1;
  game.shake = 9;
  burst(p.x + p.w / 2, p.y + p.h / 2, 10, { color: '#ff8fa3', speed: 2.4, life: 26, shape: 'star' });
  updateHud();

  // The five small hearts are the hit points; the big heart in the corner
  // counts the lives behind them.
  if (game.hearts <= 0) {
    loseLife(respawn);
    return;
  }

  p.invuln = 100;
  if (respawn) {
    p.x = p.lastSafe.x;
    p.y = p.lastSafe.y;
    p.vx = 0;
    p.vy = 0;
    game.camX = clamp(p.x - VIEW_W * 0.42, 0, game.level.width * TILE - VIEW_W);
  } else {
    const dir = p.x + p.w / 2 < sourceX ? -1 : 1;
    p.vx = dir * 3.4;
    p.vy = -4.6;
    p.grounded = false;
  }
}

/** Empty hearts: spend one life, refill the hearts and stand back up on
 *  the spot where Mittens fell. The last life spent ends the run. */
function loseLife(respawn) {
  const p = game.player;
  game.lives -= 1;
  game.hearts = game.maxHearts;
  game.shake = 12;
  burst(p.x + p.w / 2, p.y + p.h / 2, 24, {
    color: '#ff5d7d',
    speed: 3,
    life: 42,
    grav: 0.06,
    shape: 'star',
  });
  updateHud();

  if (game.lives <= 0) {
    gameOver();
    return;
  }

  p.invuln = 150;
  p.vx = 0;
  p.vy = 0;
  // Falling into water or off the boards still puts you back on the last
  // safe tile. A paw, boss or flame hit stands you back up where you fell,
  // in the air or not; only a spot inside the boss or over a flame is left.
  if (respawn) {
    p.x = p.lastSafe.x;
    p.y = p.lastSafe.y;
  }
  // The boss can have walked over the last safe tile since it was saved, so
  // check the spot the new life starts on either way.
  stepOutOfDanger();
  game.camX = clamp(p.x - VIEW_W * 0.42, 0, game.level.width * TILE - VIEW_W);
}

function hazardUnderPlayer() {
  const p = game.player;
  const c0 = Math.floor(p.x / TILE);
  const c1 = Math.floor((p.x + p.w - 1) / TILE);
  const r0 = Math.floor(p.y / TILE);
  const r1 = Math.floor((p.y + p.h - 1) / TILE);
  let hit = null;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const ch = charAt(game.level, c, r);
      if (ch === '~') return 'water';
      if (ch === '^') hit = 'flame';
    }
  }
  return hit;
}

/* ------------------------------------------------------------------ */
/* Step                                                               */
/* ------------------------------------------------------------------ */


function step() {
  game.time += 1;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - 0.8);

  const p = game.player;
  const inp = {
    left: input.isDown('left'),
    right: input.isDown('right'),
    jump: input.isDown('jump'),
    jumpPressed: input.wasPressed('jump'),
  };

  p.update(inp, game.level);

  if (p.justJumped) playSfx('jump');
  if (p.justLanded) dust(p.x + p.w / 2, p.y + p.h);

  if (p.attackCooldown > 0) p.attackCooldown -= 1;
  if (input.wasPressed('attack') && p.attackCooldown <= 0) {
    firePower(game, game.power);
    playSfx(game.power);
    p.attackCooldown = POWERS[game.power].cooldown;
    p.attackFlash = 10;
  }

  const hazard = hazardUnderPlayer();
  if (hazard === 'water') {
    hurtPlayer(p.x, true);
  } else if (hazard === 'flame') {
    hurtPlayer(p.x + p.w / 2, false);
  }

  if (p.y > game.level.height * TILE + 20) {
    hurtPlayer(p.x, true);
    if (game.state === 'playing') {
      p.x = p.lastSafe.x;
      p.y = p.lastSafe.y;
      p.vx = 0;
      p.vy = 0;
    }
  }

  p.safeTimer += 1;
  // Only clear floor counts as safe: standing inside the boss's fur must
  // never become the tile a lost life stands back up on.
  if (p.grounded && !hazard && p.safeTimer > 8 && standingRoom(p.x, p.y)) {
    p.lastSafe = { x: p.x, y: p.y - 2 };
    p.safeTimer = 0;
  }

  for (const e of game.enemies) {
    if (e.dead) continue;
    e.update(game.level);
    if (game.state !== 'playing') break;
    if (!overlap(p, e)) continue;

    const wasAbove = p.y + p.h - p.vy <= e.y + 7;
    if (p.vy > 1 && wasAbove) {
      const died = e.hit(1);
      playSfx('stomp');
      p.vy = -6.2;
      p.squash = 1;
      game.shake = 4;
      burst(e.x + e.w / 2, e.y + e.h / 2, died ? 12 : 5, {
        color: '#fff6d8',
        speed: 2.2,
        life: 26,
        shape: 'star',
        grav: 0.08,
      });
      if (died) {
        game.fish += 2;
        updateHud();
      }
    } else {
      hurtPlayer(e.x + e.w / 2, false);
    }
    if (game.state !== 'playing') break;
  }

  if (game.boss) updateBoss();

  updateProjectiles();
  updatePickups();
  updateParticles();

  const target = p.x + p.w / 2 - VIEW_W * 0.42;
  game.camX += (target - game.camX) * 0.15;
  game.camX = clamp(game.camX, 0, game.level.width * TILE - VIEW_W);

  if (overlap(p, game.level.exit)) {
    if (hasBoss(game.levelIndex)) startBossFight();
    else clearLevel();
  }
}

function damageEnemy(e, dmg = 1) {
  const died = e.hit(dmg);
  playSfx('hit');
  burst(e.x + e.w / 2, e.y + e.h / 2, died ? 10 : 4, {
    color: died ? '#ffe9b0' : '#ffffff',
    speed: 2,
    life: 24,
    shape: 'star',
    grav: 0.08,
  });
  if (died) {
    game.fish += 2;
    updateHud();
  }
}

function explodeHairball(pr) {
  burst(pr.x + pr.w / 2, pr.y + pr.h / 2, 12, {
    color: '#c9a0ff',
    speed: 2.6,
    life: 28,
    shape: 'ring',
    grav: 0,
  });
  const cx = pr.x + pr.w / 2;
  const cy = pr.y + pr.h / 2;
  for (const e of game.enemies) {
    if (e.dead) continue;
    const dx = e.x + e.w / 2 - cx;
    const dy = e.y + e.h / 2 - cy;
    if (dx * dx + dy * dy < 30 * 30) damageEnemy(e, 1);
  }
}

function updateProjectiles() {
  const level = game.level;
  for (const pr of game.projectiles) {
    pr.life -= 1;
    if (pr.life <= 0) continue;

    if (pr.kind === 'yarn') {
      const vx = pr.vx;
      const vy = pr.vy;
      moveProjectileX(pr, vx);
      pr.vx = pr.hitWall ? -vx * 0.85 : vx;
      moveProjectileY(pr, vy);
      if (pr.grounded) pr.vy = -3.6;
      else if (pr.ceiling) pr.vy = 0.6;
      else pr.vy = vy + (pr.gravity || 0);
    } else if (pr.kind === 'hairball') {
      const vx = pr.vx;
      const vy = pr.vy;
      moveProjectileX(pr, vx);
      if (pr.hitWall) {
        explodeHairball(pr);
        pr.life = 0;
        continue;
      }
      moveProjectileY(pr, vy);
      if (pr.grounded || pr.ceiling) {
        explodeHairball(pr);
        pr.life = 0;
        continue;
      }
      pr.vy = vy + (pr.gravity || 0);
    } else if (pr.kind === 'beam') {
      moveProjectileX(pr, pr.vx);
      if (pr.hitWall) pr.life = 0;
    } else if (pr.kind === 'bubble') {
      let target = null;
      let best = 150;
      for (const e of game.enemies) {
        if (e.dead) continue;
        const dx = e.x + e.w / 2 - (pr.x + pr.w / 2);
        const dy = e.y + e.h / 2 - (pr.y + pr.h / 2);
        const d = Math.hypot(dx, dy);
        if (d < best) {
          best = d;
          target = e;
        }
      }
      if (target) {
        const dx = target.x + target.w / 2 - (pr.x + pr.w / 2);
        const dy = target.y + target.h / 2 - (pr.y + pr.h / 2);
        const d = Math.hypot(dx, dy) || 1;
        pr.vx = clamp(pr.vx + (dx / d) * 0.12, -2.3, 2.3);
        pr.vy = clamp(pr.vy + (dy / d) * 0.12, -2.3, 2.3);
      }
      pr.vy += Math.sin(game.time * 0.12) * 0.015;
      pr.x += pr.vx;
      pr.y += pr.vy;
    }

    for (const e of game.enemies) {
      if (e.dead || pr.hits.has(e)) continue;
      if (!overlap(pr, e)) continue;
      pr.hits.add(e);
      damageEnemy(e, 1);
      if (!pr.pierce) {
        pr.life = 0;
        break;
      }
    }

    if (game.boss && !pr.hits.has(game.boss) && overlap(pr, game.boss)) {
      pr.hits.add(game.boss);
      playSfx('hit');
      if (game.boss.hit(1)) finishBoss();
      else updateHud();
      if (!pr.pierce) pr.life = 0;
    }
  }
  game.projectiles = game.projectiles.filter((pr) => pr.life > 0);
}

function moveProjectileX(pr, dx) {
  pr.x += dx;
  pr.hitWall = 0;
  const row = Math.floor((pr.y + pr.h / 2) / TILE);
  const col = Math.floor((pr.x + pr.w / 2) / TILE);
  if (isWall(col, row)) {
    pr.x -= dx;
    pr.hitWall = dx > 0 ? 1 : -1;
  }
}

function moveProjectileY(pr, dy) {
  pr.y += dy;
  pr.grounded = false;
  pr.ceiling = false;
  const row = Math.floor((pr.y + pr.h / 2) / TILE);
  const col = Math.floor((pr.x + pr.w / 2) / TILE);
  if (isWall(col, row)) {
    pr.y -= dy;
    if (dy > 0) pr.grounded = true;
    else pr.ceiling = true;
  }
}

function isWall(col, row) {
  const ch = charAt(game.level, col, row);
  return ch === '#' || ch === 'B';
}

function updatePickups() {
  const p = game.player;
  for (const pk of game.pickups) {
    if (pk.taken || !overlap(p, pk)) continue;

    if (pk.type === 'fish') {
      pk.taken = true;
      playSfx('fish');
      game.fish += 1;
      burst(pk.x + pk.w / 2, pk.y + pk.h / 2, 4, {
        color: '#7ef0d6',
        speed: 1.4,
        life: 20,
        grav: 0.02,
        shape: 'star',
      });
      updateHud();
    } else if (pk.type === 'heart') {
      pk.taken = true;
      playSfx('heart');
      if (game.hearts < game.maxHearts) game.hearts += 1;
      else game.fish += 3;
      burst(pk.x + pk.w / 2, pk.y + pk.h / 2, 10, {
        color: '#ff8fa3',
        speed: 2,
        life: 30,
        grav: 0.03,
        shape: 'star',
      });
      updateHud();
    } else if (pk.type === 'power') {
      pk.taken = true;
      playSfx('power');
      openPowerChoice(pk.kind);
      break;
    }
  }
}

function updateParticles() {
  for (const pt of game.particles) {
    pt.vy += pt.grav;
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vx *= 0.99;
    pt.life -= 1;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
}

/* ------------------------------------------------------------------ */
/* Main loop                                                          */
/* ------------------------------------------------------------------ */

const STEP_MS = 1000 / 60;
let accumulator = 0;
let lastTime = performance.now();

function frame(now) {
  const delta = Math.min(now - lastTime, 100);
  lastTime = now;

  input.poll();
  handlePadMenu();

  if (game.state === 'playing') {
    accumulator += delta;
    let guard = 0;
    while (accumulator >= STEP_MS && guard < 5) {
      if (game.state !== 'playing') {
        accumulator = 0;
        break;
      }
      step();
      input.endStep();
      accumulator -= STEP_MS;
      guard += 1;
    }
  } else {
    accumulator = 0;
    game.time += 0.6;
    // Menu screens never step, so one-shot presses have to be dropped here.
    input.endStep();
  }

  drawWorld(ctx, game);
  updateCooldownBar();
  requestAnimationFrame(frame);
}

function updateCooldownBar() {
  const p = game.player;
  const power = POWERS[game.power];
  const ratio = p && power ? 1 - Math.max(0, p.attackCooldown) / power.cooldown : 1;
  ui.cooldownBar.style.width = `${clamp(ratio, 0, 1) * 100}%`;
}

/* ------------------------------------------------------------------ */
/* Wiring                                                             */
/* ------------------------------------------------------------------ */

window.addEventListener('keydown', (e) => {
  // A key press is a gesture too, so it can wake a phone's audio clock.
  unlockAudio();
  if (game.state === 'title' || game.state === 'intro') wakeTitleMusic();
  if (game.state === 'intro') {
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'Escape') {
      endIntro();
      e.preventDefault();
    }
    return;
  }
  if (e.code === 'Enter' || e.code === 'NumpadEnter') {
    // The device menu comes first; Enter starts only once it is answered.
    if (game.state === 'title' && !game.deviceChosen) return;
    if (game.state === 'title') beginRun();
    else if (game.state === 'gameOver') retryRun();
    else if (game.state === 'victory') startRun();
    else if (game.state === 'levelClear') advanceLevel();
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    togglePause();
    e.preventDefault();
    return;
  }
  if (game.state === 'powerChoice') {
    if (e.code === 'Digit1' || e.code === 'Numpad1') choosePower(false);
    else if (e.code === 'Digit2' || e.code === 'Numpad2') choosePower(true);
  }
});

document.getElementById('startBtn').addEventListener('click', beginRun);
ui.introScreen.addEventListener('pointerdown', endIntro);
ui.introCrawl.addEventListener('animationend', endIntro);
document.getElementById('nextBtn').addEventListener('click', advanceLevel);
document.getElementById('retryBtn').addEventListener('click', retryRun);
document.getElementById('winBtn').addEventListener('click', startRun);
document.getElementById('resumeBtn').addEventListener('click', togglePause);
document.getElementById('keepBtn').addEventListener('click', () => choosePower(false));
document.getElementById('swapBtn').addEventListener('click', () => choosePower(true));

// The opening screen asks how you are playing. Desktop shows the keyboard and
// controller hints; Mobile swaps them and adds a button bar below the stage.
function chooseDevice(mode) {
  const mobile = mode === 'mobile';
  document.body.classList.toggle('mode-mobile', mobile);
  document.body.classList.toggle('mode-desktop', !mobile);
  game.deviceChosen = true;
  hide(ui.deviceScreen);
  show(ui.titleScreen);
  wakeTitleMusic();
  canvas.focus();
}
document.getElementById('pickDesktop').addEventListener('click', () => chooseDevice('desktop'));
document.getElementById('pickMobile').addEventListener('click', () => chooseDevice('mobile'));

// A phone's on-screen buttons press and release the same actions as the keys,
// so one finger can hold a direction while another taps jump or the power.
for (const el of document.querySelectorAll('.touch-btn[data-action]')) {
  const action = el.dataset.action;
  const drop = () => {
    el.classList.remove('held');
    input.release(action);
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.classList.add('held');
    input.press(action);
    canvas.focus();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // A refused capture still leaves the button's own events.
    }
  });
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
  el.addEventListener('lostpointercapture', drop);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

const pauseBtn = document.getElementById('pauseBtn');
pauseBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  pauseBtn.classList.add('held');
  input.pressMenu('pause');
  window.setTimeout(() => pauseBtn.classList.remove('held'), 160);
});

window.addEventListener('pointerdown', () => {
  canvas.focus();
  // Every tap is a chance to wake the audio clock, so touch play never starts mute.
  unlockAudio();
  if (game.state === 'title') wakeTitleMusic();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Title backdrop: room one, frozen, with the HUD hidden.
setupLevel(0);
ui.hud.classList.add('hidden');
game.camX = clamp(80, 0, game.level.width * TILE - VIEW_W);
updateHud();
canvas.focus();

requestAnimationFrame(frame);
