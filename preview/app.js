import { loadPortfolioProjects, portfolioRoot, readSiteInfo } from '../assets/portfolio-data/index.js';
import { classifyRemoteMedia, resolveProjectMedia, safeEmail, safeHttpUrl } from '../assets/portfolio-data/projects.js';
import { parseMilestones } from '../assets/portfolio-data/milestones.js';

const find = (selector) => document.querySelector(selector);
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

const info = readSiteInfo();
function setCopy(selector, value) {
  if (typeof value === 'string' && value.trim()) find(selector).textContent = value;
}

if (typeof info.meta?.title === 'string') document.title = info.meta.title + ' · Preview';
if (typeof info.meta?.description === 'string') find('meta[name=description]').content = info.meta.description;
setCopy('#identity', info.name);
setCopy('#intro', info.home?.title);
setCopy('#about-lead', info.about?.title);
setCopy('#contact-title', info.contact?.title);
setCopy('#contact-copy', info.contact?.lede);
for (const copy of Array.isArray(info.about?.bio) ? info.about.bio : []) {
  if (typeof copy === 'string') find('#bio-copy').append(element('p', copy));
}
[info.about?.education, info.about?.timeline].forEach((text, group) => {
  if (typeof text !== 'string' || !text.trim()) return;
  const list = element('div', '', 'milestones');
  list.append(element('h3', group === 0 ? 'Education' : 'Experience'));
  for (const { date, title, detail } of parseMilestones(text, group)) {
    const item = element('div', '', 'milestone');
    item.append(element('span', date), element('strong', title));
    if (detail) item.append(element('p', detail));
    list.append(item);
  }
  find('#milestones').append(list);
});
const address = safeEmail(info.contact?.email);
if (address) {
  const link = find('#email');
  link.href = 'mailto:' + address;
  link.textContent = address;
  link.hidden = false;
}

function mediaUrl(project, source) {
  const path = resolveProjectMedia(project, source, portfolioRoot);
  return path ? new URL(path, portfolioRoot).href : null;
}

function mediaElement(url, alt, video = false) {
  const node = element(video ? 'video' : 'img');
  node.src = url;
  if (video) {
    node.controls = true;
    node.preload = 'metadata';
  } else {
    node.alt = alt;
    node.loading = 'lazy';
  }
  node.addEventListener('error', () => node.remove(), { once: true });
  return node;
}

const dialog = find('#project-detail');
const detailBody = find('#detail-body');
dialog.addEventListener('close', () => detailBody.replaceChildren());

function openProject(project) {
  const title = element('h2', project.name);
  title.id = 'detail-title';
  detailBody.replaceChildren(title);
  if (project.subhead) detailBody.append(element('p', project.subhead, 'detail-lead'));
  const description = project.long || project.description;
  if (description) detailBody.append(element('p', description));
  if (project.stack.length) detailBody.append(element('p', project.stack.join(' / '), 'meta'));
  for (const [label, source] of Object.entries(project.links)) {
    const url = safeHttpUrl(source, portfolioRoot);
    if (!url) continue;
    const link = element('a', label, 'project-link');
    link.href = url;
    detailBody.append(link);
  }
  for (const { type, src, alt, caption } of project.media) {
    const url = mediaUrl(project, src);
    if (!url) continue;
    const figure = element('figure');
    if (type === 'embed') {
      const link = element('a', caption || 'Open project media');
      link.href = url;
      figure.append(link);
    } else {
      figure.append(mediaElement(url, alt || caption || project.name, type === 'video'));
      if (caption) figure.append(element('figcaption', caption));
    }
    detailBody.append(figure);
  }
  dialog.showModal();
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const previewObserver = typeof IntersectionObserver === 'function'
  ? new IntersectionObserver(entries => {
      for (const { target, intersectionRatio, isIntersecting } of entries) {
        if (intersectionRatio >= 0.5 && !reducedMotion.matches) {
          target.muted = true;
          target.play().then(() => {
            target.controls = false;
          }).catch(error => {
            if (error.name !== 'AbortError') target.controls = true;
          });
        } else if (!isIntersecting) {
          target.pause();
        }
      }
    }, { threshold: [0, 0.5] })
  : null;

function renderArtwork(project) {
  const artwork = element('div', '', 'artwork');
  const thumbnail = mediaUrl(project, project.thumbnail);
  const showThumbnail = () => {
    if (thumbnail) artwork.replaceChildren(mediaElement(thumbnail, ''));
  };
  for (const item of project.media) {
    if (item.type !== 'video' || item.cardPreview !== true) continue;
    const url = mediaUrl(project, item.src);
    if (!url || (new URL(url).origin !== portfolioRoot.origin
      && classifyRemoteMedia(url)?.kind !== 'direct-video')) continue;
    const video = element('video');
    video.controls = item.autoplay !== true || reducedMotion.matches || !previewObserver;
    video.playsInline = true;
    video.preload = 'none';
    video.defaultMuted = item.autoplay === true;
    video.loop = item.autoplay === true;
    video.muted = video.defaultMuted;
    video.setAttribute('aria-label', item.caption || project.name + ' video preview');
    if (thumbnail) video.poster = thumbnail;
    video.addEventListener('error', () => {
      previewObserver?.unobserve(video);
      if (thumbnail) video.replaceWith(mediaElement(thumbnail, ''));
      else video.remove();
    }, { once: true });
    video.src = url;
    artwork.append(video);
    if (item.autoplay === true) {
      const open = element('button', '', 'artwork-open');
      open.type = 'button';
      open.setAttribute('aria-label', 'Open project details for ' + project.name);
      open.addEventListener('click', () => openProject(project));
      artwork.append(open);
      previewObserver?.observe(video);
    }
    return artwork;
  }
  showThumbnail();
  return artwork;
}

function renderProject(project) {
  const card = element('article', '', 'project');
  const artwork = renderArtwork(project);
  const copy = element('div', '', 'project-copy');
  const title = element('h2', project.name);
  const button = element('button', 'View project ↗');
  button.type = 'button';
  button.setAttribute('aria-label', 'View ' + project.name);
  button.addEventListener('click', () => openProject(project));
  copy.append(title);
  if (project.tags.length) copy.append(element('p', project.tags.join(' / '), 'meta'));
  if (project.subhead || project.description) copy.append(element('p', project.subhead || project.description));
  copy.append(button);
  card.append(artwork, copy);
  return card;
}

const status = find('#project-status');
try {
  const { projects, rejected } = await loadPortfolioProjects();
  find('#gallery').append(...projects.map(renderProject));
  if (rejected) status.textContent = projects.length ? 'Some project entries could not be loaded.' : 'The project list contains no valid entries.';
  else if (!projects.length) status.textContent = 'No projects are published yet.';
  else status.hidden = true;
} catch {
  status.textContent = 'Projects could not be loaded. Reload the page to try again.';
}
