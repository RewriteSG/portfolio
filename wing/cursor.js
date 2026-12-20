import { settings } from './config.js';
import { createSmoke } from './smoke.js';

export function followPointer() {
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  const guides = document.querySelector('.guides');
  const xLabel = guides.querySelector('.x');
  const yLabel = guides.querySelector('.y');
  const smoke = document.createElement('canvas');
  const ctx = smoke.getContext('2d');
  if (!ctx) return;
  let flow, dock;
  const hasSmoke = settings.smoke?.enabled !== false;
  function tint() {
    flow?.tint(document.body.style.getPropertyValue("--cursor") || "#dbe3eb");
  }
  window.addEventListener("palette", tint);
  const ring = document.createElement('div');
  smoke.className = 'smoke';
  ring.className = 'ring';

  let target, frame, previous;
  let x, y;

  function reset() {
    target = null;
    document.body.classList.remove('tracking');
  }

  function resize() {
    if (hasSmoke) flow = createSmoke(smoke, ctx);
    tint();
    reset();
  }

  function paint(now) {
    const dt = Math.min(.05, Math.max(0, now - previous) / 1000);
    previous = now;
    let moving = false;
    if (target) {
      const dx = target.x - x, dy = target.y - y;
      const gap = Math.hypot(dx, dy);
      moving = gap > .35;
      const follow = moving ? 1 - Math.exp(-dt * 13) : 1;
      flow?.deposit(x, y, dx * follow, dy * follow, now);
      x += dx * follow;
      y += dy * follow;
      const stretch = dock ? 0 : Math.min(.46, gap / 360);
      ring.style.transform = `translate(${x}px,${y}px) rotate(${dock ? 0 : Math.atan2(dy, dx)}rad)
        scale(${1 + stretch},${1 / (1 + stretch)})`;
    }

    const visible = flow?.advance(dt, now);
    frame = moving || visible ? requestAnimationFrame(paint) : 0;
  }

  function move(event) {
    if (document.querySelector("dialog[open]")) return reset();
    if (event.pointerType !== 'mouse') return reset();
    target = { x: event.clientX, y: event.clientY };
    if (!document.body.classList.contains('tracking')) {
      ({ x, y } = target);
      document.body.classList.add('tracking');
    }
    const px = Math.round(target.x), py = Math.round(target.y);
    guides.style.setProperty('--x', px + 'px');
    guides.style.setProperty('--y', py + 'px');
    guides.classList.toggle('corner', px < 65 && py > innerHeight - 48);
    xLabel.textContent = 'X ' + String(px).padStart(4, '0');
    yLabel.textContent = 'Y ' + String(py).padStart(4, '0');
    dock = event.target.closest("a,button");
    ring.classList.toggle("docked", !!dock);
    const rect = dock?.getBoundingClientRect();
    ring.style.width = rect ? rect.width + 10 + "px" : "";
    ring.style.height = rect ? rect.height + 4 + "px" : "";
    if (rect) target = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(paint);
    }
  }

  function sync() {
    reset();
    if (enabled.matches) {
      document.body.append(smoke, ring);
      resize();
      window.addEventListener('pointermove', move);
    } else {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
      frame = 0;
      flow = null;
      smoke.remove();
      ring.remove();
    }
  }
  enabled.addEventListener('change', sync);
  document.documentElement.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('scroll', reset, { passive: true });
  window.addEventListener('resize', () => { if (enabled.matches) resize(); });
  sync();
}
