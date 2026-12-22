import { copy, projectResults, settings, duration, motion, still } from './config.js';
import { shooterJourney } from './journey.js?v=portrait';
import { profileArt } from './art.js?v=arcade';
import { createMedia } from './media.js';
import { encounters } from './encounters.js?v=arcade';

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
let active, playing, audio, opener, dialogMedia, mediaSlot;
const featured = [];
// The preview never changes the saved manifest or exposes examples on the public host.
const arcadePreview = ['127.0.0.1', 'localhost', '[::1]', 'preview.invalid'].includes(location.hostname)
  && new URLSearchParams(location.search).has('arcade');
let arcade, arcadeReturn;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function links(host, entries = {}, append = false) {
  if (!append) host.replaceChildren();
  for (const [label, href] of Object.entries(entries)) {
    if (!/^(https?:\/\/|mailto:)/i.test(href)) continue;
    const profile = host.id === 'links' && label === 'GitHub'
      ? href.match(/^https:\/\/github\.com\/([\w-]+)\/?$/i)?.[1] : null;
    const name = profile ? label + ' @' + profile : label;
    const a = element('a', name + ' ' + (labels.externalArrow ?? '↗'));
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

profileArt(byId('object'), tone);
if (settings.profile) {
  byId('bio').textContent = settings.profile.bio;
  byId('approach').textContent = settings.profile.approach || '';
}
if (settings.contacts) links(byId('links'), settings.contacts);
const contact = byId('links').childElementCount && encounters(byId('links'), tone, { contact: true });

function palette(color) {
  const style = document.body.style;
  if (style.getPropertyValue('--cursor') === color) return;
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
function preview(item) {
  if (dialog.open || document.hidden) return;
  if (playing !== item) {
    stop();
    activate(item);
    playing = item;
    if (!inline.matches) {
      byId('preview-title').replaceChildren(projectTitle(item.game));
      floating.style.setProperty('--tone', item.game.palette[0]);
      byId('preview-media').replaceChildren(item.media.el);
    }
    item.media.play();
  }
  if (inline.matches) return;
  const rect = item.row.getBoundingClientRect();
  const h = floating.offsetHeight;
  const above = rect.top - h - 12;
  const below = rect.bottom + 12;
  const fitsAbove = above >= document.querySelector('header').offsetHeight;
  floating.style.right = Math.max(8, innerWidth - rect.right) + 'px';
  floating.style.top = (fitsAbove ? above : below) + 'px';
  floating.classList.toggle('show', fitsAbove || below + h <= innerHeight - 8);
}

// Keep project copy editable as plain text. Only headings and inline code are styled.
function renderBreakdown(value) {
  const blocks = String(value ?? '').trim().split(/\n\s*\n/).filter(Boolean);
  const built = byId('built');
  byId('built-heading').hidden = !blocks.length || blocks[0].startsWith('## ');
  built.replaceChildren();
  for (let text of blocks) {
    const heading = text.match(/^## ([^\n]+)\n?/);
    if (heading) {
      built.append(element('h3', heading[1]));
      text = text.slice(heading[0].length);
    }
    if (!text) continue;
    const paragraph = element('p');
    text.split(/`([^`]+)`/).forEach((part, index) => {
      paragraph.append(index % 2 ? element('code', part) : part);
    });
    built.append(paragraph);
  }
}

// Decode selected frames independently to preserve playback time even on hosts
// that cannot seek a streaming video via byte ranges.
let clearAttachment = () => {};
let previousView, resumeOnReturn;
function setupAttachment(game, video) {
  const panel = byId('attachment');
  panel.hidden = !video || game.media.src !== 'assets/amalgation-highlight.mp4';
  if (panel.hidden) return;
  const steps = [
    [4.4, 'The ram head carries health, defense and a knockback attack.'],
    [6.4, 'The green squares mark attachment points on the body.'],
    [8.4, 'The head snaps into place at its hand-set position.']
  ];
  const buttons = [...panel.querySelectorAll('button:not(#resume)')];
  const status = panel.querySelector('output');
  const resume = byId('resume');
  const frame = document.createElement('video');
  frame.muted = frame.playsInline = true;
  frame.className = 'closeup';
  frame.setAttribute('aria-hidden', 'true');
  const controller = new AbortController();
  let url, loading, selected;
  async function loadFrames() {
    const response = await fetch(video.src, { signal: controller.signal });
    if (!response.ok) throw Error('Clip unavailable');
    // The desktop editor supports byte ranges and restricts media to same-origin URLs.
    if (response.headers.get('Accept-Ranges') === 'bytes') {
      await response.body?.cancel();
      return video.src;
    }
    const blob = await response.blob();
    if (controller.signal.aborted) return;
    url = URL.createObjectURL(blob);
    return url;
  }
  function syncPlayback() {
    resume.textContent = selected != null ? 'Resume' : video.error ? 'Retry' : video.paused ? 'Play clip' : 'Pause clip';
  }
  for (const event of ['play', 'pause', 'error', 'emptied']) {
    video.addEventListener(event, syncPlayback, { signal: controller.signal });
  }
  function select(index) {
    selected = index;
    syncPlayback();
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    status.value = index == null ? 'Inspect how the ram head attaches.' : steps[index][1];
  }
  select(null);
  frame.onseeked = () => {
    if (selected == null || Math.abs(frame.currentTime - steps[selected][0]) > .1) return;
    frame.style.transformOrigin = ['50% 66%', '50% 48%', '50% 44%'][selected];
    video.hidden = true;
    video.after(frame);
    status.value = steps[selected][1];
  };
  function reset() {
    select(null);
    frame.remove();
    video.hidden = false;
  }
  function failed() {
    if (controller.signal.aborted || selected == null) return;
    reset();
    frame.removeAttribute('src');
    if (url) URL.revokeObjectURL(url);
    url = loading = null;
    status.value = 'Close-up unavailable. Try a step again or play the clip.';
  }
  frame.onerror = failed;
  buttons.forEach((button, i) => {
    button.onclick = async () => {
      if (selected === i) return;
      video.pause();
      select(i);
      status.value = 'Loading close-up…';
      try {
        loading ??= loadFrames();
        const source = await loading;
        if (selected !== i || controller.signal.aborted) return;
        if (!frame.src) frame.src = source;
        frame.currentTime = steps[i][0];
      } catch {
        if (selected === i) failed();
        else if (selected == null) loading = null;
      }
    };
  });
  resume.onclick = () => {
    if (selected == null && !video.paused) return video.pause();
    reset();
    if (video.error) return byId('recover').click();
    video.play().catch(() => { byId('recover').hidden = false; });
  };
  clearAttachment = () => {
    controller.abort();
    reset();
    if (url) URL.revokeObjectURL(url);
    for (const button of [...buttons, resume]) button.onclick = null;
    clearAttachment = () => {};
  };
}

function visit(item, trigger, media = item.media) {
  if (dialogMedia) return;
  previousView = null;
  history.pushState({ project: item.path, archive: trigger === item.row }, '', item.hash);
  open(item, trigger, media);
}

function open(item, trigger, media = item.media) {
  if (dialogMedia) return;
  if (arcade) arcadeReturn = scrollY;
  opener = trigger;
  dialogMedia = media;
  const { game, row } = item;
  const origin = trigger === row
    ? (floating.classList.contains('show') && floating.contains(media.el) ? media.el : row)
    : trigger.querySelector('.media');
  const start = origin.getBoundingClientRect();
  for (const feature of featured) feature.media.stop();
  stop();
  activate(item);
  byId('genre').textContent = game.placeholder
    ? item.caption + (labels.separator ?? ' · ') + (labels.placeholder ?? 'Sample') : item.caption;
  for (const [id, text] of Object.entries({
    title: game.name, description: game.summary, role: game.role
  })) byId(id).textContent = text;
  byId('role-heading').hidden = byId('role').hidden = !game.role;
  renderBreakdown(game.built);
  const gallery = byId('project-gallery');
  const photos = byId('project-photos');
  gallery.open = false;
  photos.replaceChildren();
  for (const src of game.media.gallery || []) {
    if (!/^assets\/[\w/-]+\.(png|jpe?g|gif|webp)$/i.test(src) || src.includes('..')) continue;
    const link = document.createElement('a');
    link.href = src;
    link.target = '_blank';
    link.rel = 'noopener';
    const image = new Image();
    image.loading = 'lazy';
    const label = `${game.name} screenshot ${photos.childElementCount + 1}`;
    image.alt = label;
    if (/\.gif$/i.test(src) && still()) link.textContent = label + ' (animated)';
    else {
      image.src = src;
      link.append(image);
    }
    photos.append(link);
  }
  gallery.hidden = !photos.childElementCount;
  const actions = byId('actions');
  links(actions, game.links);
  if (/^assets\/[\w-]+\.(mp4|webm)$/i.test(game.media.full)) {
    const full = element('a', labels.recording ?? 'Watch full gameplay');
    full.href = game.media.full;
    full.target = '_blank';
    full.rel = 'noopener';
    actions.append(full);
  }
  if (!actions.childElementCount) {
    actions.textContent = game.availability || (game.placeholder
      ? labels.sample ?? 'Sample preview only. No playable build.'
      : labels.unavailable ?? 'No public build available.');
  }
  if (!game.placeholder && settings.contacts?.GitHub) {
    links(actions, { GitHub: settings.contacts.GitHub }, true);
  }
  const recover = byId('recover');
  recover.hidden = true;
  recover.removeAttribute('aria-disabled');
  recover.onclick = () => media.retry();
  // Move the playing element so even a server without byte ranges keeps the frame.
  if (trigger !== row) {
    mediaSlot = element('span', '', 'media');
    mediaSlot.setAttribute('aria-hidden', 'true');
    media.el.before(mediaSlot);
  }
  byId('player').replaceChildren(media.el);
  setupAttachment(game, media.el.querySelector('video'));
  dialog.dataset.project = item.path;
  dialog.showModal();
  const saved = previousView?.project === item.path ? previousView : null;
  dialog.scrollTop = saved?.top ?? 0;
  media.play(true);
  if (saved?.stage >= 0) byId('attachment').querySelectorAll('button')[saved.stage]?.click();
  tone(1.5);
  const end = media.el.getBoundingClientRect();
  if (duration() && start.width && end.width) {
    media.el.animate([
      { transformOrigin: '0 0', transform: `translate(${start.left - end.left}px,${start.top - end.top}px) scale(${start.width / end.width},${start.height / end.height})` },
      { transformOrigin: '0 0', transform: 'none' }
    ], { duration: duration(), easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
byId('close').onclick = () => history.back();
dialog.oncancel = event => {
  event.preventDefault();
  history.back();
};

function closeProject() {
  const video = dialogMedia.el.querySelector('video');
  previousView = {
    project: dialog.dataset.project,
    top: dialog.scrollTop,
    stage: [...byId('attachment').querySelectorAll('button')].findIndex(button => button.matches('[aria-pressed=true]'))
  };
  // A selected close-up pauses playback automatically. Only retain a
  // pause from the regular player, including its native controls.
  dialogMedia.keepPaused = !!video && !video.error && video.paused && previousView.stage < 0 && !still();
  dialog.close();
  clearAttachment();
  dialogMedia.el.getAnimations().forEach(animation => animation.cancel());
  dialogMedia.stop(true);
  if (mediaSlot) {
    mediaSlot.replaceWith(dialogMedia.el);
    mediaSlot = null;
  }
  dialogMedia = null;
  // Fragment traversal may focus the section after popstate has fired.
  requestAnimationFrame(() => {
    if (dialog.open) return;
    if (arcade) scrollTo(0,arcadeReturn);
    opener.focus({ preventScroll: true });
  });
  layout();
  tone(.75);
}

// Resolve only projects already loaded from the portfolio manifest.
function restoreProject() {
  const item = projects.find(project => project.hash === location.hash);
  if (dialog.open && dialog.dataset.project !== item?.path) closeProject();
  if (!item || dialog.open) return;
  const card = featured.find(entry => entry.button.dataset.project === item.path);
  const archive = !card || (history.state?.archive && !byId('projects').hidden);
  const trigger = archive ? item.row : card.button;
  const media = archive ? item.media : card.media;
  if (history.state?.project !== item.path) {
    // A shared link needs a local return destination, even in a fresh tab.
    history.replaceState(null, '', archive ? '#projects' : '#showcase');
    if (arcade && card) arcade.go(featured.indexOf(card));
    else trigger.scrollIntoView({ block: 'center', behavior: 'instant' });
    visit(item, trigger, media);
  } else {
    open(item, trigger, media);
  }
}

function projectTitle(game) {
  const title = element('strong', game.placeholder
    ? game.name + ' (' + (labels.placeholder ?? 'Sample') + ')' : game.name);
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
  const caption = game.genre;
  const arrow = element('span', labels.rowArrow ?? '→', 'arrow');
  arrow.setAttribute('aria-hidden', 'true');
  const thumb = createMedia(game);
  row.append(projectTitle(game),thumb.el,element('span',game.summary,'summary'),
    element('small',game.contribution || game.role || game.genre),arrow);
  const slug = encodeURIComponent(String(game.name).trim().toLowerCase().replace(/\s+/g, '-'));
  let hash = '#case/' + slug;
  if (projects.some(project => project.hash === hash)) hash += '/' + encodeURIComponent(path);
  const item = { path, hash, row, game, caption, media: createMedia(game) };
  projects.push(item);
  list.append(row);
  // Keep the floating preview disabled while rows have inline thumbnails.
  // row.addEventListener('pointermove', event => {
  //   if (!inline.matches && event.pointerType === 'mouse') preview(item);
  // });
  // row.onfocus = () => { if (!inline.matches && row.matches(':focus-visible')) preview(item); };
  row.onblur = () => { if (!inline.matches) stop(); };
  row.onclick = () => visit(item, row);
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
  const title = heading.querySelector('strong');
  const summary = element('span', game.summary, 'summary');
  if (game.contribution) {
    const credit = element('span', '', 'credit');
    credit.append(element('b', 'My work '), game.contribution);
    summary.append(credit);
  }
  const action = element('span', labels.inspect ?? 'View case study →', 'inspect');
  const prefix = 'feature-' + featured.length;
  title.id = prefix + '-title';
  summary.id = prefix + '-summary';
  action.id = prefix + '-action';
  button.setAttribute('aria-labelledby', title.id + ' ' + action.id);
  button.setAttribute('aria-describedby', summary.id);
  button.append(media.el, heading, summary, action);
  button.onclick = () => visit(item, button, media);
  byId('gallery').append(button);
  featured.push({ media, button, game });
}

function updateGallery() {
  const bar = document.querySelector('header').offsetHeight;
  for (const {media} of featured) {
    const rect = media.el.getBoundingClientRect();
    if (!document.hidden && !still() && rect.bottom > bar && rect.top < innerHeight &&
        rect.right > 0 && rect.left < innerWidth) media.play();
    else media.stop();
  }
}

const sections = [...document.querySelectorAll('nav a')];
function update() {
  document.body.classList.toggle('scrolled', scrollY > 20);
  const line = innerHeight * .48;
  let here;
  for (const link of sections) {
    if (!link.hidden && document.querySelector(link.hash).getBoundingClientRect().top <= line) here = link;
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
    if (document.hidden) {
      const video = dialogMedia.el.querySelector('video');
      resumeOnReturn = !video || !video.paused;
      dialogMedia.stop();
    } else if (resumeOnReturn) {
      dialogMedia.keepPaused = false;
      dialogMedia.play(true);
    }
  } else if (document.hidden) {
    stop();
    updateGallery();
  }
  else update();
});

const results = await projectResults;
byId('pending').remove();
list.replaceChildren();
const records = new Map();
results.forEach((result, index) => {
  if (result.status === 'rejected') {
    console.warn('Could not load project', result.reason);
    return;
  }
  if (!arcadePreview && result.value.placeholder && settings.showPlaceholders === false) return;
  const path = settings.projects[index];
  records.set(path, add(result.value, path));
});
for (const path of arcadePreview
    ? [...new Set([...(settings.featured || []), 'ascension.json'])]
    : settings.featured ?? settings.projects ?? []) {
  if (records.has(path)) feature(records.get(path));
}
if (!featured.length && projects.length) {
  const notice = document.querySelector('#showcase .notice');
  notice.dataset.edit = 'copy.messages.noFeatures';
  notice.textContent = messages.noFeatures ?? 'No featured projects yet.';
}
const gallery = byId('gallery');
const failed = results.some(result => result.status === 'rejected') || !settings.projects;
const redundant = !failed && projects.length === 1 && featured.length === 1;
gallery.classList.toggle('single', redundant);
if (featured.length && !redundant) {
  const { projectSequence } = await import('./arcade.js');
  arcade = projectSequence(gallery,featured,updateGallery);
} else if (!featured.length) {
  byId('projects').classList.add('collection');
}
const showcase = arcade || (featured.length && encounters(gallery,tone));
byId('projects').hidden = redundant;
document.querySelector('nav a[href="#projects"]').hidden = redundant;
if (redundant && location.hash === '#projects') {
  history.replaceState(null, '', '#showcase');
  byId('showcase').scrollIntoView();
}
if (!failed && !projects.length) {
  for (const notice of document.querySelectorAll('.notice')) {
    notice.dataset.edit = 'copy.messages.empty';
    notice.textContent = messages.empty ?? 'No projects yet.';
  }
} else if (failed) {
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
if (showcase && contact) shooterJourney(showcase, contact);
// The first native hash jump can precede the gallery's media and camera spacing.
const entry = document.getElementById(location.hash.slice(1));
if (entry?.matches('main > section:not([hidden])') && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  entry.scrollIntoView({ behavior: 'instant' });
}
window.addEventListener('popstate', restoreProject);
restoreProject();
