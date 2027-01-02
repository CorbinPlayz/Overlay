/* The "Photos" and "My sounds" boxes. The same ones are on the control panel and on upload.html, which opens on any device.
   api: bid(), state(), put({path:value}), toast(text, kind), who(), admin(), link (address of upload.html, or '') */
function MediaUI(api) {
  const el = (h, t) => { const d = document.createElement('div'); d.innerHTML = h.trim(); const e = d.firstChild; if (t != null) e.textContent = t; return e; }, M = Media, all = { ui:[] };
  const RULE = '"media": {\n  "$board": {\n    "$file": {\n      ".read": true,\n      ".write": "auth != null && (auth.uid === \'f79YRm3DYdXp65GscuKB0MHJQvH2\' || (root.child(\'users\').child(auth.uid).child(\'status\').val() === \'approved\' && root.child(\'users\').child(auth.uid).child(\'board\').val() === $board))",\n      ".validate": "newData.hasChildren([\'t\', \'d\']) && newData.child(\'t\').isString() && newData.child(\'t\').val().matches(/^(image|audio)\\\\//) && newData.child(\'d\').isString() && newData.child(\'d\').val().length < 3000000"\n    }\n  }\n}';
  const pics = () => M.list(api.state().pics), snds = () => M.list(api.state().snds), clean = s => String(s || '').slice(0, 40), me = () => clean(api.who() || '');
  function locked(box) {
    box.hidden = false; box.innerHTML = '<b>Uploads are not switched on yet.</b> <span></span>'; box.querySelector('span').textContent = api.admin() ? 'The database needs one new rule. Open Firebase, Realtime Database, Rules. Paste this inside "rules", put a comma between it and the next rule, and press Publish. Then upload again.' : 'The person who runs this site has to add one rule to the database. Ask them to open this page.';
    if (api.admin()) { const t = document.createElement('textarea'); t.readOnly = true; t.rows = 6; t.value = RULE; t.setAttribute('aria-label', 'The rule to paste'); const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Copy the rule'; b.onclick = async () => { try { await navigator.clipboard.writeText(RULE); } catch (e) { t.select(); document.execCommand('copy'); } api.toast('Copied', 'ok'); }; box.append(t, b); }
  }
  /* files from the button, dropped on the box, or pasted. One after the other, and one bad file does not stop the rest. */
  function uploader(root, kind, take) {
    const inp = root.querySelector('input[type=file]'), say = root.querySelector('.mdSay'), lock = root.querySelector('.mdLock'), btn = root.querySelector('.mdPick'); let busy = false; btn.onclick = () => inp.click();
    async function go(files) {
      files = [...files]; if (!files.length || busy) return; if (!api.bid()) return api.toast('Pick a board first.', 'err'); const bid = api.bid(); busy = true; btn.disabled = true; const bad = []; let n = 0, denied = false;
      for (const f of files) { n++; say.textContent = 'Uploading ' + (files.length > 1 ? n + ' of ' + files.length : f.name) + '…'; try { await take(f, () => { if (api.bid() !== bid) throw new Error('The board changed while uploading.'); }); } catch (e) { if (/permission/i.test(e.message + (e.code || ''))) { denied = true; break; } bad.push(e.message); } }
      busy = false; btn.disabled = false; inp.value = ''; lock.hidden = true; if (denied) { locked(lock); say.textContent = ''; } else say.textContent = bad.length ? bad.join(' ') : kind === 'photo' ? 'Done. Press Show when you want it on stream.' : 'Done.'; say.classList.toggle('bad', !!bad.length);
    }
    inp.onchange = () => go(inp.files); let deep = 0; const has = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    root.addEventListener('dragenter', e => { if (has(e)) { e.preventDefault(); deep++; root.classList.add('drop'); } }); root.addEventListener('dragover', e => { if (has(e)) e.preventDefault(); }); root.addEventListener('dragleave', e => { if (has(e) && --deep <= 0) { deep = 0; root.classList.remove('drop'); } }); root.addEventListener('drop', e => { if (has(e)) { e.preventDefault(); deep = 0; root.classList.remove('drop'); go(e.dataTransfer.files); } });
    return go;
  }

  /* ================= photos ================= */
  function photos(root) {
    root.classList.add('md'); root.innerHTML = '<h2>Photos</h2><p class="hint" style="margin-top:0">Add a photo, then show it on stream. Everyone on this board sees the same thing and can move, resize, swap or hide it at the same time.</p>'
      + '<div class="mdBar"><button type="button" class="mdPick mdGo">Add photos</button><button type="button" class="mdHide">Hide all photos</button><p class="mdSay hint" role="status"></p><input type="file" accept="image/*" multiple hidden></div><div class="mdLock" hidden></div>'
      + '<div class="mdStage"><i class="mdG v" hidden></i><i class="mdG h" hidden></i><p class="mdNone">Nothing here yet. Add a photo to start.</p></div>'
      + '<div class="mdTools" hidden><div class="mdHead"><b></b><button type="button" class="mdOn"></button><button type="button" class="mdSwap">Swap photo</button><button type="button" class="mdMid">Put in the middle</button><button type="button" class="mdDel danger">Delete</button><input type="file" accept="image/*" hidden></div>'
      + '<div class="mdSl"><label><span>Size</span><input type="range" class="mdW" min="3" max="100" step="0.5"></label><label><span>Turn</span><input type="range" class="mdR" min="-180" max="180" step="1"></label><label class="mdCk"><input type="checkbox" class="mdT"> In front of everything</label></div></div>'
      + '<div class="mdList"></div><p class="hint mdLink"></p>';
    const q = s => root.querySelector(s), S = q('.mdStage'), T = q('.mdTools'), boxes = {}, cards = {}, live = {}, hold = {}; let sel = '', frame = null, fid = '', lastSend = 0, sendT = null, pend = {};
    const val = p => live[p.id] ? Object.assign({}, p, live[p.id]) : p, find = id => pics().find(p => p.id === id);
    /* while you drag, your own view follows your finger. Others get it about ten times a second, then the final spot. */
    function change(id, v, end) {
      live[id] = Object.assign(live[id] || {}, v); pend[id] = Object.assign(pend[id] || {}, v); draw(); const send = () => { clearTimeout(sendT); sendT = null; lastSend = Date.now(); const up = {}; Object.keys(pend).forEach(i => { if (find(i)) Object.keys(pend[i]).forEach(f => up['pics/' + i + '/' + f] = pend[i][f]); }); pend = {}; if (Object.keys(up).length) api.put(up); };
      if (end || Date.now() - lastSend > 100) send(); else if (!sendT) sendT = setTimeout(send, 100); clearTimeout(hold[id]); if (end) hold[id] = setTimeout(() => { delete live[id]; draw(); }, 400);
    }
    const r4 = v => +v.toFixed(4), lines = (x, y) => { const v = q('.mdG.v'), h = q('.mdG.h'); v.hidden = x == null; h.hidden = y == null; if (x != null) v.style.left = x * 100 + '%'; if (y != null) h.style.top = y * 100 + '%'; };
    function box(id) {
      const b = el('<div class="mdBox" tabindex="0" role="button"><img alt="" draggable="false"><i class="mdH a"></i><i class="mdH b"></i><i class="mdH c"></i><i class="mdH d"></i></div>'), pts = new Map(); let st = null;
      const start = mode => { const p = M.place(val(find(id))), a = [...pts.values()]; st = { p, mode, a:a.map(o => ({ x:o.x, y:o.y })) }; };
      b.addEventListener('pointerdown', e => { if (e.button || !find(id)) return; e.preventDefault(); e.stopPropagation(); pick(id); b.focus({ preventScroll:true }); b.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x:e.clientX, y:e.clientY }); start(pts.size > 1 ? 'pinch' : e.target.classList.contains('mdH') ? 'size' : 'move'); });
      const put = end => {
        if (!st || !find(id)) return; const R = S.getBoundingClientRect(), a = [...pts.values()], o = st.a, p = st.p;
        if (st.mode === 'move') { let x = Math.max(0, Math.min(1, p.x + (a[0].x - o[0].x) / R.width)), y = Math.max(0, Math.min(1, p.y + (a[0].y - o[0].y) / R.height)); const mx = Math.abs(x - .5) * R.width < 7, my = Math.abs(y - .5) * R.height < 7; if (mx) x = .5; if (my) y = .5; lines(!end && mx ? .5 : null, !end && my ? .5 : null); change(id, { x:r4(x), y:r4(y) }, end); }
        else if (st.mode === 'size') { const cx = R.left + p.x * R.width, cy = R.top + p.y * R.height, d = v => Math.hypot(v.x - cx, v.y - cy); change(id, { w:r4(Math.max(.03, Math.min(1.5, p.w * d(a[0]) / Math.max(8, d(o[0]))))) }, end); }
        else if (a.length > 1 && o.length > 1) { const d = v => Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y); change(id, { w:r4(Math.max(.03, Math.min(1.5, p.w * d(a) / Math.max(8, d(o))))) }, end); }
      };
      let moved = false; b.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (!moved && Math.hypot(e.clientX - st.a[0].x, e.clientY - st.a[0].y) < 3 && pts.size < 2) return; moved = true; o.x = e.clientX; o.y = e.clientY; put(false); });
      const up = e => { if (!pts.has(e.pointerId)) return; if (moved) put(true); pts.delete(e.pointerId); lines(); if (pts.size) start('move'); else { st = null; moved = false; } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      b.addEventListener('focus', () => { if (sel !== id) pick(id); });
      b.addEventListener('keydown', e => { const d = { ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1] }[e.key], p0 = find(id); if (!d || !p0) return; e.preventDefault(); const p = M.place(val(p0)), n = e.shiftKey ? 50 : 10; change(id, { x:r4(Math.max(0, Math.min(1, p.x + d[0] * n / 1920))), y:r4(Math.max(0, Math.min(1, p.y + d[1] * n / 1080))) }, true); });
      b.f = ''; return b;
    }
    async function pic(i, f) { if (i.f === f) return; i.f = f; const u = await M.url(f); if (i.f !== f) return; if (u) i.src = u; else { i.removeAttribute('src'); i.f = ''; } }
    function card(id) {
      const c = el('<div class="mdCard"><button type="button" class="mdTh"><img alt=""></button><div><b></b><small></small></div><button type="button" class="mdSh"></button></div>'); c.querySelector('.mdTh').onclick = () => pick(id); c.querySelector('.mdSh').onclick = () => { const p = find(id); if (p) { pick(id); api.put({ ['pics/' + id + '/on']:!p.on }); } }; return c;
    }
    function pick(id) { sel = id; draw(); }
    function draw() {
      const L = pics(), p = L.find(x => x.id === sel); if (sel && !p) sel = '';
      [boxes, cards].forEach(o => Object.keys(o).forEach(k => { if (!L.some(x => x.id === k)) { o[k].remove(); delete o[k]; } }));
      L.forEach(x => { const v = val(x); let b = boxes[x.id]; if (!b) S.append(b = boxes[x.id] = box(x.id)); b.hidden = !x.on && sel !== x.id; b.classList.toggle('ghost', !x.on); b.classList.toggle('sel', sel === x.id); b.style.zIndex = x.top || sel === x.id ? 3 : 1; b.setAttribute('aria-label', (x.n || 'Photo') + '. Drag to move, or use the arrow keys.'); M.style(b, v); pic(b.querySelector('img'), x.f);
        let c = cards[x.id]; if (!c) q('.mdList').append(c = cards[x.id] = card(x.id)); c.classList.toggle('sel', sel === x.id); c.querySelector('b').textContent = x.n || 'Photo'; c.querySelector('small').textContent = (x.on ? 'On stream' : 'Hidden') + (x.by ? ', from ' + x.by : ''); const s = c.querySelector('.mdSh'); s.textContent = x.on ? 'Hide' : 'Show'; s.classList.toggle('on', !!x.on); s.setAttribute('aria-label', (x.on ? 'Hide ' : 'Show ') + (x.n || 'photo')); c.querySelector('.mdTh').setAttribute('aria-label', 'Pick ' + (x.n || 'photo')); pic(c.querySelector('img'), x.f); });
      q('.mdNone').hidden = L.some(x => x.on || x.id === sel); q('.mdNone').textContent = L.length ? 'No photo is on stream. Press Show on one below.' : 'Nothing here yet. Add a photo to start.'; q('.mdHide').disabled = !L.some(x => x.on); T.hidden = !p; if (!p) return;
      const v = M.place(val(p)); q('.mdHead b').textContent = p.n || 'Photo'; q('.mdOn').textContent = p.on ? 'Hide' : 'Show on stream'; q('.mdOn').classList.toggle('on', !!p.on); const W = q('.mdW'), R = q('.mdR'); if (document.activeElement !== W || !live[sel]) W.value = v.w * 100; if (document.activeElement !== R || !live[sel]) R.value = v.rot; q('.mdT').checked = !!p.top;
    }
    const slide = (i, f) => { i.addEventListener('input', () => { if (sel) change(sel, f(+i.value)); }); i.addEventListener('change', () => { if (sel) change(sel, f(+i.value), true); }); }; slide(q('.mdW'), v => ({ w:r4(v / 100) })); slide(q('.mdR'), v => ({ rot:Math.abs(v) < 4 ? 0 : v }));
    q('.mdT').onchange = e => { if (sel) api.put({ ['pics/' + sel + '/top']:e.target.checked || null }); }; q('.mdOn').onclick = () => { const p = find(sel); if (p) api.put({ ['pics/' + sel + '/on']:!p.on }); };
    q('.mdMid').onclick = () => { if (sel) change(sel, { x:.5, y:.5, rot:0 }, true); }; q('.mdHide').onclick = () => { const up = {}; pics().forEach(p => { if (p.on) up['pics/' + p.id + '/on'] = false; }); api.put(up); };
    q('.mdDel').onclick = () => { const p = find(sel); if (!p || !confirm('Delete "' + (p.n || 'this photo') + '" for everyone?')) return; api.put({ ['pics/' + p.id]:null }); M.del(p.f); };
    /* swapping keeps the spot, about the same size and whether it is showing. The stream keeps the old photo until the new one has loaded. */
    const sw = q('.mdHead input'); q('.mdSwap').onclick = () => sw.click(); sw.onchange = async () => { const id = sel, f = sw.files[0]; sw.value = ''; if (!f || !id) return; const say = q('.mdSay'); say.classList.remove('bad'); say.textContent = 'Swapping…'; try { const o = await M.photo(f), nf = await M.put(o.blob), p = find(id); if (!p) { M.del(nf); say.textContent = 'Someone deleted that photo while you were swapping it.'; return; } api.put({ ['pics/' + id + '/f']:nf, ['pics/' + id + '/r']:r4(o.r), ['pics/' + id + '/w']:r4(Math.max(.03, Math.min(1.5, M.place(p).w * Math.sqrt(M.place(p).r / o.r)))), ['pics/' + id + '/n']:M.nice(f.name), ['pics/' + id + '/by']:me() || null }); setTimeout(() => M.del(p.f), 20000); say.textContent = 'Swapped.'; } catch (e) { if (/permission/i.test(e.message + (e.code || ''))) { locked(q('.mdLock')); say.textContent = ''; } else { say.textContent = e.message; say.classList.add('bad'); } } };
    const go = uploader(root, 'photo', async (f, ok) => { if (pics().length >= M.PHOTOS) throw new Error('There is room for ' + M.PHOTOS + ' photos. Delete one first.'); const o = await M.photo(f), id = await M.put(o.blob), k = id.slice(0, 10); ok(); await api.put({ ['pics/' + k]:{ f:id, n:M.nice(f.name), r:r4(o.r), x:.5, y:.5, w:r4(Math.min(.3, .45 * 1080 / (1920 * o.r))), rot:0, on:false, by:me() || null, at:Date.now() } }); sel = k; draw(); });
    addEventListener('paste', e => { const f = [...(e.clipboardData && e.clipboardData.files || [])].filter(x => /^image\//.test(x.type)); if (f.length && S.offsetParent && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); go(f); } });
    S.addEventListener('pointerdown', () => { sel = ''; draw(); });
    const lk = q('.mdLink'); if (api.link) { lk.innerHTML = 'On a phone or any other computer, open <b></b> and sign in with the same Google account. <button type="button" class="sm">Copy link</button>'; lk.querySelector('b').textContent = api.link.replace(/^https?:\/\//, ''); lk.querySelector('button').onclick = () => navigator.clipboard.writeText(api.link).then(() => api.toast('Link copied', 'ok'), () => api.toast('Could not copy the link', 'err')); } else lk.hidden = true;
    /* behind the photos: the real overlay, silent. It only exists while you look at this page. */
    function look() { const on = !document.hidden && S.offsetParent && api.bid() ? api.bid() : ''; if (on !== fid) { fid = on; if (frame) { frame.remove(); frame = null; } if (on) { frame = document.createElement('iframe'); frame.className = 'mdFrame'; frame.tabIndex = -1; frame.title = 'Stream picture'; frame.setAttribute('aria-hidden', 'true'); frame.src = 'board.html?id=' + encodeURIComponent(on) + '&measure=1'; S.prepend(frame); } } if (frame) frame.style.transform = 'scale(' + S.clientWidth / 1920 + ')'; }
    setInterval(look, 500); addEventListener('resize', look); all.ui.push(draw); draw(); return { pick };
  }

  /* ================= sounds ================= */
  function sounds(root) {
    root.classList.add('md'); root.innerHTML = '<h2>My sounds</h2><p class="hint" style="margin-top:0">Add your own MP3 files, up to 2 MB each. Play them on stream with a button, use them for bits, or pick them for any stream sound in the control panel. Loud and quiet files are evened out for you.</p>'
      + '<div class="mdBar"><button type="button" class="mdPick mdGo">Add MP3 files</button><button type="button" class="mdStop">Stop my sounds</button><p class="mdSay hint" role="status"></p><input type="file" accept=".mp3,.wav,.ogg,.m4a,audio/*" multiple hidden></div><div class="mdLock" hidden></div><div class="mdSnds"></div><p class="hint mdNo">No sounds yet.</p>';
    const q = s => root.querySelector(s), rows = {}, H = q('.mdSnds'), a = new Audio(); let hear = '';
    const find = id => snds().find(x => x.id === id), mute = () => { a.pause(); hear = ''; paint(); }; a.onended = mute;
    function row(id) {
      const r = el('<div class="mdSnd"><button type="button" class="mdTry"></button><input type="text" maxlength="40" aria-label="Name"><small></small><label>Volume<input type="range" min="10" max="200" step="5"></label><label>Bits<select></select></label><button type="button" class="mdPlay mdGo">Play on stream</button><button type="button" class="mdDel danger">Delete</button></div>'), g = s => r.querySelector(s), S = g('select');
      S.append(new Option('Not for bits', '0')); if (typeof NIGHT_TIERS !== 'undefined') NIGHT_TIERS.forEach(t => S.append(new Option(t.from + '+ bits', t.n)));
      g('.mdTry').onclick = async () => { if (hear === id) return mute(); const s = find(id); if (!s) return; const u = await M.url(s.f); if (!u) return api.toast('That file is missing. Delete it and add it again.', 'err'); hear = id; a.src = u; a.volume = Math.max(0, Math.min(1, .7 * Math.min(1.4, (s.g || 1) * (s.v == null ? 100 : s.v) / 100))); a.play().catch(mute); paint(); };
      g('input[type=text]').onchange = e => api.put({ ['snds/' + id + '/n']:M.nice(e.target.value) }); g('input[type=range]').onchange = e => api.put({ ['snds/' + id + '/v']:+e.target.value }); S.onchange = () => api.put({ ['snds/' + id + '/bit']:+S.value || null });
      g('.mdPlay').onclick = () => { api.put({ sndPlay:{ id, at:Date.now() } }); api.toast('Playing on stream', 'ok'); };
      g('.mdDel').onclick = () => { const s = find(id); if (!s || !confirm('Delete "' + s.n + '" for everyone?')) return; if (hear === id) mute(); const st = api.state(), up = { ['snds/' + id]:null }; Object.keys(st).forEach(k => { if (st[k] === 'u:' + id) up[k] = null; }); api.put(up); M.del(s.f); };   // whatever used it goes back to its normal sound
      return r;
    }
    function paint() { Object.keys(rows).forEach(k => { const b = rows[k].querySelector('.mdTry'), on = hear === k; b.textContent = on ? 'Stop' : 'Listen'; b.classList.toggle('on', on); }); }
    function draw() {
      const L = snds(); Object.keys(rows).forEach(k => { if (!L.some(x => x.id === k)) { rows[k].remove(); delete rows[k]; } });
      L.forEach(s => { let r = rows[s.id]; if (!r) { H.append(r = rows[s.id] = row(s.id)); paint(); } const t = r.querySelector('input[type=text]'), v = r.querySelector('input[type=range]'), b = r.querySelector('select'); if (document.activeElement !== t) t.value = s.n || ''; if (document.activeElement !== v) v.value = s.v == null ? 100 : s.v; if (document.activeElement !== b) b.value = s.bit || 0; r.querySelector('small').textContent = (s.s >= 60 ? Math.floor(s.s / 60) + ' min ' + Math.round(s.s % 60) : Math.round(s.s * 10) / 10) + ' s'; }); q('.mdNo').hidden = !!L.length;
    }
    q('.mdStop').onclick = () => { mute(); api.put({ sndStop:Date.now() }); };
    uploader(root, 'sound', async (f, ok) => { if (snds().length >= M.SOUNDS) throw new Error('There is room for ' + M.SOUNDS + ' sounds. Delete one first.'); const o = await M.sound(f), id = await M.put(o.blob); ok(); await api.put({ ['snds/' + id.slice(0, 10)]:{ f:id, n:M.nice(f.name), s:o.s, g:o.g, v:100, at:Date.now() } }); });
    all.ui.push(draw); draw();
  }
  return { photos, sounds, draw:() => all.ui.forEach(f => f()), RULE };
}
