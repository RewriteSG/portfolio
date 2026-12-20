import { followPointer } from './cursor.js?v=page-space';

import { settings, motion, limited, mode, pixels, levels, bloom, clamp } from './config.js';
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

function position(t) {
  return [155 * Math.sin(t), -76 * Math.sin(2 * t)];
}

function travel(delay) {
  const t = clamp((progress - delay) / (1 - delay));
  return t * t * (3 - 2 * t);
}

function render() {
  const scale = bounds.width / 800;
  const [x, y] = position(phase);
  const exit = travel(0);
  const offsetX = x * scale + exit * innerWidth * .35;
  const offsetY = y * scale - exit * bounds.height * .72;
  actor.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
  body.style.transform = `rotate(${9 * Math.sin(phase * 1.4)}deg)`;
  echoes.forEach((echo, index) => {
    const [ex, ey] = position(phase - .52 * (index + 1));
    const lag = travel(.065 * (index + 1));
    const left = ex * scale + lag * innerWidth * .35;
    const top = ey * scale - lag * bounds.height * .72;
    echo.style.transform = `translate(${left}px,${top}px) rotate(${24 - index * 4}deg)`;
  });
  if (target) {
    const dx = target.clientX - bounds.left - bounds.width / 2 - offsetX;
    const dy = target.clientY - bounds.top - bounds.height / 2 - offsetY;
    gun.style.transform = `rotate(${Math.atan2(dy, dx)}rad) scaleY(${dx < 0 ? -1 : 1})`;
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
  progress = clamp(scrollY / (innerHeight * .62));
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
window.addEventListener('scroll', measure, { passive: true });
window.addEventListener('resize', measure);
new ResizeObserver(measure).observe(wing);
new MutationObserver(measure).observe(document.querySelector('dialog'), { attributes: true, attributeFilter: ['open'] });
motion.addEventListener('change', measure);
measure();
if (!limited) followPointer();

// The same mode controls remain usable without WebGL.
const stillArt = document.createElement("div");
stillArt.className = "still-effect";
body.append(stillArt);
let fallbackVersion = 0;
function updateFallback() {
  const version = ++fallbackVersion;
  const useStatic = mode !== 0 && !wing.classList.contains("live");
  body.classList.toggle("paint", useStatic);
  stillArt.replaceChildren();
  if (!useStatic) return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = mode === 2 ? pixels : 480;
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.onload = () => {
    if (version !== fallbackVersion) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (mode === 1) {
      const image = ctx.getImageData(0,0,canvas.width,canvas.height);
      const step = 255 / levels;
      for (let i = 0; i < image.data.length; i++) {
        if (i % 4 !== 3) image.data[i] = Math.round(image.data[i] / step) * step;
      }
      ctx.putImageData(image,0,0);
    }
    canvas.style.imageRendering = mode === 2 ? 'pixelated' : 'auto';
    stillArt.append(canvas);
  };
  img.src = 'square.svg';
}
window.addEventListener("visualchange", updateFallback);
updateFallback();

if (!limited && !motion.matches) {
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
  enhance().catch(error => console.warn('Using static wing', error));
}

async function enhance() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, failIfMajorPerformanceCaveat: true });
  if (!context) return;
  const THREE = await import('../assets/journey-v2/vendor/three.module.js');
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
    uniforms: { art: { value: source }, cursor: { value: cursor }, effect: { value: mode } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D art;
      uniform vec2 cursor;
      uniform int effect;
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
        vec2 uv = effect == 2 ? (floor(vUv * ${pixels.toFixed(1)}) + .5) / ${pixels.toFixed(1)} : vUv;
        vec4 face = texture2D(art, uv);
        if (effect == 1) face.rgb = floor(face.rgb * ${levels.toFixed(1)} + .5) / ${levels.toFixed(1)};
        float light = 1. - smoothstep(0., .22, length((cursor - vUv) * vec2(1.6, 1.)));
        float rim = outline(uv, face.a);
        vec3 halo = bloom(uv) * (.65 + light) * ${Number(bloom).toFixed(2)};
        vec2 fade = smoothstep(vec2(0.), vec2(.06), min(vUv, 1. - vUv));
        vec3 rgb = face.rgb * (1. + .34 * light) + rim * vec3(.51,.82,1.)
                 + halo * fade.x * fade.y * (1. - .92 * face.a);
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
    const ratio = Math.min(devicePixelRatio, 1.6, 1400 / rect.width);
    const width = Math.round(rect.width * ratio);
    if (canvas.width !== width) renderer.setSize(width, width, false);
    if (pointer) {
      const { clientX: x, clientY: y } = pointer;
      cursor.set((x - rect.left) / rect.width, 1 - (y - rect.top) / rect.height);
    } else {
      cursor.set(-1, -1);

    }
    material.uniforms.effect.value = mode;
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
    updateFallback();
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
  updateFallback();
  observer.observe(wing);
  window.addEventListener('visualchange', schedule, options);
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
