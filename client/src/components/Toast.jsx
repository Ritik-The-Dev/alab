import { Check, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      {toast ? (
        <div key={toast.id} className="toast" role="status">
          <span className="toast-icon" aria-hidden="true">
            <Check size={14} strokeWidth={3.2} />
          </span>
          <span className="toast-message">{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={onDismiss}
            aria-label="Dismiss notification"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
