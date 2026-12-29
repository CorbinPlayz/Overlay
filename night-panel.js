/* The Overnight page of the control panel. */
(() => {
  const now = () => Date.now() + off, all = q => [...document.querySelectorAll(q)], MIN = 6e4; let drawn = false, dark = false;
  const row = $('bsList');
  NIGHT_TIERS.forEach(t => {
    const e = document.createElement('div'); e.className = 'bsT'; e.innerHTML = '<div class="bsH"><b></b><span></span></div><div class="bsS"></div>';
    e.querySelector('b').textContent = t.n === 14 ? '1,000+ bits' : t.n === 13 ? '100 to 999 bits' : t.from + '+ bits'; e.querySelector('span').textContent = t.name;
    t.files.forEach(([f, name]) => {
      const s = document.createElement('div'); s.className = 'bsF'; s.dataset.f = f; s.innerHTML = '<button type="button" class="sm bsPlay"></button><button type="button" class="sm bsUse" data-snd="toggle"></button>';
      const [p, u] = s.children; p.textContent = name; p.title = 'Hear it here, not on stream'; p.setAttribute('aria-label', 'Hear ' + name); u.textContent = 'On'; u.setAttribute('aria-label', 'Use ' + name);
      p.onclick = async () => { Night.settings(Object.assign({}, state, { sMute:false })); if (!await Night.hear(f, t.n)) toast('This sound file is not added yet.', 'err'); };
      e.querySelector('.bsS').append(s);
    });
    row.append(e);
  });
  /* save() writes top-level keys, so the on/off list is sent as one whole object */
  all('.bsUse').forEach(u => { const f = u.parentNode.dataset.f; u.onclick = () => { const o = Object.assign({}, state.bsOff); if (o[f]) delete o[f]; else o[f] = true; save({ bsOff:Object.keys(o).length ? o : null }); sync(); }; });
  let checked = false;
  function check() { if (checked) return; checked = true; let miss = 0, left = 0; NIGHT_TIERS.forEach(t => t.files.forEach(([f]) => { left++; Night.file(f).then(a => { const e = row.querySelector('[data-f="' + f + '"]'); e.classList.toggle('miss', !a); if (!a) { miss++; e.querySelector('.bsPlay').title = 'This sound file is not added yet'; } if (!--left) $('bsMiss').textContent = miss ? miss + ' sound files are not added yet. They are crossed out, and their level uses its other sounds.' : ''; }); })); }

  const val = (id, v) => { if (document.activeElement !== $(id)) $(id).value = v; };
  function sync() {
    if (!$('bsList')) return; const s = state, t = now(); Night.settings(Object.assign({}, s, { sMute:false }));
    all('.bson').forEach(b => { b.classList.toggle('on', !!s.bsOn); b.textContent = s.bsOn ? 'Bit sounds are on' : 'Turn bit sounds on'; }); $('bsSt').textContent = s.bsOn ? 'on' : 'off'; $('bsTopB').classList.toggle('on', !s.bsNoTop);
    val('bsVol', s.bsVol == null ? 80 : s.bsVol); $('bsVolV').textContent = $('bsVol').value + '%'; val('bsGap', String(s.bsGap == null ? 3 : s.bsGap)); val('boStop', String(s.boStop || 0));
    $('bsWarn').textContent = !s.gChan ? 'Type your Twitch name on the Live tab first, or bits can not be seen.' : s.sMute && s.bsOn ? 'The stream sound is muted, so bit sounds are silent too.' : '';
    all('.bsF').forEach(e => { const on = !(s.bsOff && s.bsOff[e.dataset.f]), u = e.querySelector('.bsUse'); e.classList.toggle('no', !on); u.classList.toggle('on', on); u.textContent = on ? 'On' : 'Off'; u.setAttribute('aria-pressed', on); });
    if (!drawn || s.ctLabel !== drawn) { val('ctLabel', s.ctLabel || ''); drawn = s.ctLabel || true; }
    $('ctShow').classList.toggle('on', !!s.ctOn); $('ctShow').textContent = s.ctOn ? 'Showing on stream' : 'Show on stream'; tick();
  }
  function tick() {
    if (!checked && document.querySelector('.pane[data-pane=night].show')) check();
    const s = state, t = now(), run = s.ctAt && s.ctAt > t; $('ctSt').textContent = run ? Night.left(s.ctAt - t) : 'not set'; $('ctNow').textContent = run ? 'Counting down to ' + Night.clock(s.ctAt) + ', ' + Night.words(s.ctAt - t) + ' from now.' : 'Pick a time and press Set.';
    all('.ctNeed').forEach(b => b.disabled = !run);
    dark = Night.black(s, t, dark); const wait = !dark && s.boAt && s.boAt > t, soon = wait && s.boAt - t < 5 * MIN;
    $('boSt').textContent = dark ? 'black now' : wait ? Night.clock(s.boAt) : 'off'; $('boNowT').textContent = dark ? 'The stream is black right now.' : wait ? 'Goes black at ' + Night.clock(s.boAt) + ', ' + Night.words(s.boAt - t) + ' from now.' : 'Pick a time and press Set, or black it out right now.';
    all('.boNeed').forEach(b => b.disabled = !wait); all('.boGo').forEach(b => { b.textContent = dark ? 'End the blackout' : 'Blackout now'; b.classList.toggle('danger', !dark); b.classList.toggle('pri', dark); });
    const bar = $('boBar'); bar.hidden = !(dark || soon); bar.classList.toggle('dark', dark); if (!bar.hidden) $('boBarT').textContent = dark ? 'The stream is blacked out' : 'Blackout in ' + Night.left(s.boAt - t);
    $('boBarMore').hidden = dark; $('boBarEnd').textContent = dark ? 'End the blackout' : 'Cancel it';
  }
  setInterval(() => { if (!document.hidden) tick(); }, 500);
  const at = id => { const a = Night.nextAt($(id).value, now()); if (!a) toast('Pick a time first.', 'err'); return a; };
  window.nightSync = sync;
  window.night = {
    set() { const a = at('ctTime'); if (a) { save({ ctAt:a, ctOn:true, ctLabel:$('ctLabel').value.trim().slice(0, 30) || null }); toast('Counting down to ' + Night.clock(a), 'ok'); sync(); } },
    more(k, m) { if (state[k]) { save({ [k]:Math.max(now() + MIN, state[k] + m * MIN) }); sync(); } },
    label() { save({ ctLabel:$('ctLabel').value.trim().slice(0, 30) || null }); },
    cancel() { save({ ctAt:null, ctOn:false }); sync(); },
    arm() { const a = at('boTime'); if (a) { save({ boAt:a, boNow:null }); toast('Blackout set for ' + Night.clock(a), 'ok'); sync(); } },
    disarm() { save({ boAt:null, boNow:null }); dark = false; sync(); },
    go() { if (dark) { if (confirm('End the blackout? The camera and mic go live again.')) this.disarm(); } else { save({ boNow:now() }); sync(); } },
    bar() { if (dark) this.go(); else this.disarm(); },
    show() { if (!state.boAt) return; save({ ctAt:state.boAt, ctOn:true }); toast('The stream shows a countdown to ' + Night.clock(state.boAt), 'ok'); sync(); },
    test() { save({ boTest:Date.now() }); toast('Black for 5 seconds. Watch OBS.', 'ok'); },
    tryBits() { const n = Math.floor(+$('bsTryN').value); if (!(n >= 1)) return toast('Type how many bits.', 'err'); save({ bsTry:{ at:Date.now(), bits:n } }); toast('Playing the ' + (n >= 1000 ? '1,000' : n) + ' bit sound on stream', 'ok'); }
  };
  if (ref) sync(); else tick();
})();
