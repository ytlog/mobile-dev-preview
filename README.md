# Mobile Dev Preview

DeepSeek Harness 右侧栏插件。连接手机后可以实时预览、手动操作、冻结画面、框选和备注，再把带编号的 PNG 和说明加入当前会话草稿。

## 安装

使用 DeepSeek Harness 0.2.3-alpha.4 或同系列兼容版本和 Node.js 24.9 以上。项目目录运行：

```sh
npm ci
npm run test
npm pack
```

在 Harness 的「插件」里安装生成的 `dsh-mobile-dev-preview-0.7.5.tgz`。也可以用当前 Harness 的 CLI 安装到对应 profile：

```sh
dsh plugin --profile desktop add /absolute/path/dsh-mobile-dev-preview-0.7.5.tgz
```

官方桌面版使用内置 CLI。用本地 Web UI 开发时把 profile 改为 `web`。安装后重新加载界面。首次打开对话时，空白右栏会直接显示设备预览。也可以点击聊天标题栏或输入工具栏的「设备预览」打开。

首次打开「设备预览」会检查本机环境。缺少 Android 预览依赖时会展开「环境配置」，也可从预览工具栏随时手动打开。macOS 和 Windows 可自动安装 Android SDK Platform-Tools 和兼容的 scrcpy 服务端。iPhone 选项可使用本机 Python 或 uv 单独安装 pymobiledevice3。首次下载由用户从面板发起，工具存放在 Harness 数据目录下的 `mobile-dev-preview/tools`，现有 SDK 和系统 PATH 延用原配置。USB 调试、iPhone 信任配对、开发者模式及 Windows 驱动需要按面板上的步骤完成。FFmpeg 和旧版 iPhone 截图工具有独立的手动配置说明。

用预览窗口顶部的列表选择手机，点击「连接」。已有画面时，在列表选择另一台已授权的手机即可切换。标注期间先返回预览，再切换手机。

在支持操作的设备上，直接点击画面可点按，按住拖动可滑动。「操作」提供主屏幕和设备支持的键盘或文字输入。「标注」会冻结画面，点击或拖动用于选区。

收起预览或切到其他会话时，插件会释放手机连接，回到同一预览面板时尝试自动恢复。要把手机画面切到新窗口，在新窗口点击「连接手机」。

在 Android 上点击「标注」时，工具栏会显示布局读取进度，此时已经可以拖动框选。布局载入后，悬停可查看控件边界，点击将标注框吸附到控件，按住 Alt/Option 点击选父级。可用「布局网格」显示可选控件的边界。Shift 点击可自由打点。

选区旁会弹出备注框。填写后点击「加入草稿」，或按 Command/Ctrl + Enter。输入框里会出现可移除的 Harness 引用，带选区截图附件和备注，吸附标注还包含控件类型和可用的资源 ID。按 Esc 可取消当前选区。右侧列表中的编号可以重新高亮已加入的区域。

从右侧删除一条标注，或从输入框删除对应引用或截图，都会一起移除这条标注及其草稿内容。

页面持续变化或游戏、Canvas 等只画出画面而未暴露控件层级时，可以继续手动标注。

## 连接设备

| 设备 | 桌面准备 | 功能 |
| --- | --- | --- |
| Android · Mac / Windows | Android SDK Platform Tools、scrcpy **5.0.1** 服务端，手机授权 USB 调试 | H.264 预览、点按、拖动、主屏幕、常用按键、向当前输入框粘贴文字、标注 |
| iPhone · iOS 27+ · Mac / Windows | pymobiledevice3 **11.75.0**，USB 信任配对、开发者模式、匹配的开发者磁盘镜像。Windows 需 Apple Devices 或 iTunes 的驱动 | CoreDevice HEVC 预览、点按、拖动、实体键盘、主屏幕、标注。桌面缺少 HEVC 解码能力时，可用支持 libx264 的 FFmpeg 转 H.264 |
| 旧版 iPhone 或视频不可用 | go-ios 截图工具，或者配置已有本机 WDA 会话 | 单张截图、标注。接入 WDA 时可定时更新截图，并发送点按和单指滑动 |

pymobiledevice3 可先在 Harness 之外验证设备：

```sh
pymobiledevice3 mounter auto-mount
pymobiledevice3 developer core-device display serve-web --bind 127.0.0.1
```

验证后关闭测试进程，由 Harness 管理后续连接。iOS 27 的实时镜像与 Camera 等占用相机或麦克风的应用可能不能并行，可暂停实时预览并使用截图。

ADB 和 scrcpy 使用已有安装。Windows 的 `scrcpy-server` 可放在 scrcpy.exe 旁；macOS 自动检查常用安装目录。也可以在**启动 Harness 的进程环境**里配置以下绝对路径：

| 环境变量 | 含义 |
| --- | --- |
| `DSH_MOBILE_ADB` | Android Studio 所用的 adb 路径 |
| `DSH_MOBILE_SCRCPY_SERVER` | scrcpy 5.0.1 服务端文件路径 |
| `DSH_MOBILE_PMD3` | pymobiledevice3 命令路径 |
| `DSH_MOBILE_PYTHON` | 已安装 pymobiledevice3 的 Python 路径，适用于虚拟环境 |
| `DSH_MOBILE_GO_IOS` | go-ios 的 ios 命令路径 |
| `DSH_MOBILE_FFMPEG` | 可用的 FFmpeg 路径 |
| `DSH_MOBILE_TOOLS_DIR` | 可选的插件私有工具目录 |
| `DSH_MOBILE_WDA_TARGETS` | 可选 JSON，以 UDID 映射已有的本机 WDA 会话，如 `{"DEVICE-UDID":{"url":"http://127.0.0.1:8100","sessionId":"SESSION-ID"}}` |

设备列表绑定 serial / UDID。插件只移除自己创建的 ADB 转发或采集进程。WDA 继续由启动它的工具管理。各路画面先留在本机，用户点击「加入草稿」时，选定的 PNG 才进入 Harness 草稿。

## 验证

`npm test` 覆盖流分包、坐标、输入序列、WDA 请求及 Host 路由拒绝条件。桌面验收时请在目标机上检查横竖屏、拔插后重新连接、同一设备的其他调试工具、标注冻结及草稿附件显示。正式发送含截图的消息需要在 Harness 中选择支持图像输入的模型。
