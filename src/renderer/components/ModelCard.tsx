/**
 * ModelCard Component
 * Displays a single model in the grid view
 * Supports manual per-model overrides (cost category, capabilities, hidden)
 * via the Actions button menu.
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CollapsibleSection, SakugaToggle, SakugaToast, useSakugaToast } from './sakuga-wrappers';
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
  const [menuPosition, setMenuPosition] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const [popoverDimensions, setPopoverDimensions] = useState<{ width: number; height: number } | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['cost']));
  const [toggleChecked, setToggleChecked] = useState(false);
  const [copiedModelId, setCopiedModelId] = useState<string | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const { show: showSakugaToast, ref: toastRef } = useSakugaToast();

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

  const toggleSection = useCallback((section: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }, []);

  const getCostSummary = useCallback(() => {
    if (!override?.cost) return 'Automático';
    return override.cost === 'free' ? 'Free' : 'Paid';
  }, [override?.cost]);

  useEffect(() => {
    setToggleChecked(override?.cost === 'paid');
  }, [override?.cost]);

  const handleToggleChange = useCallback((isPaid: boolean) => {
    setModelOverride?.(model.id, { cost: isPaid ? 'paid' : 'free' });
    showToast?.(
      isPaid ? 'Costo anulado: Paid' : 'Costo anulado: Free',
      'success'
    );
  }, [model.id, setModelOverride, showToast]);

  const getCapabilitiesSummary = useCallback(() => {
    if (!override?.capabilities) return 'Normal';
    const disabled = Object.values(override.capabilities).filter((v) => v === 'disabled').length;
    if (disabled === 0) return 'Normal';
    return disabled === 1 ? '1 anulada' : `${disabled} anuladas`;
  }, [override?.capabilities]);

  const getHealthSummary = useCallback(() => {
    return HEALTH_BADGE_STYLE[health].label;
  }, [health]);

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

  const toggleMenu = (e: React.MouseEvent) => {
    if (!setModelOverride) return;
    e.stopPropagation();
    reposition();
    setMenuOpen(!menuOpen);
  };

  const reposition = () => {
    const btn = menuButtonRef.current;
    if (!btn || !popoverRef.current) return;

    const rect = btn.getBoundingClientRect();
    const MARGIN = 12;
    const gap = 4;
    const vw = document.documentElement.clientWidth;
    const popoverHeight = popoverRef.current.offsetHeight;
    const popoverWidth = popoverRef.current.offsetWidth;

    const spaceBelow = window.innerHeight - rect.bottom - MARGIN;
    const spaceAbove = rect.top - MARGIN;

    let top: number;
    if (spaceBelow >= popoverHeight) {
      // Cabecera abajo
      top = rect.bottom + gap;
    } else if (spaceAbove >= popoverHeight) {
      // Voltear hacia arriba
      top = rect.top - popoverHeight - gap;
    } else if (spaceAbove >= spaceBelow) {
      // Más espacio arriba, abrir arriba con scroll interno
      top = rect.top - popoverHeight - gap;
    } else {
      // Más espacio abajo, abrir abajo con scroll interno
      top = rect.bottom + gap;
    }

    // Clamping vertical: asegurar que nunca se corte arriba ni abajo
    if (top < MARGIN) top = MARGIN;
    if (top + popoverHeight > window.innerHeight - MARGIN) {
      top = window.innerHeight - popoverHeight - MARGIN;
    }

    // Anclaje inteligente horizontal:
    // - Botón en mitad derecha → anclar borde derecho del popover al borde derecho del botón
    // - Botón en mitad izquierda → anclar por la izquierda con clamp
    let left: number | undefined;
    let right: number | undefined;
    if (rect.left > vw / 2) {
      right = Math.max(MARGIN, vw - rect.right);
      left = undefined;
    } else {
      left = Math.max(MARGIN, Math.min(rect.left, vw - popoverWidth - MARGIN));
      right = undefined;
    }

    setPopoverDimensions({ width: popoverWidth, height: popoverHeight });
    setMenuPosition({ top, left, right });
  };

  useLayoutEffect(() => {
    if (menuOpen && popoverRef.current) {
      reposition();
    }
  }, [menuOpen, expandedSections]);

  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (menuOpen && menuButtonRef.current && !menuButtonRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    // Reposicionar (no cerrar) al hacer scroll o resize para que el popover
    // siga dentro del viewport aunque se mueva la fila o cambie el tamaño.
    const handleScroll = () => reposition();
    const handleResize = () => reposition();
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('keydown', handleKeydown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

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
        ref={menuButtonRef}
        className="action-btn"
        onClick={toggleMenu}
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

      {menuOpen && setModelOverride && menuPosition && (
        createPortal(
          <div
            ref={popoverRef}
            className="override-menu override-menu-accordion"
            style={{ position: 'fixed', top: menuPosition.top, left: menuPosition.left, right: menuPosition.right, zIndex: 200, minWidth: '260px', width: '280px', maxWidth: `calc(100vw - 24px)`, maxHeight: Math.max(window.innerHeight - 24, 0), overflowY: 'auto' }}
          >
            <CollapsibleSection
              heading="Precio / Costo"
              summary={getCostSummary()}
              open={expandedSections.has('cost')}
              onToggle={(isOpen) => {
                setExpandedSections((prev) => {
                  const next = new Set(prev);
                  if (isOpen) next.add('cost');
                  else next.delete('cost');
                  return next;
                });
              }}
            >
              <button
                className={`override-menu-item cost-toggle-auto w-full ${!override?.cost ? 'active' : ''}`}
                onClick={() => {
                  handleSetCost('auto');
                  setToggleChecked(false);
                  showSakugaToast('Costo restablecido al proveedor');
                }}
              >
                Automático (del proveedor)
              </button>
              <div className="price-toggle-row">
                <span className={`price-toggle-label ${!toggleChecked ? 'active-free' : ''}`}>Free</span>
                <SakugaToggle
                  checked={toggleChecked}
                  onChange={(isPaid) => {
                    handleToggleChange(isPaid);
                    setToggleChecked(isPaid);
                    showSakugaToast(isPaid ? 'Modelo marcado como Paid' : 'Modelo marcado como Free');
                  }}
                  label="Alternar entre Free y Paid"
                />
                <span className={`price-toggle-label ${toggleChecked ? 'active-paid' : ''}`}>Paid</span>
              </div>
            </CollapsibleSection>
            <CollapsibleSection
              heading="Capacidades"
              summary={getCapabilitiesSummary()}
              open={expandedSections.has('caps')}
              onToggle={(isOpen) => {
                setExpandedSections((prev) => {
                  const next = new Set(prev);
                  if (isOpen) next.add('caps');
                  else next.delete('caps');
                  return next;
                });
              }}
            >
              {capabilities.map(({ id, active }) => {
                const disabled = active && isCapabilityDisabled(id);
                return (
                  <button
                    key={id}
                    className={`override-menu-item ${disabled ? 'active disabled' : ''}`}
                    onClick={() => {
                      handleToggleCapability(id);
                      showSakugaToast(`${disabled ? 'Restaurada' : 'Anulada'}: ${CAPABILITY_LABELS[id]}`);
                    }}
                  >
                    {disabled ? '✕ ' : ''}
                    {CAPABILITY_LABELS[id]}
                    {disabled && ' (anulado)'}
                  </button>
                );
              })}
            </CollapsibleSection>
            <CollapsibleSection
              heading="Salud / Errores"
              summary={getHealthSummary()}
              open={expandedSections.has('health')}
              onToggle={(isOpen) => {
                setExpandedSections((prev) => {
                  const next = new Set(prev);
                  if (isOpen) next.add('health');
                  else next.delete('health');
                  return next;
                });
              }}
            >
              <button
                className={`override-menu-item health-set-healthy ${health === 'healthy' ? 'active' : ''}`}
                onClick={() => {
                  handleSetHealth('healthy');
                  showSakugaToast('Salud: Saludable');
                }}
              >
                ✓ Saludable
              </button>
              <button
                className={`override-menu-item health-set-timeout ${health === 'timeout' ? 'active' : ''}`}
                onClick={() => {
                  handleSetHealth('timeout');
                  showSakugaToast('Salud: Timeout');
                }}
              >
                ⏱ Timeout
              </button>
              <button
                className={`override-menu-item health-set-rate_limited ${health === 'rate_limited' ? 'active' : ''}`}
                onClick={() => {
                  handleSetHealth('rate_limited');
                  showSakugaToast('Salud: 429 Rate Limit');
                }}
              >
                429 Rate Limit
              </button>
              <button
                className={`override-menu-item health-set-safety_blocked ${health === 'safety_blocked' ? 'active' : ''}`}
                onClick={() => {
                  handleSetHealth('safety_blocked');
                  showSakugaToast('Salud: 422 Safety');
                }}
              >
                422 Safety
              </button>
              <button
                className={`override-menu-item health-set-provider_error ${health === 'provider_error' ? 'active' : ''}`}
                onClick={() => {
                  handleSetHealth('provider_error');
                  showSakugaToast('Salud: Error de proveedor');
                }}
              >
                Error
              </button>
              <button
                className={`override-menu-item health-set-out_of_service ${health === 'out_of_service' ? 'active' : ''}`}
                onClick={() => {
                  handleSetHealth('out_of_service');
                  showSakugaToast('Salud: Fuera de servicio');
                }}
              >
                Fuera de servicio
              </button>
            </CollapsibleSection>
            <div>
              <button
                className="override-menu-item override-menu-item-reset"
                onClick={() => {
                  handleReset();
                  showSakugaToast('Overrides restablecidos');
                }}
              >
                Restablecer modelo
              </button>
              <button
                className="override-menu-item override-menu-item-hide"
                onClick={() => {
                  handleHide();
                  showSakugaToast('Modelo ocultado');
                }}
              >
                Ocultar modelo
              </button>
              <button
                className="override-menu-item override-menu-item-reset"
                onClick={() => {
                  handleResetHealth();
                  showSakugaToast('Salud restablecida');
                }}
              >
                Restablecer salud
              </button>
            </div>
            <SakugaToast />
          </div>,
          document.body
        )
      )}
    </article>
  );
}
