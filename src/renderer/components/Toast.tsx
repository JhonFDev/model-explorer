/**
 * Toast Component — Lightweight Sakuga-style notification
 * Used for override changes, capability toggles, and refresh feedback.
 */

import React, { useCallback, useState } from 'react';
import '../styles/sakuga.css';

interface Toast {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warn';
}

interface ToastProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

export function Toast({ toasts, onDismiss }: ToastProps) {
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`sakuga-toast toast toast-${t.type}`}
          onClick={() => onDismiss(t.id)}
          role="alert"
          aria-live="polite"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((message: string, type: Toast['type'] = 'info', duration = 3000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, show, dismiss };
}
