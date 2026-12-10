# Mobile Dev Preview

English · [简体中文](README.zh-CN.md)

Mobile Dev Preview adds a phone preview to the DeepSeek Harness right sidebar. Connect a phone or start a local simulator, then attach numbered screenshots and notes to the current conversation draft.

![Android screen annotated in the Harness sidebar in light mode, with the note and screenshot attached to the draft](assets/screenshots/android-annotation-light.png)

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

## Install

Use DeepSeek Harness `0.2.3-alpha.4` or a compatible `0.2.x` version, and Node.js `24.9+` to build the plugin from source.

```sh
git clone https://github.com/ytlog/mobile-dev-preview.git
cd mobile-dev-preview
npm ci
npm test
npm pack
```

In the Harness **Plugins** page, install the `dsh-mobile-dev-preview-0.1.0.tgz` file produced by `npm pack`. You can also use the CLI bundled with the desktop app.

```sh
dsh plugin --profile desktop add "/absolute/path/dsh-mobile-dev-preview-0.1.0.tgz"
```

Use the `web` profile for local development in the browser. Reload Harness after installation.

## Connect a device

| Device | Desktop and device setup | Available features |
| --- | --- | --- |
| Android on macOS or Windows | Android SDK Platform-Tools and the scrcpy **5.0.1** server. Start an Android emulator or authorize USB debugging on the phone. | Live H.264 preview, tap and drag, Home, common keys, text paste, and annotations |
| iOS Simulator on macOS | Xcode with an iOS Simulator runtime and a booted simulator | Automatic screenshot refresh and manual annotations. Interact with the app in Simulator. |
| iPhone with iOS 27+ on macOS or Windows | pymobiledevice3 **11.75.0** or later, USB trust, Developer Mode, and a matching developer disk image. Windows also needs Apple Devices or iTunes device drivers. | Live CoreDevice HEVC preview, tap and drag, Home, hardware keyboard input, and annotations. FFmpeg with `libx264` can convert the stream to H.264 if HEVC decoding is unavailable. |
| Older iPhone or unavailable live video | go-ios for screenshots, or an existing local WebDriverAgent (WDA) session | Still screenshots and annotations. WDA adds periodic screenshot refresh, taps, and single-finger swipes. |

Open **Device Preview** (设备预览) from the conversation header or composer toolbar. It also opens automatically when the right sidebar is empty. Select a phone and click **Connect** (连接手机). While a preview is live, select another authorized phone to switch to it.

The plugin checks dependencies when the panel first opens. Open **Environment Setup** (环境配置) from the preview toolbar to install missing Android tools or set up pymobiledevice3 in an isolated environment using Python or uv. The plugin stores managed tools in `mobile-dev-preview/tools` under the Harness data directory and reuses compatible tools already installed. The setup panel also gives manual instructions for USB authorization, Apple drivers, the developer disk image, go-ios, and FFmpeg.

## Preview and annotate

1. Click the live image to tap the phone. Hold and drag to swipe. The **Control** (操作) tab provides Home and the keyboard or text input available on your device.
2. Click **Annotate** (标注) to freeze the current frame. On Android, a progress indicator shows when the UI hierarchy is loading. You can drag a selection while it loads.
3. Once the hierarchy is available, hover over a control to see its bounds. Click to snap to it, or hold **Alt/Option** and click to select its parent. **Layout Grid** (布局网格) shows selectable bounds. Drag to draw a box or **Shift-click** to place a point. Manual selection also works for games, Canvas content, and screens without a usable hierarchy.
4. Add a note and click **Add to Draft** (加入草稿), or press **Command/Ctrl + Enter**. Harness adds a removable quote and a numbered PNG to the composer. Snapped annotations include the control type and resource ID when available. Press **Esc** to cancel a selection.
5. Click a number in the annotation list to highlight it again. Deleting a linked annotation, its quote, or its screenshot removes the whole set from the draft and preview.

Return to the live preview before switching devices. Collapsing the preview or switching conversations releases the device connection. Returning to the same panel attempts to resume it. Click **Connect** in a new window to move the preview there.

## Device buttons and files

Open **Control** (操作) and choose **Hardware buttons** (硬件按键) for volume and power controls. Focus the phone image in Control mode to use **Alt/Option + Shift** with the keys below.

| Key | Action | Connections |
| --- | --- | --- |
| B, M, S | Back, Menu, recent apps respectively | Android |
| H | Home | Android, CoreDevice, WDA |
| ↓ / ↑ | Volume down / up | Android, CoreDevice, WDA real devices |
| V | Toggle speaker mute | Android |
| P | Short press of the power button to wake or lock | Android |
| L | Lock | Android, CoreDevice |

Choose **Capture → Device files** (采集 → 设备文件) to browse and download files up to 32 MiB. Android exposes shared storage. The iOS Simulator exposes its Media folder, and a trusted USB iPhone exposes the Media directory through Apple File Conduit (AFC). For iPhone files, use the plugin-managed pymobiledevice3 installation or set `DSH_MOBILE_PYTHON` to a Python interpreter with pymobiledevice3 installed. Downloads use the browser or desktop download location.

The Android navigation shortcuts follow [scrcpy's key conventions](https://github.com/Genymobile/scrcpy/blob/master/doc/shortcuts.md). iPhone controls and Media access use [pymobiledevice3](https://doronz88.github.io/pymobiledevice3/latest/guides/screen-mirroring/) and [AFC](https://doronz88.github.io/pymobiledevice3/latest/cli/afc/).

## Screenshots, screen recordings, and photos

Open **Capture** (采集) when a device preview is visible.

- **Save screenshot** downloads the current device frame as a PNG. Use **Export PNG** in annotation mode for the marked version.
- **Start screen recording** records only the device image, with no audio. Click the timer to stop and download an MP4 or WebM, depending on the browser’s encoder. A recording lasts up to five minutes. Switching devices, disconnecting, or entering annotation mode stops and saves the current clip. Stop recording before quitting Harness.
- **Open camera** launches the camera app on connected Android devices. Use its on-screen shutter and retrieve the photo through **Capture → Device files** in the folder chosen by the camera app, commonly `DCIM` or `Pictures`. On iPhone, use the device camera and retrieve photos through the Media directory when available.

Android and iPhone live previews support recording. WDA and iOS Simulator recordings use their periodic screenshots. Older iPhones in single-screenshot mode can save PNGs.

## Manual configuration

To check the iPhone capture pipeline independently of Harness, run the following commands with a paired phone connected. Stop the test server before opening the Harness preview. Apps using the camera or microphone can interfere with live iOS mirroring. Switch to screenshots when needed.

```sh
pymobiledevice3 mounter auto-mount
pymobiledevice3 developer core-device display serve-web --bind 127.0.0.1
```

Set the following variables in the environment that launches Harness. Use absolute paths for executable, file, and directory overrides.

| Variable | Purpose |
| --- | --- |
| `DSH_MOBILE_ADB` | Path to the `adb` executable used by Android Studio |
| `DSH_MOBILE_SCRCPY_SERVER` | Path to the scrcpy 5.0.1 server file |
| `DSH_MOBILE_PMD3` | Path to the pymobiledevice3 CLI |
| `DSH_MOBILE_PYTHON` | Path to a Python interpreter with pymobiledevice3 installed |
| `DSH_MOBILE_GO_IOS` | Path to the go-ios `ios` executable |
| `DSH_MOBILE_FFMPEG` | Path to FFmpeg with `libx264` support |
| `DSH_MOBILE_TOOLS_DIR` | Directory for plugin-managed tools |
| `DSH_MOBILE_WDA_TARGETS` | JSON mapping device UDIDs to existing local WDA sessions, such as `{"DEVICE-UDID":{"url":"http://127.0.0.1:8100","sessionId":"SESSION-ID"}}` |

On Windows, the scrcpy server file can sit next to `scrcpy.exe`. On macOS, the plugin searches common install locations. Restart Harness after changing environment variables.

The plugin identifies phones by serial number or UDID. It removes its own ADB forwards and capture processes, and the tool that started an external WDA session retains ownership of it. Live frames stay on the computer. A screenshot enters the conversation draft when you add an annotation.

## Verification

Run `npm test` to verify video packet parsing, coordinates and input, annotation synchronization, WDA requests, and access checks. The plugin has been tested with a physical Android device, Android Emulator, and iOS Simulator on macOS. End-to-end testing on Windows and physical iPhones is pending.

The macOS simulator workflow covers Android text paste, Home, rotation and reconnection, switching between the two devices, iOS screenshot refresh, PNG export, and removal of linked annotations from the preview or draft.

When testing a desktop setup, check portrait and landscape orientation, reconnection after unplugging, coexistence with other debugging tools, and quote and image attachment behavior. Choose an image-capable model in Harness when sending screenshots.

For maintainer packaging and distribution steps, see the [release guide (Chinese)](docs/releasing.md).
