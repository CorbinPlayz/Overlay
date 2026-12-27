from lib import *;import numpy as np
from loudfn import lufs
port=serve();import sys
def run(st,js,ms,b):
    p=board(b,port,dict({'page':'off'},**st));p.evaluate("()=>{const A=AudioNode.prototype.connect;window.__rec=[];AudioNode.prototype.connect=function(d,...r){if(d instanceof AudioDestinationNode&&!this.__t){this.__t=1;const s=this.context.createScriptProcessor(4096,1,1);s.onaudioprocess=e=>__rec.push(Array.from(e.inputBuffer.getChannelData(0)));A.call(this,s);A.call(s,d)}return A.call(this,d,...r)}}")
    p.evaluate("()=>{"+js+"}");p.wait_for_timeout(ms);x=np.array(p.evaluate("()=>__rec.flat()"));sr=p.evaluate("()=>{const c=new AudioContext();return c.sampleRate}");e=p.errs;p.close();return (round(lufs(x,sr),1),round(float(abs(x).max()),2)) if len(x) else ('no sound at all',e)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    G=dict(gOn=True,gCur=1100,gGoal=1200)
    for n,st,js,ms in [('follower, bar',dict(G,gMode='always'),"push({gCur:1101})",1800),('follower, bar pops up',dict(G,gMode='pop'),"push({gCur:1101})",1800),('follower, classic',dict(G,gMode='always',gStyle='classic'),"push({gCur:1101})",1800),('follower, classic pops up',dict(G,gMode='pop',gStyle='classic'),"push({gCur:1101})",1800),('W',{},"push({fxW:1})",2200),('L',{},"push({fxL:1})",2600),('goal reached',dict(G,gMode='always'),"win()",4500),('raid',{},"raid('X',5)",4000),('score up',{'page':'score'},"push({scoreA:1})",900),('jail',{},"push({jail:{id:1,name:'a',secs:60}})",2500)]:
        print(f'{n:28}',*run(st,js,ms,b))
