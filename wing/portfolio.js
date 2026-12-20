import { cycleMode, modes, mode, projectResults, settings, duration, motion, still } from './config.js';
import { profileArt } from './art.js';
import { createMedia } from './media.js';

const byId = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
const list = byId('list');
const floating = byId('float');
const sound = byId('sound');
const inline = matchMedia('(max-width: 760px), (hover: none), (pointer: coarse)');
const projects = [];
let active, playing, audio, opener;
const featured = [];

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function links(host, entries = {}) {
  host.replaceChildren();
  for (const [label, href] of Object.entries(entries)) {
    if (!/^(https?:\/\/|mailto:)/i.test(href)) continue;
    const a = element('a', label + ' ↗');
    a.href = href;
    host.append(a);
  }
}

function tone(multiplier = 1) {
  if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime;
  oscillator.frequency.value = settings.audio.frequency * multiplier;
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(Math.min(.12, settings.audio.volume), now + .012);
  volume.gain.exponentialRampToValueAtTime(.0001, now + .22);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start();
  oscillator.stop(now + .24);
}
sound.disabled = !settings.audio?.enabled || !window.AudioContext;
sound.onclick = () => {
  const enabled = sound.getAttribute('aria-pressed') !== 'true';
  audio ??= new AudioContext();
  if (enabled) audio.resume();
  sound.setAttribute('aria-pressed', String(enabled));
  sound.querySelector('span').textContent = enabled ? 'Sound on' : 'Sound off';
  tone();
};

function updateMode() {
  byId('mode').querySelector('span').textContent = modes[mode];
  byId('mode').setAttribute('aria-label', 'Visual mode: ' + modes[mode] + '. Switch to ' + modes[(mode + 1) % 3]);
  document.body.dataset.mode = modes[mode];
}
byId('mode').onclick = () => { cycleMode(); tone(1.25); };
window.addEventListener('visualchange', updateMode);
updateMode();
profileArt(byId('object'));
if (settings.profile) {
  byId('bio').textContent = settings.profile.bio;
  for (const [name, value] of Object.entries(settings.profile.facts)) {
    byId('facts').append(element('dt', name), element('dd', value));
  }
}
if (settings.contacts) links(byId('links'), settings.contacts);

function palette(color) {
  const style = document.body.style;
  if (style.getPropertyValue('--cursor') === color) return;
  style.setProperty('--accent', color || '#65ffeb');
  style.setProperty('--cursor', color);
  window.dispatchEvent(new Event('palette'));
}

function activate(item) {
  palette(item.game.palette[0]);
  if (item === active) return;
  active?.row.classList.remove('active');
  item.row.classList.add('active');
  active = item;
  tone(1 + projects.indexOf(item) * .25);
}

function stop() {
  playing?.media.stop();
  playing = null;
  floating.classList.remove('show');
}
function preview(item, x, y) {
  if (dialog.open || document.hidden) return;
  if (playing !== item) {
    stop();
    activate(item);
    playing = item;
    if (!inline.matches) floating.replaceChildren(item.media.el);
    item.media.play();
  }
  if (inline.matches) return;
  const rect = item.row.getBoundingClientRect();
  const w = floating.offsetWidth, h = floating.offsetHeight;
  x ??= rect.left - w - 22;
  y ??= rect.top + rect.height / 2;
  const left = x + w + 30 < innerWidth ? x + 24 : x - w - 24;
  floating.style.left = Math.max(8, left) + 'px';
  floating.style.top = Math.max(8, Math.min(innerHeight - h - 8, y - h / 2)) + 'px';
  floating.classList.add('show');
}

function open(item, trigger) {
  opener = trigger;
  const { game, media, row } = item;
  const origin = trigger === row ? (media.el.isConnected ? media.el : row) : trigger.querySelector('.media');
  const start = origin.getBoundingClientRect();
  for (const feature of featured) feature.media.stop();
  stop();
  activate(item);
  byId('genre').textContent = item.caption;
  for (const [id, text] of Object.entries({
    title: game.name, description: game.summary, role: game.role, built: game.built
  })) byId(id).textContent = text;
  links(byId('actions'), game.links);
  byId('player').replaceChildren(media.el);
  dialog.showModal();
  dialog.scrollTop = 0;
  media.play(true);
  tone(1.5);
  const end = media.el.getBoundingClientRect();
  if (duration() && start.width) {
    media.el.animate([
      { transformOrigin: '0 0', transform: `translate(${start.left - end.left}px,${start.top - end.top}px) scale(${start.width / end.width},${start.height / end.height})` },
      { transformOrigin: '0 0', transform: 'none' }
    ], { duration: duration(), easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
byId('close').onclick = () => dialog.close();
dialog.onclose = () => {
  active.media.stop();
  opener.focus({ preventScroll: true });
  layout();
  tone(.75);
};

function add(game) {
  const row = element('button', '', 'row');
  row.type = 'button';
  row.setAttribute('aria-haspopup', 'dialog');
  row.style.setProperty('--tone', game.palette[0]);
  const caption = game.genre + (game.placeholder ? ' · Placeholder' : '');
  const arrow = element('span', '↗', 'arrow');
  arrow.setAttribute('aria-hidden', 'true');
  const number = String(projects.length + 1).padStart(2, '0');
  row.append(element('small', number, 'number'), element('strong', game.name),
    element('small', game.genre), element('small', game.placeholder ? 'Placeholder' : game.role), arrow);
  const item = { row, game, caption, media: createMedia(game) };
  projects.push(item);
  list.append(row);
  row.addEventListener('pointermove', event => {
    if (!inline.matches && event.pointerType === 'mouse') preview(item, event.clientX, event.clientY);
  });
  row.onfocus = () => { if (!inline.matches && row.matches(':focus-visible')) preview(item); };
  row.onblur = () => { if (!inline.matches) stop(); };
  row.onclick = () => open(item, row);
  return item;
}
list.onpointerleave = () => { if (!inline.matches) stop(); };

function feature(item) {
  const game = item.game;
  const button = element('button', '', 'feature');
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.style.setProperty('--tone', game.palette[0]);
  const media = createMedia(game);
  const heading = element('span', '', 'caption');
  heading.append(element('strong', game.name), element('small', item.caption));
  button.append(media.el, heading, element('span', game.summary, 'summary'));
  button.onclick = () => open(item, button);
  byId('gallery').append(button);
  featured.push({ media, button });
}

function updateGallery() {
  let nearest;
  let distance = Infinity;
  for (const item of featured) {
    const rect = item.media.el.getBoundingClientRect();
    const visible = rect.bottom > document.querySelector('header').offsetHeight && rect.top < innerHeight;
    const delta = Math.abs((rect.top + rect.bottom - innerHeight) / 2);
    if (visible && delta < distance) {
      nearest = item;
      distance = delta;
    }
  }
  for (const item of featured) {
    if (item === nearest && !document.hidden && !still()) item.media.play();
    else item.media.stop();
  }
}

const sections = [...document.querySelectorAll('nav a')];
function update() {
  document.body.classList.toggle('scrolled', scrollY > 20);
  const line = innerHeight * .48;
  let here;
  for (const link of sections) {
    if (document.querySelector(link.hash).getBoundingClientRect().top <= line) here = link;
    link.removeAttribute('aria-current');
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) here = sections.at(-1);
  here?.setAttribute('aria-current', 'location');
  if (dialog.open || !projects.length) return;
  updateGallery();
  const box = list.getBoundingClientRect();
  if (box.bottom < 0 || box.top > innerHeight) {
    stop();
    palette('');
  }
}

function layout() {
  if (dialog.open) return;
  stop();
  update();
}
inline.addEventListener('change', layout);
motion.addEventListener('change', layout);
window.addEventListener('resize', update);
window.addEventListener('scroll', () => {
  if (!inline.matches) stop();
  update();
}, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (dialog.open) {
    if (document.hidden) active.media.stop();
    else active.media.play(true);
  } else if (document.hidden) {
    stop();
    updateGallery();
  }
  else update();
});

const results = await projectResults;
list.replaceChildren();
const records = new Map();
results.forEach((result, index) => {
  if (result.status === 'fulfilled') records.set(settings.projects[index], add(result.value));
  else console.warn('Could not load project', result.reason);
});
for (const path of settings.featured ?? settings.projects ?? []) {
  if (records.has(path)) feature(records.get(path));
}
byId('showcase').hidden = !featured.length;
if (projects.length) layout();
else list.textContent = 'Projects couldn’t load. Please refresh the page.';
