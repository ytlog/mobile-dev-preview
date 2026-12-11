# 高级用法与排查

[快速开始](../README.zh-CN.md#快速开始) · [English](advanced.md)

## 命令行安装

先打开一次 DeepSeek Harness 桌面端以初始化配置，再完全退出。如果终端中可运行 `dsh`，用安装包的绝对路径执行以下命令。

```sh
dsh plugin --profile desktop add "/absolute/path/dsh-mobile-dev-preview-0.1.0-alpha.2.tgz"
```

安装完成后重新打开 Harness。使用本机 Web 界面时，把 profile 改为 `web`，安装后重新加载网页端。

## 标注操作

- 在 Android 标注模式打开「布局网格」，可查看能吸附的控件边界。悬停高亮，点击吸附，按住 **Alt/Option** 点击可选父级。布局读取期间也能拖动框选。
- 拖动可框选。想跳过布局吸附时，按住 **Shift** 点击可自由打点。Canvas、游戏和 iOS 模拟器的画面也可手动标注。
- 在备注浮窗按 **Command/Ctrl + Enter** 可加入草稿，按 **Esc** 可取消选区。吸附标注会带上控件类型和可用的资源 ID。
- 点击标注列表的编号可重新高亮选区。用「导出 PNG」保存带标记的画面，用「复制注释」复制备注文本。

切换设备前，先从标注返回预览。收起右栏或切换会话会释放该面板的设备连接，回到同一面板时会尝试恢复。要把预览移到另一窗口，在目标窗口点击「连接手机」。

## 设备快捷键

打开「操作 → 硬件按键」查看当前设备可用的按键。使用键盘时，先让手机画面在操作模式下获得焦点，再按 **Alt/Option + Shift** 加下表中的键。

| 按键 | 操作 | 支持的连接 |
| --- | --- | --- |
| B、M、S | 分别对应返回、菜单、最近任务 | Android |
| H | 主屏幕 | Android、CoreDevice、WDA |
| ↓ / ↑ | 降低 / 提高音量 | Android、CoreDevice、WDA 真机 |
| V | 切换扬声器静音 | Android |
| P | 短按电源键，亮屏或熄屏 | Android |
| L | 锁屏 | Android、CoreDevice |

Android 支持粘贴文字，CoreDevice 支持实体键盘输入。iOS 模拟器的 App 在 Simulator 窗口中操作。[scrcpy 快捷键](https://github.com/Genymobile/scrcpy/blob/v5.0.1/doc/shortcuts.md)

## 采集与文件

- **保存截图**会将当前帧下载为 PNG。带标注的版本可在标注模式下用「导出 PNG」保存。
- **开始录屏**录制设备画面，视频为静音。点击计时按钮停止并下载 MP4 或 WebM，格式由客户端编码器决定。单段最长五分钟。切换设备、断开连接或进入标注时，会停止并保存当前片段。退出 Harness 前请先停止录制。
- **打开相机**会启动 Android 上的相机 App。在预览里按下快门，再到相机实际使用的目录找照片，常见目录是 `DCIM` 或 `Pictures`。iPhone 可在本机拍摄，再从可访问的媒体目录下载。
- **设备文件**可浏览 Android 共享存储、iOS 模拟器的媒体目录或已信任本机的 USB iPhone 媒体目录。单个文件最多 32 MiB，下载到桌面端或浏览器的下载位置。访问 USB iPhone 的媒体目录时，使用插件管理的 pymobiledevice3，或将 `DSH_MOBILE_PYTHON` 指向已安装 pymobiledevice3 的 Python。[Apple File Conduit 接口](https://doronz88.github.io/pymobiledevice3/latest/cli/afc/)

支持实时预览的 Android 和 iPhone 可用视频流录屏。WDA 和 iOS 模拟器使用定时更新的截图录屏。单张截图模式可用「保存截图」。

## 设备配置

### Android

在支持的桌面系统上，先用「环境配置 → Android」安装缺失的工具。手动配置时，安装 Android SDK Platform-Tools。若插件未检测到 adb，将 `DSH_MOBILE_ADB` 设为 adb 的绝对路径。下载 `scrcpy-server-v5.0.1`，将 `DSH_MOBILE_SCRCPY_SERVER` 设为该文件的绝对路径。插件也会检查 scrcpy 的常见安装位置，包括 Windows 上 `scrcpy.exe` 所在目录。[Platform-Tools](https://developer.android.com/tools/releases/platform-tools) · [scrcpy 5.0.1](https://github.com/Genymobile/scrcpy/releases/tag/v5.0.1)

设备未出现时运行 `adb devices -l`。若显示 `unauthorized`，解锁手机并确认 USB 调试授权。如果列表为空，换一根支持数据传输的 USB 线重连。Windows 用户可在环境配置中点击 **打开驱动更新** 或 **手机厂商驱动**。设备状态变为 `device` 后，回到 Harness 刷新设备列表。[Android USB 调试指南](https://developer.android.com/studio/run/device) · [Windows USB 驱动](https://developer.android.com/studio/run/oem-usb)

### iPhone 和 iOS 模拟器

- **CoreDevice 实时预览**。插件通过 pymobiledevice3 `11.75.0+` 在 iOS 27+ 上获取 HEVC 画面并发送操作。信任电脑并打开开发者模式后，在「环境配置 → iPhone」点击 **安装 iPhone 工具**，再点击 **准备 iPhone** 挂载开发者镜像。安装工具时会按需配置独立的 Python。Windows 用户可点击 **打开 Apple Devices 安装页**。[pymobiledevice3 屏幕控制](https://doronz88.github.io/pymobiledevice3/latest/guides/screen-mirroring/)
- **H.264 兼容模式**。桌面端无法解码 HEVC 时，在环境配置中点击 **安装 FFmpeg**，然后重连。若使用自行安装的版本，将 `DSH_MOBILE_FFMPEG` 指向支持 `libx264` 的可执行文件。[FFmpeg 下载](https://ffmpeg.org/download.html)
- **单张截图**。旧版 iPhone 或实时画面不可用时，在环境配置中点击 **安装 go-ios**，再选择预览面板里的 **仅截图**。若使用自行安装的版本，可设置 `DSH_MOBILE_GO_IOS`。[go-ios 下载](https://github.com/danielpaulus/go-ios/releases)
- **WebDriverAgent**。通过 `DSH_MOBILE_WDA_TARGETS` 配置设备 UDID、本机 HTTP 地址和已有会话 ID，可接入定时截图、点按和单指滑动。会话由原启动工具管理。
- **iOS 模拟器**。已启动的模拟器未出现在 Harness 时，在 Mac 上运行 `xcrun simctl list devices booted` 检查 Xcode 和 iOS 运行时，再刷新设备列表。

如果正在使用相机或麦克风的 App 打断实时预览，可关闭该 App 或改用截图。要独立检查镜像链路，可在手机配对后运行以下命令。回到 Harness 连接前，先停止这个测试服务。

```sh
pymobiledevice3 mounter auto-mount
pymobiledevice3 developer core-device display serve-web --bind 127.0.0.1
```

### 环境变量

将以下变量设置到启动 Harness 的进程环境中，然后重启 Harness。文件、目录和可执行程序均使用绝对路径。自动安装的工具位于 Harness 数据目录的 `mobile-dev-preview/tools` 下。

| 环境变量 | 用途 |
| --- | --- |
| `DSH_MOBILE_ADB` | adb 可执行文件 |
| `DSH_MOBILE_SCRCPY_SERVER` | scrcpy 5.0.1 服务端文件 |
| `DSH_MOBILE_PMD3` | pymobiledevice3 CLI 可执行文件 |
| `DSH_MOBILE_PYTHON` | 已安装 pymobiledevice3 的 Python 解释器 |
| `DSH_MOBILE_GO_IOS` | go-ios 的 `ios` 可执行文件 |
| `DSH_MOBILE_FFMPEG` | 支持 `libx264` 的 FFmpeg 可执行文件 |
| `DSH_MOBILE_TOOLS_DIR` | 插件管理工具的目录 |
| `DSH_MOBILE_WDA_TARGETS` | 设备 UDID 到已有 WDA 会话的 JSON 映射，例如 `{"DEVICE-UDID":{"url":"http://127.0.0.1:8100","sessionId":"SESSION-ID"}}` |

## 本机连接与验证

插件通过设备序列号或 UDID 区分手机，并释放自己创建的 ADB 转发和采集进程。实时画面留在本机，点击「加入草稿」时，选中的截图会作为附件进入会话草稿。

运行 `npm test` 可验证视频分包、触控坐标和输入、标注同步、WDA 请求及访问限制。已在 macOS 上验证 Android 真机、Android 模拟器和 iOS 模拟器。Windows 和 iPhone 真机的端到端验证仍待完成。

macOS 模拟器实测覆盖 Android 文字粘贴和主屏幕按键、横竖屏切换、重连、切换设备、iOS 截图刷新、PNG 导出，以及从预览或草稿删除关联标注。
