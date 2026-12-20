/**
 * useModels Hook
 * Manages model data, filtering, and categorization
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import type {
  ModelFilters,
  ModelsState,
} from '../types/models';
import { processModels } from '../services/modelStore';

const DEFAULT_FILTERS: ModelFilters = {
  providers: [],
  costCategories: ['free', 'paid'],
  capabilities: [],
  minContextWindow: undefined,
  maxCostPer1kTokens: undefined,
  searchQuery: '',
};

export function useModels(): ModelsState & {
  refresh: () => Promise<void>;
  setFilters: (filters: Partial<ModelFilters>) => void;
  clearFilters: () => void;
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

  const loadModels = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: undefined }));

    // Fallback for browser dev (no Electron)
    if (!window.electronAPI) {
      console.warn('[useModels] electronAPI not available, using mock data');
      const mockResponse = await loadMockModels();
      if (!mockResponse.valid || !mockResponse.data) {
        throw new Error(mockResponse.errors?.join(', ') || 'Failed to load mock models');
      }
      const { providers, allModels, stats } = processModels(mockResponse.data);
      setState(prev => ({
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

      setState(prev => ({
        ...prev,
        providers,
        allModels,
        filteredModels: allModels,
        loading: false,
        error: response.errors.length > 0 ? response.errors.join('; ') : undefined,
        stats,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Unknown error loading models',
      }));
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadModels();
  }, [loadModels]);

  // Filter models
  const filteredModels = useMemo(() => {
    const { allModels, filters } = state;
    return allModels.filter(model => {
      // Provider filter
      if (filters.providers?.length && !filters.providers.includes(model.providerId)) {
        return false;
      }

      // Cost category filter
      if (filters.costCategories?.length && !filters.costCategories.includes(model.costCategory)) {
        return false;
      }

      // Capabilities filter
      if (filters.capabilities?.length) {
        const modelCaps = [
          model.capabilities.text && 'text',
          model.capabilities.image && 'image',
          model.capabilities.audio && 'audio',
          model.capabilities.reasoning && 'reasoning',
        ].filter(Boolean) as ('text' | 'image' | 'audio' | 'reasoning')[];

        if (!filters.capabilities.every(cap => modelCaps.includes(cap))) {
          return false;
        }
      }

      // Context window filter
      if (filters.minContextWindow && (model.contextWindow ?? 0) < filters.minContextWindow) {
        return false;
      }

      // Cost filter
      if (filters.maxCostPer1kTokens && model.estimatedCostPer1kTokens &&
          model.estimatedCostPer1kTokens > filters.maxCostPer1kTokens) {
        return false;
      }

      // Search query
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        const nameMatch = model.name.toLowerCase().includes(query);
        const providerMatch = model.providerId.toLowerCase().includes(query);
        const capsMatch = Object.entries(model.capabilities)
          .filter(([, v]) => v)
          .some(([k]) => k.toLowerCase().includes(query));
        if (!nameMatch && !providerMatch && !capsMatch) {
          return false;
        }
      }

      return true;
    });
  }, [state.allModels, state.filters]);

  // Update filtered models when filters change
  useEffect(() => {
    setState(prev => ({ ...prev, filteredModels }));
  }, [filteredModels]);

  const setFilters = useCallback((newFilters: Partial<ModelFilters>) => {
    setState(prev => ({
      ...prev,
      filters: { ...prev.filters, ...newFilters },
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setState(prev => ({
      ...prev,
      filters: DEFAULT_FILTERS,
    }));
  }, []);

  const refresh = useCallback(async () => {
    await loadModels();
  }, [loadModels]);

  return {
    ...state,
    refresh,
    setFilters,
    clearFilters,
  };
}

// Mock data for browser development (without Electron)
async function loadMockModels(): Promise<{ valid: boolean; data?: any; errors?: string[] }> {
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
            id: 'claude-opus-4.5',
            name: 'Claude Opus 4.5',
            api: 'anthropic-messages',
            provider: 'openrouter',
            baseUrl: 'https://openrouter.ai/api/v1',
            reasoning: true,
            input: ['text', 'image'],
            cost: { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
            contextWindow: 200000,
            maxTokens: 64000,
            compat: { supportsReasoningEffort: true, thinkingFormat: 'anthropic' },
            type: 'chat',
          },
          {
            id: 'gpt-4o',
            name: 'GPT-4o',
            api: 'openai-completions',
            provider: 'openrouter',
            baseUrl: 'https://openrouter.ai/api/v1',
            reasoning: false,
            input: ['text', 'image'],
            cost: { input: 2.5, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
            contextWindow: 128000,
            maxTokens: 16384,
            compat: {},
            type: 'chat',
          },
          {
            id: 'gemini-1.5-pro',
            name: 'Gemini 1.5 Pro',
            api: 'openai-completions',
            provider: 'openrouter',
            baseUrl: 'https://openrouter.ai/api/v1',
            reasoning: false,
            input: ['text', 'image'],
            cost: { input: 1.5, output: 7.5, cacheRead: 0.075, cacheWrite: 0 },
            contextWindow: 1048576,
            maxTokens: 65536,
            compat: {},
            type: 'chat',
          },
          {
            id: 'deepseek-v4',
            name: 'DeepSeek V4 Flash',
            api: 'openai-completions',
            provider: 'openrouter',
            baseUrl: 'https://openrouter.ai/api/v1',
            reasoning: true,
            input: ['text'],
            cost: { input: 0.0458, output: 0.27, cacheRead: 0.035, cacheWrite: 0 },
            contextWindow: 1048576,
            maxTokens: 943718,
            compat: {},
            type: 'chat',
          },
        ],
      },
    },
    errors: [],
  };
}