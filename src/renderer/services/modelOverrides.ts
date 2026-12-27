/**
 * Model Overrides Service
 * Persists manual per-model overrides (cost category, capabilities, hidden) in localStorage.
 * Keyed by model.id so overrides survive app reloads and model list refreshes.
 */

import type { ModelOverride, ModelOverridesStore } from '../types/models';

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
