import { describe, it, expect } from 'vitest';
import { applyFilters } from './modelFilters';
import type { Model, CapabilityFlags } from '../types/models';

/* -------------------------------------------------------------
   Helpers: modelos normalizados para construir fixtures
   ------------------------------------------------------------- */

const baseCapabilities: CapabilityFlags = {
  text: true,
  image: false,
  audio: false,
  reasoning: false,
  tools: false,
};

function makeModel(overrides?: Partial<Model>): Model {
  return {
    id: 'model-1',
    name: 'Nemotron 3 Ultra',
    api: 'openai-completions',
    input: ['text'],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    type: 'chat',
    providerId: 'nvidia',
    costCategory: 'free',
    capabilities: { ...baseCapabilities },
    ...overrides,
  };
}

function makePaidModel(overrides?: Partial<Model>): Model {
  return makeModel({
    id: 'paid-1',
    cost: { input: 3, output: 15, cacheRead: 0, cacheWrite: 0 },
    costCategory: 'paid',
    estimatedCostPer1kTokens: 0.009,
    ...overrides,
  });
}

/* -------------------------------------------------------------
   applyFilters
   ------------------------------------------------------------- */

describe('applyFilters', () => {
  it('devuelve todos los modelos con filtros vacíos', () => {
    const models = [makeModel(), makePaidModel()];
    expect(applyFilters(models, {})).toHaveLength(2);
  });

  it('filtra por provider', () => {
    const models = [makeModel(), makeModel({ id: 'or-1', providerId: 'openrouter' })];
    const result = applyFilters(models, { providers: ['nvidia'] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('model-1');
  });

  it('filtra por categoría de costo', () => {
    const models = [makeModel(), makePaidModel()];
    expect(applyFilters(models, { costCategories: ['free'] })).toHaveLength(1);
    expect(applyFilters(models, { costCategories: ['paid'] })[0].id).toBe('paid-1');
  });

  it('requiere todas las capabilities pedidas (every)', () => {
    const withBoth = makeModel({
      capabilities: { ...baseCapabilities, image: true, reasoning: true },
    });
    const onlyImage = makeModel({
      id: 'only-image',
      capabilities: { ...baseCapabilities, image: true },
    });
    const result = applyFilters([withBoth, onlyImage], { capabilities: ['image', 'reasoning'] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('model-1');
  });

  it('filtra por contexto mínimo y trata contextWindow ausente como 0', () => {
    const big = makeModel({ contextWindow: 200000 });
    const small = makeModel({ id: 'small', contextWindow: 128000 });
    const missing = makeModel({ id: 'missing' });
    const result = applyFilters([big, small, missing], { minContextWindow: 200000 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('model-1');
  });

  it('filtra por costo máximo por 1K y conserva los gratis', () => {
    const cheap = makePaidModel({ id: 'cheap', estimatedCostPer1kTokens: 0.001 });
    const expensive = makePaidModel({ id: 'expensive', estimatedCostPer1kTokens: 0.02 });
    const result = applyFilters([makeModel(), cheap, expensive], { maxCostPer1kTokens: 0.005 });
    expect(result.map(m => m.id)).toEqual(['model-1', 'cheap']);
  });

  it('busca por nombre, provider y clave de capability sin distinguir mayúsculas', () => {
    const reasoning = makeModel({
      capabilities: { ...baseCapabilities, reasoning: true },
    });
    const other = makeModel({ id: 'other', name: 'Gemma 3 12B', providerId: 'openrouter' });
    const models = [reasoning, other];

    expect(applyFilters(models, { searchQuery: 'nemotron' })[0].id).toBe('model-1');
    expect(applyFilters(models, { searchQuery: 'OPENROUTER' }).map(m => m.id)).toEqual(['other']);
    expect(applyFilters(models, { searchQuery: 'reas' })[0].id).toBe('model-1');
    expect(applyFilters(models, { searchQuery: 'no-existe' })).toHaveLength(0);
  });

  it('combina provider con búsqueda', () => {
    const models = [
      makeModel(),
      makeModel({ id: 'or-1', providerId: 'openrouter', name: 'Nemotron OR' }),
    ];
    const result = applyFilters(models, {
      providers: ['openrouter'],
      searchQuery: 'nemotron',
    });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('or-1');
  });
});