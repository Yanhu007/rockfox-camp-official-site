import { copyFile, mkdir } from 'node:fs/promises';

const site = new URL('../', import.meta.url);
const output = new URL('.cloudflare-site/', site);
await mkdir(new URL('assets/', output), { recursive: true });

for (const file of ['index.html', 'styles.css', 'downloads.js', 'assets/camp.svg', 'assets/route-map.svg', 'assets/LICENSE']) {
  await copyFile(new URL(file, site), new URL(file, output));
}
