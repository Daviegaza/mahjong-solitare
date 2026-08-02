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
import { AnimatePresence, motion } from 'framer-motion';
import type { ToastData } from '@/types';
import styles from './Toast.module.css';

export type ToastType = ToastData['type'];

export interface ToastInput {
  message: string;
  type?: ToastType;
  durationMs?: number;
}

export interface ToastContextValue {
  /** Show a toast; returns its id so it can be dismissed manually. */
  show: (toast: ToastInput) => string;
  dismiss: (id: string) => void;
  success: (message: string, durationMs?: number) => string;
  info: (message: string, durationMs?: number) => string;
  warning: (message: string, durationMs?: number) => string;
  error: (message: string, durationMs?: number) => string;
}

export const DEFAULT_TOAST_DURATION_MS = 3000;

const TOAST_ICONS: Record<ToastType, string> = {
  success: '✅',
  info: 'ℹ️',
  warning: '⚠️',
  error: '❌',
};

const ToastContext = createContext<ToastContextValue | null>(null);

interface ToastItemProps {
  toast: ToastData;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), toast.durationMs);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.durationMs, onDismiss]);

  return (
    <motion.div
      className={[styles.toast, styles[`type${capitalize(toast.type)}`]].join(' ')}
      layout
      initial={{ opacity: 0, y: -16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      role={toast.type === 'error' ? 'alert' : 'status'}
    >
      <span className={styles.icon} aria-hidden="true">
        {TOAST_ICONS[toast.type]}
      </span>
      <span className={styles.message}>{toast.message}</span>
      <button
        type="button"
        className={styles.close}
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
      >
        ✕
      </button>
    </motion.div>
  );
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const idCounter = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (input: ToastInput): string => {
      idCounter.current += 1;
      const id = `toast-${idCounter.current}`;
      const toast: ToastData = {
        id,
        message: input.message,
        type: input.type ?? 'info',
        durationMs: input.durationMs ?? DEFAULT_TOAST_DURATION_MS,
      };
      setToasts((prev) => [...prev, toast]);
      return id;
    },
    [],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      show,
      dismiss,
      success: (message, durationMs) => show({ message, type: 'success', durationMs }),
      info: (message, durationMs) => show({ message, type: 'info', durationMs }),
      warning: (message, durationMs) => show({ message, type: 'warning', durationMs }),
      error: (message, durationMs) => show({ message, type: 'error', durationMs }),
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.container} aria-label="Notifications">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (context === null) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
