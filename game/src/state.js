// Match state and scoring: ends, hammer, whose stone is shot, and who counts.

import { ENDS_TOTAL, HOUSE_RADIUS, STONES_PER_END, TEE_X, CENTRE_LINE_Y } from './config.js';

export function newMatch() {
  return {
    phase: 'title',        // title | aim | charge | slide | endScore | matchOver
    end: 1,
    hammer: 1,             // CPU throws last in the first end, player has the plan
    score: [0, 0],
    endScores: [],         // per-end [aurora, frostbite]
    thrown: [0, 0],        // stones thrown this end, per team
    turnTeam: 0,
    stones: [],
    running: null,
    aimY: CENTRE_LINE_Y,
    turn: 1,
    power: 0,
    sweeping: false,
    message: '',
    messageUntil: 0,
    lastEndNote: '',
    time: 0,
  };
}

// The team without hammer throws first; then sides alternate stone by stone.
export function nextThrower(match) {
  const first = 1 - match.hammer;
  const total = match.thrown[0] + match.thrown[1];
  return total % 2 === 0 ? first : match.hammer;
}

export function endFinished(match) {
  return match.thrown[0] >= STONES_PER_END && match.thrown[1] >= STONES_PER_END;
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - TEE_X, stone.y - CENTRE_LINE_Y);
}

// Stones counting right now: every stone of the shot team closer than the
// opponent's best, provided it is touching the house.
export function countStones(stones) {
  const inHouse = stones
    .filter((s) => s.live && distanceToButton(s) <= HOUSE_RADIUS + 15)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (inHouse.length === 0) return { team: -1, count: 0, shot: null };
  const shotTeam = inHouse[0].team;
  let count = 0;
  for (const s of inHouse) {
    if (s.team !== shotTeam) break;
    count++;
  }
  return { team: shotTeam, count, shot: inHouse[0] };
}

// Close an end: bank the points, hand hammer to the team that did not score.
export function closeEnd(match) {
  const { team, count } = countStones(match.stones);
  const gained = [0, 0];
  if (team >= 0 && count > 0) {
    gained[team] = count;
    match.score[team] += count;
    match.hammer = 1 - team;
  }
  match.endScores.push(gained);
  return { team, count };
}

export function matchWinner(match) {
  if (match.end < ENDS_TOTAL) return -1;
  if (match.score[0] === match.score[1]) return 2; // tied: an extra end decides
  return match.score[0] > match.score[1] ? 0 : 1;
}

export function stonesLeft(match, team) {
  return STONES_PER_END - match.thrown[team];
}
