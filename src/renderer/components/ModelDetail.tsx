/**
 * ModelDetail Component
 * Side drawer with the spec summary of a single model (opened from the grid)
 */

import { useEffect, useRef } from 'react';
import type { Model } from '../types/models';
import './ModelDetail.css';

interface ModelDetailProps {
  model: Model;
  onClose: () => void;
}

const CAPABILITY_LABELS: Array<{
  id: keyof Model['capabilities'];
  label: string;
}> = [
  { id: 'reasoning', label: 'Reasoning' },
  { id: 'image', label: 'Image' },
  { id: 'text', label: 'Text' },
  { id: 'audio', label: 'Audio' },
  { id: 'tools', label: 'Tools' },
];

export function ModelDetail({ model, onClose }: ModelDetailProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const providerName = model.providerId === 'nvidia' ? 'NVIDIA' : 'OpenRouter';
  const isFree = model.costCategory === 'free';

  const specs = [
    {
      label: 'Context Window',
      value: model.contextWindow
        ? `${model.contextWindow.toLocaleString()} tokens`
        : '—',
    },
    {
      label: 'Max Output',
      value: model.maxTokens
        ? `${model.maxTokens.toLocaleString()} tokens`
        : '—',
    },
    { label: 'API Type', value: model.api },
    { label: 'Model Type', value: model.type },
    { label: 'Reasoning', value: model.reasoning ? 'Yes (advanced)' : 'No' },
    { label: 'Input Modalities', value: model.input.join(', ') },
  ];

  const pricing = [
    {
      label: 'Input',
      value: isFree ? '$0.00' : `$${model.cost.input.toFixed(2)}`,
    },
    {
      label: 'Output',
      value: isFree ? '$0.00' : `$${model.cost.output.toFixed(2)}`,
    },
    {
      label: 'Cache Read',
      value: isFree ? '$0.00' : `$${model.cost.cacheRead.toFixed(2)}`,
    },
    {
      label: 'Cache Write',
      value: isFree ? '$0.00' : `$${model.cost.cacheWrite.toFixed(2)}`,
    },
  ];

  return (
    <div className="model-detail-backdrop" onClick={onClose}>
      <aside
        className="model-detail-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="model-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="detail-header">
          <div>
            <h2 id="model-detail-title" className="detail-title">
              {model.name}
            </h2>
            <span className="detail-provider">{providerName}</span>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost detail-close"
            onClick={onClose}
            aria-label="Close details"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <div className="detail-body">
          <div className={`detail-cost-badge ${model.costCategory}`}>
            {isFree
              ? 'Free'
              : `~$${model.estimatedCostPer1kTokens?.toFixed(4) ?? '0'}/1K tokens`}
          </div>

          <section className="detail-section" aria-label="Core specs">
            <h3 className="detail-section-title">Core Specs</h3>
            <div className="detail-spec-grid">
              {specs.map(({ label, value }) => (
                <div key={label} className="detail-spec-item">
                  <div className="detail-spec-label">{label}</div>
                  <div className="detail-spec-value">{value}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="detail-section" aria-label="Capabilities">
            <h3 className="detail-section-title">Capabilities</h3>
            <div className="detail-caps">
              {CAPABILITY_LABELS.map(({ id, label }) => (
                <span
                  key={id}
                  className={`detail-cap-pill ${model.capabilities[id] ? 'has' : ''}`}
                >
                  {label}
                </span>
              ))}
            </div>
          </section>

          <section
            className="detail-section"
            aria-label="Pricing per 1M tokens"
          >
            <h3 className="detail-section-title">Pricing (per 1M tokens)</h3>
            <div className="detail-pricing">
              {pricing.map(({ label, value }) => (
                <div key={label} className="detail-pricing-row">
                  <span className="detail-pricing-label">{label}</span>
                  <span className="detail-pricing-value">{value}</span>
                </div>
              ))}
            </div>
            {!isFree && (
              <p className="detail-pricing-estimate">
                Est. per 1K tokens (50/50): ~$
                {((model.cost.input + model.cost.output) / 2000).toFixed(4)}
              </p>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}

export default ModelDetail;
