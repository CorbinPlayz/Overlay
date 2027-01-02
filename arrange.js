/* "Move things": the whole stream in one picture, with every piece on it. It uses the same places, sizes and saving as the small "Move the ..." boxes. */
(() => {
  const P = $('arPanel'), A = $('arStage'), I = P.querySelector('.mvinfo'), KEYS = ['ct', 'cd', 'goal', 'timer', 'score', 'lower', 'sg', 'poll', 'cloud', 'gm', 'gl', 'bf', 'fx', 'jail', 'clipL', 'clipS'], box = {}, chip = {}, extra = new Set(), hid = new Set(), undo = [];
  let sel = '', frame = null, frameId = '', shown = false, nudgeT = null, nudge = null;
  const cap = s => s[0].toUpperCase() + s.slice(1), low = k => MVK[k].name.replace(/ \(.*/, '');
  const LIVE = { ct:s => s.ctOn && s.ctAt > Date.now() + off - 60000, cd:s => s.cdOn, goal:s => s.gOn && !s.cdOn, timer:s => s.page === 'timer', score:s => (s.page || 'score') === 'score', lower:s => s.lowOn && s.lowN, sg:s => s.sgOn, poll:s => s.poll && s.poll.on, cloud:s => s.cloud && s.cloud.on, gm:s => s.game && s.game.on, gl:s => s.game && s.game.on && s.gmTopOn, bf:s => s.fight, fx:() => false, jail:() => false, clipL:s => s.clip && !s.clip.tall, clipS:s => s.clip && s.clip.tall };
  const live = k => { try { return !!LIVE[k](state); } catch (e) { return false; } }, vis = k => extra.has(k) || (live(k) && !hid.has(k));
  const F = k => [MVK[k].kx, MVK[k].ky, 'zx_' + k, 'zy_' + k], snap = k => { const o = {}; F(k).forEach(f => o[f] = state[f] == null ? null : state[f]); return o; }, same = (a, b) => Object.keys(a).every(f => a[f] === b[f]);
  const keep = k => { undo.push({ k, was:snap(k) }); if (undo.length > 40) undo.shift(); };
  const clampC = (k, x, y) => { const z = MVK[k].size(), hx = Math.min(.5, z.w / 3840), hy = Math.min(.5, z.h / 2160); return [Math.min(1 - hx, Math.max(hx, x)), Math.min(1 - hy, Math.max(hy, y))]; };

  function pick(k) { sel = k; KEYS.forEach(j => { box[j].classList.toggle('sel', j === k); box[j].style.zIndex = j === k ? 5 : ''; chip[j].classList.toggle('cur', j === k); }); say(); }
  function say() { const k = sel && vis(sel) ? sel : ''; $('arReset').disabled = !k; $('arLook').disabled = !k; $('arReset').textContent = k ? 'Put the ' + low(k) + ' back' : 'Put it back'; I.textContent = k ? cap(low(k)) + ': ' + (mvFree(k) || mvLive[k] ? 'your own spot' : 'normal spot') : 'Drag anything in the picture.'; }
  function lines(x, y) { const v = $('arV'), h = $('arH'); v.hidden = x == null; h.hidden = y == null; if (x != null) v.style.left = x * 100 + '%'; if (y != null) h.style.top = y * 100 + '%'; }
  window.arDraw = k => {
    const b = box[k]; if (!b || !shown || !A.clientWidth) return; const v = vis(k); b.hidden = !v; if (!v) return;
    b.classList.toggle('ghost', !live(k)); const K = A.clientWidth / 1920, z = MVK[k].size(), c = mvCenter(k); b.style.width = z.w * K + 'px'; b.style.height = z.h * K + 'px'; b.style.left = c.x * A.clientWidth - z.w * K / 2 + 'px'; const t = c.y * A.clientHeight - z.h * K / 2; b.style.top = t + 'px'; b.classList.toggle('under', t < 22 && t + z.h * K < A.clientHeight - 24); b.classList.toggle('within', t < 22 && t + z.h * K >= A.clientHeight - 24);
  };
  function all() {
    if (!shown) return; KEYS.forEach(k => { arDraw(k); const on = live(k); chip[k].classList.toggle('on', vis(k)); chip[k].classList.toggle('live', on); chip[k].setAttribute('aria-pressed', vis(k)); chip[k].title = on ? 'On stream now' : 'Not on stream now. You can still place it.'; });
    $('arNone').hidden = KEYS.some(vis); $('arUndo').disabled = !undo.length; if (sel && !vis(sel)) pick(''); else say();
    if (frame) frame.style.transform = 'scale(' + A.clientWidth / 1920 + ')';
  }
  KEYS.forEach(k => {
    const b = box[k] = document.createElement('div'), C = MVK[k]; b.className = 'mvbox'; b.dataset.k = k; b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Move the ' + low(k) + '. Use the arrow keys.'); b.innerHTML = '<span></span>'; b.firstChild.textContent = cap(low(k)); b.hidden = true;
    let sx, sy, c0, last = 0, moved = false, down = false;
    b.addEventListener('pointerdown', e => { if (e.button) return; pick(k); keep(k); }, true);   // before the corner handles take it
    mvResize(k, P, A, b);
    const put = (e, fin) => {
      const W = A.clientWidth, H = A.clientHeight, z = C.size(); let [x, y] = clampC(k, c0.x + (e.clientX - sx) / W, c0.y + (e.clientY - sy) / H), gx = null, gy = null;
      if (!e.shiftKey) {   // sticks to the middle, to the edges, and in line with the other pieces
        const near = (v, list, px) => { let best = null; list.forEach(([at, line]) => { const d = Math.abs(v - at) * px; if (d < 7 && (!best || d < best[0])) best = [d, at, line]; }); return best; }, hx = z.w / 3840, hy = z.h / 2160, X = [[.5, .5], [40 / 1920 + hx, 40 / 1920], [1 - 40 / 1920 - hx, 1 - 40 / 1920]], Y = [[.5, .5], [40 / 1080 + hy, 40 / 1080], [1 - 40 / 1080 - hy, 1 - 40 / 1080]];
        KEYS.forEach(j => { if (j !== k && vis(j)) { const q = mvCenter(j); X.push([q.x, q.x]); Y.push([q.y, q.y]); } });
        const a = near(x, X, W), d = near(y, Y, H); if (a) { x = a[1]; gx = a[2]; } if (d) { y = d[1]; gy = d[2]; } [x, y] = clampC(k, x, y);
      }
      lines(fin ? null : gx, fin ? null : gy); mvLive[k] = { x:+x.toFixed(4), y:+y.toFixed(4) }; mvDraw(k); if (fin || Date.now() - last > 120) { last = Date.now(); save({ [C.kx]:mvLive[k].x, [C.ky]:mvLive[k].y }); }
    };
    b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; c0 = mvCenter(k); down = mvBusy[k] = true; moved = false; b.focus({ preventScroll:true }); e.preventDefault(); });
    b.addEventListener('pointermove', e => { if (!down) return; if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 3) return; moved = true; put(e, false); });
    const end = e => { if (!down) return; down = mvBusy[k] = false; if (moved) put(e, true); lines(); setTimeout(() => { if (!mvBusy[k]) { delete mvLive[k]; mvDraw(k); } }, 1500); all(); };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    b.addEventListener('focus', () => { if (sel !== k) pick(k); });
    b.addEventListener('keydown', e => { const d = { ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1] }[e.key]; if (!d) return; e.preventDefault(); if (nudge !== k) { nudge = k; keep(k); } clearTimeout(nudgeT); nudgeT = setTimeout(() => nudge = null, 900);
      const n = e.shiftKey ? 50 : 10, c = mvCenter(k), [x, y] = clampC(k, c.x + d[0] * n / 1920, c.y + d[1] * n / 1080); save({ [C.kx]:+x.toFixed(4), [C.ky]:+y.toFixed(4) }); delete mvLive[k]; mvDraw(k); all(); });
    A.append(b);
    const h = chip[k] = document.createElement('button'); h.type = 'button'; h.className = 'sm arChip'; h.textContent = cap(low(k)); h.onclick = () => { if (vis(k)) { extra.delete(k); hid.add(k); } else { hid.delete(k); extra.add(k); pick(k); } all(); }; $('arChips').append(h);
  });
  const back = () => { let u; while ((u = undo.pop()) && same(u.was, snap(u.k))); if (u) { delete mvLive[u.k]; delete mvLiveZ[u.k]; save(u.was); if (!vis(u.k)) { hid.delete(u.k); extra.add(u.k); } pick(u.k); mvDraw(u.k); } all(); };
  $('arUndo').onclick = back; $('arReset').onclick = () => { if (!sel) return; keep(sel); mvReset(sel); mvDraw(sel); all(); };
  $('arLook').onclick = () => { if (sel) lkOpen({ clipL:'clip', clipS:'clip' }[sel] || sel); };
  $('arStage').addEventListener('pointerdown', e => { if (e.target === A || e.target === frame) pick(''); });
  P.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); back(); } });
  /* the picture behind the boxes is the real overlay, silent. It only exists while this page is open. */
  function look() {
    const pane = P.closest('.pane'), on = pane.classList.contains('show') && !!BID; if (on === shown && frameId === (on ? BID : '')) { if (on) all(); return; } shown = on; if (frame) { frame.remove(); frame = null; } frameId = on ? BID : ''; if (!on) { extra.clear(); hid.clear(); undo.length = 0; pick(''); return; }
    frame = document.createElement('iframe'); frame.className = 'arFrame'; frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true'); frame.title = 'Stream picture'; frame.src = 'board.html?id=' + encodeURIComponent(BID) + '&measure=1'; A.prepend(frame); mvEnsureFrame(); all();
  }
  setInterval(() => { if (!document.hidden) look(); }, 400); addEventListener('resize', all);
  window.arOpen = k => { tab('move'); look(); if (k) { hid.delete(k); extra.add(k); all(); pick(k); } };
})();
