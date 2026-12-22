import { motion, still, clamp } from './config.js';
import { followScroll, finishDive, enableProjectsTheme } from './scroll.js?v=pixels';
import { drawWall, ease } from './wall.js';

export function projectSequence(gallery, games, play) {
  const show = gallery.parentElement;
  const projects = document.querySelector('#projects');
  const header = document.querySelector('header');
  function panel(section) {
    section.classList.add('collection');
    const content = document.createElement('div');
    content.className = 'panel';
    content.append(...section.querySelectorAll(':scope > :not(.pixel-edge)'));
    section.append(content);
    return content;
  }
  const grid = panel(show);
  const directory = panel(projects);
  enableProjectsTheme();
  const wall = document.createElement('canvas');
  wall.className = 'pixel-wall';
  wall.setAttribute('aria-hidden','true');
  show.append(wall);
  const link = document.createElement('a');
  link.href = '#projects';
  link.textContent = 'All projects →';
  const heading = grid.querySelector('h2');
  const label = document.createElement('span');
  label.className = 'showcase-label';
  label.append(...heading.childNodes);
  heading.append(label,link);
  const sprite = document.createElement('div');
  sprite.className = 'runner';
  sprite.setAttribute('aria-hidden','true');
  const gun = new Image();
  gun.src = 'gun.svg';
  sprite.append(gun);
  show.append(sprite);
  const dock = {active:true, face:1, size:28, leave: away => { sprite.hidden = away; }};
  let bar, runway, travel, height, roofs, previous, backwards = false;
  function layout() {
    bar = header.offsetHeight;
    height = Math.max(1, innerHeight-bar);
    const width = show.clientWidth;
    const flat = still();
    wall.width = width;
    wall.height = height;
    sprite.hidden = flat;
    travel = flat ? 0 : Math.max(height*.9, Math.min(1180,width*.88));
    grid.style.minHeight = directory.style.minHeight = height+'px';
    const rect = grid.getBoundingClientRect();
    const overflow = Math.max(0,rect.height-height);
    runway = flat ? rect.height : Math.max(overflow, height*.29*(games.length-1));
    show.style.height = runway+travel+'px';
    dock.size = width < 600 ? 21 : 29;
    sprite.style.width = dock.size+'px';
    roofs = games.map(({button}) => {
      const r = button.getBoundingClientRect();
      return { x:r.left-rect.left, y:r.top-rect.top, w:r.width };
    });
    render();
  }
  function render() {
    const top = show.getBoundingClientRect().top;
    const distance = bar-top;
    const flat = !travel;
    const offset = distance-runway;
    const t = flat || offset < 1 ? 0 : offset >= travel-1 ? 1 : offset/travel;
    const reveal = .35;
    const approach = ease(0,.29,t);
    // Hold the split briefly after the square lands.
    const slideStart = .89;
    const settle = ease(slideStart,1,t);
    const slide = reveal*approach+(1-reveal)*settle;
    const moving = t>0 && t<1;
    if (previous !== undefined && t !== previous && moving) {
      backwards = t < previous;
      if (backwards ? t<slideStart+.03 : t>.19) finishDive(projects,(backwards ? -t : 1-t)*travel);
    }
    previous = t;
    wall.hidden = !moving;
    grid.inert = !flat && t>=.27;
    directory.inert = !flat && t<=slideStart;
    const lift = flat ? 0 : clamp(distance/runway)*Math.max(0,grid.offsetHeight-height);
    const pin = flat ? 0 : Math.min(Math.max(0,distance),runway+travel);
    grid.style.transform = 'translate('+(-slide*100)+'%,'+(pin-lift)+'px)';
    label.style.setProperty('--shift',reveal*approach*(1-settle)*show.clientWidth+'px');
    directory.style.transform = flat ? '' : 'translate('+((1-slide)*100)+'%,'+((t-1)*travel)+'px)';
    if (flat) return;
    const p = clamp(distance/runway)*(roofs.length-1);
    const i = Math.floor(p);
    const a = roofs[i], b = roofs[i+1] || a;
    const step = p-i;
    const sign = b.x < a.x ? -1 : 1;
    const hop = clamp((step-.27)/.52);
    const mix = hop*hop*(3-2*hop);
    const arc = 4*hop*(1-hop);
    const x1 = a.x+a.w*(.5+sign*.33*clamp(step/.27));
    const x2 = b.x+b.w*(.5-sign*.33*clamp((1-step)/.21));
    const x = x1+(x2-x1)*mix;
    const y = pin-lift+a.y+(b.y-a.y)*mix-arc*55;
    const list = directory.querySelector('#list');
    const endX = list.offsetLeft+list.offsetWidth*.82;
    const reading = Math.max(0,Math.min(distance-pin,directory.offsetHeight-height));
    const endY = pin+list.offsetTop+reading;
    // Travel with the preview until takeoff. The apex must clear the wall
    // even on phones where the last preview sits far below the divider.
    const jump = ease(.55,.78,t);
    const width = show.clientWidth;
    const seam = width*(1-reveal);
    const launch = x-width*reveal;
    const land = width*.82;
    const crossing = (seam-launch)/(land-launch);
    const startY = y-pin;
    const apex = Math.max(dock.size+8,Math.min(startY,list.offsetTop)-dock.size*1.5);
    const px = (x-width*slide)*(1-jump)+(land+(endX-land)*settle)*jump;
    const py = pin+apex+(jump<crossing
      ? (startY-apex)*(1-jump/crossing)**2
      : (endY-pin-apex)*((jump-crossing)/(1-crossing))**2);
    const walk = Math.sin((p+settle)*Math.PI*16)*(1-arc);
    if (moving) {
      wall.style.transform = 'translateY('+Math.round(pin)+'px)';
      const angle = Math.atan2(apex-startY,seam-launch)*approach*(1-jump);
      const recoil = drawWall(wall,width*(1-slide),apex-dock.size/2,
        dock.size,t,backwards,launch+dock.size*Math.cos(angle),startY-dock.size/2+dock.size*Math.sin(angle));
      gun.style.transform = 'translateX('+(-recoil*6)+'px) rotate('+angle+'rad)';
    } else gun.style.transform = '';
    sprite.style.transform = 'translate('+(px-dock.size/2)+'px,'+(py-dock.size-2*Math.abs(walk))+'px) rotate('+
      (walk*6+arc*15+Math.sin(jump*Math.PI*2)*14)+'deg) scaleX('+(backwards && moving ? -1 : 1)+')';
    dock.x = px/show.clientWidth;
    dock.y = py;
    dock.exit = projects.getBoundingClientRect().bottom-height-bar;
  }
  dock.go = i => scrollTo(0,scrollY+show.getBoundingClientRect().top-bar+
    (still() ? roofs[i].y-60 : runway*i/Math.max(1,roofs.length-1)));
  games.forEach(({button},i) => button.addEventListener('focus',()=>{
    if (!still() && button.matches(':focus-visible') && button.getBoundingClientRect().right < 1) dock.go(i);
  }));
  projects.addEventListener('focusin',e=>{
    if (e.target.matches('.row:focus-visible') && directory.getBoundingClientRect().left>1)
      projects.scrollIntoView();
  });
  followScroll(()=>{ render(); if (!document.querySelector('dialog').open) play(); });
  const observer = new ResizeObserver(layout);
  for (const target of [grid,directory,header]) observer.observe(target);
  motion.addEventListener('change',layout);
  window.addEventListener('resize',layout);
  layout();
  return dock;
}
