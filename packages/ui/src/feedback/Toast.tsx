'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import styles from './Feedback.module.css';

export type ToastTone = 'success' | 'warning' | 'danger' | 'info';

/** FEAT-041 (SPEC-041-02, FEAT-041-Q18): one button in the message, such as « Annuler ». */
export interface ToastAction {
  readonly label: string;
  readonly onAction: () => void;
}

export interface ToastOptions {
  readonly tone?: ToastTone;
  readonly durationMs?: number;
  readonly action?: ToastAction;
  /** A new message with the same key replaces the one on screen (one « Ajouté » at a time). */
  readonly key?: string;
}

interface ToastEntry {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
  readonly durationMs: number;
  readonly action: ToastAction | undefined;
  readonly key: string | undefined;
}

interface ToastContextValue {
  /** Shows a message; returns its id, for `dismiss`. */
  show: (message: string, options?: ToastOptions) => number;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Transient, auto-dismissing notifications — distinct from `Alert` (persistent, inline). FEAT-041: a
 * message may carry one action (« Annuler »), which closes it; it stays while the pointer or the
 * focus is on it, then gets its full time again.
 */
export function ToastProvider({
  children,
  placement = 'center',
}: {
  children: ReactNode;
  /** FEAT-041: `end` puts the messages bottom-right from 905 px (centred below, as always). */
  placement?: 'center' | 'end';
}) {
  const [toasts, setToasts] = useState<readonly ToastEntry[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((message: string, options?: ToastOptions) => {
    const id = ++nextId.current;
    const entry: ToastEntry = {
      id,
      message,
      tone: options?.tone ?? 'info',
      durationMs: options?.durationMs ?? 4000,
      action: options?.action,
      key: options?.key,
    };
    setToasts((prev) => [
      ...(entry.key === undefined ? prev : prev.filter((t) => t.key !== entry.key)),
      entry,
    ]);
    return id;
  }, []);

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className={styles['toastViewport']}
        data-placement={placement}
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} entry={t} onDone={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({
  entry,
  onDone,
}: {
  readonly entry: ToastEntry;
  readonly onDone: (id: number) => void;
}) {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => onDone(entry.id), entry.durationMs);
    return () => clearTimeout(timer);
  }, [held, entry.id, entry.durationMs, onDone]);

  return (
    <div
      role="status"
      className={styles['toast']}
      data-tone={entry.tone}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <span className={styles['toastMessage']}>{entry.message}</span>
      {entry.action && (
        <button
          type="button"
          className={styles['toastAction']}
          onClick={() => {
            entry.action?.onAction();
            onDone(entry.id);
          }}
        >
          {entry.action.label}
        </button>
      )}
    </div>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast() must be used within a <ToastProvider>.');
  return ctx;
}
