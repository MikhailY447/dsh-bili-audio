import assert from 'node:assert/strict';
import test from 'node:test';

import { bilibiliSite, pickLink } from '../lib/sites/bilibili.js';

test('accepts a bare BV id', () => {
  assert.equal(
    pickLink('BV1saCezhEDj'),
    'https://www.bilibili.com/video/BV1saCezhEDj/',
  );
});

test('accepts a bare av id', () => {
  assert.equal(pickLink('av170001'), 'https://www.bilibili.com/video/av170001/');
});

test('keeps a full video URL and query', () => {
  assert.equal(
    pickLink('https://www.bilibili.com/video/BV1saCezhEDj/?p=2&t=10'),
    'https://www.bilibili.com/video/BV1saCezhEDj/?p=2&t=10',
  );
});

test('accepts a b23 short link', () => {
  assert.equal(pickLink('https://b23.tv/AbCdEf'), 'https://b23.tv/AbCdEf');
});

test('pulls a link out of Chinese share text', () => {
  assert.equal(
    pickLink('我剪了个指甲，我家猫以为我的爪子被咬掉了 https://b23.tv/AbCdEf，笑死'),
    'https://b23.tv/AbCdEf',
  );
});

test('accepts a bare domain without a scheme', () => {
  assert.equal(
    pickLink('www.bilibili.com/video/BV1saCezhEDj'),
    'https://www.bilibili.com/video/BV1saCezhEDj',
  );
});

test('rejects other sites', () => {
  assert.equal(pickLink('https://example.com/video/123'), null);
  assert.equal(pickLink('not a link'), null);
});

test('plan rejects unsupported input with bad-input', () => {
  assert.throws(
    () => bilibiliSite.plan('https://example.com/video/123'),
    (error) => error.code === 'bad-input',
  );
});

test('plan returns the normalized URL and Bilibili referer', () => {
  const plan = bilibiliSite.plan('BV1saCezhEDj');
  assert.equal(plan.url, 'https://www.bilibili.com/video/BV1saCezhEDj/');
  assert.deepEqual(plan.httpHeaders, { Referer: 'https://www.bilibili.com/' });
});
