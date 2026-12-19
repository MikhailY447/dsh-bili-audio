# dsh-bili-audio

在 DeepSeek Harness (DSH) 的左侧栏里把 B 站视频的声音或整段视频保存到本机。

![插件图标](assets/icon.png)

GitHub 仓库：<https://github.com/MikhailY447/dsh-bili-audio>

## 功能

- 粘贴视频链接、BV 号、av 号，或者直接粘贴带链接的分享文案。
- 解析标题、作者和时长后再下载。
- 支持 `m4a`（原始音质）、`mp3`、`opus`、`wav` 和 `mp4`（整段视频）。
- 保存目录可改，默认是 `~/Downloads/DSH-B站音视频`。
- 可使用浏览器登录态（Edge / Chrome / Firefox）或 `cookies.txt`。
- 下载进度显示在侧栏页面；切换页面后下载继续，回来后仍能看到状态。
- 完成后可直接打开文件或打开所在文件夹。
- 已下载过的文件可以选择跳过。

## 安装

在 DSH 中打开 **插件 → 添加插件**，选择这个本地目录：

```text
D:\DSH\dsh-bili-audio
```

也可以使用 GitHub 源安装（在插件页的“添加插件”或等效安装入口使用）：

```text
github:MikhailY447/dsh-bili-audio
```

插件会出现在左侧栏，名称为 **B站音视频**。

## 使用

1. 从左侧栏打开 **B站音视频**。
2. 粘贴 B 站链接或分享文案。
3. 按需选择格式、账号和保存目录。
4. 点 **下载**。

只保存你本来就有权观看的内容。插件不绕过付费、会员或地区限制。

## 本地运行环境

插件需要本机有 Python 3.10 或更高版本。第一次解析或下载时，会自动做这些事：

1. 在 `$DSH_HOME/dsh-bili-audio/venv` 创建一个独立的 Python 虚拟环境；
2. 用 pip 安装 `yt-dlp` 和 `imageio-ffmpeg`（ffmpeg 由后者自带）；
3. 之后都复用这个虚拟环境。

不会改动系统 Python，也不会在 npm 安装阶段执行构建脚本。

如果已有可用的 Python，且其中已经装好 `yt-dlp` 和 `imageio-ffmpeg`，可以设置环境变量：

```text
BILI_AUDIO_PYTHON=C:\path\to\python.exe
```

如果 PyPI 较慢，可以用标准的 pip 环境变量指定镜像，例如：

```text
PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
```

## 本地处理与隐私

- 音视频由本机的 yt-dlp 从 B 站直接下载到本机，ffmpeg 也在本机转换或合并。
- 插件没有第三方处理服务器，也不会上传媒体文件。
- 插件不保存密码或 cookie 内容。选择浏览器登录态时，由 yt-dlp 在本机读取对应浏览器的 cookie；选择 `cookies.txt` 时只保存路径。
- 唯一的额外网络请求是首次使用时从 Python 包源下载 yt-dlp 和 ffmpeg。

## 结构

下载层不绑定 B 站。它被分成几层：

| 层 | 文件 | 负责什么 |
|---|---|---|
| 通用下载引擎 | `python/ytdlp_engine.py` | 调用 yt-dlp，处理格式、音轨提取、视频合并、错误分类；不知道 BV 号或 B 站域名 |
| Worker 协议 | `python/worker.py` | 用 JSON Lines 把进度、结果和错误交给 Host |
| 通用任务管理 | `lib/jobs.js` | 排队、取消、进度、输出文件、状态快照 |
| 站点配置 | `lib/sites/bilibili.js` | 只处理 B 站链接形态、分享文案、Referer、可选账号 |
| Host 路由 | `index.js`, `lib/routes.js` | 给页面提供本地 JSON 接口，并转交任务 |
| 页面 | `client.js` | 侧栏入口和 React 页面，不包含 B 站解析规则 |

以后扩展成全网站时，需要新增一个站点配置、接入入口、更新界面文案，下载引擎和任务管理不需要重写。具体步骤见 [架构说明](docs/ARCHITECTURE.md)。

## 已有限制

- 同时只运行一个下载任务。
- 退出 DSH、重载插件或取消任务都会中断当前下载；可能留下 `.part` 或缓存文件。
- 不做播放列表批量下载，也不绕过登录、付费或地区限制。
- 最近任务只保存在当前 Host 进程内存中，DSH 重启后清空。

## 开发与检查

```bash
node --check index.js
node --check client.js
node --test tests/*.test.mjs
```

真实下载测试需要能访问 B 站。发布到插件市场的说明见 [docs/MARKET.md](docs/MARKET.md)。

## 许可

MIT。部分下载逻辑、错误分类和文案改编自 [bili-audio](https://github.com/MikhailY447/bili-audio)，详见 [NOTICE.md](NOTICE.md)。
