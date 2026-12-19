import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { resolveOutputDir } from '../lib/paths.js';

test('resolves a relative output path against the user home', () => {
  assert.equal(resolveOutputDir('Music', ''), path.resolve(os.homedir(), 'Music'));
});

test('expands a tilde output path', () => {
  assert.equal(resolveOutputDir('~/Music', ''), path.resolve(os.homedir(), 'Music'));
});

test('keeps an absolute output path', () => {
  const absolute = path.resolve(os.tmpdir(), 'dsh-bili-audio-test');
  assert.equal(resolveOutputDir(absolute, ''), absolute);
});

test('uses the configured fallback when input is empty', () => {
  const fallback = path.resolve(os.tmpdir(), 'dsh-bili-audio-fallback');
  assert.equal(resolveOutputDir('', fallback), fallback);
});

test('uses the site-provided Downloads folder name', () => {
  assert.equal(
    resolveOutputDir('', '', 'MyMedia'),
    path.join(os.homedir(), 'Downloads', 'MyMedia'),
  );
});
