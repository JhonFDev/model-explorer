/**
 * ComparisonTable Component
 * Dense data table with sorting, multi-select for comparison
 * Supports manual per-model overrides via the Actions button menu.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CollapsibleSection, SakugaToggle, SakugaToast, useSakugaToast } from './sakuga-wrappers';
import type {
  Model,
  ModelOverride,
  ModelCostOverride,
  ModelHealthStatus,
} from '../types/models';
import { getEffectivePrice } from '../services/modelFilters';
import './ComparisonTable.css';

interface ComparisonTableProps {
  models: Model[];
  onModelSelect: (modelIds: string[]) => void;
  selectedModelIds: string[];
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

const CAPABILITY_ICONS: Record<string, React.ReactNode> = {
  reasoning: (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  image: (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
    </svg>
  ),
  text: (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  audio: (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path d="M11 5v14" />
      <path d="M17 12a5 5 0 0 1 0 10" />
      <path d="M23 19a10 10 0 0 1-10-10" />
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

interface SortState {
  column: string | null;
  direction: 'asc' | 'desc';
}

export function ComparisonTable({
  models,
  onModelSelect,
  selectedModelIds,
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
}: ComparisonTableProps) { 
  const [sortState, setSortState] = useState<SortState>({ column: null, direction: 'asc' });
  const [openMenuModelId, setOpenMenuModelId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [popoverDimensions, setPopoverDimensions] = useState<{ width: number; height: number } | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['cost']));
  const [toggleChecked, setToggleChecked] = useState(false);
  const [copiedModelId, setCopiedModelId] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const { show: showSakugaToast, ref: toastRef } = useSakugaToast();

  useEffect(() => {
    const close = () => setOpenMenuModelId(null);
    const handleScroll = () => close();
    const handleResize = () => close();
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (openMenuModelId && !document.body.contains(e.target as Node)) {
        close();
      }
    };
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
  }, [openMenuModelId]);

  const handleCopy = useCallback(async (text: string, modelId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedModelId(modelId);
      setTimeout(() => setCopiedModelId(null), 600);
    } catch {
      // clipboard may be unavailable
    }
  }, []);

  const selectedSet = useMemo(() => new Set(selectedModelIds), [selectedModelIds]);

  const filteredAndSortedModels = useMemo(() => {
    let result = models;

    if (sortState.column) {
      const { column, direction } = sortState;
      result = [...result].sort((a, b) => {
        let aVal: any = (a as any)[column] ?? '';
        let bVal: any = (b as any)[column] ?? '';

        if (column === 'cost') {
          aVal = effectiveModelCost ? effectiveModelCost(a.id) === 'paid' ? 1 : 0 : (a.costCategory === 'free' ? 0 : 1);
          bVal = effectiveModelCost ? effectiveModelCost(b.id) === 'paid' ? 1 : 0 : (b.costCategory === 'free' ? 0 : 1);
        } else if (column === 'capabilities') {
          aVal = Object.values(a.capabilities).filter(Boolean).length;
          bVal = Object.values(b.capabilities).filter(Boolean).length;
        }

        let cmp = 0;
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          cmp = aVal - bVal;
        } else {
          cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
        }
        return direction === 'asc' ? cmp : -cmp;
      });
    }

    return result;
  }, [models, sortState, effectiveModelCost]);

  const handleSort = useCallback((column: string) => {
    setSortState((prev) => ({
      column,
      direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  const toggleModelSelection = useCallback((modelId: string) => {
    const newSelected = selectedSet.has(modelId)
      ? selectedModelIds.filter((id) => id !== modelId)
      : [...selectedModelIds, modelId];
    onModelSelect(newSelected);
  }, [selectedModelIds, selectedSet, onModelSelect]);

  const toggleSelectAll = useCallback(() => {
    if (selectedSet.size === filteredAndSortedModels.length && filteredAndSortedModels.length > 0) {
      onModelSelect([]);
    } else {
      onModelSelect(filteredAndSortedModels.map((m) => m.id));
    }
  }, [filteredAndSortedModels, selectedSet.size, onModelSelect]);

  const toggleMenu = useCallback((e: React.MouseEvent, modelId: string) => {
    e.stopPropagation();
    const btn = e.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    const MARGIN = 8;
    const gap = 4;
    const spaceBelow = window.innerHeight - rect.bottom - MARGIN;
    const spaceAbove = rect.top - MARGIN;
    const popoverHeight = popoverDimensions?.height ?? 240;
    const popoverWidth = popoverDimensions?.width ?? 240;

    let top: number;
    let left: number;

    if (spaceBelow >= popoverHeight) {
      top = rect.bottom + gap;
    } else if (spaceAbove >= popoverHeight) {
      top = rect.top - popoverHeight - gap;
    } else if (spaceAbove >= spaceBelow) {
      top = rect.top - popoverHeight - gap;
    } else {
      top = rect.bottom + gap;
    }

    left = Math.min(rect.left, window.innerWidth - popoverWidth - MARGIN);
    left = Math.max(left, MARGIN);

    if (top < MARGIN) top = MARGIN;
    if (top + popoverHeight > window.innerHeight - MARGIN) {
      top = window.innerHeight - popoverHeight - MARGIN;
    }

    setMenuPosition({ top, left });
    setOpenMenuModelId((prev) => (prev === modelId ? null : modelId));
  }, []);

  const toggleSection = useCallback((section: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }, []);

  const getCostSummary = useCallback((model: Model) => {
    const override = getModelOverride?.(model.id);
    if (!override?.cost) return 'Automático (del proveedor)';
    return override.cost === 'free' ? 'Free' : 'Paid';
  }, [getModelOverride]);

  useEffect(() => {
    const override = getModelOverride?.(openMenuModelId ?? '');
    setToggleChecked(override?.cost === 'paid');
  }, [openMenuModelId, getModelOverride]);

  const handleToggleChange = useCallback((modelId: string, isPaid: boolean) => {
    setModelOverride?.(modelId, { cost: isPaid ? 'paid' : 'free' });
    showToast?.(
      isPaid ? 'Costo anulado: Paid' : 'Costo anulado: Free',
      'success'
    );
  }, [setModelOverride, showToast]);

  const getCapabilitiesSummary = useCallback((model: Model) => {
    const override = getModelOverride?.(model.id);
    if (!override?.capabilities) return 'Normal';
    const disabled = Object.values(override.capabilities).filter((v) => v === 'disabled').length;
    if (disabled === 0) return 'Normal';
    return `${disabled} anuladas`;
  }, [getModelOverride]);

  const getHealthSummary = useCallback((model: Model) => {
    const health = getModelHealth?.(model.id) ?? 'healthy';
    return HEALTH_BADGE_STYLE[health].label;
  }, [getModelHealth]);

  const getCapabilityTags = (model: Model) => {
    const caps: string[] = [];
    if (model.capabilities.reasoning) caps.push('reasoning');
    if (model.capabilities.image) caps.push('image');
    if (model.capabilities.text) caps.push('text');
    if (model.capabilities.audio) caps.push('audio');
    return caps;
  };

  const isCapabilityDisabled = (model: Model, cap: string) => {
    const override = getModelOverride?.(model.id);
    return (
      model.capabilities[cap as keyof typeof model.capabilities] &&
      override?.capabilities?.[cap] === 'disabled'
    );
  };

  const formatContextOutput = (model: Model) => {
    const ctx = model.contextWindow != null ? model.contextWindow.toLocaleString() : '—';
    const out = model.maxTokens != null ? model.maxTokens.toLocaleString() : '—';
    return `${ctx} / ${out}`;
  };

  const formatCost = (model: Model) => {
    const override = getModelOverride?.(model.id);
    const isOverridden = !!override?.cost;
    const overrides = override ? { [model.id]: override } : undefined;
    const { category: effectiveCost, costPer1k } = getEffectivePrice(model, overrides);
    const health = getModelHealth?.(model.id) ?? 'healthy';
    const healthBadge = HEALTH_BADGE_STYLE[health];
    if (effectiveCost === 'free') {
      return {
        label: 'Free',
        free: true,
        isOverridden,
        health,
        healthLabel: healthBadge?.label,
        healthColor: healthBadge?.color,
      };
    }
    return {
      label: `$${(costPer1k ?? model.estimatedCostPer1kTokens ?? 0).toFixed(4)}/1K`,
      free: false,
      isOverridden,
      health,
      healthLabel: healthBadge?.label,
      healthColor: healthBadge?.color,
    };
  };

  const renderOverrideMenu = (model: Model): React.ReactNode => {
    if (!setModelOverride || !getModelOverride || !menuPosition) return null;
    const override = getModelOverride(model.id);

    const menuContent = (
      <div
        ref={popoverRef}
        className="override-menu override-menu-accordion"
        style={{ position: 'fixed', top: menuPosition.top, left: menuPosition.left, zIndex: 200, maxHeight: Math.max(window.innerHeight - 16, 0), overflowY: 'auto' }}
      >
        <CollapsibleSection
          heading="Precio / Costo"
          summary={getCostSummary(model)}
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
              setModelOverride(model.id, { cost: 'auto' });
              setOpenMenuModelId(null);
              setToggleChecked(false);
              showSakugaToast('Costo restablecido al proveedor');
            }}
          >
            Automático (del proveedor)
          </button>
          <div className="price-toggle-row">
            <span className="price-toggle-label">Free</span>
            <SakugaToggle
              checked={toggleChecked}
              onChange={(isPaid) => {
                handleToggleChange(model.id, isPaid);
                setToggleChecked(isPaid);
                setOpenMenuModelId(null);
                showSakugaToast(isPaid ? 'Modelo marcado como Paid' : 'Modelo marcado como Free');
              }}
              label="Alternar entre Free y Paid"
            />
            <span className="price-toggle-label">Paid</span>
          </div>
        </CollapsibleSection>
        <CollapsibleSection
          heading="Capacidades"
          summary={getCapabilitiesSummary(model)}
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
          {expandedSections.has('caps') && (
            <div className="accordion-content">
              {['reasoning', 'image', 'text', 'audio'].map((cap) => {
            const disabled = isCapabilityDisabled(model, cap);
            const label = CAPABILITY_LABELS[cap] ?? cap;
            return (
              <button
                key={cap}
                className={`override-menu-item ${disabled ? 'active disabled' : ''}`}
                onClick={() => {
                  const next = { ...(override?.capabilities ?? {}) };
                  if (disabled) delete next[cap];
                  else next[cap] = 'disabled';
                  setModelOverride(model.id, { capabilities: next });
                  setOpenMenuModelId(null);
                  showToast?.(
                    disabled
                      ? `${cap.charAt(0).toUpperCase() + cap.slice(1)} restaurada`
                      : `${cap.charAt(0).toUpperCase() + cap.slice(1)} anulada`,
                    'success'
                  );
                }}
              >
                {disabled ? '✕ ' : ''}
                {label}
                {disabled && ' (anulado)'}
              </button>
            );
          })}
        </div>
      )}
    </CollapsibleSection>
        <CollapsibleSection
          heading="Salud / Errores"
          summary={getHealthSummary(model)}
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
          {expandedSections.has('health') && (
            <div className="accordion-content">
          <button
            className={`override-menu-item health-set-healthy ${override?.health === 'healthy' || !override?.health ? 'active' : ''}`}
            onClick={() => {
              setModelHealth?.(model.id, 'healthy');
              setOpenMenuModelId(null);
              showSakugaToast('Salud restablecida');
            }}
          >
            ✓ Saludable
          </button>
          <button
            className={`override-menu-item health-set-timeout ${override?.health === 'timeout' ? 'active' : ''}`}
            onClick={() => {
              setModelHealth?.(model.id, 'timeout', {
                lastErrorAt: new Date().toISOString(),
                lastErrorMessage: 'Tiempo de espera agotado',
              });
              setOpenMenuModelId(null);
              showSakugaToast('Salud: Timeout');
            }}
          >
            ⏱ Timeout
          </button>
          <button
            className={`override-menu-item health-set-rate_limited ${override?.health === 'rate_limited' ? 'active' : ''}`}
            onClick={() => {
              setModelHealth?.(model.id, 'rate_limited', {
                lastErrorAt: new Date().toISOString(),
                lastErrorMessage: 'Límite de tasa excedido (429)',
              });
              setOpenMenuModelId(null);
              showSakugaToast('Salud: 429 Rate Limit');
            }}
          >
            429 Rate Limit
          </button>
          <button
            className={`override-menu-item health-set-safety_blocked ${override?.health === 'safety_blocked' ? 'active' : ''}`}
            onClick={() => {
              setModelHealth?.(model.id, 'safety_blocked', {
                lastErrorAt: new Date().toISOString(),
                lastErrorMessage: 'Filtrado por seguridad de contenido (422)',
              });
              setOpenMenuModelId(null);
              showSakugaToast('Salud: 422 Safety Blocked');
            }}
          >
            422 Safety
          </button>
          <button
            className={`override-menu-item health-set-provider_error ${override?.health === 'provider_error' ? 'active' : ''}`}
            onClick={() => {
              setModelHealth?.(model.id, 'provider_error', {
                lastErrorAt: new Date().toISOString(),
                lastErrorMessage: 'Error del proveedor (5xx)',
              });
              setOpenMenuModelId(null);
              showSakugaToast('Salud: Error de proveedor');
            }}
          >
            Error
          </button>
          <button
            className={`override-menu-item health-set-out_of_service ${override?.health === 'out_of_service' ? 'active' : ''}`}
            onClick={() => {
              setModelHealth?.(model.id, 'out_of_service', {
                lastErrorAt: new Date().toISOString(),
                lastErrorMessage: 'Fuera de servicio',
              });
              setOpenMenuModelId(null);
              showSakugaToast('Salud: Fuera de servicio');
            }}
          >
            Fuera de servicio
          </button>
            </div>
          )}
        </CollapsibleSection>
        <div>
          <button
            className="override-menu-item override-menu-item-reset"
            onClick={() => {
              resetModelOverride?.(model.id);
              setOpenMenuModelId(null);
              showSakugaToast('Overrides restablecidos');
            }}
          >
            Restablecer modelo
          </button>
          <button
            className="override-menu-item override-menu-item-hide"
            onClick={() => {
              setModelOverride(model.id, { hidden: true });
              setOpenMenuModelId(null);
              showSakugaToast('Modelo ocultado');
            }}
          >
            Ocultar modelo
          </button>
        </div>
        <SakugaToast />
      </div>
    );

    return createPortal(menuContent, document.body);
  };

  useLayoutEffect(() => {
    if (openMenuModelId && popoverRef.current) {
      const { offsetWidth, offsetHeight } = popoverRef.current;
      setPopoverDimensions({ width: offsetWidth, height: offsetHeight });
    }
  }, [openMenuModelId, expandedSections]);

  return (
    <div className="comparison-table-container">
      <div className="table-wrapper">
        <table className="comparison-table" role="grid" aria-label="Models comparison">
          <thead>
            <tr>
              <th scope="col" style={{ width: '48px' }}>
                <input
                  type="checkbox"
                  checked={selectedSet.size === filteredAndSortedModels.length && filteredAndSortedModels.length > 0}
                  onChange={toggleSelectAll}
                  aria-label="Select all models"
                />
              </th>
              <th
                scope="col"
                className="sortable"
                onClick={() => handleSort('name')}
                style={{ minWidth: '220px' }}
              >
                Model
                <span className="sort-icon">
                  {sortState.column === 'name' && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <line
                        x1="12"
                        y1={sortState.direction === 'asc' ? 19 : 5}
                        x2="12"
                        y2={sortState.direction === 'asc' ? 5 : 19}
                      />
                      <polyline points="19 12 12 5 5 12" />
                    </svg>
                  )}
                </span>
              </th>
              <th
                scope="col"
                className="sortable"
                onClick={() => handleSort('capabilities')}
                style={{ minWidth: '180px' }}
              >
                Capabilities
                <span className="sort-icon">
                  {sortState.column === 'capabilities' && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <line
                        x1="12"
                        y1={sortState.direction === 'asc' ? 19 : 5}
                        x2="12"
                        y2={sortState.direction === 'asc' ? 5 : 19}
                      />
                      <polyline points="19 12 12 5 5 12" />
                    </svg>
                  )}
                </span>
              </th>
              <th
                scope="col"
                className="sortable"
                onClick={() => handleSort('contextOutput')}
                style={{ minWidth: '120px' }}
              >
                Context / Output
                <span className="sort-icon">
                  {sortState.column === 'contextOutput' && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <line
                        x1="12"
                        y1={sortState.direction === 'asc' ? 19 : 5}
                        x2="12"
                        y2={sortState.direction === 'asc' ? 5 : 19}
                      />
                      <polyline points="19 12 12 5 5 12" />
                    </svg>
                  )}
                </span>
              </th>
              <th
                scope="col"
                className="sortable"
                onClick={() => handleSort('api')}
                style={{ minWidth: '140px' }}
              >
                API Type
                <span className="sort-icon">
                  {sortState.column === 'api' && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <line
                        x1="12"
                        y1={sortState.direction === 'asc' ? 19 : 5}
                        x2="12"
                        y2={sortState.direction === 'asc' ? 5 : 19}
                      />
                      <polyline points="19 12 12 5 5 12" />
                    </svg>
                  )}
                </span>
              </th>
              <th
                scope="col"
                className="sortable"
                onClick={() => handleSort('cost')}
                style={{ minWidth: '140px' }}
              >
                Cost (per 1K)
                <span className="sort-icon">
                  {sortState.column === 'cost' && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <line
                        x1="12"
                        y1={sortState.direction === 'asc' ? 19 : 5}
                        x2="12"
                        y2={sortState.direction === 'asc' ? 5 : 19}
                      />
                      <polyline points="19 12 12 5 5 12" />
                    </svg>
                  )}
                </span>
              </th>
              <th scope="col" style={{ minWidth: '80px', textAlign: 'right' }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedModels.length === 0 ? (
              <tr className="empty-row">
                <td colSpan={8}>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <line x1="12" y1="8" x2="12" y2="16" />
                    <line x1="8" y1="12" x2="16" y2="12" />
                  </svg>
                  <p>No models match your filters</p>
                </td>
              </tr>
            ) : (
              filteredAndSortedModels.map((model) => {
                const isSelected = selectedSet.has(model.id);
                const cost = formatCost(model);
                const capabilities = getCapabilityTags(model);
                const copyBtnClass = copiedModelId === model.id
                  ? 'action-btn action-btn-copy sakuga-copy-flash'
                  : 'action-btn action-btn-copy';

                return (
                  <tr
                    key={model.id}
                    className={isSelected ? 'selected' : ''}
                    onClick={(e) => {
                      if (!e.target.closest('button, input')) {
                        toggleModelSelection(model.id);
                      }
                    }}
                  >
                    <td style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleModelSelection(model.id);
                        }}
                        aria-label={`Select ${model.name} for comparison`}
                      />
                    </td>
                    <td className="col-name">
                      <div className="model-name">{model.name}</div>
                      <div className="model-provider">
                        {model.providerId === 'nvidia' ? 'NVIDIA' : 'OpenRouter'}
                      </div>
                    </td>
                    <td className="col-capabilities">
                      <div className="capability-tags">
                        {capabilities.map((cap) => (
                          <span
                            key={cap}
                            className={`cap-tag ${cap}${isCapabilityDisabled(model, cap) ? ' overridden-disabled' : ''}`}
                            title={
                              isCapabilityDisabled(model, cap)
                                ? `${cap.charAt(0).toUpperCase() + cap.slice(1)} (anulado manualmente)`
                                : undefined
                            }
                          >
                            {CAPABILITY_ICONS[cap]}
                            {isCapabilityDisabled(model, cap) && <span className="override-mark">✕</span>}
                            {cap.charAt(0).toUpperCase() + cap.slice(1)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="col-context">{formatContextOutput(model)}</td>
                    <td className="col-api">{model.api}</td>
                    <td className="col-cost">
                      <span
                        className={`cost-badge ${cost.free ? 'free' : 'paid'}${cost.isOverridden ? ' overridden' : ''}`}
                        title={
                          cost.isOverridden
                            ? `Costo anulado manualmente: ${cost.label}`
                            : undefined
                        }
                      >
                        {cost.label}
                        {cost.isOverridden && <span className="override-mark">↻</span>}
                      </span>
                      {cost.health && cost.health !== 'healthy' && (
                        <span
                          className="health-badge"
                          style={{ color: cost.healthColor }}
                          title={cost.healthLabel ? `${cost.healthLabel}${cost.lastErrorAt ? ` · ${cost.lastErrorAt}` : ''}` : ''}
                        >
                          {cost.healthLabel}
                        </span>
                      )}
                    </td>
                    <td className="col-actions" style={{ textAlign: 'right' }}>
                      <button
                        className="action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMenu(e, model.id);
                        }}
                        aria-label={`Acciones para ${model.name}`}
                        title="Acciones"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <rect x="3" y="3" width="7" height="7" rx="1" />
                          <rect x="14" y="3" width="7" height="7" rx="1" />
                          <rect x="3" y="14" width="7" height="7" rx="1" />
                          <rect x="14" y="14" width="7" height="7" rx="1" />
                        </svg>
                      </button>
                      <button
                        className="action-btn action-btn-copy"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(model.id, model.id);
                        }}
                        aria-label={`Copiar ID de ${model.name}`}
                        title="Copiar ID"
                        className={copyBtnClass}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                      </button>
                      <button
                        className={`action-btn action-btn-favorite ${isModelFavorite?.(model.id) ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = toggleModelFavorite?.(model.id);
                          showToast?.(next ? 'Añadido a favoritos' : 'Quitado de favoritos', 'info');
                        }}
                        aria-label={isModelFavorite?.(model.id) ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                        title={isModelFavorite?.(model.id) ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polygon points="12 2 15 8 22 9 17 14 18 22 12 18 6 22 7 14 2 9 9 8" />
                        </svg>
                      </button>
                      {openMenuModelId === model.id && renderOverrideMenu(model)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
