const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

let mainWindow = null;
let embeddedServer = null;
let lastStartupError = null;

// Prevent duplicate desktop application & embedded server processes
const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

async function stopEmbeddedServer() {
  if (embeddedServer && embeddedServer.listening) {
    await new Promise((resolve) => {
      try {
        embeddedServer.close(() => resolve());
      } catch (e) {
        resolve();
      }
    });
    embeddedServer = null;
  }
}

async function resolveDesktopUrl() {
  if (process.env.MEERASH_DESKTOP_URL) {
    return process.env.MEERASH_DESKTOP_URL;
  }
  try {
    process.env.NODE_ENV = 'test';
    const serverPath = path.join(__dirname, '..', 'server.js');
    const mod = await import(pathToFileURL(serverPath).href);
    if (mod && mod.server) {
      embeddedServer = mod.server;
      await new Promise((resolve, reject) => {
        if (embeddedServer.listening) return resolve();
        const onError = (err) => {
          embeddedServer.removeListener('listening', onListening);
          reject(err);
        };
        const onListening = () => {
          embeddedServer.removeListener('error', onError);
          resolve();
        };
        embeddedServer.once('error', onError);
        embeddedServer.once('listening', onListening);
        // Bind strictly to 127.0.0.1 on an available ephemeral port (0)
        embeddedServer.listen(0, '127.0.0.1');
      });
      const addr = embeddedServer.address();
      if (addr && addr.port) {
        lastStartupError = null;
        return `http://127.0.0.1:${addr.port}`;
      }
    }
  } catch (err) {
    lastStartupError = err ? (err.stack || err.message || String(err)) : 'Unknown embedded server startup error';
    console.error('[MEERASH Desktop] Embedded server startup failed:', lastStartupError);
  }
  return null;
}

async function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 640,
    backgroundColor: '#07070b',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const targetUrl = await resolveDesktopUrl();
  if (targetUrl) {
    await mainWindow.loadURL(targetUrl);
  } else {
    const errMsg = lastStartupError || 'Failed to start embedded local server on 127.0.0.1.';
    try {
      dialog.showErrorBox('MEERASH CHESS — Startup Diagnostic Error', errMsg);
    } catch (e) {}
    const diagnosticHtml = `<!DOCTYPE html><html><body style="background:#07070b;color:#f5d061;font-family:sans-serif;padding:32px;"><h2>MEERASH CHESS — Embedded Server Diagnostic</h2><p>Could not initialize local server on 127.0.0.1.</p><pre style="color:#ff6b6b;background:#12121a;padding:16px;border-radius:8px;white-space:pre-wrap;">${String(errMsg).replace(/[<>&]/g, '')}</pre></body></html>`;
    await mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(diagnosticHtml)}`);
  }
}

if (hasSingleInstanceLock) {
  app.whenReady().then(async () => {
    await createMainWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
  });

  app.on('before-quit', () => {
    stopEmbeddedServer();
  });

  app.on('window-all-closed', async () => {
    await stopEmbeddedServer();
    if (process.platform !== 'darwin') app.quit();
  });
}
