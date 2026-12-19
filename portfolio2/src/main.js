import { profile, projects, capabilities } from './content.js';
import { createSystemsMapScene } from './scene.js';

// Enhance the existing text page; it remains useful if the scene cannot start.
function setText(parent, selector, value) {
  const element = parent.querySelector(selector);
  if (element) element.textContent = value;
}

function updateLink(link, href, label, placeholderNote) {
  link.href = href;
  link.replaceChildren(document.createTextNode(label));
  if (href === '#') {
    const note = document.createElement('span');
    note.textContent = placeholderNote;
    link.append(' ', note);
  }
}

const name = document.querySelector('#opening-title');
const nameNote = name.querySelector('.name-note');
if (profile.name.includes('[replace me]') && nameNote) {
  name.firstChild.textContent = profile.name.replace('[replace me]', '').trim();
} else {
  name.textContent = profile.name;
}
document.title = `${profile.name} — Playable Systems Map`;
setText(document, '.lede', profile.introduction);
setText(document, '.about-copy > p', profile.about);
const roles = profile.roles.map(role => {
  const item = document.createElement('li');
  item.textContent = role;
  return item;
});
document.querySelector('.role-list').replaceChildren(...roles);
const contacts = profile.links.map(({ label, href }) => {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'placeholder-link';
  updateLink(link, href, label, label === 'Email' ? '(add address)' : '(add URL)');
  item.append(link);
  return item;
});
document.querySelector('.contact-list').replaceChildren(...contacts);

// Hydrate in place so useful static content and its accessible structure survive.
const articles = new Map();
for (const project of projects) {
  const article = document.getElementById(project.id);
  if (!article) continue;
  articles.set(project.id, article);
  setText(article, 'h3', project.title);
  setText(article, '.discipline', project.discipline);
  setText(article, '.project-detail > p', project.summary);
  const details = article.querySelectorAll('dd');
  details[0].textContent = project.contribution;
  details[1].textContent = project.tools.join(', ');
  const link = article.querySelector('.project-detail a');
  updateLink(link, project.href, 'Project link', '(add URL)');
  link.setAttribute('aria-label', `${project.title}, project link${project.href === '#' ? ', placeholder' : ''}`);
}
const capabilityArticles = document.querySelectorAll('#capability-list article');
capabilities.forEach((capability, index) => {
  const article = capabilityArticles[index];
  if (!article) return;
  setText(article, 'h3', capability.title);
  setText(article, 'p', capability.summary);
});

const canvas = document.querySelector('#scene-canvas');
const status = document.querySelector('.scene-status');
const description = document.querySelector('#scene-description');
const placeholder = document.querySelector('.scene-placeholder');
const controls = document.querySelector('.scene-controls');
const morphToggle = document.querySelector('#morph-toggle');
const motionToggle = document.querySelector('#motion-toggle');
const stationButtons = [...document.querySelectorAll('.station[data-project-id]')];
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const removers = [];
let scene = null;
let scrollFrame = 0;
let navigatingToStation = false;
let navigationTimer = 0;
let settledStationScrollY = null;
let activeId = null;
let cube = false;
let motionPaused = false;

function listen(target, type, handler, options) {
  target.addEventListener(type, handler, options);
  removers.push(() => target.removeEventListener(type, handler, options));
}

function selectStation(id, navigate = false) {
  const article = articles.get(id);
  if (!scene || !article) return;
  activeId = id;
  scene.selectStation(id);
  for (const button of stationButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.projectId === id));
  }
  for (const [projectId, panel] of articles) {
    if (projectId === id) panel.setAttribute('aria-current', 'true');
    else panel.removeAttribute('aria-current');
  }
  if (navigate) {
    settledStationScrollY = null;
    navigatingToStation = true;
    waitForNavigationEnd();
    // Focus identifies the selected detail for keyboard and assistive-technology
    // users. Only an explicit station choice moves the document viewport.
    article.focus({ preventScroll: true });
    article.scrollIntoView({ block: 'start', behavior: motionPreference.matches ? 'instant' : 'smooth' });
    if (window.location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
  }
}

function updateMotionControl() {
  const still = motionPaused || motionPreference.matches;
  motionToggle.setAttribute('aria-pressed', String(still));
  motionToggle.textContent = motionPreference.matches ? 'Motion reduced by preference' : motionPaused ? 'Resume motion' : 'Pause motion';
  // A system still preference takes precedence over the manual pause switch.
  motionToggle.disabled = motionPreference.matches;
}

function updateScroll() {
  scrollFrame = 0;
  if (!scene) return;
  const extent = document.documentElement.scrollHeight - window.innerHeight;
  const progress = extent > 0 ? window.scrollY / extent : 0;
  scene.setScrollProgress(Math.max(0, Math.min(1, progress)));
  // Keep the explicit choice while smooth navigation passes other articles.
  if (navigatingToStation) return;
  // At the document bottom a selected article may never reach its anchor.
  // Keep that explicit choice until the document actually moves again.
  if (settledStationScrollY !== null) {
    if (window.scrollY === settledStationScrollY) return;
    settledStationScrollY = null;
  }
  const panels = [...articles.entries()].map(([id, article]) => ({
    id,
    rect: article.getBoundingClientRect(),
    anchorLine: (parseFloat(getComputedStyle(article).scrollMarginTop) || 0) + 1,
  }));
  // Use the same top alignment as scrollIntoView/fragment navigation, allowing
  // one pixel for rounding. A short selected article stays active until the
  // next article's heading reaches its own navigation alignment.
  if (panels.length && panels.at(-1).rect.bottom > 0) {
    const current = panels.filter(panel => panel.rect.top <= panel.anchorLine).at(-1);
    // Native scrolling changes only the highlight, never focus or position.
    if (current && current.id !== activeId) selectStation(current.id);
  }
}

function finishStationNavigation() {
  if (!navigatingToStation) return;
  navigatingToStation = false;
  const article = articles.get(activeId);
  const anchorLine = article ? (parseFloat(getComputedStyle(article).scrollMarginTop) || 0) + 1 : 0;
  settledStationScrollY = article && article.getBoundingClientRect().top > anchorLine ? window.scrollY : null;
  clearTimeout(navigationTimer);
  navigationTimer = 0;
  scheduleScroll();
}

function waitForNavigationEnd() {
  clearTimeout(navigationTimer);
  // Covers browsers without scrollend, instant navigation, and no-op choices.
  // Every scroll event postpones this until the document has stopped moving.
  navigationTimer = setTimeout(finishStationNavigation, 180);
}

function scheduleScroll() {
  if (navigatingToStation) waitForNavigationEnd();
  if (scene && !scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}

function dispose() {
  clearTimeout(navigationTimer);
  navigationTimer = 0;
  navigatingToStation = false;
  settledStationScrollY = null;
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
  while (removers.length) removers.pop()();
  scene?.destroy();
  scene = null;
}

function showFallback() {
  dispose();
  canvas.style.display = 'none';
  controls.style.display = 'none';
  morphToggle.disabled = true;
  motionToggle.disabled = true;
  morphToggle.setAttribute('aria-pressed', 'false');
  motionToggle.setAttribute('aria-pressed', 'false');
  placeholder.style.display = '';
  setText(placeholder, 'p', 'Interactive scene unavailable');
  setText(placeholder, 'span:last-child', 'Project entries remain available below');
  status.textContent = 'Text navigation available';
  description.textContent = 'The interactive scene is unavailable. Choose a station to read its project entry, or scroll through all entries below.';
  for (const button of stationButtons) button.removeAttribute('aria-pressed');
  for (const article of articles.values()) article.removeAttribute('aria-current');
}

try {
  scene = createSystemsMapScene(canvas, {
    stations: projects.map(project => ({ id: project.id, position: project.scenePosition })),
    onStationSelect: id => selectStation(id, true),
  });
  listen(canvas, 'sceneunavailable', showFallback);
  scene.setReducedMotion(motionPreference.matches);
  scene.setMotionPaused(motionPaused);
  morphToggle.disabled = false;
  placeholder.style.display = 'none';
  status.textContent = 'Live project atlas';
  description.textContent = 'Drag horizontally to rotate. Choose a scene marker or station button to read its project entry. Scroll vertically to explore; morph changes the placeholder sphere into a cube.';
  status.setAttribute('role', 'status');
  updateMotionControl();
  for (const button of stationButtons) {
    const form = button.closest('form');
    listen(form, 'submit', event => {
      if (!scene) return;
      event.preventDefault();
      selectStation(button.dataset.projectId, true);
    });
  }
  listen(morphToggle, 'click', () => {
    cube = !cube;
    scene.setMorphAmount(Number(cube));
    morphToggle.setAttribute('aria-pressed', String(cube));
    morphToggle.textContent = cube ? 'Morph to sphere' : 'Morph to cube';
  });
  listen(motionToggle, 'click', () => {
    motionPaused = !motionPaused;
    scene.setMotionPaused(motionPaused);
    updateMotionControl();
  });
  const onMotionPreference = () => {
    scene.setReducedMotion(motionPreference.matches);
    updateMotionControl();
  };
  if (motionPreference.addEventListener) listen(motionPreference, 'change', onMotionPreference);
  else {
    motionPreference.addListener(onMotionPreference);
    removers.push(() => motionPreference.removeListener(onMotionPreference));
  }
  listen(window, 'scroll', scheduleScroll, { passive: true });
  listen(window, 'resize', scheduleScroll);
  listen(document, 'scrollend', finishStationNavigation);
  listen(window, 'hashchange', () => {
    const id = window.location.hash.slice(1);
    if (articles.has(id)) selectStation(id);
  });
  listen(window, 'pagehide', event => {
    if (!event.persisted) dispose();
  });
  const initialId = window.location.hash.slice(1);
  selectStation(articles.has(initialId) ? initialId : projects[0].id);
  scheduleScroll();
} catch (error) {
  showFallback();
}
