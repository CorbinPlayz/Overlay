/* The big stream moments: goal reached, raid, poll winner, W and L, and the small hop when a follower comes in.
   Everything is built from clear sheets in 3D. Nothing exists on the page until something plays, and it all goes away after.
   Times are in seconds. Confetti is always drawn behind the words. */
const Show = (() => {
  const OUT = 'cubic-bezier(.23,1,.32,1)', IO = 'cubic-bezier(.77,0,.175,1)', DROP = 'cubic-bezier(.3,1.35,.5,1)', FALL = 'cubic-bezier(.55,0,.9,.5)';
  const CX = 960, R = (a, b) => a + Math.random() * (b - a), live = {}, line = [];
  const mk = (cls, css, html) => { const e = document.createElement('div'); e.className = cls; if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  /* move something: frames, when it starts, how long. The first move of an element also holds its starting pose until then. */
  const A = (el, frames, at, dur, ease, first) => el.animate(frames, { delay:at * 1000, duration:dur * 1000, easing:ease || 'linear', fill:first === false ? 'forwards' : 'both' });
  /* thick 3D lettering: copies of the word stacked in depth, lit face in front */
  const word = (txt, px, face, side, depth, n) => { const w = mk('shW', 'font-size:' + px + 'px'); n = n || 6; for (let i = 0; i < n; i++) { const b = document.createElement('b'); b.textContent = txt; b.style.cssText = 'transform:translateZ(' + (i * depth / (n - 1) / px).toFixed(4) + 'em);color:' + (i === n - 1 ? face : side); w.appendChild(b); } return w; };
  const fit = (el, max) => { const w = el.scrollWidth || el.offsetWidth; if (w > max) el.style.fontSize = Math.floor(parseFloat(getComputedStyle(el).fontSize) * max / w) + 'px'; };

  function stage(kind, len, dim) {
    const root = mk('shRoot'), D = mk('shDim', 'background:' + dim), cv = document.createElement('canvas'), cam = mk('shCam'), rig = mk('shRig'), S = { kind, root, rig, sets:[], raf:0, dead:false };
    cv.width = 1280; cv.height = 720; root.append(D, cv, cam); cam.append(rig); document.body.appendChild(root);
    A(D, [{ opacity:0 }, { opacity:1 }], 0, .35, 'ease-out'); A(D, [{ opacity:1 }, { opacity:0 }], len - .55, .5, 'ease-in-out', false);
    const g = cv.getContext('2d'), clock = root.animate([{ opacity:1 }, { opacity:1 }], { duration:len * 1000 });   // one clock drives the confetti too
    const draw = () => {
      if (S.dead) return; const t = (clock.currentTime || 0) / 1000; let on = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1280, 720);
      for (const s of S.sets) for (const p of s) {
        const u = t - p.t; if (u < 0) { on = true; continue; } const e = Math.exp(-p.k * u), q = (1 - e) / p.k, x = p.x + p.vx * q + Math.sin(u * p.w + p.f) * p.s * (1 - e), y = p.y + p.vy * q + p.g * (u - q); if (y > 1130) continue; on = true;
        const r = p.f + u * p.r, c = Math.cos(r), n = Math.sin(r), fl = Math.cos(u * p.sp + p.f), z = 2 / 3; g.globalAlpha = Math.min(1, u * 14, Math.max(0, (len - .15 - t) * 3)); g.setTransform(c * z, n * z, -n * z * fl, c * z * fl, x * z, y * z); g.fillStyle = fl < 0 ? p.c2 : p.c; g.fillRect(-p.a / 2, -p.b / 2, p.a, p.b);
      }
      S.raf = on ? requestAnimationFrame(draw) : 0;
    };
    S.confetti = () => { if (!S.raf) S.raf = requestAnimationFrame(draw); }; S.draw = draw; S.clock = clock;
    S.end = () => { if (S.dead) return; S.dead = true; cancelAnimationFrame(S.raf); clock.onfinish = null; root.getAnimations({ subtree:true }).forEach(a => a.cancel()); root.remove(); delete live[kind]; S.after && S.after(); const n = line.shift(); if (n) n(); };
    clock.onfinish = S.end; live[kind] = S; return S;
  }
  const shade = (hex, k) => { const n = parseInt(String(hex).slice(1), 16) || 0; return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * k)).join(',') + ')'; };
  /* n pieces thrown from x,y: aim in degrees (90 = straight up), spread either side, speed in pixels a second */
  function burst(S, t, x, y, n, aim, spread, v0, v1, cols) {
    const out = []; for (let i = 0; i < n; i++) { const a = (aim + R(-spread, spread)) * Math.PI / 180, v = R(v0, v1), c = cols[i % cols.length], big = i % 5 === 0;
      out.push({ t:t + R(0, .07), x, y, vx:Math.cos(a) * v, vy:-Math.sin(a) * v, k:R(1.7, 2.9), g:R(150, 330), a:big ? R(24, 34) : R(13, 22), b:big ? R(15, 22) : R(9, 14), r:R(-3, 3), sp:R(5, 11), w:R(1.5, 3.5), s:R(10, 46), f:R(0, 6.28), c, c2:shade(c, .72) }); }
    S.sets.push(out); S.confetti();
  }
  /* the hit: one hard knock that dies away fast */
  const knock = (el, at, p) => { const f = []; for (let i = 0; i <= 12; i++) { const u = i / 12, e = Math.exp(-u * 4.2) * p; f.push({ transform:'translate(' + (Math.sin(i * 2.4) * e * .7).toFixed(1) + 'px,' + (Math.cos(i * 2.1) * e).toFixed(1) + 'px) rotate(' + (Math.sin(i * 1.7) * e * .018).toFixed(3) + 'deg)' }); } f[12] = { transform:'none' }; return A(el, f, at, .5, 'linear', false); };
  const sheet = (S, w, h, x, y, col, z) => { const e = mk('shS', 'width:' + w + 'px;height:' + h + 'px;left:' + (x - w / 2) + 'px;top:' + (y - h / 2) + 'px;background:' + col); e.style.zIndex = z || 0; S.rig.appendChild(e); return e; };
  const busy = () => live.goal || live.raid || live.poll;
  const next = f => { if (busy()) { if (line.length < 3) line.push(f); } else f(); };

  /* ---------- goal reached: the bar overfills, lifts off, flips over in the air and slams down as the number ---------- */
  const HIT = 1.1;
  function goal(o) { next(() => {
    const L = Math.max(5, o.len), S = stage('goal', L, 'radial-gradient(ellipse at 50% 42%,rgba(8,30,36,.62),rgba(4,14,18,.9))'), Y = 432, W = 1180, H = 330, r = o.from, out = L - .95, cols = [o.c1, o.c2, o.c3, '#ffffff'];
    document.body.classList.add('gw-on'); S.after = () => document.body.classList.remove('gw-on');
    // three sheets burst open behind the card on the hit
    [[o.c2, -7.5, -40, 26, -150], [o.c3, 5.5, 46, 14, -100], [o.ink, -2, 6, 36, -50]].forEach(([c, rot, x, y, z], i) => {
      const e = sheet(S, 1290, 470, CX, Y + 26, c), rest = 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px) rotate(' + rot + 'deg)';
      A(e, [{ opacity:0, transform:'translate3d(0,0,' + z + 'px) scale(.72)' }, { opacity:1, offset:.12 }, { opacity:1, transform:rest }], HIT + i * .035, .5, DROP);
      A(e, [{ opacity:1, transform:rest }, { opacity:1, transform:'translate3d(0,0,' + z + 'px) scale(.8)', offset:.8 }, { opacity:0, transform:'translate3d(0,0,' + z + 'px) scale(.7)' }], out + (2 - i) * .03, .3, IO, false);
    });
    // the card: the bar on one side, the number on the other
    const card = mk('shCard', 'width:' + W + 'px;height:' + H + 'px;left:' + (CX - W / 2) + 'px;top:' + (Y - H / 2) + 'px'), front = mk('shF', 'background:' + o.bg + ';color:' + o.ink + ';--e:' + o.c1, '<div><span>' + esc(o.label) + '</span><b>' + o.tot + ' / ' + o.tot + '</b></div><p><i></i></p>'), back = mk('shF bk', 'background:' + o.bg);
    const num = word(String(o.tot), 300, o.ink, o.c1, 46, 8); back.appendChild(num); card.append(front, back); S.rig.appendChild(card); fit(front.querySelector('span'), 560);
    const nw = num.firstChild.offsetWidth; if (nw > 1060) num.style.fontSize = Math.floor(300 * 1060 / nw) + 'px';
    const dx = r.x - CX, dy = r.y - Y, sx = r.w / W, sy = r.h / H, at = (x, y, z, ry, rx, a, b, rz) => 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) rotate(' + (rz || 0) + 'deg) scale(' + a + ',' + b + ')';
    const T = v => v / HIT, home = at(dx, dy, 0, 0, 0, sx, sy);
    A(card, [
      { transform:home, offset:0, easing:'ease-out' }, { transform:at(dx, dy - 3, 0, 0, 0, sx * 1.02, sy * 1.05, -.7), offset:T(.1) }, { transform:at(dx, dy + 2, 0, 0, 0, sx * 1.03, sy * 1.06, .9), offset:T(.18) }, { transform:at(dx, dy - 3, 0, 0, 0, sx * 1.05, sy * 1.08, -1.2), offset:T(.26) },
      { transform:at(dx, dy + 14, 0, 0, 14, sx * 1.07, sy * .88), offset:T(.38), easing:'cubic-bezier(.2,.7,.4,1)' },   // crouch, then jump
      { transform:at(dx * .3, dy * .18 - 90, 330, 118, -16, .84, .84, -5), offset:T(.86), easing:FALL }, { transform:at(0, 0, 0, 180, 0, 1, 1), offset:1 }], 0, HIT);
    A(card, [{ transform:at(0, 0, 0, 180, 0, 1.07, .9) }, { transform:at(0, -8, 0, 180, 0, .985, 1.035), offset:.35 }, { transform:at(0, 0, 0, 180, 0, 1.005, .995), offset:.7 }, { transform:at(0, 0, 0, 180, 0, 1, 1) }], HIT, .42, 'ease-out', false);
    A(card, [{ transform:at(0, 0, 0, 180, 0, 1, 1), easing:'cubic-bezier(.4,0,.7,.4)' }, { transform:at(dx * .3, dy * .25 - 60, 220, 270, 10, .8, .8, 3), offset:.45, easing:'cubic-bezier(.2,.6,.3,1)' }, { transform:at(dx, dy, 0, 360, 0, sx, sy) }], out + .1, .78, 'linear', false);
    A(front.querySelector('i'), [{ transform:'scaleX(.97)', filter:'brightness(1)' }, { transform:'scaleX(1)', filter:'brightness(1.2)' }], 0, .34, 'ease-out');
    // the words land with the hit, on their own sheet, so there is never an empty bar
    const head = mk('shHead', 'background:' + o.c1 + ';box-shadow:14px 14px 0 ' + o.c2 + ';color:' + o.onc1); head.textContent = o.head; S.rig.appendChild(head); fit(head, 1500); head.style.left = CX - head.offsetWidth / 2 + 'px'; head.style.top = Y + 128 + 'px';
    A(head, [{ opacity:0, transform:'translate3d(0,120px,40px) rotateX(-80deg) rotate(-2deg)' }, { opacity:1, offset:.2 }, { opacity:1, transform:'translate3d(0,0,70px) rotate(-2deg)' }], HIT + .1, .46, DROP);
    A(head, [{ opacity:1, transform:'translate3d(0,0,70px) rotate(-2deg)' }, { opacity:0, transform:'translate3d(0,90px,40px) rotateX(-70deg) rotate(-2deg)' }], out, .24, IO, false);
    if (o.sub) { const s = mk('shSub', 'color:' + o.ink + ';background:' + o.bg); s.textContent = o.sub; S.rig.appendChild(s); fit(s, 1500); s.style.left = CX - s.offsetWidth / 2 + 'px'; s.style.top = Y + 318 + 'px'; A(s, [{ opacity:0, transform:'translate3d(0,34px,60px)' }, { opacity:1, transform:'translate3d(0,0,60px)' }], HIT + .38, .4, OUT); A(s, [{ opacity:1, transform:'translate3d(0,0,60px)' }, { opacity:0, transform:'translate3d(0,24px,60px)' }], out - .04, .2, IO, false); }
    // while it holds, the whole pile turns very slightly, so the depth shows
    A(S.rig, [{ transform:'rotateY(0) rotateX(0)' }, { transform:'rotateY(-7deg) rotateX(3deg)', offset:.3 }, { transform:'rotateY(7deg) rotateX(-1.5deg)', offset:.75 }, { transform:'none' }], HIT + .3, out - HIT - .3, 'ease-in-out');
    knock(S.rig.parentNode, HIT, 13 + 13 * o.k); if (o.go) o.go();
    burst(S, HIT, CX, Y, 70 + Math.round(90 * o.k), 90, 180, 700, 2700, cols);
    [[-30, 62], [1950, 118]].forEach(([x, a]) => burst(S, HIT + .55, x, 1010, 26 + Math.round(34 * o.k), a, 17, 1700, 3300, cols));
  }); }

  /* ---------- raid: three sheets slap down, then the raiders run in along the bottom ---------- */
  const PIP = (c, d) => '<svg viewBox="0 0 80 104" aria-hidden="true"><ellipse cx="40" cy="99" rx="27" ry="5" fill="#000" opacity=".28"/><path d="M12 42a28 28 0 0 1 56 0v36a18 18 0 0 1-18 18H30a18 18 0 0 1-18-18Z" fill="' + c + '"/><path d="M54 16a28 28 0 0 1 14 26v36a18 18 0 0 1-18 18h-8c12-4 18-18 18-40 0-18-1-30-6-40Z" fill="' + d + '"/><circle cx="33" cy="44" r="5.5" fill="#132a30"/><circle cx="52" cy="44" r="5.5" fill="#132a30"/><path d="M36 58q7 7 14 0" stroke="#132a30" stroke-width="4" stroke-linecap="round" fill="none"/></svg>';
  function raid(o) { next(() => {
    const L = o.len, S = stage('raid', L, 'radial-gradient(ellipse at 50% 42%,rgba(8,30,36,.55),rgba(4,14,18,.88))'), Y = 420, out = L - .6;
    const slap = (e, at, z, rot, side, solid) => { const no = solid ? { visibility:'hidden' } : { opacity:0 }, yes = solid ? { visibility:'visible' } : { opacity:1 }; A(e, [{ ...no, transform:'translate3d(' + side * 420 + 'px,-260px,760px) rotateX(48deg) rotateY(' + side * -34 + 'deg) rotate(' + (rot + side * 16) + 'deg)', easing:FALL }, { ...yes, offset:solid ? .12 : .35 }, { ...yes, transform:'translate3d(0,0,' + z + 'px) rotate(' + rot + 'deg) scale(1.03,.97)', offset:.62, easing:'ease-out' }, { ...yes, transform:'translate3d(0,0,' + z + 'px) rotate(' + rot + 'deg)' }], at - .22, .355);
      A(e, [{ ...yes, transform:'translate3d(0,0,' + z + 'px) rotate(' + rot + 'deg)' }, { ...(solid ? yes : no), transform:'translate3d(' + side * -260 + 'px,' + (solid ? -1500 : -420) + 'px,' + (z + 200) + 'px) rotate(' + (rot - side * 14) + 'deg)' }], out + (side + 1) * .03, .34, 'cubic-bezier(.5,0,.8,.4)', false); };
    slap(sheet(S, 1500, 560, CX, Y, o.c2), .35, -120, -4, -1); slap(sheet(S, 1500, 560, CX, Y, o.c1), .53, -60, 3, 1);
    const c = sheet(S, 1480, 540, CX, Y, o.bg); c.classList.add('shRaid'); c.style.color = o.ink; slap(c, .72, 0, -.8, -.4, true);
    const nm = word(o.name, 230, o.ink, o.c2, 34, 6); nm.classList.add('nm'); c.appendChild(nm); const nw = nm.firstChild.offsetWidth; if (nw > 1330) nm.style.fontSize = Math.max(64, Math.floor(230 * 1330 / nw)) + 'px';
    A(nm, [{ visibility:'hidden', transform:'translateZ(620px)' }, { visibility:'visible', offset:.1 }, { visibility:'visible', transform:'translateZ(20px)' }], .74, .22, FALL);
    const hd = mk('shHead sm', 'background:' + o.c1 + ';box-shadow:10px 10px 0 ' + o.c2 + ';color:' + o.onc1); hd.textContent = o.head; c.appendChild(hd); fit(hd, 1100); hd.style.left = (1480 - hd.offsetWidth) / 2 + 'px'; A(hd, [{ opacity:0, transform:'translate3d(0,-70px,60px) rotateX(80deg)' }, { opacity:1, offset:.2 }, { opacity:1, transform:'translate3d(0,0,60px) rotate(-1.2deg)' }], .98, .42, DROP);
    const ct = mk('shCt', 'color:' + o.c2); c.appendChild(ct); if (o.msg) { const m = mk('shMsg'); m.textContent = o.msg; c.appendChild(m); fit(m, 1300); A(m, [{ opacity:0 }, { opacity:1 }], 1.4, .3); }
    // the raiders: one little runner for each viewer, up to 26
    const n = Math.min(26, o.n), cols = [o.c2, o.c1, o.c3, o.ink], run = 1.1; let shown = -1;
    for (let i = 0; i < n; i++) {
      const p = mk('shPip', 'scale:1.15;left:' + (CX - 40 + (i - (n - 1) / 2) * Math.min(96, 1760 / n)) + 'px;top:' + (906 + (i % 2) * 34) + 'px;z-index:' + (i % 2), PIP(cols[i % 4], shade(cols[i % 4], .8))), side = i < n / 2 ? -1 : 1, far = side * (1000 + R(0, 260)), at = run + Math.abs(i - (n - 1) / 2) * .045 + R(0, .1), f = [];
      for (let h = 0; h <= 12; h++) f.push({ transform:'translate(' + (far * (1 - h / 12)).toFixed(0) + 'px,' + (h % 2 ? -46 : 0) + 'px) rotate(' + (h % 2 ? -side * 7 : side * 3) + 'deg) scale(' + (h % 2 ? '.97,1.05' : '1.06,.93') + ')', easing:h % 2 ? 'cubic-bezier(.5,0,.9,.6)' : 'cubic-bezier(.1,.5,.5,1)' }); f[12].transform = 'none';
      A(p, f, at, .85); S.root.appendChild(p);
      for (let j = 0, t0 = at + 1.25 + R(0, .5); t0 < out - .5; t0 += R(1.1, 2.2), j++) A(p, [{ transform:'none' }, { transform:'scale(1.12,.84)', offset:.2, easing:'cubic-bezier(.1,.6,.4,1)' }, { transform:'translateY(-' + R(40, 92) + 'px) scale(.95,1.07)', offset:.55, easing:'cubic-bezier(.6,0,.9,.5)' }, { transform:'scale(1.1,.88)', offset:.86 }, { transform:'none' }], t0, .55, 'linear', false);
      A(p, [{ transform:'none' }, { transform:'translateY(-90px)', offset:.35, easing:'cubic-bezier(.5,0,.9,.5)' }, { transform:'translateY(260px)' }], out - .1 + (i % 5) * .02, .5, 'ease-out', false);
    }
    if (o.n > 0) { const tick = () => { if (S.dead) return; const t = S.clock.currentTime / 1000, v = Math.round(o.n * Math.min(1, Math.max(0, (t - run) / 1.3))); if (v !== shown) { shown = v; ct.textContent = v < 1 ? '' : '+' + v + (o.n === 1 ? ' VIEWER' : ' VIEWERS'); } if (v < o.n) requestAnimationFrame(tick); }; tick(); }
    A(S.rig, [{ transform:'none' }, { transform:'rotateY(-5deg) rotateX(2deg)', offset:.35 }, { transform:'rotateY(5deg)', offset:.8 }, { transform:'none' }], 1.2, Math.max(.5, out - 1.2), 'ease-in-out');
    knock(S.rig.parentNode, .35, 12); knock(S.rig.parentNode, .72, 20); if (o.go) o.go();
  }); }

  /* ---------- poll winner: the card swings up, the name lands, the bar fills to the real result ---------- */
  function poll(o) { next(() => {
    const L = 5.6, S = stage('poll', L, 'radial-gradient(ellipse at 50% 50%,rgba(8,30,36,.5),rgba(4,14,18,.86))'), Y = 500, out = L - .5, cols = [o.c1, o.c2, o.c3, '#ffffff'];
    [[o.c3, 4, 30, -110], [o.c1, -3.4, -18, -55]].forEach(([c, rot, x, z], i) => { const e = sheet(S, 1340, 500, CX, Y, c), rest = 'translate3d(' + x + 'px,14px,' + z + 'px) rotate(' + rot + 'deg)'; A(e, [{ opacity:0, transform:'translate3d(0,0,' + z + 'px) scale(.8)' }, { opacity:1, offset:.15 }, { opacity:1, transform:rest }], .35 + i * .04, .45, DROP); A(e, [{ opacity:1, transform:rest }, { opacity:0, transform:'translate3d(0,60px,' + z + 'px) scale(.8)' }], out, .28, IO, false); });
    const c = sheet(S, 1320, 480, CX, Y, o.bg); c.classList.add('shPoll'); c.style.color = o.ink; c.innerHTML = '<small></small><em></em><strong></strong><p><i></i></p><span></span>'; const q = s => c.querySelector(s);
    q('small').textContent = o.tag; q('small').style.color = o.c1; q('em').textContent = o.q; q('strong').textContent = o.name; q('span').textContent = o.pct + '%, ' + o.votes + (o.votes === 1 ? ' vote' : ' votes'); q('i').style.background = o.c1; fit(q('em'), 1200); fit(q('strong'), 1220);
    A(c, [{ opacity:0, transform:'translate3d(0,420px,0) rotateX(-78deg)', easing:'cubic-bezier(.3,.2,.7,.6)' }, { opacity:1, offset:.3 }, { opacity:1, transform:'translate3d(0,0,0) rotateX(7deg) scale(1.02,.97)', offset:.62, easing:'ease-out' }, { opacity:1, transform:'none' }], 0, .565);
    A(q('strong'), [{ opacity:0, transform:'scale(1.5)' }, { opacity:1, offset:.4 }, { opacity:1, transform:'none' }], .3, .22, FALL); A(q('i'), [{ transform:'scaleX(0)' }, { transform:'scaleX(' + Math.max(.02, o.pct / 100) + ')' }], .85, .9, OUT); A(q('span'), [{ opacity:0, transform:'translateY(14px)' }, { opacity:1, transform:'none' }], 1.15, .35, OUT);
    A(c, [{ opacity:1, transform:'none' }, { opacity:0, transform:'translate3d(0,300px,0) rotateX(-60deg)' }], out + .04, .34, 'cubic-bezier(.5,0,.8,.4)', false);
    A(S.rig, [{ transform:'none' }, { transform:'rotateY(-5deg) rotateX(2deg)', offset:.35 }, { transform:'rotateY(5deg)', offset:.8 }, { transform:'none' }], .7, out - .7, 'ease-in-out');
    if (o.go) o.go(); knock(S.rig.parentNode, .35, 12); burst(S, .78, CX, Y, 90, 90, 180, 700, 2400, cols);
  }); }

  /* ---------- W: a thick letter spins in from the front and lands. L: it drops, wobbles, then falls over ---------- */
  function letter(kind, go) {
    if (busy()) return; if (go) go(); if (live.letter) live.letter.end();
    const w = kind === 'w', L = 3.4, HT = .45, S = stage('letter', L, w ? 'radial-gradient(ellipse at 50% 45%,rgba(6,40,28,.3),rgba(4,30,20,.66))' : 'radial-gradient(ellipse at 50% 45%,rgba(40,8,10,.34),rgba(28,3,6,.74))'), Y = 452, out = L - .42;
    const card = sheet(S, 640, 640, CX, Y, w ? '#0f8f5b' : '#a81d2b'), c2 = sheet(S, 640, 640, CX, Y, w ? '#ffc940' : '#3a0a10');
    [[c2, -160, w ? 9 : -7], [card, -110, w ? -7 : 5]].forEach(([e, z, rot], i) => { const rest = 'translate3d(0,0,' + z + 'px) rotate(' + rot + 'deg)'; A(e, [{ opacity:0, transform:'translate3d(0,0,' + z + 'px) scale(.6)' }, { opacity:1, offset:.15 }, { opacity:1, transform:rest }], HT + i * .03, .42, DROP); A(e, [{ opacity:1, transform:rest }, { opacity:0, transform:'translate3d(0,0,' + z + 'px) scale(.7) rotate(' + rot * 3 + 'deg)' }], out, .3, IO, false); });
    const box = mk('shL', 'left:' + CX + 'px;top:' + Y + 'px'), ch = word(w ? 'W' : 'L', 620, w ? '#8dffc6' : '#ff6b74', w ? '#12b06c' : '#c01c33', 96, 14); box.appendChild(ch); S.rig.appendChild(box);
    if (w) {
      A(box, [{ transform:'translate3d(-1500px,-900px,700px) rotateY(-230deg) rotateX(40deg) rotate(-30deg)', easing:'cubic-bezier(.4,.1,.85,.6)' }, { transform:'translate3d(0,0,0) rotateX(0) rotateY(-24deg) rotate(0) scale(1.06,.92)', offset:.74, easing:'ease-out' }, { transform:'translate3d(0,0,0) rotateX(0) rotateY(-24deg) rotate(0) scale(.985,1.035)', offset:.87 }, { transform:'translate3d(0,0,0) rotateX(0) rotateY(-24deg) rotate(0)' }], HT - .4, .54);
      A(box, [{ transform:'rotateY(-24deg) rotateX(0)' }, { transform:'rotateY(26deg) rotateX(-7deg)' }], HT + .14, out - HT - .14, 'ease-in-out', false); A(box, [{ transform:'translateY(0) rotateY(26deg) rotateX(-7deg) scale(1)' }, { transform:'translateY(40px) rotateY(26deg) rotateX(0) scale(1.05,.92)', offset:.35, easing:FALL }, { transform:'translateY(-1250px) rotateY(150deg) rotateX(0) scale(1)' }], out, .4, 'ease-out', false);
      const cols = ['#2dd58a', '#8dffc6', '#ffc940', '#ffffff']; burst(S, HT, CX, Y, 70, 90, 180, 700, 2400, cols); [[-30, 60], [1950, 120]].forEach(([x, a]) => burst(S, HT + .3, x, 1000, 30, a, 16, 1700, 3200, cols));
    } else {
      A(box, [{ transform:'translateY(-1150px) rotateY(24deg) rotate(-12deg)', easing:FALL }, { transform:'translateY(18px) rotateY(24deg) rotate(0) scale(1.08,.86)', offset:.7, easing:'ease-out' }, { transform:'translateY(-10px) rotateY(24deg) rotate(0) scale(.98,1.04)', offset:.86 }, { transform:'translateY(0) rotateY(24deg) rotate(0)' }], HT - .32, .46);
      // it is so heavy that the sheet gives way at one corner and swings, like a picture on a bad nail
      S.rig.style.transformOrigin = '38% 13%'; A(S.rig, [{ transform:'rotate(0)' }, { transform:'rotate(-1.5deg)', offset:.07, easing:'cubic-bezier(.5,0,.8,.6)' }, { transform:'rotate(17deg)', offset:.28, easing:'ease-in-out' }, { transform:'rotate(7deg)', offset:.48, easing:'ease-in-out' }, { transform:'rotate(13.5deg)', offset:.68, easing:'ease-in-out' }, { transform:'rotate(10deg)', offset:.86, easing:'ease-in-out' }, { transform:'rotate(11.4deg)' }], 1, 1.75);
      A(box, [{ transform:'translateY(0) rotateY(24deg)' }, { transform:'translateY(0) rotateY(-20deg)' }], HT + .16, out - HT - .16, 'ease-in-out', false); A(box, [{ transform:'translateY(0) rotateY(-20deg)' }, { transform:'translateY(1250px) rotateY(-20deg)' }], out + .02, .38, FALL, false);
      for (let i = 0; i < 18; i++) { const e = mk('shRain', 'left:' + (40 + i * 104 + R(-30, 30)) + 'px;font-size:' + R(70, 130) + 'px'); e.textContent = 'L'; S.root.insertBefore(e, S.rig.parentNode); const z = R(-60, 60); A(e, [{ transform:'translateY(-180px) rotate(' + z + 'deg)' }, { transform:'translateY(1180px) rotate(' + (z + R(-160, 160)) + 'deg)' }], .75 + R(0, 1.1), R(1.1, 1.7), 'cubic-bezier(.4,.1,.8,.8)'); }
    }
    const tag = mk('shHead sm', 'background:#f6f1e4;color:#132a30;box-shadow:9px 9px 0 ' + (w ? '#0b7a4b' : '#7d0f1d')); tag.textContent = w ? 'CHAT SAYS W' : 'CHAT SAYS L'; S.rig.appendChild(tag); tag.style.left = CX - tag.offsetWidth / 2 + 'px'; tag.style.top = Y + 356 + 'px'; A(tag, [{ opacity:0, transform:'translateY(60px) rotateX(-80deg)' }, { opacity:1, offset:.25 }, { opacity:1, transform:'translateZ(50px) rotate(-1.5deg)' }], HT + .12, .42, DROP); A(tag, [{ opacity:1, transform:'translateZ(50px) rotate(-1.5deg)' }, { opacity:0, transform:'translateY(50px)' }], out - .05, .22, IO, false);
    knock(S.rig.parentNode, HT, 24);
  }

  /* ---------- a new follower: a "+1" pops up from behind the bar, drops in like a coin, and the bar takes the hit ---------- */
  const LAND = .6;
  function hop(o) {   // card = the bar, host = where the coin lives (behind the bar), num = the number
    const up = o.below ? 1 : -1, e = mk('shCoin'); e.textContent = '+' + o.n; o.host.textContent = ''; o.host.appendChild(e); const k = o.k, far = up * (118 + 26 * k), s = 1 + .35 * k;
    e.style.fontSize = 86 + 'px'; const deep = up * -20;
    A(e, [{ opacity:0, transform:'translate(-50%,-50%) translateY(' + deep + 'px) scale(' + s * .8 + ') rotateX(90deg)' }, { opacity:1, offset:.18 }, { opacity:1, transform:'translate(-50%,-50%) translateY(' + far + 'px) scale(' + s + ') rotateX(0) rotate(-4deg)', offset:.6, easing:'ease-in-out' }, { opacity:1, transform:'translate(-50%,-50%) translateY(' + (far + up * 14) + 'px) scale(' + s * 1.03 + ') rotate(3deg)', offset:.78, easing:FALL }, { opacity:1, transform:'translate(-50%,-50%) translateY(' + deep + 'px) scale(' + s * .8 + ')', offset:.97 }, { opacity:0, transform:'translate(-50%,-50%) translateY(' + deep + 'px) scale(' + s * .8 + ')' }], .06, LAND - .04, OUT);
    const P = 'perspective(1100px) ', org = o.below ? '50% 0' : '50% 100%'; o.card.style.transformOrigin = org; o.card.getAnimations().forEach(a => a.cancel());
    if (o.enter) A(o.card, [{ transform:P + 'translateY(' + -up * 70 + 'px) rotateX(' + up * 82 + 'deg)' }, { transform:P + 'none'.replace('none', 'translateY(0) rotateX(0)') }], 0, .44, DROP);
    const hit = A(o.card, [{ transform:P + 'translateY(0) rotateX(0) scale(1)' }, { transform:P + 'translateY(' + -up * (9 + 9 * k) + 'px) rotateX(' + up * -9 + 'deg) scale(1.025,' + (.9 - .05 * k) + ')', offset:.16, easing:'ease-out' }, { transform:P + 'translateY(' + up * 5 + 'px) rotateX(' + up * 3 + 'deg) scale(.992,1.035)', offset:.48, easing:'ease-in-out' }, { transform:P + 'translateY(0) rotateX(0) scale(1)' }], LAND, .5, 'ease-out', false);
    const tm = setTimeout(() => { o.land(); if (o.num) o.num.animate([{ transform:'translateY(' + up * -46 + '%)', opacity:0 }, { transform:'none', opacity:1 }], { duration:300, easing:DROP });
      for (let i = 0, n = 10 + Math.round(20 * k); i < n; i++) { const b = mk('shBit', 'background:' + o.cols[i % o.cols.length]); o.host.appendChild(b); const a = R(-1, 1) * 1.25, v = R(90, 260) * (1 + .5 * k), x = Math.sin(a) * v * 1.5, y = up * Math.cos(a) * v * .8; A(b, [{ transform:'translate(0,0)', opacity:1, easing:'cubic-bezier(.1,.7,.4,1)' }, { transform:'translate(' + x + 'px,' + y + 'px) rotate(' + R(-200, 200) + 'deg)', opacity:1, offset:.45, easing:'cubic-bezier(.5,0,.9,.6)' }, { transform:'translate(' + x * 1.25 + 'px,' + (y + 90) + 'px) rotate(' + R(-400, 400) + 'deg)', opacity:0 }], 0, R(.7, 1)).onfinish = () => b.remove(); } }, LAND * 1000);
    hit.onfinish = () => { o.card.getAnimations().forEach(a => a.cancel()); o.card.style.transformOrigin = ''; };
    return { coin:e, stop() { clearTimeout(tm); o.host.textContent = ''; } };
  }
  return { goal, raid, poll, letter, hop, LAND, HIT, live, stop() { line.length = 0; Object.values(live).forEach(S => S.end()); }, get busy() { return !!busy() || !!live.letter; } };
})();
