export const POWERS = {
  claw: {
    id: 'claw',
    name: 'Claw Swipe',
    icon: '\u2726',
    blurb: 'A quick double swipe. Short reach, almost no waiting.',
    color: '#ffd166',
    cooldown: 16,
  },
  yarn: {
    id: 'yarn',
    name: 'Yarn Ball',
    icon: '\u25ce',
    blurb: 'Rolling yarn that bounces along the floor and through mice.',
    color: '#ff6b9d',
    cooldown: 24,
  },
  static: {
    id: 'static',
    name: 'Static Fur',
    icon: '\u26a1',
    blurb: 'A crackling ring that shocks every mouse around you.',
    color: '#8be9fd',
    cooldown: 70,
  },
  bubble: {
    id: 'bubble',
    name: 'Bubble Paw',
    icon: '\u25cd',
    blurb: 'A slow floating bubble that homes in on the nearest mouse.',
    color: '#a0f2d0',
    cooldown: 34,
  },
  beam: {
    id: 'beam',
    name: 'Whisker Beam',
    icon: '\u27a4',
    blurb: 'A piercing whisker laser. Hits every mouse in its line.',
    color: '#ffe066',
    cooldown: 42,
  },
  hairball: {
    id: 'hairball',
    name: 'Hairball',
    icon: '\u2739',
    blurb: 'A lobbed hairball that bursts on impact and splashes mice.',
    color: '#c9a0ff',
    cooldown: 44,
  },
};

export const POWER_POOL = ['yarn', 'static', 'bubble', 'beam', 'hairball'];

export function randomPower(current) {
  const pool = POWER_POOL.filter((k) => k !== current);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function firePower(game, id) {
  const p = game.player;
  const dir = p.facing;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const shots = game.projectiles;

  switch (id) {
    case 'claw':
      shots.push({
        kind: 'claw', x: cx - 11 + dir * 7, y: cy - 13, w: 22, h: 26,
        vx: 0, vy: 0, life: 9, maxLife: 9, dir, pierce: true, hits: new Set(),
      });
      break;
    case 'yarn':
      shots.push({
        kind: 'yarn', x: cx + dir * 8, y: cy - 5, w: 9, h: 9,
        vx: dir * 4.2, vy: -1.2, life: 110, maxLife: 110, gravity: 0.16, pierce: false, hits: new Set(),
      });
      break;
    case 'static':
      shots.push({
        kind: 'static', x: cx - 52, y: cy - 52, w: 104, h: 104,
        vx: 0, vy: 0, life: 18, maxLife: 18, pierce: true, hits: new Set(),
      });
      break;
    case 'bubble':
      shots.push({
        kind: 'bubble', x: cx + dir * 8, y: cy - 8, w: 13, h: 13,
        vx: dir * 1.5, vy: -0.5, life: 160, maxLife: 160, homing: true, pierce: false, hits: new Set(),
      });
      break;
    case 'beam':
      shots.push({
        kind: 'beam', x: cx + dir * 10 - 4, y: cy - 3, w: 18, h: 6,
        vx: dir * 8, vy: 0, life: 44, maxLife: 44, pierce: true, hits: new Set(),
      });
      break;
    case 'hairball':
      shots.push({
        kind: 'hairball', x: cx + dir * 8, y: cy - 6, w: 10, h: 10,
        vx: dir * 3.2, vy: -3.6, life: 130, maxLife: 130, gravity: 0.26, pierce: false, hits: new Set(),
      });
      break;
    default:
      break;
  }
}
