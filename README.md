# Mobile Dev Preview

English · [简体中文](README.zh-CN.md)

**Debug mobile UI alongside your AI conversation in DeepSeek Harness.**  
Mobile Dev Preview brings your Android phone, emulator, iPhone, or iOS Simulator into the Harness right sidebar—so you can interact with the app, point directly at a UI issue on screen, and drop a numbered screenshot with your note straight into the chat draft.

No more taking screenshots on your phone, transferring files to your computer, or trying to explain *"that small button near the bottom right."*

![Android screen annotated in the DeepSeek Harness sidebar, with its numbered screenshot and note reference attached to the conversation draft](assets/screenshots/android-annotation-light.png)

## Key features

- **Pinpoint UI annotations** — Freeze the current screen, click to snap onto an Android UI element (automatically capturing its control type and resource ID when available), or drag a box / drop a point anywhere on the screen. Each sidebar mark, draft quote, and numbered screenshot stays linked in sync: deleting any one removes the other two.
- **Live preview & direct control** — Switch between connected devices right inside the sidebar. On supported Android and iPhone connections, tap, swipe, paste text, and trigger hardware buttons (Back, Home, Volume, Mute, Power, Lock) directly from your desktop.
- **Screenshots, recording & device files** — Save clean PNG screenshots or record screen clips (up to 5 minutes) from the **Capture** (采集) menu. Browse and download files from device storage (up to 32 MiB per file), or launch the Android camera and pull newly captured photos via **Capture → Device files** (采集 → 设备文件).
- **Local-first by design** — Live screen streams stay strictly on your computer. Only the screenshots you explicitly add to the draft are attached to your conversation.

## Supported devices

| Device & OS | Preview & Control | Annotations | Capture & Files |
| --- | --- | --- | --- |
| **Android** (phone or emulator, macOS / Windows) | Live video via scrcpy; touch, swipe, text paste, and hardware shortcuts | Auto-snap to UI controls, manual box, or point | PNG screenshot, live video recording, camera launch, shared storage browsing |
| **iOS Simulator** (macOS) | Periodic screenshot refresh (interact in the Simulator window) | Manual box or point | PNG screenshot, periodic-frame recording, Simulator Media browsing |
| **iPhone on iOS 27+** (USB, macOS / Windows) | Live HEVC video via CoreDevice; touch, swipe, keyboard, and supported shortcuts | Manual box or point | PNG screenshot, live video recording, USB Media browsing |

> [!NOTE]
> Have an older iPhone, need H.264 fallback decoding, or want to attach an existing WebDriverAgent session? See [Device setup and fallback modes](docs/advanced.md#device-setup).

## Quick start

> **Requirements:** DeepSeek Harness `0.2.3-alpha.4` or a compatible later `0.2.x` release.

### 1. Install the plugin

Get the `.tgz` plugin package using either method below:

- **Option A — Download a prebuilt package (recommended):** Open a successful run of the [Build plugin package workflow](https://github.com/ytlog/mobile-dev-preview/actions/workflows/package.yml), download and unzip the `mobile-dev-preview` artifact, and locate `dsh-mobile-dev-preview-0.1.0.tgz`.
- **Option B — Build from source:** Requires Node.js `24.9+`. The built `.tgz` package will be written to `dist/release/`.

  ```sh
  git clone https://github.com/ytlog/mobile-dev-preview.git
  cd mobile-dev-preview
  npm ci
  npm run release:pack
  ```

Next, load the package in DeepSeek Harness:

1. Open **Plugins → Add plugin** (插件 → 添加插件).
2. If prompted, choose **Install a third-party plugin** (安装第三方插件).
3. Enter the absolute path to `dsh-mobile-dev-preview-0.1.0.tgz` and restart Harness when prompted.

Prefer the terminal? See [Install with the CLI](docs/advanced.md#install-with-the-cli).

### 2. Connect your device

Open **Device Preview** (设备预览) from the conversation header or composer toolbar, then click **Environment Setup** (环境配置) in the preview toolbar. The setup panel automatically checks required dependencies, reuses compatible tools already on your machine, and lets you install anything missing.

| Device | First-time setup |
| --- | --- |
| **Android (macOS / Windows)** | Start an Android emulator or connect an unlocked phone over USB. On a physical phone, enable **USB debugging** and accept the authorization prompt. Use **Environment Setup → Android** to install missing Platform-Tools and the scrcpy server. |
| **iOS Simulator (macOS)** | Install an iOS Simulator runtime in Xcode, boot a simulator, and refresh the device list in Harness. |
| **iPhone, iOS 27+ (macOS / Windows)** | Connect over USB, unlock the phone, tap **Trust This Computer**, and enable **Developer Mode**. Install the required tools in **Environment Setup → iPhone**, then run the developer image mount command shown in the panel. |

Pick your device from the list and click **Connect** (连接手机). If your device does not appear or you need Windows USB drivers, see [Device setup and troubleshooting](docs/advanced.md#device-setup).

### 3. Add your first annotation

1. Navigate to the screen you want to discuss and click **Annotate** (标注) to freeze the frame.
2. **Select the target:** drag a box around the issue, or—on Android—hover and click a UI control once the layout loads.
3. **Describe the change:** write your note in the popup and click **Add to Draft** (加入草稿).

Verify that the numbered PNG and note reference appear in your composer draft, then send your message with an image-capable model.

## Demo videos

### Screen annotations & synced draft references

Snap to Android UI controls or draw a region on iOS Simulator, attach the note and numbered screenshot to the draft, and remove linked annotations from either side.

https://github.com/user-attachments/assets/c780dcae-7262-40bb-9717-3f7e3f84a2ef

[Download video (MP4)](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/annotations.mp4?raw=true)

### Live preview & hardware shortcuts

Tap directly on the Android preview and trigger Back, Mute, and Power shortcuts from the sidebar.

https://github.com/user-attachments/assets/ac023b9c-23ae-4373-a737-81b7d1b1cadc

[Download video (MP4)](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/device-controls.mp4?raw=true)

### Screenshots, screen recording & device files

Save a screenshot, record a clip, and pull a photo from the device via **Capture → Device files**.

https://github.com/user-attachments/assets/659df53e-99bf-4205-b9eb-faea0dd6713a

[Download video (MP4)](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/capture-and-files.mp4?raw=true)

## Documentation

- **[Advanced usage & troubleshooting](docs/advanced.md)** — [Annotation controls & shortcuts](docs/advanced.md#annotation-controls), [complete device key map](docs/advanced.md#device-shortcuts), [capture & file transfer details](docs/advanced.md#capture-and-files), manual environment variables, and iPhone fallback modes.
- **[Packaging & release guide (Chinese)](docs/releasing.md)** — How to package, verify, and publish releases.
