# 移动设备预览

[English](README.md) · 简体中文

移动设备预览（Mobile Dev Preview）在 DeepSeek Harness 的会话右栏显示手机画面。选中想讨论的界面区域，就能把备注和带编号的截图一起加入当前草稿。

## 功能

- **屏幕标注**。冻结当前画面，点击吸附 Android 控件，也可以手动打点或框选。右栏标注、草稿引用和截图相互关联，删除其中任意一项会同步移除其余两项。
- **设备预览与操作**。在右栏切换手机。受支持的 Android 和 iPhone 连接可点按、滑动和使用设备快捷键。iOS 模拟器通过定时截图更新画面。
- **采集和文件**。在「采集」中保存 PNG 或录制屏幕。Android 还可以打开相机，拍照后从「采集 → 设备文件」下载照片。

## 快速开始

### 1. 安装插件

使用 DeepSeek Harness `0.2.3-alpha.4` 或兼容的较新 `0.2.x` 版本。

- **下载构建产物**。打开一次成功的 [Build plugin package 工作流](https://github.com/ytlog/mobile-dev-preview/actions/workflows/package.yml)，下载并解压 `mobile-dev-preview`，取出其中的 `.tgz` 安装包。
- **从源码打包**。安装 Node.js `24.9+` 后运行以下命令。安装包位于 `dist/release/`。

  ```sh
  git clone https://github.com/ytlog/mobile-dev-preview.git
  cd mobile-dev-preview
  npm ci
  npm run release:pack
  ```

在 Harness 打开「插件 → 添加插件」。如果出现方式选择，点击「安装第三方插件」，输入 `dsh-mobile-dev-preview-0.1.0.tgz` 的绝对路径。按提示重启 Harness。[命令行安装](docs/advanced.zh-CN.md#命令行安装)

### 2. 配置并连接设备

从会话标题栏或输入工具栏打开「设备预览」，在预览工具栏点击「环境配置」。插件会检查所需依赖，复用兼容的已有工具，并提供缺失工具的安装入口。

| 设备 | 首次配置 |
| --- | --- |
| **Android（macOS / Windows）** | 启动 Android 模拟器，或用 USB 连接已解锁的手机。在手机上开启 USB 调试并确认授权。在「环境配置 → Android」安装缺失的 Platform-Tools 和 scrcpy 服务端。 |
| **macOS 上的 iOS 模拟器** | 在 Xcode 安装 iOS 模拟器运行时并启动一个模拟器，再回到 Harness 刷新设备列表。 |
| **iPhone 真机，iOS 27+（macOS / Windows）** | 用 USB 连接手机，解锁后选择「信任此电脑」并开启开发者模式。在「环境配置 → iPhone」安装所需工具，再执行面板显示的开发者镜像挂载命令。 |

选择设备后点击「连接手机」。旧版 iPhone、Windows 驱动以及设备未出现的处理方法见[设备配置与排查](docs/advanced.zh-CN.md#设备配置)。

### 3. 添加第一条标注

1. 打开想讨论的页面，点击「标注」冻结当前画面。
2. 拖动框选有问题的区域，或者等 Android 布局载入后点击要标记的控件。
3. 在浮窗写下想调整的内容，点击「加入草稿」。确认输入框已出现备注引用和编号截图，再用支持图片的模型发送。

![Harness 右栏的 Android 屏幕标注和草稿中的编号截图、备注引用](assets/screenshots/android-annotation-light.png)

## 演示视频

### 屏幕标注与草稿引用

在 Android 上吸附到控件，或在 iOS 模拟器上手动框选。将备注和带编号的截图加入当前草稿，删除草稿里的引用时，右栏标注也会同步移除。

https://github.com/user-attachments/assets/c780dcae-7262-40bb-9717-3f7e3f84a2ef

[下载标注视频](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/annotations.mp4?raw=true)

### 实时预览与硬件快捷键

在 Android 预览里点按手机，使用返回、静音和电源快捷键。

https://github.com/user-attachments/assets/ac023b9c-23ae-4373-a737-81b7d1b1cadc

[下载设备操作视频](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/device-controls.mp4?raw=true)

### 截图、录屏与设备文件

保存截图、录制屏幕，拍照后通过「采集 → 设备文件」下载照片。

https://github.com/user-attachments/assets/659df53e-99bf-4205-b9eb-faea0dd6713a

[下载采集与文件视频](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/capture-and-files.mp4?raw=true)

## 其他文档

- [高级用法与排查](docs/advanced.zh-CN.md)包含布局吸附技巧、完整快捷键、采集行为、手动配置和 iPhone 备用连接方式。
- [打包与发版](docs/releasing.md)
