# 移动设备预览

[English](README.md) · 简体中文

移动设备预览（Mobile Dev Preview）是 DeepSeek Harness 的右侧栏插件。连接手机或启动本机模拟器后，可以在右栏查看画面，并将带编号的截图和备注加入当前会话草稿。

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

## 安装

使用 DeepSeek Harness `0.2.3-alpha.4` 或兼容的 `0.2.x` 版本。从源码打包需要 Node.js `24.9+`。

```sh
git clone https://github.com/ytlog/mobile-dev-preview.git
cd mobile-dev-preview
npm ci
npm test
npm pack
```

在 Harness 的「插件」页面安装 `npm pack` 生成的 `dsh-mobile-dev-preview-0.1.0.tgz`，也可以使用桌面端内置 CLI 安装。

```sh
dsh plugin --profile desktop add "/absolute/path/dsh-mobile-dev-preview-0.1.0.tgz"
```

使用本地 Web 界面开发时，把 profile 改为 `web`。安装后重新加载 Harness。

## 连接设备

| 设备 | 桌面和设备准备 | 可用功能 |
| --- | --- | --- |
| Android · macOS / Windows | Android SDK Platform-Tools、scrcpy **5.0.1** 服务端。启动 Android 模拟器，或在手机上授权 USB 调试。 | H.264 实时预览、点按、拖动、主屏幕、常用按键、粘贴文字、标注 |
| iOS 模拟器 · macOS | 安装 Xcode 和 iOS 模拟器运行时，并启动模拟器 | 自动更新截图、手动标注。通过 Simulator 窗口操作 App。 |
| iPhone · iOS 27+ · macOS / Windows | pymobiledevice3 **11.75.0** 或更高版本、USB 信任配对、开发者模式、匹配的开发者磁盘镜像。Windows 还需安装 Apple Devices 或 iTunes 的设备驱动。 | CoreDevice HEVC 实时预览、点按、拖动、主屏幕、实体键盘输入、标注。桌面缺少 HEVC 解码能力时，可用支持 `libx264` 的 FFmpeg 转为 H.264。 |
| 旧版 iPhone 或实时视频不可用 | go-ios 截图工具，或者已有本机 WebDriverAgent（WDA）会话 | 单张截图、标注。WDA 支持定时更新截图、点按和单指滑动。 |

从会话标题栏或输入工具栏打开「设备预览」。右栏为空时，插件也会自动打开。选择手机后点击「连接手机」。已有画面时，直接选择另一台已授权的手机即可切换。

首次打开面板会检查依赖。可以在预览工具栏的「环境配置」中安装缺失的 Android 工具，或用 Python 或 uv 为 pymobiledevice3 创建独立环境。插件会复用已安装的兼容工具，并将自动安装的工具存放在 Harness 数据目录的 `mobile-dev-preview/tools` 下。面板中也提供 USB 授权、Apple 驱动、开发者磁盘镜像、go-ios 和 FFmpeg 的手动配置说明。

## 预览和标注

1. 点击实时画面可点按手机，按住拖动可滑动。「操作」还提供主屏幕按键和设备支持的键盘或文字输入。
2. 点击「标注」冻结当前画面。Android 读取界面布局时会显示加载状态，等待期间仍可拖动框选。
3. 布局载入后，悬停可查看控件边界。点击吸附到控件，按住 **Alt/Option** 点击可选父级。「布局网格」显示可选控件的边界。拖动可手动框选，**Shift 点击**可自由打点。游戏、Canvas 等没有可用布局的画面也可手动标注。
4. 填写备注后点击「加入草稿」，或按 **Command/Ctrl + Enter**。Harness 会在输入框加入可移除的引用和带编号的 PNG。吸附标注也会带上控件类型和可用的资源 ID。按 **Esc** 可取消选区。
5. 点击右侧列表的编号可重新高亮选区。删除关联的标注、引用或截图中的任意一项，会同步移除预览和草稿中的整条标注。

标注期间先返回实时预览，再切换手机。收起右栏或切到其他会话时会释放设备连接，回到同一面板会尝试恢复。要把手机画面切到新窗口，在新窗口点击「连接手机」。

## 设备按键和文件

在右栏打开「操作」，然后打开「硬件按键」可调节音量或使用电源键。在操作模式下让手机画面获得焦点，可用 **Alt/Option + Shift** 加下表字母或方向键。

| 按键 | 操作 | 支持的连接 |
| --- | --- | --- |
| B、M、S | 分别对应返回、菜单、最近任务 | Android |
| H | 主屏幕 | Android、CoreDevice、WDA |
| ↓ / ↑ | 降低 / 提高音量 | Android、CoreDevice、WDA 真机 |
| V | 切换扬声器静音 | Android |
| P | 短按电源键，亮屏或锁屏 | Android |
| L | 锁屏 | Android、CoreDevice |

点击「采集 → 设备文件」可浏览目录，并将单个不超过 32 MiB 的文件下载到桌面端或浏览器的下载位置。Android 使用共享存储，iOS 模拟器使用自己的媒体目录。已信任本机的 USB iPhone 通过 Apple File Conduit（AFC）访问媒体目录，需要插件管理的 pymobiledevice3，或通过 `DSH_MOBILE_PYTHON` 指定已安装 pymobiledevice3 的 Python。

Android 导航键参考 [scrcpy 快捷键](https://github.com/Genymobile/scrcpy/blob/master/doc/shortcuts.md)，iPhone 使用 [pymobiledevice3 屏幕控制](https://doronz88.github.io/pymobiledevice3/latest/guides/screen-mirroring/)及其 [AFC 文件接口](https://doronz88.github.io/pymobiledevice3/latest/cli/afc/)。

## 截图、录屏和拍照

设备画面显示后，点击右栏「采集」。

- **保存截图**将当前设备画面下载为 PNG。需要带标注的版本时，在标注界面选择「导出 PNG」。
- **开始录屏**只录制设备画面，视频为静音。点击计时按钮停止并下载，格式由客户端编码器决定，可为 MP4 或 WebM。单段最长五分钟。切换设备、断开连接或进入标注时会停止并保存当前片段。退出 Harness 前请先停止录制。
- **打开相机**会启动已连接的 Android 设备上的相机。在预览里点击相机快门，再通过「采集 → 设备文件」打开相机应用实际使用的目录下载，常见目录是 `DCIM` 或 `Pictures`。iPhone 可在手机上拍摄，再通过可访问的媒体目录下载。

Android 和 iPhone 实时预览可以录屏。WDA 和 iOS 模拟器录制的是定时更新的截图。旧版 iPhone 的单张截图模式可以保存 PNG。

## 手动配置

要单独验证 iPhone 的采集链路，请连接已配对的手机并运行以下命令。验证后停止测试进程，再打开 Harness 预览。占用相机或麦克风的应用可能影响 iOS 实时镜像，必要时可切换到截图。

```sh
pymobiledevice3 mounter auto-mount
pymobiledevice3 developer core-device display serve-web --bind 127.0.0.1
```

在启动 Harness 的进程环境中设置以下变量。覆盖可执行文件、文件或目录时，请使用绝对路径。

| 环境变量 | 用途 |
| --- | --- |
| `DSH_MOBILE_ADB` | Android Studio 所用的 `adb` 可执行文件路径 |
| `DSH_MOBILE_SCRCPY_SERVER` | scrcpy 5.0.1 服务端文件路径 |
| `DSH_MOBILE_PMD3` | pymobiledevice3 CLI 路径 |
| `DSH_MOBILE_PYTHON` | 已安装 pymobiledevice3 的 Python 解释器路径 |
| `DSH_MOBILE_GO_IOS` | go-ios 的 `ios` 可执行文件路径 |
| `DSH_MOBILE_FFMPEG` | 支持 `libx264` 的 FFmpeg 路径 |
| `DSH_MOBILE_TOOLS_DIR` | 插件管理的工具目录 |
| `DSH_MOBILE_WDA_TARGETS` | 以设备 UDID 映射已有本机 WDA 会话的 JSON，例如 `{"DEVICE-UDID":{"url":"http://127.0.0.1:8100","sessionId":"SESSION-ID"}}` |

Windows 上可以把 scrcpy 服务端文件放在 `scrcpy.exe` 旁。macOS 上插件会搜索常见安装目录。修改环境变量后请重启 Harness。

插件按序列号或 UDID 区分手机，只移除自己创建的 ADB 转发和采集进程。外部 WDA 会话继续由启动它的工具管理。实时画面留在本机，点击「加入草稿」时，选择的截图才进入会话草稿。

## 验证

运行 `npm test` 可验证视频分包、触控坐标和输入、标注同步、WDA 请求及访问限制。已在 macOS 上验证 Android 真机、Android 模拟器和 iOS 模拟器。Windows 和 iPhone 真机流程尚待端到端验证。

macOS 模拟器实测覆盖 Android 文字粘贴、主屏幕、横竖屏切换和重连，双设备切换、iOS 截图刷新、PNG 导出，以及从预览或草稿删除关联标注。

在目标机上可检查横竖屏、拔插重连、与同一设备上的其他调试工具并行使用，以及引用和截图附件的行为。发送截图前，请在 Harness 中选择支持图像输入的模型。

维护者可以参考[发版指南](docs/releasing.md)生成候选安装包并准备发布。
