import path from 'node:path';

import { AppError, asAppError, statusForCode } from './errors.js';

const API_PREFIX = '/dsh-bili-audio';
const MAX_BODY = 64 * 1024;

function sendJson(response, status, payload, extraHeaders = {}) {
  response.writeHead(status, {
    'cache-control': 'no-store',
    'content-type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  response.end(JSON.stringify(payload));
}

function sendError(response, error) {
  const failure = asAppError(error);
  sendJson(response, failure.status ?? statusForCode(failure.code), {
    ok: false,
    error: { code: failure.code, message: failure.message },
  });
}

function hostNameFromHeader(host) {
  const lower = String(host ?? '').toLowerCase();
  if (lower.startsWith('[')) {
    const end = lower.indexOf(']');
    return end > 0 ? lower.slice(0, end + 1) : lower;
  }
  return lower.split(':')[0];
}

function isLoopbackHostName(name) {
  const lower = String(name ?? '').toLowerCase();
  return (
    lower === '127.0.0.1' ||
    lower === 'localhost' ||
    lower === '[::1]' ||
    lower === '::1'
  );
}

function explicitlyAllowedHost(host, config) {
  const allowed = Array.isArray(config?.allowedHosts) ? config.allowedHosts : [];
  if (allowed.length === 0) return false;
  const lower = String(host ?? '').toLowerCase();
  const name = hostNameFromHeader(host);
  return allowed.some((entry) => {
    const value = String(entry ?? '').trim().toLowerCase();
    return value !== '' && (value === lower || value === name);
  });
}

/**
 * The Host route has no DSH-managed /api fence, so it protects itself:
 * loopback/declared authority, same-origin when an Origin is present, and a
 * JSON content type on every mutation. Requests with no Host (the Desktop
 * proxy strips it) are allowed because a browser page always sends one.
 */
function trustedRequest(request, config) {
  const host = request.headers.host;
  if (host !== undefined) {
    const name = hostNameFromHeader(host);
    if (!isLoopbackHostName(name) && !explicitlyAllowedHost(host, config)) return false;
  }
  if (request.headers['sec-fetch-site'] === 'cross-site') return false;

  const origin = request.headers.origin;
  if (origin === undefined) return true;
  if (!origin || origin === 'null') return false;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (host === undefined) return isLoopbackHostName(parsed.hostname);
  try {
    const hostUrl = new URL(`${parsed.protocol}//${host}`);
    if (parsed.host === host) return true;
    // Chrome 151+ omits the port on loopback Origins.
    if (
      parsed.port === '' &&
      isLoopbackHostName(parsed.hostname) &&
      hostNameFromHeader(host) === parsed.hostname
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let size = 0;
    const chunks = [];
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new AppError('bad-request', 'The request body timed out.', 408));
      try {
        request.destroy();
      } catch {
        // Already closed.
      }
    }, 15_000);
    timer.unref?.();

    const fail = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(error);
    };

    request.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY) {
        fail(new AppError('bad-request', 'The request body is too large.', 413));
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new AppError('bad-request', 'The request body must be a JSON object.', 400));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new AppError('bad-request', 'The request body must be valid JSON.', 400));
      }
    });
    request.on('error', (error) => {
      fail(new AppError('bad-request', `The request body could not be read: ${error.message}`, 400));
    });
    request.on('aborted', () => {
      fail(new AppError('bad-request', 'The request was aborted.', 400));
    });
  });
}

function requireMethod(request, response, method) {
  if (request.method === method) return true;
  sendJson(
    response,
    405,
    { ok: false, error: { code: 'method-not-allowed', message: `Use ${method} for this endpoint.` } },
    { allow: method },
  );
  return false;
}

function requireJson(request) {
  const type = String(request.headers['content-type'] ?? '').toLowerCase();
  if (!type.startsWith('application/json')) {
    throw new AppError('bad-request', 'Use Content-Type: application/json.', 415);
  }
}

/**
 * Register the plugin's exact HTTP routes.
 *
 * @returns {() => void} disposer removing every route
 */
export function mountRoutes({ webServer, manager, config, getDesktopFiles, logger }) {
  const disposers = [];
  const register = (path, handler) => {
    const dispose = webServer.register({
      kind: 'exact',
      path,
      handler: async (request, response) => {
        try {
          if (!trustedRequest(request, config)) {
            sendJson(response, 403, {
              ok: false,
              error: { code: 'forbidden', message: 'This request is not from a trusted local origin.' },
            });
            return;
          }
          await handler(request, response);
        } catch (error) {
          if (!error?.code) {
            logger?.warn?.('[dsh-bili-audio] request failed', error);
          }
          sendError(response, error);
        }
      },
    });
    disposers.push(dispose);
  };

  register(`${API_PREFIX}/state`, async (request, response) => {
    if (!requireMethod(request, response, 'GET')) return;
    sendJson(response, 200, { ok: true, ...manager.snapshot() });
  });

  register(`${API_PREFIX}/probe`, async (request, response) => {
    if (!requireMethod(request, response, 'POST')) return;
    requireJson(request);
    const body = await readJsonBody(request);
    const info = await manager.probe(body);
    sendJson(response, 200, { ok: true, info });
  });

  register(`${API_PREFIX}/jobs`, async (request, response) => {
    if (!requireMethod(request, response, 'POST')) return;
    requireJson(request);
    const body = await readJsonBody(request);
    await manager.start(body);
    sendJson(response, 200, { ok: true, ...manager.snapshot() });
  });

  register(`${API_PREFIX}/cancel`, async (request, response) => {
    if (!requireMethod(request, response, 'POST')) return;
    requireJson(request);
    const body = await readJsonBody(request);
    manager.cancel(body.id);
    sendJson(response, 200, { ok: true, ...manager.snapshot() });
  });

  register(`${API_PREFIX}/reveal`, async (request, response) => {
    if (!requireMethod(request, response, 'POST')) return;
    requireJson(request);
    const body = await readJsonBody(request);
    const job = manager.getJob(body.id);
    if (!job) throw new AppError('not-found', 'That download job does not exist.');
    if (job.status !== 'completed' || !job.result?.file) {
      throw new AppError('bad-input', 'That download has no completed file to open.');
    }
    const target = body.target === 'folder' ? 'folder' : body.target === 'file' ? 'file' : null;
    if (!target) throw new AppError('bad-input', 'Choose whether to open the file or its folder.');

    const desktop = getDesktopFiles?.();
    if (!desktop || typeof desktop.open !== 'function') {
      throw new AppError('no-desktop', 'Opening files is not available on this DSH host.');
    }
    const targetPath = target === 'folder' ? path.dirname(job.result.file) : job.result.file;
    try {
      await desktop.open({ path: targetPath }, AbortSignal.timeout(15_000));
    } catch (error) {
      throw new AppError(
        'no-desktop',
        `The host could not open ${target === 'folder' ? 'the folder' : 'the file'}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
    sendJson(response, 200, { ok: true });
  });

  return () => {
    for (const dispose of disposers.reverse()) {
      try {
        dispose();
      } catch {
        // Routes may already be gone during a reload.
      }
    }
  };
}

export { API_PREFIX };
