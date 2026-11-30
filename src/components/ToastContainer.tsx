import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/resource';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex flex-col gap-3 max-w-sm sm:w-full pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        const iconBg = isSuccess
          ? 'bg-emerald-100 text-emerald-700'
          : isError
            ? 'bg-rose-100 text-rose-700'
            : 'bg-indigo-100 text-indigo-700';

        const Icon = isSuccess ? CheckCircle2 : isError ? AlertCircle : Info;

        return (
          <div
            key={toast.id}
            role="status"
            className="clay-modal rounded-2xl p-4 flex items-start gap-3 pointer-events-auto"
          >
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}
              aria-hidden="true"
            >
              <Icon className="w-5 h-5" />
            </span>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-[#252248] leading-snug">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-xs font-medium text-[#5c5985] mt-1 leading-relaxed break-words">
                  {toast.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss notification: ${toast.title}`}
              className="w-7 h-7 rounded-xl flex items-center justify-center text-[#6b6899] hover:text-[#252248] hover:bg-indigo-100/70 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
