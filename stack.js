/* The rack of clear sheets. Each sheet is one thing that can sit on the stream: down in the rack = on, pulled up = off.
   Stack(el, [{ id, name, color, html, on }], id => clicked, options)
   options.move = { id:{ at() -> {x,y}, put(x, y, done), half() -> {x,y} } } lets a thing be dragged around on its sheet. x and y go from 0 to 1 across the stream.
   options.sound(name) plays 'thunk' and 'tick'. Everything moves only while it is touched. */
function Stack(el, layers, onPick, opt) {
  opt = opt || {}; const MV = opt.move || {}, noise = opt.sound || (() => {});
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), n = layers.length;
  const PIC = `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<g class="pcD"><rect width="320" height="180" fill="#a9d8dc"/><rect width="320" height="70" fill="#74bccb"/><circle cx="222" cy="78" r="34" fill="#fff0b8"/>
<path d="M0 104 46 70 84 98 132 58 190 104 236 82 320 112V180H0Z" fill="#4f97a3"/><path d="M0 128Q60 104 120 126T240 122T320 130V180H0Z" fill="#3f7d6e"/><path d="M0 150Q80 132 170 150T320 146V180H0Z" fill="#245c55"/>
<g fill="#1b4742"><path d="M30 146 40 112 50 146ZM48 150 56 124 64 150ZM270 144 281 106 292 144Z"/></g></g>
<g class="pcN"><rect width="320" height="180" fill="#1f5063"/><rect width="320" height="62" fill="#173f52"/><circle cx="222" cy="52" r="20" fill="#fdf3cf"/><g fill="#fff" opacity=".8"><circle cx="30" cy="24" r="1"/><circle cx="82" cy="40" r="1.2"/><circle cx="140" cy="18" r="1"/><circle cx="276" cy="26" r="1.2"/><circle cx="180" cy="34" r=".8"/></g>
<path d="M0 104 46 70 84 98 132 58 190 104 236 82 320 112V180H0Z" fill="#6fa3ad"/><path d="M132 58 151 73 140 76 130 71 118 77 112 75ZM46 70 60 80 50 84 40 80 30 82Z" fill="#fff"/><path d="M0 128Q60 104 120 126T240 122T320 130V180H0Z" fill="#cfe4e4"/><path d="M0 150Q80 132 170 150T320 146V180H0Z" fill="#f3f8f6"/>
<g fill="#24685a"><path d="M30 146 40 112 50 146ZM48 150 56 124 64 150ZM270 144 281 106 292 144Z"/></g><g fill="#fff"><path d="M36 125 40 112 44 125 40 122ZM53 134 56 124 59 134 56 131ZM276 122 281 106 286 122 281 118Z"/></g></g>
<g transform="translate(104 132)"><ellipse cx="0" cy="17" rx="15" ry="2.6" fill="#000" opacity=".25"/><rect x="-10" y="-9" width="20" height="25" rx="9" fill="#ffc940"/><circle cx="1" cy="0" r="2.2" fill="#1d2413"/><circle cx="7" cy="0" r="2.2" fill="#1d2413"/><g class="pcN"><path d="M-10 -5Q-8 -20 8 -19L13 -9 7 -11 10 -5Z" fill="#ff5c4d"/><circle cx="13" cy="-8" r="3" fill="#fff"/><rect x="-11" y="-8" width="22" height="4.5" rx="2.2" fill="#fff"/></g></g></svg>`;
  el.classList.add('stk');
  el.innerHTML = '<div class="stk-w"><div class="stk-s pic on" style="--z:' + (-n / 2) + '"><div class="stk-f">' + PIC + '</div></div>' +
    layers.map((l, i) => '<div class="stk-s' + (l.on ? ' on' : '') + '" data-l="' + l.id + '" style="--c:' + l.color + ';--i:' + i + ';--z:' + (i + 1 - n / 2) + '"><div class="stk-f"><div class="stk-g"><div class="stk-m"></div></div><u></u><u></u></div><i></i><i></i><i></i><i></i><button type="button" class="stk-t" aria-pressed="' + !!l.on + '"></button></div>').join('') + '</div>';
  const w = el.querySelector('.stk-w'), S = {}, last = {}; let picked = -9999;
  layers.forEach(l => { const s = S[l.id] = el.querySelector('[data-l="' + l.id + '"]'); s.querySelector('.stk-t').textContent = l.name; s.querySelector('.stk-m').innerHTML = l.html || ''; s.querySelector('.stk-t').onclick = () => { picked = performance.now(); if (onPick) onPick(l.id); }; });
  const size = () => { const px = w.offsetWidth; if (px) el.style.setProperty('--u', px / 100 + 'px'); };
  new ResizeObserver(size).observe(el); size();

  /* The rack leans a little toward the mouse while the mouse is near it. Drag an empty spot to spin it, double-click to straighten it. */
  let tx = 0, ty = 0, x = 0, y = 0, sx = 0, sy = 0, vx = 0, vy = 0, home = false, raf = 0, spin = null, held = null, seen = true, tilt = 0, want = 0;
  const still = () => reduce.matches || document.body.classList.contains('calm') || document.body.classList.contains('nofx'), flat = () => el.classList.contains('flat');
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), area = () => el.closest('.panel') || el;
  function step() {
    raf = 0; x += (tx - x) * .12; y += (ty - y) * .12;
    if (home) { sx *= .84; sy *= .84; if (Math.abs(sx) + Math.abs(sy) < .05) { sx = sy = 0; home = false; } } else if (!spin) { sy = lim(sy + vy, -78, 26); sx = lim(sx + vx, -24, 20); vx *= .92; vy *= .92; }
    if (held || tilt) { tilt += (want - tilt) * .2; want *= .86; if (!held && Math.abs(tilt) < .08) tilt = 0; const m = held || lastHeld; if (m) m.m.style.setProperty('--r', tilt.toFixed(2) + 'deg'); }
    el.style.setProperty('--tx', (x + sx).toFixed(2) + 'deg'); el.style.setProperty('--ty', (y + sy).toFixed(2) + 'deg'); el.style.setProperty('--gl', ((y + sy) * 5).toFixed(1) + '%');
    if (home || held || tilt || spin || Math.abs(tx - x) + Math.abs(ty - y) > .03 || Math.abs(vx) + Math.abs(vy) > .02) kickRack(); else el.classList.remove('live');
  }
  const kickRack = () => { if (!raf) raf = requestAnimationFrame(step); }, lean = (a, b) => { if (still() || flat() || !seen) a = b = 0; if (a === tx && b === ty) return; tx = a; ty = b; el.classList.add('live'); kickRack(); };
  area().addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || spin || held) return; const r = el.getBoundingClientRect(); lean(lim((r.top + r.height / 2 - e.clientY) / innerHeight, -1, 1) * 9, lim((e.clientX - r.left - r.width / 2) / innerWidth * 1.5, -1, 1) * 10); }, { passive:true });
  area().addEventListener('pointerleave', () => { if (!spin && !held) lean(0, 0); });
  el.addEventListener('pointerdown', e => {
    if (e.button || flat() || still() || e.target.closest('button, .stk-m')) return;
    spin = { x:e.clientX, y:e.clientY, t:e.timeStamp }; home = false; vx = vy = 0; try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('live', 'spin'); kickRack();
  });
  el.addEventListener('pointermove', e => { if (!spin) return; const dx = e.clientX - spin.x, dy = e.clientY - spin.y, dt = Math.max(8, e.timeStamp - spin.t); sy = lim(sy + dx * .2, -78, 26); if (e.pointerType === 'mouse') sx = lim(sx - dy * .12, -24, 20); vy = lim(dx * .2 / dt * 16, -5, 5); vx = e.pointerType === 'mouse' ? lim(-dy * .12 / dt * 16, -3, 3) : 0; spin = { x:e.clientX, y:e.clientY, t:e.timeStamp }; });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => el.addEventListener(k, e => { if (!spin) return; if (e.timeStamp - spin.t > 90) vx = vy = 0; spin = null; el.classList.remove('spin'); kickRack(); }));
  el.addEventListener('dblclick', e => { if (e.target.closest('button, .stk-m')) return; home = true; vx = vy = 0; el.classList.add('live'); kickRack(); });

  /* Dragging a thing on its sheet. The four corners say where the tilted sheet really is on the screen, so the thing stays exactly under the mouse at any angle. */
  let lastHeld = null;
  function onSheet(s, px, py) {
    const [a, b, c, d] = s.cs.map(n => { const r = n.getBoundingClientRect(); return [r.left, r.top]; }), dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1], q = dx1 * dy2 - dx2 * dy1 || 1e-6;
    const g = (dx3 * dy2 - dx2 * dy3) / q, h = (dx1 * dy3 - dx3 * dy1) / q, A = b[0] - a[0] + g * b[0], B = d[0] - a[0] + h * d[0], D = b[1] - a[1] + g * b[1], E = d[1] - a[1] + h * d[1];
    const m = A - g * px, n = B - h * px, o = D - g * py, p = E - h * py, u = px - a[0], v = py - a[1], z = m * p - n * o || 1e-6; return { x:(u * p - n * v) / z, y:(m * v - u * o) / z };
  }
  const place = (s, p) => { s.m.style.left = (p.x - .5) * 100 + '%'; s.m.style.top = (p.y - .5) * 100 + '%'; };
  layers.forEach(l => {
    const s = S[l.id], M = MV[l.id]; s.m = s.querySelector('.stk-m'); s.cs = [...s.querySelectorAll(':scope > i')]; s.gl = [...s.querySelectorAll('.stk-f > u')]; if (!M) return;
    s.classList.add('drg'); place(s, M.at()); let g = null, p = null, snapX = false, snapY = false, lx = 0;
    s.m.addEventListener('pointerdown', e => { if (e.button || !s.classList.contains('on')) return; e.stopPropagation(); e.preventDefault(); s.m.setPointerCapture(e.pointerId); p = M.at(); const o = onSheet(s, e.clientX, e.clientY); g = { x:o.x - p.x, y:o.y - p.y, from:p, moved:false }; lx = e.clientX; held = lastHeld = s; s.classList.add('held'); home = false; vx = vy = 0; tx = x; ty = y; kickRack(); });
    s.m.addEventListener('pointermove', e => {
      if (!g) return; const o = onSheet(s, e.clientX, e.clientY), h = M.half(); let X = lim(o.x - g.x, h.x, 1 - h.x), Y = lim(o.y - g.y, h.y, 1 - h.y); if (!g.moved && Math.hypot(X - g.from.x, Y - g.from.y) < .006) return; g.moved = true;
      const a = !e.shiftKey && Math.abs(X - .5) < .014, b = !e.shiftKey && Math.abs(Y - .5) < .02; if (a) X = .5; if (b) Y = .5; if (a && !snapX || b && !snapY) noise('tick'); snapX = a; snapY = b; s.gl[0].classList.toggle('on', a); s.gl[1].classList.toggle('on', b);
      p = { x:X, y:Y }; place(s, p); if (!still()) want = lim(want + (e.clientX - lx) * .55, -13, 13); lx = e.clientX; M.put(X, Y, false);
    });
    const end = () => { if (!g) return; const was = g; g = null; held = null; s.classList.remove('held'); s.gl.forEach(u => u.classList.remove('on')); snapX = snapY = false; want = 0; kickRack(); if (was.moved) { M.put(p.x, p.y, true, was.from); noise('thunk'); } };
    s.m.addEventListener('pointerup', end); s.m.addEventListener('pointercancel', end);
  });

  /* rest the mouse on a tab: its sheet slides up out of the pile and the others step back, so you can read it */
  let hovT = 0, hov = null; const lift = s => { if (hov === s) return; if (hov) hov.classList.remove('hov'); hov = s; el.classList.toggle('peek', !!s); if (s) s.classList.add('hov'); };
  el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; clearTimeout(hovT); const t = e.target.closest('.stk-t, .stk-m'), s = t && !held && !spin ? t.closest('.stk-s') : null; hovT = setTimeout(() => { if (!held && !spin) lift(s); }, hov ? 60 : 160); });
  el.addEventListener('pointerleave', () => { clearTimeout(hovT); lift(null); });
  /* a sheet lands: the pile takes the weight */
  function thud(s) { if (still() || flat() || !seen || document.hidden) return; w.animate([{ translate:'0 0' }, { translate:'0 5px', offset:.3 }, { translate:'0 -1.5px', offset:.65 }, { translate:'0 0' }], { duration:240, easing:'ease-out' }); if (performance.now() - picked < 1500) noise('thunk'); }

  /* snow in front of the rack while the Christmas look is on */
  const cv = document.createElement('canvas'); el.appendChild(cv); const g = cv.getContext('2d'); let F = [], sr = 0, lt = 0;
  function snow(t) {
    sr = 0; const ok = document.documentElement.classList.contains('xmas') && seen && !document.hidden && !reduce.matches && !document.body.classList.contains('calm') && !document.body.classList.contains('nofx');
    if (!ok) { if (cv.width) cv.width = 0; return; }
    const W = el.clientWidth, H = el.clientHeight, dt = Math.min(50, t - lt || 16) / 1000; lt = t;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; F = Array.from({ length:Math.min(70, W / 9 | 0) }, () => ({ x:Math.random() * W, y:Math.random() * H, r:1 + Math.random() * 2.4, p:Math.random() * 6.3 })); }
    g.clearRect(0, 0, W, H); g.fillStyle = '#fff';
    for (const f of F) { f.y += (16 + f.r * 15) * dt; f.p += dt; f.x += Math.sin(f.p) * 9 * dt + y * f.r * .4 * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } g.globalAlpha = Math.max(0, Math.min(1, f.y / 40, (H - f.y) / 60, .25 + f.r * .2)); if (g.globalAlpha > 0) { g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); } }
    sr = requestAnimationFrame(snow);
  }
  const kick = () => { if (!sr) sr = requestAnimationFrame(snow); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; kick(); }).observe(el);
  document.addEventListener('visibilitychange', kick); setInterval(kick, 3000);

  return {
    set(id, on) { const s = S[id]; if (!s || s.classList.contains('on') === !!on) return; s.classList.toggle('on', !!on); if (on) setTimeout(() => { if (s.classList.contains('on')) thud(s); }, 230); s.querySelector('.stk-t').setAttribute('aria-pressed', !!on); },
    html(id, h) { if (last[id] === h) return; last[id] = h; S[id].m.innerHTML = h; },
    place(id) { const s = S[id], M = MV[id]; if (M && held !== s) place(s, M.at()); },
    flat(v) { el.classList.toggle('flat', v); lift(null); vx = vy = 0; if (v) { home = true; tx = ty = 0; el.classList.add('live'); kickRack(); } }
  };
}
