/* Photos and sounds people add themselves. Shared by the overlay, the control panel and upload.html.
   The files live in the database under media/<board>/<file id> = { t:type, d:base64 }, away from the live stream data, so the overlay stays quick.
   A file never changes after it is saved. Replacing a photo makes a new file, so every device can keep a copy and nobody sees an old one.
   What is on stream is on the board, one small value at a time, so two people can work at once without undoing each other:
     pics/<id> = { f:file, n:name, r:height / width, x, y:middle (0 to 1), w:width (0 to 1), rot:degrees, on, top:in front of everything, at }
     snds/<id> = { f:file, n:name, s:seconds, g:evened-out volume, v:percent, bit:bit level, at }
     sndPlay = { id, at }, sndStop = time */
const Media = (() => {
  const MAX = 2 * 1024 * 1024, SIDE = 1600, PHOTOS = 24, SOUNDS = 30; let db = null, bid = '';
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  const enc = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
  const dec = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };

  /* ---- a copy on this device, so a file is downloaded once ---- */
  let idb = null; const open = () => idb || (idb = new Promise(ok => { try { const r = indexedDB.open('ovl-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch (e) { ok(null); } }));
  const disk = async (mode, f) => { const d = await open(); if (!d) return null; return new Promise(ok => { try { const t = d.transaction('f', mode), q = f(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ok(null); } catch (e) { ok(null); } }); };
  const path = id => 'media/' + bid + '/' + id, key = id => bid + '/' + id, mem = {}, urls = {};
  function init(database, board) { db = database; if (board !== bid) { bid = board || ''; Object.keys(mem).forEach(k => delete mem[k]); Object.keys(urls).forEach(k => { URL.revokeObjectURL(urls[k]); delete urls[k]; }); } }
  /* { t, b } or null. A miss is not remembered, so the next try asks again. */
  function get(id) {
    if (!id || !db || !bid) return Promise.resolve(null); if (mem[id]) return mem[id];
    const p = mem[id] = (async () => { const k = key(id), at = path(id), c = await disk('readonly', s => s.get(k)); if (c && c.b) return c; const v = (await db.ref(at).once('value')).val(); if (!v || !v.d) return null; const o = { t:v.t, b:dec(v.d) }; disk('readwrite', s => s.put(o, k)); return o; })().catch(() => null);
    p.then(o => { if (!o && mem[id] === p) delete mem[id]; }); return p;
  }
  const url = async id => { const o = await get(id); return o ? urls[id] || (urls[id] = URL.createObjectURL(new Blob([o.b], { type:o.t }))) : ''; };
  async function put(blob) { const id = newId(), b = await blob.arrayBuffer(), o = { t:blob.type, b }; await db.ref(path(id)).set({ t:o.t, d:enc(b) }); mem[id] = Promise.resolve(o); disk('readwrite', s => s.put(o, key(id))); return id; }
  function del(id) { if (!id) return; disk('readwrite', s => s.delete(key(id))); return db.ref(path(id)).remove().catch(() => {}); }

  /* ---- getting a photo ready: the right way up, not bigger than the stream needs, and without the place it was taken ---- */
  async function photo(file) {
    const bad = () => new Error('"' + file.name + '" could not be opened as a photo. Try a JPG or PNG.'), src = URL.createObjectURL(file), img = new Image();
    try {
      await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(bad()); img.src = src; }); const w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) throw bad();
      if (file.type === 'image/gif' && file.size <= MAX) return { blob:file, r:h / w };   // stays animated
      for (let side = SIDE; side >= 400; side = Math.round(side * .7)) {
        const k = Math.min(1, side / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
        const as = t => new Promise(ok => c.toBlob(ok, t, .86)); let b = await as('image/webp');
        if (!b || b.type !== 'image/webp') { const s = document.createElement('canvas'); s.width = s.height = 64; const q = s.getContext('2d'); q.drawImage(c, 0, 0, 64, 64); const d = q.getImageData(0, 0, 64, 64).data; let clear = false; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { clear = true; break; } b = await as(clear ? 'image/png' : 'image/jpeg'); }
        if (b && b.size <= MAX * .7) return { blob:b, r:h / w, still:file.type === 'image/gif' };
      }
      throw new Error('"' + file.name + '" is too big.');
    } finally { URL.revokeObjectURL(src); }
  }
  /* a sound is kept as it is. Its volume is measured, so a loud file and a quiet file play about the same. */
  async function sound(file) {
    const name = file.name, mp3 = /\.mp3$/i.test(name) ? 'audio/mpeg' : /\.wav$/i.test(name) ? 'audio/wav' : /\.ogg$/i.test(name) ? 'audio/ogg' : /\.m4a$/i.test(name) ? 'audio/mp4' : '', t = mp3 || (/^audio\//.test(file.type) ? file.type : '');
    if (!t) throw new Error('"' + name + '" is not a sound file. Use an MP3.'); if (file.size > MAX) throw new Error('"' + name + '" is ' + (file.size / 1048576).toFixed(1) + ' MB. The limit is 2 MB, about 2 minutes of MP3.');
    const b = await file.arrayBuffer(), C = window.OfflineAudioContext || window.webkitOfflineAudioContext; let a; try { a = await new C(1, 1, 44100).decodeAudioData(b.slice(0)); } catch (e) { throw new Error('"' + name + '" could not be played. Try another MP3.'); }
    const x = a.getChannelData(0), n = Math.max(1, Math.floor(a.sampleRate / 2)); let best = 0, peak = 0; for (let i = 0; i < x.length; i += n) { let s = 0, m = Math.min(n, x.length - i); for (let j = 0; j < m; j++) { const v = x[i + j]; s += v * v; if (v > peak) peak = v; else if (-v > peak) peak = -v; } best = Math.max(best, s / n); }
    if (peak < .001) throw new Error('"' + name + '" is silent.');
    return { blob:new Blob([b], { type:t }), s:+a.duration.toFixed(1), g:+Math.max(.1, Math.min(4, .2 / Math.sqrt(best), 1.6 / peak)).toFixed(3) };
  }
  const nice = n => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 40) || 'No name';
  const list = o => Object.keys(o || {}).filter(k => o[k] && o[k].f).map(k => Object.assign({ id:k }, o[k])).sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
  const num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const place = p => ({ x:num(p.x, .5, 0, 1), y:num(p.y, .5, 0, 1), w:num(p.w, .3, .03, 1.5), rot:num(p.rot, 0, -180, 180), r:num(p.r, 1, .05, 20) });
  const style = (e, p) => { const q = place(p), s = e.style; s.left = q.x * 100 + '%'; s.top = q.y * 100 + '%'; s.width = q.w * 100 + '%'; s.aspectRatio = '1 / ' + q.r; s.transform = 'translate(-50%,-50%) rotate(' + q.rot + 'deg)'; };

  /* ---- the overlay ---- */
  function board(io) {
    const els = {}; let first = true, play = 0, stop = 0;
    function one(p) {
      let o = els[p.id]; if (!o) { const e = document.createElement('div'), i = document.createElement('img'); e.className = 'pic'; i.alt = ''; e.append(i); o = els[p.id] = { e, i, f:'' }; }
      clearTimeout(o.bye); const lay = p.top ? io.front : io.back; if (o.e.parentNode !== lay) lay.append(o.e); style(o.e, p); const show = () => { if (els[p.id] === o && !o.bye) o.e.classList.add('on'); }; o.bye = 0;
      if (o.f === p.f) { if (o.ready) show(); else load(o, p, show); } else { o.f = p.f; load(o, p, show); }
    }
    /* the old picture stays until the new one is really there */
    async function load(o, p, show) { const f = p.f, u = await url(f); if (o.f !== f) return; if (!u) { clearTimeout(o.again); o.again = setTimeout(() => { if (els[p.id] === o && o.f === f && !o.ready) load(o, p, show); }, 3000); return; } const t = new Image(); t.src = u; try { await t.decode(); } catch (e) {} if (o.f !== f) return; o.i.src = u; o.ready = true; requestAnimationFrame(show); }
    function sync(d) {
      const L = list(d.pics), want = L.filter(p => p.on === true); want.forEach(p => { const o = els[p.id]; if (o && o.f !== p.f) o.ready = false; one(p); }); L.forEach(p => { if (!p.on) get(p.f); });   // the hidden ones are fetched early, so they show at once
      Object.keys(els).forEach(k => { if (want.some(p => p.id === k) || els[k].bye) return; const o = els[k]; o.e.classList.remove('on'); o.bye = setTimeout(() => { if (els[k] === o) { o.e.remove(); delete els[k]; } }, 320); });
      list(d.snds).forEach(s => get(s.f)); const a = d.sndPlay && d.sndPlay.at || 0, z = (d.sndStop || 0) + '|' + (d.clearAt || 0);
      if (!first && z !== stop) SFX.hushMine(); if (!first && a && a !== play && !io.silent()) SFX.play('', 'u:' + d.sndPlay.id, 0, io.vol()); play = a; stop = z; first = false;
    }
    return { sync };
  }
  return { init, get, url, put, del, photo, sound, nice, list, place, style, board, PHOTOS, SOUNDS, MAX };
})();
