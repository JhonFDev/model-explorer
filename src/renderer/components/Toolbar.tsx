/**
 * Toolbar Component
 * Search, capability filters, cost filters, provider tabs, stats
 */

import React, { useState } from 'react';
import './Toolbar.css';

interface ToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCapabilities: string[];
  onToggleCapability: (cap: string) => void;
  selectedCosts: string[];
  onToggleCost: (cost: string) => void;
  selectedProvider: string;
  onProviderChange: (provider: string) => void;
  stats: { free: number; paid: number; total: number };
  providers: Array<{ id: string; label: string; count: number }>;
  view: 'grid' | 'table' | 'compare';
  onViewChange: (view: 'grid' | 'table' | 'compare') => void;
  /** Show only favorites. */
  favoriteOnly?: boolean;
  onToggleFavorite?: (favoriteOnly: boolean) => void;
  /** Health filter: 'all' | 'healthy' | 'unhealthy'. */
  healthFilter?: 'all' | 'healthy' | 'unhealthy';
  onSetHealthFilter?: (healthFilter: 'all' | 'healthy' | 'unhealthy') => void;
}

const CAPABILITIES = [
  { id: 'text', label: 'Text', icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M4 7V4h16v3" />
      <path d="M9 20h6" />
      <path d="M12 4v16" />
    </svg>
  )},
  { id: 'image', label: 'Image', icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
    </svg>
  )},
  { id: 'reasoning', label: 'Reasoning', icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  )},
  { id: 'audio', label: 'Audio', icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M11 5v14" />
      <path d="M17 12a5 5 0 0 1 0 10" />
      <path d="M23 19a10 10 0 0 1-10-10" />
    </svg>
  )},
];

const COST_OPTIONS = [
  { id: 'free', label: 'Free', icon: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )},
  { id: 'paid', label: 'Paid', icon: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  )},
];

export function Toolbar({
  searchQuery,
  onSearchChange,
  selectedCapabilities,
  onToggleCapability,
  selectedCosts,
  onToggleCost,
  selectedProvider,
  onProviderChange,
  stats,
  providers,
  view,
  onViewChange,
  favoriteOnly = false,
  onToggleFavorite,
  healthFilter = 'all',
  onSetHealthFilter,
}: ToolbarProps) { 
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSearchChange(e.target.value);
  };

  return (
    <div className="toolbar" role="search" aria-label="Model filters">
      <div className="search-box">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="search"
          placeholder="Search models… (name, provider, capability)"
          aria-label="Search models"
          autoComplete="off"
          value={searchQuery}
          onChange={handleSearchChange}
        />
      </div>

      <div className="filters" role="group" aria-label="Filter by capability">
        <div className="filter-group" role="group" aria-label="Capabilities">
          {CAPABILITIES.map(({ id, label, icon }) => (
            <button
              key={id}
              className={`filter-btn sakuga-push ${selectedCapabilities.includes(id) ? 'has' : ''}`}
              onClick={() => onToggleCapability(id)}
              aria-pressed={selectedCapabilities.includes(id)}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
        <div className="filter-group" role="group" aria-label="Cost category">
          {COST_OPTIONS.map(({ id, label, icon }) => (
            <button
              key={id}
              className={`filter-btn sakuga-push ${selectedCosts.includes(id) ? 'has' : ''}`}
              onClick={() => onToggleCost(id)}
              aria-pressed={selectedCosts.includes(id)}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="provider-tabs" role="tablist" aria-label="Filter by provider">
        {providers.map(({ id, label, count }) => (
          <button
            key={id}
            className={`tab-btn sakuga-push ${selectedProvider === id ? 'active' : ''}`}
            role="tab"
            aria-selected={selectedProvider === id}
            onClick={() => onProviderChange(id)}
          >
            <span>{label}</span>
            <span className="tab-count">{count}</span>
          </button>
        ))}
      </div>

      <div className="view-toggle" role="group" aria-label="View mode">
        <button
          className={`view-btn sakuga-push ${view === 'grid' ? 'active' : ''}`}
          aria-pressed={view === 'grid'}
          onClick={() => onViewChange('grid')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="9" y1="21" x2="9" y2="9" />
          </svg>
          <span>Cards</span>
        </button>
        <button
          className={`view-btn sakuga-push ${view === 'table' ? 'active' : ''}`}
          aria-pressed={view === 'table'}
          onClick={() => onViewChange('table')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
          <span>Table</span>
        </button>
        <button
          className={`view-btn sakuga-push ${view === 'compare' ? 'active' : ''}`}
          aria-pressed={view === 'compare'}
          onClick={() => onViewChange('compare')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Compare</span>
        </button>
      </div>

      <div className="filter-group" role="group" aria-label="Favorites">
        <button
          className={`filter-btn sakuga-push ${favoriteOnly ? 'has' : ''}`}
          onClick={() => onToggleFavorite?.(!favoriteOnly)}
          aria-pressed={favoriteOnly}
          title="Mostrar solo favoritos"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12 2 15 8 22 9 17 14 18 22 12 18 6 22 7 14 2 9 9 8" />
          </svg>
          <span>{favoriteOnly ? '★' : '☆'} Favoritos</span>
        </button>
      </div>

      <div className="filter-group" role="group" aria-label="Health filter">
        <select
          className="health-filter-select"
          value={healthFilter}
          onChange={(e) => onSetHealthFilter?.(e.target.value as 'all' | 'healthy' | 'unhealthy')}
          aria-label="Filtrar por salud de modelo"
        >
          <option value="all">🟢 Todos</option>
          <option value="healthy">🟢 Saludables</option>
          <option value="unhealthy">🔴 Con errores</option>
        </select>
      </div>

      <div className="stats" aria-live="polite" aria-atomic="true">
        <span className="stat"><span className="stat-value free">{stats.free}</span> free</span>
        <span className="stat"><span className="stat-value paid">{stats.paid}</span> paid</span>
        <span className="stat"><span className="stat-value">{stats.total}</span> total</span>
      </div>
    </div>
  );
}