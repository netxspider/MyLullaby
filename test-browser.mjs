import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.error('BROWSER ERROR:', err.message));
  
  try {
    await page.goto('http://localhost:5173/account', { waitUntil: 'networkidle' });
    const content = await page.content();
    if (content.includes('Sign In')) {
      console.log('Account (Sign In) rendered');
    } else if (content.includes('Dashboard')) {
      console.log('Account (Dashboard) rendered');
    } else {
      console.log('Account NOT rendered, first 100 chars: ', content.slice(0, 100));
    }
  } catch (e) { console.log(e); }
  
  await browser.close();
}
run();
