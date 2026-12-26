const cdn = 'https://cdn.rockfoxai.com/apps/camp/production/';
const chinese = document.documentElement.lang === 'zh-CN';
const installers = new Map([
  ['windows-x64', ['Windows · x64', 'exe']],
  ['windows-arm64', ['Windows · ARM64', 'exe']],
  ['macos-x64', ['macOS · Intel', 'dmg']],
  ['macos-arm64', [chinese ? 'macOS · Apple 芯片' : 'macOS · Apple silicon', 'dmg']],
]);

async function fetchJson(url) {
  const response = await fetch(url, {
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Download metadata returned HTTP ${response.status}`);
  return response.json();
}

async function loadInstallers() {
  const pointer = await fetchJson(`${cdn}latest.json`);
  const { product, version, revision, paused } = JSON.parse(atob(pointer.payload));
  if (product !== 'com.rockfox.camp' || typeof paused !== 'boolean') {
    throw new Error('Invalid download pointer');
  }
  if (paused) return null;
  if (typeof version !== 'string' || !/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(version) ||
      typeof revision !== 'string' || !/^[0-9a-f]{40}$/.test(revision)) {
    throw new Error('Invalid download version or revision');
  }

  const folder = `${cdn}${version}/`;
  const release = await fetchJson(`${folder}release.json`);
  if (release.version !== version || release.revision !== revision || !Array.isArray(release.artifacts)) {
    throw new Error('Download manifest does not match the release pointer');
  }
  const links = new Map();
  for (const [target, [, extension]] of installers) {
    const filename = `Rockfox-Camp-${version}-${target}.${extension}`;
    const matches = release.artifacts.filter(artifact => artifact?.target === target);
    if (matches.length !== 1 || matches[0].name !== filename) {
      throw new Error(`Missing or invalid installer for ${target}`);
    }
    links.set(target, `${folder}${filename}`);
  }
  return { version, links };
}

async function detectInstaller() {
  const client = navigator.userAgentData;
  if (!client || client.mobile || typeof client.getHighEntropyValues !== 'function') return null;
  const platform = { Windows: 'windows', macOS: 'macos' }[client.platform];
  if (platform !== 'windows' && platform !== 'macos') return null;
  try {
    const { architecture, bitness } = await client.getHighEntropyValues(['architecture', 'bitness']);
    if (bitness !== '64') return null;
    if (architecture === 'arm') return `${platform}-arm64`;
    if (architecture === 'x86') return `${platform}-x64`;
  } catch (error) {
    console.warn('Could not detect installer architecture; presenting all options.', error);
  }
  return null;
}

async function showDownloads() {
  const status = document.getElementById('download-status');
  status.textContent = chinese ? '正在查找最新版本…' : 'Checking for the latest release…';
  try {
    const release = await loadInstallers();
    if (!release) {
      status.textContent = chinese ? '当前暂停提供下载，请稍后再试。' : 'Downloads are paused. Please try again later.';
      return;
    }
    const { version, links } = release;
    for (const link of document.querySelectorAll('[data-installer]')) {
      link.href = links.get(link.dataset.installer);
    }
    status.textContent = chinese
      ? `当前版本 ${version}。请选择对应的系统和芯片。`
      : `Version ${version}. Choose the installer for your computer.`;

    const target = await detectInstaller();
    if (!target) return;
    const [label] = installers.get(target);
    for (const id of ['hero-download', 'recommended-download']) {
      const link = document.getElementById(id);
      link.href = links.get(target);
      link.firstElementChild.textContent = chinese ? `下载 ${label}` : `Download for ${label}`;
    }
    status.textContent = chinese
      ? `当前版本 ${version}。也可为其他设备下载安装包。`
      : `Version ${version}. You can also download Camp for another device.`;
  } catch (error) {
    console.error('Could not load Camp installers.', error);
    status.textContent = chinese
      ? '暂时无法获取下载链接，请刷新页面重试。'
      : 'Couldn’t load the download links. Refresh the page to try again.';
  }
}

void showDownloads();
