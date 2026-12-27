import subprocess,numpy as np
O='/home/claude/overlay/sounds/'
# name: source, start trim, pad before, total end (source secs), fade
M={'goal-hit':('hit1',.305,0,1.95,.4),'goal-rise':('rise3',0,None,None,None),'goal-fanfare':('fan1',.088,0,3.6,.35),'goal-crowd':('crowd2',.2,0,4.8,.8),'confetti':('pop2',.105,0,.75,.25),'follow':('chime1',0,0,.8,.3),'raid-horn':('horn1',0,0,2.7,.6),'raid-hit':('drums1',0,0,1.5,.4),'timer-bell':('bell1',.195,0,1.9,.4),'win':('win1',0,0,1.1,.3),'lose':('lose2',0,0,2.2,.12),'score-up':('scoreup1',0,0,.7,.2),'score-down':('scoredown2',0,0,.85,.15),'whoosh':('whoosh1',.12,0,.6,.15),'game-win':('gamewin2',0,0,1.7,.3)}
sr=44100
for n,(s,a,pad,z,fd) in M.items():
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',s+'.mp3','-ac','2','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
    if n=='goal-rise':   # line the swell's loudest moment up with 1.1s, then cut away under the hit
        w=int(.06*sr);e=np.convolve((x**2).mean(1),np.ones(w)/w,'same');k=e.argmax();print('rise peak',k/sr);x=np.concatenate([np.zeros((int(1.08*sr)-k,2)),x]) if k<1.08*sr else x[k-int(1.08*sr):];x=x[:int(1.3*sr)];fd=.2
    else:x=x[int(a*sr):int(z*sr)]
    i=int(.002*sr);x[:i]*=np.linspace(0,1,i)[:,None] if a else 1
    q=int(fd*sr);x[-q:]*=(np.cos(np.linspace(0,np.pi,q))*.5+.5)[:,None];x*=.88/abs(x).max()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a','128k',O+n+'.mp3'],input=x.astype(np.float32).tobytes(),check=True)
