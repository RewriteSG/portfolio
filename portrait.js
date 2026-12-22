import { colors, motion, still } from './config.js';

const stage = document.querySelector('.portrait');
const canvas = stage.querySelector('canvas');
const ctx = canvas.getContext('2d');
const rifle = document.querySelector('.gun');
const replay = document.getElementById('replay');
const about = stage.closest('#about');
const shots = [[267, 162], [398, 151], [336, 266], [236, 383], [416, 396]];
const tiles = [];
const interval = 300;
let frame, visible, played;

// Assign each tile to the first expanding impact that reaches it.
for (let y = 0; y < 540; y += 15) {
  for (let x = 135; x < 540; x += 15) {
    const jitter = Math.abs(Math.sin(x * 7.19 + y * 5.43) * 917.3) % 1 * 34;
    const breaksAt = Math.min(...shots.map(([tx, ty], i) => {
      const distance = Math.hypot(x - tx, y - ty);
      return distance < 109 + jitter
        ? i * interval + 128 + Math.min(300, distance * 1.4) + jitter
        : Infinity;
    }));
    tiles.push({ x, y, breaksAt, speed: Math.random() });
  }
}

function draw(ms) {
  const backdrop = about.classList.contains('alternate')
    ? colors.paper || '#fff7e9' : colors.background || '#20244a';
  ctx.clearRect(0, 0, 540, 540);
  const coral = colors.brand || '#ff846b';
  const gold = colors.accent || '#ffdb78';
  for (const tile of tiles) {
    const age = (ms - tile.breaksAt) / 380;
    if (age < 0) {
      ctx.fillStyle = backdrop;
      ctx.fillRect(tile.x, tile.y, 15, 15);
    } else if (age < 1) {
      ctx.fillStyle = age < .1 ? gold : tile.speed < .35 ? coral : '#424876';
      const size = Math.ceil(14 * (1 - age));
      ctx.fillRect(tile.x + 95 * age * tile.speed, tile.y + age * (220 * age - 165 * tile.speed), size, size);
    }
  }
  if (still() || stage.classList.contains('away')) return;
  const target = shots[Math.floor(ms / interval)];
  const [x, y] = target || [355, 270];
  const elapsed = ms % interval;
  const recoil = target ? Math.max(0, 1 - elapsed / 100) : 0;
  ctx.save();
  ctx.translate(43 - 6 * recoil, 464);
  ctx.fillStyle = coral;
  ctx.fillRect(-20, -20, 40, 40);
  ctx.rotate(Math.atan2(y - 464, x - 43));
  if (rifle.naturalWidth) ctx.drawImage(rifle, -20, -11, 60, 22);
  if (target && elapsed < 128) {
    const length = Math.hypot(y - 464, x - 43);
    ctx.fillStyle = gold;
    ctx.fillRect(40 + (length - 72) * elapsed / 128, -3, 32, 6);
  }
  ctx.restore();
}

function play() {
  cancelAnimationFrame(frame);
  played = true;
  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    draw(elapsed);
    if (elapsed < 2100) frame = requestAnimationFrame(tick);
    else replay.hidden = false;
  }
  tick(start);
}

function sync() {
  if (still()) {
    cancelAnimationFrame(frame);
    draw(2200);
    replay.hidden = true;
    played = false;
  } else if (!played) {
    if (visible && !stage.classList.contains('away')) play();
    else draw(-1);
  } else if (!replay.hidden) {
    draw(2200);
  }
}

if (ctx) {
  replay.onclick = play;
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .45;
    sync();
  }, { threshold: .45 }).observe(stage);
  const observer = new MutationObserver(sync);
  observer.observe(about, { attributes: true, attributeFilter: ['class'] });
  observer.observe(stage, { attributes: true, attributeFilter: ['class'] });
  motion.addEventListener('change', sync);
  sync();
}
