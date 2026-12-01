import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleExclamation, faXmark } from '@fortawesome/free-solid-svg-icons';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((message, type = 'success') => {
    const id = ++nextId.current;
    setToasts((current) => [...current, { id, message, type }]);
    timers.current.set(
      id,
      window.setTimeout(() => dismiss(id), type === 'error' ? 7000 : 5000),
    );
  }, [dismiss]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-region" aria-label="Notificações">
        {toasts.map((toast) => (
          <div
            className={`toast toast--${toast.type}`}
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
          >
            <FontAwesomeIcon
              className="toast-icon"
              icon={toast.type === 'error' ? faCircleExclamation : faCircleCheck}
              aria-hidden="true"
            />
            <p>{toast.message}</p>
            <button
              className="toast-dismiss"
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dispensar notificação"
            >
              <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) {
    throw new Error('useToast deve ser usado dentro de ToastProvider.');
  }
  return notify;
}
