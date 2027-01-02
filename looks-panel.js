/* "Colors and looks" on the Style page: pick a piece, see it on its own in the real overlay, change its colors or its look.
   What can be changed is listed in looks.js. */
(() => {
  const P = $('lkPanel'), L = Looks, KEYS = Object.keys(L.items), OURS = [['#8b3dff', 'Purple'], ['#000000', 'Black'], ['#ff2b3a', 'Red'], ['#ffffff', 'White'], ['#2f7bff', 'Blue']];
  const VIEW = $('lkView'), undo = []; let cur = 'score', frame = null, frameId = '', built = '', lastSend = 0, dragKey = '';
  const lookKeys = () => ['lkAll', ...KEYS.filter(k => !L.items[k].always).map(L.lookKey)], colKeys = k => [...new Set([...(L.items[k].n || []), ...L.items[k].o].map(f => L.key(k, f.id)))];
  const put = up => { undo.push(Object.fromEntries(Object.keys(up).map(k => [k, state[k] == null ? null : state[k]]))); if (undo.length > 40) undo.shift(); save(up); paint(); };
  const none = list => Object.fromEntries(list.map(k => [k, null])), dirty = list => list.some(k => state[k] != null);

  window.lookSet = (k, v) => put({ [L.lookKey(k)]:v });
  window.lookAll = v => { put(Object.assign(none(lookKeys()), { lkAll:v === 'classic' ? 'classic' : null })); toast(v === 'classic' ? 'Everything is classic' : 'Everything has the normal look', 'ok'); };
  window.lkOpen = k => { tab('style'); choose(k); P.scrollIntoView({ block:'start' }); };

  const chips = {}; KEYS.forEach(k => { const b = chips[k] = document.createElement('button'); b.type = 'button'; b.className = 'sm'; b.textContent = L.items[k].name; b.onclick = () => choose(k); $('lkChips').append(b); });
  function choose(k) { if (!L.items[k]) return; cur = k; paint(); show(true); }
  /* one row for each color: Caleb's five colors, then any color at all */
  function rows() {
    const cl = L.old(state, cur), id = cur + (cl ? '|c' : '|n'); if (built === id) return; built = id; const box = $('lkRows'); box.textContent = '';
    L.slots(cur, cl).forEach(f => {
      const r = document.createElement('div'), key = L.key(cur, f.id); r.className = 'lkRow'; r.dataset.f = f.id; r.setAttribute('role', 'group'); r.setAttribute('aria-label', f.label);
      r.innerHTML = '<span></span><div>' + OURS.map(([c, n]) => '<button type="button" class="lkDot" data-c="' + c + '" title="' + n + '" aria-label="' + n + '" style="background:' + c + '"></button>').join('') + '<input type="color" title="Any color"><button type="button" class="sm lkBack">Reset</button></div>'; r.querySelector('span').textContent = f.label;
      const set = c => put({ [key]:c }), inp = r.querySelector('input'), back = r.querySelector('.lkBack'); inp.setAttribute('aria-label', f.label + ', any color'); back.setAttribute('aria-label', 'Reset ' + f.label);
      r.querySelectorAll('.lkDot').forEach(b => b.onclick = () => set(b.dataset.c)); back.onclick = () => set(null);
      inp.addEventListener('input', () => { if (dragKey !== key) { dragKey = key; undo.push({ [key]:state[key] == null ? null : state[key] }); } if (Date.now() - lastSend > 120) { lastSend = Date.now(); save({ [key]:inp.value }); paint(); } });
      inp.addEventListener('change', () => { if (dragKey === key) { dragKey = ''; save({ [key]:inp.value }); paint(); } else set(inp.value); });
      box.append(r);
    });
  }
  function paint() {
    const it = L.items[cur], cl = L.old(state, cur); rows();
    KEYS.forEach(k => { chips[k].classList.toggle('on', k === cur); chips[k].setAttribute('aria-pressed', k === cur); chips[k].classList.toggle('mine', dirty(colKeys(k))); });
    $('lkName').textContent = it.name; $('lkLook').hidden = !!it.always; $('lkAlways').hidden = !it.always; $('lkPlay').hidden = !it.one;
    [['lkN', !cl], ['lkC', cl]].forEach(([id, on]) => { $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', on); });
    const can = KEYS.filter(k => !L.items[k].always), n = can.filter(k => L.old(state, k)).length; [['lkAllN', n === 0], ['lkAllC', n === can.length]].forEach(([id, on]) => { $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', on); });
    $('lkSay').textContent = n === 0 ? 'Every piece has the normal look.' : n === can.length ? 'Every piece is classic.' : n + ' of ' + can.length + ' pieces are classic.';
    $('lkRows').querySelectorAll('.lkRow').forEach(r => { const f = r.dataset.f, v = L.get(state, cur, f), own = L.own(state, cur, f); r.querySelectorAll('.lkDot').forEach(b => { const on = own && b.dataset.c === v.toLowerCase(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const i = r.querySelector('input'); if (i.value !== v && dragKey !== L.key(cur, f)) i.value = v; r.querySelector('.lkBack').style.visibility = own ? '' : 'hidden'; });
    $('lkUndo').disabled = !undo.length; $('lkReset').disabled = !dirty(colKeys(cur)); $('lkResetAll').disabled = !KEYS.some(k => dirty(colKeys(k)));
  }
  $('lkN').onclick = () => lookSet(cur, 'normal'); $('lkC').onclick = () => lookSet(cur, 'classic'); $('lkAllN').onclick = () => lookAll(''); $('lkAllC').onclick = () => lookAll('classic');
  $('lkReset').onclick = () => put(none(colKeys(cur))); $('lkResetAll').onclick = () => { put(none(KEYS.flatMap(colKeys))); toast('Every piece has its normal colors again', 'ok'); };
  $('lkUndo').onclick = () => { const u = undo.pop(); if (u) save(u); paint(); show(true); }; $('lkPlay').onclick = () => show(true);

  /* the preview is the real overlay, silent, zoomed in on one piece. It only exists while this page is open. */
  let seen = '';
  const sig = () => [cur, L.old(state, cur), ...colKeys(cur).map(k => state[k]), ...['cA', 'cB', 'cAcc', 'cBg', 'cText'].map(k => state[k])].join();
  function show(play) { const w = frame && frame.contentWindow; if (!w || !w.lookShow) return; try { w.lookShow(cur, play, JSON.stringify(state)); seen = sig(); } catch (e) {} aim(); }
  function aim() {
    if (!frame || !VIEW.clientWidth) return; const W = VIEW.clientWidth, H = VIEW.clientHeight, it = L.items[cur]; let x = 0, y = 0, w = 1920, h = 1080;
    if (cur === 'fx' || cur === 'jail') { const z = MVK[cur].size(), c = mvCenter(cur), s = cur === 'fx' ? 1.5 : 1.25; w = z.w * s; h = z.h * s; x = c.x * 1920 - w / 2; y = c.y * 1080 - h / 2; }
    else if (!it.one && !it.full) { let r; try { r = frame.contentDocument.getElementById(it.el).getBoundingClientRect(); } catch (e) {} if (!r || r.width < 30) return; const p = 46; x = r.left - p; y = r.top - p; w = r.width + p * 2; h = r.height + p * 2; }
    const k = Math.min(W / w, H / h, 1.4); frame.style.transform = 'translate(' + (W / 2 - (x + w / 2) * k).toFixed(1) + 'px,' + (H / 2 - (y + h / 2) * k).toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
  }
  let wait = 0;
  function look() {
    const on = P.closest('.pane').classList.contains('show') && !!BID, id = on ? BID : '';
    if (id !== frameId) { frameId = id; if (frame) { frame.remove(); frame = null; } undo.length = 0; seen = ''; if (on) { frame = document.createElement('iframe'); frame.className = 'arFrame'; frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true'); frame.title = 'Preview'; frame.src = 'board.html?id=' + encodeURIComponent(BID) + '&measure=1'; VIEW.prepend(frame); mvEnsureFrame(); } }
    if (!on) return; paint(); const now = sig(); if (seen === '') show(true); else if (now !== seen) { if (!L.items[cur].one) show(); else { seen = now; clearTimeout(wait); wait = setTimeout(() => show(true), 500); } } aim();
  }
  setInterval(() => { if (!document.hidden) look(); }, 300); addEventListener('resize', aim);
  L.items.goal && $$('[data-gstyle]').forEach(b => b.onclick = () => lookSet('goal', b.dataset.gstyle || 'normal'));
  paint();
})();
