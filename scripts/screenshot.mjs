import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

const stories = [
  ['atoms-button--default-states', 'storybook-buttons.png'],
  ['molecules-inputfield--all-states', 'storybook-input.png'],
  ['molecules-assetselect--all-variants', 'storybook-asset-select.png'],
  ['molecules-stats--multiple', 'storybook-stats.png'],
  ['molecules-tabswitch--all-states', 'storybook-tab-switch.png'],
  ['molecules-chainrow--default', 'storybook-chain-row.png'],
  ['molecules-assetvalue--all-variants', 'storybook-asset-value.png'],
];

for (const [id, file] of stories) {
  await page.goto(`http://localhost:6006/iframe.html?args=&id=${id}&viewMode=story`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `/tmp/${file}`, fullPage: true });
}

await browser.close();
console.log('All screenshots saved to /tmp/');
