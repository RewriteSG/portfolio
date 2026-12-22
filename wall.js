import { clamp, colors } from './config.js';

export function ease(a,b,t) {
  const f = clamp((t-a)/(b-a));
  return f*f*(3-2*f);
}

export function drawWall(canvas, seam, hole, size, t, backwards, muzzle, aimY) {
  const c = canvas.getContext('2d');
  const unit = Math.max(4,Math.round(size/5));
  const snap = n => Math.round(n/unit)*unit;
  const paper = colors.paper || '#fff7e9';
  const ink = colors.background || '#20244a';
  const shots = [.29,.38,.47];
  const lastHit = shots[shots.length-1]+.05;
  const gap = ease(backwards ? .2 : lastHit, backwards ? .38 : .57,t);
  const center = Math.round(seam);
  const origin = Math.round(hole);
  const pixel = Math.max(2,Math.round(size/10));
  const reach = pixel*7;
  const radius = size*.9*gap;
  c.clearRect(0,0,canvas.width,canvas.height);

  // Cover fractional panel edges with just the two opaque section colors.
  c.fillStyle = paper;
  c.fillRect(center-reach,0,reach,canvas.height);
  c.fillStyle = ink;
  c.fillRect(center,0,reach,canvas.height);

  if (radius) {
    const tide = (t-lastHit)*16;
    const rows = Math.ceil(radius/pixel);
    // Keep the ripples inside the opening as the wall slides away.
    for (let row=-rows; row<rows; row++) {
      const y = origin+row*pixel;
      if (y+pixel<=0 || y>=canvas.height) continue;
      const strength = ease(0,pixel*4,radius-Math.abs(y+pixel/2-origin));
      const drift = Math.abs(Math.sin(row*73.47)*318.67)%1;
      const wave = 2.3*Math.sin(row*.16+tide)+1.5*Math.sin(row*.41-tide*1.4);
      const edge = center+pixel*Math.round((wave+2*drift-1)*strength);
      c.fillStyle = paper;
      c.fillRect(center-reach,y,edge-center+reach,pixel);
      c.fillStyle = ink;
      c.fillRect(edge,y,center+reach-edge,pixel);
      const cycle = (drift+t*3)%1;
      const lift = pixel*Math.round(4*cycle*(1-cycle)*(2+3*drift)*strength);
      if (lift>pixel) {
        if (drift<.6) c.fillRect(edge-lift,y,pixel,pixel);
        c.fillStyle = paper;
        if (drift>.45) c.fillRect(edge+lift,y,pixel,pixel);
      }
    }
  }
  if (backwards) return 0;
  let kick = 0;
  shots.forEach((at,i)=>{
    const flight = (t-at)/.05;
    if (flight>=0 && flight<1) {
      kick = 1-flight;
      const x = muzzle+(seam-muzzle)*flight;
      const y = aimY+(hole-aimY)*flight;
      c.save();
      c.translate(x,y);
      c.rotate(Math.atan2(hole-aimY,seam-muzzle));
      c.fillStyle = ink;
      c.fillRect(-13,-2,16,5);
      c.fillStyle = colors.brand || '#ff846b';
      c.fillRect(-10,-1,12,3);
      c.restore();
    }
    const age = (t-at-.05)/.15;
    if (age<=0 || age>=1) return;
    for (let n=0;n<18;n++) {
      const angle = n*2.4+i;
      const speed = size*(1.2+n%5*.4);
      const x = seam+Math.cos(angle)*speed*age;
      const y = hole+Math.sin(angle)*speed*age+size*2*age*age;
      c.fillStyle = x<seam ? ink : paper;
      const w = Math.ceil(unit*1.6*(1-age));
      c.fillRect(snap(x),snap(y),w,w);
    }
  });
  return kick;
}
