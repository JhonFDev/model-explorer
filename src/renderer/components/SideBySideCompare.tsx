/**
 * SideBySideCompare Component
 * Deep comparison of 2-3 models with visual diff highlighting
 */

import { Fragment, useState, useMemo, useCallback, useEffect } from 'react';
import type { Model } from '../types/models';
import './SideBySideCompare.css';

interface SideBySideCompareProps {
  models: Model[];
  selectedModelIds: string[];
  onModelSelect: (modelIds: string[]) => void;
  onBackToTable: () => void;
  onAddThird?: () => void;
  onSwap?: () => void;
  onRemove: (modelId: string) => void;
}

const MAX_PANELS = 3;

const CAPABILITY_ICONS: Record<string, React.ReactNode> = {
  reasoning: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  image: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
    </svg>
  ),
  text: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  audio: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M11 5v14" />
      <path d="M17 12a5 5 0 0 1 0 10" />
      <path d="M23 19a10 10 0 0 1-10-10" />
    </svg>
  ),
};

/** Flat spec map used to diff two selected models (keys match the `spec-*` diff ids). */
function getSpecsObject(model: Model): Record<string, unknown> {
  return {
    context: model.contextWindow ?? '—',
    output: model.maxTokens ?? '—',
    api: model.api,
    type: model.type,
    reasoning: model.reasoning === true,
    modalities: model.input.join(', '),
  };
}

export function SideBySideCompare({
  models,
  selectedModelIds,
  onModelSelect,
  onBackToTable,
  onAddThird,
  onSwap,
  onRemove,
}: SideBySideCompareProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  const selectedModels = useMemo(() => {
    return selectedModelIds
      .map(id => models.find(m => m.id === id))
      .filter((m): m is Model => m !== undefined);
  }, [models, selectedModelIds]);

  const availableModels = useMemo(() => {
    return models.filter(m => !selectedModelIds.includes(m.id));
  }, [models, selectedModelIds]);

  const allModelIds = useMemo(() => models.map(m => m.id), [models]);

  const toggleSection = useCallback((section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  }, []);

  const handleSwap = useCallback(() => {
    if (selectedModelIds.length === 2) {
      onModelSelect([selectedModelIds[1], selectedModelIds[0]]);
    }
  }, [selectedModelIds, onModelSelect]);

  const handleRemove = useCallback((modelId: string) => {
    onModelSelect(selectedModelIds.filter(id => id !== modelId));
  }, [selectedModelIds, onModelSelect]);

  const handleAddModel = useCallback((modelId: string) => {
    if (selectedModelIds.length < MAX_PANELS) {
      onModelSelect([...selectedModelIds, modelId]);
    }
  }, [selectedModelIds, onModelSelect]);

  // Compute diffs between first two models
  const diffs = useMemo(() => {
    if (selectedModels.length < 2) return new Set<string>();

    const [a, b] = selectedModels;
    const diffKeys = new Set<string>();

    // Compare specs
    const specsA = getSpecsObject(a);
    const specsB = getSpecsObject(b);
    Object.keys({ ...specsA, ...specsB }).forEach(key => {
      if (specsA[key] !== specsB[key]) diffKeys.add(`spec-${key}`);
    });

    // Compare capabilities
    const capsA = Object.keys(a.capabilities).filter(k => a.capabilities[k as keyof typeof a.capabilities]);
    const capsB = Object.keys(b.capabilities).filter(k => b.capabilities[k as keyof typeof b.capabilities]);
    const allCaps = new Set([...capsA, ...capsB]);
    allCaps.forEach(cap => {
      if (a.capabilities[cap as keyof typeof a.capabilities] !== b.capabilities[cap as keyof typeof b.capabilities]) {
        diffKeys.add(`cap-${cap}`);
      }
    });

    // Compare compat
    const compatA = a.compat || {};
    const compatB = b.compat || {};
    Object.keys({ ...compatA, ...compatB }).forEach(key => {
      if (compatA[key] !== compatB[key]) diffKeys.add(`compat-${key}`);
    });

    // Compare limits
    const limitsA = a.inputLimits?.images?.resize || {};
    const limitsB = b.inputLimits?.images?.resize || {};
    Object.keys({ ...limitsA, ...limitsB }).forEach(key => {
      if (limitsA[key] !== limitsB[key]) diffKeys.add(`limit-${key}`);
    });

    // Compare pricing
    if (a.cost.input !== b.cost.input) diffKeys.add('pricing-input');
    if (a.cost.output !== b.cost.output) diffKeys.add('pricing-output');
    if (a.cost.cacheRead !== b.cost.cacheRead) diffKeys.add('pricing-cacheRead');
    if (a.cost.cacheWrite !== b.cost.cacheWrite) diffKeys.add('pricing-cacheWrite');

    return diffKeys;
  }, [selectedModels]);

  const isDiff = (key: string) => diffs.has(key);

  const getSpecs = (model: Model) => [
    { label: 'Context Window', value: model.contextWindow != null ? `${model.contextWindow.toLocaleString()} tokens` : '—', key: 'context' },
    { label: 'Max Output', value: model.maxTokens != null ? `${model.maxTokens.toLocaleString()} tokens` : '—', key: 'output' },
    { label: 'API Type', value: model.api, key: 'api' },
    { label: 'Model Type', value: model.type, key: 'type' },
    { label: 'Reasoning', value: model.reasoning ? 'Yes (advanced)' : 'No', key: 'reasoning' },
    { label: 'Input Modalities', value: model.input.join(', '), key: 'modalities' },
  ];

  const getCapabilities = (model: Model) => {
    return [
      { id: 'reasoning', label: 'Reasoning', has: model.capabilities.reasoning },
      { id: 'image', label: 'Image', has: model.capabilities.image },
      { id: 'text', label: 'Text', has: model.capabilities.text },
      { id: 'audio', label: 'Audio', has: model.capabilities.audio },
      { id: 'tools', label: 'Tools', has: model.capabilities.tools },
    ];
  };

  const getCompat = (model: Model) => {
    const compat = model.compat || {};
    return [
      { label: 'Supports Store', key: 'supportsStore', value: compat.supportsStore ?? false },
      { label: 'Reasoning Effort', key: 'supportsReasoningEffort', value: compat.supportsReasoningEffort ?? false },
      { label: 'Max Tokens Field', key: 'maxTokensField', value: compat.maxTokensField ?? 'max_tokens' },
      { label: 'Long Cache Retention', key: 'supportsLongCacheRetention', value: compat.supportsLongCacheRetention ?? false },
      { label: 'Strict Mode', key: 'supportsStrictMode', value: compat.supportsStrictMode ?? false },
      { label: 'Adaptive Thinking', key: 'forceAdaptiveThinking', value: compat.forceAdaptiveThinking ?? false },
      { label: 'Thinking Format', key: 'thinkingFormat', value: compat.thinkingFormat ?? '—' },
      { label: 'Mid-Convo Effort', key: 'supportsMidConvoEffort', value: compat.supportsMidConvoEffort ?? false },
      { label: 'Temperature', key: 'supportsTemperature', value: compat.supportsTemperature ?? true },
    ];
  };

  const getLimits = (model: Model) => {
    const limits = model.inputLimits?.images?.resize || {};
    return [
      { label: 'Max Image Width', value: limits.maxWidth ? `${limits.maxWidth} px` : '—', key: 'width' },
      { label: 'Max Image Height', value: limits.maxHeight ? `${limits.maxHeight} px` : '—', key: 'height' },
      { label: 'Max Image Size', value: limits.maxBytes ? `${(limits.maxBytes / 1024 / 1024).toFixed(1)} MB` : '—', key: 'size' },
      { label: 'JPEG Quality', value: limits.jpegQuality ? `${limits.jpegQuality}%` : '—', key: 'quality' },
    ];
  };

  const getPricing = (model: Model) => {
    const c = model.cost;
    const isFree = model.costCategory === 'free';
    return [
      { label: 'Input', value: isFree ? '$0.00' : `$${c.input.toFixed(2)}`, key: 'input', free: isFree },
      { label: 'Output', value: isFree ? '$0.00' : `$${c.output.toFixed(2)}`, key: 'output', free: isFree },
      { label: 'Cache Read', value: isFree ? '$0.00' : `$${c.cacheRead.toFixed(2)}`, key: 'cacheRead', free: isFree },
      { label: 'Cache Write', value: isFree ? '$0.00' : `$${c.cacheWrite.toFixed(2)}`, key: 'cacheWrite', free: isFree },
    ];
  };

  const estimatePer1k = (model: Model) => {
    if (model.costCategory === 'free') return 'Free';
    return `~$${((model.cost.input + model.cost.output) / 2000).toFixed(4)}/1K`;
  };

  const formatBool = (val: boolean) => val ? 'true' : 'false';

  const getDiffClass = (key: string, modelIndex: number) => {
    const base = isDiff(key) ? 'diff' : '';
    return base;
  };

  return (
    <div className="side-by-side-container">
      <header className="compare-header">
        <div>
          <h2 className="compare-title">Model Comparison</h2>
          <p className="compare-subtitle">
            Side-by-side comparison of{' '}
            {selectedModels.map((m, i) => (
              <Fragment key={m.id}>
                <strong>{m.name}</strong>
                {i < selectedModels.length - 1 ? ' vs ' : ''}
              </Fragment>
            ))}
          </p>
        </div>
        <div className="compare-actions">
          <button className="btn btn-secondary" onClick={onBackToTable}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back</span>
          </button>
          {onAddThird && selectedModels.length < MAX_PANELS && (
            <button className="btn btn-secondary" onClick={onAddThird}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Add Third</span>
            </button>
          )}
          {selectedModels.length === 2 && onSwap && (
            <button className="btn btn-secondary" onClick={handleSwap}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <polyline points="16 11 21 16 16 21" />
                <polyline points="8 11 3 16 8 21" />
              </svg>
              <span>Swap</span>
            </button>
          )}
        </div>
      </header>

      <div className="compare-grid">
        {selectedModels.length === 0 ? (
          <div className="empty-panel" style={{ gridColumn: '1 / -1' }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="12" y1="8" x2="12" y2="16" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
            <h3>No models selected</h3>
            <p>Select models from the comparison table to compare here.</p>
          </div>
        ) : (
          selectedModels.map((model, index) => (
            <ModelPanel
              key={model.id}
              model={model}
              index={index}
              isDiff={isDiff}
              onRemove={() => handleRemove(model.id)}
            />
          ))
        )}

        {selectedModels.length < MAX_PANELS && availableModels.length > 0 && (
          <AddModelPanel
            availableModels={availableModels}
            onAddModel={handleAddModel}
            maxPanels={MAX_PANELS}
            currentCount={selectedModels.length}
          />
        )}
      </div>
    </div>
  );
}

function ModelPanel({
  model,
  index,
  isDiff,
  onRemove,
}: {
  model: Model;
  index: number;
  isDiff: (key: string) => boolean;
  onRemove: () => void;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    specs: true,
    capabilities: true,
    compat: false,
    limits: false,
    pricing: true,
  });

  const specs = useMemo(() => [
    { label: 'Context Window', value: model.contextWindow != null ? `${model.contextWindow.toLocaleString()} tokens` : '—', key: 'context' },
    { label: 'Max Output', value: model.maxTokens != null ? `${model.maxTokens.toLocaleString()} tokens` : '—', key: 'output' },
    { label: 'API Type', value: model.api, key: 'api' },
    { label: 'Model Type', value: model.type, key: 'type' },
    { label: 'Reasoning', value: model.reasoning ? 'Yes (advanced)' : 'No', key: 'reasoning' },
    { label: 'Input Modalities', value: model.input.join(', '), key: 'modalities' },
  ], [model]);

  const capabilities = useMemo(() => [
    { id: 'reasoning', label: 'Reasoning', has: model.capabilities.reasoning, icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <polyline points="20 6 9 17 4 12" />
      </svg>
    )},
    { id: 'image', label: 'Image', has: model.capabilities.image, icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="9" cy="9" r="2" />
      </svg>
    )},
    { id: 'text', label: 'Text', has: model.capabilities.text, icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    )},
    { id: 'audio', label: 'Audio', has: model.capabilities.audio, icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M11 5v14" />
        <path d="M17 12a5 5 0 0 1 0 10" />
        <path d="M23 19a10 10 0 0 1-10-10" />
      </svg>
    )},
    { id: 'tools', label: 'Tools', has: model.capabilities.tools, icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <polyline points="14 2 18 6 14 10" />
        <path d="M18 6h8" />
        <path d="M14 10h8" />
      </svg>
    )},
  ], [model]);

  const compat = useMemo(() => {
    const c = model.compat || {};
    return [
      { label: 'Supports Store', key: 'supportsStore', value: c.supportsStore ?? false, isBool: true },
      { label: 'Reasoning Effort', key: 'supportsReasoningEffort', value: c.supportsReasoningEffort ?? false, isBool: true },
      { label: 'Max Tokens Field', key: 'maxTokensField', value: c.maxTokensField ?? 'max_tokens', isBool: false },
      { label: 'Long Cache Retention', key: 'supportsLongCacheRetention', value: c.supportsLongCacheRetention ?? false, isBool: true },
      { label: 'Strict Mode', key: 'supportsStrictMode', value: c.supportsStrictMode ?? false, isBool: true },
      { label: 'Adaptive Thinking', key: 'forceAdaptiveThinking', value: c.forceAdaptiveThinking ?? false, isBool: true },
      { label: 'Thinking Format', key: 'thinkingFormat', value: c.thinkingFormat ?? '—', isBool: false },
      { label: 'Mid-Convo Effort', key: 'supportsMidConvoEffort', value: c.supportsMidConvoEffort ?? false, isBool: true },
      { label: 'Temperature', key: 'supportsTemperature', value: c.supportsTemperature ?? true, isBool: true },
    ];
  }, [model]);

  const limits = useMemo(() => {
    const l = model.inputLimits?.images?.resize || {};
    return [
      { label: 'Max Image Width', value: l.maxWidth ? `${l.maxWidth} px` : '—', key: 'width' },
      { label: 'Max Image Height', value: l.maxHeight ? `${l.maxHeight} px` : '—', key: 'height' },
      { label: 'Max Image Size', value: l.maxBytes ? `${(l.maxBytes / 1024 / 1024).toFixed(1)} MB` : '—', key: 'size' },
      { label: 'JPEG Quality', value: l.jpegQuality ? `${l.jpegQuality}%` : '—', key: 'quality' },
    ];
  }, [model]);

  const pricing = useMemo(() => {
    const c = model.cost;
    const isFree = model.costCategory === 'free';
    return [
      { label: 'Input', value: isFree ? '$0.00' : `$${c.input.toFixed(2)}`, key: 'input', free: isFree },
      { label: 'Output', value: isFree ? '$0.00' : `$${c.output.toFixed(2)}`, key: 'output', free: isFree },
      { label: 'Cache Read', value: isFree ? '$0.00' : `$${c.cacheRead.toFixed(2)}`, key: 'cacheRead', free: isFree },
      { label: 'Cache Write', value: isFree ? '$0.00' : `$${c.cacheWrite.toFixed(2)}`, key: 'cacheWrite', free: isFree },
    ];
  }, [model]);

  const estimatePer1k = model.costCategory === 'free' ? 'Free' : `~$${((model.cost.input + model.cost.output) / 2000).toFixed(4)}/1K`;

  const toggleSection = (section: string) => {
    // This would need to be passed from parent or use local state
    // For now, just log
    console.log('Toggle section:', section);
  };

  return (
    <article className={`model-panel ${model.costCategory === 'free' ? 'free' : 'paid'}`}>
      <header className="panel-header">
        <div className="model-name-row">
          <h2 className="model-name">{model.name}</h2>
          <span className="model-provider">{model.providerId === 'nvidia' ? 'NVIDIA' : 'OpenRouter'}</span>
          <span className={`cost-badge-large ${model.costCategory}`}>
            {model.costCategory === 'free' ? (
              <>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Free
              </>
            ) : (
              <>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="16" />
                  <line x1="8" y1="12" x2="16" y2="12" />
                </svg>
                Paid
              </>
            )}
          </span>
        </div>
      </header>
      <div className="panel-body">
        <Section
          title="Core Specs"
          expanded={true}
          onToggle={() => {}}
          isDiff={isDiff}
          diffKeyPrefix="spec"
        >
          <div className="spec-grid">
            {[
              { label: 'Context Window', value: model.contextWindow != null ? `${model.contextWindow.toLocaleString()} tokens` : '—', key: 'context' },
              { label: 'Max Output', value: model.maxTokens != null ? `${model.maxTokens.toLocaleString()} tokens` : '—', key: 'output' },
              { label: 'API Type', value: model.api, key: 'api' },
              { label: 'Model Type', value: model.type, key: 'type' },
              { label: 'Reasoning', value: model.reasoning ? 'Yes (advanced)' : 'No', key: 'reasoning' },
              { label: 'Input Modalities', value: model.input.join(', '), key: 'modalities' },
            ].map(({ label, value, key }) => (
              <div key={key} className={`spec-item ${isDiff(`spec-${key}`) ? 'diff' : ''}`}>
                <div className="spec-label">{label}</div>
                <div className="spec-value">{value}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Capabilities"
          expanded={true}
          onToggle={() => {}}
          isDiff={isDiff}
          diffKeyPrefix="cap"
        >
          <div className="capabilities-list">
            {[
              { id: 'reasoning', label: 'Reasoning', has: model.capabilities.reasoning, icon: (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )},
              { id: 'image', label: 'Image', has: model.capabilities.image, icon: (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="9" cy="9" r="2" />
                </svg>
              )},
              { id: 'text', label: 'Text', has: model.capabilities.text, icon: (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              )},
              { id: 'audio', label: 'Audio', has: model.capabilities.audio, icon: (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M11 5v14" />
                  <path d="M17 12a5 5 0 0 1 0 10" />
                  <path d="M23 19a10 10 0 0 1-10-10" />
                </svg>
              )},
              { id: 'tools', label: 'Tools', has: model.capabilities.tools, icon: (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <polyline points="14 2 18 6 14 10" />
                  <path d="M18 6h8" />
                  <path d="M14 10h8" />
                </svg>
              )},
            ].map(cap => (
              <span
                key={cap.id}
                className={`capability-pill ${cap.has ? 'has' : ''} ${isDiff(`cap-${cap.id}`) ? 'diff' : ''}`}
              >
                {cap.icon}
                {cap.label}
              </span>
            ))}
          </div>
        </Section>

        <Section
          title="Compatibility Flags"
          expanded={false}
          onToggle={() => {}}
          isDiff={isDiff}
          diffKeyPrefix="compat"
        >
          <div className="compat-grid">
            {[
              { label: 'Supports Store', key: 'supportsStore', value: model.compat?.supportsStore ?? false, isBool: true },
              { label: 'Reasoning Effort', key: 'supportsReasoningEffort', value: model.compat?.supportsReasoningEffort ?? false, isBool: true },
              { label: 'Max Tokens Field', key: 'maxTokensField', value: model.compat?.maxTokensField ?? 'max_tokens', isBool: false },
              { label: 'Long Cache Retention', key: 'supportsLongCacheRetention', value: model.compat?.supportsLongCacheRetention ?? false, isBool: true },
              { label: 'Strict Mode', key: 'supportsStrictMode', value: model.compat?.supportsStrictMode ?? false, isBool: true },
              { label: 'Adaptive Thinking', key: 'forceAdaptiveThinking', value: model.compat?.forceAdaptiveThinking ?? false, isBool: true },
              { label: 'Thinking Format', key: 'thinkingFormat', value: model.compat?.thinkingFormat ?? '—', isBool: false },
              { label: 'Mid-Convo Effort', key: 'supportsMidConvoEffort', value: model.compat?.supportsMidConvoEffort ?? false, isBool: true },
              { label: 'Temperature', key: 'supportsTemperature', value: model.compat?.supportsTemperature ?? true, isBool: true },
            ].map(item => (
              <div
                key={item.key}
                className={`compat-item ${isDiff(`compat-${item.key}`) ? 'diff' : ''}`}
              >
                <span className="compat-label">{item.label}</span>
                <span className={`compat-value ${item.isBool ? (item.value ? 'true' : 'false') : ''} ${isDiff(`compat-${item.key}`) ? 'diff' : ''}`}>
                  {item.isBool ? (item.value ? 'true' : 'false') : item.value}
                </span>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Input Limits"
          expanded={false}
          onToggle={() => {}}
          isDiff={isDiff}
          diffKeyPrefix="limit"
        >
          <div className="limits-list">
            {[
              { label: 'Max Image Width', value: model.inputLimits?.images?.resize?.maxWidth ? `${model.inputLimits.images.resize.maxWidth} px` : '—', key: 'width' },
              { label: 'Max Image Height', value: model.inputLimits?.images?.resize?.maxHeight ? `${model.inputLimits.images.resize.maxHeight} px` : '—', key: 'height' },
              { label: 'Max Image Size', value: model.inputLimits?.images?.resize?.maxBytes ? `${(model.inputLimits.images.resize.maxBytes / 1024 / 1024).toFixed(1)} MB` : '—', key: 'size' },
              { label: 'JPEG Quality', value: model.inputLimits?.images?.resize?.jpegQuality ? `${model.inputLimits.images.resize.jpegQuality}%` : '—', key: 'quality' },
            ].map(item => (
              <div
                key={item.key}
                className={`limit-item ${isDiff(`limit-${item.key}`) ? 'diff' : ''}`}
              >
                <span className="limit-label">{item.label}</span>
                <span className={`limit-value ${isDiff(`limit-${item.key}`) ? 'diff' : ''}`}>{item.value}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Pricing (per 1M tokens)"
          expanded={true}
          onToggle={() => {}}
          isDiff={isDiff}
          diffKeyPrefix="pricing"
        >
          <div className={`pricing-section ${model.costCategory === 'free' ? 'free' : ''}`}>
            <div className="pricing-row">
              <div className="pricing-cell header">Input</div>
              <div className="pricing-cell header">Output</div>
              <div className="pricing-cell header">Cache Read</div>
              <div className="pricing-cell header">Cache Write</div>
            </div>
            <div className="pricing-row">
              <div className={`pricing-cell value ${model.costCategory === 'free' ? 'free' : ''} ${isDiff('pricing-input') ? 'diff' : ''}`}>${model.costCategory === 'free' ? '$0.00' : `$${model.cost.input.toFixed(2)}`}</div>
              <div className={`pricing-cell value ${model.costCategory === 'free' ? 'free' : ''} ${isDiff('pricing-output') ? 'diff' : ''}`}>${model.costCategory === 'free' ? '$0.00' : `$${model.cost.output.toFixed(2)}`}</div>
              <div className={`pricing-cell value ${model.costCategory === 'free' ? 'free' : ''} ${isDiff('pricing-cacheRead') ? 'diff' : ''}`}>${model.costCategory === 'free' ? '$0.00' : `$${model.cost.cacheRead.toFixed(2)}`}</div>
              <div className={`pricing-cell value ${model.costCategory === 'free' ? 'free' : ''} ${isDiff('pricing-cacheWrite') ? 'diff' : ''}`}>${model.costCategory === 'free' ? '$0.00' : `$${model.cost.cacheWrite.toFixed(2)}`}</div>
            </div>
            <div className="pricing-row estimate">
              <div className="pricing-cell" style={{ gridColumn: 'span 4' }}>
                Est. / 1K tokens (50/50): {model.costCategory === 'free' ? 'Free' : `~$${((model.cost.input + model.cost.output) / 2000).toFixed(4)}`}
              </div>
            </div>
          </div>
        </Section>
      </div>
      <footer className="panel-footer">
        <button className="btn btn-primary" style={{ flex: 1 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>Select as Primary</span>
        </button>
        <button className="btn btn-secondary" onClick={onRemove}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
          <span>Remove</span>
        </button>
      </footer>
    </article>
  );
}

function Section({
  title,
  expanded,
  onToggle,
  isDiff,
  diffKeyPrefix,
  children,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  isDiff: (key: string) => boolean;
  diffKeyPrefix: string;
  children: React.ReactNode;
}) {
  return (
    <section className="section">
      <h3 className="section-title" onClick={onToggle} style={{ cursor: 'pointer' }}>
        <span>{title}</span>
      </h3>
      {expanded && <div>{children}</div>}
    </section>
  );
}

function AddModelPanel({
  availableModels,
  onAddModel,
  maxPanels,
  currentCount,
}: {
  availableModels: Array<{ id: string; name: string; providerId: string; costCategory: 'free' | 'paid' }>;
  onAddModel: (modelId: string) => void;
  maxPanels: number;
  currentCount: number;
}) {
  return (
    <article className="model-panel add-model-panel">
      <div className="empty-panel">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
        <h3>Add Model {currentCount + 1} of {maxPanels}</h3>
        <p>Select a model from the comparison table to compare here.</p>
        <div className="available-models-list" style={{ marginTop: 'var(--space-4)', maxHeight: '200px', overflow: 'auto', width: '100%' }}>
          {availableModels.slice(0, 10).map(model => (
            <button
              key={model.id}
              className="available-model-btn"
              onClick={() => onAddModel(model.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                padding: 'var(--space-3)',
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text)',
                width: '100%',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all var(--duration-fast)',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500 }}>{model.name}</div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--muted)' }}>
                  {model.providerId === 'nvidia' ? 'NVIDIA' : 'OpenRouter'} • {model.costCategory}
                </div>
              </div>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ color: 'var(--accent)' }}>
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}

export default SideBySideCompare;