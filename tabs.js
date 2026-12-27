/* Every tab and sub tab of the control panel opens in its own way, to match what is on it.
   Rules: the page is there and clickable from the first moment, everything is done in about half a second,
   changing tabs again drops whatever was still moving, and Calm mode, Effects off or reduced motion turn it all off. */
const Tabs = (() => {
  const OUT = 'cubic-bezier(.23,1,.32,1)', DROP = 'cubic-bezier(.3,1.35,.5,1)', FALL = 'cubic-bezier(.55,0,.9,.5)', P = 'perspective(1100px) ';
  let run = [], fx = null;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('calm') || document.body.classList.contains('nofx') || document.hidden;
  const go = (el, frames, dur, delay, ease) => { const a = el.animate(frames, { duration:dur, delay:delay || 0, easing:ease || OUT, fill:'backwards' }); run.push(a); return a; };
  const stop = () => { run.forEach(a => a.cancel()); run = []; if (fx) fx.remove(); fx = null; };
  /* a clear layer over the page for the drawn extras. It never catches a click. */
  function layer() { if (fx) return fx; fx = document.createElement('div'); fx.id = 'tabFx'; fx.setAttribute('aria-hidden', 'true'); document.getElementById('content').appendChild(fx); return fx; }
  const bit = (css, html) => { const e = document.createElement('b'); e.style.cssText = css; if (html) e.innerHTML = html; layer().appendChild(e); return e; };
  const NONE = { opacity:1, transform:'none' }, C = ['#7ce3c6', '#ff7d66', '#ffc940', '#8cc8ff', '#c9a2ff'];
  const each = (ps, f) => ps.forEach((p, i) => { const r = p.getBoundingClientRect(); f(p, i, r.left + r.width / 2 < innerWidth / 2 ? -1 : 1, r); });

  const HOW = {
    /* Live: the boxes are laid down like sheets, and the rack swings round to face you */
    live(ps) { each(ps, (p, i) => go(p, [{ opacity:0, transform:P + 'translateY(-26px) rotateX(24deg) scale(1.03)' }, NONE], 300, i * 28, DROP)); const w = document.querySelector('#stk .stk-w'); if (w) go(w, [{ rotate:'y -46deg', scale:'.86' }, { rotate:'y 0deg', scale:'1' }], 460, 40); },
    /* Scoreboard: the two sides run at each other and meet in the middle */
    score(ps) { each(ps, (p, i, s) => go(p, [{ opacity:0, transform:'translateX(' + s * 90 + 'px)' }, { opacity:1, transform:'translateX(' + s * -7 + 'px)', offset:.62 }, NONE], 300, (i >> 1) * 30)); },
    /* Screens: stage curtains open */
    screens(ps) { each(ps, (p, i) => go(p, [{ opacity:.2, transform:'scale(.975)' }, NONE], 280, i * 15)); [0, 1].forEach(k => go(bit('top:0;bottom:0;width:50.5%;' + (k ? 'right:0' : 'left:0') + ';background:repeating-linear-gradient(90deg,#8e3427 0 18px,#a8402f 18px 34px,#7a2a1f 34px 44px);transform-origin:' + (k ? '100%' : '0') + ' 0'), [{ transform:'scaleX(1)' }, { transform:'scaleX(0)' }], 330, 0, 'cubic-bezier(.6,0,.2,1)')); },
    /* Follower goal: everything fills up from left to right, like the bar */
    goal(ps) { each(ps, (p, i) => go(p, [{ clipPath:'inset(0 100% 0 0 round 12px)' }, { clipPath:'inset(0 0% 0 0 round 12px)' }], 300, i * 26)); go(bit('left:0;right:0;top:0;height:6px;border-radius:9px;background:var(--cyan);transform-origin:0 0'), [{ transform:'scaleX(0)', opacity:1 }, { transform:'scaleX(1)', opacity:1, offset:.7 }, { transform:'scaleX(1)', opacity:0 }], 420); },
    /* Raid: a crowd charges in from both sides, and one little raider runs past */
    raid(ps) { each(ps, (p, i, s) => go(p, [{ opacity:0, transform:'translateX(' + s * 150 + 'px) skewX(' + s * 9 + 'deg)' }, { opacity:1, transform:'translateX(' + s * -10 + 'px) skewX(' + s * -3 + 'deg)', offset:.6 }, NONE], 320, i * 26));
      const e = bit('left:0;top:4px;width:34px;height:44px', '<svg viewBox="0 0 80 104"><path d="M12 42a28 28 0 0 1 56 0v36a18 18 0 0 1-18 18H30a18 18 0 0 1-18-18Z" fill="#ff7d66"/><circle cx="42" cy="44" r="6" fill="#132a30"/><circle cx="60" cy="44" r="6" fill="#132a30"/></svg>'), W = layer().clientWidth, f = []; for (let h = 0; h <= 8; h++) f.push({ transform:'translate(' + (-50 + (W + 90) * h / 8) + 'px,' + (h % 2 ? -16 : 0) + 'px) rotate(' + (h % 2 ? 9 : -4) + 'deg)' }); go(e, f, 620, 0, 'linear'); },
    /* Boss fight: three claw marks tear across, and the page takes the hit */
    fight(ps) { each(ps, (p, i) => go(p, [{ transform:'translate(-9px,5px) rotate(-.5deg)', opacity:.35 }, { transform:'translate(8px,-4px) rotate(.4deg)', opacity:1, offset:.3 }, { transform:'translate(-4px,2px)', offset:.6 }, NONE], 300, 70)); [0, 1, 2].forEach(k => go(bit('left:' + (24 + k * 17) + '%;top:-30px;width:20px;height:min(560px,120%);background:linear-gradient(#ffe9a8,#ff6a3d);clip-path:polygon(50% 0,100% 45%,55% 100%,0 40%);transform-origin:50% 0;rotate:22deg'), [{ transform:'scaleY(0)', opacity:1 }, { transform:'scaleY(1)', opacity:1, offset:.4, easing:'ease-in' }, { transform:'scaleY(1) scaleX(.1)', opacity:0 }], 360, k * 34)); },
    /* Clips: the film rolls on one frame */
    clips(ps) { each(ps, (p, i) => go(p, [{ opacity:0, transform:'translateY(120px)' }, { opacity:1, transform:'translateY(-6px)', offset:.7 }, NONE], 300, i * 12)); [0, 1].forEach(k => go(bit('top:-60px;bottom:-60px;width:16px;' + (k ? 'right:0' : 'left:0') + ';background:repeating-linear-gradient(transparent 0 8px,rgba(246,241,228,.7) 8px 20px,transparent 20px 28px)'), [{ transform:'translateY(56px)', opacity:1 }, { transform:'translateY(0)', opacity:1, offset:.7 }, { transform:'translateY(0)', opacity:0 }], 460)); },
    /* Word game: boxes turn over like letter tiles */
    game(ps) { each(ps, (p, i) => go(p, [{ opacity:0, transform:P + 'rotateX(-86deg)' }, { opacity:1, offset:.3 }, NONE], 310, i * 42, DROP)); },
    /* Polls: they grow up from the bottom, like the bars */
    poll(ps) { each(ps, (p, i) => { p.style.transformOrigin = '50% 100%'; go(p, [{ transform:'scaleY(.12)', opacity:0 }, { opacity:1, offset:.3 }, { transform:'scaleY(' + (1.03 - i * .006) + ')', offset:.7 }, NONE], 300 + i * 30, i * 22).onfinish = () => { p.style.transformOrigin = ''; }; }); },
    /* Word cloud: words drift out of the middle and settle */
    cloud(ps) { each(ps, (p, i, s) => go(p, [{ opacity:0, transform:'translate(' + s * -60 + 'px,30px) scale(.8)' }, NONE], 340, i * 30)); ['W', 'lol', 'chat', 'gg', 'hi'].forEach((t, i) => go(bit('left:' + (14 + i * 18) + '%;top:' + (60 + i % 2 * 70) + 'px;font:900 ' + (30 + i * 7 % 24) + 'px Archivo,sans-serif;color:' + C[i], t), [{ transform:'translateY(40px) scale(.5)', opacity:0 }, { opacity:.9, offset:.35 }, { transform:'translateY(-34px) scale(1.15)', opacity:0 }], 480, i * 28)); },
    /* Viewer fun: a big happy bounce */
    fun(ps) { each(ps, (p, i, s) => go(p, [{ opacity:0, transform:'scale(.72) rotate(' + s * 4 + 'deg)' }, { opacity:1, transform:'scale(1.035) rotate(' + s * -.8 + 'deg)', offset:.55 }, { transform:'scale(.992)', offset:.8 }, NONE], 340, i * 36)); },
    /* Moderation: cell bars slide up out of the way */
    mod(ps) { each(ps, (p, i) => go(p, [{ opacity:.25 }, { opacity:1 }], 200, 60)); for (let i = 0; i < 9; i++) go(bit('left:' + (3 + i * 11.6) + '%;top:-20px;width:13px;height:calc(100% + 20px);max-height:900px;border-radius:0 0 8px 8px;background:linear-gradient(90deg,#50606c,#cfd9e0 40%,#5d6d79)'), [{ transform:'translateY(0)' }, { transform:'translateY(14px)', offset:.18, easing:'cubic-bezier(.6,0,.4,1)' }, { transform:'translateY(-105%)' }], 380, Math.abs(4 - i) * 10); },
    /* Style: paint rolls across in the theme colors */
    style(ps) { each(ps, (p, i) => go(p, [{ clipPath:'polygon(-20% 0,-20% 0,-40% 100%,-40% 100%)' }, { clipPath:'polygon(-20% 0,130% 0,110% 100%,-40% 100%)' }], 320, 40 + i * 12)); C.forEach((c, i) => go(bit('top:-10px;bottom:-10px;left:-14%;width:12%;background:' + c + ';rotate:9deg'), [{ transform:'translateX(-120%)' }, { transform:'translateX(' + (1000 - i * 6) + '%)' }], 400, i * 26, 'cubic-bezier(.45,.1,.4,1)')); },
    /* Sound: it bounces like level meters */
    sound(ps) { each(ps, (p, i) => { p.style.transformOrigin = '50% 100%'; go(p, [{ transform:'scaleY(.8)', opacity:0 }, { transform:'scaleY(1.045)', opacity:1, offset:.35 }, { transform:'scaleY(.975)', offset:.62 }, NONE], 340, (i * 37) % 90).onfinish = () => { p.style.transformOrigin = ''; }; }); for (let i = 0; i < 28; i++) { const h = .25 + Math.abs(Math.sin(i * 1.7)) * .75; go(bit('left:' + i * 3.6 + '%;top:0;width:2.4%;height:46px;border-radius:0 0 5px 5px;background:' + (h > .8 ? '#ff7d66' : h > .55 ? '#ffc940' : '#7ce3c6') + ';transform-origin:50% 0'), [{ transform:'scaleY(0)' }, { transform:'scaleY(' + h + ')', offset:.3 }, { transform:'scaleY(' + h * .4 + ')', offset:.55 }, { transform:'scaleY(' + h * .7 + ')', offset:.72 }, { transform:'scaleY(0)' }], 440, (i % 7) * 12, 'ease-out'); } },
    /* Guide: a page turns */
    guide(ps) { each(ps, (p, i) => { p.style.transformOrigin = '0 50%'; go(p, [{ opacity:0, transform:P + 'rotateY(-72deg)' }, { opacity:1, offset:.35 }, NONE], 340, i * 34).onfinish = () => { p.style.transformOrigin = ''; }; }); },
    /* Requests: notes get stuck to the wall */
    req(ps) { each(ps, (p, i, s) => go(p, [{ opacity:0, transform:'translateY(-18px) scale(1.14) rotate(' + s * 5 + 'deg)', easing:FALL }, { opacity:1, transform:'scale(.985) rotate(' + s * -.9 + 'deg)', offset:.6 }, NONE], 280, i * 48, 'ease-out')); },
    /* Admin: a vault door opens in a circle */
    ov(ps, pane) { go(pane, [{ clipPath:'circle(0% at 50% 180px)' }, { clipPath:'circle(150% at 50% 180px)' }], 340, 0, 'cubic-bezier(.4,0,.3,1)'); each(ps, (p, i) => go(p, [{ transform:'rotate(' + (i % 2 ? -1.6 : 1.6) + 'deg) scale(.95)' }, { transform:'none' }], 340)); },
    /* Access: a key turns, then it opens */
    ac(ps) { each(ps, (p, i) => go(p, [{ opacity:0, transform:'scale(.96)' }, NONE], 230, 110 + i * 26)); go(bit('left:calc(50% - 40px);top:50px;width:80px;height:80px', '<svg viewBox="0 0 80 80"><g fill="none" stroke="#ffc940" stroke-width="9" stroke-linecap="round"><circle cx="24" cy="40" r="14"/><path d="M38 40H70M60 40V54M70 40V51"/></g></svg>'), [{ transform:'translateX(-30px)', opacity:0 }, { transform:'none', opacity:1, offset:.3 }, { transform:'rotate(90deg)', opacity:1, offset:.7 }, { transform:'rotate(90deg) scale(1.3)', opacity:0 }], 420); },
    /* Boards: dealt out like cards from a deck */
    bd(ps) { each(ps, (p, i) => go(p, [{ opacity:0, transform:'translate(' + (120 - i * 20) + 'px,-90px) rotate(' + (11 - i * 3) + 'deg)' }, { opacity:1, offset:.4 }, NONE], 300, i * 55)); },
    /* Boot and voice: a screen switches on */
    bt(ps, pane) { go(pane, [{ clipPath:'inset(140px 48% calc(100% - 144px) 48%)', filter:'brightness(3)' }, { clipPath:'inset(140px 0 calc(100% - 144px) 0)', filter:'brightness(2.4)', offset:.4 }, { clipPath:'inset(0 0 0 0)', filter:'brightness(1)' }], 340, 0, 'cubic-bezier(.4,0,.2,1)'); },
    /* Broadcast: the message goes out in waves from the top */
    bc(ps) { each(ps, (p, i) => go(p, [{ opacity:0, transform:'translateY(-22px)' }, NONE], 280, 30 + i * 55)); [0, 1, 2].forEach(k => go(bit('left:50%;top:-60px;width:120px;height:120px;margin-left:-60px;border-radius:50%;border:5px solid var(--cyan);box-sizing:border-box'), [{ transform:'scale(.2)', opacity:.9 }, { transform:'scale(6)', opacity:0 }], 460, k * 80)); }
  };
  /* the little picture on the main tab moves in character too */
  const ICON = { live:[{ transform:'scale(.6)', opacity:.4 }, { transform:'scale(1.3)', opacity:1, offset:.5 }, { transform:'none' }], score:[{ transform:'scaleX(.3)' }, { transform:'scaleX(1.15)', offset:.6 }, { transform:'none' }], goal:[{ transform:'rotate(0) scale(.8)' }, { transform:'rotate(200deg) scale(1.25)', offset:.6 }, { transform:'rotate(360deg)' }], game:[{ transform:'rotate(-20deg)' }, { transform:'rotate(16deg) translateY(-4px)', offset:.4 }, { transform:'rotate(-7deg)', offset:.7 }, { transform:'none' }],
    mod:[{ transform:'translateY(-7px)' }, { transform:'translateY(2px) scale(1.1,.88)', offset:.5 }, { transform:'none' }], style:[{ transform:'rotate(-90deg)' }, { transform:'rotate(12deg)', offset:.7 }, { transform:'none' }], guide:[{ transform:'perspective(80px) rotateY(-150deg)' }, { transform:'none' }], admin:[{ transform:'scale(1.5)', opacity:.3 }, { transform:'scale(.92)', opacity:1, offset:.6 }, { transform:'none' }] };
  return { HOW, stop, play(name, pane, group) {
    stop(); if (still() || !pane || !HOW[name]) return;
    pane.classList.add('own'); const ps = [...pane.querySelectorAll('.panel')].filter(p => { const r = p.getBoundingClientRect(); return !p.parentElement.closest('.panel') && r.width && r.top < innerHeight + 40; }).slice(0, 12);   // only what can be seen
    HOW[name](ps.length ? ps : [pane], pane); const ic = group && ICON[group] && document.querySelector('.navbtn.on svg'); if (ic) go(ic, ICON[group], 340, 0, 'ease-out');
    const mine = run; Promise.allSettled(mine.map(a => a.finished)).then(() => { if (run === mine) stop(); });
  } };
})();
