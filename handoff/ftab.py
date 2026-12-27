# film tab changes at fixed times
from ctl import *;import subprocess,sys
port=serve();names=sys.argv[2:];out=sys.argv[1]
TS=[0,30,60,90,130,190,300]
with sync_playwright() as pw:
    b=pw.chromium.launch();p=panel(b,port,{},w=1280,h=800);p.evaluate("()=>{NUDGE.quiet=Infinity;tab('live')}");p.wait_for_timeout(700);n=0
    for k in names:
        js=f"tab('{k}')" if k not in('ov','ac','bd','bt','bc') else ("tab('admin')" if k=='ov' else f"subShow('{k}')")
        p.evaluate("js=>{eval(js);window.__A=document.getAnimations();__A.forEach(a=>{a.pause()})}",js)
        for t in TS:
            p.evaluate("t=>__A.forEach(a=>{try{a.currentTime=Math.min(t,a.effect.getComputedTiming().endTime-.01)}catch(e){}})",t);p.screenshot(path=f'ft{n:03}.png');n+=1
        p.evaluate("()=>__A.forEach(a=>{try{a.finish()}catch(e){}})");p.wait_for_timeout(200)
    print(p.errs)
subprocess.run(f"ffmpeg -v error -y -i ft%03d.png -frames:v 1 -vf \"trim=end_frame={n},scale=440:-1,tile={len(TS)}x{len(names)}\" {out}; rm ft*.png",shell=True)
