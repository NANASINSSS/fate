/* ============================================================
   THE ALMANAC  ·  黄历
   Daily almanac data comes from lunar-javascript (real 通书 rules:
   建除十二神, 值神黄黑道, 冲煞, 彭祖百忌, 时辰吉凶).

   The differentiation is the second half: the classical almanac is
   written for eight billion people at once. This one is read against
   your chart, and the two are allowed to disagree.
   ============================================================ */

const ALMANAC = (function () {
  'use strict';

  const ZHI = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  const ANIMAL = ['Rat','Ox','Tiger','Rabbit','Dragon','Snake',
                  'Horse','Goat','Monkey','Rooster','Dog','Pig'];

  /* ---------------- terminology ----------------
     The single worst part of every English bazi product is the
     glossary dump. These are written as actions, not as terms. */

  const TERMS = {
    '祭祀': 'Offerings',
    '祈福': 'Praying for something',
    '求嗣': 'Trying for a child',
    '开光': 'Consecrating an object',
    '塑绘': 'Making an image',
    '斋醮': 'Ritual fasting',
    '酬神': 'Thanking the gods',
    '谢土': 'Closing out a build',
    '拆卸': 'Taking something apart',
    '修造': 'Renovation',
    '动土': 'Breaking ground',
    '上梁': 'Raising a beam',
    '起基': 'Laying foundations',
    '竖柱': 'Raising pillars',
    '安门': 'Hanging a door',
    '盖屋': 'Roofing',
    '作灶': 'Setting a stove',
    '造仓': 'Building storage',
    '开渠': 'Digging channels',
    '平治道涂': 'Repairing a road',
    '栽种': 'Planting',
    '破土': 'Breaking earth for a grave',
    '安葬': 'Burial',
    '修坟': 'Tending a grave',
    '移柩': 'Moving a coffin',
    '入殓': 'Placing the body',
    '成服': 'Taking up mourning',
    '除服': 'Setting mourning down',
    '立碑': 'Setting a headstone',
    '嫁娶': 'Marriage',
    '订婚': 'Engagement',
    '纳采': 'Sending the proposal',
    '订盟': 'Formalising an alliance',
    '进人口': 'Adding someone to the household',
    '入宅': 'Moving in',
    '移徙': 'Moving house',
    '安床': 'Setting a bed',
    '出行': 'Travel',
    '赴任': 'Taking a new post',
    '上任': 'Starting the job',
    '开市': 'Opening a business',
    '交易': 'Signing a deal',
    '立券': 'Putting it in writing',
    '纳财': 'Collecting what you are owed',
    '出货财': 'Letting goods go',
    '开仓': 'Opening the stores',
    '置产': 'Buying property',
    '求财': 'Chasing money',
    '见贵': 'Meeting someone senior',
    '会亲友': 'Seeing friends',
    '解除': 'Clearing something out',
    '沐浴': 'Washing it off',
    '理发': 'Haircut',
    '裁衣': 'Tailoring',
    '冠笄': 'Coming of age',
    '整手足甲': 'Grooming',
    '词讼': 'Going to law',
    '求医': 'Seeing a doctor',
    '治病': 'Treatment',
    '针灸': 'Acupuncture',
    '教牛马': 'Training animals',
    '牧养': 'Keeping livestock',
    '纳畜': 'Taking in an animal',
    '捕捉': 'Catching something',
    '畋猎': 'Hunting',
    '结网': 'Setting a net',
    '塞穴': 'Sealing a hole',
    '补垣': 'Repairing a wall',
    '破屋': 'Tearing something down',
    '坏垣': 'Knocking down a wall',
    '造船': 'Building a boat',
    '乘船': 'Crossing water',
    '经络': 'Laying lines',
    '酝酿': 'Starting a ferment',
    '扫舍': 'Clearing the house',
    '伐木': 'Felling a tree',
    '掘井': 'Digging a well',
    '造庙': 'Building a shrine',
    '诸事不宜': 'Nothing of consequence',
    '安香':'Setting incense','出火':'Moving the hearth fire','安机械':'Installing machinery',
    '定磉':'Setting foundation stones','开光':'Consecrating an object','入殓':'Placing the body',
    '移柩':'Moving a coffin','破土':'Breaking earth','安葬':'Burial','祭祀':'Offerings'
  };

  /* 建除十二神 — the day's structural character */
  const JIANCHU = {
    '建': { en:'Establish', note:'good for opening, bad for closing' },
    '除': { en:'Remove',    note:'for cutting away, not for adding' },
    '满': { en:'Full',      note:'things come to a head; do not overfill' },
    '平': { en:'Balance',   note:'an ordinary day, nothing is amplified' },
    '定': { en:'Settle',    note:'for fixing things in place' },
    '执': { en:'Hold',      note:'hold ground; do not begin' },
    '破': { en:'Break',     note:'demolition only' },
    '危': { en:'Danger',    note:'risk without reward' },
    '成': { en:'Complete',  note:'the best of the twelve' },
    '收': { en:'Harvest',   note:'collect what exists; start nothing' },
    '开': { en:'Open',      note:'permission is granted today' },
    '闭': { en:'Close',     note:'nothing opens' }
  };

  const ZHISHEN = {
    '青龙':'Azure Dragon','明堂':'Bright Hall','天刑':'Heavenly Punishment',
    '朱雀':'Vermilion Bird','金匮':'Golden Coffer','天德':'Heavenly Virtue',
    '白虎':'White Tiger','玉堂':'Jade Hall','天牢':'Heavenly Prison',
    '玄武':'Dark Warrior','司命':'Life Governor','勾陈':'Curled Hook'
  };

  /* ---------------- helpers ---------------- */

  const DIR = {'正北':'North','东北':'Northeast','正东':'East','东南':'Southeast','正南':'South','西南':'Southwest','正西':'West','西北':'Northwest','北':'North','东':'East','南':'South','西':'West'};
  const SPIRIT = {'天德':'Heavenly Virtue','月德':'Monthly Virtue','天恩':'Heavenly Grace','母仓':'Mother Storehouse','四相':'Four Phases','时德':'Hour Virtue','民日':'People\'s Day','月空':'Monthly Void','天马':'Heavenly Horse','天喜':'Heavenly Joy','天医':'Heavenly Doctor','天后':'Heavenly Queen','月煞':'Monthly Sha','月刑':'Monthly Punishment','月害':'Monthly Harm','大时':'Great Hour','大败':'Great Defeat','咸池':'Salt Pool','五虚':'Five Voids','八风':'Eight Winds','九空':'Nine Voids','九坎':'Nine Pits','九焦':'Nine Scorches','三丧':'Three Losses','鬼哭':'Ghost Crying','往亡':'Going to Loss','复日':'Returning Day','重日':'Double Day','血忌':'Blood Taboo','血支':'Blood Branch','五离':'Five Separations','归忌':'Return Taboo','天贼':'Heavenly Thief','触水龙':'Water Dragon','四废':'Four Wastes','四穷':'Four Exhaustions','四击':'Four Strikes','游祸':'Wandering Calamity','天火':'Heavenly Fire','地火':'Earthly Fire','独火':'Solitary Fire','劫煞':'Robbery Sha','灾煞':'Disaster Sha','岁煞':'Year Sha','岁破':'Year Breaker','大耗':'Great Drain','小耗':'Small Drain','死神':'Death Spirit','死气':'Death Qi','天吏':'Heavenly Clerk','致死':'Fatal','勾陈':'Curled Hook','玄武':'Dark Warrior','白虎':'White Tiger','朱雀':'Vermilion Bird','青龙':'Azure Dragon','明堂':'Bright Hall','金匮':'Golden Coffer','玉堂':'Jade Hall','天刑':'Heavenly Punishment','天牢':'Heavenly Prison','司命':'Life Governor'};
  function tr(term) { return TERMS[term] || term; }
  function trDir(s){ return DIR[s] ? DIR[s]+' ('+s+')' : s; }
  function trSpirit(s){ return SPIRIT[s] ? SPIRIT[s]+' '+s : s; }

  function parseChong(desc) {
    /* "(丙辰)龙" -> { gz:'丙辰', animal:'Dragon', zhi:'辰' } */
    const m = /\(([^)]+)\)\s*(\S)/.exec(desc || '');
    if (!m) return null;
    const gz = m[1];
    const zhi = gz[1];
    const i = ZHI.indexOf(zhi);
    return { gz: gz, zhi: zhi, animal: i >= 0 ? ANIMAL[i] : m[2] };
  }

  /* ---------------- build ---------------- */

  function build(chart) {
    const now = new Date();
    const solar = Solar.fromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const lunar = solar.getLunar();

    const dayGZ = lunar.getDayInGanZhi();
    const dayGan = dayGZ[0];
    const dayZhi = dayGZ[1];

    const yi = (lunar.getDayYi() || []).filter(t => t && t !== '无');
    const ji = (lunar.getDayJi() || []).filter(t => t && t !== '无');

    const luckType = lunar.getDayTianShenType();       // 黄道 / 黑道
    const zhiXing = lunar.getZhiXing();                // 建除十二神

    const hours = [];
    const times = lunar.getTimes();
    for (let i = 0; i < 12 && i < times.length; i++) {
      const t = times[i];
      hours.push({
        zhi: t.getZhi(),
        gz: t.getGanZhi(),
        lucky: (t.getTianShenLuck() || '').indexOf('吉') === 0,
        shen: t.getTianShen()
      });
    }

    return {
      now, lunar, solar,
      dateLabel: `${solar.getYear()}`,
      monthZh: lunar.getMonthInChinese() + '月',
      dayZh: lunar.getDayInChinese(),
      dayGZ, dayGan, dayZhi,
      fullLabel: lunar.toString(),
      yi: yi.map(t => ({ zh: t, en: tr(t) })),
      ji: ji.map(t => ({ zh: t, en: tr(t) })),
      jianchu: zhiXing,
      jianchuInfo: JIANCHU[zhiXing] || { en: zhiXing, note: '' },
      zhishen: lunar.getDayTianShen(),
      zhishenEn: ZHISHEN[lunar.getDayTianShen()] || lunar.getDayTianShen(),
      luckType,
      yellow: luckType === '黄道',
      chong: parseChong(lunar.getDayChongDesc()),
      sha: trDir(lunar.getDaySha()),
      pengzu: [lunar.getPengZuGan(), lunar.getPengZuZhi()].filter(Boolean),
      jiShen: (lunar.getDayJiShen() || []).slice(0, 6).map(trSpirit),
      xiongSha: (lunar.getDayXiongSha() || []).slice(0, 6).map(trSpirit),
      pos: {
        xi: trDir(lunar.getDayPositionXiDesc()),
        cai: trDir(lunar.getDayPositionCaiDesc()),
        fu: trDir(lunar.getDayPositionFuDesc())
      },
      tai: lunar.getDayPositionTai(),
      hours
    };
  }

  /* ---------------- the second reading ----------------
     Two systems, two questions:
       the almanac — is today good for this act, for anyone?
       the chart   — is today good for me?
     They are allowed to disagree, and that disagreement is the product. */

  function personalise(chart, alm) {
    const dmEl = GAN_ELEM[chart.dayGan];
    const todayEl = GAN_ELEM[alm.dayGan];
    const weak = chart.strength.key === 'weak';

    /* five-god relation, reused so the whole page speaks one language */
    let rel;
    if (todayEl === dmEl) rel = 'peer';
    else if (SHENG[dmEl] === todayEl) rel = 'output';
    else if (KE[dmEl] === todayEl) rel = 'wealth';
    else if (KE[todayEl] === dmEl) rel = 'officer';
    else rel = 'resource';

    /* for a weak chart, being fed and being backed are good;
       for a strong chart, output, wealth and control are what it wants */
    const good = weak ? (rel === 'resource' || rel === 'peer')
                      : (rel === 'output' || rel === 'wealth' || rel === 'officer');

    const dDay = (ZHI.indexOf(alm.dayZhi) - ZHI.indexOf(chart.dayZhi) + 12) % 12;
    const yearZhi = chart.pillars[0].zhi;
    const dYear = (ZHI.indexOf(alm.dayZhi) - ZHI.indexOf(yearZhi) + 12) % 12;

    const clashDay = dDay === 6;
    const repeatDay = dDay === 0;
    const clashYear = dYear === 6;

    let score = good ? 1 : -1;
    if (clashDay) score -= 2;
    if (repeatDay) score -= 1;
    if (clashYear) score -= 1;
    if (!alm.yellow) score -= 1;

    /* the sentence that carries the whole idea */
    const elName = ELEM_NAME[todayEl].toLowerCase();
    const dmName = ELEM_NAME[dmEl].toLowerCase();
    const relWord = {
      peer: 'the same element you are made of',
      output: 'something you produce',
      wealth: 'something you control',
      officer: 'something that controls you',
      resource: 'what produces you'
    }[rel];

    const points = [];

    if (clashDay) {
      points.push({
        tag: 'Clash',
        text: `Today's branch is <b class="gzi">${alm.dayZhi}</b> — exactly opposite your day branch ` +
              `<b class="gzi">${chart.dayZhi}</b>. This is the one configuration where the daily list ` +
              `stops applying to you. Whatever it marks as favourable, postpone it.`
      });
    } else if (repeatDay) {
      points.push({
        tag: 'Echo',
        text: `Today repeats the branch you were born on. Echo days are not dangerous, they are sticky — ` +
              `you will reopen something you already closed, and mistake the familiarity for a sign.`
      });
    }

    if (clashYear) {
      points.push({
        tag: 'Origin',
        text: `It also touches the branch of your birth year — the one wired to family and to whatever ` +
              `ground you started from. Friction today arrives from behind you, not ahead of you.`
      });
    }

    points.push({
      tag: good ? 'Feeds you' : 'Draws on you',
      text: `The day stem is <b>${elName}</b>, which is ${relWord} to your <b>${dmName}</b> day master. ` +
            (good
              ? (weak ? `Your chart is thin, so being fed is the whole game. Today it gets fed.`
                      : `Your chart already runs full, so an outlet is exactly what it wants.`)
              : (weak ? `Your chart is thin and this element takes rather than gives. Do less, and do it slower.`
                      : `Your chart is full and this adds to the pile. Expect to push where you should have waited.`))
    });

    if (alm.yi.length && score < 0) {
      points.push({
        tag: 'Disagreement',
        text: `The almanac lists <b>${alm.yi[0].en.toLowerCase()}</b> as favourable today. ` +
              `Read against your chart, it is not — the two systems are answering different questions.`
      });
    } else if (alm.yi.length && score > 0) {
      points.push({
        tag: 'Agreement',
        text: `The almanac and your chart point the same way for once. ` +
              `If you have been waiting for a day to move on <b>${alm.yi[0].en.toLowerCase()}</b>, this is it.`
      });
    }

    const verdict = clashDay
      ? 'The almanac is written for everyone. Today it is not written for you.'
      : score >= 2
        ? 'Both systems agree. Use the day.'
        : score === 1
          ? 'Usable, with one condition — nothing irreversible.'
          : score === 0
            ? 'A neutral day. Nothing is amplified, in either direction.'
            : score === -1
              ? 'The day is against you in a small way. Small ways compound.'
              : 'Two systems, both saying no. Take the day off.';

    /* current hour */
    const nowZhi = ZHI[Math.floor(((new Date().getHours() + 1) % 24) / 2)];
    const nowHour = alm.hours.find(h => h.zhi === nowZhi) || null;

    return {
      rel, good, clashDay, repeatDay, clashYear, score,
      verdict, points,
      nowZhi, nowHour
    };
  }

  /* ---------------- render ---------------- */

  function pills(list, kind) {
    if (!list.length) {
      return `<span class="alm-none">${kind === 'yi' ? 'Nothing is favoured' : 'Nothing is barred'}</span>`;
    }
    return list.map(t =>
      `<span class="alm-pill" title="${t.zh}">${t.en}</span>`
    ).join('');
  }

  function render(chart) {
    const alm = build(chart);
    const you = personalise(chart, alm);

    const host = document.getElementById('almanac');
    if (!host) return;

    const hoursHtml = alm.hours.map(h => {
      const isNow = h.zhi === you.nowZhi;
      return `<div class="alm-hour${h.lucky ? ' is-ji' : ' is-xiong'}${isNow ? ' is-now' : ''}">
        <span class="ah-zhi">${h.zhi}</span>
        <span class="ah-dot" aria-hidden="true"></span>
        <span class="ah-gz">${h.gz}</span>
      </div>`;
    }).join('');

    const nowNote = you.nowHour
      ? `<p class="alm-nownote">You are in the <b class="gzi">${you.nowZhi}</b> hour — ` +
        `${you.nowHour.lucky ? 'an open one' : 'a closed one'}` +
        `, governed by ${ZHISHEN[you.nowHour.shen] || you.nowHour.shen}.</p>`
      : '';

    host.innerHTML = `
      <div class="alm-sheet">

        <div class="alm-top">
          <div class="alm-date">
            <div class="alm-lunar">${alm.monthZh}${alm.dayZh}</div>
            <div class="alm-greg">${alm.now.toLocaleDateString('en-US', { month:'long', day:'numeric', year:'numeric' })}</div>
          </div>
          <div class="alm-daygz">
            <div class="adgz-label">Day</div>
            <div class="adgz-top"><span class="gzi">${alm.dayGZ}</span></div>
            <div class="adgz-sub"><b>${alm.jianchuInfo.en}</b> day · ${alm.jianchuInfo.note}</div>
          </div>
          <div class="alm-stamp ${alm.yellow ? 'is-yellow' : 'is-black'}">
            <span class="as-zh">${alm.zhishen}</span>
            <span class="as-en">${alm.zhishenEn}</span>
            <span class="as-luck">${alm.yellow ? 'Yellow path' : 'Black path'}</span>
          </div>
        </div>

        <div class="alm-cols">
          <div class="alm-col is-yi">
            <div class="alc-head">
              <span class="alc-glyph">宜</span>
              <span class="alc-label">Do</span>
            </div>
            <div class="alm-pills">${pills(alm.yi, 'yi')}</div>
          </div>
          <div class="alm-col is-ji">
            <div class="alc-head">
              <span class="alc-glyph">忌</span>
              <span class="alc-label">Don't</span>
            </div>
            <div class="alm-pills">${pills(alm.ji, 'ji')}</div>
          </div>
        </div>

        <div class="alm-facts">
          <div class="af-row">
            <span class="af-k">Clash</span>
            <span class="af-v">${alm.chong ? `${alm.chong.animal} <span class="gzi">${alm.chong.gz}</span>` : '—'}</span>
            <span class="af-k">Sha</span>
            <span class="af-v">${alm.sha}</span>
          </div>
          <div class="af-row">
            <span class="af-k">Wealth</span>
            <span class="af-v">${alm.pos.cai}</span>
            <span class="af-k">Joy</span>
            <span class="af-v">${alm.pos.xi}</span>
            <span class="af-k">Fortune</span>
            <span class="af-v">${alm.pos.fu}</span>
          </div>
          ${(alm.jiShen.length || alm.xiongSha.length) ? `<div class="af-row af-spirits">
            ${alm.jiShen.length ? `<span class="af-pair"><span class="af-k">Auspicious</span>
              <span class="af-v">${alm.jiShen.join(' ')}</span></span>` : ''}
            ${alm.xiongSha.length ? `<span class="af-pair"><span class="af-k">Ominous</span>
              <span class="af-v is-xiong">${alm.xiongSha.join(' ')}</span></span>` : ''}
          </div>` : ''}
          ${alm.pengzu.length ? `<div class="af-row af-pengzu">
            <span class="af-k">Pengzu taboos</span>
            <span class="af-v af-zh">${alm.pengzu.join(' · ')} <span class=\"af-note\">(classical Pengzu taboos, shown in the original)</span></span>
          </div>` : ''}
        </div>

        <div class="alm-you">
          <div class="ay-head">
            <span class="ay-zh">合盘</span>
            <span class="ay-title">Read against your chart</span>
          </div>
          <p class="ay-verdict">${you.verdict}</p>
          <ul class="ay-points">
            ${you.points.map(p => `<li><span class="ay-tag">${p.tag}</span><span>${p.text}</span></li>`).join('')}
          </ul>
        </div>

        <div class="alm-hours-wrap">
          <div class="ah-head">
            <span class="ahh-zh">时辰</span>
            <span class="ahh-label">The twelve hours</span>
            <span class="ahh-legend">
              <span class="ahl is-ji">open</span>
              <span class="ahl is-xiong">closed</span>
            </span>
          </div>
          <div class="alm-hours">${hoursHtml}</div>
          ${nowNote}
        </div>

      </div>`;

    host.classList.add('is-ready');
  }

  return { build, personalise, render };
})();
