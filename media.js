import { still, copy } from './config.js';

// The sample games share a 640×360 stage. No video downloads for mockups.
function scene(canvas, game) {
  const c = canvas.getContext('2d');
  const [light, dark] = game.palette;
  const { sin, cos, PI } = Math;
  function rect(x, y, w, h, color, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = color;
    c.fillRect(-w / 2, -h / 2, w, h);
    c.restore();
  }
  function poly(color, ...points) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.fill();
  }
  function sky() {
    const grad = c.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, '#090e20');
    grad.addColorStop(.58, dark);
    grad.addColorStop(1, '#090b18');
    rect(320, 180, 640, 360, grad);
    for (let i = 0; i < 84; i++) rect(i * 137 % 640, i * 83 % 180, 1, 1, '#ffffffae');
  }
  function arena(t) {
    rect(320, 180, 640, 360, '#071321');
    for (let i = 0; i < 21; i++) {
      rect(32 * i, 180, 1, 360, '#163045');
      rect(320, 32 * i, 640, 1, '#163045');
    }
    const x = 320 + 68 * sin(t), y = 180 + 47 * cos(t * 2);
    const angle = t * 1.45;
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + t * .12;
      const r = 110 + (i * 42 + 400 - t * 35 % 200) % 200;
      const ex = 320 + cos(a) * r, ey = 180 + sin(a) * r * .7;
      rect(ex, ey, 22, 22, '#ff5578', a);
      rect(ex, ey, 13, 13, '#4a1439', a);
    }
    c.shadowColor = light;
    c.shadowBlur = 14;
    for (let k = 0; k < 14; k++) {
      const r = (t * 460 + k * 32) % 448;
      const a = angle - r / 330;
      rect(x + cos(a) * r, y + sin(a) * r, 16, 4, '#caffff', a);
    }
    rect(x, y, 36, 36, light, angle / 2);
    c.shadowBlur = 0;
    rect(x + cos(angle) * 17, y + sin(angle) * 17, 58, 10, '#1d3350', angle);
    for (let i = 0; i < 5; i++) rect(36 + i * 24, 27, 19, 6, i < 4 ? light : dark);
  }
  function ascent(t) {
    sky();
    rect(452, 100, 88, 88, '#f5dfff', PI / 4);
    for (let i = 0; i < 15; i++) {
      const x = 720 - (i * 71 + t * 23) % 850;
      poly('#251950', x - 80, 360, x, 105 + 52 * sin(i * 5), x + 95, 360);
    }
    const step = Math.floor(t), f = t - step;
    const level = n => 233 + 40 * sin(n * 1.8);
    for (let i = -2; i < 5; i++) {
      const x = 220 + (i - f) * 174, y = level(step + i);
      poly('#110c27', x - 57, y, x + 57, y, x + 30, y + 63, x - 13, y + 98);
      rect(x, y, 116, 6, light);
      rect(x + 26, y + 25, 4, 36, '#432478');
      if (i > 0) rect(x, y - 42 + sin(t * 5) * 4, 13, 13, '#ffdd87', PI / 4);
    }
    const y = level(step) * (1 - f) + level(step + 1) * f - sin(PI * f) * 111 - 18;
    for (let i = 1; i < 8; i++) rect(220 - i * 11, y + i * 3, 24 - i * 3, 6, light);
    c.shadowBlur = 18;
    c.shadowColor = light;
    rect(220, y, 28, 28, 'white', PI * f);
    c.shadowBlur = 0;
    rect(229, y - 3, 6, 5, '#29134d');
  }
  function race(t) {
    sky();
    const bend = sin(t * .9) * 70;
    const horizon = 320 + bend;
    rect(320, 103, 84, 84, '#ffd385', PI / 4);
    for (let i = 0; i < 36; i++) {
      const h = 22 + 65 * (.5 + .5 * sin(i * 19.7));
      rect(i * 20, 164 - h / 2, 19, h, '#19162e');
      rect(i * 20, 163 - h / 2, 3, h * .6, '#7d3950');
    }
    rect(320, 260, 640, 200, '#311b31');
    poly('#151524', horizon - 15, 158, horizon + 15, 158, 660, 360, -20, 360);
    for (let i = 0; i < 14; i++) {
      const k = ((i + t * 7) % 14 / 14) ** 3;
      const y = 160 + k * 208, x = horizon - bend * k;
      for (const side of [-1, 1]) {
        rect(x + side * (14 + 330 * k), y, 5 + k * 26, 2 + k * 6, light);
        rect(x + side * (4 + 95 * k), y, 2 + 4 * k, 2 + 22 * k, '#ffe6ab', -side * .43);
      }
    }
    const x = 320 - bend * .8;
    poly('#ec5536', x - 70, 306, x - 64, 267, x - 33, 239, x + 33, 239, x + 64, 267, x + 70, 306);
    poly('#172039', x - 47, 265, x - 29, 244, x + 29, 244, x + 47, 265);
    rect(x, 290, 126, 23, '#271529');
    for (const side of [-1, 1]) {
      rect(x + side * 48, 304, 22, 18, '#090917');
      rect(x + side * 40, 285, 34, 7, '#ffb775');
      rect(x + side * 22, 313, 11, 12 + 7 * sin(t * 32), '#6afafa');
    }
  }
  const render = { squarefall: arena, ascension: ascent, overdrive: race }[game.media.demo] || arena;
  return t => render(t + .34);
}

export function createMedia(game) {
  const el = document.createElement('div');
  el.className = 'media';
  const { src, poster } = game.media;
  let draw, video, image;
  if (src && /\.(gif|webp|png|jpe?g|avif|svg)$/i.test(src)) {
    image = document.createElement('img');
    image.alt = (copy.project?.gameplay ?? '{name} gameplay').replace('{name}', () => game.name);
    image.loading = 'lazy';
    image.src = src;
    el.append(image);
  } else if (src) {
    video = document.createElement('video');
    video.muted = video.loop = video.playsInline = true;
    video.preload = 'none';
    if (poster) video.poster = poster;
    video.src = src;
    el.append(video);
  } else {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    el.append(canvas);
    draw = scene(canvas, game);
    draw(0);
  }
  const source = video || image;
  const recover = document.getElementById('recover');
  function showRetry() {
    if (el.closest('#player')) {
      recover.removeAttribute('aria-disabled');
      recover.textContent = copy.messages?.retry ?? 'Retry';
      recover.hidden = false;
    }
  }
  if (source) {
    const error = document.createElement('span');
    error.className = 'media-error';
    error.textContent = copy.messages?.mediaError ?? 'Gameplay preview unavailable';
    source.addEventListener('error', () => {
      source.style.display = 'none';
      el.append(error);
      showRetry();
    });
    source.addEventListener(video ? 'loadeddata' : 'load', () => {
      source.style.display = '';
      error.remove();
      if (el.closest('#player')) {
        const focused = document.activeElement === recover;
        recover.hidden = true;
        recover.removeAttribute('aria-disabled');
        if (focused) (video || document.getElementById('close')).focus({ preventScroll: true });
      }
    });
  }
  let frame, last = 0;
  function tick(now) {
    if (now - last >= 1000 / 30) {
      draw(now / 1000);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  return {
    el,
    keepPaused: false,
    retry() {
      if (recover.hasAttribute('aria-disabled')) return;
      recover.setAttribute('aria-disabled', 'true');
      recover.textContent = copy.messages?.loadingMedia ?? 'Loading preview…';
      if (video) {
        this.keepPaused = false;
        video.load();
        video.play().catch(showRetry);
      } else if (image) image.src = src;
    },
    play(full = false) {
      if (video) {
        video.controls = full;
        if (full) video.preload = 'metadata';
      }
      if (full && source?.error) {
        showRetry();
        return;
      }
      if (still() && !full) return;
      if (video && video.paused && !still() && !this.keepPaused) {
        video.play().catch(error => {
          // Native controls allow manual playback when autoplay is blocked.
          if (full && error.name === 'NotSupportedError') showRetry();
        });
      }
      if (draw && !frame && !still()) frame = requestAnimationFrame(tick);
    },
    stop(resetControls = false) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (video) {
        video.pause();
        if (resetControls) {
          video.controls = false;
          video.muted = true;
        }
      }
    }
  };
}
