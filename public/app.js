/* ============================================================
   FOUR PILLARS — application logic
   Chart engine: lunar-javascript (MIT, 6tail) — real ephemeris-free
   solar/lunar conversion, not placeholder data.
   ============================================================ */

(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  /* ---------------- utilities ---------------- */

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function dayOfYear(y, m, d) {
    return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  }

  /* Equation of time, in minutes. Approximate (±0.5 min), good enough for
     the two-hour pillar resolution. */
  function equationOfTime(y, m, d) {
    const N = dayOfYear(y, m, d);
    const B = (2 * Math.PI * (N - 81)) / 364;
    return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  }

  /* Convert civil clock time at a place into true local solar time.
     Two corrections: longitude offset from the zone meridian, plus the
     equation of time. */
  function toSolarTime(dateStr, timeStr, city, dst) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [h, mi] = timeStr.split(':').map(Number);

    let t = Date.UTC(y, m - 1, d, h, mi);
    if (dst) t -= 3600 * 1000;               // strip DST to reach standard time

    const lngOffset = (city.lng - city.tz) * 4;   // 4 minutes per degree
    const eot = equationOfTime(y, m, d);
    const total = lngOffset + eot;

    t += total * 60000;
    const D = new Date(t);

    return {
      y: D.getUTCFullYear(), m: D.getUTCMonth() + 1, d: D.getUTCDate(),
      h: D.getUTCHours(), mi: D.getUTCMinutes(),
      total: total, lngOffset: lngOffset, eot: eot
    };
  }

  /* ---------------- element weighting ---------------- */

  const HIDDEN_WEIGHTS = {
    1: [1.0],
    2: [0.7, 0.3],
    3: [0.6, 0.25, 0.15]
  };

  const STEM_W = 1.0;
  const BRANCH_W = 1.2;

  function weighElements(ec, includeHour) {
    const acc = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };

    const stems = [
      ec.getYearGan(), ec.getMonthGan(), ec.getDayGan()
    ];
    const branches = [
      ec.getYearHideGan(), ec.getMonthHideGan(), ec.getDayHideGan()
    ];
    if (includeHour) {
      stems.push(ec.getTimeGan());
      branches.push(ec.getTimeHideGan());
    }

    stems.forEach(g => { acc[GAN_ELEM[g]] += STEM_W; });

    branches.forEach(list => {
      const w = HIDDEN_WEIGHTS[list.length] || [1 / list.length];
      list.forEach((g, i) => { acc[GAN_ELEM[g]] += BRANCH_W * (w[i] || 0); });
    });

    const total = ELEM_ORDER.reduce((s, e) => s + acc[e], 0);
    const pct = {};
    ELEM_ORDER.forEach(e => { pct[e] = total ? (acc[e] / total) * 100 : 0; });

    return { raw: acc, pct: pct, total: total };
  }

  /* ---------------- day master strength ---------------- */

  function producerOf(el)      { return Object.keys(SHENG).find(k => SHENG[k] === el); }
  function controllerOf(el)    { return Object.keys(KE).find(k => KE[k] === el); }

  function relationOf(dm, other) {
    if (other === dm) return 'peer';
    if (SHENG[dm] === other) return 'output';
    if (KE[dm] === other) return 'wealth';
    if (KE[other] === dm) return 'officer';
    return 'resource';
  }

  function analyseStrength(dm, pct) {
    const producer = producerOf(dm);     // 印
    const output   = SHENG[dm];          // 食伤
    const wealth   = KE[dm];             // 财
    const officer  = controllerOf(dm);   // 官杀

    const support = pct[dm] + pct[producer];
    const oppose  = pct[output] + pct[wealth] + pct[officer];
    const ratio   = support / (support + oppose || 1);

    let key, label, note;
    if (ratio >= 0.58) {
      key = 'strong'; label = 'Strong';
      note = 'You have more than you need of your own element and its source. ' +
             'The work is to spend it, not to store it.';
    } else if (ratio <= 0.42) {
      key = 'weak'; label = 'Weak';
      note = 'You are running on less support than the chart around you provides. ' +
             'You borrow energy from people and places — that is a skill, and also a debt.';
    } else {
      key = 'balanced'; label = 'Balanced';
      note = 'Your chart is close to equilibrium. Nothing is forcing you in a direction, ' +
             'which is its own kind of difficulty: you have to choose.';
    }

    /* favourable element, simplified model */
    let primary, secondary;
    if (key === 'weak') {
      primary = producer; secondary = dm;              // 用印比
    } else if (key === 'strong') {
      primary = wealth;   secondary = officer;         // 用财官
    } else {
      const sorted = ELEM_ORDER.slice().sort((a, b) => pct[a] - pct[b]);
      primary = sorted[0]; secondary = sorted[1];
    }

    return {
      ratio, key, label, note,
      support, oppose,
      producer, output, wealth, officer,
      primary, secondary
    };
  }

  /* ---------------- daily line ---------------- */

  function todayInfo() {
    const now = new Date();
    const solar = Solar.fromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const lunar = solar.getLunar();
    return {
      y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate(),
      ganZhi: lunar.getDayInGanZhi(),
      lunarDay: lunar.getDayInChinese(),
      lunarMonth: lunar.getMonthInChinese()
    };
  }

  function buildDaily(dayGan, strengthKey) {
    const dm = GAN_ELEM[dayGan];
    const t = todayInfo();
    const todayStem = t.ganZhi[0];
    const rel = relationOf(dm, GAN_ELEM[todayStem]);
    const bucket = (strengthKey === 'weak') ? 'weak' : 'strong';
    const pool = DAILY[rel][bucket];
    const idx = hash(t.ganZhi + dayGan + strengthKey) % pool.length;

    const relLabel = {
      peer:'the same element as you', output:'an element you produce',
      wealth:'an element you control', officer:'an element that controls you',
      resource:'an element that produces you'
    }[rel];
    const stemEl = ELEM_NAME[GAN_ELEM[todayStem]];

    return {
      line: pool[idx],
      meta: t,
      rel: rel,
      why: `Today is <b class="gzi">${t.ganZhi}</b> — ${stemEl.toLowerCase()} on the day stem, ` +
           `against your <b>${ELEM_NAME[dm].toLowerCase()}</b> day master. ` +
           `${stemEl} is <b>${relLabel}</b>.`,
      dateLabel: `${MONTHS[t.m - 1]} ${t.d}, ${t.y} &nbsp;·&nbsp; <span class="gzi">${t.ganZhi}</span>`
    };
  }

  /* ---------------- chart computation ---------------- */

  function computeChart(input) {
    const city = CITIES.find(c => c.id === input.cityId) || CITIES[0];
    const st = toSolarTime(input.date, input.time, city, input.dst);

    const solar = Solar.fromYmdHms(st.y, st.m, st.d, st.h, st.mi, 0);
    const lunar = solar.getLunar();
    const ec = lunar.getEightChar();
    ec.setSect(2);

    const hasHour = input.hasTime;
    const dayGan = ec.getDayGan();
    const weights = weighElements(ec, hasHour);
    const strength = analyseStrength(GAN_ELEM[dayGan], weights.pct);

    /* luck pillars */
    let daYun = [], current = null;
    try {
      const yun = ec.getYun(Number(input.sex));
      daYun = yun.getDaYun();
      const nowY = new Date().getFullYear();
      for (let i = 1; i < daYun.length; i++) {
        const cur = daYun[i];
        const next = daYun[i + 1];
        const start = cur.getStartYear();
        const end = next ? next.getStartYear() - 1 : start + 9;
        if (nowY >= start && nowY <= end) { current = { gz: cur.getGanZhi(), start, end }; break; }
      }
    } catch (e) { /* non-fatal */ }

    return {
      input, city, solarTime: st, ec, lunar, solar,
      hasHour,
      dayGan, dayZhi: ec.getDayZhi(),
      weights, strength,
      daYun, current,
      pillars: [
        { key:'Year',  gan: ec.getYearGan(),  zhi: ec.getYearZhi(),  ssGan: ec.getYearShiShenGan(),  ssZhi: (ec.getYearShiShenZhi() || [])[0] },
        { key:'Month', gan: ec.getMonthGan(), zhi: ec.getMonthZhi(), ssGan: ec.getMonthShiShenGan(), ssZhi: (ec.getMonthShiShenZhi() || [])[0] },
        { key:'Day',   gan: dayGan,           zhi: ec.getDayZhi(),   ssGan: '日主',             ssZhi: (ec.getDayShiShenZhi() || [])[0] },
        { key:'Hour',  gan: ec.getTimeGan(),  zhi: ec.getTimeZhi(),  ssGan: ec.getTimeShiShenGan(),  ssZhi: (ec.getTimeShiShenZhi() || [])[0] }
      ]
    };
  }

  /* ---------------- rendering: pillars ---------------- */

  function renderPillars(c) {
    const el = $('#chart');
    const items = c.hasHour ? c.pillars : c.pillars.slice(0, 3);
    el.className = 'chart' + (c.hasHour ? '' : ' collapsed-4');
    el.innerHTML = items.map((p, i) => {
      const isDay = p.key === 'Day';
      const ge = GAN_ELEM[p.gan], ze = ZHI_ELEM[p.zhi];
      return `
      <div class="pillar${isDay ? ' is-day' : ''}">
        <div class="plabel">${p.key}</div>
        <div class="gz">
          <span class="ch w-${ge}">${p.gan}</span>
          <span class="ch w-${ze}">${p.zhi}</span>
        </div>
        <div class="pinyin">${GAN_PINYIN[p.gan]} ${GAN_PINYIN[p.zhi]}</div>
        <div class="ss">${p.ssGan}</div>
      </div>`;
    }).join('');

    if (!c.hasHour) {
      el.insertAdjacentHTML('beforeend', `
        <div class="pillar" style="grid-column:1/-1;border-right:none;border-top:1px solid var(--hair);padding:16px">
          <div class="hidden-note">Hour pillar unknown — the twelve two-hour blocks are
          what make this system precise. Below is the three-pillar chart.</div>
        </div>`);
    }
  }

  /* ---------------- rendering: radar ---------------- */

  function drawRadar(pct) {
    const cx = 150, cy = 152, R = 96;
    const angs = [-90, -18, 54, 126, 198].map(a => a * Math.PI / 180);
    const pt = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const maxP = Math.max(...ELEM_ORDER.map(e => pct[e]), 1);

    let s = `<svg viewBox="0 0 300 300" width="100%" style="display:block;overflow:visible">`;

    [0.34, 0.67, 1].forEach(f => {
      const pts = angs.map(a => pt(a, R * f).join(',')).join(' ');
      s += `<polygon points="${pts}" fill="none" stroke="#DCD5C6" stroke-width="1"/>`;
    });

    angs.forEach(a => {
      const [x, y] = pt(a, R);
      s += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#E6E0D3" stroke-width="1"/>`;
    });

    const dpts = ELEM_ORDER.map((e, i) => {
      const f = 0.08 + 0.92 * (pct[e] / maxP);
      return pt(angs[i], R * f).join(',');
    }).join(' ');
    s += `<polygon points="${dpts}" fill="rgba(166,48,30,.12)" stroke="#A6301E" stroke-width="1.4" stroke-linejoin="round"/>`;

    ELEM_ORDER.forEach((e, i) => {
      const f = 0.08 + 0.92 * (pct[e] / maxP);
      const [vx, vy] = pt(angs[i], R * f);
      s += `<circle cx="${vx}" cy="${vy}" r="3" fill="${ELEM_COLOR[e]}"/>`;
      const [lx, ly] = pt(angs[i], R + 22);
      s += `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle"
             font-family="'SF Mono',Menlo,monospace" font-size="9" letter-spacing="1.6"
             fill="${ELEM_COLOR[e]}">${ELEM_NAME[e].toUpperCase()}</text>`;
    });

    s += `</svg>`;
    $('#radar').innerHTML = s;
  }

  function renderElements(c) {
    const pct = c.weights.pct;
    const maxP = Math.max(...ELEM_ORDER.map(e => pct[e]), 1);

    drawRadar(pct);

    $('#el-bars').innerHTML = ELEM_ORDER.map(e => `
      <div class="el-row">
        <span class="el-name" style="color:${ELEM_COLOR[e]}">${ELEM_NAME[e]}</span>
        <span class="el-track"><span class="el-fill" data-w="${(pct[e] / maxP) * 100}"
              style="background:${ELEM_COLOR[e]}"></span></span>
        <span class="el-val">${pct[e].toFixed(0)}%</span>
      </div>`).join('');

    requestAnimationFrame(() => {
      document.querySelectorAll('.el-fill').forEach(f => { f.style.width = f.dataset.w + '%'; });
    });

    const s = c.strength;
    const low = ELEM_ORDER.filter(e => pct[e] < 8);
    const lowTxt = low.length
      ? `Your weakest element${low.length > 1 ? 's are' : ' is'} <b>${low.map(e => ELEM_NAME[e]).join(' and ')}</b>.`
      : `No element is absent — the chart is spread, not concentrated.`;

    $('#el-note').innerHTML =
      `${lowTxt} Your day master reads as <b>${s.label.toLowerCase()}</b> ` +
      `(${(s.support).toFixed(0)}% supporting vs ${(s.oppose).toFixed(0)}% draining). ` +
      `The element that balances you is <b>${ELEM_NAME[s.primary]}</b>` +
      (s.secondary !== s.primary ? `, with ${ELEM_NAME[s.secondary]} as support.` : '.');
  }

  /* ---------------- rendering: day master card ---------------- */

  /* slightly deepened element tones, for large glyphs on light paper */
  const GLYPH_TONE = {
    wood:'#3C5E45', fire:'#8C2717', earth:'#8E6526', metal:'#6B6B63', water:'#22394A'
  };

  function renderDayMaster(c) {
    const dm = DAY_MASTER[c.dayGan];
    const e = GAN_ELEM[c.dayGan];
    const glyph = $('#dm-glyph');
    glyph.textContent = c.dayGan;
    glyph.style.color = GLYPH_TONE[e];
    glyph.style.borderColor = ELEM_COLOR[e] + '66';
    glyph.style.background = ELEM_COLOR[e] + '0F';
    $('#dm-title').textContent = dm.title;
    $('#dm-desc').textContent = dm.desc;
    $('#dm-tags').innerHTML = dm.tags.map(t => `<span class="tag">${t}</span>`).join('') +
      `<span class="tag" style="border-color:${ELEM_COLOR[e]}66;color:${ELEM_COLOR[e]}">` +
      `<span class="gzi" style="font-size:11px;letter-spacing:0">${ELEM_ZH[e]}</span>` +
      ` · ${c.strength.label}</span>`;
  }

  /* ---------------- rendering: daily ---------------- */

  function renderDaily(c) {
    const d = buildDaily(c.dayGan, c.strength.key);
    $('#d-date').innerHTML = d.dateLabel;
    $('#d-line').textContent = '“' + d.line + '”';
    $('#d-why').innerHTML = d.why;
  }

  /* ---------------- rendering: reading ---------------- */

  function lockOverlay(label) {
    return `<div class="lockbar"><div class="lockinner">
        <svg width="14" height="17" viewBox="0 0 14 17" fill="none">
          <rect x="1" y="7" width="12" height="9" rx="1.5" stroke="#8A8275" stroke-width="1.2"/>
          <path d="M4 7V4.5a3 3 0 0 1 6 0V7" stroke="#8A8275" stroke-width="1.2" fill="none"/>
        </svg>
        <span>${label || 'In the full report'}</span>
      </div></div>`;
  }

  function renderReading(c) {
    const g = c.dayGan;
    const dm = DAY_MASTER[g];
    const el = GAN_ELEM[g];
    const er = ELEM_READING[el];
    const s = c.strength;

    const charFree = `
      <p>${dm.desc}</p>
      <p>Born on a <span class="gzi">${c.pillars[2].gan}${c.pillars[2].zhi}</span> day, in the
      <span class="gzi">${c.pillars[1].gan}${c.pillars[1].zhi}</span> month. ${s.note}</p>`;

    const chartSeed = hash(c.pillars.map(p => p.gan + p.zhi).join(''));
    const pivotAge = 26 + (chartSeed % 14);

    const charLocked = `
      <p>What this combination actually produces in a working life: you default to
      ${el === 'metal' ? 'cutting' : el === 'wood' ? 'growing' : el === 'fire' ? 'igniting' : el === 'earth' ? 'holding' : 'absorbing'}
      when under pressure — and the chart says that reflex was installed before you could
      name it. Around ${pivotAge} you will be handed a version of the thing
      you said you wanted. Whether it fits depends on a factor in your hour pillar.</p>
      <p>Your most reliable asset is not talent. It is the specific way you keep
      going after the point where most people stop — and your most reliable liability
      is that you never charge for it.</p>`;

    const workLocked = `
      <p>${er.work}</p>
      <p>${s.key === 'strong'
        ? 'Your chart runs hot. The failure mode is not laziness — it is taking on a third thing because the first two stopped being interesting. Two is your number. Not three.'
        : s.key === 'weak'
          ? 'Your chart runs cool. The failure mode is waiting for permission that is never coming, then calling the waiting patience.'
          : 'Your chart is even, which means nothing pushes you and nothing protects you. You have to build the pressure yourself.'}
      The years that change your position are keyed to your luck pillar, not your effort.</p>`;

    const loveLocked = `
      <p>${er.love}</p>
      <p>There is one specific pattern in your chart about who you choose when you are tired,
      and it is not the same person you choose when you are rested. That gap is where every
      relationship problem you have had actually lives.</p>`;

    const healthLocked = `
      <p>${er.health}</p>
      <p>Your season of depletion is not winter — it is the two months after your luck pillar
      changes. Most people blame the year. It is the transition.</p>`;

    const items = [
      { h:'Character', partial:true,  free:charFree, locked:charLocked,
        note:'Continue in the full report' },
      { h:'Work',      partial:false, locked:workLocked },
      { h:'Love',      partial:false, locked:loveLocked },
      { h:'Health',    partial:false, locked:healthLocked }
    ];

    $('#reading').innerHTML = items.map(it => {
      if (it.partial) {
        return `<div class="read-item">
          <div class="rh">${it.h}</div>
          ${it.free}
          <div class="locked" style="margin-top:20px">
            <div class="blur">${it.locked}</div>
            ${lockOverlay(it.note)}
          </div>
        </div>`;
      }
      return `<div class="read-item">
        <div class="rh">${it.h}</div>
        <div class="locked">
          <div class="blur">${it.locked}</div>
          ${lockOverlay()}
        </div>
      </div>`;
    }).join('');
  }

  /* ---------------- rendering: bracelet ---------------- */

  const BEAD_OFFSETS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

  function renderBracelet(c) {
    const f = c.strength.primary;
    const m = BRACELET_MATERIAL[f];
    const dmEl = GAN_ELEM[c.dayGan];
    const deficient = ELEM_ORDER.filter(e => c.weights.pct[e] < 8);

    $('#b-title').textContent =
      `The ${ELEM_NAME[f]} bracelet — cut to your chart`;

    const fPct = c.weights.pct[f];
    const whyLine = fPct < 10
      ? `Your chart runs lean on <b>${ELEM_NAME[f]}</b> — almost none of it.`
      : c.strength.key === 'strong'
        ? `Your chart is heavy in ${ELEM_NAME[dmEl].toLowerCase()}. <b>${ELEM_NAME[f]}</b> is what corrects it.`
        : `<b>${ELEM_NAME[f]}</b> is the element that brings your chart back to balance.`;

    $('#b-desc').innerHTML =
      `${whyLine} The stones traditionally paired with ${ELEM_NAME[f].toLowerCase()}
       are set in a single strand: <b>${m.stone}</b>. One printed card with your four
       pillars, in the box.`;

    $('#b-meta').innerHTML = [
      m.stone, `${ELEM_ZH[f]} element`, '8 mm beads', '19 cm, adjustable',
      deficient.length ? `balances ${deficient.map(e => ELEM_NAME[e]).join(' / ')}` : 'balances your chart'
    ].map(t => `<span class="tag">${t}</span>`).join('');

    /* bead art — one strand, dominant stone colour with a few accent beads */
    const beads = [];
    const cx = 68, cy = 74, r = 46;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 - Math.PI / 2;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      const accent = (i % 5 === 0);
      beads.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${accent ? 6.4 : 5.2}"
        fill="${accent ? ELEM_COLOR[dmEl] : m.color}"
        stroke="rgba(0,0,0,.14)" stroke-width=".6"/>
        <circle cx="${(x - 1.6).toFixed(1)}" cy="${(y - 1.8).toFixed(1)}" r="1.5"
        fill="rgba(255,255,255,.32)"/>`);
    }
    $('#b-art').innerHTML = `
      <svg viewBox="0 0 136 148" width="136" height="148">
        ${beads.join('')}
        <path d="M${cx},${cy + r + 6} q 21 ${0} 21 ${-18}" fill="none"/>
        <text x="${cx}" y="${cy + 2}" text-anchor="middle"
          font-family="'Iowan Old Style',Georgia,serif" font-size="20"
          fill="${m.color}" opacity=".85">${ELEM_ZH[f]}</text>
      </svg>`;
  }

  /* ---------------- rendering: head ---------------- */

  function renderHead(c) {
    const dm = DAY_MASTER[c.dayGan];
    $('#r-title').textContent = dm.title + '.';

    const d = c.input.date.split('-');
    const dt = `${Number(d[2])} ${MONTHS[Number(d[1]) - 1]} ${d[0]}`;
    const tm = c.hasHour ? c.input.time : 'time unknown';
    const off = c.solarTime.total;
    const offTxt = Math.abs(off) < 1.5
      ? 'solar time ≈ clock time'
      : `solar time ${off > 0 ? '+' : '−'}${Math.abs(off).toFixed(0)} min`;

    const bits = [
      `${dt}, ${tm}`,
      c.city.name,
      offTxt
    ];
    if (c.current) bits.push(`cycle ${c.current.gz} · ${c.current.start}–${c.current.end}`);

    $('#r-meta').innerHTML = bits.map(b => `<span>${b}</span>`).join('');
  }

  /* ---------------- flow ---------------- */

  function showResult(c) {
    renderHead(c);
    renderPillars(c);
    renderElements(c);
    renderDayMaster(c);
    renderDaily(c);
    if (typeof ALMANAC !== 'undefined') ALMANAC.render(c);
    renderReading(c);
    renderBracelet(c);

    $('#screen-intro').classList.remove('active');
    $('#screen-result').classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });

    const reveals = document.querySelectorAll('#screen-result .reveal');
    reveals.forEach(r => r.classList.remove('in'));
    reveals.forEach((r, i) => {
      setTimeout(() => r.classList.add('in'), 80 + i * 90);
    });
  }

  function backToForm() {
    $('#screen-result').classList.remove('active');
    $('#screen-intro').classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ---------------- toast ---------------- */

  let toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.style.cssText =
        'position:fixed;left:50%;bottom:34px;transform:translate(-50%,20px);' +
        'background:#17150F;color:#F6F4EE;padding:13px 22px;border-radius:3px;' +
        'font-size:12.5px;letter-spacing:.06em;z-index:99;opacity:0;' +
        'transition:opacity .25s,transform .25s;max-width:90vw;text-align:center;' +
        'font-family:-apple-system,BlinkMacSystemFont,sans-serif;';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    requestAnimationFrame(() => {
      toastEl.style.opacity = '1';
      toastEl.style.transform = 'translate(-50%,0)';
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translate(-50%,20px)';
    }, 2600);
  }

  /* ---------------- init ---------------- */

  function init() {
    /* --- draw the luopan --- */
    const holder = $('#hero-compass');
    if (holder && typeof buildCompass === 'function') {
      holder.innerHTML = buildCompass({});
      if (typeof LUOPAN !== 'undefined') {
        LUOPAN.enhance(holder, {
          readout: $('#cc-bearing'),
          hint: $('#compass-hint')
        });
      }
    }
    const loaderCompass = $('#loader-compass');
    if (loaderCompass && typeof buildLoadingCompass === 'function') {
      loaderCompass.innerHTML = buildLoadingCompass();
    }

    /* cities */
    const sel = $('#f-city');
    sel.innerHTML = CITIES.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    sel.value = 'nyc';

    /* default date: 30 years ago today */
    const d = new Date();
    d.setFullYear(d.getFullYear() - 30);
    $('#f-date').value =
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    /* unknown-time toggle */
    const notime = $('#f-notime');
    const fieldTime = $('#field-time');
    const toggleTime = () => {
      fieldTime.classList.toggle('disabled', notime.checked);
      $('#f-time').disabled = notime.checked;
    };
    notime.addEventListener('change', toggleTime);
    toggleTime();

    /* submit -> spin the compass -> reveal the chart */
    let busy = false;
    $('#birth-form').addEventListener('submit', e => {
      e.preventDefault();
      if (busy) return;

      const dateVal = $('#f-date').value;
      if (!dateVal) { toast('Enter a date of birth.'); return; }

      const input = {
        date: dateVal,
        time: $('#f-time').value || '12:00',
        cityId: $('#f-city').value,
        sex: $('#f-sex').value,
        hasTime: !notime.checked,
        dst: $('#f-dst').checked
      };

      let chart = null;
      try {
        chart = computeChart(input);
      } catch (err) {
        console.error(err);
        toast('Could not compute that chart — check the date.');
        return;
      }

      busy = true;
      const loader = $('#loader');
      loader.classList.add('on');
      loader.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';

      const settle = () => {
        loader.classList.remove('on');
        loader.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        busy = false;
      };

      /* let the rings turn one full beat before handing over */
      setTimeout(() => {
        try {
          showResult(chart);
          window.__chart = chart;
        } catch (err) {
          console.error(err);
          toast('Something went wrong drawing the chart.');
        }
        setTimeout(settle, 320);
      }, 1900);
    });

    $('#btn-back').addEventListener('click', backToForm);

    /* paywall + add-on (prototype: no payment wired) */
    document.querySelectorAll('[data-plan]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.plan;
        const label = { report:'Full report · $4.99', annual:'Annual + bracelet · $79', monthly:'Monthly · $9.99' }[p];
        toast(`${label} — checkout not wired in this build.`);
      });
    });

    $('#b-add').addEventListener('click', () => {
      toast('Bracelet added to a test order — no checkout in this build.');
    });
  }

  /* expose pure functions for testing / inspection */
  globalThis.FP = {
    toSolarTime, weighElements, analyseStrength, computeChart,
    relationOf, buildDaily, todayInfo, equationOfTime
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
