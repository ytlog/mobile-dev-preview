# 插件发版

项目的开发起始版本为 `0.1.0`。版本以 `package.json` 为准，更新版本时同步检查 `package-lock.json`、[变更记录](../CHANGELOG.md)和中英文 README 中的示例包名。

## 生成候选安装包

```sh
npm ci
npm run release:pack
```

这条命令运行测试、构建客户端，并检查安装包是否包含 Host、客户端、DSH 配置、图标和双语详情。输出位于 `dist/release/`，包含 `dsh-mobile-dev-preview-0.1.0.tgz` 和对应的 SHA-256 文件。GitHub Actions 的 **Build plugin package** 工作流也会生成相同种类的产物，供有仓库访问权限的人下载。

用匹配版本的 Harness 在测试 profile 中安装候选包。下方的 `web` 适用于本地 Web 界面。

```sh
dsh plugin --profile web add "/absolute/path/to/dist/release/dsh-mobile-dev-preview-0.1.0.tgz"
```

桌面验收时，在测试环境的「插件」页面安装同一产物。确认插件卡片能显示图标和当前语言的介绍，再检查设备连接、预览操作以及标注和草稿的双向删除。原生设备的兼容性以真机验收为准。

## 对外发布时

GitHub Release 可以先建草稿，选择发版提交，使用与 `package.json` 对应的标签（例如 `v0.1.0`），并附上验收通过的 `.tgz` 和 `.sha256`。如果采用 npm 分发，维护者可以直接发布同一份候选包。

```sh
npm publish "./dist/release/dsh-mobile-dev-preview-0.1.0.tgz"
```

公开前由维护者决定源代码的公开范围和许可。选择开源许可时，将许可文本放入 `LICENSE`，并在 `package.json` 的 `license` 字段声明。

社区市场使用独立审核。准备投稿时，将仓库标记为 `dsh-plugin`，再向 Awesome DSH Plugin 提交 `data/plugins/ytlog__mobile-dev-preview.yml`，分类填写 `ui`。使用 GitHub Release 分发时，可用条目的 `tarball` 字段指向固定标签下的 `.tgz` 附件。市场截图在仓库根目录的 `screenshots.json` 声明，展示 Android 和 iOS 的屏幕标注。 [社区投稿说明](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)

需要在 DSH 原生「发现」中提供团队目录时，使用项目的可安装版本生成格式为 `1` 的索引，再通过「插件 → 发现 → 添加索引源」接入。 [DSH 插件索引文档](https://deepseek-harness.github.io/deepseek-harness/guide/plugin-market)
