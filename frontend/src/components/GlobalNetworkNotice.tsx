import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

export default function GlobalNetworkNotice() {
  const [message, setMessage] = useState('');

  useEffect(() => {
    let timer: number | undefined;

    const handleNetworkError = (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      setMessage(customEvent.detail.message);

      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(''), 5000);
    };

    window.addEventListener('hrm:network-error', handleNetworkError);

    return () => {
      window.removeEventListener('hrm:network-error', handleNetworkError);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  if (!message) return null;

  return (
    <div className="fixed top-4 right-4 z-[9999] max-w-sm flex items-start gap-3 rounded-xl border border-amber-200 bg-white p-4 shadow-xl">
      <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
      <p className="text-sm font-medium text-slate-700">{message}</p>
      <button
        type="button"
        onClick={() => setMessage('')}
        className="ml-2 text-slate-400 hover:text-slate-700"
        aria-label="Close notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
