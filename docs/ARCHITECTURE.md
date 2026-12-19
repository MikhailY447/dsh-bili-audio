# 架构说明

这个插件的目标是把“下载能力”和“B 站”分开。以后加站点时，不需要改下载引擎。

## 谁不知道 B 站

以下文件不包含 B 站域名、BV 号、av 号解释或 B 站请求头：

- `python/ytdlp_engine.py`
- `python/worker.py`
- `lib/engine.js`
- `lib/jobs.js`
- `lib/runtime.js`
- `lib/routes.js`
- `client.js`

它们只处理这些通用概念：

- 一个已经准备好的 URL；
- 可选的 HTTP 请求头；
- 音频/视频格式；
- cookies 或浏览器登录态；
- 输出目录、命名、进度、取消、结果和错误。

## 谁认识 B 站

`lib/sites/bilibili.js` 是当前的站点配置。它只做三件事：

1. 从用户输入中找出 B 站链接、BV 号或 av 号；
2. 拒绝非 B 站链接；
3. 提供 B 站请求需要的 `Referer` 和可选账号列表。

如果以后要支持所有网站，新增一个 `lib/sites/generic.js`：

```js
export const genericSite = {
  id: 'generic',
  defaultOutputDirName: 'DSH-media',
  formats: ['m4a', 'mp3', 'opus', 'wav', 'mp4'],
  accounts: ['none', 'edge', 'chrome', 'firefox', 'cookies'],
  plan(input) {
    const value = String(input ?? '').trim();
    if (!/^https?:\/\//i.test(value)) {
      // 返回一个带 code: 'bad-input' 的错误
    }
    return { url: value, httpHeaders: {} };
  },
};
```

然后：

1. 在 `lib/sites/index.js` 注册这个配置；
2. 把插件入口或配置指向 `generic`；
3. 更新 `locale/*.json` 和 `client.js` 中面向用户的站点文案。

下载引擎、任务队列、取消逻辑和输出路径处理都不需要改。

## 站点配置能控制什么

当前接口刻意保持很小：

```js
{
  id: string,
  defaultOutputDirName?: string,
  formats: string[],
  accounts: string[],
  plan(input) => { url: string, httpHeaders?: Record<string, string> }
}
```

这样既能完成 B 站需要的 URL 归一化和 Referer，也不会把下载器绑在某一个站点。

如果以后某个站点需要特殊能力，例如播放列表、登录后的额外请求头或不同格式选择，优先在“站点配置”和“输入参数”里补，不要往 `ytdlp_engine.py` 里加 `if (site === ...)`。

## 和 bili-audio 源码的关系

通用引擎改编自 bili-audio 0.8.0 的 `bili_audio/core.py`，但删掉了 B 站专属的 URL 归一化、固定 Referer 和中文 B 站错误提示。B 站特有的部分搬到站点配置，错误提示搬到界面语言文件。
