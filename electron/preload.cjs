const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('meerashDesktop', {
  platform: process.platform,
  isDesktopApp: true
});
