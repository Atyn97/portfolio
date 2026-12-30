import { chromium } from '/home/box/.npm/_npx/9833c18b2d85bc59/node_modules/playwright/index.mjs';
const tag = process.argv[2] || 'v';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const logs = [];
for (const [w, h] of [[1440, 900], [1024, 768], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`${w}: ${m.type()}: ${m.text()}`); });
  page.on('pageerror', e => logs.push(`${w}: pageerror: ${e.message}`));
  await page.goto('http://127.0.0.1:18555/index.html', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `screens/${tag}-${w}x${h}.png`, fullPage: w < 500 });
  const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  console.log(w, h, 'scrollWidth/clientWidth', sw.join('/'));
  if (w === 1440) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(800);
    const y = await page.evaluate(() => window.scrollY);
    console.log('scroll check scrollY', y);
    await page.screenshot({ path: `screens/${tag}-1440x900-scroll600.png` });
  }
  await page.close();
}
const rp = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
rp.on('pageerror', e => logs.push('reduced pageerror: ' + e.message));
await rp.goto('http://127.0.0.1:18555/index.html', { waitUntil: 'networkidle' });
await rp.waitForTimeout(2500);
await rp.screenshot({ path: `screens/${tag}-1440x900-reduced-motion.png` });
await browser.close();
console.log(logs.join('\n') || 'no console errors');
