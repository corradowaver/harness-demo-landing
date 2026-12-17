export const messages = {cta:'Заявка принята',details:'День 1 · Встреча в Мурманске'};
if (typeof document !== 'undefined') {
  for (const [id, text] of Object.entries(messages)) {
    document.getElementById(id).onclick = () => document.querySelector('output').textContent = text;
  }

  const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const sky = document.querySelector('.aurora');
  const buttons = document.querySelectorAll('nav button');
  let frame;
  let pointerScrollX, pointerScrollY;

  function offset(element, x, y) {
    element.style.setProperty('--x', x + 'px');
    element.style.setProperty('--y', y + 'px');
  }

  function reset() {
    cancelAnimationFrame(frame);
    offset(sky, 0, 0);
    for (const button of buttons) offset(button, 0, 0);
  }

  document.addEventListener('pointermove', ({pointerType, clientX, clientY}) => {
    if (!motion.matches || pointerType !== 'mouse') return;
    pointerScrollX = window.scrollX;
    pointerScrollY = window.scrollY;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      offset(sky, (clientX / innerWidth - .5) * 36, (clientY / innerHeight - .5) * 16);
      for (const button of buttons) {
        const rect = button.parentElement.getBoundingClientRect();
        const x = 2 * (clientX - rect.left) / rect.width - 1;
        const y = 2 * (clientY - rect.top) / rect.height - 1;
        if (Math.abs(x) > 1 || Math.abs(y) > 1 || button.matches(':focus-visible')) {
          offset(button, 0, 0);
        } else {
          const scale = 4 / Math.max(1, Math.hypot(x, y));
          offset(button, scale * x, scale * y);
        }
      }
    });
  });
  document.documentElement.addEventListener('pointerleave', reset);
  document.addEventListener('pointercancel', reset);
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') reset();
  });
  document.addEventListener('keydown', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('scroll', () => {
    // A queued scroll event can arrive after a mouse move at the new position.
    if (window.scrollX !== pointerScrollX || window.scrollY !== pointerScrollY) reset();
  });
  window.addEventListener('resize', reset);
  motion.addEventListener('change', reset);
}
