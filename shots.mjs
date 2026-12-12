// shots.mjs — photograph the real game in headless Chromium at 1280x720.
// Each scene stages an honest mid-run state via ?scene= (see game/src/shots.js);
// files land in screenshots/ under the 256 KiB dossier cap.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire('/home/hatch/workspace/makefun-game/node_modules/');
const { chromium } = require('playwright-core');

const scenes = [
  ['1-play.jpg', 'play'],
  ['2-map.jpg', 'map'],
  ['3-reward.jpg', 'reward'],
  ['4-boss.jpg', 'boss'],
];

mkdirSync(here + '/screenshots', { recursive: true });
const browser = await chromium.launch({
  executablePath: '/opt/hatch/bin/hatch-chromium-sandbox',
  args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEEXC:', String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') console.log('PAGEERR:', m.text().slice(0, 300)); });

for (const [name, scene] of scenes) {
  await page.goto('file://' + here + '/game/index.html?scene=' + scene + '&seed=9',
    { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 10000 });
  await page.waitForTimeout(350);
  let quality = 92;
  let buf = await page.screenshot({ type: 'jpeg', quality });
  while (buf.length > 250000 && quality > 45) {
    quality -= 9;
    buf = await page.screenshot({ type: 'jpeg', quality });
  }
  writeFileSync(here + '/screenshots/' + name, buf);
  console.log(name, buf.length, 'bytes, quality', quality);
}
await browser.close();
console.log('shots done');
