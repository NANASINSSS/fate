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
  await new Promise(r => setTimeout(r, 2000));

  const stage = await p.$('.compass-stage');
  await stage.screenshot({ path: path.join(OUT, 'l1-rest.png') });
  console.log('l1 rest');

  // drag: grab due east, sweep clockwise 60 degrees, hold, release
  const box = await (await p.$('#hero-compass')).boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const R = box.width * 0.36;
  const at = deg => [cx + R * Math.cos(deg * Math.PI / 180), cy + R * Math.sin(deg * Math.PI / 180)];

  await p.mouse.move(...at(0));
  await p.mouse.down();
  for (let d = 5; d <= 60; d += 5) { await p.mouse.move(...at(d)); await new Promise(r => setTimeout(r, 16)); }
  await new Promise(r => setTimeout(r, 130));
  await p.mouse.up();
  await new Promise(r => setTimeout(r, 600));

  await stage.screenshot({ path: path.join(OUT, 'l2-turned.png') });
  console.log('l2 turned, readout:', await p.$eval('#cc-bearing', e => e.textContent));
  console.log('transform:', await p.$eval('#hero-compass [data-ring="mountains"]', e => e.getAttribute('transform')));

  // mid-throw: capture while dragging
  await p.mouse.move(...at(60));
  await p.mouse.down();
  await p.mouse.move(...at(120));
  await p.mouse.move(...at(150));
  await new Promise(r => setTimeout(r, 60));
  await stage.screenshot({ path: path.join(OUT, 'l3-dragging.png') });
  await p.mouse.up();
  console.log('l3 dragging');

  // keyboard focus ring
  await new Promise(r => setTimeout(r, 900));
  await p.keyboard.press('Home');
  await new Promise(r => setTimeout(r, 800));
  console.log('after home:', await p.$eval('#cc-bearing', e => e.textContent));

  await b.close();
})();
