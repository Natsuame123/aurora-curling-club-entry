// Mouse and keyboard input, translated into logical rink coordinates.
// Events are queued as simple flags the main loop polls each frame.

import { VIEW_H, VIEW_W } from './config.js';

export const input = {
  mouseX: VIEW_W / 2,
  mouseY: VIEW_H / 2,
  held: false,        // mouse button or Space currently down
  pressed: false,     // went down since last frame
  released: false,    // came up since last frame
  confirm: false,     // Enter or a click on a card screen
  turnKey: 0,         // -1 / +1 from A / D this frame
  muteKey: false,
};

let scale = 1;
let offsetX = 0;
let offsetY = 0;

export function fitCanvas(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  offsetX = (canvas.width - VIEW_W * scale) / 2;
  offsetY = (canvas.height - VIEW_H * scale) / 2;
  return { scale, offsetX, offsetY, dpr };
}

export function viewTransform() {
  return { scale, offsetX, offsetY };
}

function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  input.mouseX = (px - offsetX) / scale;
  input.mouseY = (py - offsetY) / scale;
}

export function attachInput(canvas, onFirstGesture) {
  let gestured = false;
  const gesture = () => {
    if (!gestured) { gestured = true; onFirstGesture(); }
  };
  canvas.addEventListener('pointermove', (e) => toLogical(canvas, e.clientX, e.clientY));
  canvas.addEventListener('pointerdown', (e) => {
    gesture();
    toLogical(canvas, e.clientX, e.clientY);
    input.held = true;
    input.pressed = true;
    input.confirm = true;
  });
  window.addEventListener('pointerup', () => {
    if (input.held) input.released = true;
    input.held = false;
  });
  window.addEventListener('keydown', (e) => {
    gesture();
    if (e.code === 'Space') {
      e.preventDefault();
      if (!input.held) { input.held = true; input.pressed = true; }
    } else if (e.code === 'Enter') {
      input.confirm = true;
    } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
      input.turnKey = -1;
    } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
      input.turnKey = 1;
    } else if (e.code === 'KeyM') {
      input.muteKey = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      if (input.held) input.released = true;
      input.held = false;
    }
  });
}

export function clearFrameInput() {
  input.pressed = false;
  input.released = false;
  input.confirm = false;
  input.turnKey = 0;
  input.muteKey = false;
}
