// input.js — keyboard and mouse state for Lumen.
// One clear job: turn raw DOM events into a clean per-frame input snapshot
// (held keys, pressed-once keys, mouse position and buttons).

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys pressed since the last snapshot
  const mouse = { x: 640, y: 360, down: false, clicked: false, clickX: 0, clickY: 0 };

  // Normalise every key to lower case so 'Enter', 'Escape' and the
  // arrow keys match the names the game checks ('enter', 'arrowup', ...).
  function keyName(e) {
    return e.key.toLowerCase();
  }

  function onKeyDown(e) {
    const k = keyName(e);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
    }
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  }

  function onKeyUp(e) {
    keys.delete(keyName(e));
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(e) {
    onMouseMove(e);
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // Movement vector from WASD or arrow keys, normalised.
  function moveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  function isDown(name) {
    return keys.has(name);
  }

  function wasPressed(name) {
    return pressed.has(name);
  }

  function endFrame() {
    pressed.clear();
    mouse.clicked = false;
  }

  return { keys, mouse, moveVector, isDown, wasPressed, endFrame };
}
