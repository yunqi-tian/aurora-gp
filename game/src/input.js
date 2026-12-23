export function createInput(canvas) {
  const keys = {};
  let clicked = false;

  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    keys[key] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (key === 'm') window.dispatchEvent(new Event('toggle-mute'));
  });

  window.addEventListener('keyup', event => {
    keys[event.key.toLowerCase()] = false;
  });
  canvas.addEventListener('pointerdown', () => {
    clicked = true;
  });

  function read() {
    const controls = {
      up: keys.arrowup || keys.w,
      down: keys.arrowdown || keys.s,
      left: keys.arrowleft || keys.a,
      right: keys.arrowright || keys.d,
      shift: keys.shift,
      space: keys[' '],
      item: keys.e || clicked,
    };
    clicked = false;
    return controls;
  }

  function clear() {
    for (const key in keys) keys[key] = false;
  }

  return { read, clear };
}
