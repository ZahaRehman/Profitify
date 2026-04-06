import { useEffect } from 'react';
import { useToast } from '../hooks/useToast';

const Toast = ({ id, message, type, duration }) => {
  const { removeToast } = useToast();

  useEffect(() => {
    const timer = setTimeout(() => {
      removeToast(id);
    }, duration);

    return () => clearTimeout(timer);
  }, [id, duration, removeToast]);

  const getTypeStyles = () => {
    switch (type) {
      case 'success':
        return 'bg-green-600 dark:bg-green-500';
      case 'error':
        return 'bg-red-600 dark:bg-red-500';
      case 'warning':
        return 'bg-orange dark:bg-orange';
      case 'info':
      default:
        return 'bg-primary dark:bg-primary';
    }
  };

  return (
    <div className={`toast-item ${getTypeStyles()} text-white px-6 py-4 rounded-lg shadow-lg mb-3 animate-slide-in`}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium">{message}</p>
        <button
          onClick={() => removeToast(id)}
          className="text-white hover:text-gray-200 transition-colors"
          aria-label="Close notification"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  );
};

const ToastContainer = () => {
  const { toasts } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md w-full pointer-events-none">
      <div className="pointer-events-auto">
        {toasts.map(toast => (
          <Toast key={toast.id} {...toast} />
        ))}
      </div>
    </div>
  );
};

export default ToastContainer;

