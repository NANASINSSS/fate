const puppeteer = require('puppeteer-core');
const path = require('path');
const OUT = path.join(__dirname, 'shots');

(async () => {
  const b = await puppeteer.launch({
    executablePath: 'C://Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: 'new', args: ['--no-sandbox']
  });
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 2 });
  await p.goto('http://127.0.0.1:5173/index.html', { waitUntil: 'networkidle0' });
  await p.evaluate(() => {
    document.querySelector('#f-date').value = '1995-08-17';
    document.querySelector('#f-time').value = '14:30';
    document.querySelector('#f-city').value = 'nyc';
    document.querySelector('#f-dst').checked = true;
    document.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await new Promise(r => setTimeout(r, 2600));

  await p.addStyleTag({ content: '.topbar{display:none !important} .grain{display:none !important}' });

  const sheet = await p.$('.alm-sheet');
  await sheet.screenshot({ path: path.join(OUT, 'a1-sheet.png') });
  console.log('a1');

  const you = await p.$('.alm-you');
  await you.screenshot({ path: path.join(OUT, 'a2-you.png') });
  const hours = await p.$('.alm-hours-wrap');
  await hours.screenshot({ path: path.join(OUT, 'a3-hours.png') });
  const top = await p.$('.alm-top');
  await top.screenshot({ path: path.join(OUT, 'a4-top.png') });
  console.log('a2 a3 a4');

  await b.close();
})();
