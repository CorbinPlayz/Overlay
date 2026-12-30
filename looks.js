/* Colors and looks: every piece on stream, the colors it has, and whether it uses the normal or the classic look.
   Shared by the overlay (board.html) and the panel (looks-panel.js).
   Saved on the board as: kc_<piece>_<color> = '#rrggbb', lk_<piece> = 'classic' or 'normal', lkAll = 'classic'.
   A piece with nothing saved follows the shared colors from the Style page. The goal, goal reached and raid use the keys they always had. */
const Looks = (() => {
  const base = { cA:'#7ce3c6', cB:'#ff7d66', cAcc:'#ffc940', cBg:'#0f2c33', cText:'#f6f1e4', cGF:'#ffc940', cGT:'#2a5058', cGB:'#0f2c33', cGK:'#f6f1e4', cR1:'#ff7d66', cR2:'#ffc940', cW1:'#ffc940', cW2:'#ff7d66' };
  const GOLD = '#ffcf4a', c = (id, label, from, v, key) => ({ id, label, from, v, key }), bg = (l, f) => c('bg', l || 'Card', f || 'cBg', 'bg'), ink = (l, f) => c('ink', l || 'Words', f || 'cText', 'ink'), w = l => c('w', l || 'Words', '#ffffff', 'w'), n = (l, f) => c('n', l, f || 'w', 'n');
  /* n = colors in the normal look, o = colors in the classic look, one = plays once instead of staying on screen */
  const items = {
    score:{ name:'Scoreboard', el:'score', n:[c('a', 'Left team', 'cA', 'a'), c('b', 'Right team', 'cB', 'b'), c('acc', 'Middle', 'cAcc', 'acc'), bg(), ink()], o:[w(), n('Left score'), c('n2', 'Right score', 'w', 'n2')] },
    timer:{ name:'Timer', el:'timer', n:[c('acc', 'Numbers and edge', 'cAcc', 'acc'), bg()], o:[w('Numbers')] },
    ct:{ name:'Countdown', el:'ctBox', always:true, o:[w()] },
    cd:{ name:'Goal counter', el:'cdBox', always:true, o:[w(), n('Number'), c('p', '+1 pop', GOLD, 'p')] },
    goal:{ name:'Follower goal', el:'goal', n:[c('gf', 'Bar and numbers', 'cGF', 'gf', 'cGF'), c('gt', 'Empty bar', 'cGT', 'gt', 'cGT'), c('bg', 'Card', 'cGB', 'gg', 'cGB'), c('ink', 'Words', 'cGK', 'gk', 'cGK')], o:[w(), n('Number'), c('p', '+1 pop', GOLD, 'p')] },
    win:{ name:'Goal reached', one:true, n:[c('c1', 'Main', 'cW1', '', 'cW1'), c('c2', 'Second', 'cW2', '', 'cW2'), bg('Card', 'cGB'), ink('Words', 'cGK')], o:[w('Number'), n('Headline', GOLD)] },
    lower:{ name:'Lower third', el:'lower', n:[c('a', 'Edge', 'cA', 'a'), c('acc', 'Second line', 'cAcc', 'acc'), bg(), ink('Name')], o:[w('Name'), n('Second line')] },
    soon:{ name:'Starting screen', el:'soon', full:true, n:[bg('Background'), c('a', 'Top sheet', 'cA', 'a'), c('b', 'Bottom sheet', 'cB', 'b'), c('acc', 'Timer', 'cAcc', 'acc'), ink()], o:[bg('Background'), w(), n('Timer')] },
    raid:{ name:'Raid', one:true, n:[c('c1', 'Headline', 'cR1', '', 'cR1'), c('c2', 'Second', 'cR2', '', 'cR2'), bg(), ink('Name')], o:[w('Name'), n('Headline', GOLD)] },
    sg:{ name:'Challenge', el:'sgBox', n:[c('acc', 'Bar and edge', 'cAcc', 'acc'), bg(), ink()], o:[w(), n('Bar and numbers')] },
    poll:{ name:'Poll', el:'pollBox', n:[c('acc', 'Bars', 'cAcc', 'acc'), c('b', 'Edge', 'cB', 'b'), bg(), ink()], o:[w(), n('Winner', GOLD)] },
    cloud:{ name:'Word cloud', el:'cloudBox', n:[c('a', 'Words 1', 'cA', 'a'), c('b', 'Words 2', 'cB', 'b'), c('acc', 'Words 3 and title', 'cAcc', 'acc')], o:[w(), n('Top word')] },
    gm:{ name:'Word game', el:'gmBox', n:[c('acc', 'Letters and edge', 'cAcc', 'acc'), c('b', 'Winner', 'cB', 'b'), bg(), ink()], o:[w(), n('Found letters', GOLD)] },
    gl:{ name:'Leaderboard', el:'glBox', n:[c('acc', 'Title and points', 'cAcc', 'acc'), c('b', 'Edge and places', 'cB', 'b'), bg(), ink('Names')], o:[w(), n('Points')] },
    bf:{ name:'Boss fight', el:'bfBox', n:[c('acc', 'Edges and votes', 'cAcc', 'acc'), c('tm', 'Your team', '#16a85a', 'tm'), c('fo', 'The dragon', '#c01f3a', 'fo'), bg(), ink()], o:[w(), n('Votes', GOLD), c('tm', 'Your team', '#16a85a', 'tm'), c('fo', 'The dragon', '#c01f3a', 'fo')] },
    fx:{ name:'W and L', one:true, n:[c('fw', 'W', '#8dffc6', ''), c('fl', 'L', '#ff6b74', '')], o:[c('fw', 'W', '#8dffc6', ''), c('fl', 'L', '#ff6b74', ''), w('Words under it')] },
    jail:{ name:'Jail', el:'jailBox', one:true, n:[c('je', 'Edge', '#ff6a4d', 'je'), c('jp', 'Name plate', '#f6f1e4', 'jp'), c('jt', 'Time', '#c22a14', 'jt')], o:[w('Name'), n('Time')] },
    ban:{ name:'Ban hammer', el:'banLayer', one:true, n:[c('bm', 'BANNED sign', '#ff4a3d', 'bm'), c('bn', 'Name plate', '#f6f1e4', 'bn')], o:[c('n', 'BANNED', '#ff4a3d', 'n'), w('Name')] },
    clip:{ name:'Clips', el:'clipLayer', full:true, n:[c('acc', 'Frame', 'cAcc', 'acc'), bg('Name tag'), ink('Name')], o:[c('acc', 'Frame', 'cAcc', 'acc'), w('Name')] }
  };
  const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v), rgb = h => { const k = parseInt(h.slice(1), 16); return [k >> 16, k >> 8 & 255, k & 255]; }, lum = h => { const [r, g, b] = rgb(h); return r * .3 + g * .59 + b * .11; };
  /* black or white words: whichever reads better on this color */
  const lin = h => rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0), on = h => 1.05 / (lin(h) + .05) > (lin(h) + .05) / .0625 ? '#ffffff' : '#10201c', shade = (h, k) => 'rgb(' + rgb(h).map(v => Math.round(v * k)).join(',') + ')', rgba = (h, a) => 'rgba(' + rgb(h).join(',') + ',' + a + ')';
  const slots = (k, classic) => (classic ? items[k].o : items[k].n) || items[k].o, find = (k, id) => [...(items[k].n || []), ...items[k].o].find(x => x.id === id), key = (k, id) => { const f = find(k, id); return (f && f.key) || 'kc_' + k + '_' + id; };
  const own = (s, k, id) => hex(s[key(k, id)]), shared = (s, f) => f[0] === '#' ? f : hex(s[f]) ? s[f] : base[f];
  /* the color a piece really shows. Words that would vanish on a card of the same tone turn light or dark by themselves. */
  function get(s, k, id) {
    if (own(s, k, id)) return s[key(k, id)]; const f = find(k, id); if (!f) return ''; if (f.from === 'w') return get(s, k, 'w'); const v = shared(s, f.from);
    if (id === 'ink' && find(k, 'bg') && own(s, k, 'bg')) { const b = get(s, k, 'bg'); if (Math.abs(lum(b) - lum(v)) < 90) return on(b); } return v;
  }
  const lookKey = k => k === 'goal' ? 'gStyle' : 'lk_' + k;
  function old(s, k) {
    if (items[k].always) return true; const v = s[lookKey(k)]; if (v === 'classic') return true; if (v === 'normal') return false; if (s.lkAll === 'classic') return true;
    return k === 'win' && (!!s.cdOn || old(s, 'goal'));   // goal reached goes with the goal it belongs to
  }
  /* one small style sheet: only the colors somebody changed */
  function css(s) {
    let out = '';
    Object.keys(items).forEach(k => {
      const it = items[k]; if (!it.el) return; const cl = old(s, k), r = [], put = (v, x) => r.push('--' + v + ':' + x);
      slots(k, cl).forEach(f => {
        const auto = f.id === 'ink' && !f.key && own(s, k, 'bg'); if (!f.v || f.v[0] === 'g' || (!own(s, k, f.id) && !auto)) return; const x = get(s, k, f.id);
        if (f.v === 'bg') { put('glass', rgba(x, .88)); put('solid', rgba(x, .96)); put('full', x); return; } put(f.v, x); if (f.v === 'ink') r.push('color:' + x);
        if (f.v === 'a') put('ai', on(x)); if (f.v === 'b') put('bi', on(x)); if (f.v === 'acc') put('ci', on(x)); if (f.v === 'jp') put('jpi', on(x)); if (f.v === 'bn') { put('bni', on(x)); put('bnd', shade(x, .68)); } if (f.v === 'bm') { put('bmi', on(x)); put('bmd', shade(x, .55)); }
        if (f.v === 'w' && lum(x) < 70) put('sh', '0 0 3px #fff,0 0 3px #fff,0 1px 2px #fff');   // dark words get a light edge
      });
      if (r.length) out += '#' + it.el + '{' + r.join(';') + '}\n';
      if (k === 'ban' && !cl && own(s, k, 'bm')) { const x = get(s, k, 'bm'); out += '.bnStamp [stroke]{stroke:' + x + '}.bnStamp text,.bnStamp polygon{fill:' + x + '}.bnPlate{border-color:' + x + '}\n'; }
    });
    return out;
  }
  /* pretend content for the preview in the panel: one piece on its own, in the real overlay */
  function demo(s, k, t) {
    const o = Object.assign({}, s, { page:'off', gOn:false, cdOn:false, ctOn:false, lowOn:false, sgOn:false, poll:null, cloud:null, game:null, fight:null, clip:null, clipOn:false, gAuto:false, tRun:false }), P = {
      score:{ page:'score' }, timer:{ page:'timer', tMode:'down', tBase:300000, tInit:300000 }, soon:{ page:'soon' }, lower:{ lowOn:true, lowN:s.lowN || 'Your name', lowR:s.lowR || 'twitch.tv' }, goal:{ gOn:true, gMode:'always' }, cd:{ cdOn:true }, win:{ cdOn:!!s.cdOn },
      ct:{ ctOn:true, ctAt:s.ctAt > t + 6e4 ? s.ctAt : t + 5 * 36e5 }, sg:{ sgOn:true, sgTitle:s.sgTitle || 'Win three rounds', sgMax:10, sgCur:4, sgMins:0, sgDone:null, sgStop:null },
      poll:{ poll:{ on:true, q:'What should we play next?', opts:['Minecraft', 'Fortnite', 'Rocket League'], counts:[12, 7, 3], total:22, state:'closed' } },
      cloud:{ cloud:{ on:true, words:[['pog', 24], ['lets go', 15], ['clutch', 11], ['gg', 9], ['no way', 6], ['hype', 5], ['lol', 3]] } },
      gm:{ game:{ on:true, state:'play', round:3, cat:'Food', hint:'a round snack', mask:'C _ O K _ _', every:20000 }, glOff:true }, gl:{ glOff:false, game:{ on:true, state:'idle' }, gameLb:{ a:{ n:'nova_k', s:12 }, b:{ n:'biscuit', s:9 }, c:{ n:'tall_paul', s:4 } } },
      bf:{ fight:{ on:true, seq:1, phase:'vote', until:t + 25000, len:30000, round:2, of:7, boss:62, team:80, line:'The dragon takes a deep breath', sub:'', wpn:'sword', marks:'', opts:['Swing the sword', 'Hide behind a rock', 'Sing to it'], votes:[9, 4, 2] } } }[k];
    return Object.assign(o, P);
  }
  return { items, base, slots, key, own, get, old, lookKey, css, demo, hex, on, shade };
})();
