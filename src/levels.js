import { TILE } from './world.js';

const H = 14;

export const LEVELS = [
  {
    id: 'kitchen',
    name: 'The Kitchen',
    subtitle: 'Land on the choir. X to use your power.',
    room: 'kitchen',
    palette: {
      wall1: '#2a3a6b',
      wall2: '#141d3a',
      pattern: '#39497d',
      blockTop: '#ffeccd',
      blockBody: '#f4efe0',
      blockBody2: '#e4604f',
      blockShadow: '#a33b39',
      blockLine: '#c9bda3',
      plank: '#d08a52',
      plankTop: '#f6bd82',
      plankDark: '#7d4b2b',
      hazard1: '#ffcf5c',
      hazard2: '#ff5b3a',
      water1: '#63d3ee',
      water2: '#1f7ea0',
      window: '#8ddcff',
      accent: '#ffd166',
      silhouette: '#101830',
    },
  },
  {
    id: 'living',
    name: 'The Living Room',
    subtitle: 'The choir brought wings this time.',
    room: 'living',
    palette: {
      wall1: '#3a2246',
      wall2: '#1d1129',
      pattern: '#4b2d5c',
      blockTop: '#e9c79a',
      blockBody: '#a9743f',
      blockBody2: '#8a5a30',
      blockShadow: '#5b381c',
      blockLine: '#6b4526',
      plank: '#8b5a3c',
      plankTop: '#c08a5e',
      plankDark: '#4a2c1a',
      hazard1: '#ffb347',
      hazard2: '#e0452f',
      water1: '#4fb8d8',
      water2: '#1d6a86',
      window: '#c9a8ff',
      accent: '#ff9ad5',
      silhouette: '#150b1e',
    },
  },
  {
    id: 'bath',
    name: 'The Bathroom',
    subtitle: 'The bubbles have halos. Of course they do.',
    room: 'bath',
    palette: {
      wall1: '#1d3f52',
      wall2: '#0f2431',
      pattern: '#2a5b72',
      blockTop: '#f4ffff',
      blockBody: '#bfe8e2',
      blockBody2: '#9fd6d0',
      blockShadow: '#5f9a99',
      blockLine: '#7fb8b4',
      plank: '#e8f6f4',
      plankTop: '#ffffff',
      plankDark: '#8fb6b5',
      hazard1: '#ffd36e',
      hazard2: '#ff7a4d',
      water1: '#7fe6ff',
      water2: '#2a9dc0',
      window: '#b9f0ff',
      accent: '#7ef0d1',
      silhouette: '#0a1a24',
    },
  },
  {
    id: 'attic',
    name: 'The Attic',
    subtitle: 'The last room. The whole choir is waiting.',
    room: 'attic',
    palette: {
      wall1: '#2b1c3a',
      wall2: '#150d1f',
      pattern: '#3a274d',
      blockTop: '#c99a63',
      blockBody: '#8a5f38',
      blockBody2: '#6f4a2b',
      blockShadow: '#43290f',
      blockLine: '#5c3a1c',
      plank: '#9a6a40',
      plankTop: '#d9a76e',
      plankDark: '#55351d',
      hazard1: '#ffd166',
      hazard2: '#ff3d6e',
      water1: '#4a6bd0',
      water2: '#22306e',
      window: '#cbd8ff',
      accent: '#f0a6ff',
      silhouette: '#0b0714',
    },
  },
];

class Builder {
  constructor(meta, width) {
    this.meta = meta;
    this.width = width;
    this.height = H;
    this.tiles = Array.from({ length: H }, () => new Array(width).fill(' '));
    this.enemies = [];
    this.pickups = [];
    this.spawn = { x: 3 * TILE, y: 10 * TILE };
    this.goal = { x: (width - 6) * TILE, y: 12 * TILE - 34, w: 20, h: 34 };
  }

  set(col, row, ch) {
    if (col < 0 || col >= this.width || row < 0 || row >= H) return;
    this.tiles[row][col] = ch;
  }

  rect(col, row, w, h, ch = '#') {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(col + i, row + j, ch);
  }

  row(col, row, w, ch = '=') {
    this.rect(col, row, w, 1, ch);
  }

  ground(col, w) {
    this.rect(col, 12, w, H - 12, '#');
  }

  water(col, w) {
    this.rect(col, 12, w, H - 12, '~');
  }

  hazard(col, row, w) {
    this.row(col, row, w, '^');
  }

  spawnAt(col, row = 10) {
    this.spawn = { x: col * TILE, y: row * TILE };
  }

  door(col) {
    this.goal = { x: col * TILE, y: 12 * TILE - 34, w: 20, h: 34 };
  }

  /** A boss arena has no door: the fight itself ends the room. */
  noDoor() {
    this.goal = { x: -TILE * 100, y: -TILE * 100, w: 1, h: 1 };
  }

  enemy(type, col, row, opts = {}) {
    this.enemies.push({ type, x: col * TILE, y: row * TILE, ...opts });
  }

  fish(col, row, n = 1, gap = 1) {
    for (let i = 0; i < n; i++) {
      this.pickups.push({ type: 'fish', x: (col + i * gap) * TILE, y: row * TILE });
    }
  }

  fishArc(col, row, n = 3) {
    for (let i = 0; i < n; i++) {
      const lift = Math.round(Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 2);
      this.pickups.push({ type: 'fish', x: (col + i) * TILE, y: (row - lift) * TILE });
    }
  }

  orb(col, row, kind = 'random') {
    this.pickups.push({ type: 'power', kind, x: col * TILE, y: row * TILE });
  }

  heart(col, row) {
    this.pickups.push({ type: 'heart', x: col * TILE, y: row * TILE });
  }

  done() {
    return {
      ...this.meta,
      width: this.width,
      height: this.height,
      tiles: this.tiles,
      enemies: this.enemies,
      pickups: this.pickups,
      spawn: this.spawn,
      goal: this.goal,
      exit: { x: this.goal.x, y: 0, w: this.goal.w, h: this.goal.y + this.goal.h },
    };
  }
}

function kitchen() {
  const b = new Builder(LEVELS[0], 118);

  b.ground(0, 38);
  b.ground(42, 36);
  b.ground(82, 36);
  b.spawnAt(3);
  b.door(110);

  b.rect(12, 10, 5, 2);
  b.row(19, 8, 4);
  b.rect(24, 10, 3, 2);
  b.hazard(30, 11, 2);
  b.rect(46, 10, 6, 1);
  b.row(56, 8, 4);
  b.row(61, 6, 4);
  b.rect(66, 10, 4, 2);
  b.hazard(74, 11, 2);
  b.rect(86, 10, 4, 2);
  b.row(94, 8, 5);
  b.rect(104, 10, 3, 2);

  b.fishArc(13, 8, 3);
  b.fishArc(19, 6, 3);
  b.fish(25, 8, 2);
  b.fishArc(30, 8, 2);
  b.fishArc(37, 7, 4);
  b.fishArc(47, 8, 4);
  b.fish(56, 6, 2);
  b.orb(58, 7, 'yarn');
  b.fish(62, 4, 2);
  b.fishArc(67, 8, 3);
  b.fishArc(76, 7, 4);
  b.fish(87, 8, 3);
  b.fishArc(94, 6, 4);
  b.heart(100, 9);
  b.fish(106, 8, 2);

  b.enemy('walker', 18, 10);
  b.enemy('walker', 35, 10);
  b.enemy('walker', 52, 10);
  b.enemy('flyer', 40, 7, { range: 2 });
  b.enemy('walker', 70, 10);
  b.enemy('flyer', 80, 6, { range: 2 });
  b.enemy('walker', 90, 10);
  b.enemy('walker', 107, 10);

  return b.done();
}

function kitchenBoss() {
  const b = new Builder({ ...LEVELS[0], id: 'kitchen-boss', subtitle: 'The choir sends its angel.' }, 20);
  b.ground(0, 20);
  b.spawnAt(2);
  b.noDoor();
  return b.done();
}

function living() {
  const b = new Builder(LEVELS[1], 132);

  b.ground(0, 44);
  b.ground(48, 42);
  b.ground(94, 38);
  b.spawnAt(3);
  b.door(126);

  b.row(7, 10, 3);
  b.rect(10, 9, 8, 3);
  b.rect(10, 7, 2, 2);
  b.row(22, 10, 6);
  b.rect(30, 9, 5, 3);
  b.row(37, 8, 4);
  b.row(49, 9, 5);
  b.row(56, 7, 5);
  b.row(63, 9, 4);
  b.row(69, 6, 4);
  b.rect(78, 10, 7, 2);
  b.hazard(80, 9, 2);
  b.row(94, 9, 4);
  b.rect(98, 7, 2, 5);
  b.row(103, 9, 5);
  b.row(109, 7, 4);
  b.rect(116, 10, 3, 2);

  b.fishArc(12, 8, 3);
  b.fishArc(22, 8, 3);
  b.fishArc(31, 7, 4);
  b.fishArc(38, 6, 3);
  b.fishArc(44, 7, 4);
  b.fish(49, 7, 2);
  b.fish(56, 5, 2);
  b.fish(63, 7, 2);
  b.fish(69, 4, 2);
  b.orb(71, 5);
  b.heart(96, 8);
  b.fishArc(98, 5, 3);
  b.fish(103, 7, 3);
  b.fish(109, 5, 2);
  b.fishArc(120, 8, 3);

  b.enemy('walker', 19, 10);
  b.enemy('walker', 26, 10);
  b.enemy('walker', 40, 10);
  b.enemy('flyer', 45, 6, { range: 2 });
  b.enemy('walker', 54, 10);
  b.enemy('walker', 62, 10);
  b.enemy('flyer', 72, 4, { range: 3 });
  b.enemy('walker', 86, 10);
  b.enemy('flyer', 91, 7, { range: 2 });
  b.enemy('walker', 104, 10);
  b.enemy('guard', 112, 10);

  return b.done();
}

function bath() {
  const b = new Builder(LEVELS[2], 126);

  b.ground(0, 30);
  b.water(30, 4);
  b.ground(34, 28);
  b.water(62, 4);
  b.ground(66, 30);
  b.water(96, 4);
  b.ground(100, 26);
  b.spawnAt(3);
  b.door(118);

  b.rect(8, 9, 7, 3);
  b.row(18, 8, 4);
  b.row(24, 6, 4);
  b.rect(38, 10, 5, 2);
  b.row(45, 8, 4);
  b.row(51, 6, 4);
  b.row(70, 9, 8);
  b.row(76, 6, 6);
  b.row(86, 8, 4);
  b.rect(104, 10, 4, 2);
  b.row(108, 8, 5);

  b.fishArc(9, 7, 3);
  b.fishArc(18, 6, 3);
  b.fishArc(30, 6, 4);
  b.fish(38, 8, 3);
  b.fish(45, 6, 2);
  b.fish(51, 4, 2);
  b.fishArc(57, 8, 3);
  b.fishArc(62, 6, 4);
  b.fish(70, 6, 3);
  b.fish(78, 4, 2);
  b.orb(80, 5);
  b.heart(84, 7);
  b.fishArc(96, 6, 4);
  b.fish(108, 6, 3);

  b.enemy('walker', 16, 10);
  b.enemy('flyer', 31, 5, { range: 2 });
  b.enemy('walker', 44, 10);
  b.enemy('walker', 58, 10);
  b.enemy('flyer', 63, 4, { range: 2 });
  b.enemy('walker', 90, 10);
  b.enemy('flyer', 97, 6, { range: 2 });
  b.enemy('guard', 108, 10);
  b.enemy('flyer', 112, 5, { range: 2 });
  b.enemy('walker', 120, 10);

  return b.done();
}

function attic() {
  const b = new Builder(LEVELS[3], 142);

  b.ground(0, 40);
  b.ground(44, 32);
  b.ground(80, 28);
  b.ground(112, 30);
  b.spawnAt(3);
  b.door(136);

  b.row(8, 9, 4);
  b.row(14, 7, 4);
  b.row(20, 5, 5);
  b.row(28, 8, 4);
  b.rect(31, 10, 3, 2);
  b.row(34, 6, 4);
  b.row(48, 9, 5);
  b.row(55, 7, 4);
  b.hazard(58, 11, 2);
  b.row(61, 5, 4);
  b.row(68, 8, 5);
  b.rect(72, 10, 3, 2);
  b.row(84, 9, 4);
  b.row(90, 7, 4);
  b.hazard(92, 11, 2);
  b.row(96, 5, 5);
  b.rect(100, 10, 3, 2);
  b.row(104, 8, 4);
  b.row(118, 9, 5);
  b.row(124, 7, 4);
  b.row(130, 5, 4);

  b.fishArc(8, 7, 3);
  b.fish(14, 5, 2);
  b.fish(20, 3, 3);
  b.fish(28, 6, 2);
  b.fish(34, 4, 2);
  b.fishArc(40, 6, 4);
  b.fish(48, 7, 3);
  b.fish(55, 5, 2);
  b.fish(58, 3, 2);
  b.orb(62, 4);
  b.fishArc(68, 6, 3);
  b.fishArc(76, 6, 4);
  b.fish(84, 7, 3);
  b.fish(90, 5, 2);
  b.fish(96, 3, 3);
  b.heart(98, 4);
  b.fish(104, 6, 2);
  b.fishArc(108, 6, 4);
  b.fish(118, 7, 3);
  b.fish(124, 5, 2);
  b.fish(130, 3, 3);
  b.heart(22, 4);

  b.enemy('walker', 12, 10);
  b.enemy('walker', 24, 10);
  b.enemy('walker', 36, 10);
  b.enemy('flyer', 41, 5, { range: 2 });
  b.enemy('walker', 50, 10);
  b.enemy('walker', 60, 10);
  b.enemy('guard', 64, 10);
  b.enemy('walker', 70, 10);
  b.enemy('flyer', 77, 6, { range: 2 });
  b.enemy('walker', 86, 10);
  b.enemy('walker', 94, 10);
  b.enemy('walker', 106, 10);
  b.enemy('flyer', 110, 5, { range: 2 });
  b.enemy('guard', 116, 10);
  b.enemy('walker', 120, 10);
  b.enemy('flyer', 128, 6, { range: 2 });
  b.enemy('walker', 134, 10);

  return b.done();
}

function livingBoss() {
  const b = new Builder(
    { ...LEVELS[1], id: 'living-boss', subtitle: 'The choir sends its organist.' },
    26
  );
  b.ground(0, 26);
  b.spawnAt(2);
  b.noDoor();
  return b.done();
}

// Boss rooms built so far, by the room they follow: the kitchen's angel mouse
// and the living room's organist, which keeps its feet on the floor.
const BOSS_ROOMS = { 0: kitchenBoss, 1: livingBoss };

export function hasBoss(roomIndex) {
  return roomIndex in BOSS_ROOMS;
}

export function buildBossRoom(roomIndex) {
  const build = BOSS_ROOMS[roomIndex];
  return build ? build() : null;
}

export function buildLevel(index) {
  switch (index) {
    case 0:
      return kitchen();
    case 1:
      return living();
    case 2:
      return bath();
    default:
      return attic();
  }
}
