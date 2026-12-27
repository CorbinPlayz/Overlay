import glob,subprocess,numpy as np
for f in sorted(glob.glob('*.mp3')):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','22050','-f','f32le','-'],capture_output=True).stdout,np.float32)
    if len(a)<100: print(f,'bad');continue
    n=1102;e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]);m=e.max();S=np.abs(np.fft.rfft(a));fr=np.fft.rfftfreq(len(a),1/22050)
    on=np.argmax(e>m*.1)*.05;bars=''.join('▁▂▃▄▅▆▇█'[min(7,int(x/m*7.99))] for x in e)
    print(f"{f:11} len {len(a)/22050:.2f} peak {abs(a).max():.2f} start {on:.2f} loudest {e.argmax()*.05:.2f} brightness {int((S*fr).sum()/S.sum())}Hz {bars}")
