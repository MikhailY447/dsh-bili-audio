import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { AppError } from './errors.js';
import { venvDir, venvPythonPath } from './paths.js';

const REQUIREMENTS = fileURLToPath(new URL('../python/requirements.txt', import.meta.url));
const PYTHON_MIN = [3, 10];
const MAX_CAPTURE = 256 * 1024;

const VERSION_CODE = [
  'import json, sys',
  "print(json.dumps({'version': list(sys.version_info[:3]), 'executable': sys.executable, 'prefix': sys.prefix}))",
].join('\n');

const IMPORT_CHECK_CODE = [
  'import json, sys',
  "info = {'version': list(sys.version_info[:3]), 'executable': sys.executable, 'prefix': sys.prefix}",
  'try:',
  '    import yt_dlp, imageio_ffmpeg',
  "    info['yt_dlp'] = getattr(getattr(yt_dlp, 'version', None), '__version__', 'unknown')",
  "    info['imageio_ffmpeg'] = getattr(imageio_ffmpeg, '__version__', 'unknown')",
  'except Exception as exc:',
  "    info['imports_error'] = f'{type(exc).__name__}: {exc}'",
  'print(json.dumps(info))',
].join('\n');

const CHILD_ENV = {
  PYTHONIOENCODING: 'utf-8',
  PYTHONUTF8: '1',
  PYTHONUNBUFFERED: '1',
  PIP_DISABLE_PIP_VERSION_CHECK: '1',
};

function appendCapped(current, chunk) {
  const next = current + chunk;
  return next.length > MAX_CAPTURE ? next.slice(next.length - MAX_CAPTURE) : next;
}

function tail(text) {
  return String(text ?? '').trim().slice(-1200);
}

function parseLastJsonLine(stdout) {
  const lines = String(stdout ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .reverse();
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // Keep looking for the structured line.
    }
  }
  return null;
}

function versionAtLeast(version) {
  if (!Array.isArray(version) || version.length < 2) return false;
  if (version[0] !== PYTHON_MIN[0]) return version[0] > PYTHON_MIN[0];
  return version[1] >= PYTHON_MIN[1];
}

function runProcess(command, args, options = {}) {
  const timeoutMs = options.timeoutMs ?? 60_000;
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    let settled = false;
    let timer;
    let child;
    try {
      child = spawn(command, args, {
        cwd: options.cwd,
        env: { ...process.env, ...CHILD_ENV, ...(options.env ?? {}) },
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      reject(error);
      return;
    }

    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      fn(value);
    };

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout = appendCapped(stdout, chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr = appendCapped(stderr, chunk);
    });
    child.on('error', (error) => finish(reject, error));
    child.on('close', (code, signal) => {
      finish(resolve, { code: code ?? (signal ? 1 : 0), stdout, stderr, signal });
    });

    timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // The process may have exited between the timeout and this call.
      }
      finish(reject, new AppError('setup-failed', `${command} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    timer.unref?.();
  });
}

async function exists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function inspectInterpreter(command, args = []) {
  const result = await runProcess(command, [...args, '-c', IMPORT_CHECK_CODE], {
    timeoutMs: 20_000,
  });
  const info = parseLastJsonLine(result.stdout);
  if (result.code !== 0 || !info) {
    return { ok: false, error: tail(result.stderr) || `exit code ${result.code}`, info: null };
  }
  return { ok: true, info };
}

async function findBasePython() {
  const candidates =
    process.platform === 'win32'
      ? [
          { command: 'py', args: ['-3'] },
          { command: 'python', args: [] },
          { command: 'python3', args: [] },
        ]
      : [
          { command: 'python3', args: [] },
          { command: 'python', args: [] },
        ];

  for (const candidate of candidates) {
    try {
      const result = await runProcess(
        candidate.command,
        [...candidate.args, '-c', VERSION_CODE],
        { timeoutMs: 10_000 },
      );
      const info = parseLastJsonLine(result.stdout);
      if (result.code === 0 && info && versionAtLeast(info.version)) {
        return {
          command: candidate.command,
          args: candidate.args,
          version: info.version,
          executable: info.executable,
        };
      }
    } catch {
      // Not installed, not usable, or aliased to a store prompt. Try the next.
    }
  }
  return null;
}

/**
 * Owns discovery of Python and the plugin-private virtual environment.
 * It never writes into a user-selected interpreter; only the venv it creates.
 */
export class RuntimeManager {
  constructor(logger = console) {
    this.logger = logger;
    this.pending = null;
    this.state = {
      ready: false,
      source: null,
      python: null,
      versions: null,
      error: null,
      stage: { code: 'idle', detail: null },
    };
  }

  status() {
    return JSON.parse(JSON.stringify(this.state));
  }

  current() {
    if (!this.state.ready || !this.state.python) {
      throw new AppError('runtime-not-ready', 'The local Python runtime is not ready.');
    }
    return {
      command: this.state.python,
      args: [],
      source: this.state.source,
      versions: this.state.versions,
    };
  }

  setStage(code, detail = null) {
    this.state.stage = { code, detail };
  }

  ensureReady() {
    if (this.state.ready) return Promise.resolve(this.current());
    if (this.pending) return this.pending;
    this.pending = this.#ensure()
      .catch((error) => {
        const failure = error instanceof AppError ? error : new AppError(
          'setup-failed',
          error instanceof Error ? error.message : String(error),
        );
        this.state.ready = false;
        this.state.error = { code: failure.code, message: failure.message };
        this.setStage('failed');
        throw failure;
      })
      .finally(() => {
        this.pending = null;
      });
    return this.pending;
  }

  async #ensure() {
    this.state.error = null;
    this.state.ready = false;
    this.setStage('checking');

    const override = process.env.BILI_AUDIO_PYTHON?.trim();
    if (override) {
      this.logger?.debug?.('[dsh-bili-audio] using BILI_AUDIO_PYTHON');
      const check = await inspectInterpreter(override).catch((error) => ({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      }));
      if (!check.ok) {
        throw new AppError(
          'python-missing',
          `BILI_AUDIO_PYTHON could not be started or inspected: ${check.error}`,
        );
      }
      if (!versionAtLeast(check.info.version)) {
        throw new AppError(
          'python-version',
          `BILI_AUDIO_PYTHON is Python ${check.info.version?.join('.')}; Python 3.10+ is required.`,
        );
      }
      if (check.info.imports_error) {
        throw new AppError(
          'python-deps',
          `BILI_AUDIO_PYTHON is missing yt-dlp or imageio-ffmpeg: ${check.info.imports_error}`,
        );
      }
      this.#markReady('override', override, check.info);
      return this.current();
    }

    const python = venvPythonPath();
    if (await exists(python)) {
      const check = await inspectInterpreter(python).catch(() => null);
      if (check?.ok) {
        if (!versionAtLeast(check.info.version)) {
          throw new AppError(
            'python-version',
            `The plugin venv is Python ${check.info.version?.join('.')}; Python 3.10+ is required.`,
          );
        }
        if (!check.info.imports_error) {
          this.#markReady('venv', python, check.info);
          return this.current();
        }
        await this.#installRequirements(python);
        const verified = await this.#verify(python);
        this.#markReady('venv', python, verified);
        return this.current();
      }
    }

    const base = await findBasePython();
    if (!base) {
      throw new AppError(
        'python-missing',
        'Python 3.10+ was not found. Install Python (with the venv module) or set BILI_AUDIO_PYTHON to a Python that already has yt-dlp and imageio-ffmpeg.',
      );
    }

    this.setStage('creating-venv');
    try {
      const created = await runProcess(
        base.command,
        [...base.args, '-m', 'venv', venvDir()],
        { timeoutMs: 180_000 },
      );
      if (created.code !== 0) {
        throw new AppError(
          'setup-failed',
          `python -m venv failed: ${tail(created.stderr) || `exit code ${created.code}`}`,
        );
      }
      if (!(await exists(python))) {
        throw new AppError('setup-failed', 'python -m venv finished but no interpreter was created.');
      }
      await this.#installRequirements(python);
      const verified = await this.#verify(python);
      this.#markReady('venv', python, verified);
      return this.current();
    } catch (error) {
      // Leave no half-created runtime behind; a retry starts from a clean venv.
      await fs.rm(venvDir(), { recursive: true, force: true }).catch(() => {});
      throw error;
    }
  }

  async #installRequirements(python) {
    this.setStage('installing-deps');
    const result = await runProcess(
      python,
      ['-m', 'pip', 'install', '--disable-pip-version-check', '-r', REQUIREMENTS],
      { timeoutMs: 600_000 },
    );
    if (result.code !== 0) {
      throw new AppError(
        'setup-failed',
        `pip could not install the local runtime dependencies: ${tail(result.stderr) || `exit code ${result.code}`}`,
      );
    }
  }

  async #verify(python) {
    this.setStage('verifying');
    const check = await inspectInterpreter(python).catch((error) => ({
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    }));
    if (!check.ok) {
      throw new AppError(
        'python-deps',
        `The local runtime could not be verified: ${check.error}`,
      );
    }
    if (!versionAtLeast(check.info.version)) {
      throw new AppError(
        'python-version',
        `Python ${check.info.version?.join('.')} is too old; Python 3.10+ is required.`,
      );
    }
    if (check.info.imports_error) {
      throw new AppError(
        'python-deps',
        `The local runtime is still missing dependencies: ${check.info.imports_error}`,
      );
    }
    return check.info;
  }

  #markReady(source, python, info) {
    this.state.ready = true;
    this.state.source = source;
    this.state.python = python;
    this.state.versions = {
      python: Array.isArray(info.version) ? info.version.join('.') : null,
      ytDlp: info.yt_dlp ?? null,
      imageioFfmpeg: info.imageio_ffmpeg ?? null,
    };
    this.state.error = null;
    this.setStage('ready');
  }
}
