const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('overlayApp', {
  desktop: true,
  autoStart: { get: () => ipcRenderer.invoke('as:get'), set: v => ipcRenderer.invoke('as:set', !!v) },
  onTop: v => ipcRenderer.invoke('top:set', !!v),
  widget: { toggle: () => ipcRenderer.invoke('w:toggle'), pin: v => ipcRenderer.invoke('w:pin', !!v), close: () => ipcRenderer.invoke('w:close') }
});
