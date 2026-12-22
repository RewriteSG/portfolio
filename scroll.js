import { settings, colors, still, motion, clamp } from './config.js';

function scrollSetting(key, fallback, min, max) {
  const value = settings.scroll?.[key];
  return Number.isFinite(value) && value >= min && value <= max ? value : fallback;
}
const wheelMultiplier = scrollSetting('wheelMultiplier', .8, 0, 3);
const wheelGlideMs = scrollSetting('wheelGlideMs', 340, 50, 1500);
const navigationMs = scrollSetting('navigationMs', 2100, 300, 8000);
const directNavigationMs = scrollSetting('directNavigationMs', 2250, 300, 8000);
document.documentElement.style.setProperty('--transition-distance',
  scrollSetting('transitionDistance', 1, .5, 3));

const dialog = document.querySelector('dialog');
const header = document.querySelector('header');
const home = document.querySelector('#home');
const scenes = [...document.querySelectorAll('main .page')];

// Animate only the strips currently crossing the viewport.
const visibleEdges = new Set();
const edgePainters = new Map();
let edgeFrame = 0;
let lastPaint = 0;

function animateEdges(now) {
  if (now - lastPaint >= 1000 / 24) {
    lastPaint = now;
    const travel = scrollY / innerHeight;
    for (const edge of visibleEdges) edgePainters.get(edge)(now / 1000, travel);
  }
  edgeFrame = requestAnimationFrame(animateEdges);
}

function syncEdges() {
  cancelAnimationFrame(edgeFrame);
  if (still()) {
    for (const paint of edgePainters.values()) paint(0, 0);
  } else if (visibleEdges.size && !document.hidden && !dialog.open) {
    edgeFrame = requestAnimationFrame(animateEdges);
  }
}

const edgeObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visibleEdges.add(entry.target);
    else visibleEdges.delete(entry.target);
  }
  syncEdges();
});
motion.addEventListener('change', syncEdges);
document.addEventListener('visibilitychange', syncEdges);
new MutationObserver(syncEdges).observe(dialog, { attributes: true, attributeFilter: ['open'] });

let impact;
export function enableProjectsTheme() {
  for (const section of scenes) {
    if (['projects','about','contact'].includes(section.id)) section.classList.add('alternate');
  }
  syncEdges();
}
function entersDark(section) {
  return (section.id === 'about') !== section.classList.contains('alternate');
}
export function ripple(edge, x, size, age, direction) {
  impact = edge && age > 0 && age < 1 ? {
    target: edge.target, column: 256 + (x - edge.center) / edge.unit,
    radius: Math.max(6, size / edge.unit), age, direction
  } : null;
}

export function nearestEdge(center, sectionId) {
  let nearest;
  for (const target of edgePainters.keys()) {
    if (sectionId && target.parentElement.id !== sectionId) continue;
    const rect = target.getBoundingClientRect();
    const y = rect.top + rect.height / 2;
    if (nearest && Math.abs(nearest.y - center) <= Math.abs(y - center)) continue;
    // object-fit: cover crops the canvas symmetrically on narrow screens.
    const dark = entersDark(target.parentElement);
    nearest = { target, y, center: rect.left + rect.width / 2,
      unit: Math.max(rect.width / target.width, rect.height / target.height),
      color: dark ? colors.background : colors.paper, above: dark ? colors.paper : colors.background };
  }
  return nearest;
}

function pixelEdge(section, phase) {
  const edge = document.createElement('canvas');
  edge.className = 'pixel-edge';
  edge.setAttribute('aria-hidden', 'true');
  edge.width = 512;
  edge.height = 22;
  const context = edge.getContext('2d');
  if (!context) return;
  const light = colors.paper || '#fff7e9';
  const dark = colors.background || '#20244a';
  const noise = n => Math.abs(Math.sin(n * 73.47 + phase) * 318.67) % 1;
  const columns = Array.from({ length: edge.width }, (_, x) => ({
    offset: 3 * noise(Math.floor(x / 3)) + 2 * noise(x),
    drift: noise(x + 3),
    chip: noise(x + 23)
  }));

  function paint(time, travel) {
    const enteringLight = !entersDark(section);
    const bottom = enteringLight ? light : dark;
    const top = enteringLight ? dark : light;
    const tide = phase + time * 1.8 + travel * 5;
    context.fillStyle = top;
    context.fillRect(0, 0, edge.width, edge.height);
    for (const [x, column] of columns.entries()) {
      const wave = 2.3 * Math.sin(x * .16 + tide) + 1.5 * Math.sin(x * .41 - tide * 1.4);
      let dip = 0;
      if (impact?.target === edge) {
        const d = Math.abs(x - impact.column) / impact.radius;
        const age = impact.age;
        const crest = d - .5 - 3.6 * age;
        dip = impact.direction * Math.sin(Math.PI * Math.sqrt(age)) *
          (10 * Math.exp(-d * d * 1.6) - 8 * Math.cos(crest * 5) * Math.exp(-crest * crest * 2));
      }
      const step = Math.max(1, Math.min(21, Math.floor(9 + wave + column.offset + dip)));
      context.fillStyle = bottom;
      context.fillRect(x, step, 1, edge.height - step);

      // Each chip follows a short arc back to its own moving column.
      const cycle = (column.drift + time * .65 + travel * 1.4) % 1;
      const lift = Math.round(4 * cycle * (1 - cycle) * (2 + 5 * column.drift));
      if (column.chip < .6) context.fillRect(x, Math.max(1, step - lift), 1, 1);
      if (column.chip > .45) {
        context.fillStyle = top;
        context.fillRect(x, Math.min(edge.height - 2, step + lift - 1), 1, 1);
      }
    }
  }
  paint(0, 0);
  edgePainters.set(edge, paint);
  section.prepend(edge);
  edgeObserver.observe(edge);
}
pixelEdge(document.getElementById('showcase'), 0);
pixelEdge(document.getElementById('about'), 2);
pixelEdge(document.getElementById('contact'), 4);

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

// Wheel input updates a single destination. Reversing discards the unfinished travel.
let frame, lastY, position, wheelTarget, wheelTime, wheelDirection;
const wheelInstant = () => motion.matches || settings.animation?.enabled === false;
const pulses = [];
export let crossing;
let launchTimer;

// Take over from the wheel glide on the next turn. Native touch momentum
// keeps moving the launch point until the finger or inertial scroll stops.
export function finishDive(section, wallDistance) {
  if (pulses.length || still()) return;
  clearTimeout(launchTimer);
  const launchY = scrollY;
  launchTimer = setTimeout(() => {
    if (scrollY !== launchY || pulses.length || still() || dialog.open || document.hidden) return;
    const distance = wallDistance ?? (section.getBoundingClientRect().top - header.offsetHeight);
    if (wallDistance == null ? distance <= 1 : Math.abs(distance) <= 1) return;
    interrupt();
    position = lastY = scrollY;
    const duration = wallDistance == null ? Math.min(1280, 550 + distance / innerHeight * 670)
      : distance > 0 ? 1950 : 1450;
    pulses.push({ time: performance.now(), elapsed: 0, distance, duration, previous: 0, automatic: true });
    frame = requestAnimationFrame(glide);
  }, wheelTarget === undefined ? 65 : 0);
}
function interrupt() {
  clearTimeout(launchTimer);
  cancelAnimationFrame(frame);
  frame = 0;
  if (crossing) {
    crossing = null;
    renderedY = undefined;
    renderScroll();
  }
  pulses.length = 0;
  wheelTarget = undefined;
}
function glide(now) {
  if (dialog.open || scrollY !== lastY || (wheelTarget === undefined ? still() : wheelInstant())) return interrupt();
  if (wheelTarget !== undefined) {
    const elapsed = Math.min(34, Math.max(0, now - wheelTime));
    wheelTime = now;
    // Exponential interpolation reaches 99% of the destination in wheelGlideMs.
    position += (wheelTarget - position) * (1 - Math.exp(-4.605 * elapsed / wheelGlideMs));
    if (Math.abs(wheelTarget - position) < .5) {
      position = wheelTarget;
      wheelTarget = undefined;
    }
    scrollTo({ top: position, behavior: 'instant' });
    lastY = scrollY;
    renderScroll();
    frame = wheelTarget === undefined ? 0 : requestAnimationFrame(glide);
    return;
  }
  for (const pulse of pulses) {
    // Avoid skipping the scene after a slow paint or a delayed first frame.
    const frameLimit = pulse.navigation ? pulse.duration * .04 : 34;
    pulse.elapsed += Math.min(frameLimit, Math.max(0, now - pulse.time));
    pulse.time = now;
    const t = clamp(pulse.elapsed / pulse.duration);
    // Save the middle of a navigation move for a steady camera speed. Wheel
    // impulses still ease out quickly and can reverse on the next input.
    const ramp = .2;
    const edge = Math.min(t, 1 - t);
    const eased = edge < ramp ? edge * edge / (2 * ramp) : edge - ramp / 2;
    const travel = eased / (1 - ramp);
    const progress = pulse.navigation ? (t < .5 ? travel : 1 - travel) : t * t * (3 - 2 * t);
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
  if (pulses[0]?.navigation) interrupt();
  const dy = event.deltaY;
  if (!dy || event.deltaX || !event.cancelable || event.defaultPrevented ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
      dialog.open || event.target.closest?.('input, textarea, select, [contenteditable]')) {
    return interrupt();
  }
  if (dy < 0) clearTimeout(launchTimer);
  if (pulses[0]?.automatic) {
    if (dy * pulses[0].distance > 0) return event.preventDefault();
    interrupt();
  }
  const distance = dy * (event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? innerHeight : 1) * wheelMultiplier;
  if (wheelInstant() || wheelMultiplier === 0) {
    interrupt();
    event.preventDefault();
    scrollBy({ top: distance, behavior: 'instant' });
    return;
  }
  if (frame && (lastY !== scrollY || wheelDirection !== Math.sign(dy))) interrupt();
  if (!frame) {
    position = lastY = wheelTarget = scrollY;
    wheelTime = performance.now();
  }
  event.preventDefault();
  wheelDirection = Math.sign(dy);
  wheelTarget = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, wheelTarget + distance));
  frame ||= requestAnimationFrame(glide);
}, { passive: false });
// Video metadata also fires a resize event. Only viewport changes interrupt travel.
for (const type of ['resize', 'blur']) window.addEventListener(type, interrupt);
for (const type of ['pointerdown', 'touchstart', 'keydown', 'popstate']) {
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
  if (home.classList.contains('camera-route') && stops.includes(section) && Math.abs(distance) > 2) {
    // A long navigation click travels directly instead of replaying every stop.
    position = lastY = scrollY;
    if (between && Math.abs(distance) > innerHeight) {
      crossing = { start: scrollY, distance, target: section.id };
    }
    // Short jumps take a fraction of the configured full-section duration.
    const fraction = clamp((410 + 1100 * Math.abs(distance) / innerHeight) / 2100);
    const duration = crossing ? directNavigationMs : navigationMs * fraction;
    pulses.push({ time: performance.now(), elapsed: 0, distance, duration, previous: 0, navigation: true });
    frame = requestAnimationFrame(glide);
  } else {
    section.scrollIntoView({ behavior: 'smooth' });
  }
});
