import { still, motion, mode, bloom, pixels, colors } from './config.js';

export function profileArt(host, tone) {
  const canvas = document.createElement('canvas');
  host.append(canvas);
  const ctx = canvas.getContext('2d');
  const rifle = new Image();
  rifle.src = 'gun.svg';
  const fire = document.getElementById('fire');
  const hits = document.getElementById('hits');
  const aim = document.getElementById('aim');
  const elevation = document.getElementById('angle');
  const score = document.getElementById('score');
  const targetX = 535, halfSize = 36, floor = 208;
  const pivotX = 78, pivotY = 180;
  let away = false;
  let started, count = 0, misses = 0;
  let flash, knockback, resolved, angle, flight, end, contactY, intersects;

  function aimShot() {
    angle = aim.valueAsNumber * Math.PI / 180;
    // The ray only travels level or upward. Once above the near edge it
    // cannot enter the box from another side.
    const dx = targetX - halfSize - pivotX;
    contactY = pivotY - Math.tan(angle) * dx;
    intersects = contactY >= floor - 2 * halfSize && contactY <= floor;
    const distance = (intersects ? dx : 650 - pivotX) / Math.cos(angle);
    flight = (distance - 100) / 850;
    end = flight + (intersects ? .45 : .12);
  }
  aimShot();

  function draw(t) {
    const cyan = colors.accent ?? '#65ffeb';
    const red = '#ff425a';
    const impact = Math.min(1, Math.max(0, (t - flight) / (end - flight)));
    const recoil = Math.max(0, 1 - t * 8) ** 2;
    const enemy = targetX + (intersects && knockback ? 54 * Math.sin(impact * Math.PI) : 0);
    const player = 78 - 5 * recoil;
    ctx.clearRect(0, 0, 650, 250);
    function block(x, y, w, h, color, glow = 0) {
      ctx.fillStyle = color;
      ctx.shadowBlur = glow * bloom;
      ctx.shadowColor = color;
      ctx.fillRect(x,y,w,h);
      ctx.shadowBlur = 0;
    }
    block(0, floor, 650, 2, '#97b2c9');
    block(32, floor + 8, 154, 1, '#465369');
    block(460, floor + 8, 168, 1, '#465369');
    if (!away) block(player - 25, floor - 50, 50, 50, cyan, 24);
    block(enemy - 36, floor - 72, 72, 72, intersects && flash && impact > 0 && impact < .28 ? '#fff' : red, 28);
    block(enemy - 34, floor - 51, 31, 7, '#440e24');
    block(enemy - 32, floor - 50, 9, 5, '#fff');
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(-angle);
    const muzzle = 100 + player - pivotX;
    if (!away && rifle.naturalWidth) ctx.drawImage(rifle, muzzle - 110, -20, 112, 40);

    if (away) {
      ctx.restore();
      return;
    }
    block(muzzle, -3, recoil * 24, 6, '#fff', 15);
    if (t < flight) {
      const x = 100 + t * 850;
      const length = Math.min(100, x - muzzle);
      const beam = ctx.createLinearGradient(x - length, 0, x, 0);
      beam.addColorStop(0, cyan.slice(0, 7) + '00');
      beam.addColorStop(1, cyan);
      ctx.fillStyle = beam;
      ctx.fillRect(x - length, -2, length, 4);
      block(x,-3,7,6,'white',14);
    } else if (t >= end) {
      for (let x = 120; x < targetX - pivotX - halfSize; x += 24) {
        block(x, -1, 7, 2, cyan);
      }
    }
    ctx.restore();
    if (intersects && flash && impact < 1 && t >= flight) {
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4;
        const r = (38 + i * 2) * impact;
        const size = (1 - impact) * (i % 5 + 3);
        const y = contactY + Math.sin(a) * r - 75 * impact + 40 * impact ** 2;
        if (y < floor - size) block(enemy - 36 + Math.cos(a)*r, y, size, size, i % 3 ? cyan : red, 7);
      }
    }
  }

  function animate(now) {
    const t = still() ? end : (now - started) / 1000;
    if (!resolved && t >= flight) {
      resolved = true;
      if (intersects) {
        const effects = [flash && 'flash', knockback && 'knockback'].filter(Boolean);
        hits.value = 'Hit ' + ++count + ' · ' + (effects.join(' + ') || 'no effects');
        tone(.72);
      } else {
        hits.value = 'Miss ' + ++misses + ' · above target';
      }
      score.textContent = 'Shots ' + (count + misses) + ' · Hits ' + count + ' · Misses ' + misses;
    }
    draw(t);
    if (t < end) requestAnimationFrame(animate);
    else {
      fire.removeAttribute('aria-disabled');
      aimShot();
      draw(end);
    }
  }

  aim.oninput = () => {
    elevation.textContent = aim.value + '°';
    aim.setAttribute('aria-valuetext', aim.value + ' degrees above horizontal');
    if (!fire.hasAttribute('aria-disabled')) {
      aimShot();
      draw(end);
    }
  };
  aim.oninput();
  host.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    const y = (event.clientY - rect.top) * 250 / rect.height;
    aim.value = Math.round(Math.atan2(pivotY - y, targetX - pivotX) * 180 / Math.PI);
    aim.oninput();
  };

  fire.onclick = () => {
    if (fire.hasAttribute('aria-disabled')) return;
    fire.setAttribute('aria-disabled', 'true');
    flash = document.getElementById('flash').checked;
    knockback = document.getElementById('knockback').checked;
    resolved = false;
    started = performance.now();
    tone(1.4);
    animate(started);
  };

  function refresh() {
    const width = mode === 2 ? pixels * 5 : 1300;
    canvas.width = width;
    canvas.height = Math.round(width / 2.6);
    canvas.style.imageRendering = mode === 2 ? 'pixelated' : 'auto';
    canvas.style.filter = mode === 1 ? 'contrast(1.6) saturate(1.3)' : '';
    ctx.scale(width / 650, width / 650);
    draw(end);
  }
  rifle.onload = refresh;
  window.addEventListener('visualchange', refresh);
  motion.addEventListener('change', refresh);
  refresh();
  return {
    x: pivotX / 650,
    y: (floor - 25) / 250,
    size: 50 / 650,
    get aim() { return -angle; },
    leave(value) {
      if (value === away) return;
      away = value;
      if (!fire.hasAttribute('aria-disabled')) draw(end);
    }
  };
}
