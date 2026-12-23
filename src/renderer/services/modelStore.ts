/**
 * Model Store Service
 * Reads and parses models-store.json from Gentle Shell GPUI agent directory
 */

import { z } from 'zod';
import type {
  RawModel,
  RawProvider,
  RawModelsStore,
  Model,
  Provider,
  CostCategory,
  CapabilityFlags,
} from '../types/models';

// Zod schemas for validation
const CostSchema = z.object({
  input: z.number().min(0),
  output: z.number().min(0),
  cacheRead: z.number().min(0),
  cacheWrite: z.number().min(0),
  tiers: z.array(z.object({
    inputTokensAbove: z.number().min(0),
    input: z.number().min(0),
    output: z.number().min(0),
    cacheRead: z.number().min(0),
    cacheWrite: z.number().min(0),
  })).optional(),
});

const CompatFlagsSchema = z.object({
  supportsStore: z.boolean().optional(),
  supportsReasoningEffort: z.boolean().optional(),
  maxTokensField: z.string().optional(),
  supportsLongCacheRetention: z.boolean().optional(),
  supportsStrictMode: z.boolean().optional(),
  forceAdaptiveThinking: z.boolean().optional(),
  thinkingFormat: z.string().optional(),
  requiresReasoningContentOnAssistantMessages: z.boolean().optional(),
  supportsMidConvoEffort: z.boolean().optional(),
  supportsTemperature: z.boolean().optional(),
  sendSessionAffinityHeaders: z.boolean().optional(),
}).passthrough();

const InputLimitsSchema = z.object({
  images: z.object({
    resize: z.object({
      maxWidth: z.number().int().positive().max(4096),
      maxHeight: z.number().int().positive().max(4096),
      maxBytes: z.number().int().positive().max(10_000_000),
      jpegQuality: z.number().int().min(1).max(100),
    }),
  }).optional(),
}).optional();

const RawModelSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  api: z.string().min(1),
  provider: z.string().optional(),
  baseUrl: z.string().optional(),
  reasoning: z.boolean().optional(),
  input: z.array(z.enum(['text', 'image', 'audio'])).min(1),
  cost: CostSchema,
  contextWindow: z.number().int().positive().optional(),
  maxTokens: z.number().int().positive().optional(),
  headers: z.record(z.string(), z.string()).optional(),
  compat: CompatFlagsSchema.optional(),
  inputLimits: InputLimitsSchema,
  type: z.string().min(1),
});

const RawProviderSchema = z.object({
  models: z.array(RawModelSchema),
});

export const ModelsStoreSchema = z.record(z.string(), RawProviderSchema);
export const RawModelsStoreSchema = ModelsStoreSchema;
export const RawProviderSchemaExport = RawProviderSchema;
export const RawModelSchemaExport = RawModelSchema;

export type ValidationResult = {
  valid: boolean;
  data?: RawModelsStore;
  errors: string[];
};

/**
 * Categorize model cost: free if all cost fields are 0, paid otherwise
 */
export function categorizeCost(cost: RawModel['cost']): CostCategory {
  const total = cost.input + cost.output + cost.cacheRead + cost.cacheWrite;
  return total === 0 ? 'free' : 'paid';
}

/**
 * Estimate cost per 1K tokens for paid models
 */
export function estimateCostPer1kTokens(cost: RawModel['cost']): number | undefined {
  const category = categorizeCost(cost);
  if (category === 'free') return undefined;
  // Average of input + output for rough per-1K estimate
  return (cost.input + cost.output) / 2000;
}

/**
 * Derive capability flags from model data
 */
export function deriveCapabilities(model: RawModel): CapabilityFlags {
  return {
    text: true, // All chat models support text
    image: model.input.includes('image'),
    audio: model.input.includes('audio'),
    reasoning: model.reasoning === true,
    tools: model.compat?.supportsStore ?? false,
  };
}

/**
 * Normalize a raw model into a full Model with computed fields
 */
export function normalizeModel(raw: RawModel, providerId: string): Model {
  return {
    ...raw,
    providerId,
    costCategory: categorizeCost(raw.cost),
    estimatedCostPer1kTokens: estimateCostPer1kTokens(raw.cost),
    capabilities: deriveCapabilities(raw),
  };
}

/** Raw provider entry as it arrives from IPC or mock data (unvalidated extras). */
interface RawProviderInput {
  models?: RawModel[];
  name?: string;
  baseUrl?: string;
  authType?: 'api-key' | 'oauth';
  lastSynced?: number;
  etag?: string;
}

export interface ProcessedModels {
  providers: Provider[];
  allModels: Model[];
  stats: { free: number; paid: number; total: number };
}

/**
 * Process a raw models store into providers, normalized models and stats.
 * Pure function: no React, no state — safe from any load path (IPC or mock).
 */
export function processModels(rawStore: Record<string, RawProviderInput>): ProcessedModels {
  const providers: Provider[] = Object.entries(rawStore).map(([providerId, data]) => ({
    id: providerId,
    name: data.name || formatProviderName(providerId),
    baseUrl: data.baseUrl || inferBaseUrl(providerId, data.models?.[0]),
    authType: data.authType || 'api-key',
    models: (data.models ?? []).map(m => normalizeModel(m, providerId)),
    lastSynced: data.lastSynced || Date.now(),
    etag: data.etag,
  }));

  const allModels = providers.flatMap(p => p.models);
  const free = allModels.filter(m => m.costCategory === 'free').length;
  const paid = allModels.filter(m => m.costCategory === 'paid').length;

  return { providers, allModels, stats: { free, paid, total: allModels.length } };
}

/**
 * Parse and validate models-store.json
 */
export async function loadModelsStore(): Promise<ValidationResult> {
  // In production, this would read from the actual file path
  // For now, we'll use the IPC to get data from main process
  try {
    // This will be called via IPC from main process
    // The main process reads the file and sends validated data
    const response = await window.electronAPI.getModels();
    return response;
  } catch (error) {
    return {
      valid: false,
      errors: [error instanceof Error ? error.message : 'Failed to load models'],
    };
  }
}

/**
 * Get the default Gentle Shell models store path
 */
export function getDefaultModelsStorePath(): string {
  const homeDir = process.env.APPDATA || process.env.HOME || '';
  if (process.platform === 'win32') {
    return `${homeDir}\\gentle-shell-gpui\\agent\\models-store.json`;
  }
  return `${homeDir}/.config/gentle-shell-gpui/agent/models-store.json`;
}

/**
 * Format provider name for display
 */
export function formatProviderName(providerId: string): string {
  const names: Record<string, string> = {
    nvidia: 'NVIDIA',
    openrouter: 'OpenRouter',
  };
  return names[providerId] || providerId.charAt(0).toUpperCase() + providerId.slice(1);
}

/**
 * Infer base URL from first model
 */
export function inferBaseUrl(providerId: string, firstModel?: RawModel): string {
  const urls: Record<string, string> = {
    nvidia: 'https://integrate.api.nvidia.com/v1',
    openrouter: 'https://openrouter.ai/api/v1',
  };

  if (urls[providerId]) {
    return urls[providerId];
  }

  if (firstModel?.api.includes('anthropic')) {
    return 'https://api.anthropic.com';
  }

  return 'https://api.openai.com/v1';
}