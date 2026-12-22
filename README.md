# dsh-bili-audio

在 DeepSeek Harness 的左侧栏里把 B 站视频的声音或整段视频保存到本机，也可以播放本机的音频和视频。音视频只在本机处理。

![插件图标](assets/icon.png)

## 安装

在 DSH 中打开 **插件 → 添加插件**，选择本地目录 `D:\DSH\dsh-bili-audio`，或使用 GitHub 源：

```text
github:MikhailY447/dsh-bili-audio
```

## 使用

1. 从左侧栏打开 **B站音视频**。
2. 粘贴 B 站链接、BV/av 号或分享文案。
3. 选择格式（m4a、mp3、opus、wav、mp4）、账号和保存目录。默认保存到 `~/Downloads/DSH-B站音视频`。
4. 点 **下载**。

账号可用浏览器登录态（Edge / Chrome / Firefox）或 `cookies.txt`。只保存你本来就有权观看的内容。

页面顶部切到 **本地播放**，可以点击选择或直接拖入本机的音频、视频文件；文件只在本机播放，不会上传。

## 运行环境

需要本机有 Python 3.10 或更高版本。首次解析或下载时，会在 `$DSH_HOME/dsh-bili-audio/venv` 创建独立的虚拟环境，并安装 `yt-dlp` 和 `imageio-ffmpeg`。不会改动系统 Python。

已有可用 Python 时：

```text
BILI_AUDIO_PYTHON=C:\path\to\python.exe
```

PyPI 较慢时：

```text
PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
```

## 限制

- 同时只运行一个下载任务；退出 DSH、重载插件或取消下载会中断任务。
- 不做播放列表批量下载，也不绕过登录、付费或地区限制。

## 许可

MIT。部分下载逻辑和文案改编自 [bili-audio](https://github.com/MikhailY447/bili-audio)，详见 [NOTICE.md](NOTICE.md) 和 [LICENSE-bili-audio](LICENSE-bili-audio)。

## 支持作者

这个插件免费、开源、无广告。如果它帮你省了点时间，可以自愿请作者喝杯咖啡，金额随意，赞助与否都不影响任何功能。

| 微信 | 支付宝 |
|---|---|
| <img src="assets/wechat-pay.jpg" width="260" alt="微信收款二维码" /> | <img src="assets/alipay-pay.jpg" width="260" alt="支付宝收款二维码" /> |
| 微信「扫一扫」 | 支付宝「扫一扫」 |

看不到图可以点这里：[微信收款码](assets/wechat-pay.jpg) · [支付宝收款码](assets/alipay-pay.jpg)

> 赞助不会增加额外功能，不赞助也不会减少功能。
