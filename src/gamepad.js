// @ts-check
export function stickVector(dx, dy, radius, dead = 0.16) {
  const m = Math.hypot(dx, dy) / Math.max(1, radius);
  if (m <= dead) return { x: 0, y: 0 };
  const gain = Math.min(1, (m - dead) / (1 - dead)),
    len = Math.hypot(dx, dy);
  return { x: (dx / len) * gain, y: (dy / len) * gain };
}
export function contextAction(s) {
  if (s.refueling) return 'stopFuel';
  if (s.repairing) return 'stopRepair';
  if (s.mode === 'ride') return 'request';
  if (s.mode === 'interior') return 'interact';
  if (s.mode === 'drive') {
    if (s.fuel) return 'fuel';
    if (s.repair) return 'repair';
    return 'none';
  }
  if (s.board) return 'board';
  return 'interact';
}
export function bindStick(el, knob, onChange) {
  let pointer = null;
  const clear = () => {
    pointer = null;
    knob.style.transform = 'translate(-50%,-50%)';
    onChange({ x: 0, y: 0 });
  };
  const move = (e) => {
    if (e.pointerId !== pointer) return;
    const r = el.getBoundingClientRect(),
      radius = Math.min(r.width, r.height) * 0.36,
      v = stickVector(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, radius);
    knob.style.transform =
      'translate(-50%,-50%) translate(' + v.x * radius + 'px,' + v.y * radius + 'px)';
    onChange(v);
  };
  el.addEventListener('pointerdown', (e) => {
    if (pointer !== null || e.button !== 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    move(e);
  });
  el.addEventListener('pointermove', move);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(event, (e) => {
      if (e.pointerId === pointer) clear();
    });
  window.addEventListener('blur', clear);
  return clear;
}

// The brake is a held input, not a click. Cancel only when B was pressed outside the driving mode.
export function secondaryAction(mode) {
  return mode === 'drive' ? 'brake' : 'cancel';
}
export function bindSecondary(el, getMode, onBrake, onCancel) {
  let pointer = null,
    action = null;
  const release = () => {
    const old = pointer;
    pointer = null;
    action = null;
    onBrake(false);
    if (old !== null && el.hasPointerCapture(old)) el.releasePointerCapture(old);
  };
  el.addEventListener('pointerdown', (e) => {
    if (pointer !== null || e.button !== 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    action = secondaryAction(getMode());
    el.setPointerCapture(pointer);
    if (action === 'brake') onBrake(true);
  });
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pointer) return;
    const cancel = action === 'cancel' && secondaryAction(getMode()) === 'cancel';
    release();
    if (cancel) onCancel();
  });
  for (const ev of ['pointercancel', 'lostpointercapture'])
    el.addEventListener(ev, (e) => {
      if (e.pointerId === pointer) release();
    });
  el.addEventListener('click', (e) => {
    if (e.detail === 0 && secondaryAction(getMode()) === 'cancel') onCancel();
  });
  return release;
}

/**
 * Botão de segurar (acelerador): ativo enquanto o dedo está nele, só quando `enabled()`.
 * @param {HTMLElement} el
 * @param {() => boolean} enabled
 * @param {(held: boolean) => void} onHold
 */
export function bindHold(el, enabled, onHold) {
  let pointer = null;
  const release = () => {
    if (pointer === null) return;
    const old = pointer;
    pointer = null;
    onHold(false);
    if (el.hasPointerCapture(old)) el.releasePointerCapture(old);
  };
  el.addEventListener('pointerdown', (e) => {
    if (pointer !== null || e.button !== 0 || !enabled()) return;
    e.preventDefault();
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    onHold(true);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(ev, (/** @type {any} */ e) => {
      if (e.pointerId === pointer) release();
    });
  window.addEventListener('blur', release);
  return release;
}
