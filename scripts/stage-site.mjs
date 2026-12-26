import { copyFile, mkdir } from 'node:fs/promises';

const site = new URL('../', import.meta.url);
const output = new URL('.cloudflare-site/', site);

for (const file of [
  'index.html', 'guide/index.html', 'zh/index.html', 'zh/guide/index.html',
  'styles.css', 'downloads.js', 'assets/camp.svg', 'assets/route-map.svg', 'assets/LICENSE',
]) {
  const target = new URL(file, output);
  await mkdir(new URL('.', target), { recursive: true });
  await copyFile(new URL(file, site), target);
}
