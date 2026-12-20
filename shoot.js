/* Screenshot pass — renders the real page in headless Edge and captures each state */
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--force-device-scale-factor=2']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1080, deviceScaleFactor: 2 });

  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  await page.goto('http://127.0.0.1:5173/index.html', { waitUntil: 'networkidle0' });
  await sleep(2200);   // let the compass intro animation settle

  await page.screenshot({ path: path.join(OUT, 'c1-hero.png') });
  console.log('c1 hero');

  // hero + form (full first screen and beyond)
  await page.evaluate(() => window.scrollTo(0, 620));
  await sleep(600);
  await page.screenshot({ path: path.join(OUT, 'c2-form.png') });

  // fill and submit, catch the loading state mid-spin
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(300);
  await page.evaluate(() => {
    document.querySelector('#f-date').value = '1995-08-17';
    document.querySelector('#f-time').value = '14:30';
    document.querySelector('#f-city').value = 'nyc';
    document.querySelector('#f-dst').checked = true;
  });
  await page.click('.btn');
  await sleep(750);
  await page.screenshot({ path: path.join(OUT, 'c3-loading.png') });
  console.log('c3 loading');

  await sleep(1000);
  await page.screenshot({ path: path.join(OUT, 'c4-loading2.png') });

  await sleep(900);
  const info = await page.evaluate(() => ({
    title: document.querySelector('#r-title').textContent,
    loaderOn: document.querySelector('#loader').classList.contains('on'),
    compassTexts: document.querySelectorAll('#hero-compass text').length
  }));
  console.log('result:', JSON.stringify(info));

  await page.screenshot({ path: path.join(OUT, 'c5-result.png') });

  // scroll through the result sections
  const shots = [
    ['#almanac', 'c10-almanac', 'start'],
    ['#almanac .alm-you', 'c11-alm-you', 'start'],
    ['#almanac .alm-hours-wrap', 'c12-alm-hours', 'center'],
    ['#reading', 'c6-reading', 'start'],
    ['.paywall', 'c7-paywall', 'start'],
    ['#bracelet', 'c8-bracelet', 'center']
  ];
  for (const [sel, name, block] of shots) {
    await page.evaluate((s, b) => {
      const el = document.querySelector(s);
      if (el) el.scrollIntoView({ behavior: 'instant', block: b });
    }, sel, block);
    await sleep(500);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    console.log(name);
  }

  // mobile
  const m = await browser.newPage();
  await m.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await m.goto('http://127.0.0.1:5173/index.html', { waitUntil: 'networkidle0' });
  await sleep(2200);
  await m.screenshot({ path: path.join(OUT, 'c9-mobile-hero.png') });
  console.log('c9 mobile');

  await m.evaluate(() => {
    document.querySelector('#f-date').value = '1995-08-17';
    document.querySelector('#f-time').value = '14:30';
    document.querySelector('#f-city').value = 'nyc';
    document.querySelector('#birth-form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }));
  });
  await sleep(2600);
  await m.evaluate(() => {
    document.querySelector('#almanac').scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  await sleep(500);
  await m.screenshot({ path: path.join(OUT, 'c13-mobile-almanac.png') });
  console.log('c13 mobile almanac');

  console.log('\nerrors:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})();
