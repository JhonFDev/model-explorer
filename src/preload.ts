/**
 * Model Explorer — Preload Script
 * Secure context bridge exposing typed APIs to renderer
 */

import { contextBridge, ipcRenderer } from 'electron';
import type { ValidationResult, AuroraThemeTokens } from './renderer/types/models';

contextBridge.exposeInMainWorld('electronAPI', {
  /**
   * Get models from Gentle Shell's models-store.json
   */
  getModels: (): Promise<ValidationResult> =>
    ipcRenderer.invoke('getModels'),

  /**
   * Get theme configuration (Aurora tokens + scene)
   */
  getTheme: (): Promise<{
    theme: string;
    tokens: AuroraThemeTokens | null;
    sceneCode?: string;
    error?: string;
  }> => ipcRenderer.invoke('getTheme'),
});

// Type declaration for renderer
declare global {
  interface Window {
    electronAPI: {
      getModels: () => Promise<ValidationResult>;
      getTheme: () => Promise<{
        theme: string;
        tokens: AuroraThemeTokens | null;
        sceneCode?: string;
        error?: string;
      }>;
    };
  }
}