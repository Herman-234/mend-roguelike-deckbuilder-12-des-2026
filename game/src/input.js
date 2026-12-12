// Ember Kitchen — mouse + keyboard. Clicks hit-test the regions render.js
// registered last frame (topmost last), keys mirror the same actions.

export function createInput(canvas, state, dispatch) {
  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
    return {
      x: (px - (state.viewOx || 0)) / (state.viewScale || 1),
      y: (py - (state.viewOy || 0)) / (state.viewScale || 1),
    };
  }

  canvas.addEventListener('pointermove', (ev) => {
    const p = toGame(ev);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
  });

  canvas.addEventListener('pointerdown', (ev) => {
    const p = toGame(ev);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    const regions = state.regions || [];
    for (let i = regions.length - 1; i >= 0; i--) {
      const r = regions[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        dispatch(r.action, r.data);
        return;
      }
    }
    dispatch('emptyClick', null);
  });

  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    if (key >= '1' && key <= '9') dispatch('numberKey', Number(key) - 1);
    else if (key === 'e' || key === ' ') { ev.preventDefault(); dispatch('endTurn', null); }
    else if (key === 'escape') dispatch('escape', null);
    else if (key === 'd') dispatch('deck', null);
    else if (key === 'h') dispatch('help', null);
    else if (key === 'm') dispatch('mute', null);
    else if (key === 'enter') dispatch('confirm', null);
  });
}
