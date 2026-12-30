// The Frostbite skip: reads the house, picks a call (draw, guard, freeze or
// take-out), then throws it with human-ish error that tightens late in an end.

import {
  CENTRE_LINE_Y, HACK_X, HOUSE_RADIUS, ICE_FRICTION, MAX_THROW_SPEED,
  MIN_THROW_SPEED, STONE_R, TEE_X,
} from './config.js';
import { countStones, distanceToButton } from './state.js';

// Speed whose stopping distance on clean ice is `dist` (v^2 = 2 * friction * d).
function speedForDistance(dist) {
  return Math.sqrt(2 * ICE_FRICTION * Math.max(0, dist));
}

function clampPower(speed) {
  return Math.min(1, Math.max(0, (speed - MIN_THROW_SPEED) / (MAX_THROW_SPEED - MIN_THROW_SPEED)));
}

// Choose a target point and weight for the CPU's next stone.
// Returns { aimY, power, turn, call } in the same terms the player uses.
export function planCpuShot(match) {
  const cpu = 1;
  const live = match.stones.filter((s) => s.live);
  const mine = live.filter((s) => s.team === cpu);
  const theirs = live.filter((s) => s.team !== cpu);
  const counting = countStones(match.stones);
  const stonesThrown = match.thrown[0] + match.thrown[1];
  const late = stonesThrown >= 11;

  const theirShot = theirs
    .filter((s) => distanceToButton(s) <= HOUSE_RADIUS + STONE_R)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const myShot = mine
    .filter((s) => distanceToButton(s) <= HOUSE_RADIUS + STONE_R)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];

  let targetX = TEE_X;
  let targetY = CENTRE_LINE_Y;
  let extraSpeed = 0;
  let call = 'Draw to the button';

  if (theirShot && counting.team !== cpu && late) {
    // Take-out: hit their counting stone on the nose with firm weight.
    targetX = theirShot.x;
    targetY = theirShot.y;
    extraSpeed = 118;
    call = 'Take-out on the shot stone';
  } else if (theirShot && counting.team !== cpu && !myShot) {
    // Freeze onto their stone when it sits deep, draw around it when it is open.
    if (distanceToButton(theirShot) < 46) {
      targetX = theirShot.x - STONE_R * 2 - 2;
      targetY = theirShot.y;
      call = 'Freeze onto their stone';
    } else {
      targetX = TEE_X + 26;
      targetY = CENTRE_LINE_Y + (theirShot.y < CENTRE_LINE_Y ? 52 : -52);
      call = 'Draw around the guard';
    }
  } else if (myShot && counting.team === cpu && !late) {
    // Sitting shot early: put a guard in front of the house.
    targetX = TEE_X - HOUSE_RADIUS - 92;
    targetY = CENTRE_LINE_Y + (myShot.y < CENTRE_LINE_Y ? -26 : 26);
    call = 'Guard out front';
  } else if (myShot && counting.team === cpu) {
    targetX = TEE_X + 34;
    targetY = CENTRE_LINE_Y + (myShot.y < CENTRE_LINE_Y ? 58 : -58);
    call = 'Draw for a second counter';
  }

  // Aim off for the curl: the stone bends toward its turn as it slows, so the
  // release line starts on the other side of the target.
  const turn = targetY >= CENTRE_LINE_Y ? -1 : 1;
  const curlAllowance = 34;
  const aimY = targetY - turn * curlAllowance;

  const travel = Math.hypot(targetX - HACK_X, aimY - CENTRE_LINE_Y);
  const speed = speedForDistance(travel) + extraSpeed;

  // Error: shaky early, steadier with the hammer stones.
  const wobble = late ? 7 : 13;
  const aimError = (Math.random() * 2 - 1) * wobble;
  const powerError = (Math.random() * 2 - 1) * (late ? 0.016 : 0.028);

  return {
    aimY: aimY + aimError,
    power: Math.min(1, Math.max(0.05, clampPower(speed) + powerError)),
    turn,
    call,
  };
}
