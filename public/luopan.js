/* ============================================================
   LUOPAN — make the hero compass turn under the pointer

   The whole plate turns as one rigid disc: 24 mountains, the eight
   trigrams, the twelve branches and the taiji at the centre. The
   layers stay radially aligned, the way they are on a real luopan —
   nothing shears. Turning the disc changes *which mountain sits at
   the top*, and that is what the readout reports.

   Drag: pointer angle around the centre, accumulated.
   Release: inertia, then a snap so a mountain lands exactly on north.
   ============================================================ */

const LUOPAN = (function () {
  'use strict';

  const CX = 300, CY = 300;
  const STEP = 15;                       // one mountain = 15°
  const MAX_VEL = 12;                    // deg per frame — caps the throw at ~120°
  const TURNING = ['mountains', 'trigrams', 'branches', 'taiji'];   // the whole plate

  const MOUNTAINS = ['子','癸','丑','艮','寅','甲','卯','乙','辰','巽',
                     '巳','丙','午','丁','未','坤','申','庚','酉','辛',
                     '戌','乾','亥','壬'];
  const DIRS = ['North', 'NE', 'East', 'SE', 'South', 'SW', 'West', 'NW'];

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const norm = d => ((d % 360) + 360) % 360;
  const shortest = d => ((d + 540) % 360) - 180;
  const easeOut = k => 1 - Math.pow(1 - k, 3);

  function enhance(holder, opts) {
    const o = opts || {};
    const svg = holder.querySelector('svg');
    if (!svg || holder.dataset.luopan === 'on') return null;
    holder.dataset.luopan = 'on';

    const rings = TURNING
      .map(k => svg.querySelector(`[data-ring="${k}"]`))
      .filter(Boolean);
    if (!rings.length) return null;

    const readout = o.readout || null;
    let rot = 0;            // accumulated rotation, degrees clockwise
    let vel = 0;            // inertia, degrees per frame
    let raf = 0;
    let dragging = false;
    let lastAngle = 0;
    let lastTime = 0;
    let travelled = 0;

    /* ---------- paint ---------- */

    function paint() {
      const t = `rotate(${rot} ${CX} ${CY})`;
      for (const r of rings) r.setAttribute('transform', t);

      const idx = ((Math.round(-rot / STEP) % 24) + 24) % 24;
      const bearing = Math.round(norm(idx * STEP));
      if (readout) {
        const dir = DIRS[Math.round(bearing / 45) % 8];
        readout.textContent =
          `${MOUNTAINS[idx]} · ${dir} · ${String(bearing).padStart(3, '0')}°`;
      }
      holder.setAttribute('aria-valuenow', String(bearing));
    }

    /* ---------- motion ---------- */

    function stop() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    function tweenTo(target, dur, done) {
      stop();
      if (reduceMotion) {
        rot = target; paint();
        if (done) done();
        return;
      }
      const from = rot, t0 = performance.now();
      (function step(now) {
        const k = Math.min(1, (now - t0) / dur);
        rot = from + (target - from) * easeOut(k);
        paint();
        if (k < 1) raf = requestAnimationFrame(step);
        else { rot = target; paint(); if (done) done(); }
      })(t0);
    }

    function settle() {
      const target = Math.round(rot / STEP) * STEP;
      if (Math.abs(target - rot) < 0.05) { rot = target; paint(); return; }
      tweenTo(target, 190);
    }

    function glide() {
      raf = 0;
      if (dragging) return;
      rot += vel;
      vel *= 0.90;
      if (Math.abs(vel) < 0.08) { vel = 0; paint(); settle(); return; }
      paint();
      raf = requestAnimationFrame(glide);
    }

    /* ---------- geometry ---------- */

    function polar(e) {
      const r = svg.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      return { r: Math.hypot(x, y), a: Math.atan2(y, x) * 180 / Math.PI };
    }

    /* ---------- pointer ---------- */

    holder.addEventListener('pointerdown', e => {
      if (e.button !== undefined && e.button !== 0) return;
      const p = polar(e);
      /* the angle is meaningless right at the pivot */
      if (p.r < svg.getBoundingClientRect().width * 0.05) return;

      stop();
      dragging = true;
      travelled = 0;
      vel = 0;
      lastAngle = p.a;
      lastTime = performance.now();
      holder.classList.add('is-dragging');
      try { holder.setPointerCapture(e.pointerId); } catch (_) {}
      if (o.hint) o.hint.classList.add('gone');
      e.preventDefault();
    });

    holder.addEventListener('pointermove', e => {
      if (!dragging) return;
      const p = polar(e);
      const d = shortest(p.a - lastAngle);
      lastAngle = p.a;
      rot += d;
      travelled += Math.abs(d);

      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      lastTime = now;
      const inst = Math.max(-MAX_VEL, Math.min(MAX_VEL, (d / dt) * 16));
      vel = vel * 0.55 + inst * 0.45;

      paint();
      e.preventDefault();
    });

    function release(e) {
      if (!dragging) return;
      dragging = false;
      holder.classList.remove('is-dragging');
      try { holder.releasePointerCapture(e.pointerId); } catch (_) {}

      /* holding still before letting go means no throw */
      if (performance.now() - lastTime > 80) vel = 0;

      if (Math.abs(vel) > 0.5 && !reduceMotion) raf = requestAnimationFrame(glide);
      else { vel = 0; settle(); }
    }

    holder.addEventListener('pointerup', release);
    holder.addEventListener('pointercancel', release);

    /* ---------- reset ---------- */

    function reset() {
      /* shortest way back to due north, in whole turns of the plate */
      const target = Math.round(rot / 360) * 360;
      tweenTo(target, 620);
    }
    holder.addEventListener('dblclick', e => { e.preventDefault(); reset(); });

    /* ---------- keyboard ---------- */

    holder.addEventListener('keydown', e => {
      const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown';
      const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
      if (!forward && !back) {
        if (e.key === 'Home' || e.key === 'Escape') { e.preventDefault(); reset(); }
        return;
      }
      e.preventDefault();
      const snapped = Math.round(rot / STEP) * STEP;
      rot = snapped + (forward ? STEP : -STEP);
      paint();
    });

    /* ---------- go ---------- */

    holder.setAttribute('tabindex', '0');
    holder.setAttribute('role', 'slider');
    holder.setAttribute('aria-label', 'Luopan compass plate — drag or use arrow keys to turn');
    holder.setAttribute('aria-valuemin', '0');
    holder.setAttribute('aria-valuemax', '359');
    paint();

    return {
      reset: reset,
      get rotation() { return rot; }
    };
  }

  return { enhance: enhance, MOUNTAINS: MOUNTAINS };
})();
