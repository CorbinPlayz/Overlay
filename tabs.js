/* Changing tabs in the control panel.
   One system for every tab: the old page fades back while the new one slides in from the side its tab is on, and the highlight glides to the new tab.
   On top of that each tab has one small touch of its own (HOW). Rules for those: nothing covers the page, words are never squeezed,
   everything is done in about a third of a second, the page can be clicked from the first moment, and changing tabs again drops
   whatever was still moving. Calm mode, Effects off and reduced motion turn it all off. */
const Tabs = (() => {
  const OUT = 'cubic-bezier(.22,1,.36,1)', SOFT = 'cubic-bezier(.3,1.3,.5,1)', P = 'perspective(1200px) ', IN = 280;
  let run = [], undo = [], from = null;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('calm') || document.body.classList.contains('nofx') || document.hidden;
  const go = (el, frames, dur, delay, ease) => { const a = el.animate(frames, { duration:dur, delay:delay || 0, easing:ease || OUT, fill:'backwards' }); run.push(a); return a; };
  const stop = () => { run.forEach(a => a.cancel()); run = []; undo.forEach(f => f()); undo = []; };
  const box = () => document.getElementById('content');

  /* How a box arrives: x, y = where it comes from, more = extra turn or size. It fades in a little faster than it moves. */
  const come = (p, x, y, more, delay, ease, dur) => { go(p, [{ transform:P + 'translate(' + x + 'px,' + y + 'px)' + (more || '') }, { transform:P + 'translate(0,0)' + (more || '').replace(/\(.*?\)/g, m => /scale/.test(more) ? '(1)' : '(0)') }], dur || IN, delay, ease); go(p, [{ opacity:0 }, { opacity:1 }], 150, delay + 45, 'ease-out'); };
  /* boxes follow each other closely, and the gaps shrink, so it reads as one move and not a queue */
  const beat = i => [0, 28, 48, 62, 70][Math.min(i, 4)];
  const side = p => { const r = p.getBoundingClientRect(); return r.width > innerWidth * .62 ? 0 : r.left + r.width / 2 < innerWidth / 2 ? -1 : 1; };
  const hinge = (p, o) => { p.style.transformOrigin = o; undo.push(() => { p.style.transformOrigin = ''; }); };

  /* d = 1 when the new tab is to the right of the old one, -1 when it is to the left */
  const HOW = {
    live(ps, d) { ps.forEach((p, i) => come(p, d * 26, 0, '', beat(i))); const w = document.querySelector('#stk .stk-w'); if (w) go(w, [{ rotate:'y ' + d * -20 + 'deg' }, { rotate:'y 0deg' }], 340); },   // the rack turns to face you
    score(ps) { ps.forEach((p, i) => { const s = side(p); come(p, s * 34, s ? 0 : 14, '', beat(i >> 1)); }); },                        // the two teams meet
    screens(ps) { ps.forEach((p, i) => { const s = side(p); come(p, s * -26, s ? 0 : 14, '', beat(i >> 1)); }); },                    // opens from the middle, like curtains
    pics(ps) { ps.forEach((p, i) => come(p, 0, 22, '', beat(i))); },
    goal(ps, d) { ps.forEach((p, i) => come(p, -30, 0, '', beat(i))); },                                                             // fills from left to right
    raid(ps) { ps.forEach((p, i) => come(p, 46, 0, '', beat(i))); },                                                                 // charges in
    fight(ps) { ps.forEach((p, i) => come(p, 0, 0, ' scale(1.035)', beat(i) / 2, OUT, 230)); },                                      // lands with weight
    clips(ps, d) { ps.forEach(p => come(p, d * 44, 0, '', 0, OUT, 300)); },                                                          // the whole strip moves on one frame
    game(ps) { ps.forEach((p, i) => { hinge(p, '50% 0'); come(p, 0, 6, ' rotateX(-16deg)', beat(i)); }); },                          // tiles tip into place
    poll(ps) { ps.forEach((p, i) => come(p, 0, 22 + Math.min(i, 3) * 10, '', beat(i))); },                                           // bars rise, each a little further
    cloud(ps) { ps.forEach((p, i) => come(p, side(p) * -16, 0, ' scale(.965)', beat(i))); },                                         // drifts out from the middle
    fun(ps) { ps.forEach((p, i) => come(p, 0, 12, ' scale(.96)', beat(i), SOFT, 320)); },                                            // one small bounce
    move(ps) { ps.forEach(p => come(p, 0, 0, ' scale(.975)', 0)); },                                                                 // the picture comes closer
    night(ps) { ps.forEach((p, i) => come(p, 0, -14, ' scale(1.02)', beat(i))); },                                                   // settles down for the night
    mod(ps) { ps.forEach((p, i) => come(p, 0, -24, '', beat(i) / 2, OUT, 250)); },                                                   // drops shut like a gate
    style(ps, d) { ps.forEach((p, i) => come(p, d * 30, 10, '', beat(i))); },                                                        // a brush stroke, on a slant
    sound(ps) { ps.forEach((p, i) => come(p, 0, i % 2 ? -16 : 18, '', beat(i))); },                                                  // up and down, like sliders
    guide(ps) { ps.forEach((p, i) => { hinge(p, '0 50%'); come(p, 0, 0, ' rotateY(-13deg)', beat(i)); }); },                         // a page settles
    req(ps) { ps.forEach((p, i) => come(p, 0, -8, ' rotate(' + (i % 2 ? -1.1 : 1.1) + 'deg)', beat(i))); },                          // notes straighten up
    ov(ps) { ps.forEach((p, i) => come(p, 0, 0, ' scale(.97)', beat(i) / 2)); },
    ac(ps, d) { ps.forEach((p, i) => come(p, d * 26, 0, '', beat(i))); }, bd(ps, d) { ps.forEach((p, i) => come(p, d * 26, 0, '', beat(i))); },
    bt(ps, d) { ps.forEach((p, i) => come(p, d * 26, 0, '', beat(i))); }, bc(ps, d) { ps.forEach((p, i) => come(p, d * 26, 0, '', beat(i))); }
  };

  /* The highlight: a shape inside the chosen button. It starts where the last one was and glides over. */
  const PILLS = [['#nav', '.navbtn.on'], ['#subnav', 'button.on'], ['#admSeg', 'button.on']];
  const at = s => { const b = document.querySelector(s[0] + ' ' + s[1]), r = b && b.getBoundingClientRect(); return r && r.width ? r : null; };
  function pills(was, moved) { PILLS.forEach((s, k) => {
    const b = document.querySelector(s[0] + ' ' + s[1]), a = was && was[k], r = b && at(s); if (!b) return;
    document.querySelectorAll(s[0] + ' .pill').forEach(e => { if (e.parentNode !== b) e.remove(); });
    let e = b.querySelector('.pill'); if (!e) { e = document.createElement('i'); e.className = 'pill'; e.setAttribute('aria-hidden', 'true'); b.prepend(e); }
    if (!a || !r || Math.abs(a.left - r.left) < 1 || Math.abs(a.top - r.top) > 8 || (moved && k)) return;   // same place, or a different row or list: nothing to glide from
    go(e, [{ left:a.left - r.left + 'px', right:r.right - a.right + 'px' }, { left:'0px', right:'0px' }], 260);
  }); }

  /* Keep the old page where it was, on its own layer, while it fades back. It can not be clicked or read out any more. */
  const KEEP = ['display', 'columnCount', 'columnGap', 'gridTemplateColumns', 'gap', 'alignItems', 'flexDirection'];
  function hold(el) {
    const r = el.getBoundingClientRect(), g = getComputedStyle(el), css = KEEP.map(k => [k, g[k]]), old = el.getAttribute('style');
    from = { el, r, pills:PILLS.map(at), h:box().getBoundingClientRect() };
    css.forEach(([k, v]) => { el.style[k] = v; });   // set before the page loses its place, so nothing on it starts over
    Object.assign(el.style, { position:'absolute', width:r.width + 'px', height:r.height + 'px', margin:'0', zIndex:'0', pointerEvents:'none', animation:'none' }); el.inert = true;
    let done; from.put = () => { if (done) return; done = 1; if (old == null) el.removeAttribute('style'); else el.setAttribute('style', old); el.inert = false; }; undo.push(from.put);
  }
  function leave(f, pane, d) {
    const el = f.el, c = box().getBoundingClientRect(), o = (el.offsetParent || box()).getBoundingClientRect();
    el.style.left = f.r.left - o.left + 'px'; el.style.top = f.r.top - o.top + 'px';
    go(el, [{ opacity:1, transform:'none' }, { opacity:0, transform:'translateX(' + d * -14 + 'px)' }], 90, 0, 'ease-out').finished.then(f.put, () => 0);
    /* the sheet behind it grows or shrinks to the new height instead of jumping */
    const a = f.h, gap = Math.round(Math.min(a.bottom, innerHeight + 30) - Math.min(c.bottom, innerHeight + 30));
    if (gap > 2) { const b = document.createElement('b'); b.id = 'tabFx'; b.setAttribute('aria-hidden', 'true'); b.style.height = gap + 20 + 'px'; box().prepend(b); undo.push(() => b.remove()); go(b, [{ transform:'none' }, { transform:'translateY(' + -gap + 'px)' }], 240); }
    else if (gap < -2) { const rest = Math.max(0, c.bottom - innerHeight - 30); go(box(), [{ clipPath:'inset(0 0 ' + (rest - gap) + 'px 0 round 14px)' }, { clipPath:'inset(0 0 ' + rest + 'px 0 round 14px)' }], 240); }
  }

  /* the little picture on the main tab answers the click */
  const ICON = { live:[{ transform:'scale(.8)' }, { transform:'scale(1.14)', offset:.5 }, { transform:'none' }], score:[{ transform:'scaleX(.6)' }, { transform:'none' }], goal:[{ transform:'rotate(-90deg)' }, { transform:'none' }], game:[{ transform:'rotate(-14deg)' }, { transform:'rotate(7deg)', offset:.5 }, { transform:'none' }],
    mod:[{ transform:'translateY(-5px)' }, { transform:'none' }], style:[{ transform:'rotate(-40deg)' }, { transform:'none' }], guide:[{ transform:'perspective(80px) rotateY(-80deg)' }, { transform:'none' }], admin:[{ transform:'scale(1.25)' }, { transform:'none' }] };
  return { HOW, stop, pills,
    /* call before the pages are swapped */
    before(el) { stop(); from = null; if (el && !still()) hold(el); },
    play(name, pane, group, dir) {
      const f = from, d = dir || 1; from = null; if (still() || !pane || !HOW[name]) { stop(); return pills(); }
      pills(f && f.pills, !!group); pane.querySelectorAll('.pop').forEach(e => e.classList.remove('pop'));   // a score only pops when it changes
      pane.classList.add('own'); const ps = [...pane.querySelectorAll('.panel')].filter(p => { const r = p.getBoundingClientRect(); return !p.parentElement.closest('.panel') && r.width && r.top < innerHeight + 40; }).slice(0, 12);   // only what can be seen
      const list = ps.length ? ps : [pane]; HOW[name](list, d); if (f) leave(f, pane, d);
      const ic = group && ICON[group] && document.querySelector('.navbtn.on svg'); if (ic) go(ic, ICON[group], 300, 0);
      const mine = run; Promise.allSettled(mine.map(a => a.finished)).then(() => { if (run === mine) stop(); });
    } };
})();
