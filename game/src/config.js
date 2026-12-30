// Aurora Curling Club — rink geometry, physics constants and team colours.
// The sheet is drawn in a fixed 1280x720 logical space and letterboxed to the window.
// Play runs left to right: the hack sits on the left, the house on the right.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Sheet bounds inside the logical view (the pebbled ice the stones slide on).
export const SHEET = { left: 56, right: 1224, top: 128, bottom: 648 };
export const SHEET_CY = (SHEET.top + SHEET.bottom) / 2;

// Key lines, in logical x coordinates.
export const HACK_X = 118;          // where a stone is released
export const HOG_LINE_X = 392;      // a stone must fully cross this to stay in play
export const TEE_X = 1032;          // centre of the house (the button)
export const BACK_LINE_X = 1188;    // stones past this are out
export const CENTRE_LINE_Y = SHEET_CY;

// The house: four concentric rings, radii in logical pixels.
export const HOUSE_RINGS = [
  { r: 132, fill: '#2e6fb7' },   // 12-foot
  { r: 92, fill: '#eef4f8' },    // 8-foot
  { r: 54, fill: '#c8433c' },    // 4-foot
  { r: 17, fill: '#eef4f8' },    // button
];
export const HOUSE_RADIUS = HOUSE_RINGS[0].r;

export const STONE_R = 15;

// Match shape: four ends, eight stones a side per end, hammer to the end loser.
export const ENDS_TOTAL = 4;
export const STONES_PER_END = 8;

// Physics, tuned so a draw weight throw (about 62% power) stops in the house.
export const ICE_FRICTION = 95;        // px/s^2 of deceleration on clean ice
export const SWEEP_FRICTION = 78;      // sweeping melts a film of water: less drag
export const CURL_ACCEL = 30;          // peak sideways acceleration from the turn
export const CURL_FULL_SPEED = 260;    // curl fades in as the stone slows below this
export const SWEEP_CURL_FACTOR = 0.35; // sweeping mostly straightens the line
export const RESTITUTION = 0.94;       // stone-on-stone bounce, granite is lively
export const STOP_SPEED = 4;           // below this a stone is at rest
export const MIN_THROW_SPEED = 210;
export const MAX_THROW_SPEED = 560;
export const CHARGE_SECONDS = 1.35;    // hold time from softest to hardest weight

export const TEAMS = [
  {
    id: 'you',
    name: 'Aurora',
    skip: 'You',
    stone: '#d64541',
    stoneDark: '#9c2b28',
    stoneLight: '#f0837d',
    jacket: '#274b73',
    accent: '#ffb454',
  },
  {
    id: 'cpu',
    name: 'Frostbite',
    skip: 'CPU Skip',
    stone: '#f2c230',
    stoneDark: '#b98d14',
    stoneLight: '#ffe08a',
    jacket: '#3c3f4a',
    accent: '#7fd4ff',
  },
];
