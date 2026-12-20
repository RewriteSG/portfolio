import { settings } from './config.js';
const smoke = settings.smoke ?? {};
const lifetime = smoke.lifetimeMs ?? 2350;
// A passive dye field carried by short-lived vortices. Distances and
// velocities are in grid cells and cells/second, respectively.
export function createSmoke(canvas, ctx) {
  const cell = Math.max(2, Math.sqrt(innerWidth * innerHeight / 155000));
  const w = canvas.width = Math.ceil(innerWidth / cell);
  const h = canvas.height = Math.ceil(innerHeight / cell);
  const image = ctx.createImageData(w, h);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = 219;
    image.data[i + 1] = 227;
    image.data[i + 2] = 235;
  }
  let dye = new Float32Array(w * h);
  let next = new Float32Array(w * h);
  const vx = new Float32Array(w * h);
  const vy = new Float32Array(w * h);
  const eddies = [];
  let remaining = 0, lastEmission = -Infinity;

  let untilEddy = 2;
  function deposit(x, y, dx, dy, now) {
    const length = Math.hypot(dx, dy);
    if (!length) return;
    const radius = (smoke.radius ?? 38) / cell;
    for (let d = remaining; d < length; d += 5) {
      const cx = (x + dx * d / length) / cell;
      const cy = (y + dy * d / length) / cell;
      const left = Math.max(0, Math.floor(cx - radius));
      const right = Math.min(w, Math.ceil(cx + radius));
      const bottom = Math.min(h, Math.ceil(cy + radius));
      for (let j = Math.max(0, Math.floor(cy - radius)); j < bottom; j++) {
        for (let i = left; i < right; i++) {
          const r2 = ((i - cx) ** 2 + (j - cy) ** 2) / (radius * radius);
          if (r2 >= 1) continue;
          const k = j * w + i;
          const halo = (1 - r2) ** 2;
          const core = Math.max(0, 1 - 5 * r2) ** 2;
          dye[k] = Math.min(1.6, dye[k] + .115 * halo + .12 * core);
        }
      }
      // Stagger centers on either side so the wake folds across its own path.
      if (--untilEddy === 0) {
        untilEddy = 4 + Math.floor(8 * Math.random());
        const side = Math.random() < .5 ? 1 : -1;
        const offset = (8 + 21 * Math.random()) / cell;
        eddies.push({
          x: cx - side * dy / length * offset,
          y: cy + side * dx / length * offset,
          radius: (29 + 23 * Math.random()) / cell,
          spin: side * (5 + 7 * Math.random()),
          born: now
        });
      }
      lastEmission = now;
    }
    remaining = (remaining - length % 5 + 5) % 5;
    if (eddies.length > 80) eddies.splice(0, eddies.length - 80);
  }

  function advance(dt, now) {
    if (now - lastEmission > lifetime) {
      ctx.clearRect(0, 0, w, h);
      dye.fill(0);
      eddies.length = 0;
      return false;
    }
    vx.fill(0);
    vy.fill(-25 / cell);
    while (eddies.length && now - eddies[0].born > lifetime * .82) eddies.shift();
    for (const e of eddies) {
      const age = (now - e.born) / 1000;
      const spin = e.spin * Math.exp(-1.8 * age);
      const radius = e.radius * (1 + .65 * age);
      const cx = e.x + age * e.spin / cell;
      const cy = e.y - 25 * age / cell;
      const right = Math.min(w, Math.ceil(cx + radius));
      const bottom = Math.min(h, Math.ceil(cy + radius));
      const left = Math.max(0, Math.floor(cx - radius));
      for (let j = Math.max(0, Math.floor(cy - radius)); j < bottom; j++) {
        for (let i = left; i < right; i++) {
          const dx = i - cx, dy = j - cy;
          const weight = 1 - (dx * dx + dy * dy) / (radius * radius);
          if (weight <= 0) continue;
          const rotation = spin * weight * weight;
          vx[j * w + i] -= dy * rotation;
          vy[j * w + i] += dx * rotation;
        }
      }
    }

    // Trace each sample upstream. Bilinear interpolation diffuses the
    // edges as adjacent currents stretch the smoke into thinner sheets.
    const fade = Math.exp(-3100 * dt / lifetime);
    for (let j = 0, k = 0; j < h; j++) {
      for (let i = 0; i < w; i++, k++) {
        const x = i - vx[k] * dt, y = j - vy[k] * dt;
        const u = Math.floor(x), v = Math.floor(y);
        let density = 0;
        if (u >= 0 && v >= 0 && u < w - 1 && v < h - 1) {
          const a = v * w + u, b = a + w;
          const top = dye[a] + (dye[a + 1] - dye[a]) * (x - u);
          const bottom = dye[b] + (dye[b + 1] - dye[b]) * (x - u);
          density = (top + (bottom - top) * (y - v)) * fade;
        }
        next[k] = density;
        image.data[4 * k + 3] = 255 * (smoke.opacity ?? .24) * density * Math.min(1, (lifetime - now + lastEmission) / 500);
      }
    }
    [dye, next] = [next, dye];
    ctx.putImageData(image, 0, 0);
    return true;
  }

  function tint(color) {
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    for (let i = 0; i < image.data.length; i += 4) {
      image.data[i] = rgb[0];
      image.data[i+1] = rgb[1];
      image.data[i+2] = rgb[2];
    }
  }
  return { deposit, advance, tint };
}
