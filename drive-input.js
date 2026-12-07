"use strict";

function drivingInput(buttons, isDriving, onPause) {
  const bindings = {ArrowUp:"north", KeyW:"north", ArrowRight:"east", KeyD:"east",
    ArrowDown:"south", KeyS:"south", ArrowLeft:"west", KeyA:"west", Space:"stop"};
  const directions = {north:0, east:1, south:2, west:3};
  const held = new Map();
  const state = {direction:null, moving:false, stop:false, version:0};

  function refresh() {
    const actions = [...held.values()];
    state.stop = actions.includes("stop");
    state.moving = actions.some(action => action in directions);
    for (const button of buttons)
      button.setAttribute("aria-pressed", String(actions.includes(button.dataset.steer)));
  }
  function request(action) {
    state.direction = directions[action] ?? null;
    state.version++;
  }
  function press(id, action) {
    if (held.get(id) === action) return;
    held.delete(id);
    held.set(id, action);
    request(action);
    refresh();
  }
  function release(id) {
    const previous = held.get(id);
    if (!held.delete(id)) return;
    refresh();
    if (previous === "stop" && !state.stop && state.moving)
      request([...held.values()].at(-1));
  }
  function clear() {
    held.clear();
    request(null);
    refresh();
  }
  window.addEventListener("keydown", event => {
    if (event.altKey || event.metaKey || event.ctrlKey || document.querySelector("dialog[open]")) return;
    if (event.code === "KeyP" || event.code === "Escape") {
      if ((isDriving() || document.body.classList.contains("paused")) && !event.repeat) {
        event.preventDefault();
        onPause();
      }
      return;
    }
    const code = event.code || event.key, action = bindings[code] || bindings[event.key];
    if (!isDriving() || !action) return;
    if (action === "stop" && event.target.closest?.("button:not([data-steer]),a,select,input")) return;
    event.preventDefault();
    if (!event.repeat) press(code,action);
  });
  window.addEventListener("keyup", event => {
    const id = event.code || event.key;
    if (held.has(id)) { event.preventDefault(); release(id); }
  });
  const pad = buttons[0].parentElement;
  const buttonAt = element => element?.closest?.("button[data-steer]");
  pad.addEventListener("pointerdown", event => {
    const b = buttonAt(event.target);
    if (!b || !isDriving() || event.button !== 0) return;
    event.preventDefault();
    pad.setPointerCapture(event.pointerId);
    press(event.pointerId,b.dataset.steer);
  });
  pad.addEventListener("pointermove", event => {
    if (!pad.hasPointerCapture(event.pointerId) || !isDriving()) return;
    const hit = document.elementFromPoint(event.clientX,event.clientY);
    const b = buttonAt(hit);
    if (b && pad.contains(b)) press(event.pointerId,b.dataset.steer);
    else if (!pad.contains(hit)) release(event.pointerId);
  });
  for (const type of ["pointerup","pointercancel","lostpointercapture"])
    pad.addEventListener(type, e => release(e.pointerId));
  pad.addEventListener("contextmenu", e => e.preventDefault());
  window.addEventListener("blur",clear);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });
  clear();
  return {state,clear};
}
