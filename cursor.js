/* The control panel's own mouse pointer. It is a real system cursor (the picture is swapped, nothing follows the mouse around), so it is exactly as fast as the normal one.
   It changes shape for what is under it, and only animates at the moment something changes. */
const Cursor = (() => {
  const INK = '#f6f1e4', EDGE = '#0b2026', DIM = '#a8c4c4', K = {};
  const wrap = (body, x, y, back, tf) => ({ x, y, back, uri:'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="' + (tf || '') + '">' + body + '</g></svg>') });
  /* every shape is drawn twice: a dark edge first, then the light shape on top, so it reads on any background */
  const both = (d, col) => '<g fill="' + EDGE + '" stroke="' + EDGE + '" stroke-width="3.4" stroke-linejoin="round">' + d + '</g><g fill="' + (col || INK) + '">' + d + '</g>';
  const bar = (x, y, w, h, r, rot) => '<rect x="' + x + '" y="' + y.toFixed(2) + '" width="' + w + '" height="' + Math.max(1, h).toFixed(2) + '" rx="' + r + '"' + (rot ? ' transform="rotate(' + rot + ')"' : '') + '/>';
  const line = d => '<path d="' + d + '" stroke="' + EDGE + '" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".65"/>';
  const arrow = (dx, col) => wrap(both('<path d="M6 4V24.6L11.3 19.9 14.9 27.8 19 25.9 15.4 18.2 22.6 17.6Z"/>', col), 6, 4, 'default', 'translate(' + dx + ' 0)');
  // pointing hand: f = how far the finger is out, p = how far the whole hand is pushed in
  const point = (f, p, rot) => { const t = 3 + (1 - f) * 9 + p * 2.5, y = p * 1.8; return wrap(both(bar(10.5, t, 5.2, 18 - t + 3, 2.6) + bar(15.2, 11.4 + y, 4.8, 9, 2.3) + bar(19.4, 12.2 + y, 4.6, 9, 2.2) + bar(23.3, 13.6 + y, 4, 8, 2) + bar(5, 15.6 + y, 4.8, 9.6, 2.3, '-34 7 20') + '<path d="M10.5 ' + (15 + y) + 'H27.3V' + (21 + y) + 'Q27.3 ' + (29.4 + y * .3) + ' 19.4 ' + (29.4 + y * .3) + ' 13.4 ' + (29.4 + y * .3) + ' 10.5 ' + (24 + y) + 'Z"/>') + line('M15.5 ' + (16 + y) + 'v3.4M19.7 ' + (16.6 + y) + 'v3.2M23.5 ' + (17.4 + y) + 'v2.8'), 13, 4, 'pointer', 'rotate(' + (rot || 0) + ' 15 26)'); };
  // open hand: c = 0 spread open, 1 closed around something
  const hand = (c, back) => { const u = 9.5 * c; return wrap(both(bar(8.2, 6.5 + u * .8, 4.4, 14, 2.2, (-9 * (1 - c)) + ' 10 20') + bar(12.6, 3.6 + u, 4.5, 16, 2.2) + bar(17.1, 4 + u, 4.5, 16, 2.2) + bar(21.5, 6.6 + u * .75, 4.2, 14, 2.1, (8 * (1 - c)) + ' 23 20') + bar(3.6 + c * 4, 14 + c * 2, 4.8, 10.5, 2.4, (-38 + c * 26) + ' 7 20') + '<path d="M8.2 14.5H25.7V21Q25.7 29.4 17.4 29.4 11.4 29.4 8.2 23Z"/>') + (c > .5 ? line('M12.6 15v3.6M17.1 14.8v3.8M21.5 15v3.6') : line('M12.7 15.6v2.4M17.2 15.4v2.6M21.6 15.6v2.4')), 16, 17, back); };
  const beam = k => { const h = 10.5 * k; return wrap(both('<path d="M14.8 ' + (16 - h) + 'h2.4v' + 2 * h + 'h-2.4Z"/><path d="M11 ' + (16 - h - 1.4) + 'h10v2.4h-10ZM11 ' + (16 + h - 1) + 'h10v2.4h-10Z"/>'), 16, 16, 'text'); };
  const stretch = (k, rot, back) => { const e = 3 + (1 - k) * 6; return wrap(both('<path d="M' + e + ' 16L' + (e + 7) + ' 9.6V14.4H' + (25 - e) + 'V9.6L' + (32 - e) + ' 16 ' + (25 - e) + ' 22.4V17.6H' + (e + 7) + 'V22.4Z"/>'), 16, 16, back, 'rotate(' + rot + ' 16 16)'); };
  const kinds = { point:{ go:[[.15, 0, -13], [.6, 0, -8], [1.16, 0, 3], [1.06, 0, 1], [1, 0, 0]].map(a => point(...a)), down:[point(.86, .7, 0), point(.74, 1, 0)], up:[point(.95, .3, 0), point(1.12, 0, 0), point(1, 0, 0)] },
    grab:{ go:[.7, .3, -.12, 0].map(c => hand(Math.max(0, c), 'grab')), down:[.5, .9, 1].map(c => hand(c, 'grabbing')), up:[.6, .2, 0].map(c => hand(c, 'grab')) },
    text:{ go:[.35, .7, 1.1, 1].map(beam) }, no:{ go:[-3, 3, -2.2, 1.6, 0].map(d => arrow(d, DIM)).map(f => ({ ...f, back:'not-allowed' })) } };
  [['nwse-resize', 45], ['nesw-resize', -45], ['ew-resize', 0], ['ns-resize', 90]].forEach(([n, r]) => kinds[n] = { go:[.3, .75, 1.12, 1].map(k => stretch(k, r, n)), down:[stretch(.8, r, n)], up:[stretch(1, r, n)] });
  const MAP = { pointer:'point', text:'text', grab:'grab', grabbing:'grab', 'not-allowed':'no' }, css = f => 'url("' + f.uri + '") ' + f.x + ' ' + f.y + ',' + f.back, base = arrow(0);
  let on = false, el = null, kind = '', timer = 0, warm = null, held = false;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('calm') || document.body.classList.contains('nofx');
  const show = f => el && el.style.setProperty('cursor', css(f), 'important');
  function run(frames) { clearTimeout(timer); if (!frames || !el) return; if (calm()) return show(frames[frames.length - 1]); let i = 0; const step = () => { show(frames[i++]); if (i < frames.length) timer = setTimeout(step, 30); }; step(); }
  function leave() { clearTimeout(timer); if (el) el.style.removeProperty('cursor'); el = null; kind = ''; }
  const natural = t => { const d = t.disabled || (t.closest && t.closest('button:disabled, input:disabled, select:disabled')); if (d) return 'not-allowed'; const c = getComputedStyle(t).cursor; return (c === 'default' || c === 'auto') && t.matches('select, input[type=range], input[type=color], input[type=checkbox], label') ? 'pointer' : c === 'auto' && t.matches('input, textarea') ? 'text' : c; };
  function over(e) {
    if (e.pointerType !== 'mouse' || held) return; let t = e.target; if (!t || t.nodeType !== 1) return;
    const c = natural(t); if (c.startsWith('url(')) { if (!(el && el.contains(t))) leave(); return; }   // still inside the same thing, or back on plain page
    const k = MAP[c] || (kinds[c] ? c : ''); if (!k) return leave();
    while (t.parentElement && t.parentElement !== document.body && natural(t.parentElement) === c) t = t.parentElement;
    if (t === el && k === kind) return; const same = k === kind && el; leave(); el = t; kind = k; const go = kinds[k].go; same ? show(go[go.length - 1]) : run(go);   // moving along a row of buttons does not replay it
  }
  const down = e => { if (e.pointerType === 'mouse' && e.button === 0 && el) { held = true; run(kinds[kind].down); } }, up = e => { if (e.pointerType !== 'mouse' || !held) return; held = false; run(kinds[kind] && kinds[kind].up); const t = document.elementFromPoint(e.clientX, e.clientY); if (t && !(el && el.contains(t))) over({ pointerType:'mouse', target:t }); };
  return { kinds, base, set(v) {
    v = !!v && matchMedia('(hover: hover) and (pointer: fine)').matches; if (v === on) return; on = v; const f = v ? 'addEventListener' : 'removeEventListener', o = { capture:true, passive:true };
    if (v && !warm) warm = [base, ...Object.values(kinds).flatMap(k => Object.values(k).flat())].map(x => { const i = new Image(); i.src = x.uri; return i; });   // decoded ahead of time, so the first change does not blink
    document.documentElement.style.cursor = v ? css(base) : ''; if (!v) { held = false; leave(); }
    document[f]('pointerover', over, o); document[f]('pointerdown', down, o); document[f]('pointerup', up, o); document[f]('pointercancel', up, o);
  } };
})();
