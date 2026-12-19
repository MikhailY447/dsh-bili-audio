import os from 'node:os';
import path from 'node:path';

export function dshHome() {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
}

export function pluginDataDir() {
  return path.join(dshHome(), 'dsh-bili-audio');
}

export function venvDir() {
  return path.join(pluginDataDir(), 'venv');
}

export function venvPythonPath() {
  return path.join(
    venvDir(),
    process.platform === 'win32' ? 'Scripts' : 'bin',
    process.platform === 'win32' ? 'python.exe' : 'python',
  );
}

export function defaultOutputDir(folderName = 'DSH-media') {
  const leaf = typeof folderName === 'string' && folderName.trim() ? folderName.trim() : 'DSH-media';
  return path.join(os.homedir(), 'Downloads', leaf);
}

export function expandHome(value) {
  const text = String(value ?? '').trim();
  if (text === '~') return os.homedir();
  if (text.startsWith('~/') || text.startsWith('~\\')) {
    return path.join(os.homedir(), text.slice(2));
  }
  return text;
}

export function resolveOutputDir(value, fallback, folderName) {
  const chosen = expandHome(value) || expandHome(fallback) || defaultOutputDir(folderName);
  // A relative path is relative to the user's home, never the DSH install
  // directory (which is an implementation detail and can be read-only).
  return path.isAbsolute(chosen) ? path.resolve(chosen) : path.resolve(os.homedir(), chosen);
}
