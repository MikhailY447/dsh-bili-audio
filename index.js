import { JobManager } from './lib/jobs.js';
import { mountRoutes } from './lib/routes.js';
import { RuntimeManager } from './lib/runtime.js';
import { DEFAULT_SITE_ID, getSite } from './lib/sites/index.js';

export const name = 'dsh-bili-audio';

/**
 * Host half: one site profile, one generic job manager, and local JSON routes.
 * No UI text or Bilibili-specific parsing lives here; the page talks to the
 * same manager through the routes.
 */
export function apply(ctx, config = {}) {
  const logger = ctx.logger ?? console;
  const requestedSite = typeof config.site === 'string' && config.site ? config.site : DEFAULT_SITE_ID;
  const site = getSite(requestedSite);
  if (!site) {
    logger.warn?.(
      `[dsh-bili-audio] unknown site profile ${JSON.stringify(requestedSite)}; falling back to ${DEFAULT_SITE_ID}`,
    );
  }
  const activeSite = site ?? getSite(DEFAULT_SITE_ID);
  const runtime = new RuntimeManager(logger);

  let desktopFiles = null;
  ctx.inject(['desktopFiles'], (scoped) => {
    desktopFiles = scoped.desktopFiles;
    return () => {
      if (desktopFiles === scoped.desktopFiles) desktopFiles = null;
    };
  });

  ctx.inject(['webServer'], (hostCtx) => {
    const manager = new JobManager({ site: activeSite, runtime, config, logger });
    hostCtx.effect(() => {
      const disposeRoutes = mountRoutes({
        webServer: hostCtx.webServer,
        manager,
        config,
        getDesktopFiles: () => desktopFiles,
        logger,
      });
      return () => {
        disposeRoutes();
        manager.dispose();
      };
    }, 'dsh-bili-audio: routes');
  });
}
