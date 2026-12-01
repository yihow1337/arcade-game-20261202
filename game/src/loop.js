// The frame loop: a fixed-step accumulator so the physics never changes with the refresh rate,
// with a ceiling on catch-up steps so a background tab cannot stall the game on its way back.

/** Starts stepping and drawing; returns a function that stops it. */
export function runLoop({ step, draw, hz = 120, maxCatchUp = 8 }) {
  const dt = 1 / hz;
  let last = performance.now() / 1000;
  let carry = 0;
  let frame = 0;
  let running = true;

  const tick = (now) => {
    if (!running) return;
    frame = requestAnimationFrame(tick);
    const seconds = now / 1000;
    carry += Math.min(0.25, seconds - last);
    last = seconds;
    let steps = 0;
    while (carry >= dt && steps < maxCatchUp) {
      step(dt);
      carry -= dt;
      steps++;
    }
    if (steps === maxCatchUp) carry = 0;
    draw();
  };

  frame = requestAnimationFrame(tick);
  return () => {
    running = false;
    cancelAnimationFrame(frame);
  };
}
