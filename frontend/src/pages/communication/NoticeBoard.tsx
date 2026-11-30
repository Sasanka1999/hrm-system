import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Megaphone, Plus, Trash2, X, Calendar, Building2, MapPin, 
  AlertTriangle, Info, Bell, Loader2, Save, FileText, Eye
} from 'lucide-react';

interface Announcement {
  id: number;
  title: string;
  content: string;
  documentUrl: string | null;
  priority: string;
  targetBranchName: string;
  targetDepartmentName: string;
  expiryDate: string;
  isPopup: boolean;
  createdAt: string;
}

interface Company { id: number; name: string; }
interface Branch { id: number; name: string; companyId: number; }
interface Department { id: number; name: string; companyId: number; }

const labelClass = "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";
const inputClass = "w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#005b9f] focus:ring-1 focus:ring-[#005b9f] outline-none transition-all bg-white";

export default function NoticeBoard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const permissions = JSON.parse(localStorage.getItem('permissions') || '{}');
  
  const isSuperAdmin = user.roles?.includes('SUPER_ADMIN');
  const isAdmin = user.roles?.includes('ADMIN');
  const isHR = user.roles?.includes('HR_EXECUTIVE');
  
  const canManageNotices = (isAdmin || isHR || permissions['EMP_MANAGEMENT']?.view) && !isSuperAdmin;

  const [notices, setNotices] = useState<Announcement[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [targetBranchId, setTargetBranchId] = useState('');
  const [targetDepartmentId, setTargetDepartmentId] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [isPopup, setIsPopup] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [viewDocUrl, setViewDocUrl] = useState<string | null>(null);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      let endpoint = '';
      if (isSuperAdmin) endpoint = '/announcements/admin/all';
      else if (canManageNotices) endpoint = user.companyId ? `/announcements/admin/all?companyId=${user.companyId}` : `/announcements/admin/all`;
      else endpoint = '/announcements/my';
      
      const res = await axiosClient.get(endpoint);
      setNotices(res.data);
    } catch (err) { console.error("Failed to load notices", err); } finally { setLoading(false); }
  };

  const fetchDropdownData = async () => {
    if (!canManageNotices) return;
    try {
      const [cRes, bRes, dRes] = await Promise.all([
        axiosClient.get('/organization/companies'),
        axiosClient.get('/organization/branches'),
        axiosClient.get('/organization/departments')
      ]);
      
      const validCompanies = cRes.data.filter((c: any) => !c.deleted);
      setCompanies(validCompanies);
      
      if (!selectedCompanyId && validCompanies.length > 0) {
        const myCompany = validCompanies.find((c: any) => c.id === user.companyId);
        setSelectedCompanyId(String(myCompany ? myCompany.id : validCompanies[0].id));
      }

      setBranches(bRes.data.filter((b: any) => !b.deleted));
      setDepartments(dRes.data.filter((d: any) => !d.deleted));
    } catch (err) { console.error("Failed to load dropdown data", err); }
  };

  useEffect(() => { fetchNotices(); fetchDropdownData(); }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      const res = await axiosClient.post('/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setDocumentUrl(res.data.url);
    } catch (err) { alert('Error uploading document'); } finally { setUploading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompanyId) return alert('Please select a company');
    
    setSaving(true);
    try {
      await axiosClient.post('/announcements', {
        companyId: Number(selectedCompanyId), title, content,
        documentUrl: documentUrl || null, priority,
        targetBranchId: targetBranchId ? Number(targetBranchId) : null,
        targetDepartmentId: targetDepartmentId ? Number(targetDepartmentId) : null,
        expiryDate, isPopup
      });
      setIsModalOpen(false);
      resetForm();
      fetchNotices();
    } catch (err: any) { alert(err.response?.data?.message || 'Failed to create notice'); } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!id) return alert('Invalid Notice ID');
    if (!window.confirm('Are you sure you want to delete this notice?')) return;
    try { await axiosClient.delete(`/announcements/${id}`); fetchNotices(); } catch (err) { alert('Failed to delete notice'); }
  };

  const resetForm = () => {
    setTitle(''); setContent(''); setDocumentUrl(''); setPriority('NORMAL');
    setTargetBranchId(''); setTargetDepartmentId(''); setExpiryDate(''); setIsPopup(false);
  };

  const getPriorityColor = (p: string) => {
    if (p === 'URGENT') return 'bg-rose-50 text-rose-700 border-rose-200/60 ring-1 ring-rose-500/10';
    if (p === 'HIGH') return 'bg-amber-50 text-amber-700 border-amber-200/60 ring-1 ring-amber-500/10';
    return 'bg-blue-50 text-blue-700 border-blue-200/60 ring-1 ring-blue-500/10';
  };

  const getPriorityIcon = (p: string) => {
    if (p === 'URGENT') return <AlertTriangle className="h-3.5 w-3.5" />;
    if (p === 'HIGH') return <Bell className="h-3.5 w-3.5" />;
    return <Info className="h-3.5 w-3.5" />;
  };

  const isPdf = (url: string) => url.toLowerCase().endsWith('.pdf');
  const filteredBranches = branches.filter(b => b.companyId === Number(selectedCompanyId));
  const filteredDepartments = departments.filter(d => d.companyId === Number(selectedCompanyId));

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* 🆕 Professional Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <Megaphone className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Notice Board</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">Important announcements, memos, and messages from the management.</p>
          </div>
        </div>
        {canManageNotices && (
          <div className="flex items-center gap-3 relative z-10">
            <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="flex items-center gap-2 bg-[#f97316] hover:bg-[#ea580c] text-white px-5 py-2.5 rounded-xl transition-all shadow-md text-sm font-semibold active:scale-95">
              <Plus className="h-4 w-4" /> Create Notice
            </button>
          </div>
        )}
      </div>

      {/* Notices Grid */}
      {loading ? (
        <div className="bg-white p-20 rounded-2xl shadow-sm border border-slate-200 text-center">
          <Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700">Loading Notices...</h3>
        </div>
      ) : notices.length === 0 ? (
        <div className="bg-white p-16 rounded-2xl shadow-sm border border-slate-200 text-center">
          <div className="inline-flex p-5 bg-slate-50 rounded-full mb-5 ring-1 ring-slate-100">
            <Megaphone className="h-10 w-10 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">No Notices Yet</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">There are no active announcements at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {notices.map((notice) => (
            <div key={notice.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col group">
              <div className="p-6 border-b border-slate-100 flex-1">
                <div className="flex justify-between items-start mb-4">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border uppercase tracking-wide ${getPriorityColor(notice.priority)}`}>
                    {getPriorityIcon(notice.priority)} {notice.priority}
                  </span>
                  {canManageNotices && (
                    <button onClick={() => handleDelete(notice.id)} className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors p-1.5 rounded-lg" title="Delete Notice">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <h3 className="text-lg font-extrabold text-slate-800 mb-2 leading-tight group-hover:text-[#005b9f] transition-colors">{notice.title}</h3>
                <p className="text-sm text-slate-600 whitespace-pre-wrap line-clamp-4">{notice.content}</p>
                
                {notice.documentUrl && (
                  <button
                    onClick={() => setViewDocUrl(notice.documentUrl)}
                    className="inline-flex items-center gap-1.5 mt-4 text-xs font-bold text-[#005b9f] hover:text-[#003366] bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg border border-blue-100 transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" /> View Attachment
                  </button>
                )}
              </div>
              <div className="px-6 py-4 bg-slate-50/50 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1.5 font-medium">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" /> {notice.targetBranchName}
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" /> {notice.targetDepartmentName}
                </span>
                <span className="flex items-center gap-1.5 ml-auto font-bold text-slate-600">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" /> {new Date(notice.expiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 my-8 border border-slate-100">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Megaphone className="h-5 w-5 text-[#005b9f]"/> Create New Notice</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className={labelClass}>Company *</label>
                <select required value={selectedCompanyId} onChange={e => setSelectedCompanyId(e.target.value)} className={inputClass}>
                  <option value="">-- Select Company --</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div>
                <label className={labelClass}>Title *</label>
                <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className={inputClass} placeholder="e.g. Annual Holiday Announcement" />
              </div>

              <div>
                <label className={labelClass}>Content *</label>
                <textarea required rows={4} value={content} onChange={e => setContent(e.target.value)} className={inputClass} placeholder="Write the details here..." />
              </div>

              <div>
                <label className={labelClass}>Attach Document (PDF or Image)</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="file" 
                    accept=".pdf, image/jpeg, image/png, image/jpg" 
                    onChange={handleFileUpload} 
                    className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-[#005b9f]/10 file:text-[#005b9f] hover:file:bg-[#005b9f]/20 border border-slate-300 rounded-xl transition-all" 
                  />
                  {uploading && <Loader2 className="h-5 w-5 animate-spin text-[#005b9f]" />}
                </div>
                {documentUrl && (
                  <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" /> Document attached successfully
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Priority</label>
                  <select value={priority} onChange={e => setPriority(e.target.value)} className={inputClass}>
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Expiry Date *</label>
                  <input type="date" required value={expiryDate} onChange={e => setExpiryDate(e.target.value)} className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Target Branch</label>
                  <select value={targetBranchId} onChange={e => setTargetBranchId(e.target.value)} className={inputClass} disabled={!selectedCompanyId}>
                    <option value="">All Branches</option>
                    {filteredBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Target Department</label>
                  <select value={targetDepartmentId} onChange={e => setTargetDepartmentId(e.target.value)} className={inputClass} disabled={!selectedCompanyId}>
                    <option value="">All Departments</option>
                    {filteredDepartments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input type="checkbox" id="isPopup" checked={isPopup} onChange={e => setIsPopup(e.target.checked)} className="w-4 h-4 text-[#005b9f] rounded border-slate-300 focus:ring-[#005b9f]" />
                <label htmlFor="isPopup" className="text-sm font-bold text-slate-700 cursor-pointer">Show as Popup on Login</label>
              </div>

              <div className="flex justify-end gap-3 pt-5 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={saving || uploading} className="px-6 py-2.5 bg-[#005b9f] text-white text-sm font-bold rounded-xl hover:bg-[#004b87] shadow-md transition-all disabled:opacity-50 flex items-center gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {saving ? 'Publishing...' : 'Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Viewer Modal */}
      {viewDocUrl && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#005b9f]" /> Document Viewer
              </h2>
              <button onClick={() => setViewDocUrl(null)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 overflow-hidden p-4 flex flex-col items-center justify-center">
              {isPdf(viewDocUrl) ? (
                <iframe src={`http://localhost:8080${viewDocUrl}`} className="w-full h-full rounded-xl shadow-sm border border-slate-200 bg-white" title="PDF Viewer" />
              ) : (
                <img src={`http://localhost:8080${viewDocUrl}`} alt="Attachment" className="max-w-full max-h-full object-contain rounded-xl shadow-sm" />
              )}
              <div className="mt-4 text-center">
                <a href={`http://localhost:8080${viewDocUrl}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-[#005b9f] hover:text-[#003366] bg-white border border-slate-200 px-4 py-2 rounded-lg shadow-sm font-bold transition-all">
                  <Eye className="h-4 w-4" /> Open in new tab
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}