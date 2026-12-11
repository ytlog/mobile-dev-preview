// Published release archives and their SHA-256 digests from PyPI and GitHub.
const UV_VERSION = '0.11.0'
const FFMPEG_WHEEL_VERSION = '0.8.2'
const GO_IOS_VERSION = '1.3.2'

function wheel(filename, path, sha256, binary) {
  return { url: `https://files.pythonhosted.org/packages/${path}/${filename}.whl`, sha256, binary }
}

function uv(tag, path, sha256) {
  return wheel(`uv-${UV_VERSION}-py3-none-${tag}`, path, sha256,
    `uv-${UV_VERSION}.data/scripts/uv${tag.startsWith('win') ? '.exe' : ''}`)
}

function ffmpeg(tag, path, sha256) {
  return wheel(`imageio_ffmpeg-${FFMPEG_WHEEL_VERSION}-py3-none-${tag}`, path, sha256, 'imageio_ffmpeg/binaries')
}

function goIos(platform, sha256, binary) {
  return { url: `https://github.com/danielpaulus/go-ios/releases/download/v${GO_IOS_VERSION}/go-ios-${platform}.zip`, sha256, binary }
}

const macGoIos = goIos('mac', '100f225bfdd039081bcbdaf45029df3e67032673f3e0ca1fa3c050898c230c57', 'ios')
const winGoIos = goIos('win', '939c6bcaafed183a92afb9f79cc11b1f935fa6389bfc94d3902e3f52c4dff3fe', 'ios.exe')

export const setupAssets = {
  'darwin-arm64': {
    uv: uv('macosx_11_0_arm64', 'd9/1c/6ddd0febcea06cf23e59d9bff90d07025ecfd600238807f41ed2bdafd159',
      '4b0ebbd7ae019ea9fc4bff6a07d0c1e1d6784d1842bbdcb941982d30e2391972'),
    ffmpeg: ffmpeg('macosx_12_0_arm64', 'dc/4d/6dd3d55215c69761ffcdd5042ac761cc8b70f2777f363e0e7850336523d0',
      '113f7c0b6ea4bbc67005ddb0d8b63ed27a35b01c13c79ea9c459442f627aa4f3'),
    goIos: macGoIos,
  },
  'darwin-x64': {
    uv: uv('macosx_10_12_x86_64', '49/d3/e8c91242e5bf2c10e8da8ad4568bc41741f497ba6ae7ebfa3f931ef56171',
      '130f5dd799e8f50ab5c1cdc51b044bb990330d99807c406d37f0b09b3fdf85fe'),
    ffmpeg: ffmpeg('macosx_10_13_x86_64', '9a/ba/3fec33193ac1ac28eb1a096d753955fa1db6cb09affc9eb935f3f6abbb2f',
      'f9cbd6416cf0238f0e94167d91b3326b22d4588eeae1fd788c2e7cac9fc0c7c5'),
    goIos: macGoIos,
  },
  'win32-x64': {
    uv: uv('win_amd64', '8b/86/5449b6cd7530d1f61a77fde6186f438f8a5291cb063a8baa3b4addaa24b9',
      '7e16194cf933c9803478f83fb140cefe76cd37fc0d9918d922f6f6fbc6ca7297'),
    ffmpeg: ffmpeg('win_amd64', 'd9/07/73b19acba7237928a8199c5526d9370b842bf51db457c4cbe835d7d2b9cd',
      'c5d528e1daa9c17c71d7a600c31e1a0983ca739a20dd014159b2b7431b0b1ea7'),
    goIos: winGoIos,
  },
  'win32-arm64': {
    uv: uv('win_arm64', '04/5b/b93ef560e7b69854a83610e7285ebc681bb385dd321e6f6d359bef5db4c0',
      '1960ae9c73d782a73b82e28e5f735b269743d18a467b3f14ec35b614435a2aef'),
    ffmpeg: ffmpeg('win_arm64', '7f/d3/577da0f5ad1f7baec1e7c2052bf6a837de4799b634754a36374348da0184',
      'bfff5584740caa1e84375f53d3e7dc2dd12051d5c56e3bc3611c76c6e2300c76'),
  },
}
