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
})();
