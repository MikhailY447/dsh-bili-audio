import { bilibiliSite } from './bilibili.js';

/**
 * Site profiles are the only place that knows a site's link shapes and
 * request defaults. Adding a site means adding a profile here; the download
 * engine, job manager, HTTP API, and page do not need to be rewritten.
 */
export const SITE_PROFILES = {
  bilibili: bilibiliSite,
};

export const DEFAULT_SITE_ID = 'bilibili';

export function getSite(id) {
  return SITE_PROFILES[id] ?? null;
}
