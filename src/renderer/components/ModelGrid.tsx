/**
 * ModelGrid Component
 * Virtualized grid of ModelCards using react-window (v2 API)
 */

import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { Grid } from 'react-window';
import type { CellComponentProps } from 'react-window';
import type { Model } from '../types/models';
import { ModelCard } from './ModelCard';
import './ModelGrid.css';

interface ModelGridProps {
  models: Model[];
  onModelClick?: (model: Model) => void;
}

interface CellDataProps {
  models: Model[];
  columnCount: number;
  onModelClick?: (model: Model) => void;
}

const CARD_WIDTH = 340;
const CARD_HEIGHT = 280;
const GAP = 16;

function CellComponent({
  columnIndex,
  rowIndex,
  style,
  models,
  columnCount,
  onModelClick,
}: CellComponentProps<CellDataProps>): ReactElement {
  const index = rowIndex * columnCount + columnIndex;
  const model = models[index];

  if (!model) return <div style={style} />;

  return (
    <div style={{ ...style, padding: GAP / 2, boxSizing: 'border-box' }}>
      <ModelCard model={model} onClick={() => onModelClick?.(model)} />
    </div>
  );
}

export function ModelGrid({ models, onModelClick }: ModelGridProps) {
  const columnCount = useMemo(() => {
    if (typeof window === 'undefined') return 4;
    const width = window.innerWidth - 48; // padding
    return Math.max(1, Math.floor((width + GAP) / (CARD_WIDTH + GAP)));
  }, [models.length]);

  const rowCount = Math.ceil(models.length / columnCount);

  const cellProps = useMemo(
    () => ({ models, columnCount, onModelClick }),
    [models, columnCount, onModelClick]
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
      columnWidth={CARD_WIDTH + GAP}
      rowCount={rowCount}
      rowHeight={CARD_HEIGHT + GAP}
      overscanCount={2}
      cellComponent={CellComponent}
      cellProps={cellProps}
      style={{ flex: 1, minHeight: 0 }}
    />
  );
}
