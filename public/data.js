/* ============================================================
   DATA LAYER — cities, element maps, copy
   ============================================================ */

/* --- cities: longitude (deg) + standard meridian for the zone --- */
const CITIES = [
  { id:'nyc',   name:'New York, US',        lng:-74.01,  tz:-75   },
  { id:'bos',   name:'Boston, US',          lng:-71.06,  tz:-75   },
  { id:'dc',    name:'Washington DC, US',   lng:-77.04,  tz:-75   },
  { id:'chi',   name:'Chicago, US',         lng:-87.63,  tz:-90   },
  { id:'den',   name:'Denver, US',          lng:-104.99, tz:-105  },
  { id:'lax',   name:'Los Angeles, US',     lng:-118.24, tz:-120  },
  { id:'sfo',   name:'San Francisco, US',   lng:-122.42, tz:-120  },
  { id:'sea',   name:'Seattle, US',         lng:-122.33, tz:-120  },
  { id:'mia',   name:'Miami, US',           lng:-80.19,  tz:-75   },
  { id:'aus',   name:'Austin, US',          lng:-97.74,  tz:-90   },
  { id:'tor',   name:'Toronto, CA',         lng:-79.38,  tz:-75   },
  { id:'van',   name:'Vancouver, CA',       lng:-123.12, tz:-120  },
  { id:'mex',   name:'Mexico City, MX',     lng:-99.13,  tz:-90   },
  { id:'sao',   name:'São Paulo, BR',       lng:-46.63,  tz:-45   },
  { id:'bue',   name:'Buenos Aires, AR',    lng:-58.38,  tz:-45   },
  { id:'lon',   name:'London, UK',          lng:-0.13,   tz:0     },
  { id:'dub',   name:'Dublin, IE',          lng:-6.26,   tz:0     },
  { id:'lis',   name:'Lisbon, PT',          lng:-9.14,   tz:0     },
  { id:'par',   name:'Paris, FR',           lng:2.35,    tz:15    },
  { id:'ber',   name:'Berlin, DE',          lng:13.40,   tz:15    },
  { id:'mad',   name:'Madrid, ES',          lng:-3.70,   tz:15    },
  { id:'rom',   name:'Rome, IT',            lng:12.50,   tz:15    },
  { id:'ams',   name:'Amsterdam, NL',       lng:4.90,    tz:15    },
  { id:'zur',   name:'Zurich, CH',          lng:8.54,    tz:15    },
  { id:'sto',   name:'Stockholm, SE',       lng:18.07,   tz:15    },
  { id:'waw',   name:'Warsaw, PL',          lng:21.01,   tz:15    },
  { id:'ath',   name:'Athens, GR',          lng:23.73,   tz:30    },
  { id:'hel',   name:'Helsinki, FI',        lng:24.94,   tz:30    },
  { id:'ist',   name:'Istanbul, TR',        lng:28.98,   tz:45    },
  { id:'mos',   name:'Moscow, RU',          lng:37.62,   tz:45    },
  { id:'cai',   name:'Cairo, EG',           lng:31.24,   tz:30    },
  { id:'lag',   name:'Lagos, NG',           lng:3.38,    tz:15    },
  { id:'jnb',   name:'Johannesburg, ZA',    lng:28.05,   tz:30    },
  { id:'nbo',   name:'Nairobi, KE',         lng:36.82,   tz:45    },
  { id:'dxb',   name:'Dubai, AE',           lng:55.27,   tz:60    },
  { id:'kar',   name:'Karachi, PK',         lng:67.01,   tz:75    },
  { id:'del',   name:'Delhi, IN',           lng:77.21,   tz:82.5  },
  { id:'bom',   name:'Mumbai, IN',          lng:72.88,   tz:82.5  },
  { id:'dac',   name:'Dhaka, BD',           lng:90.41,   tz:90    },
  { id:'bkk',   name:'Bangkok, TH',         lng:100.50,  tz:105   },
  { id:'jak',   name:'Jakarta, ID',         lng:106.85,  tz:105   },
  { id:'sin',   name:'Singapore, SG',       lng:103.85,  tz:120   },
  { id:'hkg',   name:'Hong Kong, CN',       lng:114.17,  tz:120   },
  { id:'tpe',   name:'Taipei, CN',          lng:121.56,  tz:120   },
  { id:'sha',   name:'Shanghai, CN',        lng:121.47,  tz:120   },
  { id:'bjs',   name:'Beijing, CN',         lng:116.41,  tz:120   },
  { id:'sel',   name:'Seoul, KR',           lng:126.98,  tz:135   },
  { id:'tyo',   name:'Tokyo, JP',           lng:139.69,  tz:135   },
  { id:'syd',   name:'Sydney, AU',          lng:151.21,  tz:150   },
  { id:'mel',   name:'Melbourne, AU',       lng:144.96,  tz:150   },
  { id:'akl',   name:'Auckland, NZ',        lng:174.76,  tz:180   }
];

/* --- 天干 → 五行 --- */
const GAN_ELEM = {
  '甲':'wood','乙':'wood',
  '丙':'fire','丁':'fire',
  '戊':'earth','己':'earth',
  '庚':'metal','辛':'metal',
  '壬':'water','癸':'water'
};
const GAN_YINYANG = {
  '甲':'Yang','乙':'Yin','丙':'Yang','丁':'Yin','戊':'Yang',
  '己':'Yin','庚':'Yang','辛':'Yin','壬':'Yang','癸':'Yin'
};
const GAN_PINYIN = {
  '甲':'Jia','乙':'Yi','丙':'Bing','丁':'Ding','戊':'Wu',
  '己':'Ji','庚':'Geng','辛':'Xin','壬':'Ren','癸':'Gui',
  '子':'Zi','丑':'Chou','寅':'Yin','卯':'Mao','辰':'Chen','巳':'Si',
  '午':'Wu','未':'Wei','申':'Shen','酉':'You','戌':'Xu','亥':'Hai'
};
const ZHI_ELEM = {
  '子':'water','丑':'earth','寅':'wood','卯':'wood','辰':'earth','巳':'fire',
  '午':'fire','未':'earth','申':'metal','酉':'metal','戌':'earth','亥':'water'
};
const ELEM_NAME = { wood:'Wood', fire:'Fire', earth:'Earth', metal:'Metal', water:'Water' };
const ELEM_ZH   = { wood:'木', fire:'火', earth:'土', metal:'金', water:'水' };
const ELEM_COLOR= { wood:'#4C7355', fire:'#A6301E', earth:'#B08033', metal:'#8C8C84', water:'#2C4759' };
const ELEM_ORDER= ['wood','fire','earth','metal','water'];

/* 相生 / 相克 */
const SHENG = { wood:'fire', fire:'earth', earth:'metal', metal:'water', water:'wood' };
const KE    = { wood:'earth', earth:'water', water:'fire', fire:'metal', metal:'wood' };

/* --- 日主身份 --- */
const DAY_MASTER = {
  '甲': {
    title:'Yang Wood',
    desc:'A tree. You grow toward the light whether or not anyone clears the path. Slow to start, impossible to redirect once the roots take.',
    tags:['Upward','Principle','Stubborn in one direction']
  },
  '乙': {
    title:'Yin Wood',
    desc:'A vine. You bend because bending is how you get to the top — not because you are weak. People mistake your flexibility for agreement.',
    tags:['Adaptive','Persistent','Hard to pin down']
  },
  '丙': {
    title:'Yang Fire',
    desc:'The sun. You do not ask for the room\'s attention, you are the light source for it. What you struggle with is being alone in the dark.',
    tags:['Visible','Generous','Burns fast']
  },
  '丁': {
    title:'Yin Fire',
    desc:'A candle. Small flame, absolute focus. You do not light up the whole room, you make one thing visible — and that is usually the thing that mattered.',
    tags:['Precise','Warm','Slow to trust']
  },
  '戊': {
    title:'Yang Earth',
    desc:'A mountain. People come to you to stand on something. The cost is that nobody thinks to ask whether the mountain wants to move.',
    tags:['Steady','Reliable','Immovable']
  },
  '己': {
    title:'Yin Earth',
    desc:'Soil. Everything grows through you and you rarely get credit for it. Your work is invisible until it is missing.',
    tags:['Nurturing','Patient','Absorbs too much']
  },
  '庚': {
    title:'Yang Metal',
    desc:'An axe. Blunt, useful, unwilling to be decorative. You cut because cutting is faster than explaining, and it costs you more than you admit.',
    tags:['Decisive','Direct','Cuts too deep']
  },
  '辛': {
    title:'Yin Metal',
    desc:'A blade disguised as jewellery. You are precise in a way that reads as delicate until someone gets close enough to feel the edge.',
    tags:['Refined','Exacting','Quietly ruthless']
  },
  '壬': {
    title:'Yang Water',
    desc:'An ocean. Calm surface, no floor. You can hold more than anyone around you realises, which is exactly why they keep pouring things in.',
    tags:['Vast','Adaptable','Unreadable']
  },
  '癸': {
    title:'Yin Water',
    desc:'Rain. You get into everything — every conversation, every mood, every gap. That is not a flaw in your boundaries, it is your actual function.',
    tags:['Permeable','Intuitive','Soaks up moods']
  }
};

/* --- 五行解读（用于阅读段落骨架） --- */
const ELEM_READING = {
  wood: {
    work:'You work best when something is growing. Not finished, growing. A finished project bores you faster than a failed one.',
    love:'You need a person who gives you room to keep expanding, and who does not read your independence as distance.',
    health:'Your weak point is tension held in the shoulders and jaw. Wood wants to move; stillness turns into strain.'
  },
  fire: {
    work:'You are the ignition, not the engine. Put yourself at the start of things and let someone else maintain them.',
    love:'You fall fast and explain it slowly. The risk is not that you burn out — it is that you pick people who need warming.',
    health:'Sleep is your first casualty. Fire burns the reserve before it tells you it is empty.'
  },
  earth: {
    work:'You are the one who holds the structure. That makes you indispensable and invisible at the same time.',
    love:'You show love by carrying things. The problem is you never say what you are carrying, then feel unseen.',
    health:'Digestion and worry sit in the same place for you. What you do not say, your stomach says.'
  },
  metal: {
    work:'You are the editor. Your value shows up in what you remove, which means it is easy for others to take credit for.',
    love:'You need someone who does not flinch when you are honest. Most people flinch.',
    health:'Skin and breath. Metal contracts — when you are under pressure, you stop breathing deeply without noticing.'
  },
  water: {
    work:'You read the room before anyone speaks. That is a strategic asset and a reason you get underestimated.',
    love:'You merge fast and then worry you have lost the shape of yourself. Both things are true.',
    health:'Rest, not sleep — the kind where nothing is being processed. Water needs stillness to clear.'
  }
};

/* --- 今日句式库：按 日主 vs 今日天干 的关系 × 日主强弱 --- */
const DAILY = {
  peer: {
    weak:[
      'You will compare yourself to someone today. Watch how fast that turns into a decision about yourself.',
      'Someone will want what you have. You will give it away to keep the peace. Don\'t.',
      'Two people will ask you the same thing today. Say no to the first one and see what happens.'
    ],
    strong:[
      'You are strong today and you will mistake that for being right. It is not the same thing.',
      'Today rewards the version of you that stops competing with people who are not in your league.',
      'You do not need the argument. You need the outcome. Pick one.'
    ]
  },
  output: {
    weak:[
      'You have more to say than you have said. The gap is the whole problem, and it is not going to close itself.',
      'Today asks you to make the thing, not plan the thing. One draft. Bad is fine.',
      'You will talk yourself out of a good idea around 4pm. Notice it happening.'
    ],
    strong:[
      'You will produce something today and immediately dismiss it. Keep it. It is better than you think.',
      'Your instinct is to explain more. Say less and the room will lean in.',
      'Today is a making day, not a deciding day. Do not confuse the two.'
    ]
  },
  wealth: {
    weak:[
      'You will reach for something you cannot carry today. Put it down before it costs you.',
      'Money and attention will both look like validation today. Neither one is.',
      'Someone offers you a shortcut. The shortcut is the whole cost.'
    ],
    strong:[
      'Today rewards the version of you that stops explaining and starts charging.',
      'You will want to control the outcome. Control the input instead and let the rest be arithmetic.',
      'A number will disappoint you today. The number is not the verdict.'
    ]
  },
  officer: {
    weak:[
      'Something is pressing on you today. It is not the world — it is the part of you that agrees with it.',
      'Today asks you to hold a line you have not decided on yet. Decide before noon.',
      'You will feel watched. Half of it is real. The half that is not is doing more damage.'
    ],
    strong:[
      'Structure is coming for you today. Let it. The constraint will make the work better.',
      'You will want to fight the rule. Read it twice first — one clause is actually on your side.',
      'Authority will test you today. Answer slowly. Speed reads as guilt.'
    ]
  },
  resource: {
    weak:[
      'Someone will offer help today. Your reflex is to say you are fine. Don\'t.',
      'You have been running on reserve for longer than you admit. Today, refill something.',
      'The thing you are avoiding is the thing that would restore you. That is not a coincidence.'
    ],
    strong:[
      'Support arrives today and you will not know what to do with it. Take it anyway.',
      'You will over-prepare today. The preparation is the procrastination.',
      'Someone older knows the answer. Ask, and do not perform not needing to ask.'
    ]
  }
};

/* --- 手串材质（按喜用五行） --- */
const BRACELET_MATERIAL = {
  wood:  { stone:'Green Sandalwood & Moss Agate',  color:'#4C7355', zh:'木' },
  fire:  { stone:'South Red Agate & Garnet',       color:'#A6301E', zh:'火' },
  earth: { stone:'Amber & Yellow Jade',            color:'#B08033', zh:'土' },
  metal: { stone:'Clear Quartz & Silver Obsidian', color:'#8C8C84', zh:'金' },
  water: { stone:'Obsidian & Lapis Lazuli',        color:'#2C4759', zh:'水' }
};
