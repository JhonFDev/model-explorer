/**
 * Wrappers de React para los custom elements de Sakuga VFX.
 * React 18 no sincroniza bien propiedades/atributos booleanos en custom elements,
 * por eso usamos refs + useEffect para asignar propiedades y addEventListener para eventos.
 */

import React, { useCallback, useEffect, useRef } from 'react';

type ToggleElement = HTMLElement & { checked?: boolean };

interface SakugaToggleProps {
  checked: boolean;
  onChange?: (isPaid: boolean) => void;
  label?: string;
}

export function SakugaToggle({ checked, onChange, label }: SakugaToggleProps) {
  const ref = useRef<ToggleElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Sincronizar propiedad checked desde React (sin animación, salto directo)
    el.checked = checked;

    const handler = () => {
      onChange?.(el.checked ?? false);
    };

    el.addEventListener('change', handler);
    return () => el.removeEventListener('change', handler);
  }, [checked, onChange]);

  return (
    <sakuga-toggle
      ref={ref}
      label={label || 'Alternar entre Free y Paid'}
      style={{ display: 'inline-block' }}
    />
  );
}

type AccordionElement = HTMLElement & { open?: boolean };

interface SakugaAccordionProps {
  heading: string;
  open?: boolean;
  children?: React.ReactNode;
  onToggle?: (open: boolean) => void;
}

export function SakugaAccordion({ heading, open = false, children, onToggle }: SakugaAccordionProps) {
  const ref = useRef<AccordionElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Sincronizar atributo open desde React
    if (open) el.setAttribute('open', '');
    else el.removeAttribute('open');

    // Sincronizar heading desde React (atributo)
    el.setAttribute('heading', heading);

    const handler = (e: CustomEvent) => {
      onToggle?.(e.detail?.open ?? false);
    };

    el.addEventListener('toggle', handler as EventListener);
    return () => el.removeEventListener('toggle', handler as EventListener);
  }, [heading, open, onToggle]);

  return (
    <sakuga-accordion ref={ref} heading={heading}>
      {children}
    </sakuga-accordion>
  );
}

type ToastElement = HTMLElement & { open?: boolean; show?: (msg: string) => void; hide?: () => void };

interface SakugaToastProps {
  duration?: number;
}

export function SakugaToast({ duration = 2.6 }: SakugaToastProps) {
  const ref = useRef<ToastElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (duration) el.setAttribute('duration', String(duration));
  }, [duration]);

  const show = useCallback((message: string) => {
    const el = ref.current;
    if (el?.show) el.show(message);
  }, []);

  const hide = useCallback(() => {
    const el = ref.current;
    if (el?.hide) el.hide();
  }, []);

  return <sakuga-toast ref={ref} />;
}

// Exportar las funciones show/hide como un hook para uso global
export function useSakugaToast(duration = 2.6) {
  const ref = useRef<ToastElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (duration) el.setAttribute('duration', String(duration));
  }, [duration]);

  const show = useCallback((message: string) => {
    const el = ref.current;
    if (el?.show) el.show(message);
  }, []);

  const hide = useCallback(() => {
    const el = ref.current;
    if (el?.hide) el.hide();
  }, []);

  return { show, hide, ref };
}

export { CollapsibleSection } from './CollapsibleSection';
