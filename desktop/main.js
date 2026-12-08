/* Overlay Control as a Windows app. It opens the live website, so every update you push shows up here automatically. */
const { app, BrowserWindow, shell, session } = require('electron');
const path = require('path');

const SITE = 'https://corbinplayz.github.io/Overlay/';
const HOST = new URL(SITE).host;
// Google refuses sign-in from apps that say "Electron", so present as plain Chrome.
const UA = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;

if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
function make() {
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 420, minHeight: 520, title: 'Overlay Control', backgroundColor: '#050914',
    icon: path.join(__dirname, 'build', 'icon.png'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false }
  });
  win.setMenuBarVisibility(false);
  win.webContents.setUserAgent(UA);
  win.loadURL(SITE + 'control.html');
  win.on('closed', () => { win = null; });

  win.webContents.setWindowOpenHandler(({ url, features }) => {
    let u; try { u = new URL(url); } catch (e) { return { action: 'deny' }; }
    // The Remote pop-out: a small window that stays on top of the game and OBS.
    if (u.host === HOST && /remote\.html/.test(u.pathname)) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 330, height: 720, alwaysOnTop: true, autoHideMenuBar: true, title: 'Remote', icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false } } };
    }
    // Google sign-in opens a pop-up; keep it inside the app so it can hand the result back.
    if (/(^|\.)(google\.com|googleapis\.com|firebaseapp\.com|gstatic\.com)$/.test(u.hostname) || u.host === HOST) return { action: 'allow' };
    shell.openExternal(url); return { action: 'deny' };
  });
  win.webContents.on('did-create-window', w => { w.webContents.setUserAgent(UA); w.setMenuBarVisibility(false); });
  win.webContents.on('did-fail-load', (e, code, desc, url, main) => {
    if (!main || code === -3) return;
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<body style="margin:0;display:grid;place-items:center;height:100vh;background:#050914;color:#e8f6ff;font:18px Segoe UI,Arial"><div style="text-align:center"><p>Can\'t reach the site. Check the internet connection.</p><button style="font:inherit;padding:10px 18px" onclick="location.href=\'' + SITE + 'control.html\'">Try again</button></div></body>'));
  });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  session.defaultSession.setUserAgent(UA);
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(['clipboard-sanitized-write', 'fullscreen', 'media', 'notifications'].includes(perm)));
  make();
  app.on('activate', () => { if (!win) make(); });
});
app.on('window-all-closed', () => app.quit());
