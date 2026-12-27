from ctl import *;import subprocess,time
port=serve()
with sync_playwright() as pw:
    b=pw.chromium.launch();p=panel(b,port,{},w=1200,h=820);p.evaluate("()=>{NUDGE.quiet=Infinity;tab('live')}");n=0
    names=['score','screens','goal','raid','fight','clips','game','poll','cloud','fun','mod','style','sound','guide','req','live','ov','ac','bd','bt','bc'];slow=[];late=[]
    for k in names:
        js=f"tab('{k}')" if k not in('ov','ac','bd','bt','bc') else ("tab('admin')" if k=='ov' else f"subShow('{k}')")
        r=p.evaluate("js=>{const t=performance.now();eval(js);const d=performance.now()-t,A=document.getAnimations().filter(a=>Tabs&&a.effect&&!(a instanceof CSSTransition)&&!(a instanceof CSSAnimation));const L=Math.max(0,...A.map(a=>a.effect.getComputedTiming().endTime));window.__A=A;A.forEach(a=>{a.pause();a.currentTime=105});return [d,L,A.length]}",js)
        slow.append((k,round(r[0])));late.append((k,round(r[1])));p.wait_for_timeout(40);p.screenshot(path=f'tb{n:02}.png');n+=1
        hit=p.evaluate("()=>{const e=[...document.querySelectorAll('.pane.show .panel button')].find(b=>b.offsetParent&&b.getBoundingClientRect().top<700);if(!e)return true;const f=document.getElementById('tabFx');return !f||getComputedStyle(f).pointerEvents==='none'}")
        assert hit,k
        p.evaluate("()=>__A.forEach(a=>{try{if(a.playState==='paused')a.play()}catch(e){}})");p.wait_for_timeout(800)
        assert p.evaluate("()=>!document.getElementById('tabFx')"),('left behind',k)
    print('ms to open',slow);print('longest move ms',late)
    p.evaluate("()=>{for(let i=0;i<40;i++)tab(['live','score','mod','sound'][i%4])}");p.wait_for_timeout(900);assert p.evaluate("()=>[...document.querySelectorAll('.pane')].every(e=>!e.inert&&e.style.position!=='absolute')&&document.querySelectorAll('.pane.show').length===1&&[...document.querySelectorAll('.pane')].filter(e=>e.offsetParent).length===1"),'old page left over';print('fast switching leaves nothing:',p.evaluate("()=>!document.getElementById('tabFx')&&document.getAnimations().filter(a=>a.playState==='running').length===0"),p.errs)
    p.evaluate("()=>{document.body.classList.add('calm');tab('raid')}");print('calm mode: none',p.evaluate("()=>!document.getElementById('tabFx')"));b.close()
subprocess.run('ffmpeg -v error -y -i tb%02d.png -vf scale=480:-1,tile=4x6 -frames:v 1 tabs.png',shell=True)
