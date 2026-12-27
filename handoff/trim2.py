import json,re
L=json.load(open('loud.json'));p='/home/claude/overlay/sfx.js';s=open(p).read();m=re.search(r'const TRIM = (\{.*?\});',s);old=json.loads(re.sub(r'(\w+):',r'"\1":',m[1]))
T={'timerTick':-18,'goalWin':-9.5,'raidIn':-9.5,'timerEnd':-11,'gameWin':-11.5,'goalUp':-11,'fxWin':-11.5,'fxLose':-11.5}
n={k:[round(min(5,max(.2,(old.get(k,[1]*9)[i])*10**((T.get(k,-12.5)-x)/20))),2) if x>-90 else 1 for i,x in enumerate(v)] for k,v in L.items()}
open(p,'w').write(s.replace(m[0],"const TRIM = "+json.dumps(n,separators=(',',':')).replace('"','')+";"))
