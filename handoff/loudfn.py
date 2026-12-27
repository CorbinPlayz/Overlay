import numpy as np
from scipy.signal import lfilter
def lufs(x,sr=48000):
    k=lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x));w=int(sr*.2)
    return -.691+10*np.log10(max([(k[i:i+w]**2).mean()*2 for i in range(0,max(1,len(k)-w),w//4)])+1e-12)
