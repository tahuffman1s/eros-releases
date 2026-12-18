// eros site: three small canvases. No dependencies.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- dither patterns
  // A Game Boy dot is 5x5 panel dots; light grey has 8 of 25 black, dark grey 17 of 25.
  // The exact layout Inkboy uses is its own; this one is an even spread with the same counts.
  const ORDER = [ // ranks 0..24 spread evenly over the 5x5 cell
    [0, 15, 5, 20, 10],
    [12, 2, 22, 7, 17],
    [24, 9, 14, 4, 19],
    [6, 21, 11, 16, 1],
    [18, 8, 3, 13, 23],
  ];
  const COUNT = [0, 8, 17, 25];
  const cell = g => ORDER.map(row => row.map(r => r < COUNT[g]));

  function swatchURL(g) {
    const c = document.createElement('canvas'); c.width = c.height = 5;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 5, 5); x.fillStyle = '#000';
    cell(g).forEach((row, y) => row.forEach((b, i) => b && x.fillRect(i, y, 1, 1)));
    return c.toDataURL();
  }

  const dc = document.getElementById('dither');
  if (dc) {
    const ctx = dc.getContext('2d');
    const GW = 20, GH = 15, S = 4; // 20x15 game dots, each 5x5 panel dots, each panel dot 4 css px
    const grid = Array.from({ length: GH }, (_, y) => Array.from({ length: GW }, (_, x) => {
      // a small scene: sky, hills, a sun
      const dx = x - 15, dy = y - 4;
      if (dx * dx + dy * dy < 7) return 3;
      const hill = 10 + Math.round(2 * Math.sin(x / 3));
      if (y > hill + 2) return 2;
      if (y > hill) return 1;
      return 0;
    }));
    const draw = () => {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, dc.width, dc.height); ctx.fillStyle = '#000';
      for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
        cell(grid[gy][gx]).forEach((row, py) => row.forEach((b, px) => {
          if (b) ctx.fillRect((gx * 5 + px) * S, (gy * 5 + py) * S, S, S);
        }));
      }
    };
    let pen = 2, down = false;
    const sw = document.getElementById('swatches');
    sw.querySelectorAll('button').forEach(b => {
      b.style.backgroundImage = `url(${swatchURL(+b.dataset.g)})`;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', b.classList.contains('on'));
      b.addEventListener('click', () => {
        sw.querySelectorAll('button').forEach(o => { o.classList.remove('on'); o.setAttribute('aria-checked', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-checked', 'true'); pen = +b.dataset.g;
      });
    });
    const paint = e => {
      const r = dc.getBoundingClientRect();
      const gx = Math.floor((e.clientX - r.left) / r.width * GW), gy = Math.floor((e.clientY - r.top) / r.height * GH);
      if (gx >= 0 && gy >= 0 && gx < GW && gy < GH && grid[gy][gx] !== pen) { grid[gy][gx] = pen; draw(); }
    };
    dc.addEventListener('pointerdown', e => { down = true; dc.setPointerCapture(e.pointerId); paint(e); });
    dc.addEventListener('pointermove', e => down && paint(e));
    dc.addEventListener('pointerup', () => down = false);
    draw();
  }

  // ---------------------------------------------------------------- changed tiles
  const tc = document.getElementById('tiles');
  if (tc) {
    const ctx = tc.getContext('2d');
    const T = 40, COLS = 10, ROWS = 9; // tiles of 8 game dots, 5 css px each
    const sprite = [ // 12x12 figure, in game dots
      '....XXXX....', '...XXXXXX...', '...X.XX.X...', '...XXXXXX...', '....XXXX....', '..XXXXXXXX..',
      '.X.XXXXXX.X.', '.X.XXXXXX.X.', '...XXXXXX...', '...XX..XX...', '...XX..XX...', '..XXX..XXX..',
    ];
    let t = 0, prev = null;
    const pos = t => ({ x: Math.round(160 + 130 * Math.cos(t)), y: Math.round(170 + 95 * Math.sin(2 * t) / 1.2) });
    const tilesOf = p => {
      const s = new Set();
      const x0 = Math.floor(p.x / T), y0 = Math.floor(p.y / T), x1 = Math.floor((p.x + 59) / T), y1 = Math.floor((p.y + 59) / T);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) s.add(y * COLS + x);
      return s;
    };
    const frame = () => {
      const p = pos(t);
      const now = tilesOf(p), changed = new Set(now);
      if (prev) tilesOf(prev).forEach(k => changed.add(k));
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, tc.width, tc.height);
      // changed tiles, hatched
      ctx.fillStyle = '#f2c14e';
      changed.forEach(k => ctx.fillRect((k % COLS) * T, Math.floor(k / COLS) * T, T, T));
      // grid
      ctx.strokeStyle = '#cfcabd'; ctx.lineWidth = 1;
      for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * T + .5, 0); ctx.lineTo(x * T + .5, ROWS * T); ctx.stroke(); }
      for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * T + .5); ctx.lineTo(COLS * T, y * T + .5); ctx.stroke(); }
      // static scenery: a wall of dark-grey tiles
      ctx.fillStyle = '#141414';
      for (let x = 0; x < COLS; x++) for (let i = 0; i < 8; i += 2) ctx.fillRect(x * T + i * 5, (ROWS - 1) * T + (i % 4) * 5, 5, 5);
      // sprite
      sprite.forEach((row, y) => [...row].forEach((c, x) => c === 'X' && ctx.fillRect(p.x + x * 5, p.y + y * 5, 5, 5)));
      ctx.font = '12px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#4a4a46';
      ctx.fillText(`${changed.size} of ${COLS * ROWS} tiles sent`, 8, ROWS * T - 48);
      prev = p;
    };
    if (reduce) { t = 0.6; frame(); }
    else {
      let last = 0, visible = true;
      new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(tc);
      const loop = ts => {
        if (visible && ts - last > 120) { t += 0.09; frame(); last = ts; } // ~8 updates a second, like a moving tile on the panel
        requestAnimationFrame(loop);
      };
      frame(); requestAnimationFrame(loop);
    }
  }

  // ---------------------------------------------------------------- turning around
  const uc = document.getElementById('turn');
  if (uc) {
    const ctx = uc.getContext('2d');
    const W = uc.width, H = uc.height, L = 44, R = 16, TOP = 22, BOT = 40;
    const FR = 62, X = f => L + f / FR * (W - L - R), Y = v => TOP + (1 - v) * (H - TOP - BOT);
    // position: 0 white .. 1 black. 30-frame transition to black, request to go back at frame 10.
    const old = f => f <= 30 ? f / 30 : Math.max(0, 1 - (f - 30) / 30);            // finish, then a whole one back
    const neu = f => f <= 10 ? f / 30 : Math.max(0, (10 - (f - 10)) / 30);         // turned around at frame 10
    let n = 0, raf = 0;
    const axes = () => {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#cfcabd'; ctx.lineWidth = 1; ctx.font = '11px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#4a4a46';
      for (let f = 0; f <= 60; f += 10) {
        ctx.beginPath(); ctx.moveTo(X(f) + .5, TOP); ctx.lineTo(X(f) + .5, H - BOT); ctx.stroke();
        ctx.fillText(String(f), X(f) - 6, H - BOT + 16);
      }
      ctx.fillText('frames (11.8 ms each)', W / 2 - 64, H - 6);
      ctx.fillText('black', 4, Y(1) + 4); ctx.fillText('white', 4, Y(0) + 4);
      // the moment the picture changes its mind
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X(10), TOP); ctx.lineTo(X(10), H - BOT); ctx.stroke();
      ctx.fillStyle = '#141414'; ctx.fillText('new picture', X(10) + 4, TOP + 10);
    };
    const curve = (fn, upto, dash, w, color) => {
      ctx.save(); ctx.setLineDash(dash); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.beginPath();
      for (let f = 0; f <= upto; f += 0.25) { const x = X(f), y = Y(fn(f)); f ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
    };
    const draw = upto => {
      axes();
      curve(old, Math.min(upto, 62), [5, 4], 2, '#4a4a46');
      curve(neu, Math.min(upto, 22), [], 3.5, '#141414');
      if (upto >= 20) { ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(X(20), Y(0), 4.5, 0, 7); ctx.fill(); }
      if (upto >= 60) { ctx.fillStyle = '#4a4a46'; ctx.beginPath(); ctx.arc(X(60), Y(0), 4.5, 0, 7); ctx.fill(); }
    };
    const play = () => {
      cancelAnimationFrame(raf); n = 0;
      if (reduce) return draw(FR);
      const step = () => { n += 0.5; draw(n); if (n < FR) raf = requestAnimationFrame(step); };
      step();
    };
    document.getElementById('turn-replay').addEventListener('click', play);
    let started = false;
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) { started = true; play(); } }, { threshold: 0.4 }).observe(uc);
    draw(0);
  }
  // ---------------------------------------------------------------- waveform explorer
  // The generator's model (docs/waveform-own.md): position x, 0 black .. 1 white; a frame of
  // code B or W moves x by 1/P and clamps; P = full_swing_frames * temp_scale[range].
  const wc = document.getElementById('wf');
  if (wc) {
    const ctx = wc.getContext('2d');
    const TEMPS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 51];
    const SCALE = [2.4, 2.0, 1.7, 1.4, 1.15, 1.0, 0.9, 0.82, 0.75, 0.7];
    const FULL = 30, HZ = 85, A2_REACH = 0.8, FAST_MAX_SCALE = 1.7;
    const $ = id => document.getElementById(id);
    const DESC = {
      GL16: 'Least flashing, 16 greys. Swings toward one extreme just far enough, then back by the same number of frames to the target. Used for page turns.',
      GC16: 'Flashing, 16 greys. A full black and white clear in the middle wipes out any ghost, so it lands exactly from anywhere. Used for a full refresh.',
      DU: 'Direct update: black or white only (the nearest to the target grey). Quick, no flash of the whole screen.',
      A2: 'Partial swing to black or white: drives 80 % of the way, so it is shorter but not quite full contrast.',
      FAST: "eros's mode for typing and menus: drives only part of the way (the reach), marks the pixel, and cleans it later.",
    };
    let mode = 'GL16';
    const range = t => { let i = 0; while (i < SCALE.length - 1 && t >= TEMPS[i + 1]) i++; return i; };
    function seq(m, from, to, temp, reach) {
      const sc = SCALE[range(temp)], P = FULL * sc, N = Math.ceil(P);
      const x0 = from / 15, L = to / 15, rep = (c, n) => Array(Math.max(0, n)).fill(c);
      let note = '';
      if (m === 'FAST' && sc > FAST_MAX_SCALE) { m = 'GC16'; note = 'Below 10 °C FAST has no table: the driver plays it as GC16.'; }
      let s = [];
      const gl = (x0, L) => L < x0 ? [...rep('W', Math.round((1 - L) * P)), ...rep('B', Math.round((1 - L) * P))]
                         : L > x0 ? [...rep('B', Math.round(L * P)), ...rep('W', Math.round(L * P))] : [];
      if (m === 'GL16') s = gl(x0, L);
      else if (m === 'DU') s = gl(x0, to >= 8 ? 1 : 0);
      else if (m === 'GC16') { const d = Math.round((1 - L) * P); s = [...rep('W', d), ...rep('B', N), ...rep('W', N), ...rep('B', d)]; }
      else {
        const r = m === 'A2' ? A2_REACH : reach, k = Math.ceil(r * P), black = to < 8;
        const done = m === 'A2' ? (black ? x0 === 0 : x0 === 1) : (black ? x0 <= 1 - r : x0 >= r);
        if (!done) s = black ? [...rep('W', k), ...rep('B', k)] : [...rep('B', k), ...rep('W', k)];
      }
      const xs = [x0]; let x = x0;
      for (const c of s) { x = Math.min(1, Math.max(0, x + (c === 'W' ? 1 : -1) / P)); xs.push(x); }
      const target = m === 'DU' ? (to >= 8 ? 1 : 0) : (m === 'A2' || m === 'FAST') ? (to < 8 ? 0 : 1) : L;
      return { s, xs, P, note, target, m };
    }
    function draw() {
      const from = +$('wf-from').value, to = +$('wf-to').value, temp = +$('wf-temp').value, reach = $('wf-reach').value / 100;
      $('wf-from-o').textContent = from === 15 ? '15 (white)' : from === 0 ? '0 (black)' : from;
      $('wf-to-o').textContent = to === 15 ? '15 (white)' : to === 0 ? '0 (black)' : to;
      $('wf-temp-o').textContent = temp + ' °C';
      $('wf-reach-o').textContent = Math.round(reach * 100) + ' %';
      $('wf-reach-l').style.display = mode === 'FAST' ? '' : 'none';
      const r = seq(mode, from, to, temp, reach);
      $('wf-desc').textContent = DESC[mode] + (r.note ? ' ' + r.note : '');
      const W = wc.width, H = wc.height, L = 52, R = 12, T = 14, STRIP = 22, B = 44 + STRIP;
      const n = Math.max(r.s.length, 1), maxF = Math.max(60, n);
      const X = f => L + f / maxF * (W - L - R), Y = v => T + (1 - v) * (H - T - B);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.font = '11px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#4a4a46'; ctx.strokeStyle = '#e3dfd4'; ctx.lineWidth = 1;
      for (let g = 0; g <= 15; g += 5) { const y = Math.round(Y(g / 15)) + .5; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(W - R, y); ctx.stroke(); }
      ctx.fillText('white', 6, Y(1) + 4); ctx.fillText('black', 6, Y(0) + 4);
      const step = maxF > 150 ? 50 : maxF > 70 ? 20 : 10;
      for (let f = 0; f <= maxF - step * 0.6; f += step) ctx.fillText(String(f), X(f) - 4, H - STRIP - 26);
      ctx.fillText('frames →', W - R - 58, H - STRIP - 26);
      // target
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = '#d29a12'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(L, Y(r.target)); ctx.lineTo(W - R, Y(r.target)); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#b07f0c'; ctx.fillText('target', L + 4, Y(r.target) + (r.target > 0.9 ? 14 : -5));
      // curve
      ctx.strokeStyle = '#141414'; ctx.lineWidth = 2.5; ctx.beginPath();
      r.xs.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(0), Y(v))); ctx.stroke();
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(X(r.xs.length - 1), Y(r.xs[r.xs.length - 1]), 4, 0, 7); ctx.fill();
      // drive strip
      const sy = H - STRIP - 8;
      ctx.fillStyle = '#4a4a46'; ctx.fillText('drive', 6, sy + 14);
      r.s.forEach((c, i) => {
        ctx.fillStyle = c === 'B' ? '#141414' : '#fff';
        ctx.fillRect(Math.floor(X(i)), sy, Math.ceil(X(i + 1) - X(i)) + 1, STRIP);
      });
      ctx.strokeStyle = '#141414'; ctx.strokeRect(L + .5, sy + .5, X(n) - L, STRIP - 1);
      const b = r.s.filter(c => c === 'B').length, w = r.s.length - b;
      $('wf-stats').innerHTML =
        `<div><b>${r.s.length}</b><span>frames</span></div>` +
        `<div><b>${Math.round(r.s.length / HZ * 1000)} ms</b><span>at ${HZ} frames a second</span></div>` +
        `<div><b>${b} / ${w}</b><span>to black / to white: net drive ${b - w === 0 ? 'zero' : b - w}</span></div>`;
    }
    document.querySelectorAll('#wf-mode button').forEach(btn => btn.addEventListener('click', () => {
      document.querySelectorAll('#wf-mode button').forEach(o => o.classList.remove('on'));
      btn.classList.add('on'); mode = btn.dataset.m; draw();
    }));
    ['wf-from', 'wf-to', 'wf-temp', 'wf-reach'].forEach(id => $(id).addEventListener('input', draw));
    draw();
  }
  // ---------------------------------------------------------------- Inkfiend: why dots boil
  // Same flickering, shimmering wall drawn two ways: error diffusion (Floyd-Steinberg) on the
  // left; on the right a 4x4 ordered pattern fixed to the screen, where a dot keeps its grey
  // until that grey moved by 10 or more (as Inkfiend's src/dots.rs does).
  const bc = document.getElementById('boil');
  if (bc) {
    const ctx = bc.getContext('2d');
    const DW = 100, DH = 140, S = 2, GAP = 20, TOP = 34;
    const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    const base = new Float32Array(DW * DH);
    for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
      // a dim brick wall with a lit doorway, mostly dark as Doom's views are
      const mortar = (y % 14 < 2) || ((x + (Math.floor(y / 14) % 2) * 9) % 18 < 2);
      let g = mortar ? 30 : 70 + 25 * Math.sin(x * 0.7) * Math.sin(y * 0.5);
      const dx = (x - 50) / 18, dy = (y - 95) / 30;
      if (dx * dx < 1 && y > 60) g = 150 + 60 * (1 - Math.abs(dx));
      g *= 0.6 + 0.6 * (1 - y / DH);
      base[y * DW + x] = g;
    }
    const prevA = new Uint8Array(DW * DH), prevB = new Uint8Array(DW * DH), drawn = new Float32Array(DW * DH).fill(-999);
    let t = 0, first = true, sumA = 0, sumB = 0, n = 0;
    const frame = () => {
      t++;
      const flick = 1 + 0.06 * Math.sin(t * 1.7) + 0.04 * Math.sin(t * 4.3);
      const g = new Float32Array(DW * DH);
      for (let i = 0; i < g.length; i++) g[i] = Math.min(255, base[i] * flick + (Math.random() - 0.5) * 8);
      // error diffusion
      const e = Float32Array.from(g), A = new Uint8Array(DW * DH);
      for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
        const i = y * DW + x, v = e[i], o = v >= 128 ? 255 : 0, err = v - o; A[i] = o ? 1 : 0;
        if (x + 1 < DW) e[i + 1] += err * 7 / 16;
        if (y + 1 < DH) { if (x) e[i + DW - 1] += err * 3 / 16; e[i + DW] += err * 5 / 16; if (x + 1 < DW) e[i + DW + 1] += err / 16; }
      }
      // fixed ordered pattern with a dead band
      const B = new Uint8Array(DW * DH);
      for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
        const i = y * DW + x;
        if (Math.abs(g[i] - drawn[i]) >= 10) drawn[i] = g[i];
        B[i] = drawn[i] > (BAYER[y % 4][x % 4] + 0.5) * 16 ? 1 : 0;
      }
      let ca = 0, cb = 0;
      for (let i = 0; i < A.length; i++) { if (A[i] !== prevA[i]) ca++; if (B[i] !== prevB[i]) cb++; }
      prevA.set(A); prevB.set(B);
      if (!first) { sumA += ca; sumB += cb; n++; }
      // draw: changed dots in yellow for a moment
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, bc.width, bc.height);
      ctx.font = '12px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#141414';
      ctx.fillText('error diffusion', 10, 20); ctx.fillText('fixed pattern', 10 + DW * S + GAP, 20);
      const paint = (D, ox, changed) => {
        for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
          const i = y * DW + x;
          if (changed && changed[i]) { ctx.fillStyle = '#f2c14e'; ctx.fillRect(ox + x * S, TOP + y * S, S, S); }
          else if (!D[i]) { ctx.fillStyle = '#141414'; ctx.fillRect(ox + x * S, TOP + y * S, S, S); }
        }
      };
      paint(A, 10, first ? null : A.map((v, i) => v !== lastA[i]));
      paint(B, 10 + DW * S + GAP, first ? null : B.map((v, i) => v !== lastB[i]));
      lastA = A; lastB = B; first = false;
      const st = document.querySelectorAll('#boil-stats b');
      if (n) { st[0].textContent = Math.round(sumA / n).toLocaleString(); st[1].textContent = Math.round(sumB / n).toLocaleString(); }
    };
    let lastA = new Uint8Array(DW * DH), lastB = new Uint8Array(DW * DH);
    if (reduce) { frame(); frame(); }
    else {
      let last = 0, visible = false;
      new IntersectionObserver(([en]) => visible = en.isIntersecting).observe(bc);
      const loop = ts => { if (visible && ts - last > 125) { frame(); last = ts; } requestAnimationFrame(loop); };
      frame(); requestAnimationFrame(loop);
    }
  }
})();
