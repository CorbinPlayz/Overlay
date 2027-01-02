/* Every stream sound, shared by the stream overlay (which plays them) and the control panel (which previews them). */
const SFX = (() => {
  /* syn = sounds made in code, with a little room around them so they do not sound dry; bus = the one sound being started right now, at its own evened-out volume */
  const mine = new Set(); let own = () => ({}), fetchOwn = null;   // sounds people added (media.js): the list, and how to get a file
  let c, out, syn, bus, muted = false, pv = 1, live = false, sleepT;
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  const wire = () => {
    out = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 10; k.ratio.value = 5; k.attack.value = .003; k.release.value = .18; out.connect(k); const up = c.createGain(), lim = c.createDynamicsCompressor(); up.gain.value = 1.7; lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08; k.connect(up); up.connect(lim); lim.connect(c.destination);   // louder, with a hard stop so it can never crackle
    const sr = c.sampleRate, n = Math.floor(sr * .8), ir = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * .45; x[i] = lp * Math.pow(1 - i / n, 3.2) * (i < sr * .012 ? i / (sr * .012) : 1); } }
    const room = c.createConvolver(), wet = c.createGain(); room.buffer = ir; wet.gain.value = .3; syn = c.createGain(); syn.connect(out); syn.connect(room); room.connect(wet); wet.connect(out); bus = syn;
  };
  const ctx = () => {
    if (!c) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; c = new C(); wire(); live = true; if (muted) out.gain.value = 0; }
    if (!live) return c;
    if (c.state === 'suspended') c.resume();
    clearTimeout(sleepT); const rest = () => { if (mine.size) sleepT = setTimeout(rest, 5000); else if (c.state === 'running') c.suspend(); }; sleepT = setTimeout(rest, 20000);   // nothing playing: let the sound card rest
    return c;
  };
  const T = (type, f0, f1, t, dur, vol, atk) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; f0 *= pv; f1 *= pv;
    o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (atk || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .05);
  };
  const P = (n, t, dur, vol, atk) => T('sine', N(n), N(n), t, dur, vol, atk);
  const Z = (t, dur, vol, f0, f1, q, type) => {
    const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = type || 'bandpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .2); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t);
  };
  const K = (t, vol) => { T('sine', 150, 42, t, .38, vol, .003); Z(t, .04, vol * .4, 4000, 2000, 1); };
  const S = (t, vol) => { Z(t, .18, vol, 2500, 1500, .8); T('triangle', 220, 120, t, .1, vol * .6, .002); };
  const H = (t, vol) => Z(t, .06, vol, 7000, 9000, 1, 'highpass');
  const horn = (t, dur, vol) => [349, 440, 523, 698].forEach(f => T('sawtooth', f, f * .96, t, dur, vol, .02));
  const bell = (t, f, vol) => [1, 2.76, 5.4].forEach((r, i) => T('sine', f * r, f * r, t, 1.3 / (i + 1), vol / (i + 1)));
  const W = (t, dur, f, vol, rate) => {
    const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 700; fl.Q.value = 8; l.frequency.value = rate; lg.gain.value = 550;
    l.connect(lg); lg.connect(fl.frequency); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(bus); o.start(t); l.start(t); o.stop(t + dur + .05); l.stop(t + dur + .05);
  };
  /* Recorded sounds from the sounds/ folder. If a file is not there, the stand-in plays: another file, or a sound made in code. */
  const bufs = {}, tags = {};
  const get = n => { if (!(n in bufs)) bufs[n] = fetch('sounds/' + n + '.mp3').then(r => { tags[n] = r.ok ? r.headers.get('etag') || r.headers.get('last-modified') : null; return r.ok ? r.arrayBuffer() : null; }).then(a => a ? c.decodeAudioData(a) : null).then(b => { if (b) b.__n = n; return b; }).catch(() => null); return bufs[n]; };
  const spin = (b, t, vol, r, to) => { if (!b || !c) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = r || 1; g.gain.value = vol || 1; s.connect(g); g.connect(to); s.start(Math.max(t, c.currentTime)); if (window.sndCredit) sndCredit(b.__n); };
  const rec = (name, vol, rate, fb) => Object.assign((t, a) => {
    const to = out, p = pv, own = bus, lv = bus.gain.value;   // lv = this sound's evened-out volume
    get(name).then(b => { if (b) return spin(b, t, vol * lv, (rate || 1) * p, to); if (typeof fb === 'function') { const was = bus; bus = own; fb(Math.max(t, c.currentTime), a); bus = was; } else if (fb) get(fb[0]).then(b2 => spin(b2, t, vol, fb[1], to)); });
  }, { files:[name] });
  /* several recordings played as one, each at its own moment: [[file, seconds, volume], ...]. The first one must be there, or the stand-in plays instead. */
  const mix = (parts, fb) => Object.assign((t, a) => {
    const to = out, own = bus, lv = bus.gain.value;
    Promise.all(parts.map(p => get(p[0]))).then(B => { if (B[0]) return B.forEach((b, i) => spin(b, t + parts[i][1], parts[i][2] * lv, 1, to)); const was = bus; bus = own; fb(Math.max(t, c.currentTime), a); bus = was; });
  }, { files:parts.map(p => p[0]) });
  /* Rushing wind for the ban hammer: it swells and speeds up through the fall, peaks the instant the hammer lands, and is cut as the bang hits. */
  const windRec = vol => (t) => {
    if (!c) return; const T = window.BAN_T || { wait:700, fall:700 };
    const go = b => { if (!b) return; const st = Math.max(t, c.currentTime) + Math.max(0, (T.wait - 200) / 1000), dur = (T.fall + 200) / 1000, s = c.createBufferSource(), g = c.createGain();
      s.buffer = b; s.playbackRate.setValueAtTime(.8, st); s.playbackRate.linearRampToValueAtTime(1.3, st + dur);
      g.gain.setValueAtTime(.0001, st); g.gain.exponentialRampToValueAtTime(vol || .5, st + dur * .97); g.gain.linearRampToValueAtTime(0, st + dur + .06);
      s.connect(g); g.connect(out); s.start(st, 1.0); s.stop(st + dur * 1.35 + .1); };
    get('ban-wind').then(go);
  };
  /* One soft, sad bell: a low bell with a minor-third ring that sinks a little as it fades. Quiet on purpose. */
  const sadBell = vol => (t) => {
    if (!c) return; const base = 262, parts = [[.5, .3, 2.4], [1, .5, 2.0], [1.19, .34, 1.5], [1.5, .18, 1.0], [2, .12, .7]];
    const g = c.createGain(); g.gain.value = vol || .1; g.connect(bus);
    parts.forEach(([r, a, d]) => { const o = c.createOscillator(), e = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(base * r, t); o.frequency.exponentialRampToValueAtTime(base * r * .965, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(a, t + .012); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e); e.connect(g); o.start(t); o.stop(t + d + .05); });
  };
  /* A soft, bright chime for W: a high bell that rings up a little, then fades. Quiet on purpose. */
  const brightChime = vol => (t) => {
    if (!c) return; const base = 1175, parts = [[1, .5, 1.3], [2.01, .22, .8], [3, .12, .5], [4.2, .05, .3]];
    const g = c.createGain(); g.gain.value = vol || .1; g.connect(bus);
    [0, .11].forEach((dl, k) => parts.forEach(([r, a, d]) => { const o = c.createOscillator(), e = c.createGain(); o.type = 'sine'; o.frequency.value = base * r * (k ? 1.335 : 1); e.gain.setValueAtTime(0.0001, t + dl); e.gain.exponentialRampToValueAtTime(a * (k ? .8 : 1), t + dl + .008); e.gain.exponentialRampToValueAtTime(0.0001, t + dl + d); o.connect(e); e.connect(g); o.start(t + dl); o.stop(t + dl + d + .05); }));
  };
  const D = {
    scoreUp: ['Score goes up', 'Scoreboard', [
      ['Neon blip', t => { T('square', 660, 990, t, .09, .13); T('square', 990, 1480, t + .08, .13, .13); }],
      ['Power up', t => [72, 76, 79, 84].forEach((n, i) => T('triangle', N(n), N(n), t + i * .06, .16, .2))],
      ['Crystal chime', t => { P(88, t, .6, .22); P(95, t + .07, .6, .14); }]]],
    scoreDown: ['Score goes down', 'Scoreboard', [
      ['Low blip', t => { T('square', 440, 220, t, .16, .13); T('square', 300, 150, t + .1, .18, .12); }],
      ['Power down', t => T('sawtooth', 700, 110, t, .4, .1)],
      ['Glitch drop', t => { T('triangle', N(72), N(60), t, .14, .2); T('triangle', N(65), N(53), t + .12, .2, .2); Z(t, .25, .15, 3000, 400, 2); }]]],
    timerEnd: ['Timer hits zero', 'Timer', [
      ['Buzzer', t => { T('square', 150, 150, t, 1.1, .16, .02); T('square', 156, 156, t, 1.1, .12, .02); }],
      ['Triple alarm', t => [0, .28, .56].forEach(o => T('square', 880, 880, t + o, .2, .14))],
      ['System shutdown', t => { T('sawtooth', 900, 60, t, 1.3, .12, .05); Z(t, 1.3, .2, 4000, 100, 1); }]]],
    timerTick: ['Last 10 seconds tick', 'Timer', [
      ['Soft tick', t => T('sine', 1300, 900, t, .06, .2, .003)],
      ['Beep', t => T('square', 880, 880, t, .08, .1, .003)],
      ['Pulse', t => { T('triangle', 330, 220, t, .14, .22, .005); Z(t, .05, .08, 3000, 1500, 1); }]]],
    pageChange: ['Screen switch', 'Screens', [
      ['Swoosh', t => Z(t, .4, .22, 300, 4500, 1.2)],
      ['Scan blips', t => { T('sine', 800, 1600, t, .1, .18); T('sine', 1200, 2000, t + .09, .12, .16); }],
      ['Glass ping', t => { P(84, t, .5, .2); P(91, t + .05, .4, .1); }]]],
    lowerIn: ['Lower third appears', 'Screens', [
      ['Slide in', t => { Z(t, .3, .16, 500, 3500, 1); T('sine', 500, 900, t, .22, .12); }],
      ['Double blip', t => { P(84, t, .12, .2); P(91, t + .11, .2, .2); }],
      ['Data beeps', t => [0, .05, .1].forEach(o => T('square', 1200, 1200, t + o, .035, .09))]]],
    followFill: ['Progress bar fills', 'Followers', [
      ['Charge up', t => { T('sine', 300, 900, t, .8, .18, .3); Z(t, .8, .08, 1000, 4000, 2); }],
      ['Zap', t => { T('sawtooth', 200, 1400, t, .6, .08, .2); P(91, t + .6, .35, .16); }],
      ['Chimes', t => [0, .1, .2].forEach((o, i) => P(79 + i * 4, t + o, .6, .18))]]],
    goalWin: ['Goal reached', 'Celebration', [
      ['Epic finale', (t, L) => {
        T('sawtooth', 70, 900, t, 1.1, .1, .9); Z(t, 1.1, .26, 200, 6000, 1.2);
        T('sine', 100, 28, t + 1.1, 1.2, .55, .005); Z(t + 1.1, .9, .35, 2500, 150, .7, 'lowpass');
        [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => T('triangle', N(n), N(n), t + 1.15 + i * .09, 1.4, .17));
        [48, 55, 64].forEach(n => { T('sawtooth', N(n), N(n), t + 1.15, 4, .05, .1); T('sawtooth', N(n) * 1.006, N(n) * 1.006, t + 1.15, 4, .05, .1); });
      }],
      ['Hyper drive', (t, L) => {
        Z(t, 1.1, .3, 150, 8000, 1.5); T('square', 90, 1600, t, 1.1, .08, .9);
        T('sine', 80, 25, t + 1.1, 1.3, .6, .005); Z(t + 1.1, .8, .4, 3000, 120, .7, 'lowpass');
        const q = [57, 60, 64, 67, 69, 67, 64, 60]; for (let i = 0; i < 24; i++) { const n = q[i % 8] + (i >= 16 ? 12 : 0); T('sawtooth', N(n), N(n), t + 1.2 + i * .125, .16, .07); }
        P(88, t + 4.2, 1.8, .18); P(95, t + 4.25, 1.6, .12);
      }],
      ['Victory bells', (t, L) => {
        Z(t, 1, .2, 300, 6000, 1.2);
        [72, 76, 79, 84, 88, 91].forEach((n, i) => { P(n, t + .9 + i * .15, 1.2, .2); P(n + 12, t + .9 + i * .15, .8, .06); });
        T('sine', 90, 30, t + 1.1, 1, .5, .005); Z(t + 1.1, .6, .25, 2500, 200, .8, 'lowpass');
        [72, 76, 79, 84].forEach(n => T('triangle', N(n), N(n), t + 2.1, 2.5, .13, .02));
      }]]],
    raidIn: ['Raid alert', 'Raid', [
      ['Siren', t => { T('sawtooth', 400, 1200, t, .45, .12, .2); T('sawtooth', 400, 1200, t + .5, .45, .12, .2); T('sine', 90, 30, t + .35, .8, .5, .005); }],
      ['Warp in', t => { Z(t, .9, .3, 200, 7000, 1.3); T('sine', 90, 28, t + .35, 1, .55, .005); P(79, t + .4, 1.2, .18); P(86, t + .45, 1.2, .14); }],
      ['War horn', t => { T('sawtooth', N(46), N(46), t, 1.2, .14, .05); T('sawtooth', N(53), N(53), t + .01, 1.2, .12, .05); T('sine', 80, 30, t + .35, .8, .4, .005); T('square', N(70), N(70), t + .35, .6, .06, .02); }]]]
  };
  const X = {
    scoreUp: [
      ['Arcade coin', t => { T('square', N(83), N(83), t, .08, .12); T('square', N(88), N(88), t + .08, .35, .12); }],
      ['Hype stab', t => { [64, 68, 71, 76].forEach(n => T('sawtooth', N(n), N(n), t, .22, .09, .005)); K(t, .25); }],
      ['Clap hit', t => { S(t, .3); P(86, t + .02, .35, .15); }]],
    scoreDown: [
      ['Sad trombone', t => { [58, 57, 56].forEach((n, i) => T('sawtooth', N(n), N(n), t + i * .3, .3, .1, .03)); T('sawtooth', N(55), N(51), t + .9, .8, .1, .03); }],
      ['Record scratch', t => { Z(t, .28, .3, 3000, 800, 1.5); T('sawtooth', 800, 200, t, .28, .1, .01); }],
      ['Uh-oh', t => { T('square', 160, 160, t, .12, .14); T('square', 120, 120, t + .15, .28, .14); }]],
    timerEnd: [
      ['Air horn', t => { horn(t, .5, .1); horn(t + .55, .5, .1); horn(t + 1.1, 1.1, .11); }],
      ['Boxing bell', t => [0, .45, .9].forEach(o => bell(t + o, 900, .2))],
      ['Siren drop', t => { T('sawtooth', 300, 1500, t, .8, .1, .5); K(t + .85, .6); Z(t + .85, .8, .3, 2500, 120, .7, 'lowpass'); T('sine', 100, 28, t + .85, 1.2, .55, .005); }]],
    timerTick: [
      ['Hi-hat', t => H(t, .14)],
      ['Heartbeat', t => { K(t, .3); K(t + .13, .2); }],
      ['Wood block', t => { T('triangle', 1800, 1200, t, .06, .22, .002); T('sine', 900, 600, t, .08, .15, .002); }]],
    pageChange: [
      ['Whoosh hit', t => { Z(t, .35, .24, 200, 5000, 1.2); K(t + .33, .4); }],
      ['Rewind', t => { Z(t, .3, .18, 600, 6000, 1.5); T('sawtooth', 200, 2200, t, .3, .07, .02); }],
      ['Laser zap', t => T('sawtooth', 2500, 200, t, .25, .12, .005)]],
    lowerIn: [
      ['Whoosh pop', t => { Z(t, .22, .2, 800, 5000, 1.2); P(88, t + .2, .25, .18); }],
      ['Clap snap', t => S(t, .3)],
      ['Bass bump', t => { T('sine', 120, 50, t, .3, .4, .005); T('square', N(76), N(76), t + .1, .1, .08, .005); }]],
    followFill: [
      ['Bass swell', t => { T('sine', 60, 120, t, .9, .3, .5); Z(t, .9, .12, 300, 3000, 1); }],
      ['Clap roll', t => { for (let i = 0; i < 6; i++) S(t + i * .12, .1 + i * .03); }],
      ['Power chord', t => { T('sawtooth', 150, 600, t, .5, .06, .4); [52, 59, 64].forEach(n => T('sawtooth', N(n), N(n), t + .5, .6, .1, .01)); }]],
    goalWin: [
      ['Stadium roar', (t, L) => {
        Z(t, Math.min(L - 1, 5), .22, 500, 1500, .8); horn(t + 1.1, .4, .12); horn(t + 1.6, .4, .12); horn(t + 2.1, 1.4, .13);
        for (let i = 0; i < 12; i++) { K(t + 1.2 + i * .25, .35); if (i % 2) S(t + 1.2 + i * .25, .18); H(t + 1.325 + i * .25, .1); }
        [60, 64, 67, 72].forEach(n => T('sawtooth', N(n), N(n), t + 1.15, 3, .07, .02));
      }],
      ['Drop party', (t, L) => {
        for (let o = 0, g = .22; o < 1.05; o += g, g *= .88) S(t + o, .12 + o * .2);
        Z(t, 1.1, .26, 200, 7000, 1.3); T('sine', 180, 32, t + 1.1, 1.6, .6, .005); K(t + 1.1, .5);
        W(t + 1.2, 3, 55, .25, 4); for (let i = 0; i < 16; i++) H(t + 1.2 + i * .25, .1);
      }],
      ['Arcade jackpot', (t, L) => {
        for (let i = 0; i < 22; i++) { const n = 76 + i * .9; T('square', N(n), N(n), t + .6 + i * .12, .08, .06); }
        T('sine', 90, 30, t + 3.3, 1, .5, .005); [72, 76, 79, 84].forEach(n => T('triangle', N(n), N(n), t + 3.3, 2.5, .13, .02));
        bell(t + 3.3, 1200, .18);
      }]],
    raidIn: [
      ['Air horn raid', t => { horn(t, .6, .11); horn(t + .35, .9, .12); K(t + .35, .5); }],
      ['War drums', t => { [0, .25, .5, .62, .75].forEach(o => T('sine', 110, 45, t + o, .3, .5, .004)); Z(t, .8, .15, 400, 100, 1, 'lowpass'); S(t + .35, .2); }],
      ['Hype charge', t => { for (let o = 0, g = .2; o < .35; o += g, g *= .8) S(t + o, .15); Z(t, .4, .2, 300, 6000, 1.2); horn(t + .35, .5, .1); [52, 59, 64].forEach(n => T('sawtooth', N(n), N(n), t + .35, .8, .09, .01)); K(t + .35, .5); }]]
  };
  Object.keys(X).forEach(id => D[id][2].push(...X[id]));
  /* 15 very short, satisfying sounds for a new follower. Each lands at the moment the +1 appears (just under 1 second in), so they sync with the animation. */
  const SHORT = [
    ['Pop', t => { T('sine', 700, 170, t + .95, .09, .4, .002); }],
    ['Bubble pop', t => { T('sine', 300, 950, t + .95, .08, .3, .002); }],
    ['Cork pop', t => { T('sine', 520, 110, t + .95, .13, .45, .002); }],
    ['Tiny blip', t => { P(96, t + .95, .09, .24, .002); }],
    ['Coin ping', t => { T('square', N(88), N(88), t + .95, .25, .07, .002); }],
    ['Water drop', t => { T('sine', 1300, 480, t + .95, .1, .3, .002); }],
    ['Click', t => { H(t + .95, .3); }],
    ['Glass tick', t => { P(103, t + .95, .07, .2, .001); }],
    ['Soft ding', t => { P(91, t + .95, .5, .22, .003); }],
    ['Rubber boing', t => { T('sine', 200, 520, t + .95, .18, .3, .004); }],
    ['Snap', t => { Z(t + .95, .03, .4, 5200, 2600, 1.5, 'highpass'); }],
    ['High pop', t => { T('sine', 1100, 300, t + .95, .06, .35, .002); }],
    ['Marimba tap', t => { T('triangle', N(79), N(79), t + .95, .25, .3, .002); }],
    ['Laser blip', t => { T('square', 1700, 420, t + .95, .1, .07, .002); }],
    ['Soft thump', t => { T('sine', 130, 48, t + .95, .2, .5, .003); }]
  ];
  /* The follower goal goes up. One setting for both looks of the goal (the bar and the counter at the top). It lands exactly when it is asked to. */
  D.goalUp = ['Follower goal goes up (bar and top counter)', 'Followers', SHORT.map(([n, f]) => [n, (t, k) => f(t - .95, k)])];
  D.goalUp[2].push(['Glass chime (recorded)', rec('follow', .8, 1, (t, k) => { brightChime(.34)(t); T('sine', 180, 60, t, .16, .3, .003); if (k > .3) P(98, t + .22, .5, .1); })]);
  /* The big moments. Times match the animations: goal reached lands 1.1s in, a raid .35s in. */
  D.goalWin[2].push(['Big win (recorded)', mix([['goal-hit', 1.1, 1], ['goal-rise', 0, .7], ['confetti', 1.14, .6], ['goal-fanfare', 1.2, .8], ['goal-crowd', 1.35, .5]], (t, L) => {
    Z(t, 1.08, .22, 240, 5200, 1.1); T('sine', 90, 240, t, 1.05, .16, .9);
    K(t + 1.1, .7); T('sine', 92, 30, t + 1.1, 1.1, .55, .004); Z(t + 1.1, .35, .3, 5200, 700, .7); Z(t + 1.12, .8, .1, 7000, 3000, .8, 'highpass');
    [[1.2, [67, 71, 74]], [1.42, [67, 71, 74]], [1.64, [69, 72, 76]], [1.98, [71, 74, 79, 83]]].forEach(([o, ns], q) => ns.forEach(n => { T('triangle', N(n), N(n), t + o, q === 3 ? 2.6 : .3, .13, .012); T('sawtooth', N(n - 12), N(n - 12), t + o, q === 3 ? 2.2 : .26, .03, .02); }));
    [95, 98, 103].forEach((n, q) => P(n, t + 2 + q * .09, 1.3, .07));
  })]);
  D.raidIn[2].push(['War horn and drums (recorded)', mix([['raid-horn', .3, .9], ['goal-hit', .35, .8], ['raid-hit', .55, .6]], t => {
    K(t + .35, .7); T('sine', 95, 32, t + .35, .9, .5, .004); [.62, .8].forEach(o => K(t + o, .4));
    [46, 53, 58].forEach((n, q) => { T('sawtooth', N(n) * .985, N(n), t + .34, 1.9, .07 - q * .015, .09); T('triangle', N(n), N(n), t + .34, 2.1, .13 - q * .02, .07); });
  })]);
  D.timerEnd[2].push(['Ring bell (recorded)', rec('timer-bell', .8, 1, t => [0, .3, .6].forEach((o, q) => { bell(t + o, 1046, .16); bell(t + o, 1318, q === 2 ? .1 : .05); Z(t + o, .03, .12, 5000, 3000, 1); }))]);
  Object.assign(D, {
    gameStart: ['New word appears', 'Word game', [
      ['Ping', t => { P(84, t, .3, .2); P(91, t + .1, .4, .18); }],
      ['Scan sweep', t => { Z(t, .35, .18, 500, 4000, 1.2); T('sine', 600, 1200, t, .3, .1); }],
      ['Drum hit', t => { K(t, .4); S(t + .12, .2); }]]],
    gameLetter: ['Letter revealed', 'Word game', [
      ['Blip', t => T('square', 900, 1400, t, .08, .1)],
      ['Tick up', t => P(79, t, .2, .18)],
      ['Soft pluck', t => T('triangle', N(72), N(72), t, .25, .2)]]],
    gameWin: ['Someone got the word', 'Word game', [
      ['Fanfare', t => { [60, 64, 67, 72, 76].forEach((n, i) => T('triangle', N(n), N(n), t + i * .12, .5, .17)); bell(t + .6, 1000, .18); }],
      ['Crowd cheer', t => { Z(t, 1.2, .25, 600, 1800, .8); horn(t, .4, .1); K(t, .4); }],
      ['Arcade win', t => { for (let i = 0; i < 10; i++) { const n = 76 + i * 1.2; T('square', N(n), N(n), t + i * .07, .08, .07); } bell(t + .75, 1200, .18); }]]],
    banWind: ['Ban hammer wind (the fall)', 'Moderation', [
      ['Rushing wind', windRec(.5)]]],
    banHit: ['Ban hammer hits the name', 'Moderation', [
      ['Hammer bang', rec('ban-hit', .7, 1, ['jail', 1])],
      ['Heavy thud (made in code)', t => { T('sine', 140, 38, t, .55, .6, .003); Z(t, .12, .35, 1800, 300, .8, 'lowpass'); }]]],
    banStamp: ['BANNED stamp lands', 'Moderation', [
      ['Loud thud', rec('ban-stamp', 1)]]],
    jailSlam: ['Jail door slam', 'Moderation', [
      ['Recorded door clank', rec('jail', .28)]]],
    fxWin: ['Viewer fun: W', 'Viewer fun', [
      ['Bright chime', brightChime(.1)],
      ['Brass hit (recorded)', rec('win', .8, 1, brightChime(.1))]]],
    fxLose: ['Viewer fun: L', 'Viewer fun', [
      ['Sad bell', sadBell(.1)],
      ['Sad trombone (recorded)', rec('lose', .8, 1, sadBell(.1))]]]
  });
  /* ElevenLabs recordings for the everyday sounds. Until a file is there, the first sound of the list plays. */
  [['scoreUp', 'Bell (recorded)', 'score-up'], ['scoreDown', 'Marimba drop (recorded)', 'score-down'], ['pageChange', 'Whoosh (recorded)', 'whoosh'], ['lowerIn', 'Whoosh (recorded)', 'whoosh'], ['gameWin', 'Winner jingle (recorded)', 'game-win']].forEach(([id, name, file]) => { const first = D[id][2][0][1]; D[id][2].push([name, rec(file, .8, 1, (t, a) => first(t, a))]); });
  /* Evens out the volume, so changing a sound never makes it suddenly loud or quiet. Measured from the sounds themselves. */
  const TRIM = {scoreUp:[1.98,1.15,0.64,1.23,1.99,1.8,0.5],scoreDown:[1.88,4.41,1.93,1.99,2.79,1.55,0.42],timerEnd:[1.7,2.82,2.37,2.07,0.78,0.95,0.35],timerTick:[5,5,3.01,5,0.5,4.28],pageChange:[5,2.04,1.06,0.59,5,5,1.54],lowerIn:[4.13,1.12,4.37,1.24,3.84,1.54,1.54],followFill:[0.82,1.0,0.63,0.59,1.55,1.52],goalWin:[0.47,0.8,0.43,0.89,0.58,0.92,0.76],raidIn:[1.36,0.94,1.41,1.94,1.18,3.01,0.44],goalUp:[5,5,4.84,5,5,5,5,5,1.4,4.57,5,5,3.95,5,3.0,0.69],gameStart:[0.86,3.47,1.14],gameLetter:[5,3.76,3.6],gameWin:[0.95,2.85,1.14,0.5],fxWin:[2.13,1.29],fxLose:[2.22,0.36]};
  const VARY = { scoreUp:1, scoreDown:1, goalUp:1, pageChange:1, lowerIn:1, gameLetter:1 };   // sounds heard often shift a hair each time, so they never drone
  const fire = (id, v, a, t) => { const e = D[id][2][v - 1], g = c.createGain(); g.gain.value = (TRIM[id] || [])[v - 1] || 1; g.connect(D[id][1] === 'Moderation' ? out : syn); bus = g; pv = VARY[id] ? 1 + (Math.random() - .5) * .05 : 1; e[1](t, a || 0); bus = syn; pv = 1; };
  /* an added sound: 'u:' and its id */
  const ownBuf = {}; const loadOwn = f => ownBuf[f] || (ownBuf[f] = Promise.resolve(fetchOwn(f)).then(o => o ? c.decodeAudioData(o.b.slice(0)) : null).catch(() => null).then(b => { if (!b) delete ownBuf[f]; return b; }));
  const playOwn = (v, vol, at) => {
    const m = (own() || {})[v.slice(2)]; if (!m || !m.f || !fetchOwn || !vol || !ctx()) return; out.gain.value = muted ? 0 : vol; const t = c.currentTime + .03 + (at || 0);
    loadOwn(m.f).then(b => { if (!b) return; const s = c.createBufferSource(), g = c.createGain(), o = { s, g }; s.buffer = b; g.gain.value = Math.max(0, Math.min(6, (+m.g || 1) * (m.v == null ? 100 : +m.v) / 100)); s.connect(g); g.connect(out); mine.add(o); s.onended = () => mine.delete(o); s.start(Math.max(t, c.currentTime)); });
  };
  const hushMine = () => mine.forEach(o => { mine.delete(o); try { o.g.gain.setTargetAtTime(0, c.currentTime, .03); o.s.stop(c.currentTime + .2); } catch (e) {} });
  const play = (id, v, a, vol, at) => {   // at = seconds from now
    if (typeof v === 'string') return playOwn(v, vol, at);
    const e = D[id]; if (!e || !v || !e[2][v - 1] || !vol || !ctx()) return;
    out.gain.value = muted ? 0 : vol; fire(id, v, a, c.currentTime + .03 + (at || 0));
  };
  const DEF = { timerTick:0, followFill:0, goalUp:16, goalWin:7, raidIn:7, timerEnd:7, scoreUp:7, scoreDown:7, pageChange:7, lowerIn:7, gameWin:4, fxWin:2, fxLose:2 }, dv = id => id in DEF ? DEF[id] : 1;
  /* which sound a board uses for something. Boards that only ever set the old "New follower pop-up" sound keep that choice. */
  const pick = (s, id) => { const v = s['s_' + id]; if (typeof v === 'string' && v.startsWith('u:')) { const m = (s.snds || {})[v.slice(2)]; return m && m.f ? v : dv(id); } if (v != null) return +v; const o = s.s_followPop; if (id === 'goalUp' && o != null) return +o === 0 ? 0 : +o > 6 ? +o - 6 : dv(id); return dv(id); };
  const files = s => Object.keys(D).filter(id => id.startsWith('ban') ? s.banOn : id.startsWith('jail') ? s.jailOn : true).flatMap(id => { const o = D[id][2][pick(s, id) - 1]; return o && o[1].files || []; });
  return { D, play, dv, pick, hushMine, mine:() => mine.size, setOwn:(list, get) => { own = list; fetchOwn = get; },
    mute(v) { muted = v; if (out) out.gain.value = v ? 0 : out.gain.value || .6; },
    /* get the chosen recordings ready, so the first one plays on time */
    ready(s) { const f = files(s).filter(n => !(n in bufs)); if (!f.length || !ctx()) return; f.forEach(get); },
    /* pick up a sound file that was replaced on the website, without reloading the page */
    async fresh() { for (const n of Object.keys(bufs)) try { const r = await fetch('sounds/' + n + '.mp3', { method:'HEAD', cache:'no-store' }), tag = r.ok ? r.headers.get('etag') || r.headers.get('last-modified') : null; if (r.status !== 404 && !r.ok) continue; if (tag !== tags[n]) { delete bufs[n]; await fetch('sounds/' + n + '.mp3', { cache:'reload' }).catch(() => 0); if (ctx()) get(n); } } catch (e) {} },
    /* for testing: draw one sound into memory */
    async sample(id, v, a, sec, vol) { const was = [c, out, syn, bus, live]; c = new OfflineAudioContext(2, 48000 * sec, 48000); live = false; wire(); out.gain.value = vol || 1; const k = c; fire(id, v, a, .02); await new Promise(r => setTimeout(r, 400)); const b = await k.startRendering(); [c, out, syn, bus, live] = was; return b; },
    TRIM };
})();
