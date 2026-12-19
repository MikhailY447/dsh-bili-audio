import { AppError } from '../errors.js';

const URL_RE = /https?:\/\/[^\s"'<>]+/gi;
const BARE_URL_RE = /(?:(?:www|m)\.)?(?:bilibili\.com|b23\.tv)\/[^\s"'<>]+/gi;
const ID_RE = /(?<![\w-])(BV[0-9A-Za-z]{10}|av\d+)(?![\w-])/i;
const CJK_RE = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;
const TRAILING_RE = /[，。、）】,.!?;:)\]}]+$/u;
const MAX_INPUT = 2000;

function cutAtCjk(value) {
  const match = CJK_RE.exec(value);
  return match ? value.slice(0, match.index) : value;
}

function cleanUrl(value) {
  return cutAtCjk(value).replace(TRAILING_RE, '');
}

function isBilibiliHost(hostname) {
  const host = hostname.toLowerCase();
  return (
    host === 'bilibili.com' ||
    host.endsWith('.bilibili.com') ||
    host === 'b23.tv' ||
    host.endsWith('.b23.tv')
  );
}

function normalizedUrl(value) {
  try {
    return new URL(value).href;
  } catch {
    return null;
  }
}

/**
 * Pull a Bilibili URL out of a bare URL, an id, or a full share message.
 * A sentence such as "看这个 https://b23.tv/xxxx，笑死" is accepted.
 */
export function pickLink(value) {
  const text = String(value ?? '').trim();
  if (!text || text.length > MAX_INPUT) return null;

  for (const match of text.matchAll(URL_RE)) {
    const candidate = cleanUrl(match[0]);
    const href = normalizedUrl(candidate);
    if (!href) continue;
    try {
      if (isBilibiliHost(new URL(href).hostname)) return href;
    } catch {
      // Ignore malformed matches.
    }
  }

  for (const match of text.matchAll(BARE_URL_RE)) {
    const href = normalizedUrl(`https://${cleanUrl(match[0])}`);
    if (href && isBilibiliHost(new URL(href).hostname)) return href;
  }

  const id = ID_RE.exec(text);
  if (id) {
    const raw = id[1];
    return /^av/i.test(raw)
      ? `https://www.bilibili.com/video/${raw.toLowerCase()}/`
      : `https://www.bilibili.com/video/${raw}/`;
  }

  return null;
}

export const bilibiliSite = {
  id: 'bilibili',
  defaultOutputDirName: 'DSH-B站音视频',
  formats: ['m4a', 'mp3', 'opus', 'wav', 'mp4'],
  accounts: ['none', 'edge', 'chrome', 'firefox', 'cookies'],
  plan(input) {
    const url = pickLink(input);
    if (!url) {
      throw new AppError(
        'bad-input',
        'Paste a Bilibili video link, BV/av id, or Bilibili share text.',
      );
    }
    return {
      url,
      httpHeaders: { Referer: 'https://www.bilibili.com/' },
    };
  },
};
