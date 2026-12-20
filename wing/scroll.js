import { still, motion } from './config.js';

let frame = 0;
let destination;
let direction = 0;
let previous;

function cancel() {
  cancelAnimationFrame(frame);
  frame = 0;
  direction = 0;
}

function tick(now) {
  const delta = Math.min(64, now - previous);
  previous = now;
  const remaining = destination - scrollY;
  const step = remaining * (1 - Math.exp(-delta / 145));
  if (Math.abs(remaining) < 2 || (delta > 0 && Math.abs(step) < .5)) {
    scrollTo(0, destination);
    cancel();
    return;
  }
  scrollBy(0, step);
  frame = requestAnimationFrame(tick);
}

function glide(position) {
  const bottom = document.documentElement.scrollHeight - innerHeight;
  destination = Math.max(0, Math.min(position, bottom));
  if (!frame) {
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

window.addEventListener('wheel', event => {
  if (still() || event.ctrlKey || event.shiftKey || !event.cancelable ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) || document.querySelector('dialog[open]')) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
  const sign = Math.sign(event.deltaY);
  const start = frame && sign === direction ? destination : scrollY;
  direction = sign;
  glide(start + event.deltaY * unit * .82);
}, { passive: false });

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || still() || event.defaultPrevented || event.button || event.ctrlKey ||
      event.metaKey || event.shiftKey || event.altKey) return;
  const section = document.querySelector(link.hash);
  if (!section) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
  glide(scrollY + section.getBoundingClientRect().top - document.querySelector('header').offsetHeight);
});
for (const event of ['pointerdown','touchstart','keydown','popstate','resize']) {
  window.addEventListener(event, cancel, { passive: true });
}
motion.addEventListener('change', cancel);
