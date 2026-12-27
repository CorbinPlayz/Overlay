from ctl import *;import subprocess
port=serve();f=subprocess.Popen('ffmpeg -v error -y -f image2pipe -framerate 60 -c:v mjpeg -i - -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart tab-animations-preview.mp4',shell=True,stdin=subprocess.PIPE)
N=['score','screens','goal','raid','fight','clips','game','poll','cloud','fun','mod','style','sound','guide','req','ov','ac','bd','bt','bc','live','sound','score','live']
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=panel(b,port,{},w=390,h=844)
    p.evaluate("()=>{NUDGE.quiet=Infinity;tab('live');tab('raid')}");p.wait_for_timeout(500);p.screenshot(path='mob.png');print('phone sticks out',p.evaluate("()=>document.documentElement.scrollWidth"),p.errs)
    p=panel(b,port,{},w=1280,h=800);p.evaluate("()=>{NUDGE.quiet=Infinity;tab('live')}");p.wait_for_timeout(900)
    s=p.screenshot(type='jpeg',quality=90);[f.stdin.write(s) for _ in range(40)]
    for k in N:
        js=f"tab('{k}')" if k not in('ov','ac','bd','bt','bc') else ("tab('admin')" if k=='ov' else f"subShow('{k}')")
        p.evaluate("js=>{eval(js);window.__A=document.getAnimations();__A.forEach(a=>a.pause())}",js)
        for i in range(23):
            p.evaluate("t=>__A.forEach(a=>{try{const e=a.effect.getComputedTiming().endTime;if(t>=e){if(a.playState==='paused')a.finish()}else a.currentTime=t}catch(e){}})",i*1000/60);s=p.screenshot(type='jpeg',quality=90);f.stdin.write(s)
        p.evaluate("()=>__A.forEach(a=>{try{a.finish()}catch(e){}})");p.wait_for_timeout(60);s=p.screenshot(type='jpeg',quality=90);[f.stdin.write(s) for _ in range(26)]
    print(p.errs)
f.stdin.close();f.wait()
