import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:6006/iframe.html?args=&id=atoms-button--all-variants&viewMode=story', { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);

const debug = await page.evaluate(() => {
  const buttons = document.querySelectorAll('button');
  const results = [];
  buttons.forEach((btn, i) => {
    const cs = window.getComputedStyle(btn);
    results.push({
      index: i,
      text: btn.textContent?.trim(),
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      className: btn.className,
    });
  });
  return results;
});
console.log(JSON.stringify(debug, null, 2));
await browser.close();
