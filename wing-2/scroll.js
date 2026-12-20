import { still, motion, clamp } from './config.js';

const dialog = document.querySelector('dialog');
const header = document.querySelector('header');
const home = document.querySelector('#home');
const scenes = [...document.querySelectorAll('main .page')];

// A programmatic scroll inside rAF otherwise reaches scroll listeners one paint late.
const followers = new Set();
let renderedY;
export function followScroll(fn) {
  followers.add(fn);
}
function renderScroll() {
  if (renderedY === scrollY) return;
  renderedY = scrollY;
  for (const fn of followers) fn();
}
window.addEventListener('scroll', renderScroll, { passive: true });

// Each wheel notch contributes one short ease. Opposite input discards the tail.
let frame, lastY, position;
const pulses = [];
export let crossing;
function interrupt() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (crossing) {
    crossing = null;
    renderedY = undefined;
    renderScroll();
  }
  pulses.length = 0;
}
function glide(now) {
  if (dialog.open || still() || scrollY !== lastY) return interrupt();
  for (const pulse of pulses) {
    // Avoid skipping the scene after a slow paint or a delayed first frame.
    pulse.elapsed += Math.min(34, Math.max(0, now - pulse.time));
    pulse.time = now;
    const t = clamp(pulse.elapsed / (crossing ? 920 : 235));
    const progress = t * t * (3 - 2 * t);
    position += pulse.distance * (progress - pulse.previous);
    pulse.previous = progress;
  }
  while (pulses[0]?.previous === 1) pulses.shift();
  scrollTo({ top: position, behavior: 'instant' });
  lastY = scrollY;
  if (crossing && !pulses.length) {
    crossing = null;
    renderedY = undefined;
  }
  renderScroll();
  frame = pulses.length ? requestAnimationFrame(glide) : 0;
}
window.addEventListener('wheel', event => {
  if (crossing) interrupt();
  const dy = event.deltaY;
  // Browsers expose deltas, not device identity. Pass fine and diagonal gestures through.
  const notch = event.deltaMode === 1 ||
    (event.deltaMode === 0 && Number.isInteger(dy) && Math.abs(dy) >= 80);
  if (!notch || !dy || event.deltaX || !event.cancelable || event.defaultPrevented ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || still() ||
      dialog.open || event.target.closest?.('video, input, textarea, select, [contenteditable]')) {
    return interrupt();
  }
  if (frame && (lastY !== scrollY || pulses[0].distance * dy < 0)) interrupt();
  if (!frame) position = lastY = scrollY;
  event.preventDefault();
  pulses.push({ time: performance.now(), elapsed: 0, distance: dy * (event.deltaMode === 1 ? 32 : 1), previous: 0 });
  frame ||= requestAnimationFrame(glide);
}, { passive: false });
for (const type of ['pointerdown', 'touchstart', 'keydown', 'popstate', 'resize', 'blur']) {
  window.addEventListener(type, interrupt, { passive: true, capture: true });
}
motion.addEventListener('change', interrupt);

// Hold the title inside its existing top padding while the next layer catches up.
// Only paint offsets change, so anchors, focus and the combat platforms stay put.
function compose() {
  const bar = header.offsetHeight;
  const height = innerHeight - bar;
  const disabled = still();
  const tops = scenes.map(section => section.getBoundingClientRect().top - bar);
  const exit = disabled ? 0 : clamp(scrollY / (innerHeight * .52));
  home.style.setProperty('--exit', exit);
  scenes.forEach((section, i) => {
    const distance = tops[i];
    const hold = Math.min(76, Math.max(28, height * .065));
    const approach = disabled ? 0 : clamp((distance - height * .12) / (height * .72));
    const pin = disabled ? 0 : Math.min(hold, Math.max(0, distance));
    section.style.setProperty('--pin', -pin + 'px');
    section.style.setProperty('--approach', approach * approach * (3 - 2 * approach));
  });
}
followScroll(compose);
window.addEventListener('resize', compose);
motion.addEventListener('change', compose);
const sizes = new ResizeObserver(compose);
for (const section of [home, ...scenes]) sizes.observe(section);
compose();

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || still() || event.defaultPrevented || event.button || event.ctrlKey ||
      event.metaKey || event.shiftKey || event.altKey) return;
  const section = document.querySelector(link.hash);
  if (!section) return;
  interrupt();
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
  const destination = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight,
    scrollY + section.getBoundingClientRect().top - header.offsetHeight));
  const distance = destination - scrollY;
  const stops = [home, ...scenes.filter(el => !el.hidden)];
  const between = stops.some(el => {
    const offset = el.getBoundingClientRect().top - header.offsetHeight;
    return Math.sign(offset) === Math.sign(distance) && Math.abs(offset) > 4 && Math.abs(offset) < Math.abs(distance) - 4;
  });
  if (home.classList.contains('camera-route') && stops.includes(section) && between && Math.abs(distance) > innerHeight) {
    // A long navigation click travels directly instead of replaying every stop.
    position = lastY = scrollY;
    crossing = { start: scrollY, distance, target: section.id };
    pulses.push({ time: performance.now(), elapsed: 0, distance, previous: 0 });
    frame = requestAnimationFrame(glide);
  } else {
    section.scrollIntoView({ behavior: 'smooth' });
  }
});
