// Keyboard and mouse: clicks land on canvas coordinates, keys feed the word tray.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_ROUND = 4;
export const ACTION_HINT = 8;
export const ACTION_BACKSPACE = 16;

export function createInput(canvas, onClick, onKey) {
  let actions = 0;
  const clicks = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    clicks.push(point);
    if (onClick) onClick(point.x, point.y);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 'n' || key === 'N') {
      actions |= ACTION_END_ROUND;
    } else if (key === 'h' || key === 'H') {
      actions |= ACTION_HINT;
    } else if (key === 'Backspace') {
      actions |= ACTION_BACKSPACE;
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      if (onKey) onKey(key.toUpperCase());
    }
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
