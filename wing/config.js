export const settings = await fetch('./settings.json').then(r => r.json()).catch(() => ({}));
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

export const projectResults = Promise.allSettled((settings.projects || []).map(async path => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  const game = await response.json();
  if (!game.name || !game.media || !game.palette?.length) {
    throw new Error('Incomplete project: ' + path);
  }
  return game;
}));
