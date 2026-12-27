import http.server,threading,functools,json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
def serve(root='/home/claude/overlay'):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=s.serve_forever,daemon=True).start();return s.server_address[1]
STUB="""window.firebase={initializeApp(){},database(){return{ref(p){return{on(e,cb){if(p==='.info/serverTimeOffset')return;window.push=s=>{window.__S=Object.assign({},window.__S,s);cb({val:()=>window.__S,exists:()=>true})};setTimeout(()=>push({}),20)}}}}}};"""
def route(p):
    p.route('**/*',lambda r:(r.fulfill(body=STUB if 'app-compat' in r.request.url else '',content_type='text/javascript') if 'gstatic' in r.request.url else (r.continue_() if '127.0.0.1' in r.request.url else r.abort())))
def board(b,port,state,q='&cine=0'):
    p=b.new_page(viewport={'width':1920,'height':1080});route(p);p.errs=[];p.on('pageerror',lambda e:p.errs.append(str(e)))
    p.add_init_script("window.__S="+json.dumps(state));p.goto(f'http://127.0.0.1:{port}/board.html?id=t{q}');p.wait_for_timeout(700)
    p.evaluate("()=>{document.body.style.background='linear-gradient(#5b7f95,#2f4a3f)'}");return p
