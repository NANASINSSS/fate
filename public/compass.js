/* ============================================================
   COMPASS — the luopan, drawn as layered SVG rings
   Layers (outer -> inner): 24 mountains · 8 trigrams · 12 branches · taiji
   Everything rotates around the same centre so the loading state can
   spin each ring at its own speed and direction.
   ============================================================ */

(function () {
  'use strict';

  const CX = 300, CY = 300;

  /* 二十四山, starting due north, clockwise, 15° apart */
  const MOUNTAINS = [
    '子','癸','丑','艮','寅','甲','卯','乙','辰','巽',
    '巳','丙','午','丁','未','坤','申','庚','酉','辛',
    '戌','乾','亥','壬'
  ];

  /* 十二地支, 30° apart */
  const BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];

  /* 后天八卦 (King Wen arrangement): yang = 1, listed bottom -> top */
  const TRIGRAMS = [
    { n:'坎', y:[0,1,0], a:0   },   // north      water
    { n:'艮', y:[0,0,1], a:45  },   // northeast  mountain
    { n:'震', y:[1,0,0], a:90  },   // east       thunder
    { n:'巽', y:[0,1,1], a:135 },   // southeast  wind
    { n:'离', y:[1,0,1], a:180 },   // south      fire
    { n:'坤', y:[0,0,0], a:225 },   // southwest  earth
    { n:'兑', y:[1,1,0], a:270 },   // west       lake
    { n:'乾', y:[1,1,1], a:315 }    // northwest  heaven
  ];

  const INK   = '#17150F';
  const MUTED = '#8A8275';
  const HAIR  = '#C8BFAC';
  const RED   = '#A6301E';
  const PAPER = '#F6F4EE';

  /* --- one yao (line of a trigram) --- */
  function yao(x, y, yang, w, h, color) {
    const t = h / 2;
    if (yang) {
      return `<rect x="${x - w / 2}" y="${y - t}" width="${w}" height="${h}" rx="${h / 2}" fill="${color}"/>`;
    }
    const seg = (w - 5) / 2;
    return `<rect x="${x - w / 2}" y="${y - t}" width="${seg}" height="${h}" rx="${h / 2}" fill="${color}"/>` +
           `<rect x="${x + w / 2 - seg}" y="${y - t}" width="${seg}" height="${h}" rx="${h / 2}" fill="${color}"/>`;
  }

  /* --- 太极 --- */
  function taiji(R) {
    const r2 = R / 2, eye = R / 6;
    return `
    <g>
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="${PAPER}"/>
      <path d="M${CX},${CY - R}
               A${R},${R} 0 0 1 ${CX},${CY + R}
               A${r2},${r2} 0 0 1 ${CX},${CY}
               A${r2},${r2} 0 0 0 ${CX},${CY - R} Z"
            fill="${INK}"/>
      <circle cx="${CX}" cy="${CY - r2}" r="${eye}" fill="${INK}"/>
      <circle cx="${CX}" cy="${CY + r2}" r="${eye}" fill="${PAPER}"/>
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${INK}" stroke-width="1.1"/>
    </g>`;
  }

  /* --- rings --- */
  function ring(r, color, w, dash) {
    return `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none"
              stroke="${color}" stroke-width="${w || 1}"
              ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  }

  function mountainsLayer(opts) {
    const textR = 270, tickIn = 240, tickOut = 294;
    let s = `<g data-ring="mountains">`;
    s += ring(tickIn, HAIR, 0.9);
    s += ring(tickOut, HAIR, 0.9);

    MOUNTAINS.forEach((m, i) => {
      const a = i * 15;
      const cardinal = (i % 6 === 0);           // 子 卯 午 酉
      const color = cardinal ? RED : '#2A2620';

      s += `<g transform="rotate(${a} ${CX} ${CY})">`;
      /* tick */
      s += `<line x1="${CX}" y1="${CY - tickIn}" x2="${CX}" y2="${CY - (cardinal ? tickOut - 3 : tickOut - 12)}"
              stroke="${cardinal ? RED : '#B9AD94'}" stroke-width="${cardinal ? 1.3 : 1}"/>`;
      /* glyph */
      s += `<text x="${CX}" y="${CY - textR}" text-anchor="middle" dominant-baseline="middle"
              font-family="'Songti SC','Source Han Serif SC',Georgia,serif"
              font-size="${cardinal ? 23 : 20}" font-weight="600"
              letter-spacing="0.5"
              fill="${color}">${m}</text>`;
      s += `</g>`;
    });
    s += `</g>`;
    return s;
  }

  function trigramsLayer() {
    const baseR = 216, gap = 8.5;
    let s = `<g data-ring="trigrams">`;
    s += ring(168, HAIR, 0.9);
    s += ring(232, HAIR, 0.9);

    TRIGRAMS.forEach(t => {
      s += `<g transform="rotate(${t.a} ${CX} ${CY})">`;
      t.y.forEach((yang, i) => {
        const r = baseR + gap - i * gap;      // i=0 is the innermost (bottom) yao
        s += yao(CX, CY - r, yang === 1, 33, 3.6, INK);
      });
      s += `<text x="${CX}" y="${CY - 188}" text-anchor="middle" dominant-baseline="middle"
              font-family="'Songti SC','Source Han Serif SC',Georgia,serif"
              font-size="16" font-weight="500" letter-spacing="1" fill="${MUTED}">${t.n}</text>`;
      s += `</g>`;
    });
    s += `</g>`;
    return s;
  }

  function branchesLayer() {
    let s = `<g data-ring="branches">`;
    s += ring(118, HAIR, 0.9);
    s += ring(160, HAIR, 0.9);

    BRANCHES.forEach((b, i) => {
      const a = i * 30;
      const cardinal = (i % 3 === 0);           // 子 卯 午 酉
      s += `<g transform="rotate(${a} ${CX} ${CY})">
        <text x="${CX}" y="${CY - 139}" text-anchor="middle" dominant-baseline="middle"
          font-family="'Songti SC','Source Han Serif SC',Georgia,serif"
          font-size="21" font-weight="600" letter-spacing="1"
          fill="${cardinal ? RED : '#2A2620'}">${b}</text>
      </g>`;
    });
    s += `</g>`;
    return s;
  }

  /* --- public builder --- */
  window.buildCompass = function (opts) {
    const o = Object.assign({
      mountains: true, trigrams: true, branches: true, taiji: true,
      outerGlow: false, id: ''
    }, opts || {});

    let s = `<svg viewBox="0 0 600 600" width="100%" height="100%"
      class="luopan" ${o.id ? `id="${o.id}"` : ''}
      xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chinese luopan compass">`;

    /* outer frame rings */
    s += ring(299, HAIR, 0.7);
    s += ring(291, HAIR, 0.9);
    if (o.outerGlow) {
      s += `<circle cx="${CX}" cy="${CY}" r="299" fill="none" stroke="${RED}" stroke-width="0.5" opacity="0.35"/>`;
    }

    /* layer: mountains */
    if (o.mountains) s += mountainsLayer(o);

    /* layer: trigrams */
    if (o.trigrams) s += trigramsLayer();

    /* layer: branches */
    if (o.branches) s += branchesLayer();

    /* layer: taiji */
    if (o.taiji) {
      s += `<g>${ring(110, HAIR, 0.9)}</g>`;
      s += `<g data-ring="taiji">${taiji(104)}</g>`;
    }

    s += `</svg>`;
    return s;
  };

  /* --- loading variant: rings separated into spinning groups --- */
  window.buildLoadingCompass = function () {
    /* the loading compass reuses the same geometry but wraps each ring
       in its own group so CSS can spin them independently */
    let s = `<svg viewBox="0 0 600 600" width="100%" height="100%" class="luopan luopan-loading"
      xmlns="http://www.w3.org/2000/svg">`;

    s += ring(299, HAIR, 0.7);
    s += ring(291, HAIR, 0.9);

    s += `<g class="ring-slow">${mountainsLayer({})}</g>`;
    s += `<g class="ring-fast">${trigramsLayer()}</g>`;
    s += `<g class="ring-mid">${branchesLayer()}</g>`;
    s += `<g class="ring-counter">${ring(110, HAIR, 0.9)}${taiji(104)}</g>`;

    s += `</svg>`;
    return s;
  };
})();
