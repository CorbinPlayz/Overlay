from lib import *
CSTUB=r"""
(()=>{const L=[],T=window.__T={config:{boot:{on:false}},boardList:{caleb:{name:'caleb'}},boards:{caleb:Object.assign({page:'score',scoreA:3,scoreB:1,nameA:'CALEB',nameB:'CHAT',gOn:true,gMode:'always',gCur:1100,gGoal:1200,lowN:'2xalsocaleb',lowR:'twitch.tv',gChan:'2xalsocaleb'},window.__B||{})},'.info':{connected:true,serverTimeOffset:0}};window.__W=[];
const ts=v=>v&&v['.sv']?Date.now():v,get=p=>p.split('/').filter(Boolean).reduce((o,k)=>o==null?null:o[k],T),set=(p,v)=>{const k=p.split('/').filter(Boolean),l=k.pop();let o=T;k.forEach(x=>o=o[x]=o[x]&&typeof o[x]==='object'?o[x]:{});if(v===null)delete o[l];else o[l]=ts(v)};
const cp=v=>v==null?null:JSON.parse(JSON.stringify(v)),snap=p=>({val:()=>cp(get(p)),exists:()=>get(p)!=null,key:p.split('/').pop()}),fire=()=>L.slice().forEach(l=>l.cb(snap(l.p)));
const ref=p=>({key:(p||'').split('/').pop(),on(e,cb){const l={p,cb};L.push(l);setTimeout(()=>cb(snap(p)),5);return cb},off(e,cb){for(let i=L.length;i--;)if(L[i].p===p&&(!cb||L[i].cb===cb))L.splice(i,1)},once:async()=>snap(p),set:async v=>{set(p,v);fire()},update:async o=>{window.__W.push(cp(o));Object.keys(o).forEach(k=>set((p?p+'/':'')+k,o[k]));setTimeout(fire,5)},remove:async()=>{set(p,null);fire()},push:v=>{const r=ref(p+'/'+Math.random().toString(36).slice(2));if(v)r.set(v);return Object.assign(Promise.resolve(r),r)},child:c=>ref(p+'/'+c),transaction:async f=>{set(p,f(cp(get(p))));fire()},onDisconnect:()=>({remove:async()=>{},set:async()=>{},cancel:async()=>{}}),orderByChild(){return this},limitToLast(){return this}});
const auth={onAuthStateChanged(cb){setTimeout(()=>cb({uid:ADMIN_UID,displayName:'Test',email:'t@t',photoURL:''}),20)},signOut(){},signInWithPopup:async()=>{}};
const db=()=>({ref:p=>ref(p||'')});db.ServerValue={TIMESTAMP:{'.sv':'timestamp'}};const au=()=>auth;au.GoogleAuthProvider=function(){this.setCustomParameters=()=>{}};
window.firebase={initializeApp(){},database:db,auth:au};})();"""
def panel(b,port,B=None,w=1400,h=1000,reduce=False):
    c=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce' if reduce else 'no-preference',service_workers='block');p=c.new_page();p.errs=[]
    p.route('**/*',lambda r:(r.fulfill(body=CSTUB if 'app-compat' in r.request.url else '',content_type='text/javascript') if 'gstatic' in r.request.url else (r.continue_() if '127.0.0.1' in r.request.url else r.abort())))
    p.on('pageerror',lambda e:p.errs.append(str(e)));p.add_init_script("window.__B="+json.dumps(B or {})+";try{localStorage.setItem('ovl_seen','1')}catch(e){}")
    p.goto(f'http://127.0.0.1:{port}/control.html');p.wait_for_timeout(1500)
    for _ in range(12):
        if p.evaluate("()=>getComputedStyle(document.getElementById('shell')).display!=='none'&&getComputedStyle(document.getElementById('boot')).display==='none'"):break
        p.evaluate("()=>{try{if(document.getElementById('bTap').offsetParent)startIntro();else skipNow()}catch(e){}}");p.wait_for_timeout(700)
    p.evaluate("()=>{if(!BID)loadBoard('caleb')}");p.wait_for_timeout(900);return p
