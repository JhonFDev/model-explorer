/**
 * useTheme Hook
 * Loads and applies Aurora theme tokens and scene
 */

import { useState, useEffect, useCallback } from 'react';
import type { AuroraThemeTokens, ThemeState } from '../types/models';

const DEFAULT_TOKENS: AuroraThemeTokens = {
  cssVars: {
    '--bg': '#070a14',
    '--text': '#eef1f8',
    '--accent': '#5cf2b8',
    '--accent-dim': 'color-mix(in srgb, var(--accent) 40%, transparent)',
    '--muted': '#9aa4c8',
    '--muted-strong': '#b8c0d8',
    '--border': '#1a2a4a',
    '--card-bg': '#0d1428',
    '--card-hover': '#141d36',
    '--free-badge': '#5cf2b8',
    '--free-badge-bg': 'color-mix(in srgb, var(--free-badge) 15%, var(--bg))',
    '--paid-badge': '#f59e0b',
    '--paid-badge-bg': 'color-mix(in srgb, var(--paid-badge) 15%, var(--bg))',
    '--sky-0': '#0b1a2e',
    '--sky-1': '#070a14',
    '--sky-2': '#05060d',
  },
  skyGradient: ['#0b1a2e', '#070a14', '#05060d'],
  speed: 1,
  veil: 0.5,
};

export function useTheme(): ThemeState & { applyTokens: (tokens: AuroraThemeTokens) => void } {
  const [state, setState] = useState<ThemeState>({
    tokens: DEFAULT_TOKENS,
    scene: null,
    loading: true,
    error: undefined,
  });

  const applyTokens = useCallback((tokens: AuroraThemeTokens) => {
    const root = document.documentElement;
    Object.entries(tokens.cssVars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    setState(prev => ({ ...prev, tokens }));
  }, []);

  const loadTheme = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: undefined }));

    try {
      const response = await window.electronAPI.getTheme();

      if (response.error) {
        console.warn('[Theme] Using defaults:', response.error);
        applyTokens(DEFAULT_TOKENS);
        setState(prev => ({
          ...prev,
          tokens: DEFAULT_TOKENS,
          loading: false,
        }));
        return;
      }

      if (response.tokens) {
        // Extract CSS variables from theme data
        const cssVars = extractCssVars(response.tokens);
        const tokens: AuroraThemeTokens = {
          cssVars,
          sceneCode: response.sceneCode,
          skyGradient: response.tokens.background?.sky,
          speed: response.tokens.background?.speed ?? 1,
          veil: response.tokens.background?.veil ?? 0.5,
        };
        applyTokens(tokens);
        setState(prev => ({ ...prev, tokens }));
      } else {
        applyTokens(DEFAULT_TOKENS);
        setState(prev => ({ ...prev, tokens: DEFAULT_TOKENS }));
      }

      setState(prev => ({ ...prev, loading: false }));
    } catch (error) {
      console.error('[Theme] Failed to load:', error);
      applyTokens(DEFAULT_TOKENS);
      setState(prev => ({
        ...prev,
        tokens: DEFAULT_TOKENS,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load theme',
      }));
    }
  }, [applyTokens]);

  useEffect(() => {
    loadTheme();
  }, [loadTheme]);

  return {
    ...state,
    applyTokens,
  };
}

function extractCssVars(theme: any): Record<string, string> {
  const shade = (color: string, amount: number): string => {
    // Simple shade function for generating derived colors
    // In production, use a proper color library
    return color;
  };

  const bg = theme.bg || '#070a14';
  const text = theme.text || '#eef1f8';
  const accent = theme.accent || '#5cf2b8';

  return {
    '--bg': bg,
    '--text': text,
    '--accent': accent,
    '--accent-dim': `color-mix(in srgb, ${accent} 40%, transparent)`,
    '--muted': '#9aa4c8',
    '--muted-strong': '#b8c0d8',
    '--border': '#1a2a4a',
    '--card-bg': '#0d1428',
    '--card-hover': '#141d36',
    '--free-badge': '#5cf2b8',
    '--free-badge-bg': `color-mix(in srgb, ${accent} 15%, ${bg})`,
    '--paid-badge': '#f59e0b',
    '--paid-badge-bg': 'color-mix(in srgb, #f59e0b 15%, var(--bg))',
    '--sky-0': theme.background?.sky?.[0] || '#0b1a2e',
    '--sky-1': theme.background?.sky?.[1] || '#070a14',
    '--sky-2': theme.background?.sky?.[2] || '#05060d',
  };
}