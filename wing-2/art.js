import { still, motion, mode, bloom, pixels } from './config.js';

export function profileArt(host) {
  const canvas = document.createElement('canvas');
  host.append(canvas);
  const ctx = canvas.getContext('2d');
  const rifle = new Image();
  rifle.src = 'gun.svg';
  let visible = false;
  let frame, last;
  let time = .5;

  function draw(t) {
    const cyan = '#65ffeb';
    const red = '#ff425a';
    const floor = 208;
    const shot = (t * 1.45) % 1;
    const impact = Math.max(0, (shot - .58) / .42);
    const recoil = Math.max(0, 1 - shot * 8) ** 2;
    const enemy = 535 + 20 * Math.sin(t * 1.6) + 12 * Math.sin(impact * Math.PI);
    const player = 78 + Math.sin(t * 2) * 13 - 5 * recoil;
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
    block(player - 25, floor - 50, 50, 50, cyan, 24);
    block(enemy - 36, floor - 72, 72, 72, impact > 0 && impact < .16 ? '#fff' : red, 28);
    block(enemy - 34, floor - 51, 31, 7, '#440e24');
    block(enemy - 32, floor - 50, 9, 5, '#fff');
    const muzzle = player + 100;
    if (rifle.naturalWidth) ctx.drawImage(rifle, player - 10, 160, 112, 40);
    block(muzzle, 177, recoil * 24, 6, '#fff', 15);
    if (shot < .58) {
      const x = muzzle + (enemy - 36 - muzzle) * shot / .58;
      const length = Math.min(100, x - muzzle);
      const beam = ctx.createLinearGradient(x - length, 0, x, 0);
      beam.addColorStop(0, '#65ffeb00');
      beam.addColorStop(1, cyan);
      ctx.fillStyle = beam;
      ctx.fillRect(x - length, 178, length, 4);
      block(x,177,7,6,'white',14);
    } else {
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4;
        const r = (38 + i * 2) * impact;
        const size = (1 - impact) * (i % 5 + 3);
        const y = 180 + Math.sin(a) * r - 75 * impact + 40 * impact ** 2;
        if (y < floor - size) block(enemy - 36 + Math.cos(a)*r, y, size, size, i % 3 ? cyan : red, 7);
      }
    }
  }

  function animate(now) {
    if (now - last >= 1000 / 30) {
      time += Math.min(80, now - last) / 1000;
      last = now;
      draw(time);
    }
    frame = requestAnimationFrame(animate);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    const width = mode === 2 ? pixels * 5 : 1300;
    canvas.width = width;
    canvas.height = Math.round(width / 2.6);
    canvas.style.imageRendering = mode === 2 ? 'pixelated' : 'auto';
    canvas.style.filter = mode === 1 ? 'contrast(1.6) saturate(1.3)' : '';
    ctx.scale(width / 650, width / 650);
    draw(still() ? .24 : time);
    if (visible && !document.hidden && !still() && !document.querySelector('dialog[open]')) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  rifle.onload = refresh;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(host);
  new MutationObserver(refresh).observe(document.querySelector('dialog'), { attributes:true, attributeFilter:['open'] });
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('visualchange', refresh);
  motion.addEventListener('change', refresh);
  refresh();
}
