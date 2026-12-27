from lib import *;import time
new,old=serve(),serve('/home/claude/corbinplayz/overlay');ok=[];
def T(n,c,x=''):
    ok.append(bool(c));print('PASS' if c else 'FAIL',n,x)
G=dict(page='off',gOn=True,gCur=1100,gGoal=1200)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    LOG="()=>{window.L=[];const f=SFX.play;SFX.play=(...a)=>{if(a[1])L.push([a[0],a[1],a[4]||0]);return f(...a)}}"
    for nm,st in {'bar pops up':dict(G,gMode='pop'),'bar always on':dict(G,gMode='always'),'top counter':dict(G,cdOn=True,cdTarget=1300)}.items():
        r=[]
        for v in (3,9):
            p=board(b,new,dict(st,s_goalUp=v));p.evaluate(LOG);p.evaluate("()=>push({gCur:1101})");p.wait_for_timeout(300);r.append([x[1] for x in p.evaluate("()=>L") if x[0]=='goalUp']);e=p.errs;p.close()
        T('goal sound follows its setting: '+nm,r==[[3],[9]] and not e,r)
    p=board(b,new,dict(G,gMode='always'));T('old "New follower" choice is kept',p.evaluate("()=>[SFX.pick({s_followPop:9},'goalUp'),SFX.pick({s_followPop:0},'goalUp'),SFX.pick({},'goalUp'),SFX.pick({s_followPop:9,s_goalUp:4},'goalUp')]")==[3,0,16,4])
    p.evaluate(LOG);p.evaluate("()=>push({gCur:1199})");p.wait_for_timeout(2500);T('no celebration before the goal',p.evaluate("()=>!Show.busy"))
    p.evaluate("()=>push({gCur:1200})");p.wait_for_timeout(2600);T('celebration starts at the goal',p.evaluate("()=>!!Show.live.goal&&getComputedStyle(document.getElementById('goal')).visibility==='hidden'"))
    p.evaluate("()=>push({rSimTrig:9,rSimName:'Raider',rSimCount:12})");p.wait_for_timeout(300);T('a raid waits its turn',p.evaluate("()=>!Show.live.raid"));p.wait_for_timeout(6500);T('then plays, and the goal bar is back',p.evaluate("()=>!!Show.live.raid&&!Show.live.goal&&getComputedStyle(document.getElementById('goal')).visibility==='visible'"),p.evaluate("()=>L.map(x=>x[0]).join()"))
    p.evaluate("()=>push({clearAt:5})");p.wait_for_timeout(200);T('Clear the screen stops it',p.evaluate("()=>!Show.busy&&!document.querySelector('.shRoot')"))
    p.evaluate("()=>push({fxW:1})");p.wait_for_timeout(4200);p.evaluate("()=>push({fxL:1})");p.wait_for_timeout(300);T('L plays',p.evaluate("()=>!!Show.live.letter"));p.wait_for_timeout(4500);T('nothing left behind',p.evaluate("()=>!document.querySelector('.shRoot')&&!document.getAnimations().some(a=>a.playState==='running')"),p.evaluate("()=>document.getAnimations().map(a=>a.animationName||'move')"));T('no errors',not p.errs,p.errs);p.close()
    p=board(b,new,dict(G,gMode='pop'));p.evaluate("()=>push({gCur:1101})");p.wait_for_timeout(250);p.evaluate("()=>push({gCur:1103})");p.wait_for_timeout(500);p.evaluate("()=>push({gCur:1104})");p.wait_for_timeout(1500);T('three quick followers end on the right number',p.inner_text('#gNum')=='1104 / 1200' and not p.errs,p.inner_text('#gNum'));p.close()
    p=board(b,new,dict(G,cdOn=True,cdTarget=1102));p.evaluate("()=>push({gCur:1101})");p.wait_for_timeout(300);p.evaluate("()=>push({gCur:1102})");p.wait_for_timeout(2800);T('top counter celebrates too',p.evaluate("()=>!!Show.live.goal"),p.errs);p.close()
    # 3D loading
    def cine(port,st,wait=6000,q='&cine=1',js=None):
        c=b.new_context(viewport={'width':1920,'height':1080});p=c.new_page();R=[];route(p);p.on('request',lambda r:R.append(r.url.split('/')[-1]));p.add_init_script("window.__S="+json.dumps(st)+";window.__gl=new Set;const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){const r=g.call(this,t,...a);if(/webgl/.test(t)&&r)__gl.add(r);return r}")
        p.goto(f'http://127.0.0.1:{port}/board.html?id=t{q}');p.wait_for_timeout(wait)
        n=lambda:p.evaluate("()=>[...__gl].filter(g=>!g.isContextLost()).length");r=[n(),any('three' in x for x in R)]
        if js:p.evaluate(js);p.wait_for_timeout(3000);r.append(n())
        c.close();return r
    T('everything off: 3D never loads',cine(new,{'page':'off'})==[0,False],'(before: %s)'%cine(old,{'page':'off'}))
    r=cine(new,{'page':'off','jailOn':True},9000,js="()=>push({jailOn:false})");T('jail only: one 3D scene, freed when switched off',r==[1,True,0],r)
    T('light mode: 3D never loads',cine(new,{'page':'off','jailOn':True,'banOn':True,'lite':True})==[0,False])
    r=cine(new,{'page':'off','jailOn':True,'banOn':True},12000);T('both on: both scenes',r==[2,True],r)
    # load while playing
    def load(port,st,js,ms,idle=False):
        p=board(b,port,st);s=p.context.new_cdp_session(p);s.send('Performance.enable');m=lambda:{x['name']:x['value'] for x in s.send('Performance.getMetrics')['metrics']}
        p.wait_for_timeout(1500);a=m()
        if js:p.evaluate(js)
        p.wait_for_timeout(ms);z=m();n=p.evaluate("()=>document.getAnimations().filter(a=>a.playState==='running'&&!/shine/.test(a.animationName)).length");p.close();return round((z['TaskDuration']-a['TaskDuration'])/ms*1e5,2)
    for nm,st,js,ms in [('idle, goal bar showing',dict(G,gMode='always'),None,5000),('goal reached',dict(G,gMode='always',wLen=6),"()=>win()",6200),('raid',{'page':'off'},"()=>raid('BIG',42)",8000),('W',{'page':'off'},"()=>fxShow('w')",3500),('poll',{'page':'off'},"()=>pollWinShow(['Pizza'],64,14,'q')",5800)]:
        print('  main-thread busy %%  %-24s before %s  now %s'%(nm,load(old,st,js,ms),load(new,st,js,ms)))
    b.close()
print(sum(ok),'of',len(ok))
with sync_playwright() as pw:
    b=pw.chromium.launch();bad=0
    def U(n,c,x=''):print('PASS' if c else 'FAIL',n,x)
    p=board(b,new,dict(G,cdOn=True,cdTarget=1300));[ (p.evaluate(f"()=>push({{gCur:{v}}})"),p.wait_for_timeout(180)) for v in (1101,1102,1104,1103,1105)];p.wait_for_timeout(2500);U('counter: fast ups and downs end right',p.inner_text('#cdNum')=='1105' and not p.errs,[p.inner_text('#cdNum'),p.errs]);p.close()
    p=board(b,new,dict(G,gStyle='classic',gMode='pop'));[ (p.evaluate(f"()=>push({{gCur:{v}}})"),p.wait_for_timeout(250)) for v in (1101,1102,1104)];p.wait_for_timeout(2500);U('classic bar: fast followers end right',p.inner_text('#gNum')=='1104/1200' and not p.errs,p.inner_text('#gNum'));p.evaluate("()=>push({gStyle:null,gCur:1105})");p.wait_for_timeout(2500);U('switching look keeps working',p.inner_text('#gNum')=='1105 / 1200' and not p.errs,p.inner_text('#gNum'));p.close()
    p=board(b,new,{'page':'off','fxMx':.2,'fxMy':.3,'zx_fx':1.5});p.evaluate("()=>push({fxW:4})");p.wait_for_timeout(1300);r=p.evaluate("()=>{const q=[...document.querySelectorAll('.small .shS')].map(e=>e.getBoundingClientRect());return [Math.min(...q.map(r=>r.left)),Math.max(...q.map(r=>r.right)),!!document.querySelector('.shDim')]}");U('W sits where it was put, nothing dimmed',abs((r[0]+r[1])/2-384)<3 and r[1]-r[0]<480 and not r[2],r);p.close()
    p=board(b,new,dict(G,cdOn=True,cdTarget=1000,gCur=900));p.evaluate("()=>push({cdTest:7})");p.wait_for_timeout(17500);U('counter preview runs through to the celebration',p.evaluate("()=>!!document.querySelector('.shRoot.old')") and not p.errs,p.errs);b.close()
