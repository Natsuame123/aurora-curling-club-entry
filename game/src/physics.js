// Stone physics: sliding with ice friction, the curl that bends a turning stone,
// sweeping that straightens and lengthens the shot, and granite-on-granite collisions.

import {
  BACK_LINE_X, CURL_ACCEL, CURL_FULL_SPEED, HOG_LINE_X, ICE_FRICTION,
  RESTITUTION, SHEET, STOP_SPEED, STONE_R, SWEEP_CURL_FACTOR, SWEEP_FRICTION,
} from './config.js';

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0,
    turn: 1,            // +1 curls down-screen, -1 curls up-screen
    moving: false,
    live: true,         // still counts in the end
    touched: false,     // has struck another stone (hog-line rule exemption)
    spin: Math.random() * Math.PI * 2,
    trail: [],
  };
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

// Advance every moving stone by dt seconds. `sweeping` is true while the player
// works the brushes in front of the running stone. Returns collision events
// ({x, y, strength}) so the caller can play sounds and spark a little ice spray.
export function stepStones(stones, dt, sweeping, running) {
  const hits = [];
  for (const s of stones) {
    if (!s.moving) continue;
    const speed = speedOf(s);
    if (speed <= STOP_SPEED) {
      s.vx = 0; s.vy = 0; s.moving = false;
      continue;
    }
    const ux = s.vx / speed;
    const uy = s.vy / speed;
    const isRunning = s === running;
    const friction = isRunning && sweeping ? SWEEP_FRICTION : ICE_FRICTION;

    // Curl: a turning stone drifts sideways, more as it slows and grips.
    const grip = Math.max(0, 1 - speed / CURL_FULL_SPEED);
    let curl = CURL_ACCEL * grip * grip * s.turn;
    if (isRunning && sweeping) curl *= SWEEP_CURL_FACTOR;
    // Sideways is perpendicular to travel; for a left-to-right shot, turn +1 bends down.
    const px = -uy;
    const py = ux;

    s.vx += (px * curl - ux * friction) * dt;
    s.vy += (py * curl - uy * friction) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += (s.turn * speed * dt) / (STONE_R * 6);

    if (isRunning) {
      s.trail.push({ x: s.x, y: s.y, swept: sweeping });
      if (s.trail.length > 420) s.trail.shift();
    }
  }

  // Collisions: equal masses, exchange the velocity component along the line of centres.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      if (!a.live || !b.live) continue;
      if (!a.moving && !b.moving) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_R * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      // Separate the overlap so stones never stick together.
      const push = (minDist - dist) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = (rel * (1 + RESTITUTION)) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.touched = true;
      b.touched = true;
      if (speedOf(a) > STOP_SPEED) a.moving = true;
      if (speedOf(b) > STOP_SPEED) b.moving = true;
      hits.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, rel / 260) });
    }
  }
  return hits;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving);
}

// After everything rests: remove stones out of bounds, and a thrown stone that
// never crossed the hog line without touching anything (the hog-line rule).
export function settleStones(stones, thrown) {
  const removed = [];
  for (const s of stones) {
    if (!s.live) continue;
    const outSide = s.y < SHEET.top + STONE_R * 0.4 || s.y > SHEET.bottom - STONE_R * 0.4;
    const outBack = s.x - STONE_R > BACK_LINE_X;
    const shortOfHog = s === thrown && !s.touched && s.x + STONE_R < HOG_LINE_X;
    if (outSide || outBack || shortOfHog) {
      s.live = false;
      s.moving = false;
      removed.push({ stone: s, reason: shortOfHog ? 'hog' : 'out' });
    }
  }
  return removed;
}
