# 发布到 DSH 插件市场

`dsh-market` 本身不接收条目。它读取的是精选列表
[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)。
收录要求和校验规则以该仓库的
[contributing.md](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)
为准。

## 上架前检查

- [ ] 仓库公开，`package.json` 中有 `dsh.bundle`（本仓库已有）。
- [ ] 仓库仓库创建满 1 天。
- [ ] 给 GitHub 仓库加上 `dsh-plugin` topic。
- [ ] 描述与实际功能一致，不用“最强”“最好”这类营销词。
- [ ] 仓库里有真实可运行的代码。
- [ ] 市场卡片图标使用 GitHub 托管的位图：`assets/icon.png`。

## 条目模板

在 `awesome-dsh-plugin` 仓库里新增一个文件，路径为
`data/plugins/<owner>__dsh-bili-audio.yml`。把 `<owner>` 换成实际 GitHub 用户名：

```yaml
url: https://github.com/<owner>/dsh-bili-audio
name: <owner>/dsh-bili-audio
category: tools
description:
  en: Extracts audio or the whole video from Bilibili links locally through a DSH sidebar page.
  zh: 在 DSH 侧栏页面中把 B 站视频的音轨或整段视频保存到本机。
icon: https://raw.githubusercontent.com/<owner>/dsh-bili-audio/main/assets/icon.png
```

提交 PR 时只新增这一个文件，不要手动改生成的 README。

## npm 发布（可选）

不发布 npm 也可以被收录。如果要发布：

1. 把 `package.json` 的 `private` 改为 `false`；
2. 确认 npm 包名 `dsh-bili-audio` 可用，或改成一个自己的作用域包名；
3. 补上 `repository` 字段，指向这个 GitHub 仓库；
4. 在干净 profile 里验证从 npm 安装和启用。

官方 `@deepseek-ai/*` 包若要声明为依赖，应放在 `peerDependencies` 并注意预发布版本范围。本项目目前没有这些依赖。

## 截图（可选）

插件市场支持在仓库根放 `screenshots.json`，最多 8 张图片。等页面上有真实截图后，再添加：

```json
[
  "assets/screenshot-1.png"
]
```

不要使用占位图或从别的插件借来的截图。
