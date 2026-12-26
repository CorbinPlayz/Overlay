/* The rack of clear sheets. Each sheet is one thing that can sit on the stream: down in the rack = on, pulled up = off.
   Stack(el, [{ id, name, color, html, on }], id => clicked) */
function Stack(el, layers, onPick) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), n = layers.length;
  const PIC = `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<g class="pcD"><rect width="320" height="180" fill="#f7b267"/><rect width="320" height="70" fill="#f4845f"/><circle cx="222" cy="78" r="34" fill="#ffe29a"/>
<path d="M0 104 46 70 84 98 132 58 190 104 236 82 320 112V180H0Z" fill="#c8553d"/><path d="M0 128Q60 104 120 126T240 122T320 130V180H0Z" fill="#3f7d6e"/><path d="M0 150Q80 132 170 150T320 146V180H0Z" fill="#245c55"/>
<g fill="#1b4742"><path d="M30 146 40 112 50 146ZM48 150 56 124 64 150ZM270 144 281 106 292 144Z"/></g></g>
<g class="pcN"><rect width="320" height="180" fill="#1f5063"/><rect width="320" height="62" fill="#173f52"/><circle cx="222" cy="52" r="20" fill="#fdf3cf"/><g fill="#fff" opacity=".8"><circle cx="30" cy="24" r="1"/><circle cx="82" cy="40" r="1.2"/><circle cx="140" cy="18" r="1"/><circle cx="276" cy="26" r="1.2"/><circle cx="180" cy="34" r=".8"/></g>
<path d="M0 104 46 70 84 98 132 58 190 104 236 82 320 112V180H0Z" fill="#6fa3ad"/><path d="M132 58 151 73 140 76 130 71 118 77 112 75ZM46 70 60 80 50 84 40 80 30 82Z" fill="#fff"/><path d="M0 128Q60 104 120 126T240 122T320 130V180H0Z" fill="#cfe4e4"/><path d="M0 150Q80 132 170 150T320 146V180H0Z" fill="#f3f8f6"/>
<g fill="#24685a"><path d="M30 146 40 112 50 146ZM48 150 56 124 64 150ZM270 144 281 106 292 144Z"/></g><g fill="#fff"><path d="M36 125 40 112 44 125 40 122ZM53 134 56 124 59 134 56 131ZM276 122 281 106 286 122 281 118Z"/></g></g>
<g transform="translate(104 132)"><ellipse cx="0" cy="17" rx="15" ry="2.6" fill="#000" opacity=".25"/><rect x="-10" y="-9" width="20" height="25" rx="9" fill="#ffc940"/><circle cx="1" cy="0" r="2.2" fill="#1d2413"/><circle cx="7" cy="0" r="2.2" fill="#1d2413"/><g class="pcN"><path d="M-10 -5Q-8 -20 8 -19L13 -9 7 -11 10 -5Z" fill="#ff5c4d"/><circle cx="13" cy="-8" r="3" fill="#fff"/><rect x="-11" y="-8" width="22" height="4.5" rx="2.2" fill="#fff"/></g></g></svg>`;
  el.classList.add('stk');
  el.innerHTML = '<div class="stk-w"><div class="stk-s pic on" style="--z:' + (-n / 2) + '"><div class="stk-f">' + PIC + '</div></div>' +
    layers.map((l, i) => '<div class="stk-s' + (l.on ? ' on' : '') + '" data-l="' + l.id + '" style="--c:' + l.color + ';--i:' + i + ';--z:' + (i + 1 - n / 2) + '"><div class="stk-f"><div class="stk-g"></div></div><button type="button" class="stk-t" aria-pressed="' + !!l.on + '"></button></div>').join('') + '</div>';
  const w = el.querySelector('.stk-w'), S = {}, last = {};
  layers.forEach(l => { const s = S[l.id] = el.querySelector('[data-l="' + l.id + '"]'); s.querySelector('.stk-t').textContent = l.name; s.querySelector('.stk-g').innerHTML = l.html || ''; s.querySelector('.stk-t').onclick = () => onPick && onPick(l.id); });
  const size = () => { const px = w.offsetWidth; if (px) el.style.setProperty('--u', px / 100 + 'px'); };
  new ResizeObserver(size).observe(el); size();

  /* lean toward the mouse; a finger can drag it on a phone */
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0, drag = null, seen = true;
  const still = () => reduce.matches || el.classList.contains('flat') || document.body.classList.contains('calm') || document.body.classList.contains('nofx');
  function step() {
    x += (tx - x) * .12; y += (ty - y) * .12;
    el.style.setProperty('--tx', x.toFixed(2) + 'deg'); el.style.setProperty('--ty', y.toFixed(2) + 'deg'); el.style.setProperty('--gl', (y * 5).toFixed(1) + '%');
    raf = Math.abs(tx - x) + Math.abs(ty - y) > .03 ? requestAnimationFrame(step) : 0; if (!raf) el.classList.remove('live');
  }
  const go = (a, b) => { if (still() || !seen) return; tx = a; ty = b; el.classList.add('live'); if (!raf) raf = requestAnimationFrame(step); };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { const r = el.getBoundingClientRect(); go(Math.max(-1, Math.min(1, (r.top + r.height / 2 - e.clientY) / innerHeight)) * 11, Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / innerWidth * 1.5)) * 13); }
    else if (drag) go(tx, Math.max(-22, Math.min(28, drag.ty + (e.clientX - drag.x) * .16)));
  }, { passive:true });
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') drag = { x:e.clientX, ty }; }, { passive:true });
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, () => { drag = null; }, { passive:true }));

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
    set(id, on) { const s = S[id]; if (!s || s.classList.contains('on') === !!on) return; s.classList.toggle('on', !!on); s.querySelector('.stk-t').setAttribute('aria-pressed', !!on); },
    html(id, h) { if (last[id] === h) return; last[id] = h; S[id].querySelector('.stk-g').innerHTML = h; },
    flat(v) { el.classList.toggle('flat', v); if (v) { el.classList.remove('live'); } }
  };
}
