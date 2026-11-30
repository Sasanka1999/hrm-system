import { createContext, useContext, useState, type ReactNode } from 'react';
import { AlertTriangle, Info, CheckCircle2 } from 'lucide-react';

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'info' | 'success';
}

interface ConfirmContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export const useConfirm = () => {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm must be used within ConfirmProvider');
  return context.confirm;
};

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions>({ message: '' });
  const [resolver, setResolver] = useState<(value: boolean) => void>();

  const confirm = (opts: ConfirmOptions) => {
    setOptions(opts);
    setIsOpen(true);
    return new Promise<boolean>((resolve) => {
      setResolver(() => resolve);
    });
  };

  const handleClose = (value: boolean) => {
    setIsOpen(false);
    if (resolver) resolver(value);
  };

  const getIcon = () => {
    switch (options.type) {
      case 'danger': return <AlertTriangle className="h-6 w-6 text-red-600" />;
      case 'success': return <CheckCircle2 className="h-6 w-6 text-green-600" />;
      default: return <Info className="h-6 w-6 text-blue-600" />;
    }
  };

  const getBgColor = () => {
    switch (options.type) {
      case 'danger': return 'bg-red-100';
      case 'success': return 'bg-green-100';
      default: return 'bg-blue-100';
    }
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      
      {isOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100] backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-4 mb-5">
              <div className={`p-3 rounded-full ${getBgColor()}`}>
                {getIcon()}
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">{options.title || 'Are you sure?'}</h3>
                <p className="text-gray-500 mt-1">{options.message}</p>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-8">
              <button 
                onClick={() => handleClose(false)} 
                className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-100 rounded-xl transition"
              >
                {options.cancelText || 'Cancel'}
              </button>
              <button 
                onClick={() => handleClose(true)} 
                className={`px-5 py-2.5 text-white font-medium rounded-xl transition shadow-sm ${
                  options.type === 'danger' ? 'bg-red-600 hover:bg-red-700' : 
                  options.type === 'success' ? 'bg-green-600 hover:bg-green-700' :
                  'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {options.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}