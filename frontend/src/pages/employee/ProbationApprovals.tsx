import { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';
import { CheckCircle, Clock, AlertCircle, X } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Review {
  id: number;
  employeeId: number;
  employeeName: string;
  empNo: string;
  reviewerId: number;
  reviewerName: string;
  reviewDate: string;
  status: string;
  comments: string;
}

export default function ProbationApprovals() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const confirm = useConfirm();
  
  // Modal State
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [action, setAction] = useState<'CONFIRMED' | 'EXTENDED' | 'TERMINATED' | null>(null);
  const [extensionMonths, setExtensionMonths] = useState(3);
  const [comments, setComments] = useState('');

  useEffect(() => {
    fetchApprovals();
  }, []);

  const fetchApprovals = async () => {
    try {
      const res = await axiosClient.get('/employees/probation/my-approvals');
      setReviews(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = (review: Review, actionType: 'CONFIRMED' | 'EXTENDED' | 'TERMINATED') => {
    setSelectedReview(review);
    setAction(actionType);
    setComments('');
    setExtensionMonths(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReview || !action) return;

    try {
      await axiosClient.post('/employees/probation/review', {
        employeeId: selectedReview.employeeId,
        reviewerId: selectedReview.reviewerId,
        status: action,
        extensionMonths: action === 'EXTENDED' ? extensionMonths : null,
        comments
      });
      alert('Probation review submitted successfully!');
      setSelectedReview(null);
      fetchApprovals();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit review.');
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading approvals...</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl shadow-sm">
          <Clock className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Probation Approvals</h1>
          <p className="text-sm text-slate-500">Review and confirm employee probation periods.</p>
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <CheckCircle className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-700">All caught up!</h3>
          <p className="text-slate-500">No pending probation reviews for you at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {reviews.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-400"></div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">{r.employeeName}</h3>
                  <p className="text-sm font-medium text-slate-500">{r.empNo}</p>
                </div>
                <span className="bg-amber-100 text-amber-700 text-xs font-bold px-3 py-1 rounded-lg">PENDING</span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-5">
                <p className="text-sm text-slate-600 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  {r.comments || 'System generated probation review request.'}
                </p>
                <p className="text-xs text-slate-400 mt-2">Requested on: {r.reviewDate}</p>
              </div>
              
              <div className="flex gap-2">
                <button onClick={() => handleActionClick(r, 'CONFIRMED')} className="flex-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 py-2 rounded-xl text-sm font-semibold transition-colors">Confirm</button>
                <button onClick={() => handleActionClick(r, 'EXTENDED')} className="flex-1 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 py-2 rounded-xl text-sm font-semibold transition-colors">Extend</button>
                <button onClick={() => handleActionClick(r, 'TERMINATED')} className="flex-1 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 py-2 rounded-xl text-sm font-semibold transition-colors">Terminate</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Action Modal */}
      {selectedReview && action && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800">
                {action === 'CONFIRMED' ? 'Confirm Employment' : action === 'EXTENDED' ? 'Extend Probation' : 'Terminate Employee'}
              </h3>
              <button onClick={() => setSelectedReview(null)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100 text-sm text-indigo-800 font-medium">
                Employee: {selectedReview.employeeName} ({selectedReview.empNo})
              </div>

              {action === 'EXTENDED' && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Extension (Months) *</label>
                  <input 
                    type="number" required min="1" max="12"
                    value={extensionMonths} 
                    onChange={e => setExtensionMonths(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Comments *</label>
                <textarea 
                  required rows={3}
                  value={comments} 
                  onChange={e => setComments(e.target.value)}
                  placeholder="Add your notes here..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setSelectedReview(null)} className="px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                <button type="submit" className={`px-5 py-2 text-sm font-semibold text-white rounded-xl shadow-sm transition-colors ${action === 'CONFIRMED' ? 'bg-emerald-600 hover:bg-emerald-700' : action === 'EXTENDED' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
                  Submit Action
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}