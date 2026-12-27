# volume of each recorded sound at the stream's normal volume (60), adjusts its number in sfx.js
from lib import *;import numpy as np,base64,re,sys
from loudfn import lufs
T={'goalUp':-10.3,'pageChange':-15.5,'lowerIn':-15.5,'goalWin':-7,'raidIn':-8.5,'timerEnd':-11,'gameWin':-11.5};P='/home/claude/overlay/sfx.js'
R='scoreUp scoreDown timerEnd pageChange lowerIn goalWin raidIn goalUp gameWin fxWin fxLose'.split()
JS="async([i,v,a])=>{const b=await SFX.sample(i,v,a,6,.6);const f=b.getChannelData(0);let s='';const u=new Uint8Array(f.buffer,f.byteOffset,f.byteLength);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}"
port=serve()
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for rnd in range(6):
        p=board(b,port,{'page':'off'});s=open(P).read();m=re.search(r'const TRIM = (\{.*?\});',s);tr=json.loads(re.sub(r'(\w+):',r'"\1":',m[1]))
        for id in R:
            v=len(tr[id]);x=np.frombuffer(base64.b64decode(p.evaluate(JS,[id,v,{'goalWin':8,'raidIn':8,'goalUp':0}.get(id,.3)])),np.float32).astype(float)
            L=lufs(x);print(rnd,id,round(L,1),'peak',round(abs(x).max(),2),'trim',tr[id][-1]) if rnd in(0,5) else 0
            if rnd<5:tr[id][-1]=round(min(8,tr[id][-1]*10**((T.get(id,-12.5)-L)/20*1.3)),2)
        if rnd<5:open(P,'w').write(s.replace(m[0],"const TRIM = "+json.dumps(tr,separators=(',',':')).replace('"','')+";"))
        p.close()
