/**
 * Model Explorer — Main Process
 * Handles file I/O, IPC, and window management
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import started from 'electron-squirrel-startup';
import { loadModelsStore as validateModelsStore, RawModelsStoreSchema, type ValidationResult } from './renderer/services/modelStore';
import type { RawModelsStore } from './renderer/types/models';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#070a14',
      symbolColor: '#eef1f8',
      height: 40,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    backgroundColor: '#070a14',
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }
};

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// === IPC Handlers ===

/**
 * Get models from Gentle Shell's models-store.json
 */
ipcMain.handle('getModels', async (): Promise<ValidationResult> => {
  try {
    // Try multiple possible locations for models-store.json
    const possiblePaths = [
      // Windows: Gentle Shell GPUI (new location)
      path.join(process.env.USERPROFILE || '', '.gentle-shell', 'agent', 'models-store.json'),
      // Windows default (old location)
      path.join(process.env.APPDATA || '', 'gentle-shell-gpui', 'agent', 'models-store.json'),
      // Linux/macOS default
      path.join(process.env.HOME || '', '.config', 'gentle-shell-gpui', 'agent', 'models-store.json'),
      // Portable install (relative to app)
      path.join(process.resourcesPath, 'models-store.json'),
    ];

    let rawData: string | null = null;
    let usedPath = '';

    for (const p of possiblePaths) {
      try {
        rawData = await fs.readFile(p, 'utf-8');
        usedPath = p;
        break;
      } catch {
        // Try next path
      }
    }

    if (!rawData) {
      return {
        valid: false,
        errors: ['models-store.json not found. Configure API keys in Gentle Shell GPUI first.'],
      };
    }

    console.log(`[Main] Loaded models from: ${usedPath}`);

    // Parse JSON
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawData);
    } catch (e) {
      return {
        valid: false,
        errors: [`Failed to parse models-store.json: ${e instanceof Error ? e.message : 'Invalid JSON'}`],
      };
    }

    // Validate with Zod
    const validation = await validateModelsStore();
    // Note: validateModelsStore in renderer calls IPC again - we need to validate here directly
    // Let's re-implement validation in main to avoid circular IPC

    // For now, return the raw parsed data and let renderer validate
    // Actually, we should validate here and return structured data
    const result = RawModelsStoreSchema.safeParse(parsed);

    if (!result.success) {
      const errors = result.error.issues.map(e => `${e.path.join('.')}: ${e.message}`);
      console.warn('[Main] Models validation warnings:', errors);
      // Still return data but with warnings
      return {
        valid: true,
        data: parsed as RawModelsStore,
        errors,
      };
    }

    return {
      valid: true,
      data: result.data as RawModelsStore,
      errors: [],
    };
  } catch (error) {
    console.error('[Main] Error loading models:', error);
    return {
      valid: false,
      errors: [error instanceof Error ? error.message : 'Unknown error loading models'],
    };
  }
});

/**
 * Get theme configuration from Gentle Shell settings
 */
ipcMain.handle('getTheme', async () => {
  try {
    const possiblePaths = [
      path.join(process.env.APPDATA || '', 'gentle-shell-gpui', 'settings.json'),
      path.join(process.env.HOME || '', '.config', 'gentle-shell-gpui', 'settings.json'),
    ];

    let settings: { theme?: string } | null = null;
    for (const p of possiblePaths) {
      try {
        const data = await fs.readFile(p, 'utf-8');
        settings = JSON.parse(data);
        break;
      } catch {
        // Try next
      }
    }

    const themeName = settings?.theme || 'Aurora';

    // If Aurora, load theme tokens
    if (themeName === 'Aurora') {
      const themePaths = [
        path.join(process.env.APPDATA || '', 'gentle-shell-gpui', 'themes', 'aurora.json'),
        path.join(process.env.HOME || '', '.config', 'gentle-shell-gpui', 'themes', 'aurora.json'),
        path.join(process.resourcesPath, 'aurora.json'),
      ];

      let themeData: any = null;
      for (const p of themePaths) {
        try {
          const data = await fs.readFile(p, 'utf-8');
          themeData = JSON.parse(data);
          break;
        } catch {
          // Try next
        }
      }

      // Also try to load scene
      let sceneCode: string | undefined;
      if (themeData?.background?.scene) {
        const scenePaths = [
          path.join(path.dirname(themePaths[0]), themeData.background.scene),
          path.join(path.dirname(themePaths[1]), themeData.background.scene),
          path.join(process.resourcesPath, themeData.background.scene),
        ];
        for (const p of scenePaths) {
          try {
            sceneCode = await fs.readFile(p, 'utf-8');
            break;
          } catch {
            // Try next
          }
        }
      }

      return {
        theme: themeName,
        tokens: themeData,
        sceneCode,
      };
    }

    return { theme: themeName, tokens: null, sceneCode: undefined };
  } catch (error) {
    console.error('[Main] Error loading theme:', error);
    return { theme: 'Aurora', tokens: null, sceneCode: undefined, error: String(error) };
  }
});