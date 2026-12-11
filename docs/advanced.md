# Advanced usage and troubleshooting

[Quick start](../README.md#quick-start) · [简体中文](advanced.zh-CN.md)

## Install with the CLI

Open DeepSeek Harness Desktop once to initialize its profile, then quit the app. If the Harness CLI is available as `dsh`, install the package by its absolute path.

```sh
dsh plugin --profile desktop add "/absolute/path/dsh-mobile-dev-preview-0.1.0-alpha.2.tgz"
```

Reopen Harness after installation. For local Harness in the browser, use the `web` profile and reload the web session after installing.

## Annotation controls

- On Android, turn on **Layout Grid** to see selectable UI bounds. Hover to highlight a control, click to snap, or **Alt/Option-click** to select its parent. You can draw a box while the hierarchy is loading.
- Drag to draw a box. **Shift-click** places a point when you want to bypass layout snapping. Manual selection also works for Canvas content, games, and the iOS Simulator.
- Press **Command/Ctrl + Enter** in the note popup to add the annotation to the draft, or **Esc** to cancel. Snapped annotations include the control type and resource ID when available.
- Click a number in the annotation list to highlight it again. Use **Export PNG** to save the marked frame, or **Copy annotations** to copy the notes as text.

Return to the live preview before switching devices. Collapsing the preview or switching conversations releases its connection. Reopening the same panel attempts to resume it. To move a preview between windows, click **Connect** in the destination window.

## Device shortcuts

Open **Control → Hardware buttons** to see the keys available for the connected device. To use a keyboard shortcut, focus the phone image in Control mode and hold **Alt/Option + Shift** with one of these keys.

| Key | Action | Connections |
| --- | --- | --- |
| B, M, S | Back, Menu, recent apps, respectively | Android |
| H | Home | Android, CoreDevice, WDA |
| ↓ / ↑ | Volume down / up | Android, CoreDevice, WDA on a physical device |
| V | Toggle speaker mute | Android |
| P | Short-press power to turn the screen on or off | Android |
| L | Lock the screen | Android, CoreDevice |

Android also supports pasted text. CoreDevice supports hardware keyboard input. Use the Simulator window to interact with iOS Simulator. [scrcpy key conventions](https://github.com/Genymobile/scrcpy/blob/v5.0.1/doc/shortcuts.md)

## Capture and files

- **Save screenshot** downloads the current frame as a PNG. For annotations, use **Export PNG** in annotation mode.
- **Start screen recording** records the device image without audio. Click the timer to stop and download an MP4 or WebM, depending on the encoder. Recordings last up to five minutes. Switching devices, disconnecting, or entering annotation mode stops and saves the clip. Stop recording before quitting Harness.
- **Open camera** launches the Android camera app. Use the on-screen shutter, then look in the camera app's chosen folder, commonly `DCIM` or `Pictures`. On iPhone, take the photo on the device and retrieve it from Media when available.
- **Device files** browses Android shared storage, iOS Simulator Media, or the Media directory of a trusted USB iPhone. Each download is limited to 32 MiB and goes to the desktop app's or browser's download location. For USB iPhone Media access, use the plugin-managed pymobiledevice3 installation or set `DSH_MOBILE_PYTHON` to an interpreter with pymobiledevice3 installed. [Apple File Conduit support](https://doronz88.github.io/pymobiledevice3/latest/cli/afc/)

Screen recording uses the live stream on Android and compatible iPhones. WDA and iOS Simulator recordings use their periodic screenshots. In single-screenshot mode, use **Save screenshot**.

## Device setup

### Android

Use **Environment Setup → Android** to install missing tools on supported desktops. For manual setup, install Android SDK Platform-Tools and set `DSH_MOBILE_ADB` to the absolute path of `adb` if it is not detected. Download the exact scrcpy server file `scrcpy-server-v5.0.1` and set `DSH_MOBILE_SCRCPY_SERVER` to its absolute path. The plugin also checks standard scrcpy install locations, including beside `scrcpy.exe` on Windows. [Platform-Tools](https://developer.android.com/tools/releases/platform-tools) · [scrcpy 5.0.1 release](https://github.com/Genymobile/scrcpy/releases/tag/v5.0.1)

If the phone is missing, run `adb devices -l`. A row marked `unauthorized` means you need to unlock the phone and accept USB debugging authorization. If there is no row, reconnect with a data-capable cable. On Windows, use **Open driver updates** or **Phone manufacturer drivers** in Environment Setup. When the status is `device`, refresh the device list in Harness. [Android USB setup](https://developer.android.com/studio/run/device) · [Windows USB drivers](https://developer.android.com/studio/run/oem-usb)

### iPhone and iOS Simulator

- **CoreDevice live view.** The plugin uses pymobiledevice3 `11.75.0+` with iOS 27+ for HEVC preview and input. Trust the computer and enable Developer Mode. In **Environment Setup → iPhone**, click **Install iPhone tools** and then **Prepare iPhone** to mount the developer image. The installer sets up a private Python runtime if needed. On Windows, click **Get Apple Devices** to open Microsoft Store. [pymobiledevice3 screen mirroring](https://doronz88.github.io/pymobiledevice3/latest/guides/screen-mirroring/)
- **H.264 fallback.** When the desktop cannot decode HEVC, click **Install FFmpeg** in Environment Setup and reconnect. To use your own build, set `DSH_MOBILE_FFMPEG` to a binary with `libx264` support. [FFmpeg downloads](https://ffmpeg.org/download.html)
- **Single screenshots.** For an older iPhone or when live video is unavailable, click **Install go-ios** in Environment Setup and choose **Screenshot only** when it is offered. To use your own build, set `DSH_MOBILE_GO_IOS`. Use **Refresh screenshot** to grab another frame. [go-ios releases](https://github.com/danielpaulus/go-ios/releases)
- **WebDriverAgent.** To attach to a running WDA session for periodic screenshots, taps, and one-finger swipes, set `DSH_MOBILE_WDA_TARGETS` with the device UDID, local HTTP address, and existing session ID. The tool that started the session manages its lifetime.
- **iOS Simulator.** If a booted simulator is missing from Harness, run `xcrun simctl list devices booted` on the Mac. Check the active Xcode installation and its iOS runtime, then refresh in Harness.

If an app using the camera or microphone interrupts live mirroring, close that app or switch to screenshots. To check mirroring separately, run the following with the paired phone attached. Stop the test server before reconnecting in Harness.

```sh
pymobiledevice3 mounter auto-mount
pymobiledevice3 developer core-device display serve-web --bind 127.0.0.1
```

### Environment variables

Set overrides in the environment of the process that launches Harness, then restart it. Use absolute paths for executable, file, and directory values. The installer stores managed tools under `mobile-dev-preview/tools` in the Harness data directory.

| Variable | Purpose |
| --- | --- |
| `DSH_MOBILE_ADB` | Android Debug Bridge executable |
| `DSH_MOBILE_SCRCPY_SERVER` | scrcpy 5.0.1 server file |
| `DSH_MOBILE_PMD3` | pymobiledevice3 CLI executable |
| `DSH_MOBILE_PYTHON` | Python interpreter with pymobiledevice3 installed |
| `DSH_MOBILE_GO_IOS` | go-ios `ios` executable |
| `DSH_MOBILE_FFMPEG` | FFmpeg executable with `libx264` |
| `DSH_MOBILE_TOOLS_DIR` | Directory for plugin-managed tools |
| `DSH_MOBILE_WDA_TARGETS` | JSON map of device UDIDs to existing WDA sessions, for example `{"DEVICE-UDID":{"url":"http://127.0.0.1:8100","sessionId":"SESSION-ID"}}` |

## Local sessions and verification

The plugin tracks phones by serial number or UDID and releases the ADB forwards and capture processes it starts. Live frames stay on the computer. Adding an annotation attaches the selected screenshot to the conversation draft.

Run `npm test` to check video parsing, touch coordinates, input, annotation synchronization, WDA requests, and access checks. On macOS, the plugin has been tested with a physical Android phone, Android Emulator, and iOS Simulator. End-to-end testing on Windows and physical iPhones is pending.

The macOS simulator workflow covers text paste and Home on Android, rotation, reconnection, switching devices, iOS screenshot refresh, PNG export, and removal of linked annotations from either the preview or the draft.
