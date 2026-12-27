from ctl import *;import numpy as np,shutil,os,io,subprocess
from PIL import Image
R='/home/claude/overlay';O='/home/claude/corbinplayz/overlay';new,old=serve(),serve(O)
def T(n,c,x=''):print('PASS' if c else 'FAIL',n,x)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for nm,js,ts in [('jail',"()=>jailShow({name:'test_viewer',secs:600})",(700,2500)),('ban hammer',"()=>banShow({name:'test_viewer'})",(900,1900,3000))]:
        for t in ts:
            im=[]
            for port in(old,new):
                p=board(b,port,{'page':'off'});p.evaluate("()=>{let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}");p.evaluate(js);p.evaluate("t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t})",t);p.wait_for_timeout(50);im.append(np.asarray(Image.open(io.BytesIO(p.screenshot())).convert('RGB')).astype(int));e=p.errs;p.close()
            T(f'{nm} looks the same at {t}ms',abs(im[0]-im[1]).mean()<.6 and not e,round(abs(im[0]-im[1]).mean(),3))
    p=board(b,new,{'page':'off','jailOn':True,'banOn':True},'&cine=1')
    p.wait_for_timeout(9000);p.evaluate("()=>push({jail:{id:1,name:'x',secs:60}})");p.wait_for_timeout(600);T('3D jail plays',p.evaluate("()=>jailBox.classList.contains('film')"),p.errs);p.evaluate("()=>push({jail:null,ban:{id:2,name:'y'}})");p.wait_for_timeout(1200);T('3D ban hammer plays',p.evaluate("()=>!!document.querySelector('#banLayer .cbView canvas')"),p.errs);p.close()
    # replaced sound
    shutil.rmtree('/tmp/site',True);shutil.copytree(R,'/tmp/site',ignore=shutil.ignore_patterns('.git'));sp=serve('/tmp/site')
    p=board(b,sp,{'page':'off'});p.evaluate("()=>SFX.play('goalUp',16,0,.5)");p.wait_for_timeout(500)
    os.system("ffmpeg -v error -y -f lavfi -i sine=880:d=0.4 /tmp/site/sounds/follow.mp3");n=[];p.on('request',lambda r:n.append((r.method,r.url.split('/')[-1])));p.evaluate("()=>SFX.fresh()");p.wait_for_timeout(600);T('a new sound file is picked up without a reload',('GET','follow.mp3') in n,n);n.clear();p.evaluate("()=>SFX.fresh()");p.wait_for_timeout(400);T('and an unchanged one is left alone',('GET','follow.mp3') not in n,n);p.close()
    # panel
    p=panel(b,new,{'s_followPop':9});bad=[]
    p.evaluate("()=>{NUDGE.quiet=Infinity}")
    for t in p.evaluate("()=>[...document.querySelectorAll('.pane[data-pane]')].map(e=>e.dataset.pane)"):
        p.evaluate("t=>tab(t)",t);p.wait_for_timeout(150)
        if p.errs:bad.append((t,p.errs[:]));p.errs.clear()
    T('every page opens',not bad,bad)
    p.evaluate("()=>tab('sound')") if p.evaluate("()=>!!document.querySelector('[data-pane=sound]')") else None
    T('sound list: one follower setting',p.evaluate("()=>[document.getElementById('s_goalUp').value,!document.getElementById('s_followPop')]")==['3',True])
    p.evaluate("()=>sndPrev('goalUp')");p.evaluate("()=>tab('style')");p.wait_for_timeout(200)
    x=p.evaluate("()=>{const d=document.querySelector('.cusdet');d.open=true;const r=document.querySelector('[data-cu=cursor]');r.scrollIntoView({block:'center'});const q=r.getBoundingClientRect();return [q.left+20,q.top+15]}")
    p.mouse.move(*x);p.wait_for_timeout(300);on=p.evaluate("()=>document.querySelector('[data-cu=cursor]').style.cursor.includes('svg')");p.mouse.down();p.wait_for_timeout(90);p.mouse.up();p.wait_for_timeout(300);T('pointer animates on a button, and can be switched off',on and p.evaluate("()=>!document.documentElement.style.cursor&&!document.querySelector('[data-cu=cursor]').style.cursor"),p.errs)
    p.evaluate("()=>{tab('mod');document.querySelector('.liteon').click()}");p.wait_for_timeout(200);T('Light mode saves',p.evaluate("()=>__T.boards.caleb.lite===true&&document.querySelector('.liteon').classList.contains('on')"),p.errs);p.close()
    p=panel(b,new,{'lowOn':True},w=390,h=844);T('phone width: nothing sticks out',p.evaluate("()=>document.documentElement.scrollWidth<=391"),p.evaluate("()=>document.documentElement.scrollWidth"));p.close()
    p=panel(b,new,{},reduce=True);T('reduced motion: panel loads',not p.errs,p.errs);p.close()
    p=b.new_page(viewport={'width':1300,'height':900});E=[];p.on('pageerror',lambda e:E.append(str(e)));p.goto(f'http://127.0.0.1:{new}/index.html');p.wait_for_timeout(900);p.click('.stk-t >> nth=4');p.wait_for_timeout(700);T('front page rack still works',not E and p.locator('.stk-s').count()==6,E);p.screenshot(path='idx.png')
    b.close()
