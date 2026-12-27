/**
 * Model Overrides Service
 * Persists manual per-model overrides (cost category, capabilities, hidden) in localStorage.
 * Keyed by model.id so overrides survive app reloads and model list refreshes.
 */

import type {
  ModelHealthStatus,
  ModelOverride,
  ModelOverridesStore,
} from '../types/models';

const STORAGE_KEY = 'model-explorer:model-overrides';

/**
 * Read all overrides from localStorage.
 */
export function loadOverrides(): ModelOverridesStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ModelOverridesStore;
    return parsed ?? {};
  } catch {
    return {};
  }
}

/**
 * Save all overrides to localStorage.
 */
export function saveOverrides(store: ModelOverridesStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // localStorage may be unavailable in some environments; fail silently.
  }
}

/**
 * Get the override for a single model.
 */
export function getOverride(modelId: string): ModelOverride | undefined {
  return loadOverrides()[modelId];
}

/**
 * Set (merge) the override for a single model.
 */
export function setOverride(modelId: string, override: Partial<ModelOverride>): void {
  const store = loadOverrides();
  const existing = store[modelId] ?? {};
  store[modelId] = { ...existing, ...override };
  saveOverrides(store);
}

/**
 * Remove the override for a single model (reset to provider data).
 */
export function removeOverride(modelId: string): void {
  const store = loadOverrides();
  delete store[modelId];
  saveOverrides(store);
}

/**
 * Clear all overrides.
 */
export function clearAllOverrides(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // fail silently
  }
}

/**
 * Toggle the favorite flag for a single model.
 */
export function toggleFavorite(modelId: string): boolean {
  const store = loadOverrides();
  const existing = store[modelId] ?? {};
  const next = !existing.favorite;
  store[modelId] = { ...existing, favorite: next };
  saveOverrides(store);
  return next;
}

/**
 * Get the favorite flag for a single model.
 */
export function isFavorite(modelId: string): boolean {
  return !!loadOverrides()[modelId]?.favorite;
}

/**
 * Set the health status for a single model.
 */
export function setHealth(
  modelId: string,
  health: ModelHealthStatus,
  opts?: { lastErrorAt?: string; lastErrorMessage?: string },
): void {
  const store = loadOverrides();
  const existing = store[modelId] ?? {};
  store[modelId] = {
    ...existing,
    health,
    lastErrorAt: opts?.lastErrorAt ?? existing.lastErrorAt,
    lastErrorMessage: opts?.lastErrorMessage ?? existing.lastErrorMessage,
  };
  saveOverrides(store);
}

/**
 * Reset the health status for a single model (back to healthy).
 */
export function resetHealth(modelId: string): void {
  const store = loadOverrides();
  const existing = store[modelId] ?? {};
  store[modelId] = {
    ...existing,
    health: 'healthy',
    lastErrorAt: undefined,
    lastErrorMessage: undefined,
  };
  saveOverrides(store);
}

/**
 * Get the health status for a single model (defaults to 'healthy').
 */
export function getHealth(modelId: string): ModelHealthStatus {
  return loadOverrides()[modelId]?.health ?? 'healthy';
}

/**
 * Get all favorite model IDs.
 */
export function getFavoriteIds(): string[] {
  const store = loadOverrides();
  return Object.entries(store)
    .filter(([, override]) => override.favorite)
    .map(([id]) => id);
}

/**
 * Get all models with a non-healthy status.
 */
export function getUnhealthyIds(): string[] {
  const store = loadOverrides();
  return Object.entries(store)
    .filter(
      ([, override]) =>
        override.health && override.health !== 'healthy',
    )
    .map(([id]) => id);
}