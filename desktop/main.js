/* Overlay Control as a Windows app. It opens the live website, so every update you push shows up here automatically. */
const { app, BrowserWindow, shell, session, ipcMain, screen, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');

const SITE = 'https://corbinplayz.github.io/Overlay/';
const HOST = new URL(SITE).host;
// Google refuses sign-in from apps that say "Electron", so present as plain Chrome.
const UA = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;

if (!app.requestSingleInstanceLock()) app.quit();

let win = null, widget = null, widgetPinned = true;
const WP = { contextIsolation: true, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') };
const stateFile = () => path.join(app.getPath('userData'), 'widget.json');
const readState = () => { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch (e) { return {}; } };
const writeState = o => { try { fs.writeFileSync(stateFile(), JSON.stringify(Object.assign(readState(), o))); } catch (e) {} };
function toggleWidget() {
  if (widget) { widget.close(); return false; }
  const st = readState(), wa = screen.getPrimaryDisplay().workArea, b = st.bounds || { x: wa.x + wa.width - 350, y: wa.y + 60, width: 330, height: 720 };
  widgetPinned = st.pinned !== false;
  widget = new BrowserWindow({ x: b.x, y: b.y, width: b.width, height: b.height, minWidth: 260, minHeight: 360, frame: false, resizable: true, skipTaskbar: true, alwaysOnTop: widgetPinned, backgroundColor: '#050914', title: 'Remote', webPreferences: WP });
  widget.webContents.setUserAgent(UA);
  widget.loadURL(SITE + 'remote.html?mini=1&win=1&widget=1');
  const keep = () => { if (widget) writeState({ bounds: widget.getBounds() }); };
  widget.on('moved', keep); widget.on('resized', keep); widget.on('closed', () => { widget = null; });
  return true;
}
ipcMain.handle('w:toggle', () => toggleWidget());
ipcMain.handle('w:pin', (e, v) => { widgetPinned = v; writeState({ pinned: v }); if (widget) widget.setAlwaysOnTop(v); return v; });
ipcMain.handle('w:close', () => { if (widget) widget.close(); });
ipcMain.handle('as:get', () => app.getLoginItemSettings().openAtLogin);
ipcMain.handle('as:set', (e, v) => { app.setLoginItemSettings({ openAtLogin: v }); return app.getLoginItemSettings().openAtLogin; });
ipcMain.handle('hk:set', (e, map) => {   // global hotkeys: work while another program (a game) is in front
  globalShortcut.unregisterAll(); const failed = [];
  Object.entries(map || {}).forEach(([id, acc]) => { if (!acc) return; let ok = false; try { ok = globalShortcut.register(acc, () => { if (win) win.webContents.send('hk', id); }); } catch (er) {} if (!ok) failed.push(id); });
  return failed;
});
app.on('will-quit', () => globalShortcut.unregisterAll());
ipcMain.handle('top:set', (e, v) => { if (win) win.setAlwaysOnTop(v); return v; });
function make() {
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 420, minHeight: 520, title: 'Overlay Control', backgroundColor: '#050914',
    icon: path.join(__dirname, 'build', 'icon.png'), autoHideMenuBar: true,
    webPreferences: WP
  });
  win.setMenuBarVisibility(false);
  win.webContents.setUserAgent(UA);
  win.loadURL(SITE + 'control.html');
  win.on('closed', () => { win = null; });

  win.webContents.setWindowOpenHandler(({ url, features }) => {
    let u; try { u = new URL(url); } catch (e) { return { action: 'deny' }; }
    // The Remote pop-out: a small window that stays on top of the game and OBS.
    if (u.host === HOST && /remote\.html/.test(u.pathname)) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 330, height: 720, alwaysOnTop: true, autoHideMenuBar: true, title: 'Remote', icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: WP } };
    }
    // Google sign-in opens a pop-up; keep it inside the app so it can hand the result back.
    if (/(^|\.)(google\.com|googleapis\.com|firebaseapp\.com|gstatic\.com|twitch\.tv)$/.test(u.hostname) || u.host === HOST) return { action: 'allow' };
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
