import { clamp, mode, pixels, colors } from './config.js';

const mix = (a, b, t) => a + (b - a) * t;
const rad = Math.PI / 180;
const aqua = colors.accent || '#65ffeb';
function ease(a, b, t) {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
}

// Use the same flat silhouette and pivot as square.svg and gun.svg.
function drawPilot(canvas, pose, rifle) {
  const { size, roll, aim, face, light, recoil } = pose;
  const resolution = mode === 2 ? pixels : size < 48 ? 72 : size < 160 ? 192 : 512;
  if (canvas.width !== resolution * 3) canvas.width = canvas.height = resolution * 3;
  const c = canvas.getContext('2d');
  c.resetTransform();
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.setTransform(resolution, 0, 0, resolution, resolution * 1.5, resolution * 1.5);
  c.save();
  c.rotate(roll * rad);
  const fill = c.createLinearGradient(-.5, -.5, .2, .5);
  const shades = ['#399ba6', '#4fbcc0', '#6bdfd6', '#96fff4'];
  if (mode === 1) {
    shades.forEach((color, i) => {
      fill.addColorStop(i / 4, color);
      fill.addColorStop((i + 1) / 4, color);
    });
  } else {
    fill.addColorStop(0, shades[0]);
    fill.addColorStop(1, shades[3]);
  }
  c.fillStyle = aqua;
  c.fillRect(-.5, -.5, 1, 1);
  c.globalAlpha = light;
  c.fillStyle = fill;
  c.fillRect(-.5, -.5, 1, 1);
  c.strokeStyle = '#b6fffa';
  c.lineWidth = Math.max(.004, 1 / resolution);
  c.strokeRect(-.5, -.5, 1, 1);
  c.restore();
  if (!rifle.naturalWidth) return;
  c.rotate(aim);
  c.scale(face, 1);
  const length = mix(1.2, 1.48, light);
  c.drawImage(rifle, -.34 * length - recoil, -.18 * length, length, length * .36);
}

// Fixed world coordinates keep every dust trail reversible. Draw only during travel.
const dust = Array.from({ length: 164 }, (_, i) => ({
  x: (i * .618034 % 1) - .5, y: (i * .414214 % 1) - .5,
  depth: .12 + .88 * (i * .754878 % 1)
}));

function space(c, width, height, shot, t, focus, cover, x, y, size) {
  c.fillStyle = colors.background || '#060810';
  c.globalAlpha = cover;
  c.fillRect(0, 0, width, height);
  c.globalAlpha = focus;
  const glow = c.createRadialGradient(x, y, 0, x, y, Math.max(1, size * 1.25));
  glow.addColorStop(0, '#15515c');
  glow.addColorStop(1, '#09243500');
  c.fillStyle = glow;
  c.fillRect(0, 0, width, height);
  const side = shot === 'leap' ? 1 : shot === 'shot' ? -1 : .16;
  const lift = shot === 'rise' ? 1 : shot === 'dive' ? -1 : -.18;
  const wrap = n => n - Math.floor(n + .5);
  for (const {x: u, y: v, depth} of dust) {
    const z = 1 + depth * focus * .55;
    const px = width * (.5 + wrap(u + t * side * depth) * z);
    const py = height * (.5 + wrap(v + t * lift * depth) * z);
    const length = focus * depth ** 4 * Math.min(width, height) * .14;
    c.globalAlpha = focus * (.12 + depth * .4);
    c.strokeStyle = depth > .7 ? aqua : '#adc6dc';
    c.lineWidth = .6 + depth;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + side * length + 1, py + lift * length + 1);
    c.stroke();
  }
  // The four square echoes from the opening recede at different depths.
  for (let i = 1; i <= 4; i++) {
    c.save();
    c.translate(x + side * size * (.55 + i * .38), y + lift * size * (.5 + i * .35));
    c.rotate(.34 * i + t);
    c.globalAlpha = (.3 - .06 * i) * focus;
    c.fillStyle = aqua;
    const w = size * (.56 - i * .1);
    c.fillRect(-w / 2, -w / 2, w, w);
    c.restore();
  }
  c.globalAlpha = 1;
}

export function flightCamera() {
  const layer = document.createElement('div');
  layer.className = 'flight';
  layer.setAttribute('aria-hidden', 'true');
  const sky = document.createElement('canvas');
  const pilot = document.createElement('span');
  const sprite = document.createElement('canvas');
  const rifle = document.querySelector('#home .gun');
  pilot.append(sprite);
  layer.append(sky, pilot);
  document.body.append(layer);
  const c = sky.getContext('2d');
  let platform;

  function resetPlatform() {
    if (!platform) return;
    platform.style.removeProperty('transform-origin');
    platform.style.removeProperty('scale');
    platform = null;
  }
  function hide() {
    resetPlatform();
    layer.hidden = true;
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
    const cover = ease(0, .125, t) * (1 - ease(longTrip ? .9 : .81, .965, t));
    const pan = enter;
    const settle = ease(.47, .96, t);
    const sweep = (a, b, v) => mix(mix(a, v, pan), b, settle);
    const chase = fire ? ease(.41, .64, t) : 0;
    const roll = sweep(start.roll || 0, end.roll || 0, dive ? 35 - t * 28 : leap ? -26 : 18);
    const extent = Math.abs(Math.cos(roll * rad)) + Math.abs(Math.sin(roll * rad));
    const close = Math.min(span * .71 / extent, width * .59);
    const center = width * (leap ? .65 - .33 * t : .48);
    const margin = close * 1.03;
    const framed = start.face > 0 ? Math.min(width - margin, center) : Math.max(margin, center);
    const cx = fire ? Math.min(.42 * width, width - margin) - chase * width * .5 : framed;
    const cy = bar + (height - bar) * (rise ? .65 - t * .35 : dive ? .37 + .22 * t : .52);
    // Cancel the document's movement during the tracking shot, release at both ends.
    const size = mix(mix(start.size, close, enter), end.size, pull);
    const x = sweep(start.x, end.x, cx);
    const landing = end.y - travel * (1 - t);
    const ground = mix(landing, end.y, ease(.65, .91, t)) - (size - end.size) / 2;
    const takeoff = longTrip || dive ? start.y + travel * t : start.y;
    const path = sweep(takeoff, longTrip ? landing : ground, cy);
    const lift = leap ? Math.sin(Math.PI * 2 * t) * span * .055 : 0;
    const route = mix(path - lift, longTrip ? landing : ground, ease(.77, .93, t));
    const radius = size * extent / 2;
    // Keep the square inside the camera gate as it clears the fixed navigation.
    const safe = Math.min(height - radius - 6, Math.max(bar + radius + 6, route));
    const y = mix(route, safe, ease(0, .1, t) * (1 - ease(.85, 1, t)));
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
    if (sky.width !== width || sky.height !== height) {
      sky.width = width;
      sky.height = height;
    }
    c.clearRect(0, 0, width, height);
    if (cover > 0) space(c, width, height, shot, t, focus, cover, x, y, size);
    if (end.surface && t > .72 && t < 1) {
      // Trace the destination's edge just before contact, anchored to the actual platform.
      const beam = ease(.72, .9, t) * (1 - ease(.94, 1, t));
      c.fillStyle = aqua;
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
      c.fillStyle = aqua;
      c.fillRect(-length, -2, length, 4);
      c.fillStyle = 'white';
      c.fillRect(-4, -3, 11, 6);
      c.restore();
    }
    drawPilot(sprite, pose, rifle);
    pilot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + size + ')';
    layer.hidden = false;
    document.body.classList.toggle('tracking-flight', cover > .6);
    // Scale the real destination about the point where the square touches down.
    const surface = end.surface;
    if (platform !== surface || !focus || t <= .48) resetPlatform();
    if (surface && focus && t > .48) {
      platform = surface;
      surface.style.transformOrigin = end.origin;
      surface.style.scale = String(1 + (1 - pull) * .85);
    }
  }
  hide();
  return { paint, hide };
}
