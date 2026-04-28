import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`ERROR CONSOLE: ${msg.text()}`);
  });
  page.on('pageerror', err => console.error('PAGE ERROR (crash):', err.message));
  
  const routes = ['/', '/account', '/pricing', '/generator', '/library', '/therapist', '/terms'];
  for (const route of routes) {
    try {
      await page.goto(`http://localhost:5173${route}`, { waitUntil: 'load', timeout: 5000 });
      const html = await page.$eval('#root', el => el.innerHTML);
      console.log(`${route} -> Root length: ${html.length}`);
    } catch (e) {
      console.log(`${route} -> Navigation/Evaluate failed: ${e.message}`);
    }
  }
  
  await browser.close();
}
run();
