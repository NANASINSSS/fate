/* Render test — loads the real page in jsdom and drives the form */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const dir = path.join(__dirname, 'public');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

const errors = [];
const dom = new JSDOM(html, {
  runScripts: 'outside-only',
  pretendToBeVisual: true,
  url: 'http://127.0.0.1:5173/'
});
const { window } = dom;

window.addEventListener('error', e => errors.push('window error: ' + e.message));
window.requestAnimationFrame = cb => setTimeout(() => cb(Date.now()), 0);
window.scrollTo = () => {};

const ctx = window;
try {
  ctx.eval(fs.readFileSync(path.join(dir, 'vendor/lunar.js'), 'utf8'));
} catch (e) { errors.push('lunar.js: ' + e.message); }

try {
  ctx.eval(
    fs.readFileSync(path.join(dir, 'data.js'), 'utf8') + '\n;\n' +
    fs.readFileSync(path.join(dir, 'compass.js'), 'utf8') + '\n;\n' +
    fs.readFileSync(path.join(dir, 'luopan.js'), 'utf8') + '\n;\n' +
    fs.readFileSync(path.join(dir, 'almanac.js'), 'utf8') + '\n;\n' +
    fs.readFileSync(path.join(dir, 'app.js'), 'utf8')
  );
} catch (e) { errors.push('data+compass+app: ' + e.message); }

const doc = window.document;
doc.dispatchEvent(new window.Event('DOMContentLoaded', { bubbles: true }));

const sleep = ms => new Promise(r => setTimeout(r, ms));

function report(label) {
  const g = sel => doc.querySelector(sel);
  const pillars = doc.querySelectorAll('#chart .pillar');
  console.log(`\n--- ${label} ---`);
  console.log('result active        :', g('#screen-result').classList.contains('active'));
  console.log('loader still on      :', g('#loader').classList.contains('on'));
  console.log('hero compass nodes   :', doc.querySelectorAll('#hero-compass svg').length,
              '| rings:', doc.querySelectorAll('#hero-compass [data-ring]').length,
              '| texts:', doc.querySelectorAll('#hero-compass text').length);
  console.log('loader compass nodes :', doc.querySelectorAll('#loader-compass svg').length,
              '| spinning groups:', doc.querySelectorAll('#loader-compass g[class^="ring-"]').length);
  console.log('title                :', g('#r-title').textContent);
  console.log('meta                 :', g('#r-meta').textContent.replace(/\s+/g, ' ').trim());
  console.log('pillar blocks        :', pillars.length);
  console.log('pillar glyphs        :', Array.from(pillars).map(p => {
    const ch = p.querySelectorAll('.ch');
    return ch.length ? ch[0].textContent + ch[1].textContent : '[note]';
  }).join(' '));
  console.log('day master           :', g('#dm-title').textContent);
  console.log('radar polygons       :', doc.querySelectorAll('#radar polygon').length);
  console.log('element bars         :', Array.from(doc.querySelectorAll('.el-row')).map(r =>
    r.querySelector('.el-name').textContent + ' ' + r.querySelector('.el-val').textContent).join(', '));
  console.log('bar fill widths      :', Array.from(doc.querySelectorAll('.el-fill')).map(f =>
    f.style.width || '(none)').join(' '));
  console.log('daily line           :', g('#d-line').textContent.slice(0, 80));
  console.log('daily seal           :', (g('.daily-seal') || {}).textContent);
  console.log('reading items        :', doc.querySelectorAll('.read-item').length,
              '| lockbars:', doc.querySelectorAll('.lockbar').length);
  console.log('almanac ready        :', g('#almanac').classList.contains('is-ready'));
  console.log('almanac lunar date   :', (g('.alm-lunar') || {}).textContent);
  console.log('almanac day gz       :', (g('.adgz-top') || {}).textContent,
              '|', (g('.adgz-sub') || {}).textContent);
  console.log('almanac stamp        :', (g('.as-zh') || {}).textContent,
              (g('.as-luck') || {}).textContent);
  console.log('yi count / ji count  :', doc.querySelectorAll('.alm-col.is-yi .alm-pill').length,
              '/', doc.querySelectorAll('.alm-col.is-ji .alm-pill').length);
  console.log('yi pills             :', Array.from(doc.querySelectorAll('.alm-col.is-yi .alm-pill'))
              .map(e => e.textContent).join(' · '));
  console.log('ji pills             :', Array.from(doc.querySelectorAll('.alm-col.is-ji .alm-pill'))
              .map(e => e.textContent).join(' · '));
  console.log('facts rows           :', doc.querySelectorAll('.af-row').length);
  console.log('personal verdict     :', (g('.ay-verdict') || {}).textContent);
  console.log('personal points      :', Array.from(doc.querySelectorAll('.ay-tag')).map(e => e.textContent).join(' / '));
  console.log('hours cells          :', doc.querySelectorAll('.alm-hour').length,
              '| open:', doc.querySelectorAll('.alm-hour.is-ji').length,
              '| now idx:', Array.from(doc.querySelectorAll('.alm-hour')).findIndex(e => e.classList.contains('is-now')));
  console.log('now note             :', (g('.alm-nownote') || {}).textContent);
  console.log('bracelet title       :', g('#b-title').textContent);
  console.log('bracelet beads       :', doc.querySelectorAll('#b-art circle').length);
  console.log('seal (footer)        :', (g('.foot .seal') || {}).textContent);
}

async function dragTest() {
  const holder = doc.querySelector('#hero-compass');
  const ring = doc.querySelector('#hero-compass [data-ring="mountains"]');
  const readout = doc.querySelector('#cc-bearing');
  const hint = doc.querySelector('#compass-hint');
  const svg = doc.querySelector('#hero-compass svg');
  console.log('\n--- LUOPAN DRAG ---');
  if (!ring) { console.log('no mountains ring'); return; }
  console.log('initial transform    :', ring.getAttribute('transform'));
  console.log('initial readout      :', readout.textContent);
  console.log('hint visible         :', hint && !hint.classList.contains('gone'));
  console.log('role / tabindex      :', holder.getAttribute('role'), '/', holder.getAttribute('tabindex'));

  const ev = (type, x, y) => new window.MouseEvent(type, {
    bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0
  });

  // grab at due east, sweep clockwise to due south = +90 degrees
  holder.dispatchEvent(ev('pointerdown', 100, 0));
  await sleep(24);
  holder.dispatchEvent(ev('pointermove', 71, 71));      // 45
  await sleep(24);
  holder.dispatchEvent(ev('pointermove', 0, 100));      // 90
  await sleep(120);                                     // hold still: no throw
  holder.dispatchEvent(ev('pointerup', 0, 100));

  await sleep(420);
  console.log('after +90 drag       :', ring.getAttribute('transform'));
  console.log('readout now          :', readout.textContent);
  console.log('hint hidden          :', hint.classList.contains('gone'));
  console.log('aria-valuenow        :', holder.getAttribute('aria-valuenow'));

  // counter-clockwise back to north
  holder.dispatchEvent(ev('pointerdown', 0, 100));
  await sleep(24);
  holder.dispatchEvent(ev('pointermove', 71, 71));
  await sleep(24);
  holder.dispatchEvent(ev('pointermove', 100, 0));
  await sleep(120);
  holder.dispatchEvent(ev('pointerup', 100, 0));
  await sleep(420);
  console.log('after -90 drag       :', ring.getAttribute('transform'));
  console.log('readout back         :', readout.textContent);

  // keyboard: one step
  holder.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await sleep(60);
  console.log('after ArrowRight     :', ring.getAttribute('transform'));
  // reset
  holder.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
  await sleep(800);
  console.log('after Home reset     :', ring.getAttribute('transform'), '|', readout.textContent);
  console.log('taiji turns with plate:', svg.querySelector('[data-ring="taiji"]').getAttribute('transform'));
  console.log('rings still aligned   :', ['mountains','trigrams','branches','taiji']
    .map(k => svg.querySelector(`[data-ring="${k}"]`).getAttribute('transform'))
    .every(t => t === 'rotate(0 300 300)'));
}

(async () => {
  await dragTest();

  // --- case 1: full birth time ---
  doc.querySelector('#f-date').value = '1995-08-17';
  doc.querySelector('#f-time').value = '14:30';
  doc.querySelector('#f-city').value = 'nyc';
  doc.querySelector('#f-dst').checked = true;
  doc.querySelector('#birth-form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));

  await sleep(100);
  console.log('loader visible right after submit:',
    doc.querySelector('#loader').classList.contains('on'));

  await sleep(2400);
  report('CASE 1 — 1995-08-17 14:30 New York (DST)');

  // --- case 2: unknown birth time ---
  doc.querySelector('#btn-back').dispatchEvent(new window.Event('click', { bubbles: true }));
  doc.querySelector('#f-notime').checked = true;
  doc.querySelector('#f-notime').dispatchEvent(new window.Event('change', { bubbles: true }));
  doc.querySelector('#f-date').value = '2000-05-05';
  doc.querySelector('#f-city').value = 'sin';
  doc.querySelector('#f-dst').checked = false;
  doc.querySelector('#birth-form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await sleep(2400);
  report('CASE 2 — 2000-05-05 unknown time, Singapore');

  console.log('\n=== ERRORS ===');
  console.log(errors.length ? errors.join('\n') : 'none');
})();
