from lib import *;import subprocess,sys
port=serve();want=sys.argv[1:]
G={'page':'off','gOn':True,'gMode':'always','gCur':1199,'gGoal':1200}
C=dict(G,gStyle='classic')
SH={
 'classic':(C,"win()",[.05,.3,.5,.75,.95,1.12,1.3,1.42,1.6,2.0,3,4.6,5.2,5.45,5.9],"Show.live.goal"),
 'counter':({'page':'off','cdOn':True,'cdTarget':1200,'gCur':1200},"win(1200)",[.05,.6,1.2,1.5,3,5.8],"Show.live.goal"),
 'goal':(G,"win()",[.05,.3,.5,.75,.95,1.08,1.14,1.3,1.6,2.4,4.6,5.2,5.45,5.75,5.95],"Show.live.goal"),
 'raid':({'page':'off'},"raid('BIGSTREAMER_TV',42)",[.2,.34,.45,.6,.75,.95,1.2,1.6,2.2,4,7.5,7.8],"Show.live.raid"),
 'raid1':({'page':'off','rMsg':'Welcome in!'},"raid('A_REALLY_LONG_TWITCH_NAME',3)",[2.4],"Show.live.raid"),
 'poll':({'page':'off'},"pollWinShow(['Pizza'],64,14,'What should we eat?')",[.2,.33,.45,.8,1.2,3,5.25],"Show.live.poll"),
 'W':({'page':'off'},"fxShow('w')",[.2,.35,.46,.6,1,2,3.1,3.25],"Show.live.letter"),
 'L':({'page':'off'},"fxShow('l')",[.25,.4,.5,1,1.7,2,2.1,2.4,3.2],"Show.live.letter")}
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for k,(st,js,ts,ref) in SH.items():
        if want and k not in want:continue
        p=board(b,port,st);p.evaluate("()=>{"+js+"}")
        for i,t in enumerate(ts):
            p.evaluate("([t,ref])=>{document.getAnimations().forEach(a=>{a.pause();a.currentTime=t*1000});const S=eval(ref);if(S){cancelAnimationFrame(S.raf);S.draw();cancelAnimationFrame(S.raf);S.raf=1}}",[t,ref])
            p.wait_for_timeout(60);p.screenshot(path=f'f{i:02}.png')
        c=3 if len(ts)>1 else 1
        subprocess.run(f"rm -f s_{k}.png; ffmpeg -v error -y -i f%02d.png -frames:v 1 -vf \"trim=end_frame={len(ts)},scale=640:-1,tile={c}x{-(-len(ts)//c)}\" s_{k}.png",shell=True)
        print(k,p.errs);p.close()
