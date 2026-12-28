// Teclado, control táctil flotante y gamepad.
export function createInput(surface, stick, dashBtn) {
  const keys = new Set();
  const state = { x: 0, z: 0, dash: false };
  let touch = null, dashQueued = false;
  const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };

  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'BUTTON') return;
    if (MAP[e.code]) { keys.add(MAP[e.code]); e.preventDefault(); }
    if (e.code === 'Space' || e.code.startsWith('Shift')) { if (!e.repeat) dashQueued = true; e.preventDefault(); }
  });
  addEventListener('keyup', (e) => { if (MAP[e.code]) keys.delete(MAP[e.code]); });
  addEventListener('blur', () => keys.clear());

  const knob = stick.firstElementChild, R = 52;
  const end = (e) => { if (touch && e.pointerId === touch.id) { touch = null; stick.hidden = true; } };
  surface.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') document.documentElement.classList.add('touch');
    if (touch) return;
    touch = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, z: 0 };
    try { surface.setPointerCapture(e.pointerId); } catch { /* nada */ }
    stick.hidden = false;
    stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px';
    knob.style.transform = '';
  });
  surface.addEventListener('pointermove', (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    const dx = e.clientX - touch.x0, dy = e.clientY - touch.y0, d = Math.hypot(dx, dy) || 1, k = Math.min(d, R) / d;
    touch.x = (dx * k) / R; touch.z = (dy * k) / R;
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  });
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
  dashBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); dashQueued = true; });

  return {
    read() {
      let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), z = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
      if (touch) { x = touch.x; z = touch.z; }
      const pad = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
      if (pad && Math.hypot(pad.axes[0], pad.axes[1]) > 0.2) { x = pad.axes[0]; z = pad.axes[1]; }
      if (pad && pad.buttons[0]?.pressed) dashQueued = true;
      state.x = x; state.z = z; state.dash = dashQueued;
      return state;
    },
    consume() { dashQueued = false; state.dash = false; },
    clear() { keys.clear(); dashQueued = false; touch = null; stick.hidden = true; },
  };
}
