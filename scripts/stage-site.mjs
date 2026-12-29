import { copyFile, mkdir } from 'node:fs/promises';

const site = new URL('../', import.meta.url);
const output = new URL('.cloudflare-site/', site);

for (const file of [
  'index.html', 'guide/index.html', 'zh/index.html', 'zh/guide/index.html',
  'styles.css', 'downloads.js', 'assets/camp.svg', 'assets/route-map.svg', 'assets/LICENSE',
  'assets/githubcopilot.svg', 'assets/copilot-color.svg', 'assets/zhipu-color.svg', 'assets/agnesai.svg',
  'assets/claude-color.svg', 'assets/openai.svg', 'assets/antigravity-color.svg',
  'assets/picker-desktop.webp', 'assets/picker-cli.webp',
  'assets/picker-desktop-en.webp', 'assets/picker-cli-en.webp',
]) {
  const target = new URL(file, output);
  await mkdir(new URL('.', target), { recursive: true });
  await copyFile(new URL(file, site), target);
}
