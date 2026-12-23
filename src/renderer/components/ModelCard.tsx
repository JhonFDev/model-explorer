/**
 * ModelCard Component
 * Displays a single model in the grid view
 */

import type { Model } from '../types/models';
import './ModelCard.css';

interface ModelCardProps {
  model: Model;
  onClick?: () => void;
}

const API_ICONS: Record<string, React.ReactNode> = {
  'openai-completions': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  'anthropic-messages': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  'openai-responses': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
};

const CAPABILITY_ICONS: Record<string, React.ReactNode> = {
  reasoning: (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  image: (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
    </svg>
  ),
  text: (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  audio: (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M11 5v14" />
      <path d="M17 12a5 5 0 0 1 0 10" />
      <path d="M23 19a10 10 0 0 1-10-10" />
    </svg>
  ),
  tools: (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <polyline points="14 2 18 6 14 10" />
      <path d="M18 6h8" />
      <path d="M14 10h8" />
    </svg>
  ),
};

interface ModelCardProps {
  model: Model;
  onClick?: () => void;
}

export function ModelCard({ model, onClick }: ModelCardProps) {
  const capabilities = [
    model.capabilities.reasoning && 'reasoning',
    model.capabilities.image && 'image',
    model.capabilities.text && 'text',
    model.capabilities.audio && 'audio',
    model.capabilities.tools && 'tools',
  ].filter(Boolean) as string[];

  return (
    <article
      className="model-card"
      role="listitem"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick?.(); } }}
    >
      <div className="model-header">
        <h2 className="model-name">{model.name}</h2>
        <span className="model-provider">{model.providerId === 'nvidia' ? 'NVIDIA' : 'OpenRouter'}</span>
      </div>

      <div className="model-meta">
        <span className="meta-item">
          {API_ICONS[model.api] || (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          )}
          {model.contextWindow != null ? `${model.contextWindow.toLocaleString()} ctx` : '—'}
        </span>
        <span className="meta-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="23 4 23 10 17 10" />
          </svg>
          {model.maxTokens != null ? `${model.maxTokens.toLocaleString()} out` : '—'}
        </span>
        <span className="meta-item">
          {API_ICONS[model.api]}
          {model.api.replace('-', ' ')}
        </span>
      </div>

      <div className="model-capabilities">
        {capabilities.map((cap) => (
          <span key={cap} className={`capability ${model.capabilities[cap as keyof typeof model.capabilities] ? 'has' : ''}`}>
            {CAPABILITY_ICONS[cap]}
            {cap.charAt(0).toUpperCase() + cap.slice(1)}
          </span>
        ))}
      </div>

      <div className="model-footer">
        <span className={`cost-badge ${model.costCategory}`}>
          {model.costCategory === 'free' ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="16" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
          )}
          {model.costCategory === 'free' ? 'Free' : `~$${model.estimatedCostPer1kTokens?.toFixed(4) || '0'}/1K`}
        </span>
        <span className="model-context">{model.contextWindow != null ? `${model.contextWindow.toLocaleString()} ctx` : '—'}</span>
      </div>

    </article>
  );
}