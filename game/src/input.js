// Ember Lantern — input: the mouse and the keyboard, translated into the game's
// actions. Clicks are tested against the hit regions the renderer registered this
// frame; keys 1-7 play hand cards, E ends the turn, Esc closes the deck viewer.
import { unlockAudio } from './audio.js';

export function createInput(canvas, getHits, onAction) {
  let mouse = { x: -1, y: -1 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function hitAt(x, y) {
    const hits = getHits();
    for (let i = hits.length - 1; i >= 0; i -= 1) {
      const h = hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.action;
    }
    return null;
  }

  canvas.addEventListener('click', (event) => {
    unlockAudio();
    const p = toLogical(event);
    const action = hitAt(p.x, p.y);
    if (action) onAction(action);
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse = p;
  });

  window.addEventListener('keydown', (event) => {
    unlockAudio();
    if (event.key >= '1' && event.key <= '7') onAction(`card:${Number(event.key) - 1}`);
    else if (event.key === 'e' || event.key === 'E' || event.key === ' ') onAction('endTurn');
    else if (event.key === 'Escape') onAction('closeDeck');
    else if (event.key === 'Enter') onAction('confirm');
  });

  return {
    mouse() { return mouse; },
  };
}
