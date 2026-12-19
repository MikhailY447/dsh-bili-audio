import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

import { spawnWorker, killWorker } from './engine.js';
import { AppError, asAppError } from './errors.js';
import { expandHome, resolveOutputDir } from './paths.js';

const TERMINAL = new Set(['completed', 'failed', 'cancelled']);
const RECENT_LIMIT = 12;

function isTerminal(job) {
  return TERMINAL.has(job.status);
}

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export class JobManager {
  constructor({ site, runtime, config = {}, logger = console }) {
    this.site = site;
    this.runtime = runtime;
    this.config = asObject(config);
    this.logger = logger;
    this.jobs = new Map();
    this.order = [];
    this.recentIds = [];
    this.activeId = null;
    this.disposed = false;
  }

  #defaults() {
    const formats = Array.isArray(this.site.formats) && this.site.formats.length
      ? this.site.formats
      : ['m4a'];
    const configuredFormat = typeof this.config.format === 'string' ? this.config.format : '';
    return {
      outputDir: resolveOutputDir(
        '',
        typeof this.config.outputDir === 'string' ? this.config.outputDir : '',
        this.site.defaultOutputDirName,
      ),
      format: formats.includes(configuredFormat) ? configuredFormat : formats[0],
      skipExisting: this.config.skipExisting === true,
    };
  }

  snapshot() {
    const defaults = this.#defaults();
    return {
      site: {
        id: this.site.id,
        formats: [...(this.site.formats ?? [])],
        accounts: [...(this.site.accounts ?? ['none'])],
      },
      defaults,
      runtime: this.runtime.status(),
      active: this.activeId ? this.publicJob(this.jobs.get(this.activeId)) : null,
      recent: this.recentIds
        .map((id) => this.jobs.get(id))
        .filter(Boolean)
        .map((job) => this.publicJob(job)),
    };
  }

  publicJob(job) {
    if (!job) return null;
    return {
      id: job.id,
      status: job.status,
      stage: job.stage,
      title: job.title,
      format: job.format,
      outputDir: job.outputDir,
      progress: { ...job.progress },
      result: job.result ? { ...job.result } : null,
      error: job.error ? { ...job.error } : null,
      processingStep: job.processingStep ?? null,
      createdAt: new Date(job.createdAt).toISOString(),
      finishedAt: job.finishedAt ? new Date(job.finishedAt).toISOString() : null,
    };
  }

  getJob(id) {
    return this.jobs.get(String(id ?? ''));
  }

  #requireSite() {
    if (!this.site) throw new AppError('bad-input', 'The configured site profile does not exist.');
  }

  #resolveFormat(value) {
    const formats = Array.isArray(this.site.formats) ? this.site.formats : [];
    const format = typeof value === 'string' && value ? value : this.#defaults().format;
    if (!formats.includes(format)) {
      throw new AppError(
        'bad-format',
        `Unsupported format ${JSON.stringify(format)}; choose one of ${formats.join(', ')}.`,
      );
    }
    return format;
  }

  async #resolveAccount(payload) {
    const accounts = Array.isArray(this.site.accounts) ? this.site.accounts : ['none'];
    const account = typeof payload.account === 'string' && payload.account ? payload.account : 'none';
    if (!accounts.includes(account)) {
      throw new AppError(
        'bad-input',
        `Unsupported account mode ${JSON.stringify(account)}; choose one of ${accounts.join(', ')}.`,
      );
    }
    if (account === 'cookies') {
      const raw = typeof payload.cookieFile === 'string' ? payload.cookieFile.trim() : '';
      if (!raw) throw new AppError('bad-cookie', 'Choose a cookies.txt file.');
      const expanded = expandHome(raw);
      if (!path.isAbsolute(expanded)) {
        throw new AppError('bad-cookie', 'The cookies.txt path must be absolute or start with ~/.');
      }
      let stat;
      try {
        stat = await fs.stat(expanded);
      } catch {
        throw new AppError('bad-cookie', 'The cookies.txt file does not exist.');
      }
      if (!stat.isFile()) {
        throw new AppError('bad-cookie', 'The cookies.txt path is not a file.');
      }
      return { cookies: expanded, cookiesFromBrowser: null };
    }
    if (account === 'none') return { cookies: null, cookiesFromBrowser: null };
    return { cookies: null, cookiesFromBrowser: account };
  }

  async #plan(payload) {
    this.#requireSite();
    const input = typeof payload.input === 'string' ? payload.input : '';
    const plan = this.site.plan(input);
    const account = await this.#resolveAccount(payload);
    return { plan, account };
  }

  async probe(payload) {
    const body = asObject(payload);
    const { plan, account } = await this.#plan(body);
    const runtime = await this.runtime.ensureReady();
    const { done } = spawnWorker({
      python: runtime.command,
      args: runtime.args,
      request: {
        action: 'probe',
        url: plan.url,
        httpHeaders: plan.httpHeaders ?? null,
        cookies: account.cookies,
        cookiesFromBrowser: account.cookiesFromBrowser,
      },
      logger: this.logger,
    });
    const result = await done;
    return result && typeof result === 'object' ? result : {};
  }

  async start(payload) {
    if (this.disposed) throw new AppError('bad-request', 'The plugin is shutting down.');
    if (this.activeId) {
      const active = this.jobs.get(this.activeId);
      if (active && !isTerminal(active)) {
        throw new AppError('busy', 'Another download is still running.');
      }
      this.activeId = null;
    }

    const body = asObject(payload);
    const { plan, account } = await this.#plan(body);
    const format = this.#resolveFormat(body.format);
    const outputDir = resolveOutputDir(
      typeof body.outputDir === 'string' ? body.outputDir : '',
      typeof this.config.outputDir === 'string' ? this.config.outputDir : '',
      this.site.defaultOutputDirName,
    );
    try {
      await fs.mkdir(outputDir, { recursive: true });
    } catch (error) {
      throw new AppError(
        'bad-output',
        `Cannot use the output directory ${outputDir}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    const job = {
      id: crypto.randomUUID(),
      status: 'preparing',
      stage: 'preparing',
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 300) : null,
      format,
      outputDir,
      progress: {
        percent: null,
        downloadedBytes: 0,
        totalBytes: 0,
        speed: null,
        eta: null,
      },
      result: null,
      error: null,
      processingStep: null,
      createdAt: Date.now(),
      finishedAt: null,
      cancelRequested: false,
      child: null,
    };
    this.jobs.set(job.id, job);
    this.order.push(job.id);
    this.activeId = job.id;

    this.#run(job, {
      source: body,
      plan,
      account,
      format,
      outputDir,
    }).catch((error) => {
      this.#finishFailed(job, asAppError(error));
    });

    return this.publicJob(job);
  }

  async #run(job, options) {
    let runtime;
    try {
      runtime = await this.runtime.ensureReady();
    } catch (error) {
      this.#finishFailed(job, asAppError(error));
      return;
    }
    if (job.cancelRequested || isTerminal(job) || this.disposed) return;

    job.status = 'downloading';
    job.stage = 'downloading';

    let worker;
    try {
      worker = spawnWorker({
        python: runtime.command,
        args: runtime.args,
        request: {
          action: 'extract',
          url: options.plan.url,
          outDir: options.outputDir,
          format: options.format,
          cookies: options.account.cookies,
          cookiesFromBrowser: options.account.cookiesFromBrowser,
          naming: typeof options.source.naming === 'string' && options.source.naming.trim()
            ? options.source.naming.trim()
            : undefined,
          rateLimit: true,
          skipExisting: options.source.skipExisting === true,
          safeNames: true,
          httpHeaders: options.plan.httpHeaders ?? null,
        },
        onEvent: (event, data) => this.#handleEvent(job, event, data),
        logger: this.logger,
      });
      job.child = worker.child;
      if (job.cancelRequested) {
        killWorker(worker.child);
        return;
      }
      const result = await worker.done;
      job.child = null;
      if (job.cancelRequested || isTerminal(job)) return;
      await this.#finishCompleted(job, result);
    } catch (error) {
      job.child = null;
      if (job.cancelRequested || isTerminal(job)) return;
      this.#finishFailed(job, asAppError(error));
    }
  }

  #handleEvent(job, event, data) {
    if (event !== 'progress' || !data || typeof data !== 'object') return;
    if (job.cancelRequested || isTerminal(job)) return;
    if (typeof data.title === 'string' && data.title.trim()) {
      job.title = data.title.trim().slice(0, 300);
    }
    if (data.phase === 'downloading') {
      job.status = 'downloading';
      job.stage = 'downloading';
      const total = finiteNumber(data.totalBytes) ?? 0;
      const done = finiteNumber(data.downloadedBytes) ?? 0;
      const percent = finiteNumber(data.percent);
      job.progress = {
        percent: percent !== null ? Math.max(0, Math.min(100, percent)) : total > 0 ? Math.min(100, (done / total) * 100) : null,
        downloadedBytes: done,
        totalBytes: total,
        speed: finiteNumber(data.speed),
        eta: finiteNumber(data.eta),
      };
      return;
    }
    if (data.phase === 'finished') {
      job.status = 'processing';
      job.stage = 'processing';
      job.progress.percent = 100;
      return;
    }
    if (data.phase === 'processing') {
      job.status = 'processing';
      job.stage = 'processing';
      if (typeof data.postprocessor === 'string') job.processingStep = data.postprocessor;
    }
  }

  async #finishCompleted(job, result) {
    if (job.cancelRequested || isTerminal(job)) return;
    const payload = asObject(result);
    const file = typeof payload.file === 'string' ? payload.file : '';
    if (!file) {
      this.#finishFailed(job, new AppError('missing-output', 'The download finished without a file path.'));
      return;
    }
    let stat;
    try {
      stat = await fs.stat(file);
    } catch {
      this.#finishFailed(job, new AppError('missing-output', `The finished file was not found: ${file}`));
      return;
    }
    if (!stat.isFile()) {
      this.#finishFailed(job, new AppError('missing-output', `The finished output is not a file: ${file}`));
      return;
    }
    job.status = 'completed';
    job.stage = 'completed';
    job.title = typeof payload.title === 'string' && payload.title.trim() ? payload.title.trim() : job.title;
    job.progress.percent = 100;
    job.progress.totalBytes = stat.size;
    job.progress.downloadedBytes = stat.size;
    job.result = {
      file,
      fileName: path.basename(file),
      size: stat.size,
      skipped: payload.skipped === true,
      title: typeof payload.title === 'string' ? payload.title : job.title,
      duration: finiteNumber(payload.duration),
    };
    job.finishedAt = Date.now();
    job.processingStep = null;
    this.#clearActive(job);
    this.#addRecent(job.id);
  }

  #finishFailed(job, error) {
    if (isTerminal(job)) return;
    const failure = error instanceof AppError ? error : asAppError(error);
    job.status = failure.code === 'cancelled' ? 'cancelled' : 'failed';
    job.stage = job.status;
    job.error = { code: failure.code, message: failure.message };
    job.finishedAt = Date.now();
    job.processingStep = null;
    job.child = null;
    this.#clearActive(job);
    this.#addRecent(job.id);
  }

  cancel(id) {
    const job = this.jobs.get(String(id ?? ''));
    if (!job) throw new AppError('not-found', 'That download job does not exist.');
    if (isTerminal(job)) return false;
    job.cancelRequested = true;
    job.status = 'cancelled';
    job.stage = 'cancelled';
    job.error = null;
    job.finishedAt = Date.now();
    job.processingStep = null;
    const child = job.child;
    job.child = null;
    if (child) killWorker(child);
    this.#clearActive(job);
    this.#addRecent(job.id);
    return true;
  }

  #clearActive(job) {
    if (this.activeId === job.id) this.activeId = null;
  }

  #addRecent(id) {
    if (this.recentIds.includes(id)) return;
    this.recentIds = [id, ...this.recentIds].slice(0, RECENT_LIMIT);
    const keep = new Set([this.activeId, ...this.order.slice(-50), ...this.recentIds]);
    for (const jobId of [...this.jobs.keys()]) {
      if (!keep.has(jobId)) this.jobs.delete(jobId);
    }
    if (this.order.length > 80) this.order = this.order.slice(-80);
  }

  dispose() {
    this.disposed = true;
    for (const job of this.jobs.values()) {
      if (job.status === 'cancelled' || isTerminal(job)) continue;
      job.cancelRequested = true;
      job.status = 'cancelled';
      job.stage = 'cancelled';
      job.finishedAt = Date.now();
      const child = job.child;
      job.child = null;
      if (child) killWorker(child);
    }
    this.activeId = null;
  }
}
