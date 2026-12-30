// Aurora Curling Club — main loop and turn flow.
// Aim with the mouse, hold to charge weight, release to throw, sweep to bend
// the line. Four ends against the Frostbite skip; hammer to the end loser.

import {
  CENTRE_LINE_Y, CHARGE_SECONDS, ENDS_TOTAL, HACK_X, MAX_THROW_SPEED,
  MIN_THROW_SPEED, SHEET, TEAMS, TEE_X, VIEW_H, VIEW_W,
} from './config.js';
import { anyMoving, makeStone, settleStones, speedOf, stepStones } from './physics.js';
import {
  closeEnd, countStones, endFinished, matchWinner, newMatch, nextThrower,
} from './state.js';
import { planCpuShot } from './ai.js';
import { drawScene } from './render.js';
import { attachInput, clearFrameInput, fitCanvas, input, viewTransform } from './input.js';
import { clack, endChime, releaseWhoosh, slideSound, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let match = newMatch();
let cpuTimer = 0;
let cpuPlan = null;
let chargeStart = 0;
let slideQuietFor = 0;

attachInput(canvas, unlockAudio);
window.addEventListener('resize', () => fitCanvas(canvas));
fitCanvas(canvas);

setupDemoScene(new URLSearchParams(location.search).get('demo'));

function say(text, seconds = 2.6) {
  match.message = text;
  match.messageUntil = match.time + seconds;
  statusEl.textContent = text;
}

function startMatch() {
  match = newMatch();
  match.phase = 'aim';
  match.turnTeam = nextThrower(match);
  say('End 1 — Aurora throws first, Frostbite holds hammer', 3.4);
}

function startEnd() {
  match.stones = [];
  match.thrown = [0, 0];
  match.running = null;
  match.phase = 'aim';
  match.turnTeam = nextThrower(match);
  cpuTimer = 0;
  say(`End ${match.end} — ${TEAMS[match.hammer].name} has hammer`, 3);
}

function throwStone(team, aimY, power, turn) {
  const stone = makeStone(team, HACK_X, CENTRE_LINE_Y);
  const speed = MIN_THROW_SPEED + power * (MAX_THROW_SPEED - MIN_THROW_SPEED);
  const dx = TEE_X - HACK_X;
  const dy = aimY - CENTRE_LINE_Y;
  const len = Math.hypot(dx, dy);
  stone.vx = (dx / len) * speed;
  stone.vy = (dy / len) * speed;
  stone.turn = turn;
  stone.moving = true;
  match.stones.push(stone);
  match.thrown[team]++;
  match.running = stone;
  match.phase = 'slide';
  match.sweeping = false;
  slideQuietFor = 0;
  releaseWhoosh();
}

function afterSlide() {
  const removed = settleStones(match.stones, match.running);
  for (const r of removed) {
    if (r.reason === 'hog') say('Hogged! The stone never crossed the hog line — removed', 3);
  }
  match.running = null;
  match.sweeping = false;
  slideSound(0, false);

  if (endFinished(match)) {
    const { team, count } = closeEnd(match);
    match.lastEndNote = team < 0
      ? 'Blank end — nobody counts, hammer stays put'
      : `${TEAMS[team].name} scores ${count}  ·  Aurora ${match.score[0]} — ${match.score[1]} Frostbite`;
    say(match.lastEndNote, 4);
    endChime(team === 0);
    if (matchWinner(match) >= 0 && matchWinner(match) !== 2) {
      match.phase = 'matchOver';
    } else {
      if (match.end >= ENDS_TOTAL) {
        // Tied after four: one extra end, hammer to whoever did not score last.
        match.lastEndNote += '  ·  Tied — extra end!';
      }
      match.phase = 'endScore';
    }
    return;
  }
  match.turnTeam = nextThrower(match);
  match.phase = 'aim';
  cpuTimer = 0;
  const counting = countStones(match.stones);
  if (counting.team >= 0) {
    say(`${TEAMS[counting.team].name} lying ${counting.count} — ${TEAMS[match.turnTeam].name} to throw`, 2.2);
  }
}

function update(dt) {
  match.time += dt;
  if (input.muteKey) say(toggleMute() ? 'Sound off' : 'Sound on', 1.2);

  switch (match.phase) {
    case 'title':
      if (input.confirm) startMatch();
      break;

    case 'aim': {
      if (match.turnTeam === 0) {
        if (!match.demo) match.aimY = clamp(input.mouseY, SHEET.top + 30, SHEET.bottom - 30);
        if (input.turnKey !== 0) match.turn = input.turnKey;
        if (input.pressed) {
          match.phase = 'charge';
          chargeStart = match.time;
          match.power = 0;
        }
      } else {
        cpuTimer += dt;
        if (!cpuPlan) {
          cpuPlan = planCpuShot(match);
          match.aimY = cpuPlan.aimY;
          match.turn = cpuPlan.turn;
          say(`Frostbite calls: ${cpuPlan.call}`, 2.4);
        }
        if (cpuTimer > 1.5) {
          const plan = cpuPlan;
          cpuPlan = null;
          throwStone(1, plan.aimY, plan.power, plan.turn);
        }
      }
      break;
    }

    case 'charge': {
      match.aimY = clamp(input.mouseY, SHEET.top + 30, SHEET.bottom - 30);
      if (input.turnKey !== 0) match.turn = input.turnKey;
      match.power = Math.min(1, (match.time - chargeStart) / CHARGE_SECONDS);
      if (input.released || match.power >= 1) {
        throwStone(0, match.aimY, Math.max(0.04, match.power), match.turn);
      }
      break;
    }

    case 'slide': {
      match.sweeping = match.turnTeam === 0 && input.held
        && match.running && match.running.moving;
      const steps = 3;
      for (let i = 0; i < steps; i++) {
        const hits = stepStones(match.stones, dt / steps, match.sweeping, match.running);
        for (const hit of hits) clack(hit.strength);
      }
      const speed = match.running ? speedOf(match.running) : 0;
      slideSound(speed, match.sweeping);
      if (!anyMoving(match.stones)) {
        slideQuietFor += dt;
        if (slideQuietFor > 0.55) afterSlide();
      } else {
        slideQuietFor = 0;
      }
      break;
    }

    case 'endScore':
      if (input.confirm) {
        match.end++;
        startEnd();
      }
      break;

    case 'matchOver':
      if (input.confirm) startMatch();
      break;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  update(dt);
  const { scale, offsetX, offsetY } = viewTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#071018';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawScene(ctx, match);
  clearFrameInput();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// Screenshot staging (?demo=1|2|3): real game states, arranged so a still
// frame shows the house, both teams' stones, a brush trail and the board.
function setupDemoScene(demo) {
  if (!demo) return;
  match = newMatch();
  match.demo = true;
  match.end = 3;
  match.hammer = 0;
  match.score = [3, 2];
  match.endScores = [[2, 0], [1, 2]];
  match.thrown = [5, 5];
  const place = (team, x, y, spin) => {
    const s = makeStone(team, x, y);
    s.spin = spin;
    s.touched = true;
    match.stones.push(s);
    return s;
  };
  place(0, TEE_X - 8, CENTRE_LINE_Y - 20, 0.6);          // Aurora shot stone
  place(1, TEE_X + 44, CENTRE_LINE_Y + 30, 2.1);         // Frostbite counter
  place(0, TEE_X - 66, CENTRE_LINE_Y + 58, 4.0);
  place(1, TEE_X - 118, CENTRE_LINE_Y - 74, 1.2);        // guard
  place(0, TEE_X - 210, CENTRE_LINE_Y + 18, 5.3);        // long guard
  place(1, TEE_X + 96, CENTRE_LINE_Y - 52, 3.4);
  place(0, TEE_X + 70, CENTRE_LINE_Y + 96, 0.2);
  place(1, TEE_X - 40, CENTRE_LINE_Y + 118, 2.8);

  if (demo === '1') {
    // Mid-slide: a running Aurora stone with sweepers and a swept trail.
    match.phase = 'slide';
    match.turnTeam = 0;
    const runner = place(0, 700, CENTRE_LINE_Y - 64, 1.9);
    runner.moving = true;
    runner.vx = 210;
    runner.vy = 22;
    runner.turn = 1;
    for (let i = 0; i <= 46; i++) {
      const t = i / 46;
      runner.trail.push({
        x: HACK_X + (700 - HACK_X) * t,
        y: CENTRE_LINE_Y - 118 * Math.sin(t * Math.PI * 0.62) + 54 * t * t,
        swept: i > 26,
      });
    }
    match.running = runner;
    match.sweeping = true;
    match.aimY = CENTRE_LINE_Y - 20;
    say('Sweep! Hold to bend the line toward the button', 99);
  } else if (demo === '2') {
    match.phase = 'aim';
    match.turnTeam = 0;
    match.aimY = CENTRE_LINE_Y - 46;
    match.turn = 1;
  } else if (demo === '3') {
    match.phase = 'endScore';
    match.endScores = [[2, 0], [1, 2], [2, 0]];
    match.score = [5, 2];
    match.lastEndNote = 'Aurora scores 2  ·  Aurora 5 — 2 Frostbite';
  }
  match.time = 4.2;
}
