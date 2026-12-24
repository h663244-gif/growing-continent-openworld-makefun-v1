// Keyboard and pointer input. Movement keys are polled each frame;
// action keys queue one-shot events the main loop drains, so a key press
// is never lost between frames and never fires twice.

export function createInput() {
  const held = new Set();
  const queued = [];
  const moveCodes = new Set([
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
  ]);
  const actionCodes = new Set([
    "KeyE",
    "KeyF",
    "Space",
    "KeyM",
    "KeyH",
    "KeyP",
    "KeyQ",
    "KeyN",
    "Enter",
    "Escape",
  ]);

  function onKeyDown(event) {
    if (moveCodes.has(event.code) || event.code === "Space") event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    if (actionCodes.has(event.code)) queued.push(event.code);
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onBlur() {
    held.clear();
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  return {
    held,
    drainActions() {
      const actions = queued.slice();
      queued.length = 0;
      return actions;
    },
    moveVector() {
      let x = 0;
      let y = 0;
      if (held.has("KeyA") || held.has("ArrowLeft")) x -= 1;
      if (held.has("KeyD") || held.has("ArrowRight")) x += 1;
      if (held.has("KeyW") || held.has("ArrowUp")) y -= 1;
      if (held.has("KeyS") || held.has("ArrowDown")) y += 1;
      const length = Math.hypot(x, y);
      if (length > 0) {
        x /= length;
        y /= length;
      }
      return { x, y, active: length > 0 };
    },
    sprinting() {
      return held.has("ShiftLeft") || held.has("ShiftRight");
    },
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    },
  };
}
