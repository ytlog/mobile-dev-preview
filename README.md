# Mobile Dev Preview

English · [简体中文](README.zh-CN.md)

Preview a mobile screen beside your conversation in DeepSeek Harness. Mark the part of the UI you want to discuss and attach a note and numbered screenshot to the current draft.

## Features

- **Annotate a screen.** Freeze the current frame, snap to an Android control or select a point or region by hand, then add a note. The preview mark, draft reference, and screenshot are linked, so removing one removes the other two.
- **Preview and control devices.** Switch devices in the sidebar. Tap, swipe, or use hardware shortcuts on supported Android and iPhone connections. iOS Simulator refreshes its screen with screenshots.
- **Capture and retrieve files.** Save a PNG or screen recording from **Capture** (采集). On Android, you can launch the camera and download photos from **Capture → Device files** (采集 → 设备文件).

## Quick start

### 1. Install the plugin

Use DeepSeek Harness `0.2.3-alpha.4` or a compatible later `0.2.x` version.

- **Use a built package.** Download and unzip the `mobile-dev-preview` artifact from a successful [Build plugin package workflow run](https://github.com/ytlog/mobile-dev-preview/actions/workflows/package.yml). Use the `.tgz` inside.
- **Build from source.** With Node.js `24.9+`, run the commands below. The `.tgz` will be in `dist/release/`.

  ```sh
  git clone https://github.com/ytlog/mobile-dev-preview.git
  cd mobile-dev-preview
  npm ci
  npm run release:pack
  ```

In Harness, open **Plugins → Add plugin** (插件 → 添加插件), choose **Install a third-party plugin** if prompted, and enter the absolute path to `dsh-mobile-dev-preview-0.1.0.tgz`. Restart Harness when prompted. [CLI installation](docs/advanced.md#install-with-the-cli)

### 2. Set up and connect a device

Open **Device Preview** (设备预览) from the conversation header or composer toolbar. In the preview toolbar, open **Environment Setup** (环境配置) to check dependencies and install missing tools. Existing compatible tools are reused.

| Device | First-time setup |
| --- | --- |
| **Android on macOS or Windows** | Start an Android emulator or connect an unlocked phone over USB. On the phone, enable USB debugging and accept the authorization prompt. Use the **Android** tab in Environment Setup to install missing Platform-Tools and the scrcpy server. |
| **iOS Simulator on macOS** | Install an iOS simulator runtime in Xcode and boot a simulator. Refresh the device list in Harness. |
| **iPhone with iOS 27+ (macOS or Windows)** | Connect over USB, unlock the phone, trust the computer, and enable Developer Mode. Use the **iPhone** tab in Environment Setup to install the required tools, then run the developer image mount command shown there. |

Select a device and click **Connect** (连接手机). For older iPhones, Windows drivers, or a device that does not appear, see [device setup and troubleshooting](docs/advanced.md#device-setup).

### 3. Add your first annotation

1. Open the screen you want to discuss and click **Annotate** (标注) to freeze it.
2. Drag a box around the issue or click an Android control once its layout loads.
3. Describe the change in the popup and click **Add to Draft** (加入草稿). Check that the composer shows your note reference and numbered PNG before sending it to an image-capable model.

![Android screen annotated in the Harness sidebar with its note reference and numbered screenshot in the draft](assets/screenshots/android-annotation-light.png)

## Demo videos

### Screen annotations and draft references

Snap to Android UI elements or draw a region on iOS Simulator. Add the note and numbered screenshot to the current draft. Deleting the draft reference also removes its mark from the preview.

https://github.com/user-attachments/assets/c780dcae-7262-40bb-9717-3f7e3f84a2ef

[Download the annotation video](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/annotations.mp4?raw=true)

### Live preview and hardware shortcuts

Tap the Android preview, use the Back shortcut, and try the hardware shortcuts for mute and power.

https://github.com/user-attachments/assets/ac023b9c-23ae-4373-a737-81b7d1b1cadc

[Download the device controls video](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/device-controls.mp4?raw=true)

### Screenshots, screen recording, and device files

Save a screenshot, record the screen, and download a photo through **Capture → Device files**.

https://github.com/user-attachments/assets/659df53e-99bf-4205-b9eb-faea0dd6713a

[Download the capture and files video](https://github.com/ytlog/mobile-dev-preview/blob/main/assets/videos/capture-and-files.mp4?raw=true)

## More documentation

- [Advanced usage and troubleshooting](docs/advanced.md) covers layout shortcuts, the device key map, capture behavior, manual configuration, and iPhone fallback modes.
- [Packaging and release guide (Chinese)](docs/releasing.md)
