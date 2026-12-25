/**
 * ComparisonTable Component
 * Dense data table with sorting, multi-select for comparison
 *
 * Filtering is owned by the global header (Toolbar in App). This component
 * only renders the table over the already-filtered `models` prop plus local
 * sorting and multi-selection.
 */

import { useState, useMemo, useCallback } from 'react';
import type { Model } from '../types/models';
import './ComparisonTable.css';

interface ComparisonTableProps {
  models: Model[];
  onModelSelect: (modelIds: string[]) => void;
  selectedModelIds: string[];
}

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

interface SortState {
  column: string | null;
  direction: 'asc' | 'desc';
}

export function ComparisonTable({
  models,
  onModelSelect,
  selectedModelIds,
}: ComparisonTableProps) {
  const [sortState, setSortState] = useState<SortState>({ column: null, direction: 'asc' });

  const selectedSet = useMemo(() => new Set(selectedModelIds), [selectedModelIds]);

  const filteredAndSortedModels = useMemo(() => {
    let result = models;

    // Sorting
    if (sortState.column) {
      const { column, direction } = sortState;
      result = [...result].sort((a, b) => {
        let aVal: any = (a as any)[column] ?? '';
        let bVal: any = (b as any)[column] ?? '';

        // Handle nested properties
        if (column === 'cost') {
          aVal = a.costCategory === 'free' ? 0 : (a.estimatedCostPer1kTokens || 0);
          bVal = b.costCategory === 'free' ? 0 : (b.estimatedCostPer1kTokens || 0);
        } else if (column === 'capabilities') {
          aVal = Object.values(a.capabilities).filter(Boolean).length;
          bVal = Object.values(b.capabilities).filter(Boolean).length;
        }

        let result = 0;
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          result = aVal - bVal;
        } else {
          result = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
        }
        return direction === 'asc' ? result : -result;
      });
    }

    return result;
  }, [models, sortState]);

  const handleSort = useCallback((column: string) => {
    setSortState(prev => ({
      column,
      direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  const toggleModelSelection = useCallback((modelId: string) => {
    const newSelected = selectedSet.has(modelId)
      ? selectedModelIds.filter(id => id !== modelId)
      : [...selectedModelIds, modelId];
    onModelSelect(newSelected);
  }, [selectedModelIds, selectedSet, onModelSelect]);

  const toggleSelectAll = useCallback(() => {
    if (selectedSet.size === filteredAndSortedModels.length && filteredAndSortedModels.length > 0) {
      onModelSelect([]);
    } else {
      onModelSelect(filteredAndSortedModels.map(m => m.id));
    }
  }, [filteredAndSortedModels, selectedSet.size, onModelSelect]);

  const getCapabilityTags = (model: Model) => {
    return [
      model.capabilities.reasoning && 'reasoning',
      model.capabilities.image && 'image',
      model.capabilities.text && 'text',
      model.capabilities.audio && 'audio',
    ].filter(Boolean) as string[];
  };

  const formatContextOutput = (model: Model) => {
    const ctx = model.contextWindow != null ? model.contextWindow.toLocaleString() : '—';
    const out = model.maxTokens != null ? model.maxTokens.toLocaleString() : '—';
    return `${ctx} / ${out}`;
  };

  const formatCost = (model: Model) => {
    if (model.costCategory === 'free') return { label: 'Free', free: true };
    return { label: `$${model.estimatedCostPer1kTokens?.toFixed(4) || '0'}/1K`, free: false };
  };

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
                  indeterminate={selectedSet.size > 0 && selectedSet.size < filteredAndSortedModels.length}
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
                      <line x1="12" y1={sortState.direction === 'asc' ? 19 : 5} x2="12" y2={sortState.direction === 'asc' ? 5 : 19} />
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
                      <line x1="12" y1={sortState.direction === 'asc' ? 19 : 5} x2="12" y2={sortState.direction === 'asc' ? 5 : 19} />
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
                      <line x1="12" y1={sortState.direction === 'asc' ? 19 : 5} x2="12" y2={sortState.direction === 'asc' ? 5 : 19} />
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
                      <line x1="12" y1={sortState.direction === 'asc' ? 19 : 5} x2="12" y2={sortState.direction === 'asc' ? 5 : 19} />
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
                      <line x1="12" y1={sortState.direction === 'asc' ? 19 : 5} x2="12" y2={sortState.direction === 'asc' ? 5 : 19} />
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
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <line x1="12" y1="8" x2="12" y2="16" />
                    <line x1="8" y1="12" x2="16" y2="12" />
                  </svg>
                  <p>No models match your filters</p>
                </td>
              </tr>
            ) : (
              filteredAndSortedModels.map(model => {
                const isSelected = selectedSet.has(model.id);
                const cost = formatCost(model);
                const capabilities = getCapabilityTags(model);

                return (
                  <tr
                    key={model.id}
                    className={isSelected ? 'selected' : ''}
                    onClick={e => {
                      if (!e.target.closest('button, input')) {
                        toggleModelSelection(model.id);
                      }
                    }}
                  >
                    <td style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={e => { e.stopPropagation(); toggleModelSelection(model.id); }}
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
                        {capabilities.map(cap => (
                          <span key={cap} className={`cap-tag ${cap}`}>
                            {CAPABILITY_ICONS[cap]}
                            {cap.charAt(0).toUpperCase() + cap.slice(1)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="col-context">
                      {formatContextOutput(model)}
                    </td>
                    <td className="col-api">
                      {model.api}
                    </td>
                    <td className="col-cost">
                      <span className={`cost-badge ${cost.free ? 'free' : 'paid'}`}>
                        {cost.label}
                      </span>
                    </td>
                    <td className="col-actions" style={{ textAlign: 'right' }}>
                      <button
                        className="action-btn"
                        onClick={e => { e.stopPropagation(); onModelSelect([model.id]); }}
                        aria-label={`Compare ${model.name}`}
                        title="Compare"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                          <rect x="3" y="3" width="7" height="7" rx="1" />
                          <rect x="14" y="3" width="7" height="7" rx="1" />
                          <rect x="3" y="14" width="7" height="7" rx="1" />
                          <rect x="14" y="14" width="7" height="7" rx="1" />
                        </svg>
                      </button>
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
