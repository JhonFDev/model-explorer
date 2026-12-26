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

    // Context availability filter
    const hasInput = (model.contextWindow ?? 0) > 0;
    const hasOutput = (model.maxTokens ?? 0) > 0;

    switch (filters.contextFilter) {
      case 'input-output':
        if (!(hasInput && hasOutput)) return false;
        break;
      case 'input':
        if (!hasInput) return false;
        break;
      case 'output':
        if (!hasOutput) return false;
        break;
      case 'none':
        if (hasInput || hasOutput) return false;
        break;
      case 'any':
      default:
        break;
    }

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
