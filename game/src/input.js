// Helm and mouse: held keys steer and work the sails, single presses raise
// or lower canvas, trade at a port, or fire. The mouse is the gunner's aim.

export function createInput(canvas) {
  const input = {
    left: false, right: false,
    sailUpPressed: false, sailDownPressed: false,
    firePressed: false,
    actionPressed: null, // single key code for port actions / confirm
    mouseX: 0, mouseY: 0, mouseDown: false,
  };
  const held = new Set();

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (held.has(e.code)) return;
    held.add(e.code);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.sailUpPressed = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.sailDownPressed = true;
    if (e.code === 'Space') input.firePressed = true;
    input.actionPressed = e.code;
  });
  window.addEventListener('keyup', (e) => {
    held.delete(e.code);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', () => { input.mouseDown = true; input.firePressed = true; });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  return input;
}

// Called once per frame after the press has been acted on.
export function consumePresses(input) {
  input.sailUpPressed = false;
  input.sailDownPressed = false;
  input.firePressed = false;
  input.actionPressed = null;
}
