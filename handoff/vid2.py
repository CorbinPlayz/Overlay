from lib import *;import subprocess,base64,numpy as np
port=serve();f=subprocess.Popen('ffmpeg -v error -y -f image2pipe -framerate 30 -c:v mjpeg -i - -c:v libx264 -crf 19 -pix_fmt yuv420p v0.mp4',shell=True,stdin=subprocess.PIPE)
G={'page':'off','gCur':1099,'gGoal':1200,'cdTarget':1200};C=dict(G,gOn=True,gStyle='classic',gMode='always');aud=[];T=0
# virtual clock: every timer and animation runs on frames, so nothing depends on how fast this computer is
CLK="()=>{let now=0;const Q=[];let id=1e6;window.setTimeout=(fn,ms,...a)=>{Q.push({t:now+(ms||0),fn:()=>fn(...a),id:++id});return id};window.clearTimeout=i=>{const k=Q.findIndex(q=>q.id===i);if(k>=0)Q.splice(k,1)};const A=Element.prototype.animate,L=new Set;Element.prototype.animate=function(...a){const r=A.apply(this,a);r.__s=now;L.add(r);r.pause();r.currentTime=0;return r};window.L2=[];SFX.play=(i,v,a,vol,at)=>{if(v)L2.push([i,v,a||0,now/1000+(at||0),vol])};window.__tick=ms=>{now+=ms;Q.sort((a,b)=>a.t-b.t);while(Q.length&&Q[0].t<=now)Q.shift().fn();L.forEach(r=>{const e=r.effect&&r.effect.getComputedTiming().endTime;if(r.playState==='idle'){L.delete(r);return}const t=now-r.__s;if(t>=e){L.delete(r);r.finish()}else r.currentTime=t});Object.values(Show.live).forEach(S=>{cancelAnimationFrame(S.raf);S.draw();cancelAnimationFrame(S.raf);S.raf=1})}}"
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for st,js,L in [(C,"push({gCur:1100})",2.2),(dict(C,gCur=1199),"push({gCur:1200})",8.6),(dict(G,cdOn=True),"push({gCur:1100})",2.2),(dict(G,cdOn=True),"push({gCur:1098})",1.8),({'page':'off'},"push({fxW:1})",3.6),({'page':'off'},"push({fxL:1})",3.8)]:
        p=board(b,port,st);p.wait_for_timeout(300);p.evaluate(CLK);p.evaluate("()=>{"+js+"}");n=int(L*30)
        for i in range(n):
            p.evaluate("async()=>{__tick(1000/30);await new Promise(requestAnimationFrame)}");f.stdin.write(p.screenshot(type='jpeg',quality=90))
        for s in p.evaluate("()=>L2"):aud.append((T+s[3],s))
        T+=n/30;print(js,p.errs,p.evaluate("()=>L2"));p.close()
    f.stdin.close();f.wait();p=board(b,port,{'page':'off'});mix=np.zeros(int((T+1)*48000))
    for t,(i,v,a,_,vol) in aud:
        x=np.frombuffer(base64.b64decode(p.evaluate("async([i,v,a])=>{const b=await SFX.sample(i,v,a,6);const f=b.getChannelData(0);let s='';const u=new Uint8Array(f.buffer,f.byteOffset,f.byteLength);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}",[i,v,a])),np.float32)*vol
        k=int(t*48000);m=min(len(x),len(mix)-k);mix[k:k+m]+=x[:m]
np.clip(mix,-1,1).astype(np.float32).tofile('a.f32');subprocess.run('ffmpeg -v error -y -i v0.mp4 -f f32le -ar 48000 -ac 1 -i a.f32 -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart classic.mp4',shell=True,check=True)
