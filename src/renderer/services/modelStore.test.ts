import { describe, it, expect } from 'vitest';
import {
  categorizeCost,
  estimateCostPer1kTokens,
  deriveCapabilities,
  normalizeModel,
  processModels,
  formatProviderName,
  inferBaseUrl,
  RawModelsStoreSchema,
  RawModelSchemaExport as RawModelSchema,
  RawProviderSchemaExport as RawProviderSchema,
} from './modelStore';
import type {
  RawModel,
  RawProvider,
  RawModelsStore,
  Cost,
  CompatFlags,
} from '../types/models';

/* -------------------------------------------------------------
   Helpers: modelos crudos válidos para construir fixtures
   ------------------------------------------------------------- */

const baseCost: Cost = {
  input: 0.0015,
  output: 0.006,
  cacheRead: 0.00075,
  cacheWrite: 0.003,
};

const freeCost: Cost = {
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
};

const baseCompat: CompatFlags = {
  supportsStore: true,
  supportsReasoningEffort: true,
  supportsTemperature: true,
};

function makeRawModel(overrides?: Partial<RawModel>): RawModel {
  return {
    id: 'nvidia/llama-3.1-8b',
    name: 'Llama 3.1 8B',
    api: 'openai-completions',
    reasoning: false,
    input: ['text', 'image'],
    cost: baseCost,
    contextWindow: 131072,
    maxTokens: 4096,
    compat: baseCompat,
    type: 'chat',
    ...overrides,
  };
}

function makeFreeRawModel(): RawModel {
  return makeRawModel({ cost: freeCost });
}

function makeRawProvider(overrides?: Partial<RawProvider>): RawProvider {
  return {
    models: [makeRawModel()],
    ...overrides,
  };
}

function makeRawModelsStore(): RawModelsStore {
  return {
    nvidia: makeRawProvider(),
    openrouter: makeRawProvider({
      models: [makeRawModel({ id: 'openrouter/auto' })],
    }),
  };
}

/* -------------------------------------------------------------
   categorizeCost
   ------------------------------------------------------------- */

describe('categorizeCost', () => {
  it('devuelve "free" cuando todos los costos son 0', () => {
    expect(categorizeCost(freeCost)).toBe('free');
  });

  it('devuelve "paid" cuando hay algún costo mayor a 0', () => {
    expect(categorizeCost(baseCost)).toBe('paid');
  });

  it('devuelve "paid" si solo cacheWrite es mayor a 0', () => {
    expect(categorizeCost({ ...freeCost, cacheWrite: 0.001 })).toBe('paid');
  });
});

/* -------------------------------------------------------------
   estimateCostPer1kTokens
   ------------------------------------------------------------- */

describe('estimateCostPer1kTokens', () => {
  it('devuelve undefined para modelos gratis', () => {
    expect(estimateCostPer1kTokens(freeCost)).toBeUndefined();
  });

  it('calcula (input + output) / 2000 para modelos de pago', () => {
    expect(estimateCostPer1kTokens(baseCost)).toBeCloseTo(
      (baseCost.input + baseCost.output) / 2000,
    );
  });
});

/* -------------------------------------------------------------
   deriveCapabilities
   ------------------------------------------------------------- */

describe('deriveCapabilities', () => {
  it('deriva flags correctos desde un modelo crudo', () => {
    const caps = deriveCapabilities(makeRawModel());
    expect(caps.text).toBe(true);
    expect(caps.image).toBe(true);
    expect(caps.audio).toBe(false);
    expect(caps.reasoning).toBe(false);
    expect(caps.tools).toBe(true);
  });

  it('marca audio cuando el modelo lo soporta', () => {
    const caps = deriveCapabilities(makeRawModel({ input: ['text', 'audio'] }));
    expect(caps.audio).toBe(true);
  });

  it('marca reasoning cuando reasoning es true', () => {
    const caps = deriveCapabilities(makeRawModel({ reasoning: true }));
    expect(caps.reasoning).toBe(true);
  });

  it('marca tools como false cuando compat no tiene supportsStore', () => {
    const caps = deriveCapabilities(makeRawModel({ compat: {} }));
    expect(caps.tools).toBe(false);
  });
});

/* -------------------------------------------------------------
   normalizeModel
   ------------------------------------------------------------- */

describe('normalizeModel', () => {
  it('agrega providerId, costCategory, estimatedCostPer1kTokens y capabilities', () => {
    const model = normalizeModel(makeRawModel(), 'nvidia');
    expect(model.providerId).toBe('nvidia');
    expect(model.costCategory).toBe('paid');
    expect(model.estimatedCostPer1kTokens).toBeCloseTo(
      (baseCost.input + baseCost.output) / 2000,
    );
    expect(model.capabilities.text).toBe(true);
  });

  it('costo gratis tiene costCategory "free" y estimatedCostPer1kTokens undefined', () => {
    const model = normalizeModel(makeFreeRawModel(), 'free-provider');
    expect(model.costCategory).toBe('free');
    expect(model.estimatedCostPer1kTokens).toBeUndefined();
  });
});

/* -------------------------------------------------------------
   formatProviderName
   ------------------------------------------------------------- */

describe('formatProviderName', () => {
  it('devuelve nombre conocido para nvidia', () => {
    expect(formatProviderName('nvidia')).toBe('NVIDIA');
  });

  it('devuelve nombre conocido para openrouter', () => {
    expect(formatProviderName('openrouter')).toBe('OpenRouter');
  });

  it('capitaliza proveedores desconocidos', () => {
    expect(formatProviderName('anthropic')).toBe('Anthropic');
  });
});

/* -------------------------------------------------------------
   inferBaseUrl
   ------------------------------------------------------------- */

describe('inferBaseUrl', () => {
  it('devuelve URL de NVIDIA para proveedor nvidia', () => {
    expect(inferBaseUrl('nvidia')).toBe('https://integrate.api.nvidia.com/v1');
  });

  it('devuelve URL de OpenRouter para proveedor openrouter', () => {
    expect(inferBaseUrl('openrouter')).toBe('https://openrouter.ai/api/v1');
  });

  it('devuelve URL de Anthropic para modelos anthropic-messages sin proveedor conocido', () => {
    const model = makeRawModel({ api: 'anthropic-messages' });
    expect(inferBaseUrl('desconocido', model)).toBe('https://api.anthropic.com');
  });

  it('devuelve URL de OpenAI por defecto', () => {
    const model = makeRawModel({ api: 'openai-completions' });
    expect(inferBaseUrl('desconocido', model)).toBe('https://api.openai.com/v1');
  });
});

/* -------------------------------------------------------------
   Schemas de Zod
   ------------------------------------------------------------- */

describe('RawModelSchema', () => {
  it('acepta un modelo crudo válido', () => {
    const result = RawModelSchema.safeParse(makeRawModel());
    expect(result.success).toBe(true);
  });

  it('rechaza cuando id está vacío', () => {
    const result = RawModelSchema.safeParse(makeRawModel({ id: '' }));
    expect(result.success).toBe(false);
  });

  it('rechaza cuando api está vacío', () => {
    const result = RawModelSchema.safeParse(makeRawModel({ api: '' }));
    expect(result.success).toBe(false);
  });

  it('acepta modelos con reasoning, contextWindow y maxTokens ausentes (datos openrouter)', () => {
    const result = RawModelSchema.safeParse({
      id: 'openrouter/auto-pendiente',
      name: 'Auto Pendiente',
      api: 'openai-completions',
      input: ['text'],
      cost: baseCost,
      type: 'chat',
    });
    expect(result.success).toBe(true);
  });

  it('acepta campos extra como headers sin romperse', () => {
    const result = RawModelSchema.safeParse(
      makeRawModel({ headers: { 'X-Custom': 'valor' } }),
    );
    expect(result.success).toBe(true);
  });
});

describe('RawProviderSchema', () => {
  it('acepta un proveedor crudo válido', () => {
    const result = RawProviderSchema.safeParse(makeRawProvider());
    expect(result.success).toBe(true);
  });

  it('rechaza si los modelos no son válidos', () => {
    const result = RawProviderSchema.safeParse({
      models: [makeRawModel({ id: '' })],
    });
    expect(result.success).toBe(false);
  });
});

describe('RawModelsStoreSchema', () => {
  it('acepta un store con múltiples proveedores', () => {
    const result = RawModelsStoreSchema.safeParse(makeRawModelsStore());
    expect(result.success).toBe(true);
  });

  it('acepta un store vacío', () => {
    const result = RawModelsStoreSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('rechaza si algún proveedor interno es inválido', () => {
    const badStore: RawModelsStore = {
      ...makeRawModelsStore(),
      nvidia: {
        models: [makeRawModel({ id: '' })],
      },
    };
    const result = RawModelsStoreSchema.safeParse(badStore);
    expect(result.success).toBe(false);
  });
});

/* -------------------------------------------------------------
   processModels (procesa el store crudo fuera de React)
   ------------------------------------------------------------- */

describe('processModels', () => {
  it('normaliza un store crudo en proveedores, modelos y estadísticas', () => {
    const result = processModels({
      nvidia: {
        models: [makeRawModel(), makeFreeRawModel()],
      },
      openrouter: {
        models: [makeRawModel({ id: 'openrouter/auto' })],
      },
    });

    expect(result.providers).toHaveLength(2);

    const nvidia = result.providers.find(p => p.id === 'nvidia');
    expect(nvidia?.name).toBe('NVIDIA');
    expect(nvidia?.baseUrl).toBe('https://integrate.api.nvidia.com/v1');
    expect(nvidia?.authType).toBe('api-key');
    expect(nvidia?.models).toHaveLength(2);
    expect(nvidia?.models[0].providerId).toBe('nvidia');
    expect(nvidia?.models[0].costCategory).toBe('paid');
    expect(nvidia?.models[1].costCategory).toBe('free');

    expect(result.allModels).toHaveLength(3);
    expect(result.stats).toEqual({ free: 1, paid: 2, total: 3 });
  });

  it('no lanza cuando un proveedor no trae models (datos sin validar del path mock)', () => {
    const result = processModels({ nvidia: {} });

    expect(result.providers[0].models).toEqual([]);
    expect(result.allModels).toEqual([]);
    expect(result.stats).toEqual({ free: 0, paid: 0, total: 0 });
  });
});
