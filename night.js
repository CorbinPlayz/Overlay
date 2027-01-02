/* The overnight stream: bit sounds, a countdown to a clock time, and the blackout.
   The stream overlay and the control panel both load this file, so the sound list is written once.
   Each sound is [file name, name shown, how loud the file is to the ear]. Leave the number out for a new sound: it is then measured when it plays.
   Sound files go in sounds/bits/NAME.mp3. A missing file is skipped, and its tier uses what it has left. */
const NIGHT_TIERS = [
  [1, 'Barely there', [['knock-quiet', 'Knock quiet', -30.2], ['window-left', 'Window knock, left side', -27.4]]],
  [5, 'Someone is outside', [['door-knock-2', 'Door knock 2', -7.2], ['pingu-knock', 'Pingu knock', -15.9]]],
  [10, 'Someone is here', [['window-knock', 'Window knock', -19.4], ['knock-3d', 'Knock 3D', -18.2]]],
  [15, 'Bug in the room', [['mosquito-at-night', 'Mosquito at night', -1.6], ['mosquito-buzzing', 'Mosquito buzzing', -20.5]]],
  [20, 'Dumb', [['fart', 'Fart', -13.1], ['slip-fart', 'Slip fart', -6.8]]],
  [25, 'Meme hits', [['vine-boom', 'Vine boom', -7.6], ['metal-pipe', 'Metal pipe clang', -0.4]]],
  [30, 'Goofy screams', [['goofy-scream', 'Goofy scream', -9.8], ['chicken-scream', 'Chicken scream', -11.3], ['wilhelm', 'Wilhelm scream', -4.0]]],
  [40, 'Farm morning', [['rooster-screaming', 'Rooster screaming', -7.6], ['laughing-rooster', 'Laughing rooster', -6.4]]],
  [50, 'School flashbacks', [['iphone-alarm', 'iPhone alarm', -12.4], ['alarm-clock', 'Alarm clock', -15.3]]],
  [60, 'Warning', [['danger-siren', 'Danger siren', -6.6], ['dog-siren', 'Dog siren', -11.8]]],
  [70, 'Air horns', [['high-air-horn', 'High pitch air horn', -10.3], ['lethal-air-horn', 'Lethal Company air horn', -12.5]]],
  [85, 'Jumpscares', [['fnaf-scream', 'FNAF scream', -2.4], ['train-jumpscare', 'Train horn jumpscare', -5.5], ['rooster-jumpscare', 'Rooster jumpscare', 2.4]]],
  [100, 'Bass boosted', [['man-screaming', 'Man screaming', 4.1], ['samsung-boosted', 'Samsung alarm, boosted', 4.5]]],
  [1000, 'Loudest thing ever', [['alarm-loudest', 'ALARM [LOUDEST]', 4.2], ['warning-loud', 'Warning alarm, very loud', 2.9]]]
].map((t, i) => ({ n:i + 1, from:t[0], name:t[1], files:t[2] }));

const Night = (() => {
  const TOP = NIGHT_TIERS.length, HOUR = 36e5;
  const tierOf = bits => { let n = 0; NIGHT_TIERS.forEach(t => { if (bits >= t.from) n = t.n; }); return n; };
  /* every file is brought to its tier's loudness, because downloads are all recorded at different volumes. Tier 1 is quiet, 13 is loud, 14 is well above. */
  const target = n => n === TOP ? -3 : -28 + (n - 1) * 1.45;
  const KNOWN = {}; NIGHT_TIERS.forEach(t => t.files.forEach(f => { if (f[2] != null) KNOWN[f[0]] = f[2]; }));

  /* ---- playing ---- */
  let ac = null, out = null, now = null, raw = {}, last = {}, q = [], timer = null, conf = {};
  const file = f => raw[f] || (raw[f] = f.startsWith('u:') ? Promise.resolve(typeof Media === 'undefined' ? null : Media.get(f.slice(2))).then(o => { if (!o) delete raw[f]; return o ? o.b : null; }) : fetch('sounds/bits/' + f + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => { delete raw[f]; return null; }));
  function wire() {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain();
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .12;
    const cap = ac.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.max(-.89, Math.min(.89, x)); } cap.curve = c;   // never past this, whatever the file holds
    out.connect(lim); lim.connect(cap); cap.connect(ac.destination);
  }
  /* where the sound starts, and how loud its loudest half second is */
  function look(b) {
    const x = b.getChannelData(0), w = Math.floor(b.sampleRate / 20); let pow = [], start = -1;
    for (let i = 0; i + w <= x.length; i += w) { let s = 0; for (let j = 0; j < w; j++) s += x[i + j] * x[i + j]; pow.push(s / w); }
    const top = Math.max(...pow, 1e-9); start = pow.findIndex(p => p > top * .0004); let best = 0; const n = Math.min(10, pow.length);
    for (let i = 0; i + n <= pow.length; i++) { let s = 0; for (let j = 0; j < n; j++) s += pow[i + j]; best = Math.max(best, s / n); }
    return { from:Math.max(0, start) * w / b.sampleRate, db:10 * Math.log10(Math.max(best, 1e-7)) };
  }
  async function start(f, n, vol) {
    const a = await file(f); if (!a) return 0; wire(); if (ac.state === 'suspended') await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 400))]);
    let b; try { b = await ac.decodeAudioData(a.slice(0)); } catch (e) { return 0; }
    const l = look(b), len = Math.min(b.duration - l.from, n === TOP ? 12 : 8), s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + .02;
    const v = Math.min(12, Math.pow(10, (target(n) - (KNOWN[f] == null ? l.db + 3 : KNOWN[f])) / 20)) * Math.max(0, Math.min(1, vol)) / .8;
    s.buffer = b; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + Math.max(0, len - .25)); g.gain.linearRampToValueAtTime(0, t + len); s.connect(g); g.connect(out); s.start(t, l.from, len);
    now = { s, g, f, n, v }; return len;
  }
  function hush() { q = []; clearTimeout(timer); timer = null; if (now) { try { now.g.gain.cancelScheduledValues(0); now.s.stop(); } catch (e) {} now = null; } }
  /* a random sound of the tier that is switched on and really there, not the same one twice in a row. An empty tier uses the one below. */
  async function pick(n) {
    for (; n > 0; n--) {
      const ok = []; for (const [f] of NIGHT_TIERS[n - 1].files.concat((conf.mine || []).filter(x => x.n === n).map(x => [x.f]))) if (!(conf.off && conf.off[f]) && await file(f)) ok.push(f);
      if (!ok.length) continue; const fresh = ok.filter(f => f !== last[n]), from = fresh.length ? fresh : ok, f = from[Math.floor(Math.random() * from.length)]; last[n] = f; return [f, n];
    }
    return null;
  }
  async function next() {
    if (timer || !q.length) return; timer = -1; const job = q.shift(), p = job.f ? [job.f, job.n] : await pick(job.n), len = p && timer ? await start(p[0], p[1], conf.vol) : 0;
    if (timer !== -1) return; timer = setTimeout(() => { timer = null; now = null; next(); }, len ? (len + conf.gap) * 1000 : 0);
  }
  const add = job => { if (q.length < 15) q.push(job); next(); };
  const settings = s => { conf = { vol:s.sMute ? 0 : (s.bsVol == null ? 80 : +s.bsVol) / 100, gap:s.bsGap == null ? 3 : +s.bsGap, off:s.bsOff || null, mine:Object.values(s.snds || {}).filter(x => x && x.f && +x.bit > 0).map(x => ({ f:'u:' + x.f, n:+x.bit })) }; };

  /* ---- times ---- */
  const two = x => String(x).padStart(2, '0');
  const left = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + two(m) : m) + ':' + two(s % 60); };
  const words = ms => { const m = Math.max(0, Math.round(ms / 6e4)), h = Math.floor(m / 60); return (h ? h + ' h ' : '') + m % 60 + ' min'; };
  const clock = t => new Date(t).toLocaleTimeString([], { hour:'numeric', minute:'2-digit' });
  /* "08:00" is the next time a clock shows 8:00: today if it is still to come, tomorrow if not */
  const nextAt = (hm, t) => { const p = /^(\d{1,2}):(\d{2})/.exec(hm || ''); if (!p) return 0; const a = new Date(t); a.setHours(+p[1], +p[2], 0, 0); if (a.getTime() <= t) a.setDate(a.getDate() + 1); return a.getTime(); };
  /* Black from the chosen time (or the button) until someone ends it. held = it is black already: then it never lifts by itself.
     A page that opens more than 6 hours later does not go black, so yesterday's 8 AM can not spoil tonight's stream. */
  const blackKey = (s, t) => s.boNow && s.boNow <= t + 5000 ? s.boNow : s.boAt && s.boAt <= t ? s.boAt : 0;
  const black = (s, t, held) => { const k = blackKey(s, t); return !!k && (held || t - k < 6 * HOUR); };

  /* the countdown's normal spot: top middle, below whatever is already there */
  const spot = s => { const free = (a, b) => typeof s[a] === 'number' && typeof s[b] === 'number', p = s.page || (s.visible === false ? 'off' : 'score'); return p === 'score' && !free('sMx', 'sMy') ? 186 : p === 'timer' && !free('tMx', 'tMy') ? 232 : s.cdOn && !free('dMx', 'dMy') ? 98 : 18; };

  /* ---- the stream overlay ---- */
  function board(io) {
    const $ = id => document.getElementById(id), KEY = 'ovl_bo_' + io.id, T0 = Date.now(); let s = {}, ready = false, dark = false, prev = '', moved = false, test = 0, testSeen, stopSeen, trySeen, ctWas = null, ended = {};
    if (!io.quiet) try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}   // known before the internet answers: a restart at 8:01 is black at once
    const obs = () => window.obsstudio && typeof window.obsstudio.setCurrentScene === 'function' ? window.obsstudio : null, scene = () => s.boScene || 'Blackout';
    function setDark(v) {
      dark = v; $('boBox').classList.toggle('on', v); io.mute(); const o = obs(); if (v) hush();
      try {
        if (v && o) { moved = true; o.getCurrentScene(c => { if (c && c.name && c.name !== scene()) prev = c.name; o.setCurrentScene(scene()); }); }
        else if (!v && o && moved) { moved = false; if (prev) o.setCurrentScene(prev); }
      } catch (e) {}
    }
    /* quiet = the silent copy the control panel uses: only the countdown, never the blackout */
    function tick() {
      const t = Date.now() + io.off(), w = !io.quiet && (black(s, t, dark && !test) || Date.now() < test); if (test && Date.now() >= test) test = 0; if (w !== dark) setDark(w);
      const k = blackKey(s, t), end = k && +s.boStop > 0 ? k + s.boStop * 6e4 : 0;   // end the stream: only when the moment comes while this page is open
      if (dark && !test && end && t >= end && end >= T0 + io.off() && !ended[k]) { ended[k] = 1; try { if (window.obsstudio && window.obsstudio.stopStreaming) window.obsstudio.stopStreaming(); } catch (e) {} }
      if (!ready) return; const B = $('ctBox'), m = s.ctAt ? s.ctAt - t : NaN, on = !!s.ctOn && m > -60000; B.classList.toggle('on', on); if (!B.classList.contains('fp')) B.style.top = spot(s) + 'px'; else B.style.top = ''; B.classList.toggle('done', on && m <= 0);
      if (on || io.quiet) { const txt = m > 0 ? left(m) : on ? "Time's up" : '0:00:00'; $('ctLab').textContent = m > 0 || !on ? (s.ctLabel || 'Stream ends in') + ': ' : ''; if ($('ctNum').textContent !== txt) $('ctNum').textContent = txt; }
      if (m > 0) ctWas = s.ctAt; else if (m <= 0) { if (ctWas === s.ctAt && s.ctOn && !dark) io.snd('timerEnd'); ctWas = null; }
    }
    function sync(d) {
      s = d; if (io.quiet) { ready = true; return tick(); } settings(d); const first = !ready; ready = true;
      try { if (d.boAt || d.boNow) localStorage.setItem(KEY, JSON.stringify({ boAt:d.boAt || null, boNow:d.boNow || null, boScene:d.boScene || null })); else localStorage.removeItem(KEY); } catch (e) {}
      const t = d.boTest || 0, st = (d.bsStop || 0) + '|' + (d.clearAt || 0), tr = d.bsTry && d.bsTry.at || 0;
      if (!first && t && t !== testSeen) test = Date.now() + 5000; testSeen = t;
      if (!first && st !== stopSeen) hush(); stopSeen = st;
      if (!first && tr && tr !== trySeen && !io.away() && !dark) add(d.bsTry.f ? { f:d.bsTry.f, n:+d.bsTry.n || 1 } : { n:tierOf(+d.bsTry.bits || 0) }); trySeen = tr;
      if (!d.bsOn && !first && q.length) q = [];
      if (d.bsOn) NIGHT_TIERS.forEach(x => x.files.forEach(([f]) => file(f)));
      tick();
    }
    setInterval(tick, 200); tick();
    return { sync, tick, dark:() => dark,
      /* one chat line. Twitch itself writes the bits number in front of the message, so typing "bits=1000" does nothing. */
      chat(l) {
        if (!ready || !s.bsOn || io.away() || dark || l[0] !== '@' || !/ PRIVMSG #/.test(l)) return; const t = {}; l.slice(1, l.indexOf(' ')).split(';').forEach(p => { const i = p.indexOf('='); t[p.slice(0, i)] = p.slice(i + 1); });
        const bits = +t.bits || 0; if (bits < 1 || (t['source-room-id'] && t['source-room-id'] !== t['room-id'])) return; let n = tierOf(bits); if (n === TOP && s.bsNoTop) n = TOP - 1; add({ n });
      } };
  }
  return { board, spot, tierOf, target, black, blackKey, nextAt, left, words, clock, settings, hush, file, hear:(f, n) => { hush(); return start(f, n, conf.vol == null ? .8 : conf.vol); }, state:() => ({ now:now && { f:now.f, n:now.n, v:now.v }, q:q.length, timer:!!timer }) };
})();
