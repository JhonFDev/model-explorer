/**
 * useModels Hook
 * Manages model data, filtering, and categorization.
 * Integrates per-model manual overrides (cost category, capabilities, hidden)
 * persisted in localStorage via modelOverrides service.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import type {
  Model,
  ModelFilters,
  ModelsState,
  ModelOverride,
  ModelCostOverride,
  CostCategory,
  CapabilityFlags,
} from '../types/models';
import { processModels } from '../services/modelStore';
import { applyFilters } from '../services/modelFilters';
import {
  loadOverrides,
  saveOverrides,
  setOverride,
  removeOverride,
} from '../services/modelOverrides';

const DEFAULT_FILTERS: ModelFilters = {
  providers: [],
  // Empty means "no cost filter" (applyFilters skips the rule for an empty
  // list). The Toolbar toggle then isolates a category on the first click
  // and clears the filter on the second click, instead of starting with both
  // categories pre-selected and removing one on the first click.
  costCategories: [],
  capabilities: [],
  minContextWindow: undefined,
  maxCostPer1kTokens: undefined,
  searchQuery: '',
};

/**
 * Return the effective cost category for a model, applying manual override
 * if one exists. Falls back to the provider-reported costCategory.
 */
function effectiveCostCategory(model: Model, overrides: Record<string, ModelOverride>): CostCategory {
  const override = overrides[model.id];
  if (override?.cost === 'paid') return 'paid';
  if (override?.cost === 'free') return 'free';
  return model.costCategory;
}

/**
 * Return the effective capability flags for a model, applying manual
 * overrides. A capability overridden to 'disabled' is treated as false.
 */
function effectiveCapabilities(
  model: Model,
  overrides: Record<string, ModelOverride>,
): CapabilityFlags {
  const override = overrides[model.id];
  const caps = override?.capabilities;
  if (!caps) return model.capabilities;

  return {
    text: caps.text === 'disabled' ? false : model.capabilities.text,
    image: caps.image === 'disabled' ? false : model.capabilities.image,
    audio: caps.audio === 'disabled' ? false : model.capabilities.audio,
    reasoning: caps.reasoning === 'disabled' ? false : model.capabilities.reasoning,
    tools: caps.tools === 'disabled' ? false : model.capabilities.tools,
  };
}

/**
 * Return true if the model is hidden by manual override.
 */
function isHidden(model: Model, overrides: Record<string, ModelOverride>): boolean {
  return !!overrides[model.id]?.hidden;
}



export function useModels(): ModelsState & {
  refresh: () => Promise<void>;
  setFilters: (filters: Partial<ModelFilters>) => void;
  clearFilters: () => void;
  setModelOverride: (
    modelId: string,
    override: Partial<ModelOverride>,
  ) => void;
  resetModelOverride: (modelId: string) => void;
  getModelOverride: (modelId: string) => ModelOverride | undefined;
  effectiveModelCost: (modelId: string) => CostCategory;
} {
  const [state, setState] = useState<ModelsState>({
    providers: [],
    allModels: [],
    filteredModels: [],
    filters: DEFAULT_FILTERS,
    loading: true,
    error: undefined,
    // Stats start at 0, only populate after load
    stats: { free: 0, paid: 0, total: 0 },
  });

  const [overrides, setOverridesState] = useState<Record<string, ModelOverride>>({});

  // Load persisted overrides on init
  useEffect(() => {
    setOverridesState(loadOverrides());
  }, []);

  const loadModels = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: undefined }));

    // Fallback for browser dev (no Electron)
    if (!window.electronAPI) {
      console.warn('[useModels] electronAPI not available, using mock data');
      const mockResponse = await loadMockModels();
      if (!mockResponse.valid || !mockResponse.data) {
        throw new Error(
          mockResponse.errors?.join(', ') || 'Failed to load mock models',
        );
      }
      const { providers, allModels, stats } = processModels(mockResponse.data);
      setState((prev) => ({
        ...prev,
        providers,
        allModels,
        filteredModels: allModels,
        loading: false,
        error: undefined,
        stats,
      }));
      return;
    }

    try {
      const response = await window.electronAPI.getModels();

      if (!response.valid || !response.data) {
        throw new Error(response.errors.join(', ') || 'Failed to load models');
      }

      const rawStore = response.data as Record<string, any>;
      const { providers, allModels, stats } = processModels(rawStore);

      setState((prev) => ({
        ...prev,
        providers,
        allModels,
        filteredModels: allModels,
        loading: false,
        error:
          response.errors.length > 0 ? response.errors.join('; ') : undefined,
        stats,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : 'Unknown error loading models',
      }));
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadModels();
  }, [loadModels]);

  // Derive filtered models: apply provider filters, strip hidden overrides,
  // and deduplicate by model.id so the same model from multiple providers
  // never appears twice in the visible list.
  const filteredModels = useMemo(() => {
    const filtered = applyFilters(state.allModels, state.filters, overrides);
    const visible = filtered.filter((m) => !isHidden(m, overrides));
    const seen = new Set<string>();
    return visible.filter((m) => {
      if (seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });
  }, [state.allModels, state.filters, overrides]);

  // Stats recalculated from the filtered (visible) set so counters match
  // exactly what Cards / Table / Compare render on screen.
  const stats = useMemo(() => {
    const free = filteredModels.filter(
      (m) => effectiveCostCategory(m, overrides) === 'free',
    ).length;
    const paid = filteredModels.filter(
      (m) => effectiveCostCategory(m, overrides) === 'paid',
    ).length;
    return { free, paid, total: filteredModels.length };
  }, [filteredModels, overrides]);

  const setFilters = useCallback((newFilters: Partial<ModelFilters>) => {
    setState((prev) => ({
      ...prev,
      filters: { ...prev.filters, ...newFilters },
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setState((prev) => ({
      ...prev,
      filters: DEFAULT_FILTERS,
    }));
  }, []);

  const setModelOverride = useCallback(
    (modelId: string, override: Partial<ModelOverride>) => {
      setOverride(modelId, override);
      setOverridesState((prev) => {
        const next = { ...prev };
        const existing = next[modelId] ?? {};
        next[modelId] = { ...existing, ...override };
        return next;
      });
    },
    [],
  );

  const resetModelOverride = useCallback((modelId: string) => {
    removeOverride(modelId);
    setOverridesState((prev) => {
      const next = { ...prev };
      delete next[modelId];
      return next;
    });
  }, []);

  const getModelOverride = useCallback(
    (modelId: string) => overrides[modelId],
    [overrides],
  );

  const effectiveModelCost = useCallback(
    (modelId: string) => {
      const model = state.allModels.find((m) => m.id === modelId);
      if (!model) return 'free';
      return effectiveCostCategory(model, overrides);
    },
    [state.allModels, overrides],
  );

  const refresh = useCallback(async () => {
    await loadModels();
  }, [loadModels]);

  return {
    ...state,
    stats,
    refresh,
    setFilters,
    clearFilters,
    setModelOverride,
    resetModelOverride,
    getModelOverride,
    effectiveModelCost,
  };
}

// Mock data for browser development (without Electron)
async function loadMockModels(): Promise<{
  valid: boolean;
  data?: any;
  errors?: string[];
}> {
  // This mimics the structure from Gentle Shell's models-store.json
  return {
    valid: true,
    data: {
      nvidia: {
        models: [
          {
            id: 'nemotron-3-ultra',
            name: 'Nemotron 3 Ultra 550B A55B',
            api: 'openai-completions',
            provider: 'nvidia',
            baseUrl: 'https://integrate.api.nvidia.com/v1',
            reasoning: true,
            input: ['text'],
            cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
            contextWindow: 1000000,
            maxTokens: 65536,
            compat: {},
            type: 'chat',
          },
          {
            id: 'nemotron-3-nano',
            name: 'Nemotron 3 Nano Omni 30B',
            api: 'openai-completions',
            provider: 'nvidia',
            baseUrl: 'https://integrate.api.nvidia.com/v1',
            reasoning: true,
            input: ['text', 'image'],
            cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
            contextWindow: 256000,
            maxTokens: 65536,
            compat: {},
            type: 'chat',
          },
          {
            id: 'gemma-3-12b',
            name: 'Gemma 3 12B IT',
            api: 'openai-completions',
            provider: 'nvidia',
            baseUrl: 'https://integrate.api.nvidia.com/v1',
            reasoning: false,
            input: ['text', 'image'],
            cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
            contextWindow: 131072,
            maxTokens: 16384,
            compat: {},
            type: 'chat',
          },
        ],
      },
      openrouter: {
        models: [
          {
            id: 'auto-router',
            name: 'Auto Router',
            api: 'openai-completions',
            provider: 'openrouter',
            baseUrl: 'https://openrouter.ai/api/v1',
            reasoning: false,
            input: ['text'],
            cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
            contextWindow: 131072,
            maxTokens: 4096,
            compat: {},
            type: 'chat',
          },
        ],
      },
    },
  };
}
