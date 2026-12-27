/**
 * Model Explorer — Type Definitions
 * Matches the structure from Gentle Shell GPUI's models-store.json
 */

export interface Cost {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  tiers?: CostTier[];
}

export interface CostTier {
  inputTokensAbove: number;
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

export interface CompatFlags {
  supportsStore?: boolean;
  supportsReasoningEffort?: boolean;
  maxTokensField?: string;
  supportsLongCacheRetention?: boolean;
  supportsStrictMode?: boolean;
  forceAdaptiveThinking?: boolean;
  thinkingFormat?: string;
  requiresReasoningContentOnAssistantMessages?: boolean;
  supportsMidConvoEffort?: boolean;
  supportsTemperature?: boolean;
  sendSessionAffinityHeaders?: boolean;
}

export interface InputLimits {
  images?: {
    resize: {
      maxWidth: number;
      maxHeight: number;
      maxBytes: number;
      jpegQuality: number;
    };
  };
}

export interface RawModel {
  id: string;
  name: string;
  api: string;
  provider?: string;
  baseUrl?: string;
  reasoning?: boolean;
  input: ('text' | 'image' | 'audio')[];
  cost: Cost;
  contextWindow?: number;
  maxTokens?: number;
  headers?: Record<string, string>;
  compat?: CompatFlags;
  inputLimits?: InputLimits;
  type: string;
}

export interface RawProvider {
  models: RawModel[];
}

export interface RawModelsStore {
  [providerId: string]: RawProvider;
}

export type CostCategory = 'free' | 'paid';

export interface CapabilityFlags {
  text: boolean;
  image: boolean;
  audio: boolean;
  reasoning: boolean;
  tools: boolean;
}

export interface Model extends RawModel {
  providerId: string;
  costCategory: CostCategory;
  estimatedCostPer1kTokens?: number;
  capabilities: CapabilityFlags;
}

export interface Provider {
  id: string;
  name: string;
  baseUrl: string;
  authType: 'api-key' | 'oauth';
  models: Model[];
  lastSynced: number;
  etag?: string;
}

export interface ModelFilters {
  providers?: string[];
  costCategories?: CostCategory[];
  capabilities?: ('text' | 'image' | 'audio' | 'reasoning')[];
  minContextWindow?: number;
  maxCostPer1kTokens?: number;
  searchQuery?: string;
}

export interface ModelsState {
  providers: Provider[];
  allModels: Model[];
  filteredModels: Model[];
  filters: ModelFilters;
  loading: boolean;
  error?: string;
  stats: { free: number; paid: number; total: number };
}

export interface AuroraThemeTokens {
  cssVars: Record<string, string>;
  sceneCode?: string;
  skyGradient?: string[];
  speed?: number;
  veil?: number;
}

export interface ThemeState {
  tokens: AuroraThemeTokens | null;
  scene: unknown | null;
  loading: boolean;
  error?: string;
}

/**
 * Manual per-model overrides persisted in localStorage.
 * Users can override cost category and capabilities locally.
 */
export type ModelCostOverride = 'auto' | 'paid' | 'free';

export interface ModelCapabilityOverride {
  [capability: string]: 'auto' | 'disabled';
}

export interface ModelOverride {
  cost?: ModelCostOverride;
  capabilities?: ModelCapabilityOverride;
  hidden?: boolean;
}

export interface ModelOverridesStore {
  [modelId: string]: ModelOverride;
}