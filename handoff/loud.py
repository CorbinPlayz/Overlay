from lib import *;import numpy as np,sys,base64
port=serve()
def kw(x,sr=48000):  # BS.1770 K-weighting
    from scipy.signal import lfilter
    b1,a1=[1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585]
    return lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],lfilter(b1,a1,x))
with sync_playwright() as pw:
    b=pw.chromium.launch();p=board(b,port,{'page':'off'})
    ids=p.evaluate("()=>Object.fromEntries(Object.entries(SFX.D).map(([k,e])=>[k,[e[1],e[2].map(o=>o[0])]]))");out={}
    for id,(cat,opts) in ids.items():
        if cat=='Moderation':continue
        out[id]=[]
        for v,n in enumerate(opts,1):
            a={'goalWin':8,'raidIn':8,'goalUp':0}.get(id,.3)
            r=p.evaluate("async([i,v,a])=>{const b=await SFX.sample(i,v,a,6);const f=b.getChannelData(0);let s='';const u=new Uint8Array(f.buffer,f.byteOffset,f.byteLength);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}",[id,v,a])
            x=np.frombuffer(base64.b64decode(r),np.float32).astype(float);k=kw(x);w=9600 if id not in('goalWin','raidIn','timerEnd','gameWin') else 38400
            L=-.691+10*np.log10(max(2*(k[i:i+w]**2).mean() for i in range(0,len(k)-w,w//4))+1e-12);out[id].append(round(L,1))
            if '-v' in sys.argv:print(id,v,n,round(L,1),'peak',round(abs(x).max(),2))
    json.dump(out,open('loud.json','w'));print(json.dumps(out));print(p.errs)
