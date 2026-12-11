# 插件发版

首个测试版为 `0.1.0-alpha.1`。版本以 `package.json` 为准，更新时同步修改 `package-lock.json` 和[变更记录](../CHANGELOG.md)。

## 生成候选安装包

```sh
npm ci
npm run release:pack
```

这条命令运行测试、构建客户端，并检查安装包是否包含 Host、客户端、DSH 配置、图标和双语详情。输出位于 `dist/release/`，包含 `.tgz` 和对应的 SHA-256 文件。有仓库访问权限的用户也可以下载工作流生成的产物。 [Build plugin package 工作流](https://github.com/ytlog/mobile-dev-preview/actions/workflows/package.yml)

用匹配版本的 Harness 在测试 profile 中安装候选包。下方的 `web` 适用于本地 Web 界面。

```sh
dsh plugin --profile web add "/absolute/path/to/dist/release/dsh-mobile-dev-preview-0.1.0-alpha.1.tgz"
```

桌面验收时，在测试环境的「插件」页面安装同一产物。确认插件卡片能显示图标和当前语言的介绍，再检查设备连接、预览操作以及标注和草稿的双向删除。原生设备的兼容性以真机验收为准。

## 发布到 GitHub Releases

用对应的 Git 标签创建预发布，将验收通过的 `.tgz` 和配套的 `.sha256` 一起上传到 Assets。发布后验证两个附件可下载，并更新中英文 README 的下载链接。 [Alpha 发布页](https://github.com/ytlog/mobile-dev-preview/releases/tag/v0.1.0-alpha.1)

## 发布到 npm

用已开启双重验证的维护者账号登录，确认账号后把验收通过的安装包发布到 `alpha` 标签。按 npm 的提示完成发布授权。

```sh
npm login
npm whoami
npm publish ./dist/release/dsh-mobile-dev-preview-0.1.0-alpha.1.tgz --tag alpha --access public
npm view dsh-mobile-dev-preview dist-tags --json
```

验收时确认 `alpha` 指向本次版本，再运行 `npm pack dsh-mobile-dev-preview@alpha` 下载发布包。稳定版使用 `latest` 标签。 [npm 分发标签文档](https://docs.npmjs.com/adding-dist-tags-to-packages/)

## 插件市场

社区市场使用独立审核。准备投稿时，将仓库标记为 `dsh-plugin`，再向 Awesome DSH Plugin 提交 `data/plugins/ytlog__mobile-dev-preview.yml`，分类填写 `ui`。使用 GitHub Release 分发时，可用条目的 `tarball` 字段指向固定标签下的 `.tgz` 附件。市场截图在仓库根目录的 `screenshots.json` 声明，展示 Android 和 iOS 的屏幕标注。 [社区投稿说明](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)

需要在 DSH 原生「发现」中提供团队目录时，使用项目的可安装版本生成格式为 `1` 的索引，再通过「插件 → 发现 → 添加索引源」接入。 [DSH 插件索引文档](https://deepseek-harness.github.io/deepseek-harness/guide/plugin-market)
