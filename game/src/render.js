// Rendering: the aurora-lit rink, pebbled ice, house, stones with handles,
// sweepers working the brushes, aim guide, power meter and the scoreboard.

import {
  BACK_LINE_X, CENTRE_LINE_Y, CURL_ACCEL, CURL_FULL_SPEED, ENDS_TOTAL, HACK_X,
  HOG_LINE_X, HOUSE_RINGS, ICE_FRICTION, MAX_THROW_SPEED, MIN_THROW_SPEED,
  SHEET, STONE_R, TEAMS, TEE_X, VIEW_H, VIEW_W,
} from './config.js';
import { countStones, stonesLeft } from './state.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

// Deterministic pebble speckle so the ice looks the same every frame.
const pebbles = [];
{
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 900; i++) {
    pebbles.push({
      x: SHEET.left + rand() * (SHEET.right - SHEET.left),
      y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
      r: 0.8 + rand() * 1.7,
      a: 0.05 + rand() * 0.12,
    });
  }
}

export function drawScene(ctx, match) {
  drawBackdrop(ctx, match.time);
  drawSheet(ctx);
  drawHouse(ctx);
  drawLines(ctx);
  drawTrails(ctx, match);
  if (match.phase === 'aim' || match.phase === 'charge') drawAimGuide(ctx, match);
  drawStones(ctx, match);
  drawPeople(ctx, match);
  drawScoreboard(ctx, match);
  drawPromptBar(ctx, match);
  if (match.phase === 'title') drawTitle(ctx, match);
  if (match.phase === 'endScore') drawEndCard(ctx, match);
  if (match.phase === 'matchOver') drawMatchCard(ctx, match);
}

function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#071018');
  sky.addColorStop(0.55, '#0c1d2e');
  sky.addColorStop(1, '#10283c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Aurora ribbons drifting over the far boards.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 32) {
      const y = 34 + band * 22 + Math.sin(x / 210 + time * 0.35 + band * 1.7) * 13;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ['rgba(94,234,190,0.30)', 'rgba(127,212,255,0.22)', 'rgba(190,140,255,0.16)'][band];
    ctx.lineWidth = 13 - band * 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % VIEW_W;
    const y = (i * 67) % 104;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawSheet(ctx) {
  // Boards and the ice itself.
  roundRect(ctx, SHEET.left - 14, SHEET.top - 14, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 28, 18);
  ctx.fillStyle = '#17344c';
  ctx.fill();
  ctx.strokeStyle = '#2c5a80';
  ctx.lineWidth = 3;
  ctx.stroke();

  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#dceef7');
  ice.addColorStop(0.5, '#eef7fb');
  ice.addColorStop(1, '#d7e9f4');
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10);
  ctx.fillStyle = ice;
  ctx.fill();

  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10);
  ctx.clip();
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(120,160,190,${p.a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faint skate arcs worn into the ice.
  ctx.strokeStyle = 'rgba(140,175,205,0.18)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(300 + i * 190, SHEET.bottom + 130, 210 + i * 26, Math.PI * 1.15, Math.PI * 1.62);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHouse(ctx) {
  for (const ring of HOUSE_RINGS) {
    ctx.beginPath();
    ctx.arc(TEE_X, CENTRE_LINE_Y, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,90,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(TEE_X, CENTRE_LINE_Y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#17344c';
  ctx.fill();
}

function drawLines(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(23,52,76,0.55)';
  ctx.lineWidth = 2;
  // Centre line and tee line.
  line(ctx, SHEET.left + 8, CENTRE_LINE_Y, SHEET.right - 8, CENTRE_LINE_Y);
  line(ctx, TEE_X, SHEET.top + 6, TEE_X, SHEET.bottom - 6);
  // Hog line in red, back line behind the house.
  ctx.strokeStyle = 'rgba(200,67,60,0.8)';
  ctx.lineWidth = 5;
  line(ctx, HOG_LINE_X, SHEET.top + 4, HOG_LINE_X, SHEET.bottom - 4);
  ctx.strokeStyle = 'rgba(23,52,76,0.7)';
  ctx.lineWidth = 3;
  line(ctx, BACK_LINE_X, SHEET.top + 4, BACK_LINE_X, SHEET.bottom - 4);
  // The hack: two footholds the thrower pushes from.
  ctx.fillStyle = '#17344c';
  roundRect(ctx, HACK_X - 26, CENTRE_LINE_Y - 26, 30, 13, 4); ctx.fill();
  roundRect(ctx, HACK_X - 26, CENTRE_LINE_Y + 13, 30, 13, 4); ctx.fill();
  ctx.fillStyle = 'rgba(23,52,76,0.75)';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_LINE_X, SHEET.top + 22);
  ctx.fillText('BACK LINE', BACK_LINE_X - 6, SHEET.top + 22);
  ctx.fillText('THE HOUSE', TEE_X, SHEET.bottom - 12);
  ctx.restore();
}

function drawTrails(ctx, match) {
  for (const s of match.stones) {
    if (!s.trail || s.trail.length < 2) continue;
    for (let i = 1; i < s.trail.length; i++) {
      const a = s.trail[i - 1];
      const b = s.trail[i];
      ctx.strokeStyle = b.swept ? 'rgba(255,180,84,0.55)' : 'rgba(110,155,190,0.30)';
      ctx.lineWidth = b.swept ? 9 : 5;
      ctx.lineCap = 'round';
      line(ctx, a.x, a.y, b.x, b.y);
    }
  }
}

// Dotted forecast of the shot at the current aim and a draw-weight pace,
// bending with the chosen turn so the player can read the curl.
function drawAimGuide(ctx, match) {
  const power = match.phase === 'charge' ? match.power : 0.62;
  const speed0 = MIN_THROW_SPEED + power * (MAX_THROW_SPEED - MIN_THROW_SPEED);
  const dy = match.aimY - CENTRE_LINE_Y;
  const dx = TEE_X - HACK_X;
  const len = Math.hypot(dx, dy);
  let x = HACK_X;
  let y = CENTRE_LINE_Y;
  let vx = (dx / len) * speed0;
  let vy = (dy / len) * speed0;
  ctx.save();
  for (let step = 0; step < 260; step++) {
    const speed = Math.hypot(vx, vy);
    if (speed < 6) break;
    const dt = 0.045;
    const grip = Math.max(0, 1 - speed / CURL_FULL_SPEED);
    const curl = CURL_ACCEL * grip * grip * match.turn;
    vx += ((-vy / speed) * curl - (vx / speed) * ICE_FRICTION) * dt;
    vy += ((vx / speed) * curl - (vy / speed) * ICE_FRICTION) * dt;
    x += vx * dt;
    y += vy * dt;
    if (step % 4 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(23,52,76,0.55)';
      ctx.fill();
    }
    if (x > SHEET.right - 10) break;
  }
  // Rest marker where the forecast stops.
  ctx.beginPath();
  ctx.arc(x, y, STONE_R, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(23,52,76,0.65)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  // Broom target where the skip is calling the shot.
  ctx.strokeStyle = TEAMS[match.turnTeam].accent;
  ctx.lineWidth = 3;
  line(ctx, TEE_X - 12, match.aimY, TEE_X + 12, match.aimY);
  line(ctx, TEE_X, match.aimY - 12, TEE_X, match.aimY + 12);
  ctx.restore();
}

function drawStones(ctx, match) {
  const counting = countStones(match.stones);
  const sorted = [...match.stones].filter((s) => s.live).sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(ctx, s, counting.shot === s);
}

function drawStone(ctx, s, isShot) {
  const team = TEAMS[s.team];
  ctx.save();
  // Soft shadow on the ice.
  ctx.beginPath();
  ctx.ellipse(s.x + 3, s.y + 6, STONE_R + 2, STONE_R * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(40,80,110,0.28)';
  ctx.fill();
  // Granite body.
  const body = ctx.createRadialGradient(s.x - 5, s.y - 6, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#9fb2c0');
  body.addColorStop(0.65, '#64798a');
  body.addColorStop(1, '#3d5064');
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Coloured running band and handle, rotating with the stone's turn.
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R - 4.5, 0, Math.PI * 2);
  ctx.fillStyle = team.stone;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R - 8.5, 0, Math.PI * 2);
  ctx.fillStyle = team.stoneLight;
  ctx.fill();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.spin);
  ctx.fillStyle = team.stoneDark;
  roundRect(ctx, -9, -3.2, 18, 6.4, 3.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#eef4f8';
  ctx.fill();
  ctx.restore();
  if (isShot) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(s.x, s.y, STONE_R + 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,180,84,0.9)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}

// Little rink-side figures: the skip calling the shot by the house, two
// sweepers who chase the running stone with their brushes working.
function drawPeople(ctx, match) {
  const team = TEAMS[match.turnTeam];
  drawFigure(ctx, TEE_X + 168, match.aimY, team.jacket, team.accent, false, match.time);
  if (match.running && match.running.moving) {
    const s = match.running;
    const work = match.sweeping ? Math.sin(match.time * 26) * 7 : 0;
    drawFigure(ctx, s.x + 34, s.y - 34 + work * 0.4, team.jacket, team.accent, true, match.time);
    drawFigure(ctx, s.x + 34, s.y + 34 - work * 0.4, team.jacket, team.accent, true, match.time + 2);
    if (match.sweeping) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,180,84,0.75)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      line(ctx, s.x + 26, s.y - 22 + work, s.x + 6, s.y - 6);
      line(ctx, s.x + 26, s.y + 22 - work, s.x + 6, s.y + 6);
      ctx.restore();
    }
  } else if (match.phase === 'aim' || match.phase === 'charge') {
    drawFigure(ctx, HACK_X - 34, CENTRE_LINE_Y + 30, team.jacket, team.accent, false, match.time);
  }
}

function drawFigure(ctx, x, y, jacket, accent, sweeping, time) {
  const bob = Math.sin(time * (sweeping ? 14 : 2.4)) * (sweeping ? 2.2 : 1.1);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.beginPath();
  ctx.ellipse(2, 17, 13, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(40,80,110,0.3)';
  ctx.fill();
  // Legs, jacket, head with a team toque.
  ctx.fillStyle = '#22303e';
  roundRect(ctx, -8, 4, 6, 14, 3); ctx.fill();
  roundRect(ctx, 3, 4, 6, 14, 3); ctx.fill();
  ctx.fillStyle = jacket;
  roundRect(ctx, -11, -14, 22, 21, 8); ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-11, -3, 22, 4);
  ctx.beginPath();
  ctx.arc(0, -21, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b48f';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -24, 8.4, Math.PI, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.restore();
}

function drawScoreboard(ctx, match) {
  ctx.save();
  roundRect(ctx, 56, 18, 1168, 84, 14);
  ctx.fillStyle = 'rgba(10,28,44,0.92)';
  ctx.fill();
  ctx.strokeStyle = '#2c5a80';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#eef4f8';
  ctx.font = `700 25px ${FONT}`;
  ctx.fillText('AURORA CURLING CLUB', 82, 52);
  ctx.font = `500 15px ${FONT}`;
  ctx.fillStyle = '#9fc3dd';
  ctx.fillText(`End ${Math.min(match.end, ENDS_TOTAL)} of ${ENDS_TOTAL}   ·   Hammer: ${TEAMS[match.hammer].name}`, 82, 78);

  // Per-end scores, curling-club style.
  const colX = 560;
  ctx.font = `600 14px ${FONT}`;
  ctx.fillStyle = '#9fc3dd';
  ctx.textAlign = 'center';
  for (let e = 0; e < ENDS_TOTAL; e++) ctx.fillText(String(e + 1), colX + e * 44, 40);
  ctx.fillText('TOTAL', colX + ENDS_TOTAL * 44 + 18, 40);
  TEAMS.forEach((team, i) => {
    const y = 62 + i * 26;
    ctx.textAlign = 'left';
    ctx.fillStyle = team.stone;
    ctx.beginPath(); ctx.arc(452, y - 5, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef4f8';
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText(team.name, 468, y);
    ctx.textAlign = 'center';
    ctx.font = `600 17px ${FONT}`;
    for (let e = 0; e < ENDS_TOTAL; e++) {
      const v = match.endScores[e] ? match.endScores[e][i] : null;
      ctx.fillStyle = v === null ? '#41617e' : '#eef4f8';
      ctx.fillText(v === null ? '·' : String(v), colX + e * 44, y);
    }
    ctx.fillStyle = team.accent;
    ctx.font = `800 21px ${FONT}`;
    ctx.fillText(String(match.score[i]), colX + ENDS_TOTAL * 44 + 18, y);
  });

  // Stones remaining, as little handles in a row.
  TEAMS.forEach((team, i) => {
    const y = 56 + i * 26;
    for (let k = 0; k < stonesLeft(match, i); k++) {
      ctx.beginPath();
      ctx.arc(1010 + k * 24, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = team.stone;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  });
  ctx.restore();
}

function drawPromptBar(ctx, match) {
  ctx.save();
  roundRect(ctx, 56, 664, 1168, 42, 12);
  ctx.fillStyle = 'rgba(10,28,44,0.92)';
  ctx.fill();
  ctx.strokeStyle = '#2c5a80';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#eef4f8';
  ctx.font = `600 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(promptText(match), 82, 691);

  if (match.phase === 'charge') {
    // Weight meter: draw weight sits in the green, take-out weight in the red.
    const x = 830;
    const w = 330;
    roundRect(ctx, x, 676, w, 18, 9);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5eeabe');
    grad.addColorStop(0.62, '#ffd166');
    grad.addColorStop(1, '#e4572e');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.fillStyle = 'rgba(7,16,24,0.55)';
    ctx.fillRect(x + match.power * w, 676, w - match.power * w, 18);
    ctx.fillStyle = '#eef4f8';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(weightLabel(match.power), x - 12, 690);
  } else if (match.phase === 'aim') {
    ctx.textAlign = 'right';
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = '#9fc3dd';
    ctx.fillText(`Turn: ${match.turn > 0 ? 'in-turn ↷ bends down' : 'out-turn ↶ bends up'}  (A / D)`, 1198, 691);
  }
  ctx.restore();
}

function promptText(match) {
  if (match.message && match.time < match.messageUntil) return match.message;
  switch (match.phase) {
    case 'title': return 'Click or press Enter to step onto the ice';
    case 'aim': return match.turnTeam === 0
      ? 'Move the mouse to call the line — hold mouse or Space to set weight'
      : 'Frostbite skip is reading the house…';
    case 'charge': return 'Release to throw — draw weight stops in the house, red is take-out weight';
    case 'slide': return match.turnTeam === 0
      ? 'Hold mouse or Space to SWEEP — straighter and farther!'
      : 'Frostbite stone running…';
    case 'endScore': return 'Click or press Enter for the next end';
    case 'matchOver': return 'Click or press Enter to play again';
    default: return '';
  }
}

function weightLabel(power) {
  if (power < 0.42) return 'GUARD weight';
  if (power < 0.72) return 'DRAW weight';
  if (power < 0.88) return 'HIT weight';
  return 'PEEL weight';
}

function drawTitle(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,16,24,0.55)';
  ctx.fillRect(0, 110, VIEW_W, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eef4f8';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('AURORA CURLING CLUB', VIEW_W / 2, 268);
  ctx.font = `500 21px ${FONT}`;
  ctx.fillStyle = '#bfe0f2';
  ctx.fillText('Four ends against the Frostbite skip. Closest stone counts, hammer throws last.', VIEW_W / 2, 308);
  ctx.font = `500 18px ${FONT}`;
  const lines = [
    'Mouse — call the line        A / D — choose the turn (curl)',
    'Hold mouse or Space — set the weight, release to throw',
    'While your stone runs, hold to sweep: straighter, farther, bend the line',
    'Draw around guards, freeze on their stone, or peel it out with red weight',
  ];
  lines.forEach((text, i) => ctx.fillText(text, VIEW_W / 2, 362 + i * 32));
  const pulse = 0.65 + Math.sin(match.time * 3.2) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffb454';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('Click to play', VIEW_W / 2, 548);
  ctx.restore();
}

function drawEndCard(ctx, match) {
  card(ctx, `End ${match.endScores.length} complete`, match.lastEndNote, 'Click for the next end');
}

function drawMatchCard(ctx, match) {
  const won = match.score[0] > match.score[1];
  card(
    ctx,
    won ? 'Aurora wins the bonspiel!' : 'Frostbite takes it',
    `Final score  Aurora ${match.score[0]} — ${match.score[1]} Frostbite`,
    'Click to play again',
  );
}

function card(ctx, title, body, foot) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,16,24,0.45)';
  ctx.fillRect(0, 110, VIEW_W, 540);
  roundRect(ctx, VIEW_W / 2 - 330, 262, 660, 196, 18);
  ctx.fillStyle = 'rgba(10,28,44,0.96)';
  ctx.fill();
  ctx.strokeStyle = '#ffb454';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eef4f8';
  ctx.font = `800 38px ${FONT}`;
  ctx.fillText(title, VIEW_W / 2, 330);
  ctx.font = `500 20px ${FONT}`;
  ctx.fillStyle = '#bfe0f2';
  ctx.fillText(body, VIEW_W / 2, 372);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = '#ffb454';
  ctx.fillText(foot, VIEW_W / 2, 420);
  ctx.restore();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
