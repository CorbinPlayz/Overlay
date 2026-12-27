from ctl import *;import subprocess
port=serve()
with sync_playwright() as pw:
    b=pw.chromium.launch();p=panel(b,port,{'lowOn':True});print('board',p.evaluate("()=>BID"),p.errs)
    p.evaluate("()=>document.querySelector('.stagep').scrollIntoView()");p.wait_for_timeout(1500);p.screenshot(path='r0.png')
    box=lambda s:p.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}",s)
    x,y=box('[data-l=goal] .stk-m>*');p.mouse.move(x,y);p.wait_for_timeout(600);print('cursor over goal:',p.evaluate("([x,y])=>{const e=document.elementFromPoint(x,y);return e.className+' '+e.style.cursor.slice(-20)}",[x,y]));p.screenshot(path='r1.png')
    p.mouse.down();err=[]
    for i in range(1,13):
        p.mouse.move(x-i*18,y-i*10);p.wait_for_timeout(30);q=box('[data-l=goal] .stk-m>*');err.append(round(((q[0]-(x-i*18))**2+(q[1]-(y-i*10))**2)**.5,1))
    p.screenshot(path='r2.png');p.mouse.up();p.wait_for_timeout(400);print('pixels between mouse and item while dragging',err);print('saved',p.evaluate("()=>[__T.boards.caleb.gMx,__T.boards.caleb.gMy]"),'writes',p.evaluate("()=>__W.length"),'back button:',p.evaluate("()=>[stkUndo.hidden,stkUndo.textContent]"))
    p.click('#stkUndo');p.wait_for_timeout(300);print('after put back',p.evaluate("()=>[__T.boards.caleb.gMx??null,__T.boards.caleb.gMy??null]"))
    s=box('#stk');p.mouse.move(s[0]-330,s[1]+200);p.mouse.down();p.mouse.move(s[0]-560,s[1]+190,steps=8);p.wait_for_timeout(40);p.mouse.up();p.wait_for_timeout(900);p.screenshot(path='r3.png');print('spin',p.evaluate("()=>stk.style.getPropertyValue('--ty')"))
    p.mouse.dblclick(s[0]-330,s[1]+200);p.wait_for_timeout(1200);print('straight',p.evaluate("()=>stk.style.getPropertyValue('--ty')"))
    t=box('[data-l=timer] .stk-t');p.mouse.move(*t);p.wait_for_timeout(700);p.screenshot(path='r4.png');p.mouse.click(*t);p.wait_for_timeout(900);print('page now',p.evaluate("()=>__T.boards.caleb.page"));p.screenshot(path='r5.png')
    p.mouse.move(20,20);p.wait_for_timeout(1500);print('moving at rest:',p.evaluate("()=>document.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName||'x')"),p.evaluate("()=>stk.classList.contains('live')"));print('errors',p.errs);b.close()
subprocess.run('ffmpeg -v error -y -i r%d.png -vf scale=700:-1,tile=2x3 -frames:v 1 rack.png',shell=True)
