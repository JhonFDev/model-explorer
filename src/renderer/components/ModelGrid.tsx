/**
 * ModelGrid Component
 * Virtualized grid of ModelCards using react-window (v2 API)
 */

import { useCallback, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { Grid } from 'react-window';
import type { CellComponentProps } from 'react-window';
import type {
  Model,
  ModelOverride,
  ModelHealthStatus,
} from '../types/models';
import { ModelCard } from './ModelCard';
import './ModelGrid.css';

interface ModelGridProps {
  models: Model[];
  onModelClick?: (model: Model) => void;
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

interface CellDataProps {
  models: Model[];
  columnCount: number;
  onModelClick?: (model: Model) => void;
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

// Minimum cell width, gap included; cells stretch evenly to fill the grid.
const MIN_CELL_WIDTH = 340;
// Fits a 3-line name plus wrapped metadata and capability badges at the minimum width.
const CARD_HEIGHT = 344;
const GAP = 16;

function CellComponent({
  columnIndex,
  rowIndex,
  style,
  models,
  columnCount,
  onModelClick,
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
}: CellComponentProps<CellDataProps>): ReactElement { 
  const index = rowIndex * columnCount + columnIndex;
  const model = models[index];

  if (!model) return <div style={style} />;

  return (
    <div style={{ ...style, padding: GAP / 2, boxSizing: 'border-box' }}>
      <ModelCard
        model={model}
        onClick={() => onModelClick?.(model)}
        setModelOverride={setModelOverride}
        resetModelOverride={resetModelOverride}
        getModelOverride={getModelOverride}
        effectiveModelCost={effectiveModelCost}
        showToast={showToast}
        isModelFavorite={isModelFavorite}
        toggleModelFavorite={toggleModelFavorite}
        getModelHealth={getModelHealth}
        setModelHealth={setModelHealth}
        resetModelHealth={resetModelHealth}
      />
    </div>
  );
}

export function ModelGrid({
  models,
  onModelClick,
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
}: ModelGridProps) {
  const [columnCount, setColumnCount] = useState(1);

  const handleResize = useCallback(({ width }: { width: number }) => {
    setColumnCount(Math.max(1, Math.floor(width / MIN_CELL_WIDTH)));
  }, []);

  const rowCount = Math.ceil(models.length / columnCount);

  const cellProps = useMemo(
    () => ({
      models,
      columnCount,
      onModelClick,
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
    }),
    [
      models,
      columnCount,
      onModelClick,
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
    ]
  );

  if (models.length === 0) {
    return (
      <div className="empty-state" role="status" aria-live="polite">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
        <h3>No models found</h3>
        <p>Try adjusting your filters or search query.</p>
      </div>
    );
  }

  return (
    <Grid
      className="model-grid"
      role="list"
      aria-label="Available models"
      columnCount={columnCount}
      columnWidth={`${100 / columnCount}%`}
      rowCount={rowCount}
      rowHeight={CARD_HEIGHT + GAP}
      overscanCount={2}
      onResize={handleResize}
      cellComponent={CellComponent}
      cellProps={cellProps}
      style={{ flex: 1, minHeight: 0 }}
    />
  );
}
