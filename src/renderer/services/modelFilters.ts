/**
 * Model Filters Service
 * Pure filtering over the loaded model list (extracted from useModels)
 */

import type { Model, ModelFilters } from '../types/models';

/**
 * Apply the active filters to a model list.
 * Pure function: no React, no state — each filter rule is independent and
 * the checks run in a fixed order (provider, cost category, capabilities,
 * context window, cost per 1K, search query).
 */
export function applyFilters(models: Model[], filters: ModelFilters): Model[] {
  return models.filter((model) => {
    // Provider filter
    if (
      filters.providers?.length &&
      !filters.providers.includes(model.providerId)
    ) {
      return false;
    }

    // Cost category filter
    if (
      filters.costCategories?.length &&
      !filters.costCategories.includes(model.costCategory)
    ) {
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

      if (!filters.capabilities.every((cap) => modelCaps.includes(cap))) {
        return false;
      }
    }

    // Context window filter
    if (
      filters.minContextWindow &&
      (model.contextWindow ?? 0) < filters.minContextWindow
    ) {
      return false;
    }

    // Context availability filter (implicit and permanent)
    // Only models with valid numeric input and output context (> 0) are listed.
    // Models with null/undefined/0/'-'/'—'/'' context or output are always excluded.
    const hasValidContext = (model.contextWindow ?? 0) > 0;
    const hasValidOutput = (model.maxTokens ?? 0) > 0;
    if (!(hasValidContext && hasValidOutput)) return false;

    // Cost filter
    if (
      filters.maxCostPer1kTokens &&
      model.estimatedCostPer1kTokens &&
      model.estimatedCostPer1kTokens > filters.maxCostPer1kTokens
    ) {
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
}
