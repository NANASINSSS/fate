/* ============================================================
   FOUR PILLARS — full report generator (zero-dependency)
   Builds a printable report from the computed chart.
   PDF = browser print dialog ("Save as PDF") with @media print
   styles in style.css. No third-party PDF library.
   Free preview: cover + chart + character chapter.
   Full report: all chapters, unlocked only after Gumroad
   license-key verification succeeds (never fakes payment).
   ============================================================ */
(function () {
  'use strict';

  var GUMROAD_REPORT_URL = 'https://howlstone58515.gumroad.com/l/qrpkjz';
  /* TODO(owner): in Gumroad, open the product Content page, Insert ->
     License key, then copy the product_id shown in that block here.
     Products created on/after 2023-01-09 require product_id for
     verification; product_permalink alone will not verify. */
  var GUMROAD_PRODUCT_ID = '';
  var GUMROAD_PRODUCT_PERMALINK = 'qrpkjz';
  var LICENSE_STORAGE_KEY = 'fp_gumroad_license_key';
  var licenseVerified = false;

  var TEN_GOD_EN = {
    '比肩': 'Companion', '劫财': 'Rival', '食神': 'Creator', '伤官': 'Rebel',
    '偏财': 'Opportunist', '正财': 'Steward', '七杀': 'Challenger', '正官': 'Authority',
    '偏印': 'Outsider', '正印': 'Mentor', '日主': 'Day Master'
  };
  var TEN_GOD_NOTE = {
    Companion: 'peers, self-reliance, and the people who mirror you',
    Rival: 'competition, appetite, and money that moves fast',
    Creator: 'expression, craft, and making things for pleasure',
    Rebel: 'talent that refuses the official channel',
    Opportunist: 'windfalls, networks, and income that is not a salary',
    Steward: 'steady income, property, and keeping what you earn',
    Challenger: 'pressure, ambition, and opponents who sharpen you',
    Authority: 'rules, reputation, and institutions',
    Outsider: 'unconventional learning and solitary insight',
    Mentor: 'study, protection, and people who teach you'
  };

  var ELEM_GUIDE = {
    wood:  { colors: 'greens and teals', direction: 'east', habit: 'morning walks among trees, stretching, starting things in spring', avoid: 'stagnation — long stillness turns growth into tension' },
    fire:  { colors: 'reds and warm oranges', direction: 'south', habit: 'sunlight early in the day, social warmth, finishing one thing before igniting the next', avoid: 'burning the reserve: late nights stacked on late nights' },
    earth: { colors: 'ochres, browns and warm yellows', direction: 'centre / southwest', habit: 'regular meals, routines you can stand on, time with people who ground you', avoid: 'carrying everyone else\u2019s weight without saying so' },
    metal: { colors: 'whites, greys and metallic tones', direction: 'west', habit: 'editing your space, breathwork, saying the precise thing once', avoid: 'contraction — shallow breathing and unspoken criticism' },
    water: { colors: 'deep blues and blacks', direction: 'north', habit: 'stillness near water, journaling, sleep treated as maintenance', avoid: 'absorbing every mood in the room as if it were yours' }
  };

  var STRENGTH_COPY = {
    strong: {
      character: 'Your day master is well supported by the chart around it, which in this system reads as surplus: more of your own element, and more of what feeds it, than the rest of the chart can spend. People with this pattern rarely lack drive. Their recurring problem is direction — energy spent proving, competing, or carrying, when the chart is asking for output and results instead.',
      work: 'A strong chart earns by spending: producing, selling, deciding, finishing. Roles where you only maintain or only advise will feel like a cage within a year. Price your work, publish your work, and let the surplus convert into visible results.',
      love: 'You bring a lot of weather into a relationship. The right partner is not someone who matches your intensity but someone whose presence gives it somewhere to go — shared projects, shared ambition, a life being built rather than feelings being managed.',
      health: 'Surplus that is not spent turns inward as restlessness, irritability, or tension. In traditional terms this is a chart that needs discharge: vigorous exercise, honest output, and fewer unfinished loops.'
    },
    weak: {
      character: 'Your day master is lightly supported by the chart around it, which in this system reads as leverage: you run on borrowed energy — from people, places, mentors, and timing. That is not fragility. It is a chart built for alliance rather than solo effort, and it punishes isolation more than it punishes rest.',
      work: 'A weak chart earns by positioning: the right team, the right patron, the right niche where your sensitivity is the product. Solo heroics drain you; embedded expertise compounds. Choose environments the way other people choose strategies.',
      love: 'You merge easily and recover slowly. The right partner is steady rather than exciting — someone whose nervous system you can borrow without having to perform for it. Watch the pattern of choosing people when you are tired; that is when this chart chooses badly.',
      health: 'Your reserve is the thing to protect. Sleep, regular food, and recovery scheduled before you need it — in traditional terms, this chart is restored by its resource element and drained by over-commitment.'
    },
    balanced: {
      character: 'Your day master sits close to equilibrium with the chart around it. Nothing is forcing you and nothing is rescuing you, which makes this the chart of choice: outcomes here track decisions more than temperament. The shadow side is drift — an even chart can spend years being fine.',
      work: 'A balanced chart can do most kinds of work, so the question is not fit but focus. Pick the arena where compounding is possible and stay longer than feels natural. Your advantage is range; your risk is sampling.',
      love: 'You adapt to partners, which means the partner effectively sets the climate. Choose for character and steadiness rather than chemistry alone — you will become a version of whoever you live with.',
      health: 'No single system dominates the traditional reading, so maintenance is the whole game: sleep, movement, and not letting any one season of overwork become the permanent arrangement.'
    }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function dominantTenGods(c) {
    var counts = {};
    c.pillars.forEach(function (p) {
      [p.ssGan, p.ssZhi].forEach(function (ss) {
        var en = TEN_GOD_EN[ss];
        if (en && en !== 'Day Master') counts[en] = (counts[en] || 0) + 1;
      });
    });
    return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })
      .map(function (k) { return { name: k, count: counts[k] }; });
  }

  /* sexagenary year pillar: 1984 = 甲子 */
  var STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  function yearGanZhi(y) {
    var i = ((y - 1984) % 60 + 60) % 60;
    return STEMS[i % 10] + BRANCHES[i % 12];
  }

  function luckRows(c) {
    var rows = [];
    try {
      var nowY = new Date().getFullYear();
      for (var i = 1; i < c.daYun.length && rows.length < 8; i++) {
        var cur = c.daYun[i], next = c.daYun[i + 1];
        var start = cur.getStartYear();
        var end = next ? next.getStartYear() - 1 : start + 9;
        if (end < nowY - 10) continue;
        rows.push({ gz: cur.getGanZhi(), start: start, end: end, current: nowY >= start && nowY <= end });
      }
    } catch (e) { /* non-fatal */ }
    return rows;
  }

  function chapter(num, zh, title, bodyHtml, locked) {
    return '<section class="rp-page' + (locked ? ' rp-locked' : '') + '">' +
      '<div class="rp-ch-head"><span class="rp-num">' + num + '</span>' +
      '<span class="rp-zh">' + zh + '</span><h2>' + title + '</h2></div>' +
      (locked
        ? '<div class="rp-blur" aria-hidden="true">' + bodyHtml + '</div>' +
          '<div class="rp-lock-note">🔒 In the full report — unlock below to read this chapter and download the complete PDF.</div>'
        : bodyHtml) +
      '</section>';
  }

  function buildReport(c, full) {
    var dm = DAY_MASTER[c.dayGan];
    var el = GAN_ELEM[c.dayGan];
    var er = ELEM_READING[el];
    var s = c.strength;
    var sc = STRENGTH_COPY[s.key];
    var pct = c.weights.pct;
    var gods = dominantTenGods(c);
    var topGod = gods[0], secondGod = gods[1];
    var guide = ELEM_GUIDE[s.primary];
    var nowY = new Date().getFullYear();
    var sorted = ELEM_ORDER.slice().sort(function (a, b) { return pct[b] - pct[a]; });
    var strongest = sorted[0], weakest = sorted[sorted.length - 1];
    var pillarTxt = c.pillars.map(function (p) { return p.gan + p.zhi; }).join(' · ');

    var cover =
      '<section class="rp-page rp-cover">' +
      '<div class="rp-seal">四柱<br>八字</div>' +
      '<p class="rp-eyebrow">FOUR PILLARS · FULL REPORT</p>' +
      '<h1>' + esc(dm.title) + '</h1>' +
      '<p class="rp-cover-sub">Born ' + esc(c.input.date) + (c.hasHour ? ', ' + esc(c.input.time) : ', time unknown') +
      ' · ' + esc(c.city.name) + '</p>' +
      '<p class="rp-cover-pillars">' + pillarTxt + '</p>' +
      '<p class="rp-cover-note">True-solar-time correction applied (' +
      (c.solarTime.total >= 0 ? '+' : '−') + Math.abs(c.solarTime.total).toFixed(0) +
      ' minutes). Written against your specific chart: day master, element balance, ten gods, and luck cycles.</p>' +
      '<p class="rp-disc">For entertainment and self-reflection only. This report describes traditional symbolic patterns; it does not predict events and is not medical, legal, or financial advice.</p>' +
      '</section>';

    var chartChapter = chapter('01', '命盘', 'Your chart at a glance',
      '<table class="rp-table"><tr><th></th>' + c.pillars.map(function (p) { return '<th>' + p.key + '</th>'; }).join('') + '</tr>' +
      '<tr><td>Stem / branch</td>' + c.pillars.map(function (p) {
        return '<td class="rp-gz">' + p.gan + p.zhi + '<br><small>' + GAN_PINYIN[p.gan] + ' ' + GAN_PINYIN[p.zhi] + '</small></td>'; }).join('') + '</tr>' +
      '<tr><td>Ten god (stem)</td>' + c.pillars.map(function (p) {
        return '<td>' + esc(TEN_GOD_EN[p.ssGan] || p.ssGan) + '</td>'; }).join('') + '</tr></table>' +
      '<p>Your day master is <b>' + c.dayGan + ' (' + GAN_PINYIN[c.dayGan] + ')</b> — ' + esc(dm.title) +
      ', ' + GAN_YINYANG[c.dayGan].toLowerCase() + ' ' + ELEM_NAME[el].toLowerCase() + '. ' + esc(dm.desc) + '</p>' +
      '<p>Element balance: ' + ELEM_ORDER.map(function (e) {
        return ELEM_NAME[e] + ' ' + pct[e].toFixed(0) + '%'; }).join(' · ') +
      '. The chart reads as <b>' + s.label.toLowerCase() + '</b> (' + s.support.toFixed(0) +
      '% supporting vs ' + s.oppose.toFixed(0) + '% draining). The element that balances you is <b>' +
      ELEM_NAME[s.primary] + '</b>' + (s.secondary !== s.primary ? ', supported by ' + ELEM_NAME[s.secondary] : '') + '.</p>' +
      (topGod ? '<p>Your most prominent ten god is <b>' + topGod.name + '</b> — ' + TEN_GOD_NOTE[topGod.name] +
        (secondGod ? ' — followed by <b>' + secondGod.name + '</b> (' + TEN_GOD_NOTE[secondGod.name] + ')' : '') +
        '. These two themes colour every chapter that follows.</p>' : ''));

    var character = chapter('02', '性格', 'Character',
      '<p>' + esc(dm.desc) + '</p><p>' + sc.character + '</p>' +
      '<p>Your strongest element is <b>' + ELEM_NAME[strongest] + '</b> (' + pct[strongest].toFixed(0) +
      '%): it is the first thing people meet in you, and the thing you overuse under pressure. Your lightest is <b>' +
      ELEM_NAME[weakest] + '</b> (' + pct[weakest].toFixed(0) + '%): expect to borrow that quality from partners, ' +
      'places, and routines rather than generating it on demand.</p>' +
      '<p>Tags for this day master: ' + dm.tags.join(' · ') + '. Read them as tendencies to reflect on, not verdicts.</p>');

    var work = chapter('03', '事业', 'Work & money',
      '<p>' + esc(er.work) + '</p><p>' + sc.work + '</p>' +
      (topGod ? '<p>With <b>' + topGod.name + '</b> prominent (' + TEN_GOD_NOTE[topGod.name] +
        '), your working life keeps returning to that theme whether you plan it or not. Build the plan around it instead of against it.</p>' : '') +
      '<p>Money pattern in this system: the element you control is <b>' + ELEM_NAME[s.wealth] +
      '</b> (' + pct[s.wealth].toFixed(0) + '% of the chart). ' +
      (pct[s.wealth] >= 20 ? 'It is well represented — opportunities to earn show up; the discipline is keeping and compounding them.'
        : 'It is lightly represented — income tends to arrive through people and timing rather than sheer volume, so relationships are part of the business model.') +
      '</p><p>Reflection prompt: where are you currently spending ' + ELEM_NAME[el].toLowerCase() +
      ' energy on work that does not return ' + ELEM_NAME[s.primary].toLowerCase() + ' balance?</p>',
      !full);

    var love = chapter('04', '感情', 'Love & relationships',
      '<p>' + esc(er.love) + '</p><p>' + sc.love + '</p>' +
      '<p>In traditional reading, the partner element for a ' + ELEM_NAME[el].toLowerCase() +
      ' day master is associated with <b>' + ELEM_NAME[c.input.sex === '1' ? s.wealth : s.officer] +
      '</b>. Treat that as a symbolic pointer: you are drawn to people who embody that quality, and friction starts when you expect them to supply it permanently.</p>' +
      '<p>Reflection prompt: who do you choose when you are rested, and who do you choose when you are tired? ' +
      'The gap between those two answers is where this chart asks you to look.</p>',
      !full);

    var health = chapter('05', '健康', 'Health & energy',
      '<p>' + esc(er.health) + '</p><p>' + sc.health + '</p>' +
      '<p>Traditionally, ' + ELEM_NAME[el].toLowerCase() + ' charts are associated with ' +
      ({ wood: 'the liver system, tendons, and tension patterns', fire: 'the heart system, circulation, and sleep',
         earth: 'digestion and worry held in the stomach', metal: 'the lungs, skin, and breath',
         water: 'the kidneys, lower back, and deep reserves' })[el] +
      '. This is symbolic correspondence from a traditional system, not a diagnosis — for anything physical, see a clinician.</p>' +
      '<p>Your balancing element is ' + ELEM_NAME[s.primary] + ': ' + guide.habit + '. Watch for ' + guide.avoid + '.</p>',
      !full);

    var luck = luckRows(c);
    var luckBody = '<p>Luck pillars (大运) move in ten-year chapters. Each one brings a stem and branch whose elements ' +
      'interact with your day master — read them as seasons to plan with, not fates to obey.</p>';
    if (luck.length) {
      luckBody += '<table class="rp-table"><tr><th>Years</th><th>Pillar</th><th>Elements</th><th></th></tr>' +
        luck.map(function (r) {
          var ge = GAN_ELEM[r.gz[0]], ze = ZHI_ELEM[r.gz[1]];
          return '<tr' + (r.current ? ' class="rp-current"' : '') + '><td>' + r.start + '–' + r.end +
            '</td><td class="rp-gz">' + r.gz + '</td><td>' + ELEM_NAME[ge] + ' / ' + ELEM_NAME[ze] +
            '</td><td>' + (r.current ? '← you are here' : '') + '</td></tr>';
        }).join('') + '</table>';
    }
    luckBody += '<p>Coming years (流年): ' + [0, 1, 2, 3, 4].map(function (i) {
      var y = nowY + i, gz = yearGanZhi(y);
      return y + ' ' + gz + ' (' + ELEM_NAME[GAN_ELEM[gz[0]]].toLowerCase() + ')';
    }).join(' · ') + '. Years whose stem element is your balancing element (' + ELEM_NAME[s.primary] +
      ') traditionally read as supportive; years heavy in your strongest element (' + ELEM_NAME[strongest] +
      ') ask for discharge and output rather than accumulation.</p>';
    var luckChapter = chapter('06', '大运', 'Luck cycles & timing', luckBody, !full);

    var guidance = chapter('07', '五行', 'Element guidance',
      '<p>Your balancing element is <b>' + ELEM_NAME[s.primary] + ' (' + ELEM_ZH[s.primary] + ')</b>' +
      (s.secondary !== s.primary ? ', with <b>' + ELEM_NAME[s.secondary] + '</b> as support' : '') +
      '. In the traditional system, leaning toward this element — in environment, colour, direction, and habit — ' +
      'is how a chart like yours is steadied. Treat these as reflective prompts and aesthetic choices, not remedies.</p>' +
      '<table class="rp-table">' +
      '<tr><td>Colours</td><td>' + guide.colors + '</td></tr>' +
      '<tr><td>Direction</td><td>' + guide.direction + '</td></tr>' +
      '<tr><td>Restoring habit</td><td>' + guide.habit + '</td></tr>' +
      '<tr><td>Pattern to watch</td><td>' + guide.avoid + '</td></tr></table>' +
      '<p>Element order in your chart, strongest to lightest: ' +
      sorted.map(function (e) { return ELEM_NAME[e] + ' ' + pct[e].toFixed(0) + '%'; }).join(' → ') + '.</p>',
      !full);

    var closing = chapter('08', '结语', 'Closing',
      '<p>You are not a sun sign. You are a ' + esc(dm.title.toLowerCase()) + ' day master in a ' +
      s.label.toLowerCase() + ' chart, balanced by ' + ELEM_NAME[s.primary].toLowerCase() +
      (topGod ? ', with ' + topGod.name.toLowerCase() + ' as a recurring theme' : '') +
      '. Use this report the way it was written: as a mirror for reflection, a vocabulary for patterns ' +
      'you already half-recognise, and a prompt for better questions — not as a script.</p>' +
      '<p class="rp-disc"><b>Disclaimer.</b> Four Pillars is a traditional Chinese system of correspondence ' +
      'offered for entertainment and self-reflection only. It is not a science, does not predict events, ' +
      'and is not a substitute for medical, legal, or financial advice. Generated ' +
      new Date().toISOString().slice(0, 10) + ' · Four Pillars.</p>',
      !full);

    return cover + chartChapter + character + work + love + health + luckChapter + guidance + closing;
  }

  /* ---------------- UI wiring ---------------- */

  function ensureContainers() {
    if (!document.getElementById('report-preview')) {
      var paywallBlock = document.querySelector('.paywall');
      var host = paywallBlock ? paywallBlock.parentElement : document.querySelector('#screen-result .wrap');
      var preview = document.createElement('div');
      preview.id = 'report-preview';
      preview.className = 'report-preview';
      preview.hidden = true;
      host.parentElement.insertBefore(preview, host);
      var printArea = document.createElement('div');
      printArea.id = 'report-print';
      document.body.appendChild(printArea);
    }
  }

  function showPreview() {
    var c = window.__chart;
    if (!c) return;
    ensureContainers();
    var full = licenseVerified;
    var preview = document.getElementById('report-preview');
    preview.innerHTML =
      '<div class="rp-preview-bar"><b>' + (full ? 'Full report — unlocked' : 'Full report — free preview') + '</b>' +
      '<span>' + (full ? 'Every chapter is open. Print or save the complete report as PDF.'
        : 'Cover, chart and chapter openings are free. Unlock for every chapter + PDF download.') + '</span>' +
      '<button type="button" class="pbtn" id="rp-print-preview">' +
      (full ? 'Print / save full report as PDF' : 'Print / save preview as PDF') + '</button></div>' +
      buildReport(c, full);
    preview.hidden = false;
    preview.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('rp-print-preview').addEventListener('click', function () { printReport(licenseVerified); });
  }

  function printReport(full) {
    var c = window.__chart;
    if (!c) return;
    ensureContainers();
    document.getElementById('report-print').innerHTML = buildReport(c, full);
    document.body.classList.add('printing-report');
    var cleanup = function () { document.body.classList.remove('printing-report'); };
    window.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(cleanup, 60000);
    window.print();
  }

  function setLicenseNote(msg) {
    var note = document.getElementById('license-note');
    if (note) note.textContent = msg;
  }

  function unlockClick() {
    window.open(GUMROAD_REPORT_URL, '_blank', 'noopener');
    setLicenseNote('Checkout opened on Gumroad ($4.99). After paying, come back here and enter the ' +
      'license key from your Gumroad receipt to unlock every chapter.');
    var input = document.getElementById('f-license-key');
    if (input) input.focus();
  }

  /* Gumroad license verification is a public endpoint and Gumroad's
     help centre confirms it can be called from the browser (CORS *).
     increment_uses_count=false so re-checks never burn uses. */
  function verifyLicense(key) {
    var body = new URLSearchParams();
    if (GUMROAD_PRODUCT_ID) body.set('product_id', GUMROAD_PRODUCT_ID);
    else body.set('product_permalink', GUMROAD_PRODUCT_PERMALINK);
    body.set('license_key', key);
    body.set('increment_uses_count', 'false');
    return fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  function applyLicenseResult(key, result) {
    var data = result.data || {};
    var purchase = data.purchase || {};
    if (result.status === 200 && data.success && !purchase.refunded &&
        !purchase.disputed && !purchase.chargebacked) {
      licenseVerified = true;
      try { localStorage.setItem(LICENSE_STORAGE_KEY, key); } catch (e) { /* private mode */ }
      setLicenseNote('License verified — full report unlocked. Thank you!');
      if (window.__chart) showPreview();
      return true;
    }
    licenseVerified = false;
    if (purchase.refunded || purchase.disputed || purchase.chargebacked) {
      setLicenseNote('This purchase was refunded or disputed, so the full report stays locked. ' +
        'If that is a mistake, contact us via the Contact page.');
    } else if (result.status === 404) {
      setLicenseNote('That license key could not be verified for this report. Check it against your ' +
        'Gumroad receipt (including dashes) and try again.');
    } else {
      setLicenseNote('Verification is temporarily unavailable. Your key has not been charged or used — please try again in a moment.');
    }
    return false;
  }

  function licenseSubmit(ev) {
    ev.preventDefault();
    var input = document.getElementById('f-license-key');
    var key = input ? input.value.trim() : '';
    if (!key) { setLicenseNote('Paste the license key from your Gumroad receipt first.'); return; }
    setLicenseNote('Verifying with Gumroad…');
    verifyLicense(key).then(function (result) {
      applyLicenseResult(key, result);
    }).catch(function () {
      setLicenseNote('Could not reach Gumroad to verify. Check your connection and try again — nothing has been charged.');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var previewBtn = document.getElementById('btn-report-preview');
    if (previewBtn) previewBtn.addEventListener('click', showPreview);
    var unlockBtn = document.getElementById('btn-report-unlock');
    if (unlockBtn) unlockBtn.addEventListener('click', unlockClick);
    var form = document.getElementById('license-form');
    if (form) form.addEventListener('submit', licenseSubmit);
    /* Returning buyer: re-verify the stored key with Gumroad rather
       than trusting a local "paid" flag. */
    var saved = null;
    try { saved = localStorage.getItem(LICENSE_STORAGE_KEY); } catch (e) { /* ignore */ }
    if (saved) {
      var input = document.getElementById('f-license-key');
      if (input) input.value = saved;
      verifyLicense(saved).then(function (result) {
        var data = result.data || {}, purchase = data.purchase || {};
        if (result.status === 200 && data.success && !purchase.refunded &&
            !purchase.disputed && !purchase.chargebacked) {
          licenseVerified = true;
          setLicenseNote('License verified — full report unlocked. Thank you!');
        }
      }).catch(function () { /* stay locked until verified */ });
    }
  });

  globalThis.FP_REPORT = { buildReport: buildReport, showPreview: showPreview, printReport: printReport };
})();
