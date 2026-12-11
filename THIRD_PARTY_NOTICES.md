# Third-party notices

Mobile Dev Preview's original code is licensed under the [MIT License](LICENSE). Third-party software retains its upstream terms. Third-party interfaces and marks visible in screenshots and videos remain the property of their respective owners.

## Host and build

| Component | Use | Upstream license |
| --- | --- | --- |
| DeepSeek Harness and `@deepseek-ai/dsh-client-ui-primitives` | Harness supplies the host APIs and UI components. | MIT. [Harness license](https://github.com/deepseek-ai/deepseek-harness/blob/master/LICENSE) · [UI primitives package metadata](https://registry.npmjs.org/@deepseek-ai%2fdsh-client-ui-primitives/0.2.3-alpha.4) |
| React | Harness supplies React to the plugin at runtime. | MIT. [React license](https://github.com/react/react/blob/main/LICENSE) |
| esbuild `0.27.7` | The build tool generates the browser bundle. See its notice below for generated helpers. | MIT. [esbuild license](https://github.com/evanw/esbuild/blob/v0.27.7/LICENSE.md) |

## Device tools

The plugin package ships the plugin code and client bundle. Environment Setup reuses installed tools or downloads them into a separate local tools directory. Versions below describe the downloads selected by this project. Locally supplied tools follow the terms of their own distributions.

| Component | Use | Upstream license or terms |
| --- | --- | --- |
| Android SDK Platform-Tools `37.0.3` | Runs `adb` for device discovery, input, and files. | The Google distribution is subject to the Android SDK terms and the applicable notices for open-source components. [Platform-Tools](https://developer.android.com/tools/releases/platform-tools) · [Android SDK terms](https://developer.android.com/studio/terms) |
| scrcpy server `5.0.1` | Streams and controls Android screens. | Apache-2.0. [License](https://github.com/Genymobile/scrcpy/blob/v5.0.1/LICENSE) · [Release and source](https://github.com/Genymobile/scrcpy/releases/tag/v5.0.1) |
| pymobiledevice3 `11.75.0` | Runs as a CLI for iPhone preview and setup. The separate Python file-browser process imports its AFC API. | GPL-3.0-or-later. [PyPI release metadata](https://pypi.org/project/pymobiledevice3/11.75.0/) · [License and source](https://github.com/doronz88/pymobiledevice3/blob/v11.75.0/LICENSE) |
| go-ios `1.3.2` | Provides the iPhone screenshot fallback. | MIT. [License](https://github.com/danielpaulus/go-ios/blob/v1.3.2/LICENSE) · [Release and source](https://github.com/danielpaulus/go-ios/releases/tag/v1.3.2) |
| FFmpeg from `imageio-ffmpeg` `0.8.2` | Runs the FFmpeg executable with `libx264` for H.264 fallback. | The Python wrapper is BSD-2-Clause. The FFmpeg binary for macOS arm64 reports GPL-2.0-or-later. The binaries for macOS x64 and Windows x64 and arm64 report GPL-3.0-or-later. [PyPI release and wheel provenance](https://pypi.org/project/imageio-ffmpeg/0.8.2/) · [FFmpeg licensing](https://ffmpeg.org/legal.html) |
| uv `0.11.0` and Python `3.12` | Sets up a local Python environment when needed. | uv is MIT OR Apache-2.0. CPython uses the PSF License Version 2. The Python Build Standalone tooling uses MPL-2.0, and its runtimes carry component-specific notices. [uv release metadata](https://pypi.org/project/uv/0.11.0/) · [CPython license](https://docs.python.org/3.12/license.html) · [Build tooling license](https://github.com/astral-sh/python-build-standalone/blob/main/LICENSE) |
| Apple tools and developer disk images | Uses the locally installed Simulator, opens Apple Devices on Windows, or asks pymobiledevice3 to prepare an iPhone. | Apple's software terms apply to its tools and images. [Apple software agreements](https://www.apple.com/legal/sla/) · [Apple Developer agreements](https://developer.apple.com/support/terms/) |
| Appium WebDriverAgent | Optionally connects to a running WebDriverAgent session supplied by the user. | Terms follow the installed WebDriverAgent distribution. Appium's repository includes a BSD three-clause notice, and its npm package metadata declares Apache-2.0. [BSD notice](https://github.com/appium/WebDriverAgent/blob/master/LICENSE) · [npm package manifest](https://github.com/appium/WebDriverAgent/blob/master/package.json) |

Distribution of a package that includes third-party binaries or a combined Python environment must account for the licenses of those components, including any corresponding-source obligations under the GPL.

## esbuild notice

```text
MIT License

Copyright (c) 2020 Evan Wallace

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
