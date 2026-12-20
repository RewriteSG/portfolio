import { colors, copy, cycleMode, modes, mode, projectResults, settings, duration, motion, still } from './config.js';
import { profileArt } from './art.js';
import { createMedia } from './media.js';
import { encounters } from './encounters.js?v=survival';

const byId = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
const list = byId('list');
const floating = byId('float');
const sound = byId('sound');
const inline = matchMedia('(max-width: 760px), (hover: none), (pointer: coarse)');
const projects = [];
const labels = copy.project || {};
const controls = copy.controls || {};
const messages = copy.messages || {};
const modeLabel = i => controls[modes[i].toLowerCase()] ?? modes[i];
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
    const a = element('a', label + ' ' + (labels.externalArrow ?? '↗'));
    a.href = href;
    if (host.id === 'links') a.dataset.edit = 'contacts.' + label;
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
  updateSound(enabled);
  tone();
};

function updateSound(enabled) {
  const key = enabled ? 'soundOn' : 'soundOff';
  sound.dataset.edit = 'copy.controls.' + key;
  sound.querySelector('span').textContent = controls[key] ?? (enabled ? 'Sound on' : 'Sound off');
}
updateSound(false);

function updateMode() {
  byId('mode').dataset.edit = 'copy.controls.' + modes[mode].toLowerCase();
  byId('mode').querySelector('span').textContent = modeLabel(mode);
  byId('mode').setAttribute('aria-label',
    (controls.modeLabel ?? 'Visual mode: {current}. Switch to {next}')
      .replace('{current}', () => modeLabel(mode)).replace('{next}', () => modeLabel((mode + 1) % 3)));
  document.body.dataset.mode = modes[mode];
}
byId('mode').onclick = () => { cycleMode(); tone(1.25); };
window.addEventListener('visualchange', updateMode);
updateMode();
profileArt(byId('object'));
if (settings.profile) {
  byId('bio').textContent = settings.profile.bio;
  byId('approach').textContent = settings.profile.approach || '';
}
if (settings.contacts) links(byId('links'), settings.contacts);
if (byId('links').childElementCount) encounters(byId('links'), tone, { contact: true });

function palette(color) {
  const style = document.body.style;
  if (style.getPropertyValue('--cursor') === color) return;
  style.setProperty('--accent', color || colors.accent || '#65ffeb');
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
    if (!inline.matches) {
      byId('preview-title').textContent = item.game.name;
      byId('preview-media').replaceChildren(item.media.el);
    }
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
  const actions = byId('actions');
  links(actions, game.links);
  if (!actions.childElementCount) {
    actions.textContent = game.availability || (game.placeholder
      ? labels.sample ?? 'Sample preview only. No playable build.'
      : labels.unavailable ?? 'No public build available.');
  }
  byId('player').replaceChildren(media.el);
  dialog.dataset.project = item.path;
  dialog.showModal();
  dialog.scrollTop = 0;
  media.play(true);
  tone(1.5);
  const end = media.el.getBoundingClientRect();
  if (duration() && start.width && end.width) {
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

function projectTitle(game) {
  const title = element('strong', game.name);
  const { shapes, svg, bloom } = game.emblem || {};
  let icon;
  if (svg && /^(?:[\w-]+\/)*[\w-]+\.svg$/i.test(svg)) {
    icon = new Image();
    icon.alt = '';
    icon.src = svg;
  } else if (Array.isArray(shapes)) {
    const ns = 'http://www.w3.org/2000/svg';
    icon = document.createElementNS(ns, 'svg');
    icon.setAttribute('viewBox', '0 0 100 100');
    for (const shape of shapes) {
      const points = shape?.points;
      if (!Array.isArray(points) || ![6, 8].includes(points.length) || !points.every(Number.isFinite)) continue;
      const polygon = document.createElementNS(ns, 'polygon');
      polygon.setAttribute('points', points.join(' '));
      polygon.setAttribute('fill', game.palette[shape.color] || game.palette[0]);
      icon.append(polygon);
    }
    if (!icon.childElementCount) return title;
  } else return title;
  icon.classList.add('emblem');
  icon.setAttribute('aria-hidden', 'true');
  icon.style.setProperty('--glow', Number(bloom) || 0);
  title.prepend(icon);
  return title;
}

function add(game, path) {
  const row = element('button', '', 'row');
  row.dataset.project = path;
  row.type = 'button';
  row.setAttribute('aria-haspopup', 'dialog');
  row.style.setProperty('--tone', game.palette[0]);
  const separator = labels.separator ?? ' · ';
  const caption = game.genre + (game.placeholder ? separator + (labels.placeholder ?? 'Placeholder') : '');
  const arrow = element('span', labels.rowArrow ?? '→', 'arrow');
  arrow.setAttribute('aria-hidden', 'true');
  const number = String(projects.length + 1).padStart(2, '0');
  const systems = Array.isArray(game.systems) ? game.systems.join(separator) : game.role;
  row.append(element('small', number, 'number'), projectTitle(game),
    element('small', systems, 'systems'), arrow);
  const item = { path, row, game, caption, media: createMedia(game) };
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
  button.dataset.project = item.path;
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.style.setProperty('--tone', game.palette[0]);
  const media = createMedia(game);
  const heading = element('span', '', 'caption');
  heading.append(projectTitle(game), element('small', item.caption));
  button.append(media.el, heading, element('span', game.summary, 'summary'),
    element('span', labels.inspect ?? 'How I built it →', 'inspect'));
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
  if (result.status === 'fulfilled') records.set(settings.projects[index], add(result.value, settings.projects[index]));
  else console.warn('Could not load project', result.reason);
});
for (const path of settings.featured ?? settings.projects ?? []) {
  if (records.has(path)) feature(records.get(path));
}
if (!featured.length && projects.length) {
  const notice = document.querySelector('#showcase .notice');
  notice.dataset.edit = 'copy.messages.noFeatures';
  notice.textContent = messages.noFeatures ?? 'No featured projects yet.';
}
if (featured.length) encounters(byId('gallery'), tone);
if (settings.projects?.length === 0) {
  for (const notice of document.querySelectorAll('.notice')) {
    notice.dataset.edit = 'copy.messages.empty';
    notice.textContent = messages.empty ?? 'No projects yet.';
  }
} else if (projects.length !== results.length || !projects.length) {
  for (const notice of document.querySelectorAll('.notice')) {
    const retry = element('button', messages.retry ?? 'Retry');
    retry.dataset.edit = 'copy.messages.retry';
    retry.type = 'button';
    retry.onclick = () => {
      history.replaceState(null, '', '#' + notice.closest('section').id);
      location.reload();
    };
    notice.dataset.edit = projects.length ? 'copy.messages.partial' : 'copy.messages.failed';
    notice.append(projects.length ? messages.partial ?? 'Some projects couldn’t load.'
      : messages.failed ?? 'Projects couldn’t load.', ' ', retry);
  }
}
layout();
