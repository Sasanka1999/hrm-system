import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { X, Save, Building2, Loader2, ShieldCheck } from 'lucide-react';

interface Company { id: number; name: string; }
interface Props {
  userId: number;
  username: string;
  currentAccess?: number[]; // 🆕 UserManagement එකෙන් එවන ලිස්ට් එක
  onClose: () => void;
  onSuccess: () => void;
}

export default function CompanyAccessModal({ userId, username, currentAccess, onClose, onSuccess }: Props) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>(currentAccess || []);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // හැම කම්පැනි එකක්ම ගන්නවා
    axiosClient.get('/organization/companies')
      .then((cRes) => {
        setCompanies(cRes.data.filter((c: any) => !c.deleted));
      })
      .catch(err => console.error("Error loading companies:", err))
      .finally(() => setLoading(false));
  }, []);

  const toggleCompany = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(c => c !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axiosClient.put(`/users/${userId}/company-access`, selectedIds);
      alert('Company access updated successfully!');
      onSuccess(); // 🆕 List එක refresh කරන්න
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update access');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-start">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl shadow-sm ring-1 ring-indigo-200/50">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">Company Access</h2>
              <p className="text-[13px] text-slate-500 font-medium mt-0.5">Assign companies for <span className="font-bold text-indigo-600">{username}</span></p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700 rounded-full transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mb-3" />
              <p className="text-sm font-semibold text-slate-500">Loading companies...</p>
            </div>
          ) : companies.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-slate-500">No companies available.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-4 bg-indigo-50/50 p-3 rounded-xl border border-indigo-100/50">
                <p className="text-xs font-semibold text-indigo-800 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-indigo-500" /> 
                  Select companies this user is allowed to access.
                </p>
                <button 
                  onClick={() => setSelectedIds(selectedIds.length === companies.length ? [] : companies.map(c => c.id))}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-white px-2 py-1 rounded-md border border-indigo-200 shadow-sm"
                >
                  {selectedIds.length === companies.length ? 'Clear All' : 'Select All'}
                </button>
              </div>

              {companies.map(c => {
                const isSelected = selectedIds.includes(c.id);
                return (
                  <label 
                    key={c.id} 
                    className={`flex items-center gap-3 p-3.5 rounded-xl cursor-pointer transition-all border ${
                      isSelected 
                        ? 'bg-indigo-50/30 border-indigo-200 shadow-sm ring-1 ring-indigo-500/10' 
                        : 'border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleCompany(c.id)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <div className="flex items-center gap-2.5 flex-1">
                      <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                        <Building2 className="h-4 w-4" />
                      </div>
                      <span className={`text-sm font-semibold ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>{c.name}</span>
                    </div>
                    {isSelected && <ShieldCheck className="h-4 w-4 text-indigo-500" />}
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex justify-end gap-3">
          <button 
            onClick={onClose} 
            className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all shadow-sm"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave} 
            disabled={saving || loading} 
            className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all shadow-md shadow-indigo-600/20 active:scale-95"
          >
            {saving ? (
              <><Loader2 className="animate-spin h-4 w-4" /> Saving...</>
            ) : (
              <><Save className="h-4 w-4" /> Save Access</>
            )}
          </button>
        </div>
        
      </div>
    </div>
  );
}