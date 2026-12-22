import { ripple, nearestEdge, finishDive } from './scroll.js?v=pixels';
import { clamp, colors } from './config.js';

const mix = (a, b, t) => a + (b - a) * t;
const rad = Math.PI / 180;
const playerColor = colors.brand || '#ff846b';
function ease(a, b, t) {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
}

// Stable samples keep each droplet on one trajectory.
const drops = Array.from({ length: 87 }, (_, i) => ({
  x: (i * .618034 % 1) - .5,
  depth: .12 + .88 * (i * .754878 % 1)
}));

function splash(c, x, size, edge, age, direction) {
  c.save();
  c.translate(x, edge.y);
  c.scale(1, direction);
  c.globalAlpha = 1 - ease(.58, 1, age);
  if (age > 0 && age < 1) {
    const unit = edge.unit;
    const snap = v => Math.round(v / unit) * unit;
    const lift = Math.sin(Math.PI * age ** .65);
    // The surface dips at the impact point, independent of the player's landing.
    const depth = size * .58 * ease(0, .14, age);
    const close = ease(.16, .52, age);
    const reach = depth * (1 - close);
    c.fillStyle = edge.above;
    c.globalAlpha = 1;
    for (let row = 0; row < reach; row += unit) {
      const t = row / reach;
      const radius = size * .95 * Math.sqrt(1 - t * t) * (1 - close);
      const i = Math.round(row / unit);
      const left = snap(-radius + unit * drops[i % drops.length].x * 2);
      const right = snap(radius + unit * drops[(i + 19) % drops.length].x * 2);
      if (right > left) {
        c.fillRect(left, row, right - left, unit + 2);
      }
    }
    c.globalAlpha = 1 - ease(.58, 1, age);

    for (const side of [-1, 1]) {
      c.save();
      // Keep both fans visible when the combat platform is near a screen edge.
      const room = side < 0 ? x : 2 * edge.center - x;
      const spread = Math.min(1, room / (size * 2.35));
      c.scale(side * spread, .65 + .35 * spread);
      // Fill the curling sheet from its foot to the thin lip, one pixel row at a time.
      const height = size * lift * (side > 0 ? .91 : 1.14);
      c.fillStyle = edge.color;
      // Extend the foot into the deepest trough of the 22-row edge canvas.
      if (height > unit) {
        for (let row = 0; row < 11; row++) {
          const foot = size * (.46 + age * .85 + .2 * row / 11);
          c.fillRect(snap(foot), row * unit, snap(size * .73 * (1 - age)) + row * unit, unit + 1);
        }
      }
      for (let row = 0; row < height; row += unit) {
        const f = row / height;
        const left = size * (.46 + age * .85 + f * f * (.76 + age));
        const thickness = size * (.09 + .75 * (1 - f) ** 2) * (1 - age);
        c.fillRect(snap(left), -row, Math.max(unit, snap(thickness)), unit + 2);
      }
      for (let i = 0; i < 40; i++) {
        const {depth, x: u} = drops[i + (side > 0 ? 47 : 0)];
        const v = drops[(i * 17 + 7) % drops.length].depth;
        const t = Math.min(1, age * (1 + .64 * v));
        const px = size * (.53 + .5 * u + t * (1 + 2.8 * v));
        const py = -size * 4 * t * (1 - t) * (.24 + depth ** 2 * 1.62);
        const chip = unit * (v > .72 ? 2 : 1);
        c.fillStyle = edge.color;
        if (t < 1) c.fillRect(snap(px), snap(py), chip, chip);
      }
      c.restore();
    }
    // Air carried under the surface trails back toward the entry point.
    c.globalAlpha *= lift;
    c.fillStyle = edge.above;
    for (let i = 0; i < 16; i++) {
      const {x: u, depth: fraction} = drops[i];
      c.fillRect(snap(u * size), snap(depth * fraction * (1 - age)), unit, unit);
    }
  }
  c.restore();
}

export function flightCamera() {
  const main = document.querySelector('main');
  const layer = document.createElement('div');
  layer.className = 'flight';
  layer.setAttribute('aria-hidden', 'true');
  const sky = document.createElement('canvas');
  const pilot = document.createElement('span');
  const rifle = document.querySelector('#home .gun');
  const body = document.createElement('i');
  const gun = rifle.cloneNode();
  gun.removeAttribute('class');
  pilot.append(body, gun);
  layer.append(sky, pilot);
  document.body.append(layer);
  const c = sky.getContext('2d', { willReadFrequently: true });
  let platform, previous, impact, frame, launch;
  let direction = 1;
  let lastScroll = scrollY;

  function resetPlatform() {
    if (!platform) return;
    platform.style.removeProperty('transform-origin');
    platform.style.removeProperty('scale');
    platform = null;
  }
  function hide() {
    cancelAnimationFrame(frame);
    previous = impact = launch = null;
    lastScroll = scrollY;
    ripple();
    resetPlatform();
    layer.hidden = true;
    main.style.removeProperty('--scene-visibility');
    document.body.classList.remove('tracking-flight');
  }
  function paint(shot, start, end, t, bar, travel) {
    const width = document.documentElement.clientWidth;
    const height = innerHeight;
    const span = Math.max(1, Math.min(width, height - bar));
    const dive = shot === 'dive';
    const leap = shot === 'leap';
    const fire = shot === 'shot';
    const rise = shot === 'rise';
    const enter = ease(.09, .44, t);
    const pull = ease(.51, 1, t);
    const focus = enter * (1 - pull);
    const longTrip = shot === 'rise' || shot === 'cross';
    const leavingList = leap && start.directory;
    const cover = ease(0, leavingList ? .43 : dive ? .29 : .125, t) * (1 - ease(longTrip ? .9 : .81, .965, t));
    const pan = enter;
    const settle = ease(.47, .96, t);
    const sweep = (a, b, v) => mix(mix(a, v, pan), b, settle);
    const chase = fire ? ease(.41, .64, t) : 0;
    const warp = !fire;
    const destination = dive ? 'showcase' : leap ? 'about' : null;
    const edge = warp && nearestEdge(bar + (height - bar) / 2, destination);
    const roll = sweep(start.roll || 0, end.roll || 0, warp ? 8 : -24);
    const extent = Math.abs(Math.cos(roll * rad)) + Math.abs(Math.sin(roll * rad));
    const close = Math.min(span * .16, 112);
    const center = width * .48;
    const margin = close * 1.03;
    const framed = start.face > 0 ? Math.min(width - margin, center) : Math.max(margin, center);
    const cx = fire ? Math.min(.42 * width, width - margin) - chase * width * .5 : framed;
    const cy = bar + (height - bar) * (rise ? .65 - t * .35 : dive ? .37 + .22 * t : .52);
    // Cancel the document's movement during the tracking shot, release at both ends.
    const size = mix(mix(start.size, close, enter), end.size, pull);
    const landing = end.y - travel * (1 - t);
    const ground = mix(landing, end.y, ease(.65, .91, t)) - (size - end.size) / 2;
    const takeoff = longTrip || dive || leavingList ? start.y + travel * t : start.y;
    const path = sweep(takeoff, longTrip ? landing : ground, cy);
    const lift = leap ? Math.sin(Math.PI * 2 * t) * span * .055 : 0;
    const route = mix(path - lift, longTrip ? landing : ground, ease(.77, .93, t));
    // Pull up before the seam, then plunge through it. Anchor timing to the live edge.
    const phase = edge ? (route - edge.y) / span : -1;
    const wind = ease(-.5, -.16, phase) * (1 - ease(-.16, .04, phase));
    const plunge = ease(-.15, .08, phase) * (1 - ease(.08, .44, phase));
    const speed = focus * ease(-.16, -.03, phase) * (1 - ease(.02, .32, phase));
    const warped = route + span * focus * (.18 * plunge - .115 * wind);
    const radius = size * extent / 2;
    // Keep the square inside the camera gate as it clears the fixed navigation.
    const safe = Math.min(height - radius - 6, Math.max(bar + radius + 6, warped));
    const y = mix(warped, safe, ease(0, .1, t) * (1 - ease(.85, 1, t)));
    // Hold the takeoff column even if the source character is still bobbing.
    // Only steer once the top corner has cleared the moving pixel surface.
    if (launch?.shot !== shot || launch.width !== width) launch = { shot, width, x: start.x };
    const clearance = edge ? y - size * .78 - edge.y - edge.unit * 7 : span;
    const steer = ease(0, Math.min(span * .6, Math.max(1, (1 - t) * travel)), clearance);
    const x = destination ? mix(launch.x, end.x, steer) : sweep(start.x, end.x, cx);
    const flash = fire ? ease(.36, .41, t) * (1 - ease(.41, .54, t)) : 0;
    // Swing the rifle around its pivot when changing direction, keeping its length.
    const turn = start.face === end.face ? 0 : ease(.76, .95, t);
    const face = turn < .5 ? start.face : end.face;
    const swing = start.face * Math.PI * (turn < .5 ? turn : turn - 1);
    const pose = {
      size, roll, face,
      aim: swing + sweep(start.aim || 0, end.aim || 0, dive ? .23 : leap ? -.16 : -.08),
      light: sweep(start.light || 0, end.light || 0, 1),
      recoil: flash * .11
    };
    // Cap the pixel effects layer independently of the sharp player sprite.
    const density = Math.min(1, 720 / Math.max(width, height));
    if (sky.width !== Math.ceil(width * density) || sky.height !== Math.ceil(height * density)) {
      sky.width = Math.ceil(width * density);
      sky.height = Math.ceil(height * density);
    }
    // Use the rounded backing dimensions so clearing also covers the last pixel.
    c.setTransform(sky.width / width, 0, 0, sky.height / height, 0, 0);
    main.style.setProperty('--scene-visibility', 1 - cover);
    const now = performance.now();
    if (scrollY > lastScroll && destination && t > 0 && t < 1 && phase >= -.16) {
      finishDive(document.getElementById(destination));
    }
    if (scrollY !== lastScroll) direction = Math.sign(scrollY - lastScroll);
    lastScroll = scrollY;
    const distance = edge ? y - edge.y : 0;
    const lead = size * .46;
    const same = edge && previous?.target === edge.target;
    // Trigger once on contact. A reversal through the surface starts a fresh mirrored wave.
    const crossed = same && previous.distance * direction < -lead && distance * direction >= -lead;
    if (crossed || (edge && !same && Math.abs(distance) <= lead)) {
      impact = { start: now, direction, x: destination ? launch.x : x, size, target: edge.target };
    }
    previous = edge && { target: edge.target, distance };
    if (impact && impact.target !== edge?.target) impact = null;
    cancelAnimationFrame(frame);
    function render(time) {
      c.clearRect(0, 0, width, height);
      const age = impact ? clamp((time - impact.start) / 1040) : 1;
      const streak = speed * (1 - ease(0, 160, time - now));
      if (edge && streak && distance * direction < lead) {
        c.fillStyle = playerColor;
        for (let i = 0; i < 14; i++) {
          const {x: u, depth} = drops[i];
          c.globalAlpha = streak * .38 * depth;
          c.fillRect(x + u * size, y - direction * size * .32, edge.unit,
            -direction * size * streak * depth * 1.85);
        }
        c.globalAlpha = 1;
      }
      if (age < 1) {
        const dir = impact.direction;
        const water = dir > 0 ? edge : { ...edge, color: edge.above, above: edge.color };
        ripple(edge, impact.x, impact.size, age, dir);
        splash(c, impact.x, impact.size, water, age, dir);
        frame = requestAnimationFrame(render);
      } else {
        impact = null;
        ripple();
        if (streak) frame = requestAnimationFrame(render);
      }
      if (end.surface && t > .72 && t < 1) {
        // Trace the destination's edge just before contact, anchored to the actual platform.
        const beam = ease(.72, .9, t) * (1 - ease(.94, 1, t));
        c.fillStyle = playerColor;
        c.globalAlpha = beam;
        c.fillRect(end.x - 54 * beam, end.y + end.size / 2, 108 * beam, 2);
        c.globalAlpha = 1;
      }
      if (fire && t > .39 && t < .92) {
        const target = ease(.6, .92, t);
        // Follow the animated muzzle until the round separates, then lead it to the link.
        const muzzle = (.64 * 1.48 - pose.recoil) * size;
        const mx = x + muzzle * Math.cos(pose.aim);
        const my = y + muzzle * Math.sin(pose.aim);
        const bx = mix(mix(mx, width * .59, chase), end.x, target);
        const by = mix(my, end.y, target);
        const length = Math.max(2, span * .24 * chase);
        c.save();
        c.translate(bx, by);
        c.rotate(pose.aim * (1 - target));
        c.globalAlpha = 1 - target;
        c.fillStyle = playerColor;
        c.fillRect(-length, -2, length, 4);
        c.fillStyle = 'white';
        c.fillRect(-4, -3, 11, 6);
        c.restore();
      }
    }
    render(now);
    body.style.transform = 'rotate(' + (roll - wind * focus * 26 + speed * 32) + 'deg)';
    const length = mix(1.2, 1.48, pose.light);
    gun.style.transform = 'rotate(' + pose.aim + 'rad) scaleX(' + face + ') translateX(' +
      (-256 * flash * .11) + 'px) scale(' + length + ')';
    pilot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + size / 256 + ') scale(' + (1 - speed * .14) + ',' + (1 + speed * .1) + ')';
    layer.hidden = false;
    document.body.classList.toggle('tracking-flight', cover > .6);
    // Scale the real destination about the point where the square touches down.
    const surface = end.surface;
    if (platform !== surface || !focus || t <= .48) resetPlatform();
    if (fire && surface && focus && t > .48) {
      platform = surface;
      surface.style.transformOrigin = end.origin;
      surface.style.scale = String(1 + (1 - pull) * .85);
    }
  }
  hide();
  return { paint, hide };
}
