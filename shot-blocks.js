const puppeteer = require('puppeteer-core');
const path = require('path');

(async () => {
  const b = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox']
  });
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 1100, deviceScaleFactor: 2 });
  await p.goto('http://127.0.0.1:5173/index.html', { waitUntil: 'networkidle0' });

  await p.evaluate(() => {
    document.querySelector('#f-date').value = '1995-08-17';
    document.querySelector('#f-time').value = '14:30';
    document.querySelector('#f-city').value = 'nyc';
    document.querySelector('#f-dst').checked = true;
  });
  await p.click('.btn');
  await new Promise(r => setTimeout(r, 1400));

  for (const [sel, name] of [['.el-grid', '8-elements'], ['.daily', '9-daily'], ['.dm-card', '10-dm']]) {
    const el = await p.$(sel);
    if (el) { await el.screenshot({ path: path.join(__dirname, 'shots', name + '.png') }); console.log('ok', name); }
  }
  await b.close();
})();
