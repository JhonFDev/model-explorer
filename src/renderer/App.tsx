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
import { Toast, useToast } from './components/Toast';
import type { Model, ModelOverride, Provider } from './types/models';
import './styles/tokens.css';
import './styles/sakuga.css';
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
    setFavoriteFilter,
    setHealthFilter,
    toggleModelFavorite,
    setModelHealth,
    resetModelHealth,
    getModelHealth,
    isModelFavorite,
    setModelOverride,
    resetModelOverride,
    getModelOverride,
    effectiveModelCost,
  } = useModels();

  const { tokens, scene, loading: themeLoading } = useTheme();
  const { toasts, show, dismiss } = useToast();

  const [view, setView] = useState<'grid' | 'table' | 'compare'>('grid');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [detailModel, setDetailModel] = useState<Model | null>(null);
  

  // Counters reflect the currently filtered set so the global header
  // stays in sync with the table (and grid) as the user types or toggles filters.
  const filteredStats = useMemo(() => {
    const free = filteredModels.filter(
      (m) => effectiveModelCost(m.id) === 'free',
    ).length;
    const paid = filteredModels.filter(
      (m) => effectiveModelCost(m.id) === 'paid',
    ).length;
    return { free, paid, total: filteredModels.length };
  }, [filteredModels, effectiveModelCost]);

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



  const viewContent = view === 'grid' ? (
    <ModelGrid
      models={filteredModels}
      onModelClick={(model) => setDetailModel(model)}
      setModelOverride={setModelOverride}
      resetModelOverride={resetModelOverride}
      getModelOverride={getModelOverride}
      effectiveModelCost={effectiveModelCost}
      showToast={show}
      isModelFavorite={isModelFavorite}
      toggleModelFavorite={toggleModelFavorite}
      getModelHealth={getModelHealth}
      setModelHealth={setModelHealth}
      resetModelHealth={resetModelHealth}
    />
  ) : view === 'table' ? (
    <ComparisonTable
      models={filteredModels}
      onModelSelect={setSelectedForCompare}
      selectedModelIds={selectedForCompare}
      setModelOverride={setModelOverride}
      resetModelOverride={resetModelOverride}
      getModelOverride={getModelOverride}
      effectiveModelCost={effectiveModelCost}
      showToast={show}
      isModelFavorite={isModelFavorite}
      toggleModelFavorite={toggleModelFavorite}
      getModelHealth={getModelHealth}
      setModelHealth={setModelHealth}
      resetModelHealth={resetModelHealth}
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
  );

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
            stats={filteredStats}
            providers={providerTabs}
            view={view}
            onViewChange={setView}
            favoriteOnly={filters.favoriteOnly || false}
            onToggleFavorite={(fav) => setFavoriteFilter(fav)}
            healthFilter={filters.healthFilter || 'all'}
            onSetHealthFilter={(hf) => setHealthFilter(hf)}
          />

          {viewContent}
        <Toast toasts={toasts} onDismiss={dismiss} />
        </main>

        {detailModel && (
          <ModelDetail model={detailModel} onClose={() => setDetailModel(null)} />
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;