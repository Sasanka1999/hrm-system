import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { X, AlertTriangle, Bell, Info, FileText, Eye } from 'lucide-react';

interface Announcement {
  id: number;
  title: string;
  content: string;
  documentUrl: string | null;
  priority: string;
  expiryDate: string;
}

export default function NoticePopup() {
  const [popups, setPopups] = useState<Announcement[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  
  // 🆕 Document Viewer State
  const [viewDocUrl, setViewDocUrl] = useState<string | null>(null);

  useEffect(() => {
    const dismissed = JSON.parse(sessionStorage.getItem('dismissed_popups') || '[]');

    axiosClient.get('/announcements/popups')
      .then(res => {
        const newPopups = res.data.filter((p: Announcement) => !dismissed.includes(p.id));
        if (newPopups.length > 0) {
          setPopups(newPopups);
          setIsVisible(true);
        }
      })
      .catch(err => console.error(err));
  }, []);

  const handleClose = () => {
    if (currentIndex < popups.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      const dismissed = JSON.parse(sessionStorage.getItem('dismissed_popups') || '[]');
      const newDismissed = [...dismissed, ...popups.map(p => p.id)];
      sessionStorage.setItem('dismissed_popups', JSON.stringify(newDismissed));
      setIsVisible(false);
    }
  };

  if (!isVisible || popups.length === 0) return null;

  const current = popups[currentIndex];
  const isPdf = (url: string) => url.toLowerCase().endsWith('.pdf');

  const getPriorityColor = (p: string) => {
    if (p === 'URGENT') return 'bg-red-100 text-red-700 border-red-200';
    if (p === 'HIGH') return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-blue-100 text-blue-700 border-blue-200';
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
          {/* Header */}
          <div className="bg-indigo-600 px-6 py-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              <h2 className="text-lg font-bold">Announcement</h2>
            </div>
            <button onClick={handleClose} className="p-1 hover:bg-white/20 rounded-full transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>
          
          {/* Content */}
          <div className="p-6">
            <div className="mb-4">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${getPriorityColor(current.priority)}`}>
                {current.priority === 'URGENT' ? <AlertTriangle className="h-3 w-3" /> : current.priority === 'HIGH' ? <Bell className="h-3 w-3" /> : <Info className="h-3 w-3" />}
                {current.priority} PRIORITY
              </span>
            </div>
            
            <h3 className="text-xl font-bold text-slate-800 mb-3">{current.title}</h3>
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{current.content}</p>

            {/* 🆕 View Document Button */}
            {current.documentUrl && (
              <button
                onClick={() => setViewDocUrl(current.documentUrl)}
                className="inline-flex items-center justify-center gap-1.5 mt-4 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-2 rounded-lg w-full border border-indigo-100 transition-colors"
              >
                <Eye className="h-4 w-4" /> View Attached Document
              </button>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
            <span className="text-xs text-slate-500">
              {popups.length > 1 ? `${currentIndex + 1} of ${popups.length} notices` : ''}
            </span>
            <button 
              onClick={handleClose}
              className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
            >
              {currentIndex < popups.length - 1 ? 'Next Notice' : 'Got it, thanks!'}
            </button>
          </div>
        </div>
      </div>

      {/* 🆕 Document Viewer Modal (Higher z-index to appear above Popup) */}
      {viewDocUrl && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 sm:p-8">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-600" /> Document Viewer
              </h2>
              <button onClick={() => setViewDocUrl(null)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 overflow-auto p-2 flex items-center justify-center">
              {isPdf(viewDocUrl) ? (
                <iframe 
                  src={`http://localhost:8080${viewDocUrl}`} 
                  className="w-full h-full border-0 rounded-lg shadow-sm" 
                  title="PDF Viewer"
                />
              ) : (
                <img 
                  src={`http://localhost:8080${viewDocUrl}`} 
                  alt="Attachment" 
                  className="max-w-full max-h-full object-contain rounded-lg shadow-sm" 
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}