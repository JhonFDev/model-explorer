import React, { useCallback, useState } from 'react';

/**
 * CollapsibleSection
 *
 * Acordeón propio de Model Explorer con tema oscuro (aurora).
 * Reemplaza a <sakuga-accordion>, que es un componente de traces de herramientas
 * (Search/Parse/Answer) con animación anime, ignora los hijos de React y renderiza
 * su demo interno con colores lavanda.
 *
 * - Header en <button> con fondo oscuro, borde, texto claro, chevron ▾/▸ y aria-expanded.
 * - Resumen dinámico truncado con text-overflow: ellipsis (una línea).
 * - Contenido colapsable (display: none cuando está cerrado).
 * - Los children de React se renderizan directamente dentro del panel, sin slots.
 */

interface CollapsibleSectionProps {
  heading: string;
  summary?: string;
  open?: boolean;        // controlado
  defaultOpen?: boolean; // no controlado
  onToggle?: (open: boolean) => void;
  children?: React.ReactNode;
}

export function CollapsibleSection({
  heading,
  summary,
  open: openProp,
  defaultOpen = false,
  onToggle,
  children,
}: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const open = openProp !== undefined ? openProp : isOpen;

  const handleClick = useCallback(() => {
    const next = !open;
    if (openProp === undefined) setIsOpen(next);
    onToggle?.(next);
  }, [open, openProp, onToggle]);

  return (
    <section className="collapsible-section">
      <button
        className="collapsible-header"
        type="button"
        aria-expanded={open}
        onClick={handleClick}
      >
        <span className="collapsible-title">{heading}</span>
        {summary && (
          <span className="collapsible-summary" title={summary || undefined}>
            {summary}
          </span>
        )}
        <span className="collapsible-icon" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
      </button>
      <div className={`collapsible-content${open ? ' open' : ''}`}>
        {children}
      </div>
    </section>
  );
}
