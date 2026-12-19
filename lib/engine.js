import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { AppError } from './errors.js';

export const WORKER_PATH = fileURLToPath(new URL('../python/worker.py', import.meta.url));
const PACKAGE_ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAX_STDERR = 256 * 1024;

function appendCapped(current, chunk) {
  const next = current + chunk;
  return next.length > MAX_STDERR ? next.slice(next.length - MAX_STDERR) : next;
}

function stderrTail(text) {
  return String(text ?? '').trim().slice(-1600);
}

export function killWorker(child) {
  if (!child || child.exitCode !== null || child.killed) return;
  if (process.platform === 'win32' && child.pid) {
    try {
      const killer = spawn(
        'taskkill',
        ['/pid', String(child.pid), '/t', '/f'],
        { windowsHide: true, stdio: 'ignore' },
      );
      killer.on('error', () => {
        try {
          child.kill();
        } catch {
          // Process already gone.
        }
      });
      return;
    } catch {
      // Fall back to the direct child below.
    }
  }
  try {
    child.kill('SIGTERM');
  } catch {
    // Process already gone.
  }
}

/**
 * Start one worker. The returned promise resolves with the worker's result
 * and rejects with an AppError carrying a stable code.
 */
export function spawnWorker({ python, args = [], request, onEvent, logger }) {
  let child;
  let settled = false;
  let resolveDone;
  let rejectDone;
  const done = new Promise((resolve, reject) => {
    resolveDone = resolve;
    rejectDone = reject;
  });

  const fail = (error) => {
    if (settled) return;
    settled = true;
    rejectDone(error);
  };
  const succeed = (result) => {
    if (settled) return;
    settled = true;
    resolveDone(result);
  };

  try {
    child = spawn(python, [...args, WORKER_PATH], {
      cwd: PACKAGE_ROOT,
      env: {
        ...process.env,
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1',
        PYTHONUNBUFFERED: '1',
        PYTHONDONTWRITEBYTECODE: '1',
      },
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (error) {
    fail(
      new AppError(
        'python-missing',
        `could not start Python: ${error instanceof Error ? error.message : String(error)}`,
      ),
    );
    return { child: null, done };
  }

  let stdoutBuffer = '';
  let noise = '';
  let stderr = '';
  const handleLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line) return;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      noise = appendCapped(noise, `${line}\n`);
      return;
    }
    if (!message || typeof message !== 'object') return;
    if (message.type === 'event') {
      try {
        onEvent?.(message.event, message.data);
      } catch (error) {
        logger?.warn?.('[dsh-bili-audio] progress listener failed', error);
      }
      return;
    }
    if (message.type === 'result') {
      succeed(message.result ?? null);
      return;
    }
    if (message.type === 'error') {
      const code = typeof message.code === 'string' ? message.code : 'unknown';
      const text = String(message.message || 'the worker reported an error');
      fail(new AppError(code, text));
    }
  };

  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    stdoutBuffer += chunk;
    let index;
    while ((index = stdoutBuffer.indexOf('\n')) !== -1) {
      const line = stdoutBuffer.slice(0, index);
      stdoutBuffer = stdoutBuffer.slice(index + 1);
      handleLine(line);
    }
  });
  child.stderr.on('data', (chunk) => {
    stderr = appendCapped(stderr, chunk);
  });
  child.on('error', (error) => {
    fail(
      new AppError(
        'python-missing',
        `could not start Python: ${error instanceof Error ? error.message : String(error)}`,
      ),
    );
  });
  child.on('close', (code, signal) => {
    if (stdoutBuffer.trim()) handleLine(stdoutBuffer);
    stdoutBuffer = '';
    if (settled) return;
    const detail = stderrTail(stderr) || stderrTail(noise);
    if (code !== 0) {
      fail(
        new AppError(
          'unknown',
          `the Python worker exited with ${signal || `code ${code}`}${detail ? `: ${detail}` : ''}`,
        ),
      );
      return;
    }
    if (!detail) {
      fail(new AppError('unknown', 'the Python worker exited without returning a result'));
    } else {
      fail(new AppError('unknown', `the Python worker returned no result: ${detail}`));
    }
  });

  child.stdin.on('error', () => {
    // The worker may close early; the close handler reports the useful error.
  });
  try {
    child.stdin.end(JSON.stringify(request));
  } catch (error) {
    fail(
      new AppError(
        'bad-request',
        `could not send the request to Python: ${error instanceof Error ? error.message : String(error)}`,
      ),
    );
  }

  return { child, done };
}
