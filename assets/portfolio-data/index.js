import { loadProjectManifest } from './projects.js';

const portfolioRoot = new URL('../../', import.meta.url);

// Both designs load the same classic info.js content before their entry module.
export function readSiteInfo() {
  return globalThis.SITE_INFO ?? {};
}

export function loadPortfolioProjects() {
  return loadProjectManifest(new URL('projects.json', portfolioRoot));
}

export { portfolioRoot };
