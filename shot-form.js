const puppeteer = require('puppeteer-core');
const path = require('path');

(async () => {
  const b = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox']
  });
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 2 });
  await p.goto('http://127.0.0.1:5173/index.html', { waitUntil: 'networkidle0' });

  const el = await p.$('.form-card');
  await el.screenshot({ path: path.join(__dirname, 'shots', '7-form.png') });

  const styles = await p.evaluate(() => {
    const l = document.querySelector('#f-notime').closest('.checkline');
    const cs = getComputedStyle(l);
    const h1 = document.querySelector('h1');
    return {
      checklineFont: cs.fontFamily.split(',')[0],
      checklineSize: cs.fontSize,
      checklineTransform: cs.textTransform,
      h1Font: getComputedStyle(h1).fontFamily.split(',')[0]
    };
  });
  console.log(JSON.stringify(styles, null, 1));
  await b.close();
})();
