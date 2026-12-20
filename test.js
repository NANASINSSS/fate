/* Verification harness — runs the exact same engine + logic in Node */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, 'public');
for (const f of ['vendor/lunar.js', 'data.js', 'app.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}

const FP = globalThis.FP;
const pad = (s, n) => String(s).padEnd(n);

console.log('=== 1. solar time correction ===');
const cases = [
  ['1979-11-30', '23:30', 'nyc', false],
  ['1995-08-17', '14:30', 'nyc', true],
  ['1995-08-17', '14:30', 'hkg', false],
  ['1995-08-17', '14:30', 'bjs', false],
  ['1995-08-17', '14:30', 'sin', false],
];
for (const [d, t, c, dst] of cases) {
  const city = CITIES.find(x => x.id === c);
  const r = FP.toSolarTime(d, t, city, dst);
  console.log(
    pad(`${d} ${t} ${c}${dst ? ' (DST)' : ''}`, 34),
    '->', `${r.y}-${String(r.m).padStart(2,'0')}-${String(r.d).padStart(2,'0')} ${String(r.h).padStart(2,'0')}:${String(r.mi).padStart(2,'0')}`,
    `| lng ${r.lngOffset >= 0 ? '+' : ''}${r.lngOffset.toFixed(1)}m`,
    `eot ${r.eot >= 0 ? '+' : ''}${r.eot.toFixed(1)}m`
  );
}

console.log('\n=== 2. chart + element weights ===');
const samples = [
  { date:'1995-08-17', time:'14:30', cityId:'nyc', sex:'1', hasTime:true,  dst:true  },
  { date:'1979-11-30', time:'23:30', cityId:'nyc', sex:'0', hasTime:true,  dst:false },
  { date:'2000-05-05', time:'12:00', cityId:'sin', sex:'1', hasTime:false, dst:false },
  { date:'1988-02-14', time:'06:15', cityId:'lon', sex:'0', hasTime:true,  dst:false },
  { date:'1961-09-03', time:'03:40', cityId:'tyo', sex:'1', hasTime:true,  dst:false },
];

for (const s of samples) {
  const c = FP.computeChart(s);
  const p = c.pillars.map(x => x.gan + x.zhi).join(' ');
  const pcts = ELEM_ORDER.map(e => `${ELEM_NAME[e][0]}${c.weights.pct[e].toFixed(0)}`).join(' ');
  const sum = ELEM_ORDER.reduce((a, e) => a + c.weights.pct[e], 0);
  console.log(
    `${s.date} ${s.cityId.padEnd(4)} | ${c.hasHour ? p : p.split(' ').slice(0,3).join(' ') + ' --'}`,
    `| DM ${c.dayGan}${GAN_ELEM[c.dayGan][0].toUpperCase()}`,
    `| ${c.strength.label.padEnd(8)} ${(c.strength.ratio*100).toFixed(0)}%`,
    `| use ${ELEM_NAME[c.strength.primary].padEnd(5)}`,
    `| ${pcts} sum=${sum.toFixed(1)}`
  );
}

console.log('\n=== 3. daily line (deterministic per day) ===');
const c0 = FP.computeChart(samples[0]);
const d1 = FP.buildDaily(c0.dayGan, c0.strength.key);
const d2 = FP.buildDaily(c0.dayGan, c0.strength.key);
console.log('day:', d1.meta.ganZhi, '| relation:', d1.rel, '| stable:', d1.line === d2.line);
console.log('line:', d1.line);
console.log('why :', d1.why.replace(/<[^>]+>/g, ''));

console.log('\n=== 4. relation table sanity ===');
for (const g of ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']) {
  const dm = GAN_ELEM['甲'];
  const rel = FP.relationOf(dm, GAN_ELEM[g]);
  process.stdout.write(`${g}:${rel}  `);
}
console.log('\n');

console.log('=== 5. unknown-time path ===');
const c1 = FP.computeChart(samples[2]);
console.log('hasHour:', c1.hasHour, '| pillars rendered:', c1.hasHour ? 4 : 3,
            '| weights total:', c1.weights.total.toFixed(1), '(should be 3*(1.0+1.2)=6.6)');
