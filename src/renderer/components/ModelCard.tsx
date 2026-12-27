/**
 * ModelCard Component
 * Displays a single model in the grid view
 * Supports manual per-model overrides (cost category, capabilities, hidden)
 * via the Actions button menu.
 */

import React, { useCallback, useState } from 'react';
import type {
  Model,
  ModelOverride,
  ModelCostOverride,
  ModelHealthStatus,
} from '../types/models';
import { getEffectivePrice } from '../services/modelFilters';
import './ModelCard.css';

interface ModelCardProps {
  model: Model;
  onClick?: () => void;
  setModelOverride?: (modelId: string, override: Partial<ModelOverride>) => void;
  resetModelOverride?: (modelId: string) => void;
  getModelOverride?: (modelId: string) => ModelOverride | undefined;
  effectiveModelCost?: (modelId: string) => 'free' | 'paid';
  showToast?: (message: string, type?: 'info' | 'success' | 'warn', duration?: number) => void;
  isModelFavorite?: (modelId: string) => boolean;
  toggleModelFavorite?: (modelId: string) => boolean;
  getModelHealth?: (modelId: string) => ModelHealthStatus;
  setModelHealth?: (
    modelId: string,
    health: ModelHealthStatus,
    opts?: { lastErrorAt?: string; lastErrorMessage?: string },
  ) => void;
  resetModelHealth?: (modelId: string) => void;
}

const HEALTH_BADGE_STYLE: Record<ModelHealthStatus, { label: string; color: string }> = {
  healthy: { label: 'OK', color: 'var(--accent)' },
  timeout: { label: 'Timeout', color: '#ff6b6b' },
  rate_limited: { label: '429 Rate Limit', color: '#ffa726' },
  safety_blocked: { label: '422 Safety', color: '#ff7043' },
  provider_error: { label: 'Error', color: '#ef5350' },
  out_of_service: { label: 'Off', color: '#9e9e9e' },
};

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

const CAPABILITY_LABELS: Record<string, string> = {
  text: 'Text',
  image: 'Image',
  audio: 'Audio',
  reasoning: 'Reasoning',
  tools: 'Tools',
};

export function ModelCard({
  model,
  onClick,
  setModelOverride,
  resetModelOverride,
  getModelOverride,
  effectiveModelCost,
  showToast,
  isModelFavorite,
  toggleModelFavorite,
  getModelHealth,
  setModelHealth,
  resetModelHealth,
}: ModelCardProps) { 
  const override = getModelOverride?.(model.id);
  const effectiveCost = effectiveModelCost ? effectiveModelCost(model.id) : model.costCategory;
  const health = getModelHealth?.(model.id) ?? 'healthy';
  const healthBadge = HEALTH_BADGE_STYLE[health];

  const capabilities = [
    { id: 'reasoning', active: model.capabilities.reasoning },
    { id: 'image', active: model.capabilities.image },
    { id: 'text', active: model.capabilities.text },
    { id: 'audio', active: model.capabilities.audio },
    { id: 'tools', active: model.capabilities.tools },
  ];

  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedModelId, setCopiedModelId] = useState<string | null>(null);

  const handleCopyModel = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(model.id);
      setCopiedModelId(model.id);
      setTimeout(() => setCopiedModelId(null), 600);
      showToast?.(`ID copiado: ${model.id}`, 'success');
    } catch {
      // clipboard may be unavailable
    }
  }, [model.id, showToast]);

  const isCostOverridden = override?.cost !== undefined;
  const isCapabilityDisabled = (cap: string) =>
    override?.capabilities?.[cap] === 'disabled';

  const handleSetCost = useCallback(
    (cost: ModelCostOverride) => {
      setModelOverride?.(model.id, { cost });
      setMenuOpen(false);
      showToast?.(
        cost === 'auto'
          ? 'Costo restablecido al proveedor'
          : `Costo anulado: ${cost.charAt(0).toUpperCase() + cost.slice(1)}`,
        'success'
      );
    },
    [model.id, setModelOverride, showToast]
  );

  const handleToggleCapability = useCallback(
    (cap: string) => {
      const currentlyDisabled = override?.capabilities?.[cap] === 'disabled';
      const next = { ...(override?.capabilities ?? {}) };
      if (currentlyDisabled) {
        delete next[cap];
      } else {
        next[cap] = 'disabled';
      }
      setModelOverride?.(model.id, { capabilities: next });
      setMenuOpen(false);
      showToast?.(
        currentlyDisabled
          ? `${cap.charAt(0).toUpperCase() + cap.slice(1)} restaurada`
          : `${cap.charAt(0).toUpperCase() + cap.slice(1)} anulada`,
        'success'
      );
    },
    [model.id, override?.capabilities, setModelOverride, showToast]
  );

  const handleHide = useCallback(() => {
    setModelOverride?.(model.id, { hidden: true });
    setMenuOpen(false);
    showToast?.('Modelo ocultado', 'warn');
  }, [model.id, setModelOverride, showToast]);

  const handleReset = useCallback(() => {
    resetModelOverride?.(model.id);
    setMenuOpen(false);
    showToast?.('Overrides restablecidos', 'info');
  }, [model.id, resetModelOverride, showToast]);

  const handleToggleFavorite = useCallback(() => {
    const next = toggleModelFavorite?.(model.id);
    setMenuOpen(false);
    showToast?.(next ? 'Añadido a favoritos' : 'Quitado de favoritos', 'info');
  }, [model.id, toggleModelFavorite, showToast]);

  const handleSetHealth = useCallback(
    (health: ModelHealthStatus) => {
      setModelHealth?.(model.id, health, {
        lastErrorAt: new Date().toISOString(),
        lastErrorMessage: HEALTH_BADGE_STYLE[health].label,
      });
      setMenuOpen(false);
      showToast?.(`Salud: ${HEALTH_BADGE_STYLE[health].label}`, 'warn');
    },
    [model.id, setModelHealth, showToast]
  );

  const handleResetHealth = useCallback(() => {
    resetModelHealth?.(model.id);
    setMenuOpen(false);
    showToast?.('Salud restablecida', 'success');
  }, [model.id, resetModelHealth, showToast]);

  const toggleMenu = () => {
    if (!setModelOverride) return;
    setMenuOpen(!menuOpen);
  };

  const copyBtnClass = copiedModelId === model.id
    ? 'action-btn action-btn-copy sakuga-copy-flash'
    : 'action-btn action-btn-copy';

  return (
    <article
      className={`model-card${menuOpen ? ' menu-open' : ''}`}
      role="listitem"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      <div className="model-header">
        <h2 className="model-name">{model.name}</h2>
        <span className="model-provider">{model.providerId === 'nvidia' ? 'NVIDIA' : 'OpenRouter'}</span>
        {isModelFavorite?.(model.id) ? (
          <button
            className="action-btn action-btn-favorite active"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleFavorite();
            }}
            title="Quitar de favoritos"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <polygon points="12 2 15 8 22 9 17 14 18 22 12 18 6 22 7 14 2 9 9 8" />
            </svg>
          </button>
        ) : (
          <button
            className="action-btn action-btn-favorite"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleFavorite();
            }}
            title="Añadir a favoritos"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="12 2 15 8 22 9 17 14 18 22 12 18 6 22 7 14 2 9 9 8" />
            </svg>
          </button>
        )}
        {health !== 'healthy' && (
          <span
            className="health-badge"
            style={{ color: healthBadge?.color }}
            title={healthBadge?.label}
          >
            {healthBadge?.label}
          </span>
        )}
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
        {capabilities.map(({ id, active }) => {
          const disabled = active && isCapabilityDisabled(id);
          return (
            <span
              key={id}
              className={`capability ${disabled ? 'overridden-disabled' : active ? 'has' : ''}`}
              title={
                disabled
                  ? `${CAPABILITY_LABELS[id]} (anulado manualmente)`
                  : CAPABILITY_LABELS[id]
              }
            >
              {CAPABILITY_ICONS[id]}
              {disabled && <span className="override-mark">✕</span>}
              {CAPABILITY_LABELS[id]}
            </span>
          );
        })}
      </div>

      <div className="model-footer">
        <span
          className={`cost-badge ${effectiveCost}${isCostOverridden ? ' overridden' : ''}`}
          title={
            isCostOverridden
              ? `Costo anulado manualmente: ${effectiveCost}`
              : effectiveCost === 'free'
                ? 'Free'
                : `Paid — ~$${model.estimatedCostPer1kTokens?.toFixed(4) || '0'}/1K`
          }
        >
          {effectiveCost === 'free' ? (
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
          {effectiveCost === 'free' ? 'Free' : `~$${model.estimatedCostPer1kTokens?.toFixed(4) || '0'}/1K`}
          {isCostOverridden && <span className="override-mark">↻</span>}
        </span>
        <span className="model-context">{model.contextWindow != null ? `${model.contextWindow.toLocaleString()} ctx` : '—'}</span>
      </div>

      <button
        className="action-btn"
        onClick={(e) => { e.stopPropagation(); toggleMenu(); }}
        aria-label={`Acciones para ${model.name}`}
        title="Acciones"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      </button>
      <button
        className={copyBtnClass}
        onClick={handleCopyModel}
        aria-label={`Copiar ID de ${model.name}`}
        title="Copiar ID"
        className={copyBtnClass}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      </button>

      {menuOpen && setModelOverride && (
        <div className={`override-menu sakuga-unfurl`} animationEnd={() => {}}>
          <div className="override-menu-section">
            <span className="override-menu-label">Precio / Costo</span>
            <button
              className={`override-menu-item cost-toggle-auto w-full ${!override?.cost ? 'active' : ''}`}
              onClick={() => handleSetCost('auto')}
            >
              Automático (del proveedor)
            </button>
            <div className="cost-segmented">
              <button
                className={`cost-seg-btn sakuga-push ${override?.cost === 'free' ? 'active' : ''}`}
                onClick={() => {
                  handleSetCost(override?.cost === 'free' ? 'auto' : 'free');
                }}
              >
                Free
              </button>
              <button
                className={`cost-seg-btn sakuga-push ${override?.cost === 'paid' ? 'active' : ''}`}
                onClick={() => {
                  handleSetCost(override?.cost === 'paid' ? 'auto' : 'paid');
                }}
              >
                Paid
              </button>
            </div>
          </div>
          <div className="override-menu-section">
            <span className="override-menu-label">Capacidades</span>
            {capabilities.map(({ id, active }) => {
              const disabled = active && isCapabilityDisabled(id);
              return (
                <button
                  key={id}
                  className={`override-menu-item ${disabled ? 'active disabled' : ''}`}
                  onClick={() => handleToggleCapability(id)}
                >
                  {disabled ? '✕ ' : ''}
                  {CAPABILITY_LABELS[id]}
                  {disabled && ' (anulado)'}
                </button>
              );
            })}
          </div>
          <div className="override-menu-section">
            <span className="override-menu-label">Salud / Errores</span>
            <button
              className={`override-menu-item health-set-healthy ${health === 'healthy' ? 'active' : ''}`}
              onClick={() => handleSetHealth('healthy')}
            >
              ✓ Saludable
            </button>
            <button
              className={`override-menu-item health-set-timeout ${health === 'timeout' ? 'active' : ''}`}
              onClick={() => handleSetHealth('timeout')}
            >
              ⏱ Timeout
            </button>
            <button
              className={`override-menu-item health-set-rate_limited ${health === 'rate_limited' ? 'active' : ''}`}
              onClick={() => handleSetHealth('rate_limited')}
            >
              429 Rate Limit
            </button>
            <button
              className={`override-menu-item health-set-safety_blocked ${health === 'safety_blocked' ? 'active' : ''}`}
              onClick={() => handleSetHealth('safety_blocked')}
            >
              422 Safety
            </button>
            <button
              className={`override-menu-item health-set-provider_error ${health === 'provider_error' ? 'active' : ''}`}
              onClick={() => handleSetHealth('provider_error')}
            >
              Error
            </button>
            <button
              className={`override-menu-item health-set-out_of_service ${health === 'out_of_service' ? 'active' : ''}`}
              onClick={() => handleSetHealth('out_of_service')}
            >
              Fuera de servicio
            </button>
          </div>
          <div className="override-menu-section override-menu-section-actions">
            <button
              className="override-menu-item override-menu-item-reset"
              onClick={handleReset}
            >
              Restablecer modelo
            </button>
            <button
              className="override-menu-item override-menu-item-hide"
              onClick={handleHide}
            >
              Ocultar modelo
            </button>
            <button
              className="override-menu-item override-menu-item-reset"
              onClick={handleResetHealth}
            >
              Restablecer salud
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
