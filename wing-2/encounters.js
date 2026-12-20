import { settings, motion, still, bloom, clamp, mode, landingProgress } from './config.js';

const cyan = settings.appearance?.colors?.accent || '#65ffeb';
const colors = { heavy: '#ff343c', grunt: '#ff8879', flyer: '#ef3148', barrel: '#e83334', slime: '#93fa30' };
const arc = t => 4 * clamp(t) * (1 - clamp(t));
const ease = t => 1 - (1 - clamp(t)) ** 3;
const rifle = document.querySelector('#home .gun');

export function encounters(gallery, tone, { contact = false } = {}) {
  const cfg = settings.encounters;
  if (!cfg?.enabled) return;
  const waves = Object.entries(cfg.waves || {})
    .map(([name, types]) => ({ name, types: types.filter(type => cfg.enemies[type]?.weight > 0) }))
    .filter(wave => wave.types.length);
  if (!waves.length) return;
  let waveIndex = contact ? Math.floor(waves.length / 2) : 0;
  const canvas = document.createElement('canvas');
  canvas.className = 'encounter';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  gallery.append(canvas);
  const cards = [...gallery.querySelectorAll('.feature')];
  const dialog = document.querySelector('dialog');
  const header = document.querySelector('header');
  let timer, frame, due = 0;
  let opening = true;
  let away = false;
  const dock = {
    x: contact ? 0 : 1, y: 0, face: contact ? 1 : -1, size: contact ? 18 : cfg.hero.size,
    get active() { return !!frame; },
    leave(value) {
      if (away === value) return;
      away = value;
      sync();
    }
  };

  function clear() {
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  function platforms() {
    if (!contact && gallery.classList.contains('single') && landingProgress() < 1) return [];
    const top = header.offsetHeight;
    const edges = contact ? [gallery.getBoundingClientRect()] : cards.map(card => card.getBoundingClientRect());
    return edges
      .filter(rect => rect.top > top + 58 && rect.top < innerHeight - 12);
  }

  function sync() {
    if (away || still() || dialog.open || document.hidden || !platforms().length) {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      if (frame) clear();
      timer = frame = 0;
      return;
    }
    if (!frame && !timer) {
      const delay = opening && !contact && innerWidth <= 760 ? Math.max(2400, cfg.firstDelayMs) : cfg.firstDelayMs;
      timer = setTimeout(start, Math.max(delay, due - performance.now()));
    }
  }

  function start() {
    timer = 0;
    const edges = platforms();
    if (away || !edges.length) return;
    const wave = waves[waveIndex];
    canvas.dataset.wave = wave.name;
    delete canvas.dataset.result;
    const target = edges[1]?.left > edges[0].right ? edges[1] : edges[0];
    const origin = edges[0];
    const bounds = gallery.getBoundingClientRect();
    const size = Math.min(cfg.hero.size, target.width / 16, contact ? 18 : bounds.width < 800 ? 19 : 26);
    const padding = Math.ceil(size * 3.9);
    const height = padding + target.top - origin.top + 1;
    canvas.style.top = origin.top - bounds.top - padding + 'px';
    canvas.style.height = height + 'px';
    let renderedMode;
    function configureCanvas() {
      renderedMode = mode;
      const scale = mode === 2 ? .38 : Math.min(devicePixelRatio, 1.5);
      canvas.style.imageRendering = mode === 2 ? 'pixelated' : 'auto';
      canvas.style.filter = mode === 1 ? 'contrast(1.5) saturate(1.3)' : '';
      canvas.width = Math.ceil(bounds.width * scale);
      canvas.height = Math.ceil(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.translate(target.left - bounds.left, height - 1);
    }
    const handoff = opening && !contact && gallery.classList.contains('single');
    const samePlatform = origin === target;
    const mirror = handoff || (samePlatform && (opening ? !contact : Math.random() < .5));
    let from = samePlatform ? 0 : origin.right - target.left - size;
    const carry = contact || gallery.classList.contains('single');
    if (carry) {
      // Pick up the resting character, also when a formation enters mirrored.
      const resting = Math.max(size, Math.min(target.width - size, dock.x * target.width));
      from = mirror ? target.width - resting : resting;
    }
    const draw = scene(ctx, cfg, wave, target.width, size, from, origin.top - target.top + (carry ? dock.y : 0), tone, mirror);
    opening = false;
    const begin = performance.now();
    dock.size = size;

    let last = -Infinity, finish;
    function tick(now) {
      if (now - last < 1000 / 45) {
        frame = requestAnimationFrame(tick);
        return;
      }
      last = now;
      if (renderedMode !== mode) configureCanvas();
      clear();
      const result = draw(Math.max(0, now - begin) / 1000);
      dock.x = mirror ? 1 - draw.player.x / target.width : draw.player.x / target.width;
      dock.y = draw.player.y;
      dock.face = draw.player.facing * (mirror ? -1 : 1);
      if (result && !canvas.dataset.result) {
        canvas.dataset.result = result;
        finish = now + 500;
        waveIndex = (waveIndex + 1) % waves.length;
        const [min, max] = cfg.pauseMs;
        due = now + min + Math.random() * (max - min);
        // Leave room for one uninterrupted highlight between gallery waves.
        const clip = gallery.querySelector('.feature video:not([hidden])');
        if (clip && !clip.paused && Number.isFinite(clip.duration)) {
          due = Math.max(due, finish + Math.min(clip.duration, 15) * 1000);
        }
      }
      if (result && now >= finish) {
        clear();
        frame = 0;
        dock.y = 0;
        window.dispatchEvent(new Event('winghandoff'));
        sync();
      } else {
        frame = requestAnimationFrame(tick);
      }
    }
    frame = requestAnimationFrame(tick);
    window.dispatchEvent(new Event('winghandoff'));
  }

  new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = 0;
    clear();
    sync();
  }).observe(gallery);
  new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  window.addEventListener('scroll', sync, { passive: true });
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  sync();
  return dock;
}

function scene(ctx, cfg, wave, width, unit, from, drop, tone, mirror) {
  const hero = cfg.hero;
  const landing = width * hero.spawn;
  const entry = .72 / hero.speed;
  const player = {
    type: 'hero', x: from, y: drop, size: unit, hp: hero.health ?? 4,
    facing: 1, fired: -1, hurt: -1, next: entry + .32
  };
  // Keep the original wave formations while allowing enemy spawn overrides.
  const defaultSpawn = { heavy: .82, grunt: .88, flyer: .75, barrel: .78, slime: .85 };
  const positions = {
    'Crossfire': [.07, .93, .72],
    'Air Raid': [.18, .9, .73],
    'Chain Reaction': [.72, .59, .85, .95],
    'Slime Rush': [.1, .65, .83, .94],
    'Last Stand': [.93, .12, .08, .78]
  };
  const enemies = wave.types.map((type, index) => {
    const spec = cfg.enemies[type];
    const start = wave.name === 'Last Stand' && index < 4 ? [.05, .35, 1.35, 1.85][index] : .13 * index;
    const formation = positions[wave.name]?.[index];
    const home = width * (spec.spawn === defaultSpawn[type] ? formation ?? spec.spawn : spec.spawn);
    return {
      type, spec, home, start, size: unit * spec.size, x: home, y: 0,
      hp: type === 'heavy' ? 4 : type === 'barrel' ? 1 : 2,
      facing: home > landing ? -1 : 1, fired: -1, hurt: -1,
      next: entry + start + .28 + Math.random() * .48,
      phase: index * 1.9
    };
  });
  const bullets = [];
  const bursts = [];
  let time = 0, last = 0, ended, result, shots = 0;
  const jumpPhase = Math.random() * 1.48;

  function rect(x, y, w, h, fill, glow = 0) {
    ctx.fillStyle = fill;
    ctx.shadowColor = fill;
    ctx.shadowBlur = glow * bloom;
    ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
  }

  function actor(x, y, s, type, tint, recoil, facing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    ctx.translate(-recoil * s * .13, 0);
    if (type === 'heavy') {
      rect(-s/2, -s, s, s*.45, tint, 9);
      rect(-s/2, -s*.45, s, s*.45, tint, 9);
    } else if (type === 'barrel') {
      rect(-s*.34, -s, s*.68, s, tint, 7);
      for (const band of [.17,.8]) rect(-s*.35, -s*band, s*.7, s*.07, '#2e1420');
      ctx.fillStyle = '#ffdf54';
      ctx.beginPath();
      ctx.moveTo(0,-s*.76);
      ctx.lineTo(s*.27,-s*.28);
      ctx.lineTo(-s*.27,-s*.28);
      ctx.fill();
      rect(-1,-s*.59,2,s*.15,'#311524');
      rect(-1,-s*.4,2,2,'#311524');
    } else {
      rect(-s/2, -s, s, s, tint, 10);
      if (type === 'flyer') {
        for (const side of [-1,1]) {
          ctx.save();
          ctx.rotate(-side*.39);
          rect(side*s*.88-s*.5,-s*.3,s,s*.23,tint,5);
          ctx.restore();
        }
      }
      if (type === 'slime') {
        rect(s*.1,-s*.85,s*.22,s*.22,'#d6ff93');
        for (let i=1;i<5;i++) rect(-s*(.4+i*.19),-s*(.42+.28*Math.sin(time*9+i)),s*.16,s*.16,tint);
      }
    }
    if (type !== 'barrel' && type !== 'slime') {
      const length = type === 'heavy' ? 1.18 : .82;
      if (type === 'hero' && rifle?.naturalWidth) {
        ctx.drawImage(rifle, -s*.38, -s*.68, s*1.2, s*.432);
      } else {
        rect(0,-s*.55,s*length,s*.17,'#101728');
        rect(s*.1,-s*.53,s*(length-.18),s*.06,'#526386');
        rect(s*.16,-s*.4,s*.14,s*.25,'#131b2f');
      }
      if (recoil) rect(length*s,-s*.55,recoil*s*.42,s*.15,'#fff8bb',13);
    }
    ctx.restore();
  }

  function bolt(progress, x, y, endX, endY, tint) {
    if (progress < 0 || progress > 1) return;
    const dx = endX-x, dy = endY-y;
    ctx.save();
    ctx.translate(x+dx*progress,y+dy*progress);
    ctx.rotate(Math.atan2(dy,dx));
    const tail = Math.min(unit*3,Math.hypot(dx,dy)*progress);
    const trail = ctx.createLinearGradient(-tail,0,0,0);
    trail.addColorStop(0,tint+'00');
    trail.addColorStop(1,tint);
    rect(-tail,-1,tail,2,trail);
    rect(-2,-1.5,4,3,tint,8);
    ctx.restore();
  }

  function damage(target, amount = 1) {
    if (target.hp <= 0 || (target === player && time - target.hurt < .61)) return;
    target.hurt = time;
    target.hp -= amount;
    if (target.hp > 0) return;
    const explosive = target.type === 'barrel';
    bursts.push({
      x: target.x, y: target.y - target.size / 2, born: time, explosive,
      color: explosive ? (settings.appearance?.colors?.explosion ?? '#ff972f') : colors[target.type] || cyan,
      pieces: Array.from({ length: Math.min(1000, cfg.particles) * (explosive ? 2 : 1) }, () => ({
        dx: (Math.random() - .5) * (explosive ? 10 : 5),
        dy: 1 + Math.random() * 6, size: unit * (.05 + Math.random() * .16)
      }))
    });
    tone(explosive ? .2 : .52);
    if (explosive) {
      for (const foe of enemies) {
        if (foe.start <= time && Math.abs(foe.x - target.x) < width * .175) damage(foe, 2);
      }
    }
    if (player.hp <= 0 || enemies.every(foe => foe.hp <= 0)) {
      result = player.hp <= 0 ? 'defeat' : 'cleared';
      ended = time;
      bullets.length = 0;
    }
  }

  function fire(shooter, target) {
    const friendly = shooter === player;
    shooter.facing = target.x < shooter.x ? -1 : 1;
    shooter.fired = time;
    const travel = friendly ? .16 : .32 + Math.random() * .16;
    bullets.push({
      target, born: time, travel, pellets: Math.min(100, shooter.spec?.pellets ?? 1),
      x: shooter.x + shooter.facing * shooter.size * (shooter.type === 'heavy' ? 1.18 : .82),
      y: shooter.y - shooter.size * .46,
      aimY: target.y - target.size / 2,
      color: friendly ? cyan : colors[shooter.type]
    });
    tone(friendly ? 1.8 : .39);
  }

  function advance(dt) {
    time += dt;
    if (result) return;
    const leap = clamp(time / entry);
    const run = Math.max(0, time - entry) * hero.speed;
    const jump = arc(((run + jumpPhase) % 1.48 - .36) / .68) * clamp(run * 5);
    player.x = from + (landing - from) * leap + width * .098 * Math.sin(run * 2.8);
    player.y = drop * (1 - leap * leap) - unit * hero.jump * (arc(leap) + jump);
    let target;
    for (const foe of enemies) {
      const age = time - foe.start;
      if (foe.hp <= 0 || age < 0) continue;
      const speed = foe.spec.speed;
      foe.y = foe.size * (1 - ease(age / .38));
      foe.facing = player.x > foe.x ? 1 : -1;
      if (foe.type === 'flyer') {
        foe.x = foe.home + width * .09 * Math.sin(age * speed + foe.phase);
        foe.y -= unit * (1.65 + .7 * Math.sin(age * speed * 2 + foe.phase));
      } else if (foe.type === 'slime') {
        const hop = (age * speed + foe.phase) % 1;
        foe.y -= unit * 1.7 * arc(hop);
        foe.x += foe.facing * Math.min(Math.abs(player.x - foe.x), width * .134 * speed * dt);
        if (time > entry && Math.abs(foe.x-player.x) < unit && Math.abs(foe.y-player.y) < unit) {
          damage(player);
          foe.x -= foe.facing * width * .16;
          if (result) return;
        }
      } else if (foe.type === 'grunt') {
        foe.x = foe.home + width * .04 * Math.sin(age * speed + foe.phase);
      }
      if (time >= foe.next && foe.spec.pellets) {
        fire(foe, player);
        foe.next = time + 1.15 + Math.random() * .72;
      }
      if (age > .25 && !target) target = foe;
    }
    if (target) {
      player.facing = target.x < player.x ? -1 : 1;
      if (time >= player.next) {
        fire(player, target);
        shots++;
        player.next = time + (shots % hero.shots ? .33 : .69);
      }
    }
    for (let i = bullets.length - 1; i >= 0; i--) {
      const shot = bullets[i];
      if (time < shot.born + shot.travel) continue;
      bullets.splice(i, 1);
      if (shot.target === player) {
        const spread = (shot.pellets - 1) * unit * .16;
        if (Math.abs(player.y - unit / 2 - shot.aimY) > unit / 2 + spread) continue;
      }
      damage(shot.target);
      if (result) return;
    }
  }

  function drawBurst(burst) {
    const life = clamp((time - burst.born) / .5);
    const radius = unit * (burst.explosive ? 4 : 2);
    const glow = ctx.createRadialGradient(burst.x, burst.y, 0, burst.x, burst.y, radius);
    glow.addColorStop(0, burst.color);
    glow.addColorStop(1, burst.color + '00');
    ctx.save();
    ctx.globalAlpha = cfg.flash * (1-life) ** 4;
    rect(burst.x-radius, burst.y-radius, radius*2, radius*2, glow);
    ctx.globalAlpha = 1-life;
    for (const piece of burst.pieces) {
      const y = burst.y + unit * (7 * life * life - piece.dy * life);
      rect(burst.x + unit * piece.dx * life, y, piece.size, piece.size,
        piece.dy > 5 ? '#fff9ce' : burst.color);
    }
    ctx.restore();
  }

  function draw(elapsed) {
    const recent = bursts.at(-1);
    const speed = !result && recent && time - recent.born < .12 ? 1 - clamp(cfg.slowMotion) * .9 : 1;
    let delta = (elapsed - last) * speed;
    last = elapsed;
    while (delta > 0) {
      const step = Math.min(delta, 1 / 60);
      advance(step);
      delta -= step;
    }
    ctx.save();
    if (mirror) { ctx.translate(width, 0); ctx.scale(-1, 1); }
    const shake = bursts.length ? cfg.shake * clamp(1 - (time - bursts.at(-1).born) / .15) : 0;
    ctx.translate(shake * Math.sin(time * 93), -shake * Math.abs(Math.cos(time * 76)));
    ctx.globalAlpha = result ? clamp(1 - (time - ended) * 2) : clamp(time * 6);
    if (time < entry) {
      // Repeat the hero's fading square trail during each landing.
      ctx.save();
      for (let i = 1; i <= 4; i++) {
        const t = (time / entry) - i * .055;
        if (t < 0) break;
        const size = unit * (.72 - i * .12);
        ctx.globalAlpha = (1 - time / entry) * (.5 - i * .09);
        const x = from + (landing - from) * t;
        const y = drop * (1 - t * t) - unit * hero.jump * arc(t);
        rect(x - size / 2, y - unit / 2 - size / 2, size, size, cyan);
      }
      ctx.restore();
    }
    for (const body of [player, ...enemies]) {
      if (body.hp <= 0 || time < body.start) continue;
      const tint = time - body.hurt < .09 ? '#ffffff' : colors[body.type] || cyan;
      actor(body.x, body.y, body.size, body.type, tint, clamp(1 - (time - body.fired) * 9), body.facing);
    }
    for (const shot of bullets) {
      const progress = (time - shot.born) / shot.travel;
      const endY = shot.target === player ? shot.aimY : shot.target.y - shot.target.size / 2;
      for (let i = 0; i < shot.pellets; i++) {
        const offset = (i - (shot.pellets - 1) / 2) * unit * .32;
        bolt(progress, shot.x, shot.y, shot.target.x, endY + offset, shot.color);
      }
    }
    for (const burst of bursts) if (time - burst.born < .5) drawBurst(burst);
    ctx.restore();
    return result;
  }
  draw.player = player;
  return draw;
}
