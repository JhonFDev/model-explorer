/**
 * Model Explorer — Main App Component
 * Wires together all components and hooks
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { ModelGrid } from './components/ModelGrid';
import { ComparisonTable } from './components/ComparisonTable';
import { SideBySideCompare } from './components/SideBySideCompare';
import { ModelDetail } from './components/ModelDetail';
import { AuroraScene } from './components/AuroraScene';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useModels } from './hooks/useModels';
import { useTheme } from './hooks/useTheme';
import type { ContextFilter, Model, Provider } from './types/models';
import './styles/tokens.css';
import './components/App.css';

function App() {
  const {
    providers,
    allModels,
    filteredModels,
    filters,
    loading,
    error,
    refresh,
    setFilters,
    clearFilters,
    stats,
  } = useModels();

  const { tokens, scene, loading: themeLoading } = useTheme();

  const [view, setView] = useState<'grid' | 'table' | 'compare'>('grid');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [detailModel, setDetailModel] = useState<Model | null>(null);
  const [contextFilter, setContextFilter] = useState<ContextFilter>('input-output');

  // Counters reflect the currently filtered set so the global header
  // stays in sync with the table (and grid) as the user types or toggles filters.
  const filteredStats = useMemo(() => {
    const free = filteredModels.filter(m => m.costCategory === 'free').length;
    const paid = filteredModels.filter(m => m.costCategory === 'paid').length;
    return { free, paid, total: filteredModels.length };
  }, [filteredModels]);

  // Dynamic provider tabs with counts from loaded data
  const providerTabs = useMemo(() => [
    { id: 'all', label: 'All', count: filteredStats.total },
    ...providers.map(p => ({
      id: p.id,
      label: p.name,
      count: p.models.length,
    })),
  ], [providers, filteredStats.total]);

  // Sync provider filter
  const handleProviderChange = useCallback((provider: string) => {
    setFilters({ providers: provider === 'all' ? [] : [provider] });
  }, [setFilters]);

  const providerList = filters.providers ?? [];
  const activeProvider = providerList.length === 1 ? providerList[0] : 'all';

  // Sync capability filters
  const handleToggleCapability = useCallback((cap: string) => {
    setFilters({
      capabilities: filters.capabilities.includes(cap)
        ? filters.capabilities.filter(c => c !== cap)
        : [...filters.capabilities, cap],
    });
  }, [filters.capabilities, setFilters]);

  // Sync cost filters
  const handleToggleCost = useCallback((cost: string) => {
    setFilters({
      costCategories: filters.costCategories.includes(cost)
        ? filters.costCategories.filter(c => c !== cost)
        : [...filters.costCategories, cost],
    });
  }, [filters.costCategories, setFilters]);

  const handleContextFilterChange = useCallback((filter: ContextFilter) => {
    setFilters({ contextFilter: filter });
    setContextFilter(filter);
  }, [setFilters]);

  return (
    <ErrorBoundary>
      <AuroraScene sceneCode={tokens?.sceneCode} opacity={0.5} />
      <div className="app">
        <Header onRefresh={refresh} />

        <main className="main" role="main">
          <Toolbar
            searchQuery={filters.searchQuery || ''}
            onSearchChange={(query) => setFilters({ searchQuery: query })}
            selectedCapabilities={filters.capabilities || []}
            onToggleCapability={handleToggleCapability}
            selectedCosts={filters.costCategories || []}
            onToggleCost={handleToggleCost}
            selectedProvider={activeProvider}
            onProviderChange={handleProviderChange}
            selectedContextFilter={contextFilter}
            onContextFilterChange={handleContextFilterChange}
            stats={filteredStats}
            providers={providerTabs}
            view={view}
            onViewChange={setView}
          />

          {loading && (
            <div className="loading-state" role="status" aria-live="polite">
              <div className="skeleton-grid">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="skeleton-card" />
                ))}
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="error-banner" role="alert">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{error}</span>
              <button className="btn btn-ghost" onClick={refresh}>Retry</button>
            </div>
          )}

          {view === 'grid' ? (
            <ModelGrid
              models={filteredModels}
              onModelClick={(model) => setDetailModel(model)}
            />
          ) : view === 'table' ? (
            <ComparisonTable
              models={filteredModels}
              onModelSelect={setSelectedForCompare}
              selectedModelIds={selectedForCompare}
            />
          ) : (
            <SideBySideCompare
              models={filteredModels}
              selectedModelIds={selectedForCompare}
              onModelSelect={setSelectedForCompare}
              onBackToTable={() => setView('table')}
              onAddThird={() => {
                const next = filteredModels.find(m => !selectedForCompare.includes(m.id));
                if (next) setSelectedForCompare([...selectedForCompare, next.id]);
              }}
              onSwap={() => {
                if (selectedForCompare.length === 2) {
                  setSelectedForCompare([selectedForCompare[1], selectedForCompare[0]]);
                }
              }}
              onRemove={(modelId) => {
                setSelectedForCompare(selectedForCompare.filter(id => id !== modelId));
              }}
            />
          )}
        </main>

        {detailModel && (
          <ModelDetail model={detailModel} onClose={() => setDetailModel(null)} />
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;