export const settings = await fetch('./settings.json', { signal: AbortSignal.timeout(15000) }).then(r => r.json()).catch(() => ({}));
export const motion = matchMedia('(prefers-reduced-motion: reduce)');
export const limited = settings.animation?.enabled === false || navigator.connection?.saveData ||
  navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2;
export const still = () => limited || motion.matches;
export const duration = () => still() ? 0 : settings.animation?.transitionMs ?? 420;
export const modes = ['Normal', 'Posterized', 'Voxelized'];
export let mode = Math.max(0, modes.indexOf(settings.visuals?.mode));
export function cycleMode() {
  mode = (mode + 1) % modes.length;
  window.dispatchEvent(new Event('visualchange'));
}
export const pixels = Math.max(12, Math.min(96, settings.visuals?.voxelSize ?? 36));
export const levels = Math.max(2, Math.min(12, settings.visuals?.posterLevels ?? 4));
export const bloom = settings.visuals?.bloom ?? 1;
export const clamp = value => Math.max(0, Math.min(1, value));
export const landingProgress = () => clamp(scrollY / (innerHeight * .68));

export const projectResults = Promise.allSettled((settings.projects || []).map(async path => {
  const response = await fetch(path, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(path);
  const game = await response.json();
  if (!game.name || !game.media || !Array.isArray(game.palette) || game.palette.length < 2 ||
      !game.palette.every(color => /^#[0-9a-f]{6}$/i.test(color))) {
    throw new Error('Incomplete project: ' + path);
  }
  return game;
}));

// Keep the static markup as the fallback if the settings request fails.
export const copy = settings.copy || {};
export const colors = settings.appearance?.colors || {};
const root = document.documentElement;
for (const group of ['colors', 'typography', 'layout']) {
  for (const [key, value] of Object.entries(settings.appearance?.[group] || {})) {
    const property = '--' + group + '-' + key;
    if (group === 'colors' && /^#[\da-f]{6}([\da-f]{2})?$/i.test(value)) {
      root.style.setProperty(property, value);
    } else if (key === 'fontFamily' && /^[\w\s,'"-]+$/.test(value)) {
      root.style.setProperty(property, value);
    } else if (Number.isFinite(value)) {
      const unit = key.match(/(Svh|Vw|Em|Px)$/)?.[0];
      if (unit) root.style.setProperty(property, value + unit.toLowerCase());
    }
  }
}
if (limited) root.classList.add('still');

function bind(selector, path, attribute) {
  const [group, field] = path.split('.');
  const value = copy[group]?.[field];
  for (const el of document.querySelectorAll(selector)) {
    if (!attribute) el.dataset.edit = 'copy.' + path;
    if (typeof value !== 'string') continue;
    if (attribute) el.setAttribute(attribute, value);
    else {
      // Replace only the label, keeping icons, bold roles and suffixes intact.
      const label = [...el.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
      if (label) label.data = value + (el.matches('h1, .scroll') ? ' ' : '');
    }
  }
}
bind('title', 'metadata.title');
bind('meta[name=description]', 'metadata.description', 'content');
bind('.brand', 'navigation.brand');
bind('.brand', 'navigation.homeLabel', 'aria-label');
bind('nav', 'navigation.menuLabel', 'aria-label');
for (const id of ['showcase', 'projects', 'about', 'contact']) {
  bind('nav a[href="#' + id + '"]', 'navigation.' + id);
  bind('#' + id + ' h2', 'headings.' + id);
  bind('#' + id + ' h2 span', 'headings.' + id + 'Suffix');
}
bind('nav span', 'navigation.suffix');
bind('footer a', 'navigation.footer');
bind('#sound', 'controls.soundLabel', 'aria-label');
bind('#mode', 'controls.modeTip', 'title');
bind('.mode-prefix', 'controls.modePrefix');
bind('.invitation p', 'headings.contactIntro');
bind('h1', 'hero.name');
bind('h1 span', 'hero.surname');
bind('#home b', 'hero.role');
bind('#home p', 'hero.intro');
bind('.scroll', 'hero.prompt');
bind('.scroll span', 'hero.arrow');
bind('#close', 'project.close');
bind('.detail h3:first-of-type', 'project.role');
bind('.detail h3:last-of-type', 'project.built');
bind('#list p', 'messages.loading');
bind('#pending', 'messages.loading');
bind('noscript', 'messages.noScript');
