import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useToastStore, type Toast } from './toastStore';

/** How long a toast stays; longer when it offers an action such as "Rückgängig". */
const DURATION_MS = 5000;
const DURATION_WITH_ACTION_MS = 9000;

function ToastItem({ toast }: { readonly toast: Toast }) {
  const { t } = useTranslation();
  const dismiss = useToastStore((s) => s.dismiss);
  useEffect(() => {
    const ms = toast.action ? DURATION_WITH_ACTION_MS : DURATION_MS;
    const timer = window.setTimeout(() => dismiss(toast.id), ms);
    return () => window.clearTimeout(timer);
  }, [toast, dismiss]);
  return (
    <div
      className={`flex items-center gap-3 rounded px-3 py-2 text-sm text-white shadow-lg ${toast.tone === 'error' ? 'bg-red-700' : 'bg-chrome'}`}
    >
      <span data-testid="toast">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className="font-semibold text-sky-300 hover:underline"
          data-testid="toast-action"
          onClick={() => {
            toast.action?.run();
            dismiss(toast.id);
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        className="text-slate-300 hover:text-white"
        aria-label={t('app.dismiss')}
        onClick={() => dismiss(toast.id)}
      >
        ×
      </button>
    </div>
  );
}

/** Toast messages at the bottom centre, announced to screen readers. */
export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  return (
    <div
      className="pointer-events-none fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 [&>*]:pointer-events-auto"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
