import { followScroll } from './scroll.js?v=pixels';
import { followPointer } from './cursor.js?v=arcade';

import { settings, motion, limited, bloom, clamp, landingProgress } from './config.js';
const wing = document.querySelector('.wing');
const actor = wing.querySelector('.actor');
const body = actor.querySelector('.body');
const gun = actor.querySelector('.gun');
const echoes = [...wing.querySelectorAll('i')];
let target;
let frame;
let bounds;
const period = settings.animation?.floatPeriodMs || 9425;
let phase = 0;
let lastTime;
let progress = 0;
const gallery = document.getElementById('gallery');
let landing;

function position(t) {
  return [155 * Math.sin(t), -76 * Math.sin(2 * t)];
}

// Match the floating sprite exactly when the camera takes over, including pointer aim.
export function homePose() {
  const [dx, dy] = position(phase);
  const scale = bounds.width / 800;
  const x = bounds.left + bounds.width / 2 + dx * scale;
  const y = bounds.top + bounds.height / 2 + dy * scale;
  const face = target && target.clientX < x ? -1 : 1;
  const aim = target ? Math.atan2((target.clientY - y - scrollY) * face, Math.abs(target.clientX - x)) : .384;
  return { x, y, size: bounds.width * .45 * 222 / 360, roll: 34 + 9 * Math.sin(phase * 1.4), face, aim, light: 1 };
}

function travel(delay) {
  const t = clamp((progress - delay) / (1 - delay));
  return t * t * (3 - 2 * t);
}

function render() {
  const scale = bounds.width / 800;
  const [x, y] = position(phase);
  const exit = travel(0);
  // Move out past the name before dropping to the first combat platform.
  const edge = landing?.x ?? innerWidth * .56;
  const drop = landing?.y ?? innerHeight * .23;
  const shrink = 1 - (landing?.scale ?? .15);
  function path(x, y, t) {
    const side = landing ? 1 - (1 - t) ** 4 : t;
    const down = landing ? t * (.42 + .58 * t) : t;
    return [x * scale * (1 - side) + side * edge, y * scale * (1 - down) + down * drop];
  }
  const [offsetX, offsetY] = path(x, y, exit);
  actor.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${1 - exit * shrink})`;
  body.style.transform = `rotate(${9 * Math.sin(phase * 1.4) * (1 - exit) - 34 * exit}deg)`;
  echoes.forEach((echo, index) => {
    const lag = travel(.065 * (index + 1));
    const [left, top] = path(...position(phase - .52 * (index + 1)), lag);
    echo.style.transform = `translate(${left}px,${top}px) rotate(${24 - index * 4}deg) scale(${1 - lag * shrink})`;
  });
  if (landing && exit > .8) {
    gun.style.transform = 'scaleX(-1)';
  } else if (target) {
    const dx = target.clientX - bounds.left - bounds.width / 2 - offsetX;
    const dy = target.clientY - bounds.top - bounds.height / 2 - offsetY;
    gun.style.transform = `rotate(${Math.atan2(dy, dx)}rad) scaleY(${dx < 0 ? -1 : 1})`;
  } else {
    gun.style.transform = '';
  }
}

function animate(now) {
  if (lastTime !== undefined) phase += (now - lastTime) * 2 * Math.PI / period;
  lastTime = now;
  render();
  frame = requestAnimationFrame(animate);
}

function measure() {
  bounds = wing.getBoundingClientRect();
  if (wing.parentElement.classList.contains('camera-route') && scrollY > 0 && !motion.matches && !limited) {
    progress = 1;
    cancelAnimationFrame(frame);
    lastTime = undefined;
    return;
  }
  const platform = gallery.querySelector('.feature')?.getBoundingClientRect();
  const canLand = platform && gallery.classList.contains('single') && settings.encounters?.enabled && !motion.matches && !limited;
  landing = null;
  if (canLand) {
    const size = Math.min(settings.encounters.hero.size, platform.width / 16, platform.width < 800 ? 19 : 26);
    landing = {
      x: platform.right - size - bounds.left - bounds.width / 2,
      y: platform.top - size / 2 - bounds.top - bounds.height / 2,
      scale: size / (bounds.width * .45 * 222 / 360)
    };
  }
  progress = landing ? landingProgress() : clamp(scrollY / (innerHeight * .46));
  wing.parentElement.classList.toggle('travelling', !!landing && progress > 0);
  wing.style.visibility = landing && progress === 1 && (gallery.hasAttribute('data-away') || gallery.querySelector('[data-wave]')) ? 'hidden' : '';
  cancelAnimationFrame(frame);
  lastTime = undefined;
  if (motion.matches || limited) {
    for (const layer of [actor, body, gun, ...echoes]) layer.style.transform = '';
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  render();
  if (!progress) frame = requestAnimationFrame(animate);
}

window.addEventListener('pointermove', event => { target = event; if (progress > 0 && progress < 1 && !limited && !motion.matches) render(); });
followScroll(measure);
window.addEventListener('resize', measure);
const geometry = new ResizeObserver(measure);
geometry.observe(wing);
geometry.observe(gallery);
new MutationObserver(measure).observe(gallery, { subtree: true, attributes: true, attributeFilter: ['data-wave', 'data-away'] });
new MutationObserver(measure).observe(document.querySelector('dialog'), { attributes: true, attributeFilter: ['open'] });
motion.addEventListener('change', measure);
measure();
if (!limited) followPointer();

if (!limited && !motion.matches && settings.animation?.typingMs !== 0) {
  const heading = document.querySelector('h1');
  heading.setAttribute('aria-label', heading.textContent);
  let index = 0;
  for (const node of [heading.firstChild, heading.querySelector('span').firstChild]) {
    const fragment = document.createDocumentFragment();
    for (const letter of node.textContent) {
      const glyph = document.createElement('span');
      glyph.className = 'glyph';
      glyph.textContent = letter;
      glyph.style.animationDelay = index++ * (settings.animation?.typingMs ?? 38) + 'ms';
      fragment.append(glyph);
    }
    node.replaceWith(fragment);
  }
}
if (!limited && !motion.matches) {
  enhance().catch(error => console.warn('Using static wing', error));
}

async function enhance() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, failIfMajorPerformanceCaveat: true });
  if (!context) return;
  const THREE = await import('./assets/journey-v2/vendor/three.module.js');
  // Keep texture dimensions independent of the responsive fallback.
  const img = new Image();
  img.src = wing.querySelector('img').src;
  await img.decode();
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  const source = new THREE.Texture(img);
  source.premultiplyAlpha = true;
  source.needsUpdate = true;

  // The source is flat. Fuse the silhouette and mip-chain bloom in one fullscreen draw.
  const cursor = new THREE.Vector2(-1, -1);
  const material = new THREE.ShaderMaterial({
    uniforms: { art: { value: source }, cursor: { value: cursor } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D art;
      uniform vec2 cursor;
      varying vec2 vUv;

      float outline(vec2 uv, float alpha) {
        vec2 d = fwidth(uv) * 1.1;
        float rim = max(texture2D(art, uv + vec2(d.x, 0)).a,
                        texture2D(art, uv - vec2(d.x, 0)).a);
        rim = max(rim, max(texture2D(art, uv + vec2(0, d.y)).a,
                           texture2D(art, uv - vec2(0, d.y)).a));
        return max(0., rim - alpha);
      }

      vec3 bloom(vec2 uv) {
        return .29 * textureLod(art, uv, 3.).rgb
             + .39 * textureLod(art, uv, 5.).rgb
             + .54 * textureLod(art, uv, 6.5).rgb;
      }

      void main() {
        vec2 uv = vUv;
        vec4 face = texture2D(art, uv);
        float light = 1. - smoothstep(0., .22, length((cursor - vUv) * vec2(1.6, 1.)));
        float rim = outline(uv, face.a);
        vec3 halo = bloom(uv) * (.65 + light) * ${Number(bloom).toFixed(2)};
        vec2 fade = smoothstep(vec2(0.), vec2(.06), min(vUv, 1. - vUv));
        vec3 rgb = face.rgb + rim * vec3(1.,.78,.53)
                 + halo * fade.x * fade.y * (1. - face.a);
        gl_FragColor = vec4(rgb, face.a + rim);
      }`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  const camera = new THREE.Camera();
  let frame = 0;
  let pointer;
  function draw() {
    frame = 0;
    const rect = actor.getBoundingClientRect();
    const width = Math.min(1400, Math.round(actor.offsetWidth * Math.min(devicePixelRatio, 1.6)));
    if (canvas.width !== width) renderer.setSize(width, width, false);
    if (pointer) {
      const { clientX: x, clientY: y } = pointer;
      cursor.set((x - rect.left) / rect.width, 1 - (y - rect.top) / rect.height);
    } else {
      cursor.set(-1, -1);

    }
    renderer.render(mesh, camera);
    wing.classList.add('live');
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const events = new AbortController();
  const options = { signal: events.signal };
  const observer = new ResizeObserver(schedule);
  function fallback() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    events.abort();
    wing.classList.remove('live');
    canvas.remove();
    mesh.geometry.dispose();
    source.dispose();
    material.dispose();
    renderer.dispose();
  }
  if (motion.matches) return fallback();
  renderer.debug.onShaderError = () => { throw new Error('Wing shader unavailable'); };
  try {
    draw();
  } catch (error) {
    fallback();
    throw error;
  }
  body.append(canvas);
  observer.observe(wing);
  motion.addEventListener('change', fallback, options);
  canvas.addEventListener('webglcontextlost', fallback, options);
  window.addEventListener('pointermove', event => {
    if (progress >= 1) return;
    pointer = event;
    schedule();
  }, options);
  document.documentElement.addEventListener('pointerleave', () => {
    pointer = null;
    schedule();
  }, options);
}
