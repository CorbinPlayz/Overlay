/* New Year: a mirror ball comes down a tower at the side of the stream and lands at midnight.
   It shatters into its own tiles. They fly around the whole screen, circle the streamer, and snap together into the new year along the bottom.
   The picture is see-through and full screen: the middle stays clear, so the camera behind it can be seen all the time.
   Everything is drawn from one number, t = seconds since midnight, so a page that opens halfway joins in at the right moment.
   Saved on the board: nyOff (true = do not play), nyTest (time of the last test), nySide ('left' = tower on the left). */
const NewYear = (() => {
  const W = 1920, H = 1080, FROM = -60, TO = 23, Z = .92, CX = 0, TOP = 130, LOW = 730, R = 96, TAU = Math.PI * 2; let TX = 1690;   // TX = where the tower stands. Inside the tower everything is measured from its middle and drawn at size Z.
  const PAL = [[139, 61, 255], [47, 123, 255], [255, 43, 58], [236, 240, 255]];   // Caleb's purple, blue, red and white. Black is the edge of every tile.
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, out = k => 1 - Math.pow(1 - k, 3), io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const back = k => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2), rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, css = (c, a = 1) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')';
  const mix3 = (a, b, k) => css(a.map((v, i) => mix(v, b[i], k)));
  const FONT = '900 ', FACE = "px Archivo,'Arial Black',Arial,sans-serif";

  /* ---- the ball: rows of square mirrors on a sphere ---- */
  const tiles = []; for (let r = 0; r < 15; r++) { const a = (r + .5) / 15 * Math.PI - Math.PI / 2, n = Math.max(4, Math.round(Math.cos(a) * 30)); for (let i = 0; i < n; i++) tiles.push({ a, b:i / n * TAU, da:Math.PI / 15 * .45, db:TAU / n * .45, s:rnd(tiles.length + 1) }); }
  /* what a mirror facing (x, y, z) shows: bands of colored light around the room, and two bright lamps */
  function mirror(x, y, z, t, s) {
    const rx = 2 * z * x, ry = 2 * z * y, rz = 2 * z * z - 1, u = (Math.atan2(rx, rz) / TAU + 9 + t * .045 + s * .12) * 4, i = Math.floor(u) % 4, k = io(u % 1), A = PAL[i], B = PAL[(i + 1) % 4];
    const l = clamp(.34 + .5 * z + ry * -.28 + (s - .5) * .3, .12, 1.1), lamp = (a, b, c) => Math.pow(clamp(rx * a + ry * b + rz * c), 26), g = clamp(lamp(-.5, -.62, .6) + lamp(.72, -.3, .62) * .7 + (Math.sin(t * 5 + s * 90) > .985 ? .8 : 0));
    return [0, 1, 2].map(j => mix(mix(A[j], B[j], k) * l, 255, g));
  }
  /* ---- the new year in 5 by 7 letters, each dot cut in four, two numbers over two ---- */
  const DIG = ['01110100011000110001100011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '11111000100010000010000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010001001100'];
  const CELL = 22, DX = 454, DY = 736, EXTRA = 190, cells = {};
  function plan(year) {
    if (cells[year]) return cells[year]; const c = []; String(year).split('').forEach((n, q) => { const ox = DX + q * 264, oy = DY; for (let i = 0; i < 35; i++) if (DIG[+n][i] === '1') for (let j = 0; j < 4; j++) c.push([ox + (i % 5) * 44 + (j % 2) * CELL + CELL / 2, oy + Math.floor(i / 5) * 44 + (j >> 1) * CELL + CELL / 2, q]); });
    const order = c.map((_, i) => i).sort((a, b) => rnd(a + 7) - rnd(b + 7)); return cells[year] = order.map(i => c[i]).concat(Array.from({ length:EXTRA }, (_, i) => [0, 0, i % 4, 1]));   // the last ones are only there for the flight
  }

  /* how far down the tower the ball is, 0 to 1: slow at first, then one notch on every one of the last ten seconds */
  const way = t => { if (t <= -10) return .3 * io(clamp((t - FROM - 2) / 48)); const s = Math.min(10, Math.floor(t + 10)), f = t + 10 - s; return .3 + .07 * Math.min(10, s + clamp((f - .78) / .22) ** 2); };
  const ballY = t => mix(TOP, LOW, way(t));

  function poly(g, p, fill, edge) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); if (edge) { g.strokeStyle = edge; g.stroke(); } }
  function words(g, s, x, y, size, fill, line) { g.font = FONT + size + FACE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (line) { g.lineWidth = line; g.strokeStyle = '#07040f'; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); }
  function glow(g, x, y, r, c, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, css(c, a)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }

  /* ---- before midnight ---- */
  function tower(g, t, k) {
    const y = ballY(t), base = LOW + R + 14, n = Math.ceil(-t), last = t > -10.0001, f = t - Math.floor(t), rise = (1 - out(k)) * 900, pw = clamp((t + 45) / 45) * .5 + (last ? .3 + .3 * (1 - f) : 0), by = y * Z; g.save(); g.globalAlpha = k;
    g.globalCompositeOperation = 'lighter';
    /* the sides of the screen light up with every one of the last ten seconds. The middle stays clear. */
    if (last) edges(g, PAL[n % 3], .06 + .2 * (1 - out(f)) * (1 + (t + 10) / 10));
    /* laser beams across the whole screen, longer and brighter as midnight comes */
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * (i % 2 ? .22 : -.17) + (last ? n * .5 + out(f) * .18 : 0), L = 500 + pw * 1500, w = .012 + .01 * Math.sin(t * 3 + i), c = PAL[i % 4], q = g.createRadialGradient(TX, by, R * .7, TX, by, L); q.addColorStop(0, css(c, .6 * pw)); q.addColorStop(.35, css(c, .26 * pw)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(TX, by); g.lineTo(TX + Math.cos(a - w) * L, by + Math.sin(a - w) * L); g.lineTo(TX + Math.cos(a + w) * L, by + Math.sin(a + w) * L); g.fill(); }
    /* disco lights: soft ovals that drift over everything */
    for (let i = 0; i < 70; i++) { const a = rnd(i) * TAU + t * (.1 + rnd(i + 40) * .05), d = 200 + rnd(i + 80) * 1550, x = TX + Math.cos(a) * d, v = by + Math.sin(a) * d * .8, z = 1 + d / 800; if (x < -40 || x > W + 40 || v < -40 || v > H + 40) continue; g.fillStyle = css(PAL[i % 4], (.1 + .2 * pw) * (.55 + .45 * Math.sin(t * 2 + i))); g.beginPath(); g.ellipse(x, v, (9 + rnd(i + 9) * 9) * z, (6 + rnd(i + 5) * 5) * z, a, 0, TAU); g.fill(); }
    if (last) { const q = f; g.strokeStyle = css(PAL[n % 3], .5 * (1 - q)); g.lineWidth = 10 * (1 - q) + 1; g.beginPath(); g.arc(TX, by, R + 1500 * out(q), 0, TAU); g.stroke(); }
    glow(g, TX, by, R * 2.6, PAL[Math.floor(Math.max(0, t + 60) / 2) % 3], .34 + (last ? .3 * (1 - f) : 0)); g.globalCompositeOperation = 'source-over';
    g.translate(TX, rise); g.scale(Z, Z);
    /* the tower: two rails, cross bars, and a lamp for each of the last ten seconds */
    g.lineCap = 'round'; for (const s of [-1, 1]) { g.strokeStyle = '#07040f'; g.lineWidth = 15; g.beginPath(); g.moveTo(CX + s * 30, -40); g.lineTo(CX + s * 30, base); g.stroke(); g.strokeStyle = '#c9cfe6'; g.lineWidth = 7; g.stroke(); }
    g.strokeStyle = '#07040f'; g.lineWidth = 9; g.beginPath(); for (let v = -40; v < base - 10; v += 40) { g.moveTo(CX - 30, v); g.lineTo(CX + 30, v + 20); g.lineTo(CX - 30, v + 40); } g.stroke(); g.strokeStyle = '#8089ad'; g.lineWidth = 4; g.stroke();
    for (let i = 10; i > 0; i--) { const v = mix(TOP, LOW, .3 + .07 * (10 - i)), lit = last && n <= i, now = last && n === i, x = CX + (i % 2 ? 1 : -1) * 168, c = PAL[i % 3], z = now ? 1 + .45 * (1 - out(clamp(f * 1.6))) : 1;
      g.strokeStyle = lit ? css(c) : 'rgba(7,4,15,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(CX + Math.sign(x - CX) * 40, v); g.lineTo(x - Math.sign(x - CX) * 30, v); g.stroke(); if (lit) { g.globalCompositeOperation = 'lighter'; glow(g, x, v, 62, c, now ? .8 : .35); g.globalCompositeOperation = 'source-over'; }
      g.save(); g.translate(x, v); g.scale(z, z); g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fillStyle = lit ? css(c) : '#171226'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#07040f'; g.stroke(); words(g, String(i), 0, 2, 28, lit ? '#fff' : '#8d86a8'); g.restore(); }
    /* the foot, with the seconds on it */
    poly(g, [CX - 120, base, CX + 120, base, CX + 150, base + 76, CX - 150, base + 76], '#0d0918', '#07040f'); g.fillStyle = css(PAL[0]); g.fillRect(CX - 122, base - 4, 244, 8); words(g, n > 0 ? '0:' + String(Math.min(59, n)).padStart(2, '0') : '0:00', CX, base + 42, 50, '#fff');
    ball(g, t, y, last ? 1 + .07 * (1 - out(clamp(f * 2.5))) : 1); if (last && n > 0) { const z = 1 + .7 * (1 - out(clamp(f * 3.2))); g.save(); g.globalAlpha = k * clamp(f * 9 + .2); g.translate(CX, y + 4); g.scale(z, z); words(g, String(n), 0, 0, 118, '#fff', 20); g.restore(); }
    g.restore();
  }
  function edges(g, c, a) { const q = (x0, x1) => { const e = g.createLinearGradient(x0, 0, x1, 0); e.addColorStop(0, css(c, a)); e.addColorStop(1, css(c, 0)); return e; }; g.fillStyle = q(0, 420); g.fillRect(0, 0, 420, H); g.fillStyle = q(W, W - 420); g.fillRect(W - 420, 0, 420, H); }
  function ball(g, t, y, z) {
    const spin = t * .55 + (t > -10 ? (t + 10) ** 2 * .035 : 0), r = R * z; open = t > -3 ? (Math.floor(t + 3) + out(clamp((t + 3) % 1 * 3))) / 3 : 0, jx = open * 3 * Math.sin(t * 71), jy = open * 3 * Math.cos(t * 83); g.save(); g.translate(jx, jy); g.beginPath(); g.arc(CX, y, r + 5, 0, TAU); g.fillStyle = '#07040f'; g.fill(); g.lineWidth = 1;
    if (open) { const q = g.createRadialGradient(CX, y, 0, CX, y, r + 5); q.addColorStop(0, '#fff'); q.addColorStop(.7, mix3(PAL[3], PAL[0], open * .5)); q.addColorStop(1, css(PAL[0])); g.globalAlpha = Math.min(1, open * 1.3); g.fillStyle = q; g.fill(); g.globalAlpha = 1; }
    const P = (a, b) => [CX + Math.cos(a) * Math.sin(b) * r, y + (Math.sin(a) * .97 - Math.cos(a) * Math.cos(b) * .2) * r];
    for (const q of tiles) { const b = q.b + spin, z0 = Math.cos(q.a) * Math.cos(b), x0 = Math.cos(q.a) * Math.sin(b), y0 = Math.sin(q.a); if (z0 * .98 + y0 * .2 < .02) continue; const sh = 1 - open * (.16 + q.s * .2), u = q.da * sh, v = q.db * sh, lift = open * (6 + 34 * q.s * q.s), m = P(q.a, b), lx = (m[0] - CX) / r * lift, ly = (m[1] - y) / r * lift, k4 = [...P(q.a - u, b - v), ...P(q.a - u, b + v), ...P(q.a + u, b + v), ...P(q.a + u, b - v)];
      poly(g, k4.map((e, i) => e + (i % 2 ? ly : lx)), css(mirror(x0, y0, Math.max(.05, z0), t, q.s))); }
    g.fillStyle = '#c9cfe6'; g.strokeStyle = '#07040f'; g.lineWidth = 4; g.beginPath(); g.roundRect(CX - 20, y - r - 16, 40, 20, 5); g.fill(); g.stroke(); g.restore();
  }

  /* ---- midnight: the tiles fly off, swirl, and become the year ---- */
  function year(g, t, Y) {
    const C = plan(Y), fall = clamp((t - 18.6) / 4), gone = clamp((t - 21.6) / 1.2);
    const bx = TX, by = LOW * Z;
    if (t < 1.4) { const k = clamp(t / 1.4); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, bx, by, 200 + 1100 * out(k), [255, 255, 255], .8 * (1 - k) ** 1.5); edges(g, [255, 255, 255], .5 * (1 - k)); for (let i = 0; i < 4; i++) { const q = clamp((t - i * .13) / 1.1); if (q <= 0 || q >= 1) continue; g.lineWidth = 34 * (1 - q); g.strokeStyle = css(PAL[i], 1 - q); g.beginPath(); g.arc(bx, by, 60 + 1650 * out(q), 0, TAU); g.stroke(); } g.restore(); }
    if (t < 1.6) { g.save(); g.globalAlpha = 1 - clamp((t - .15) / 1); g.translate(TX, out(clamp(t / 1.6)) * 260); g.scale(Z, Z); const base = LOW + R + 14; poly(g, [-120, base, 120, base, 150, base + 76, -150, base + 76], '#0d0918'); for (const s of [-1, 1]) { g.strokeStyle = '#c9cfe6'; g.lineWidth = 7; g.beginPath(); g.moveTo(s * 30, -40); g.lineTo(s * 30, base); g.stroke(); } g.restore(); }
    fire(g, t);
    /* the number glows, and each of the four digits lands with its own ring */
    g.save(); g.globalCompositeOperation = 'lighter'; const lit = clamp((t - 3.1) / .5) * (1 - clamp((t - 18.4) / .8)); if (lit > 0) for (let q = 0; q < 4; q++) glow(g, DX + 110 + q * 264, DY + 154, 215, PAL[(q + Math.max(0, Math.floor((t - 4.9 - .5) / 2.6) + 1)) % 4], lit * (.3 + .08 * Math.sin(t * 2.4 + q)));
    for (let q = 0; q < 4; q++) { const k = clamp((t - 3.52 - q * .28) / .7); if (k <= 0 || k >= 1) continue; g.strokeStyle = css(PAL[q], 1 - k); g.lineWidth = 14 * (1 - k); g.beginPath(); g.ellipse(DX + 110 + q * 264, DY + 154, 40 + 105 * out(k), 50 + 125 * out(k), 0, 0, TAU); g.stroke(); } g.restore(); g.lineWidth = 3;
    C.forEach(([tx, ty, q, spare], i) => {
      const a = rnd(i * 3 + 1) * TAU, r0 = Math.sqrt(rnd(i * 3 + 2)) * R * Z, sx = bx + Math.cos(a) * r0, sy = by + Math.sin(a) * r0, v = 300 + rnd(i + 500) * 1050, e = out(clamp(t / 1.2));
      let x = sx + Math.cos(a) * v * e, y = sy + Math.sin(a) * v * e * .8 - 160 * e + 50 * t * t;
      /* caught in a ring around the streamer: near tiles are big and bright, the ones behind him small and faint */
      const into = io(clamp((t - .45 - rnd(i + 11) * .3) / .85)), band = rnd(i + 600), th = a + .75 * t * t + t * 2.1, rad = 640 + 250 * rnd(i + 700), deep = Math.sin(th);
      x = mix(x, W / 2 + Math.cos(th) * rad, into); y = mix(y, 430 + (band - .5) * 200 + deep * 330 - Math.cos(th) * 70, into);
      const late = 2.75 + q * .28 + ((tx - DX) % 264) / 264 * .16 + rnd(i + 90) * .16, k = spare ? 0 : clamp((t - late) / .62), m = io(k), away = spare ? clamp((t - 2.9 - rnd(i) * .5) / 1.1) : 0; x = mix(x, tx, m); y = mix(y, ty, m) - Math.sin(m * Math.PI) * 60; if (away >= 1) return; if (away) { x += Math.cos(th) * 900 * away * away; y += deep * 400 * away * away + 300 * away * away; }
      const free = 1 - m, land = t - late - .62, pop = land > 0 && land < .3 ? 1 + .45 * Math.sin(land / .3 * Math.PI) : 1; let rot = free * (a + t * (4 + rnd(i) * 5)), flip = mix(1, Math.cos(t * (5 + rnd(i + 3) * 6) + a), free), size = (CELL - 2) * pop * mix(1, mix(1.1, 1.15 + deep * .75, into), free);
      /* waves of light: every tile turns over once as the wave goes by, and shows the next color */
      const w = (t - 4.9) - (tx - DX + (ty - DY) * .8) / 1300, wave = Math.floor(w / 2.6), wf = w / 2.6 - wave; let col = PAL[(q + Math.max(0, wave + 1)) % 4], hot = 0;
      if (w > 0 && wf < .2) { const u = wf / .2; flip = Math.cos(u * Math.PI); hot = Math.sin(u * Math.PI); if (u < .5) col = PAL[(q + wave) % 4]; }
      if (fall > 0) { const s = clamp(t - 18.6 - rnd(i + 200) * 1.3 - (1 - ty / H) * .5, 0, 9); y += 430 * s * s; x += Math.sin(a + s * 3) * 26 * s; rot += s * (rnd(i + 30) - .5) * 9; flip *= Math.cos(s * 6); }
      if (y > H + 30) return; const tw = Math.sin(t * 3 + i * 1.7), l = .8 + .22 * tw + (rnd(i + 77) - .5) * .28, c = col.map(n => mix(n * l, 255, clamp(hot + (tw > .97 ? .6 : 0) + free * (.12 + .3 * clamp(deep) * into) + (land > 0 ? .9 * (1 - clamp(land / .35)) : 0))));
      const h = size / 2, cs = Math.cos(rot), sn = Math.sin(rot), fx = Math.max(.08, Math.abs(flip)) * h, edge = clamp((H - y) / 26); g.globalAlpha = (1 - gone) * edge * (1 - away) * mix(1, mix(1, clamp(.66 + deep * .6, .22, 1), into), free); const p = [-fx, -h, fx, -h, fx, h, -fx, h], z = []; for (let j = 0; j < 8; j += 2) z.push(x + p[j] * cs - p[j + 1] * sn, y + p[j] * sn + p[j + 1] * cs); poly(g, z, css(c), '#07040f');
      if (k >= 1 && !fall) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x - fx + 2, y - h + 2, Math.max(0, fx * 2 - 4), 3); }
    });
    g.globalAlpha = 1; const gone2 = 1 - clamp((t - 19) / .7); if (t > 4.5 && gone2 > 0) ['Happy', 'New', 'Year'].forEach((s, i) => { const u = (t - 4.5 - i * .17) / .6; if (u <= 0) return; const k = back(clamp(u)); g.save(); g.globalAlpha = gone2 * clamp(u * 3); g.translate(DX + 506 + [-318, 6, 288][i], DY - 66); g.scale(k, k); g.rotate(Math.sin(t * 1.6 + i) * .014); words(g, s, 0, 0, 92, '#fff', 22); g.restore(); });
  }
  /* fireworks that stay inside the box */
  function fire(g, t) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let b = 0; b < 26; b++) { const at = b < 5 ? .1 + b * .3 : 3.3 + (b - 5) * .78 + rnd(b) * .4, s = t - at; if (s < 0 || s > 1.7) continue; const x = b % 2 ? 130 + rnd(b + 20) * 380 : W - 130 - rnd(b + 20) * 380, y = 150 + rnd(b + 60) * 430, c = PAL[b % 4], f = 1 - s / 1.7, d = x0 => x0 * (1 - Math.exp(-3.1 * s));
      if (s < .3) glow(g, x, y, 170, c, .7 * (1 - s / .3)); for (let i = 0; i < 44; i++) { const a = i / 44 * TAU + b, v = (i % 3 ? 270 : 160) * (.9 + rnd(i + b * 31) * .25), q = d(v), q2 = d(v) * mix(.62, .9, s / 1.7), dy = 34 * s * s, X = x + Math.cos(a) * q, V = y + Math.sin(a) * q + dy, e = 1; g.strokeStyle = css(i % 3 ? c : [255, 255, 255], f * e * (s > .9 ? .5 + .5 * Math.sin(t * 40 + i) : 1)); g.lineWidth = 8 * f + 1.5; g.beginPath(); g.moveTo(x + Math.cos(a) * q2, y + Math.sin(a) * q2 + dy * .8); g.lineTo(X, V); g.stroke(); } }
    g.restore();
  }
  function draw(g, t, Y) { g.clearRect(0, 0, W, H); if (t < FROM || t > TO) return; g.save(); if (t < 0) tower(g, t, clamp((t - FROM) / .9)); else year(g, t, Y); g.restore(); }

  /* the midnight this moment belongs to: the next January 1, or the one that just passed */
  function midnight(now) { const a = new Date(now), y = new Date(a.getFullYear(), 0, 1).getTime(); return now - y < TO * 1000 ? y : new Date(a.getFullYear() + 1, 0, 1).getTime(); }

  /* io: canvas, off() = clock correction in ms, snd(id, length), quiet = the panel's silent copy */
  function board(io) {
    const c = io.canvas, g = c.getContext('2d'); c.width = W; c.height = H; let s = {}, ready = !!io.solo, test = 0, testSeen, raf = 0, lastN = 99, won = false, shown = false;
    const now = () => Date.now() + (io.off ? io.off() : 0), zero = () => test || midnight(now()), year4 = () => new Date(midnight(now()) + 864e5).getFullYear(), snd = (a, b) => { try { if (io.snd) io.snd(a, b); } catch (e) {} };
    let clear = false; const room = v => { if (v !== clear) { clear = v; if (io.room) io.room(v); } };   // the bottom of the screen is free while the year stands there
    function stop() { room(false); cancelAnimationFrame(raf); raf = 0; if (shown) { shown = false; c.classList.remove('on'); g.clearRect(0, 0, W, H); } test = 0; lastN = 99; won = false; }
    function frame() {
      raf = 0; const t = (now() - zero()) / 1000; TX = s.nySide === 'left' ? W - 1690 : 1690; if (t > TO || t < FROM || (!test && s.nyOff)) return stop(); if (!shown) { shown = true; c.classList.add('on'); }
      draw(g, t, year4()); room(t > 2.2 && t < 20.5); const n = Math.ceil(-t); if (n <= 10 && n >= 2 && n < lastN) snd('gameLetter'); lastN = Math.min(lastN, n); if (!won && t > -1.1) { won = true; if (t < .5) snd('goalWin', 14); }
      raf = requestAnimationFrame(frame);
    }
    function tick() { if (!ready || raf || io.quiet) return; const t = (now() - zero()) / 1000; if (test || (!s.nyOff && t >= FROM && t <= TO)) frame(); }
    const play = from => { stop(); test = now() - from * 1000; frame(); };
    if (!io.quiet) setInterval(tick, 250);
    return { play, stop, on:() => shown, sync(d) { const first = !ready; s = d; ready = true; const a = d.nyTest || 0; if (!first && a && a !== testSeen && !io.quiet) play(-14); testSeen = a; if (!first && !test && d.nyOff && shown) stop(); tick(); } };
  }
  return { board, side:l => { TX = l ? W - 1690 : 1690; }, draw, midnight, W, H, FROM, TO };
})();
