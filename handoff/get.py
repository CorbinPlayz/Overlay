import json,glob,subprocess,os,collections
K={'Deep impact':'hit','Rising':'rise','Triumphant':'fan','Excited':'crowd','Warm':'chime','Deep war':'horn','Boxing':'bell','Confetti':'pop','Short triumphant':'win','Sad trombone':'lose','Game show correct':'scoreup','Soft descending':'scoredown','Quick smooth':'whoosh','Fast war drum':'drums','Game show winner':'gamewin'}
c=collections.Counter();seen=set()
for f in sorted(glob.glob('/tmp/claude-tool-results/*/*.txt'),key=os.path.getmtime):
    try:d=json.load(open(f))
    except Exception:continue
    pr={g['id']:g['prompt'] for g in d.get('generations',[])}
    for l in d.get('generation_links',[]):
        i=l['generation_id'];n=next((v for k,v in K.items() if pr.get(i,'').startswith(k)),None)
        if not n or i in seen or not l.get('download_url'):continue
        seen.add(i);c[n]+=1;o=f'{n}{c[n]}.mp3'
        r=subprocess.run(['curl','-sS','-m','60','-o',o,'-w','%{http_code}',l['download_url']],capture_output=True,text=True)
        print(o,i,r.stdout,os.path.exists(o) and os.path.getsize(o))
