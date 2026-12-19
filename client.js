window.__ModuleLoader__.load({
  id: 'dsh-bili-audio',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef } = React;
    const NS = 'dsh-bili-audio';

    const zh = {
      nav: 'B站音视频',
      title: 'B站音视频提取',
      subtitle: '把 B 站视频里的声音或整段视频保存到本机，音视频只在本机处理。',
      loading: '正在加载页面…',
      linkLabel: '视频链接',
      linkPlaceholder: '粘贴 B 站视频链接、BV/av 号或分享文案',
      parse: '解析',
      parsing: '解析中…',
      linkHint: '支持 bilibili.com、b23.tv、BV 号和 av 号，也能直接粘贴带链接的分享文案。',
      policyNote: '只保存你本来就有权观看的内容，不绕过付费、会员或地区限制。',
      formatLabel: '格式',
      formatM4a: 'm4a（原始音质）',
      formatMp3: 'mp3',
      formatOpus: 'opus',
      formatWav: 'wav',
      formatMp4: 'mp4（整段视频）',
      accountLabel: '账号',
      accountNone: '不登录',
      accountEdge: 'Edge',
      accountChrome: 'Chrome',
      accountFirefox: 'Firefox',
      accountCookies: 'cookies.txt',
      cookieLabel: 'cookies.txt 路径',
      cookiePlaceholder: '绝对路径，例如 ~/cookies.txt',
      cookieHint: '请使用浏览器扩展按 Netscape 格式导出的 cookies.txt；文件只在本机读取。',
      browserCookieHint: '使用浏览器登录态时，如果读取失败，请先完全关闭对应浏览器再试。',
      saveToLabel: '保存到',
      saveToPlaceholder: '绝对路径，例如 ~/Music',
      skipExisting: '已经下载过就跳过',
      download: '下载',
      starting: '正在开始…',
      cancel: '取消',
      runtimeIdle: '需要本机已有 Python 3.10+；首次解析或下载时会在独立虚拟环境中安装 yt-dlp 和 ffmpeg。',
      runtimeChecking: '正在检查本地 Python…',
      runtimeCreatingVenv: '正在创建独立的 Python 运行环境…',
      runtimeInstalling: '正在安装 yt-dlp 和 ffmpeg（仅首次）…',
      runtimeVerifying: '正在验证运行环境…',
      runtimeFailed: '本地运行环境未就绪。',
      currentTask: '当前任务',
      lastTask: '上次任务',
      progressLabel: '下载进度',
      etaPrefix: '剩余',
      jobUntitled: '未命名视频',
      statusPreparing: '正在准备',
      statusDownloading: '正在下载',
      statusProcessing: '正在处理',
      statusCompleted: '已完成',
      statusFailed: '失败',
      statusCancelled: '已取消',
      jobPreparingDetail: '正在准备本地运行环境。',
      jobProcessingDetail: '下载完成，正在转换或合并文件。',
      cancelledHint: '任务已取消，未完成的缓存文件可能留在保存目录。',
      openFile: '打开文件',
      openFolder: '打开文件夹',
      opening: '正在打开…',
      skippedNote: '文件已存在，跳过下载。',
      probeTitle: '视频信息',
      errorConnection: '无法连接插件后台，请确认插件已启用。',
      errorInputRequired: '先把视频链接贴到上面。',
      errorCookieRequired: '选择 cookies.txt 后，请填写文件路径。',
      errorBadInput: '这个链接或参数不对，请粘贴 B 站视频链接、BV/av 号或分享文案。',
      errorBadFormat: '格式不支持，换一个格式再试。',
      errorBadCookie: 'cookies.txt 路径不对：请填写本机存在的文件的绝对路径。',
      errorCookieRead: '读取浏览器 cookie 失败。请先完全关闭对应浏览器再试，或改用 cookies.txt。',
      errorCookieFile: 'cookies.txt 无法读取：请确认它是有效的 Netscape 格式 cookies 文件。',
      errorAuthRequired: '这个视频需要登录或购买。请选择已登录 B 站的浏览器，或提供 cookies.txt。',
      errorRateLimited: '请求太快被 B 站限流了，等几分钟再试。',
      errorUnavailable: '这个视频目前放不出来：可能已删除、有地区限制或稿件不可见。',
      errorNetwork: '网络连接失败，检查网络后重试。',
      errorMissingOutput: '下载完成但找不到输出文件，请检查保存目录。',
      errorBadOutput: '保存目录不可用，换一个位置再试。',
      errorBusy: '已有下载任务在进行，等它结束或先取消。',
      errorSetupFailed: '本地运行环境准备失败。',
      errorPythonMissing: '没有找到可用的 Python 3.10+。安装 Python，或设置 BILI_AUDIO_PYTHON。',
      errorPythonDeps: '指定的 Python 缺少 yt-dlp 或 imageio-ffmpeg。',
      errorPythonVersion: 'Python 版本太旧，需要 3.10 及以上。',
      errorNoDesktop: '当前 DSH 宿主无法打开本地文件。',
      errorRuntimeNotReady: '本地运行环境还没准备好，请再试一次。',
      errorForbidden: '请求来源不受信任，请从 DSH 页面重试。',
      errorBadRequest: '请求无效，请刷新页面后重试。',
      errorNotFound: '这个任务不存在，请刷新页面。',
      errorUnknown: '出错了，可以再试一次。',
      techDetails: '技术详情',
    };

    const en = {
      nav: 'Bilibili media',
      title: 'Bilibili audio & video',
      subtitle: 'Save the audio track or the whole video from Bilibili to your machine. Media is processed locally.',
      loading: 'Loading…',
      linkLabel: 'Video link',
      linkPlaceholder: 'Paste a Bilibili link, BV/av id, or share text',
      parse: 'Inspect',
      parsing: 'Inspecting…',
      linkHint: 'Accepts bilibili.com, b23.tv, BV ids, av ids, and share text that contains a link.',
      policyNote: 'Only save content you are entitled to watch. This plugin does not bypass payments, memberships, or regional restrictions.',
      formatLabel: 'Format',
      formatM4a: 'm4a (original audio)',
      formatMp3: 'mp3',
      formatOpus: 'opus',
      formatWav: 'wav',
      formatMp4: 'mp4 (whole video)',
      accountLabel: 'Account',
      accountNone: 'Not signed in',
      accountEdge: 'Edge',
      accountChrome: 'Chrome',
      accountFirefox: 'Firefox',
      accountCookies: 'cookies.txt',
      cookieLabel: 'cookies.txt path',
      cookiePlaceholder: 'Absolute path, e.g. ~/cookies.txt',
      cookieHint: 'Use a Netscape-format cookies.txt exported by a browser extension; it is read locally.',
      browserCookieHint: 'If reading browser cookies fails, fully close that browser and try again.',
      saveToLabel: 'Save to',
      saveToPlaceholder: 'Absolute path, e.g. ~/Music',
      skipExisting: 'Skip files that already exist',
      download: 'Download',
      starting: 'Starting…',
      cancel: 'Cancel',
      runtimeIdle: 'Requires Python 3.10+. The first inspect or download installs yt-dlp and ffmpeg into a private virtual environment.',
      runtimeChecking: 'Checking Python…',
      runtimeCreatingVenv: 'Creating an isolated Python environment…',
      runtimeInstalling: 'Installing yt-dlp and ffmpeg (first run only)…',
      runtimeVerifying: 'Verifying the runtime…',
      runtimeFailed: 'The local runtime is not ready.',
      currentTask: 'Current download',
      lastTask: 'Last download',
      progressLabel: 'Download progress',
      etaPrefix: 'ETA',
      jobUntitled: 'Untitled video',
      statusPreparing: 'Preparing',
      statusDownloading: 'Downloading',
      statusProcessing: 'Processing',
      statusCompleted: 'Completed',
      statusFailed: 'Failed',
      statusCancelled: 'Cancelled',
      jobPreparingDetail: 'Preparing the local runtime.',
      jobProcessingDetail: 'Download finished; converting or merging the file.',
      cancelledHint: 'The job was cancelled; an unfinished cache file may remain in the save folder.',
      openFile: 'Open file',
      openFolder: 'Open folder',
      opening: 'Opening…',
      skippedNote: 'The file already existed, so the download was skipped.',
      probeTitle: 'Video information',
      errorConnection: 'Cannot reach the plugin host. Check that the plugin is enabled.',
      errorInputRequired: 'Paste a video link first.',
      errorCookieRequired: 'Choose a cookies.txt file for the cookies account mode.',
      errorBadInput: 'That link or option is invalid. Paste a Bilibili video link, BV/av id, or share text.',
      errorBadFormat: 'That format is not supported. Try another one.',
      errorBadCookie: 'That cookies.txt path is invalid. Use the absolute path of an existing file on this machine.',
      errorCookieRead: 'Reading browser cookies failed. Fully close that browser and try again, or use cookies.txt.',
      errorCookieFile: 'That cookies.txt file cannot be used. Make sure it is a valid Netscape-format cookies file.',
      errorAuthRequired: 'This video needs a sign-in or purchase. Choose a browser signed in to Bilibili or provide cookies.txt.',
      errorRateLimited: 'Bilibili rate-limited the request. Wait a few minutes and try again.',
      errorUnavailable: 'This video is unavailable: it may have been removed, region-restricted, or hidden.',
      errorNetwork: 'The network request failed. Check your connection and try again.',
      errorMissingOutput: 'The download finished but the output file was not found. Check the save folder.',
      errorBadOutput: 'That save folder cannot be used. Try another location.',
      errorBusy: 'Another download is still running. Wait for it to finish or cancel it.',
      errorSetupFailed: 'The local runtime could not be prepared.',
      errorPythonMissing: 'No usable Python 3.10+ was found. Install Python or set BILI_AUDIO_PYTHON.',
      errorPythonDeps: 'The selected Python is missing yt-dlp or imageio-ffmpeg.',
      errorPythonVersion: 'Python is too old; version 3.10 or newer is required.',
      errorNoDesktop: 'This DSH host cannot open local files.',
      errorRuntimeNotReady: 'The local runtime is not ready yet. Try again.',
      errorForbidden: 'The request did not come from a trusted local origin.',
      errorBadRequest: 'That request was invalid. Refresh the page and try again.',
      errorNotFound: 'That download job no longer exists. Refresh the page.',
      errorUnknown: 'Something went wrong. Try again.',
      techDetails: 'Technical details',
    };

    const STATUS_KEYS = {
      preparing: 'statusPreparing',
      downloading: 'statusDownloading',
      processing: 'statusProcessing',
      completed: 'statusCompleted',
      failed: 'statusFailed',
      cancelled: 'statusCancelled',
    };
    const FORMAT_KEYS = {
      m4a: 'formatM4a',
      mp3: 'formatMp3',
      opus: 'formatOpus',
      wav: 'formatWav',
      mp4: 'formatMp4',
    };
    const ACCOUNT_KEYS = {
      none: 'accountNone',
      edge: 'accountEdge',
      chrome: 'accountChrome',
      firefox: 'accountFirefox',
      cookies: 'accountCookies',
    };
    const ERROR_KEYS = {
      connection: 'errorConnection',
      'input-required': 'errorInputRequired',
      'cookie-required': 'errorCookieRequired',
      'bad-input': 'errorBadInput',
      'bad-format': 'errorBadFormat',
      'bad-request': 'errorBadRequest',
      'bad-output': 'errorBadOutput',
      'bad-cookie': 'errorBadCookie',
      'auth-required': 'errorAuthRequired',
      'cookie-read': 'errorCookieRead',
      'cookie-file': 'errorCookieFile',
      'rate-limited': 'errorRateLimited',
      unavailable: 'errorUnavailable',
      network: 'errorNetwork',
      'missing-output': 'errorMissingOutput',
      busy: 'errorBusy',
      'setup-failed': 'errorSetupFailed',
      'python-missing': 'errorPythonMissing',
      'python-deps': 'errorPythonDeps',
      'python-version': 'errorPythonVersion',
      'no-desktop': 'errorNoDesktop',
      'runtime-not-ready': 'errorRuntimeNotReady',
      forbidden: 'errorForbidden',
      'not-found': 'errorNotFound',
      unknown: 'errorUnknown',
    };
    const RUNTIME_STAGE_KEYS = {
      checking: 'runtimeChecking',
      'creating-venv': 'runtimeCreatingVenv',
      'installing-deps': 'runtimeInstalling',
      verifying: 'runtimeVerifying',
      failed: 'runtimeFailed',
    };
    const PREFS_KEY = 'dsh-bili-audio:prefs:v1';

    function apiUrl(path) {
      const relative = String(path).replace(/^\/+/, '');
      if (typeof document === 'undefined') return `/${relative}`;
      return new URL(relative, document.baseURI).pathname;
    }

    async function requestJson(path, body) {
      const init = { cache: 'no-store' };
      if (body !== undefined) {
        init.method = 'POST';
        init.headers = { 'content-type': 'application/json' };
        init.body = JSON.stringify(body);
      }
      let response;
      try {
        response = await fetch(apiUrl(`dsh-bili-audio/${path}`), init);
      } catch (error) {
        throw { code: 'connection', message: error instanceof Error ? error.message : String(error) };
      }
      let data;
      try {
        data = await response.json();
      } catch {
        throw { code: 'connection', message: `HTTP ${response.status}` };
      }
      if (!data || data.ok !== true) {
        const error = data && data.error ? data.error : { code: 'unknown', message: `HTTP ${response.status}` };
        throw error;
      }
      return data;
    }

    function readPrefs() {
      try {
        const raw = window.localStorage.getItem(PREFS_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch {
        return {};
      }
    }

    function writePrefs(patch) {
      try {
        const next = { ...readPrefs(), ...patch };
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // Preferences are optional; storage may be unavailable.
      }
    }

    function formatBytes(value) {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) return '';
      if (number === 0) return '0 B';
      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      let amount = number;
      let index = 0;
      while (amount >= 1024 && index < units.length - 1) {
        amount /= 1024;
        index += 1;
      }
      const digits = index === 0 || amount >= 100 ? 0 : amount >= 10 ? 1 : 2;
      return `${amount.toFixed(digits)} ${units[index]}`;
    }

    function formatSpeed(value) {
      const number = Number(value);
      if (!Number.isFinite(number) || number <= 0) return '';
      const size = formatBytes(number);
      return size ? `${size}/s` : '';
    }

    function formatEta(value) {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) return '';
      const total = Math.round(number);
      if (total < 60) return `${total}s`;
      const minutes = Math.floor(total / 60);
      const seconds = total % 60;
      if (minutes < 60) return `${minutes}m ${seconds}s`;
      const hours = Math.floor(minutes / 60);
      return `${hours}h ${minutes % 60}m`;
    }

    function formatDuration(value) {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) return '';
      const total = Math.round(number);
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;
      return hours > 0
        ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
        : `${minutes}:${String(seconds).padStart(2, '0')}`;
    }

    function runtimeStageText(runtime, t) {
      const key = RUNTIME_STAGE_KEYS[runtime?.stage?.code];
      return key ? t(key) : '';
    }

    function ErrorBlock({ t, error }) {
      if (!error) return null;
      const key = ERROR_KEYS[error.code] || 'errorUnknown';
      const message = typeof error.message === 'string' ? error.message.trim() : '';
      return h(
        'div',
        {
          className: 'dsh-bili-audio-notice dsh-bili-audio-noticeError',
          role: 'alert',
        },
        h('div', null, t(key)),
        message
          ? h(
              'details',
              { className: 'dsh-bili-audio-details' },
              h('summary', null, t('techDetails')),
              h('pre', null, message),
            )
          : null,
      );
    }

    function SidebarIcon({ size = 16 }) {
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M12 3v11' }),
        h('path', { d: 'm7.5 10 4.5 4.5 4.5-4.5' }),
        h('path', { d: 'M5 19h14' }),
      );
    }

    function JobCard({ t, job, runtime, isActive, openBusy, onCancel, onOpen }) {
      if (!job) return null;
      const statusKey = STATUS_KEYS[job.status] || 'statusFailed';
      const statusMod =
        job.status === 'completed'
          ? 'dsh-bili-audio-statusSuccess'
          : job.status === 'failed'
            ? 'dsh-bili-audio-statusError'
            : job.status === 'cancelled'
              ? ''
              : 'dsh-bili-audio-statusActive';
      const working =
        job.status === 'preparing' || job.status === 'downloading' || job.status === 'processing';
      const rawPercent = Number(job.progress?.percent);
      const percent = Number.isFinite(rawPercent)
        ? Math.max(0, Math.min(100, rawPercent))
        : null;
      const determinate = job.status === 'downloading' && percent !== null;
      const title = job.title || job.result?.title || t('jobUntitled');
      const formatKey = FORMAT_KEYS[job.format];
      const meta = formatKey ? t(formatKey) : job.format;

      const header = h(
        'div',
        { className: 'dsh-bili-audio-jobHead' },
        h(
          'div',
          { className: 'dsh-bili-audio-jobTitleWrap' },
          h(
            'div',
            { className: 'dsh-bili-audio-eyebrow' },
            isActive ? t('currentTask') : t('lastTask'),
          ),
          h('h3', { className: 'dsh-bili-audio-jobTitle' }, title),
          h('p', { className: 'dsh-bili-audio-jobMeta' }, meta),
        ),
        h(
          'div',
          { className: 'dsh-bili-audio-jobSide' },
          h(
            'span',
            {
              className: `dsh-bili-audio-status ${statusMod}`.trim(),
              role: 'status',
              'aria-live': 'polite',
            },
            t(statusKey),
          ),
          isActive && working
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-bili-audio-btn dsh-bili-audio-btnSmall',
                  onClick: onCancel,
                },
                t('cancel'),
              )
            : null,
        ),
      );

      const progressParts = [];
      const rightParts = [];
      if (job.status === 'downloading') {
        if (percent !== null) progressParts.push(`${Math.round(percent)}%`);
        const total = Number(job.progress?.totalBytes) || 0;
        const done = Number(job.progress?.downloadedBytes) || 0;
        if (total > 0) {
          progressParts.push(`${formatBytes(done)} / ${formatBytes(total)}`);
        } else if (done > 0) {
          progressParts.push(formatBytes(done));
        }
        const speed = formatSpeed(job.progress?.speed);
        if (speed) rightParts.push(speed);
        const eta = formatEta(job.progress?.eta);
        if (eta) rightParts.push(`${t('etaPrefix')} ${eta}`);
      } else if (job.status === 'preparing') {
        progressParts.push(runtimeStageText(runtime, t) || t('jobPreparingDetail'));
      } else if (job.status === 'processing') {
        progressParts.push(t('jobProcessingDetail'));
      }

      let bar = null;
      if (working) {
        const indeterminate = !determinate;
        const barProps = {
          className: `dsh-bili-audio-progress${indeterminate ? ' dsh-bili-audio-progressIndeterminate' : ''}`,
          role: 'progressbar',
          'aria-label': t('progressLabel'),
        };
        if (determinate) {
          barProps['aria-valuemin'] = 0;
          barProps['aria-valuemax'] = 100;
          barProps['aria-valuenow'] = Math.round(percent);
        }
        bar = h(
          'div',
          barProps,
          h('div', {
            className: 'dsh-bili-audio-progressBar',
            style: determinate ? { width: `${percent}%` } : undefined,
          }),
        );
      }

      const progressLine =
        progressParts.length || rightParts.length
          ? h(
              'div',
              { className: 'dsh-bili-audio-progressLine' },
              h('span', null, progressParts.join(' · ')),
              h('span', null, rightParts.join(' · ')),
            )
          : null;

      let outcome = null;
      if (job.status === 'completed' && job.result) {
        const result = job.result;
        const metaParts = [];
        if (result.skipped) metaParts.push(t('skippedNote'));
        const size = formatBytes(result.size);
        if (size) metaParts.push(size);
        const duration = formatDuration(result.duration);
        if (duration) metaParts.push(duration);
        outcome = h(
          'div',
          { className: 'dsh-bili-audio-result' },
          h(
            'p',
            { className: 'dsh-bili-audio-fileName' },
            result.fileName || result.title || title,
          ),
          metaParts.length
            ? h('p', { className: 'dsh-bili-audio-fileMeta' }, metaParts.join(' · '))
            : null,
          result.file
            ? h('p', { className: 'dsh-bili-audio-path' }, result.file)
            : null,
          h(
            'div',
            { className: 'dsh-bili-audio-actions' },
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-bili-audio-btn',
                disabled: Boolean(openBusy),
                onClick: () => onOpen('file'),
              },
              openBusy === 'file' ? t('opening') : t('openFile'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-bili-audio-btn',
                disabled: Boolean(openBusy),
                onClick: () => onOpen('folder'),
              },
              openBusy === 'folder' ? t('opening') : t('openFolder'),
            ),
          ),
        );
      } else if (job.status === 'failed') {
        outcome = h(ErrorBlock, { t, error: job.error || { code: 'unknown', message: '' } });
      } else if (job.status === 'cancelled') {
        outcome = h('p', { className: 'dsh-bili-audio-hint' }, t('cancelledHint'));
      }

      return h(
        'section',
        { className: 'dsh-bili-audio-card' },
        header,
        bar,
        progressLine,
        outcome,
      );
    }

    function BiliAudioPage({ t }) {
      const [host, setHost] = useState(null);
      const [hydrated, setHydrated] = useState(false);
      const [input, setInput] = useState('');
      const [format, setFormat] = useState('m4a');
      const [account, setAccount] = useState('none');
      const [cookieFile, setCookieFile] = useState('');
      const [outputDir, setOutputDir] = useState('');
      const [skipExisting, setSkipExisting] = useState(false);
      const [probing, setProbing] = useState(false);
      const [probe, setProbe] = useState(null);
      const [probeError, setProbeError] = useState(null);
      const [starting, setStarting] = useState(false);
      const [notice, setNotice] = useState(null);
      const [connectionError, setConnectionError] = useState(null);
      const [openBusy, setOpenBusy] = useState(null);
      const hydratedRef = useRef(false);

      useEffect(() => {
        let stopped = false;
        let timer;
        const load = async () => {
          try {
            const data = await requestJson('state');
            if (stopped) return;
            setHost((previous) =>
              previous && JSON.stringify(previous) === JSON.stringify(data) ? previous : data,
            );
            setConnectionError(null);
            if (!hydratedRef.current) {
              hydratedRef.current = true;
              const prefs = readPrefs();
              const site = data.site || {};
              const formats =
                Array.isArray(site.formats) && site.formats.length ? site.formats : ['m4a'];
              const accounts =
                Array.isArray(site.accounts) && site.accounts.length ? site.accounts : ['none'];
              const defaults = data.defaults || {};
              setFormat(
                typeof prefs.format === 'string' && formats.includes(prefs.format)
                  ? prefs.format
                  : formats.includes(defaults.format)
                    ? defaults.format
                    : formats[0],
              );
              setAccount(
                typeof prefs.account === 'string' && accounts.includes(prefs.account)
                  ? prefs.account
                  : accounts.includes('none')
                    ? 'none'
                    : accounts[0],
              );
              setCookieFile(typeof prefs.cookieFile === 'string' ? prefs.cookieFile : '');
              setOutputDir(
                typeof prefs.outputDir === 'string'
                  ? prefs.outputDir
                  : typeof defaults.outputDir === 'string'
                    ? defaults.outputDir
                    : '',
              );
              setSkipExisting(
                typeof prefs.skipExisting === 'boolean'
                  ? prefs.skipExisting
                  : defaults.skipExisting === true,
              );
              setHydrated(true);
            }
          } catch (error) {
            if (!stopped) setConnectionError(error);
          } finally {
            if (!stopped) {
              timer = window.setTimeout(load, 900);
            }
          }
        };
        load();
        return () => {
          stopped = true;
          if (timer) window.clearTimeout(timer);
        };
      }, []);

      const site = host?.site ?? { id: 'bilibili', formats: ['m4a'], accounts: ['none'] };
      const runtime = host?.runtime ?? null;
      const active = host?.active ?? null;
      const recent = Array.isArray(host?.recent) ? host.recent : [];
      const latest = active ?? recent[0] ?? null;
      const formBusy = Boolean(active) || starting || probing;
      const setupText = runtimeStageText(runtime, t);
      const isBrowserAccount = account === 'edge' || account === 'chrome' || account === 'firefox';
      const showIdleHint =
        runtime && !runtime.ready && !runtime.error && !probing && !starting && !active;

      const resetActionMessages = () => {
        setProbe(null);
        setProbeError(null);
        setNotice(null);
      };

      const onInputChange = (event) => {
        setInput(event.target.value);
        resetActionMessages();
      };

      const validateForAction = () => {
        if (!input.trim()) return { code: 'input-required', message: '' };
        if (account === 'cookies' && !cookieFile.trim()) {
          return { code: 'cookie-required', message: '' };
        }
        return null;
      };

      const inspectInput = async () => {
        if (formBusy) return;
        const invalid = validateForAction();
        if (invalid) {
          setNotice(invalid);
          return;
        }
        setProbing(true);
        setNotice(null);
        setProbeError(null);
        setProbe(null);
        try {
          const data = await requestJson('probe', {
            input: input.trim(),
            account,
            cookieFile: account === 'cookies' ? cookieFile.trim() : '',
          });
          setProbe(data.info && typeof data.info === 'object' ? data.info : {});
        } catch (error) {
          setProbeError(error);
        } finally {
          setProbing(false);
        }
      };

      const startDownload = async () => {
        if (formBusy) return;
        const invalid = validateForAction();
        if (invalid) {
          setNotice(invalid);
          return;
        }
        setStarting(true);
        setNotice(null);
        setProbeError(null);
        try {
          const data = await requestJson('jobs', {
            input: input.trim(),
            format,
            account,
            cookieFile: account === 'cookies' ? cookieFile.trim() : '',
            outputDir: outputDir.trim(),
            skipExisting,
            title: probe?.title || '',
          });
          setHost(data);
          setProbe(null);
        } catch (error) {
          setNotice(error);
        } finally {
          setStarting(false);
        }
      };

      const cancelJob = async () => {
        if (!active) return;
        setNotice(null);
        try {
          const data = await requestJson('cancel', { id: active.id });
          setHost(data);
        } catch (error) {
          setNotice(error);
        }
      };

      const openJob = async (target) => {
        if (!latest || !latest.result) return;
        setOpenBusy(target);
        setNotice(null);
        try {
          await requestJson('reveal', { id: latest.id, target });
        } catch (error) {
          setNotice(error);
        } finally {
          setOpenBusy(null);
        }
      };

      const head = h(
        'header',
        { className: 'dsh-bili-audio-head' },
        h('h2', { className: 'dsh-bili-audio-title' }, t('title')),
        h('p', { className: 'dsh-bili-audio-sub' }, t('subtitle')),
      );

      if (!host || !hydrated) {
        return h(
          'div',
          { className: 'dsh-bili-audio-page' },
          h('style', null, CSS),
          h(
            'div',
            { className: 'dsh-bili-audio-shell' },
            head,
            connectionError
              ? h(ErrorBlock, { t, error: connectionError })
              : h(
                  'div',
                  {
                    className: 'dsh-bili-audio-card',
                    role: 'status',
                    'aria-busy': true,
                  },
                  h(
                    'div',
                    { className: 'dsh-bili-audio-loading' },
                    h('span', { className: 'dsh-bili-audio-spinner', 'aria-hidden': true }),
                    h('span', null, t('loading')),
                  ),
                ),
          ),
        );
      }

      const metadataParts = [];
      if (probe && probe.uploader) metadataParts.push(String(probe.uploader));
      const probeDuration = formatDuration(probe?.duration);
      if (probeDuration) metadataParts.push(probeDuration);

      const formatOptions = site.formats.map((value) =>
        h(
          'option',
          { key: value, value },
          FORMAT_KEYS[value] ? t(FORMAT_KEYS[value]) : value,
        ),
      );
      const accountOptions = site.accounts.map((value) =>
        h(
          'option',
          { key: value, value },
          ACCOUNT_KEYS[value] ? t(ACCOUNT_KEYS[value]) : value,
        ),
      );

      const probeLine = probing
        ? h(
            'div',
            { className: 'dsh-bili-audio-runtime' },
            h('span', { className: 'dsh-bili-audio-spinner', 'aria-hidden': true }),
            h('span', null, setupText || t('parsing')),
          )
        : null;

      const form = h(
        'section',
        { className: 'dsh-bili-audio-card' },
        h(
          'div',
          { className: 'dsh-bili-audio-field' },
          h(
            'label',
            { className: 'dsh-bili-audio-fieldLabel', htmlFor: 'dsh-bili-audio-url' },
            t('linkLabel'),
          ),
          h(
            'div',
            { className: 'dsh-bili-audio-row' },
            h('input', {
              id: 'dsh-bili-audio-url',
              className: 'dsh-bili-audio-input',
              type: 'text',
              value: input,
              placeholder: t('linkPlaceholder'),
              autoComplete: 'off',
              spellCheck: false,
              disabled: formBusy,
              onChange: onInputChange,
              onKeyDown: (event) => {
                if (event.nativeEvent?.isComposing) return;
                if (event.key === 'Enter') {
                  event.preventDefault();
                  inspectInput();
                }
              },
            }),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-bili-audio-btn',
                onClick: inspectInput,
                'aria-disabled': formBusy,
              },
              probing ? t('parsing') : t('parse'),
            ),
          ),
          h('p', { className: 'dsh-bili-audio-hint' }, t('linkHint')),
          probeLine,
          probe
            ? h(
                'div',
                { className: 'dsh-bili-audio-preview' },
                h('div', { className: 'dsh-bili-audio-eyebrow' }, t('probeTitle')),
                h(
                  'p',
                  { className: 'dsh-bili-audio-previewTitle' },
                  probe.title || t('jobUntitled'),
                ),
                metadataParts.length
                  ? h('p', { className: 'dsh-bili-audio-previewMeta' }, metadataParts.join(' · '))
                  : null,
              )
            : null,
          probeError ? h(ErrorBlock, { t, error: probeError }) : null,
        ),
        h(
          'div',
          { className: 'dsh-bili-audio-grid' },
          h(
            'div',
            { className: 'dsh-bili-audio-field' },
            h(
              'label',
              { className: 'dsh-bili-audio-fieldLabel', htmlFor: 'dsh-bili-audio-format' },
              t('formatLabel'),
            ),
            h(
              'select',
              {
                id: 'dsh-bili-audio-format',
                className: 'dsh-bili-audio-select',
                value: format,
                disabled: formBusy,
                onChange: (event) => {
                  const value = event.target.value;
                  setFormat(value);
                  writePrefs({ format: value });
                },
              },
              formatOptions,
            ),
          ),
          h(
            'div',
            { className: 'dsh-bili-audio-field' },
            h(
              'label',
              { className: 'dsh-bili-audio-fieldLabel', htmlFor: 'dsh-bili-audio-account' },
              t('accountLabel'),
            ),
            h(
              'select',
              {
                id: 'dsh-bili-audio-account',
                className: 'dsh-bili-audio-select',
                value: account,
                disabled: formBusy,
                onChange: (event) => {
                  const value = event.target.value;
                  setAccount(value);
                  writePrefs({ account: value });
                },
              },
              accountOptions,
            ),
            isBrowserAccount ? h('p', { className: 'dsh-bili-audio-hint' }, t('browserCookieHint')) : null,
          ),
        ),
        account === 'cookies'
          ? h(
              'div',
              { className: 'dsh-bili-audio-field' },
              h(
                'label',
                { className: 'dsh-bili-audio-fieldLabel', htmlFor: 'dsh-bili-audio-cookie-file' },
                t('cookieLabel'),
              ),
              h('input', {
                id: 'dsh-bili-audio-cookie-file',
                className: 'dsh-bili-audio-input',
                type: 'text',
                value: cookieFile,
                placeholder: t('cookiePlaceholder'),
                autoComplete: 'off',
                spellCheck: false,
                disabled: formBusy,
                onChange: (event) => {
                  const value = event.target.value;
                  setCookieFile(value);
                  writePrefs({ cookieFile: value });
                },
              }),
              h('p', { className: 'dsh-bili-audio-hint' }, t('cookieHint')),
            )
          : null,
        h(
          'div',
          { className: 'dsh-bili-audio-field' },
          h(
            'label',
            { className: 'dsh-bili-audio-fieldLabel', htmlFor: 'dsh-bili-audio-output-dir' },
            t('saveToLabel'),
          ),
          h('input', {
            id: 'dsh-bili-audio-output-dir',
            className: 'dsh-bili-audio-input',
            type: 'text',
            value: outputDir,
            placeholder: t('saveToPlaceholder'),
            autoComplete: 'off',
            spellCheck: false,
            disabled: formBusy,
            onChange: (event) => {
              const value = event.target.value;
              setOutputDir(value);
              writePrefs({ outputDir: value });
            },
          }),
        ),
        h(
          'label',
          { className: 'dsh-bili-audio-check' },
          h('input', {
            type: 'checkbox',
            checked: skipExisting,
            disabled: formBusy,
            onChange: (event) => {
              const value = event.target.checked;
              setSkipExisting(value);
              writePrefs({ skipExisting: value });
            },
          }),
          h('span', null, t('skipExisting')),
        ),
        h(
          'div',
          { className: 'dsh-bili-audio-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'dsh-bili-audio-btn dsh-bili-audio-btnPrimary',
              onClick: startDownload,
              'aria-disabled': formBusy,
            },
            starting ? t('starting') : t('download'),
          ),
        ),
        showIdleHint ? h('p', { className: 'dsh-bili-audio-hint' }, t('runtimeIdle')) : null,
        h('p', { className: 'dsh-bili-audio-footerNote' }, t('policyNote')),
      );

      const runtimeError =
        runtime?.error && !probeError && !notice && !(latest && latest.error)
          ? h(ErrorBlock, { t, error: runtime.error })
          : null;

      return h(
        'div',
        { className: 'dsh-bili-audio-page' },
        h('style', null, CSS),
        h(
          'div',
          { className: 'dsh-bili-audio-shell' },
          head,
          connectionError ? h(ErrorBlock, { t, error: connectionError }) : null,
          form,
          notice ? h(ErrorBlock, { t, error: notice }) : null,
          runtimeError,
          latest
            ? h(JobCard, {
                t,
                job: latest,
                runtime,
                isActive: Boolean(active) && latest.id === active.id,
                openBusy,
                onCancel: cancelJob,
                onOpen: openJob,
              })
            : null,
        ),
      );
    }

    const CSS = `
.dsh-bili-audio-page{box-sizing:border-box;height:100%;min-height:0;overflow:auto;padding-top:calc(28px + var(--dsh-frame-top-clearance,0px));background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);}
.dsh-bili-audio-page *{box-sizing:border-box;}
.dsh-bili-audio-shell{display:flex;flex-direction:column;gap:16px;padding:0 max(max(16px,min(4vw,48px)),50% - 480px) 40px;}
.dsh-bili-audio-head{display:flex;flex-direction:column;gap:4px;}
.dsh-bili-audio-title{margin:0;font-size:18px;line-height:26px;font-weight:600;letter-spacing:-.01em;}
.dsh-bili-audio-sub{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-card{display:flex;flex-direction:column;gap:14px;min-width:0;padding:18px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);}
.dsh-bili-audio-field{display:flex;flex-direction:column;gap:6px;min-width:0;}
.dsh-bili-audio-fieldLabel{font-size:12px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary);}
.dsh-bili-audio-row{display:flex;gap:8px;align-items:stretch;min-width:0;}
.dsh-bili-audio-row>.dsh-bili-audio-btn{flex:none;}
.dsh-bili-audio-input,.dsh-bili-audio-select{width:100%;min-width:0;height:36px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;outline:none;}
.dsh-bili-audio-input:hover,.dsh-bili-audio-select:hover{border-color:var(--dsw-alias-border-l2);}
.dsh-bili-audio-input:focus-visible,.dsh-bili-audio-select:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;}
.dsh-bili-audio-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.75;}
.dsh-bili-audio-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:36px;padding:0 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;font-weight:500;line-height:22px;white-space:nowrap;cursor:pointer;}
.dsh-bili-audio-btn:hover:not([aria-disabled="true"]):not(:disabled){border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);}
.dsh-bili-audio-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
.dsh-bili-audio-btn:disabled,.dsh-bili-audio-btn[aria-disabled="true"]{opacity:.5;cursor:not-allowed;}
.dsh-bili-audio-btnPrimary{border-color:transparent;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-weight:600;}
.dsh-bili-audio-btnPrimary:hover:not([aria-disabled="true"]):not(:disabled){border-color:transparent;background:var(--dsw-alias-button-primary-hover);}
.dsh-bili-audio-btnSmall{min-height:28px;padding:0 10px;border-radius:var(--dsw-radius-sm,8px);font-size:12px;line-height:18px;}
.dsh-bili-audio-hint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}
.dsh-bili-audio-check{display:flex;align-items:center;gap:8px;width:fit-content;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);cursor:pointer;user-select:none;}
.dsh-bili-audio-check input{width:16px;height:16px;margin:0;accent-color:var(--dsw-alias-brand-primary);cursor:pointer;}
.dsh-bili-audio-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}
.dsh-bili-audio-preview{display:flex;flex-direction:column;gap:4px;padding:2px 0 2px 10px;border-left:2px solid var(--dsw-alias-brand-primary);}
.dsh-bili-audio-previewTitle{margin:0;font-size:13px;line-height:19px;font-weight:600;word-break:break-word;}
.dsh-bili-audio-previewMeta{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-eyebrow{font-size:11px;line-height:16px;font-weight:600;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-jobHead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;min-width:0;}
.dsh-bili-audio-jobTitleWrap{display:flex;flex:1;flex-direction:column;gap:2px;min-width:0;}
.dsh-bili-audio-jobTitle{margin:0;font-size:14px;line-height:20px;font-weight:600;word-break:break-word;}
.dsh-bili-audio-jobMeta{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-jobSide{display:flex;flex:none;flex-direction:column;align-items:flex-end;gap:8px;}
.dsh-bili-audio-status{font-size:12px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-secondary);white-space:nowrap;}
.dsh-bili-audio-statusActive{color:var(--dsw-alias-brand-primary);}
.dsh-bili-audio-statusSuccess{color:var(--dsw-alias-state-success-primary);}
.dsh-bili-audio-statusError{color:var(--dsw-alias-state-error-primary);}
.dsh-bili-audio-progress{position:relative;height:8px;overflow:hidden;border-radius:999px;background:var(--dsw-alias-bg-layer-2);}
.dsh-bili-audio-progressBar{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary);transition:width .25s ease;}
.dsh-bili-audio-progressIndeterminate .dsh-bili-audio-progressBar{width:35%;min-width:80px;animation:dshBiliAudioSlide 1.25s ease-in-out infinite;}
.dsh-bili-audio-progressLine{display:flex;justify-content:space-between;gap:12px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-result{display:flex;flex-direction:column;gap:8px;min-width:0;}
.dsh-bili-audio-fileName{margin:0;font-size:13px;line-height:19px;font-weight:600;word-break:break-word;}
.dsh-bili-audio-fileMeta{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-path{margin:0;font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;font-size:11px;line-height:17px;color:var(--dsw-alias-label-secondary);word-break:break-all;}
.dsh-bili-audio-notice{display:flex;flex-direction:column;gap:6px;min-width:0;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2);font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);}
.dsh-bili-audio-noticeError{border-color:var(--dsw-alias-state-error-primary);}
.dsh-bili-audio-details{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-details summary{cursor:pointer;user-select:none;}
.dsh-bili-audio-details pre{max-height:160px;margin:8px 0 0;overflow:auto;padding:10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;font-size:11px;line-height:17px;}
.dsh-bili-audio-runtime{display:flex;align-items:center;gap:8px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-loading{display:flex;align-items:center;gap:8px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
.dsh-bili-audio-spinner{flex:none;width:12px;height:12px;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);border-radius:50%;animation:dshBiliAudioSpin .8s linear infinite;}
.dsh-bili-audio-footerNote{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
@keyframes dshBiliAudioSpin{to{transform:rotate(360deg);}}
@keyframes dshBiliAudioSlide{0%{margin-left:-35%;}100%{margin-left:100%;}}
@media (max-width:720px){
  .dsh-bili-audio-grid{grid-template-columns:1fr;}
  .dsh-bili-audio-row{align-items:stretch;flex-direction:column;}
  .dsh-bili-audio-row>.dsh-bili-audio-btn{width:100%;}
}
@media (pointer:coarse){
  .dsh-bili-audio-input,.dsh-bili-audio-select{font-size:16px;}
}
@media (prefers-reduced-motion:reduce){
  .dsh-bili-audio-spinner{animation:none;}
  .dsh-bili-audio-progressBar{transition:none;}
  .dsh-bili-audio-progressIndeterminate .dsh-bili-audio-progressBar{animation:none;width:100%;opacity:.5;}
}
`;

    function apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, { zh, en }),
        'dsh-bili-audio: dictionaries',
      );
      const t = ctx.locale.bind(NS);

      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: NS,
            order: 30,
            label: () => t('nav'),
          },
          SidebarIcon,
        ),
      );

      ctx.slots.inject('main', () =>
        ctx.slots.register(
          { name: 'main', key: NS },
          () => h(BiliAudioPage, { t }),
        ),
      );
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
