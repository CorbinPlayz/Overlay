from lib import *;import subprocess,base64,re,numpy as np,sys
port=serve();src=open('vid2.py').read();CLK=re.search(r'^CLK="(.*)"$',src,re.M)[1]
CLK=CLK.replace("let now=0;","let now=0;const D0=Date.now();Date.now=()=>D0+now;").replace("L.forEach(r=>{const e=","document.getAnimations().forEach(r=>{if(!L.has(r)&&r.playState==='running'){r.__s=now;L.add(r);r.pause();r.currentTime=0}});try{tick()}catch(e){}L.forEach(r=>{const e=")
f=subprocess.Popen('ffmpeg -v error -y -f image2pipe -framerate 30 -c:v mjpeg -i - -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p v0.mp4',shell=True,stdin=subprocess.PIPE)
O={'page':'off'};G=dict(O,gOn=True,gMode='always',gGoal=1200);aud=[];T=0
S=dict(page='score',scoreA=3,scoreB=1,nameA='CALEB',nameB='CHAT')
SH=[('New follower',dict(G,gCur=1100),"push({gCur:1101})",2.4),('Follower goal reached',dict(G,gCur=1199),"push({gCur:1200})",8.4),('Raid',O,"raid('BIGSTREAMER_TV',42)",8.2),('W',O,"push({fxW:1})",3.6),('L',O,"push({fxL:1})",3.8),('Score up',S,"push({scoreA:4})",1.8),('Score down',S,"push({scoreA:2})",1.8),('Timer ends',dict(O,page='timer',tBase=300000),"push({tRun:true,tMode:'down',tBase:2000,tStart:Date.now()})",4.4),('Screen switch',S,"push({page:'timer'})",1.8),('Lower third',O,"push({lowOn:true,lowN:'2xalsocaleb',lowR:'twitch.tv'})",2.2),('Poll winner',O,"pollWinShow(['Pizza'],64,14,'What should we eat?')",5.6)]
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for name,st,js,L in SH:
        p=board(b,port,st);p.wait_for_timeout(300);p.evaluate("n=>{const e=document.createElement('div');e.textContent=n;e.style.cssText='position:fixed;left:40px;top:36px;z-index:99999;font:600 34px sans-serif;color:#fff;background:#000a;padding:10px 20px;border-radius:10px';document.body.append(e)}",name)
        p.evaluate("()=>"+CLK[4:] if not CLK.startswith('()=>') else CLK);n=int(L*30);W=10
        for i in range(n):
            if i==W:p.evaluate("()=>{"+js+"}")
            p.evaluate("async()=>{__tick(1000/30);await new Promise(requestAnimationFrame)}");f.stdin.write(p.screenshot(type='jpeg',quality=88))
        l=p.evaluate("()=>L2");aud+=[(T+s[3],s,name) for s in l];print(name,round(T,2),l,p.errs,flush=True);T+=n/30;p.close()
    f.stdin.close();f.wait();p=board(b,port,O);mix=np.zeros((int((T+6)*48000),2))
    for t,(i,v,a,_,vol),nm in aud:
        x=np.stack([np.frombuffer(base64.b64decode(p.evaluate("async([i,v,a,vol,ch])=>{const b=window.__b=ch?window.__b:await SFX.sample(i,v,a,7,vol);const f=b.getChannelData(ch);let s='';const u=new Uint8Array(f.buffer,f.byteOffset,f.byteLength);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}",[i,v,a,vol,ch])),np.float32) for ch in(0,1)],1)
        k=int(t*48000);mix[k:k+len(x)]+=x
print('peak',abs(mix).max());np.clip(mix,-1,1).astype(np.float32).tofile('a.f32')
subprocess.run(f'ffmpeg -v error -y -i v0.mp4 -f f32le -ar 48000 -ac 2 -i a.f32 -t {T} -c:v copy -c:a aac -b:a 192k -movflags +faststart overlay-sound-preview.mp4',shell=True,check=True)
