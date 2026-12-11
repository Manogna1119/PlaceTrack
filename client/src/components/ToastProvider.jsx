import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Button from "./Button";
import Icon from "./Icon";
import ToastContext from "./ToastContext";

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const nextId = useRef(0);

  const dismissToast = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((currentToasts) =>
      currentToasts.filter((toast) => toast.id !== id)
    );
  }, []);

  const showToast = useCallback(
    (message, duration = 4200) => {
      const id = ++nextId.current;
      setToasts((currentToasts) => [...currentToasts, { id, message }]);
      const timer = window.setTimeout(() => {
        timers.current.delete(id);
        setToasts((currentToasts) =>
          currentToasts.filter((toast) => toast.id !== id)
        );
      }, duration);
      timers.current.set(id, timer);
    },
    []
  );

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div className="toast" role="status" key={toast.id}>
            <span className="toast__accent" aria-hidden="true" />
            <p>{toast.message}</p>
            <Button
              className="toast__dismiss"
              variant="quiet"
              size="icon"
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
            >
              <Icon name="close" />
            </Button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export default ToastProvider;
