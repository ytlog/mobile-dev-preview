# 移动设备预览（Mobile Dev Preview）

[English](README.md) · 简体中文

**在 DeepSeek Harness 会话旁实时看手机、标界面、发截图。**  
移动设备预览会在 DeepSeek Harness 右侧栏直接展示 Android 手机/模拟器、iPhone 或 iOS 模拟器的画面。看到界面问题时，只需随手框选或点击控件、写下修改意见，就能把带编号的标注截图和文字引用一键加入对话草稿。

从此告别「手机截图 → 传到电脑 → 费劲描述“右下角那个按钮”」的繁琐流程。

![DeepSeek Harness 右侧栏的 Android 屏幕标注效果，以及对话草稿中同步关联的编号截图与备注引用](assets/screenshots/android-annotation-light.png)

## 核心功能

- **所见即所得的屏幕标注** —— 冻结当前画面后，在 Android 上可直接点击吸附 UI 控件（自动附带控件类型和资源 ID），也支持手动拉框或打点标记。右侧栏标注、草稿文字引用与编号截图三方双向同步，删掉任意一项，其余两项会自动清理。
- **实时预览与直接操控** —— 在右侧栏随时切换多台已连接设备。对于受支持的 Android 和 iPhone 连接，可直接在电脑上点击、滑动、粘贴文本，并使用返回、主屏、音量、静音、电源、锁屏等硬件快捷键。
- **截图、录屏与文件获取** —— 通过 **采集** 菜单随时保存高清 PNG 截图或录制最长 5 分钟的设备视频；还支持直接浏览并下载设备文件（单文件最大 32 MiB），Android 端更可一键唤起相机拍照，再从 **采集 → 设备文件** 取回照片。
- **本地优先，隐私可控** —— 实时画面流仅在本机运行，不会自动上传；只有当你明确点击「加入草稿」时，选中的截图才会作为附件进入会话。

## 支持的设备与能力

| 设备与系统 | 预览与操作 | 屏幕标注 | 采集与文件 |
| --- | --- | --- | --- |
| **Android 真机 / 模拟器**（macOS / Windows） | 基于 scrcpy 的实时画面；支持点按、滑动、文本粘贴与硬件快捷键 | 控件自动吸附、手动框选、打点 | PNG 截图、视频流录屏、唤起相机、浏览共享存储 |
| **iOS 模拟器**（macOS） | 定时截图刷新画面（在 Simulator 窗口内操作 App） | 手动框选、打点 | PNG 截图、定时帧录屏、浏览模拟器媒体目录 |
| **iPhone 真机，iOS 27+**（USB，macOS / Windows） | 基于 CoreDevice 的 HEVC 实时画面；支持点按、滑动、实体键盘及部分快捷键 | 手动框选、打点 | PNG 截图、视频流录屏、浏览 USB 媒体目录 |

> [!NOTE]
> 如果你使用的是旧版 iPhone、需要 H.264 兼容解码，或希望接入已有的 WebDriverAgent 会话，请参阅[设备配置与备用连接方式](docs/advanced.zh-CN.md#设备配置)。

## 快速开始

> **版本要求：** DeepSeek Harness `0.2.3-alpha.4` 或兼容的较新 `0.2.x` 版本。

### 1. 安装插件

先通过以下任一方式获取 `.tgz` 安装包：

- **方式一：直接下载预构建包（推荐）** —— 打开一次构建成功的 [Build plugin package 工作流](https://github.com/ytlog/mobile-dev-preview/actions/workflows/package.yml)，下载并解压 `mobile-dev-preview` 产物，取出其中的 `dsh-mobile-dev-preview-0.1.0.tgz`。
- **方式二：从源码自行打包** —— 需要安装 Node.js `24.9+`，打包结果会输出到 `dist/release/` 目录。

  ```sh
  git clone https://github.com/ytlog/mobile-dev-preview.git
  cd mobile-dev-preview
  npm ci
  npm run release:pack
  ```

然后在 DeepSeek Harness 中加载安装包：

1. 打开 **插件 → 添加插件**。
2. 若出现安装方式选择，点击 **安装第三方插件**。
3. 输入 `dsh-mobile-dev-preview-0.1.0.tgz` 的绝对路径，按提示重启 Harness 即可生效。

习惯用终端安装？请查看[命令行安装说明](docs/advanced.zh-CN.md#命令行安装)。

### 2. 配置环境并连接设备

从会话标题栏或输入框工具栏点击 **设备预览** 打开右侧栏，再点击预览工具栏中的 **环境配置**。插件会自动检测所需依赖，优先复用本机已有的兼容工具，并为缺失项提供一键安装入口。

| 设备类型 | 首次配置步骤 |
| --- | --- |
| **Android（macOS / Windows）** | 启动 Android 模拟器，或用数据线连接已解锁的手机（需开启 **USB 调试** 并在手机上点击允许授权）。在 **环境配置 → Android** 中补装缺失的 Platform-Tools 和 scrcpy 服务端。 |
| **iOS 模拟器（macOS）** | 在 Xcode 中安装 iOS 模拟器运行时并启动一台模拟器，随后回到 Harness 刷新设备列表即可。 |
| **iPhone 真机，iOS 27+（macOS / Windows）** | 用 USB 连接手机，解锁后点击 **信任此电脑** 并开启 **开发者模式**。先在 **环境配置 → iPhone** 中安装所需工具，再运行面板提示的开发者镜像挂载命令。 |

在列表中选中设备，点击 **连接手机** 即可开始预览。若设备未识别或需要安装 Windows 驱动，请查看[设备配置与排查](docs/advanced.zh-CN.md#设备配置)。

### 3. 发送你的第一条屏幕标注

1. 在手机上切到想讨论的页面，点击预览栏中的 **标注** 冻结当前画面。
2. **选中问题区域**：按住鼠标拖动框选；在 Android 上，等布局加载完成后也可直接悬停并点击吸附到具体控件。
3. **写下修改意见**：在弹出的浮窗中输入说明，点击 **加入草稿**。

确认对话输入框中已出现带编号的 PNG 截图和备注引用后，选择支持图片理解的模型发送即可。

## 演示视频

### 屏幕标注与草稿联动

演示在 Android 上自动吸附控件、在 iOS 模拟器上手动框选，将备注和编号截图加入草稿，以及删除任意一侧时的同步移除效果。

https://github.com/user-attachments/assets/c780dcae-7262-40bb-9717-3f7e3f84a2ef

[下载演示视频（MP4）](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/annotations.mp4?raw=true)

### 实时预览与硬件快捷键

演示在右侧栏中直接点按操作 Android 画面，并调用返回、静音、电源等硬件快捷键。

https://github.com/user-attachments/assets/ac023b9c-23ae-4373-a737-81b7d1b1cadc

[下载演示视频（MP4）](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/device-controls.mp4?raw=true)

### 截图、录屏与设备文件获取

演示保存截图、录制屏幕，以及拍照后通过 **采集 → 设备文件** 下载照片到电脑的完整流程。

https://github.com/user-attachments/assets/659df53e-99bf-4205-b9eb-faea0dd6713a

[下载演示视频（MP4）](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/capture-and-files.mp4?raw=true)

## 更多文档

- **[高级用法与排查](docs/advanced.zh-CN.md)** —— 包含[标注进阶操作](docs/advanced.zh-CN.md#标注操作)、[完整设备快捷键列表](docs/advanced.zh-CN.md#设备快捷键)、[采集与文件传输说明](docs/advanced.zh-CN.md#采集与文件)、环境变量手动配置及 iPhone 备用连接方案。
- **[打包与发版指南](docs/releasing.md)** —— 面向维护者的构建、校验与发布流程。
