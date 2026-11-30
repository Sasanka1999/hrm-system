import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { Building2, FolderTree, Plus, Pencil, Trash2, X, Loader2 } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Company {
  id: number;
  code: string;
  name: string;
  email: string;
  logoUrl: string | null; // 🆕 Added
  parentCompanyId: number | null;
  parentCompanyName: string | null;
}

const labelClass = "block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5";
const inputClass = "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

export default function CompanyManagement() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null); 
  const confirm = useConfirm();
  
  // Form State
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [logoUrl, setLogoUrl] = useState(''); // 🆕 Logo State
  const [parentCompanyId, setParentCompanyId] = useState<string>('');
  const [uploading, setUploading] = useState(false); // 🆕 Upload State

  const fetchCompanies = () => {
    axiosClient.get('/organization/companies')
      .then(res => setCompanies(res.data))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  // 🆕 Handle Logo Upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      const res = await axiosClient.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setLogoUrl(res.data.url);
    } catch (err) { 
      alert('Error uploading logo'); 
    } finally { 
      setUploading(false); 
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        code, name, email,
        logoUrl: logoUrl || null, // 🆕 Send Logo
        parentCompanyId: parentCompanyId ? Number(parentCompanyId) : null
      };

      if (editingId) {
        await axiosClient.put(`/organization/companies/${editingId}`, payload);
      } else {
        await axiosClient.post('/organization/companies', payload);
      }
      
      setIsModalOpen(false);
      resetForm();
      fetchCompanies();
    } catch (err) {
      alert('Error saving company');
    }
  };

  const handleEdit = (company: Company) => {
    setEditingId(company.id);
    setCode(company.code);
    setName(company.name);
    setEmail(company.email || '');
    setLogoUrl(company.logoUrl || ''); // 🆕 Load Logo
    setParentCompanyId(company.parentCompanyId ? String(company.parentCompanyId) : '');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const companyToDelete = companies.find(c => c.id === id);
    const isGroup = companyToDelete?.parentCompanyId === null;

    const isConfirmed = await confirm({
      title: isGroup ? '⚠️ Delete Group Company' : 'Delete Company',
      message: isGroup 
        ? 'WARNING: This is a Parent Group. Deleting it will permanently delete ALL child companies, branches, and related data under it. THIS ACTION CANNOT BE UNDONE. Are you absolutely sure?'
        : 'Are you sure you want to delete this company? All branches under it will also be deleted. This action cannot be undone.',
      confirmText: 'Yes, Delete Permanently',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (isConfirmed) {
      try {
        await axiosClient.delete(`/organization/companies/${id}`);
        fetchCompanies();
      } catch (err) {
        alert('Error deleting company. It might be linked to other records.');
      }
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setEmail('');
    setLogoUrl(''); // 🆕 Reset Logo
    setParentCompanyId('');
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const availableGroups = companies.filter(c => c.parentCompanyId === null && c.id !== editingId);

  // Table Columns Definition
  const columns: Column<Company>[] = [
    { 
      header: 'Logo', 
      accessor: 'logoUrl',
      render: (row) => (
        <div className="h-10 w-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
          {row.logoUrl ? (
            <img src={`http://localhost:8080${row.logoUrl}`} alt="Logo" className="h-full w-full object-contain p-1" />
          ) : (
            <Building2 className="h-5 w-5 text-slate-300" />
          )}
        </div>
      )
    },
    { header: 'Code', accessor: 'code', render: (row) => <span className="font-semibold text-slate-700">{row.code}</span> },
    { 
      header: 'Name', 
      accessor: 'name',
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.parentCompanyId ? <span className="text-gray-400 ml-2">↳</span> : <FolderTree className="h-4 w-4 text-indigo-500" />}
          <span className={row.parentCompanyId ? 'text-slate-600' : 'font-bold text-slate-900'}>{row.name}</span>
        </div>
      )
    },
    { 
      header: 'Type', 
      accessor: 'type',
      render: (row) => (
        row.parentCompanyId === null ? (
          <span className="flex items-center gap-1 w-max bg-purple-100 text-purple-700 px-2.5 py-1 rounded-md text-[10px] font-bold border border-purple-200">
            <FolderTree className="h-3 w-3" /> GROUP
          </span>
        ) : (
          <span className="bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-md text-[10px] font-bold border border-emerald-200">COMPANY</span>
        )
      )
    },
    { header: 'Email', accessor: 'email', render: (row) => <span className="text-slate-600">{row.email || '-'}</span> },
    {
      header: 'Actions',
      accessor: 'actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button onClick={() => handleEdit(row)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Edit">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => handleDelete(row.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Delete">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
              <Building2 className="h-6 w-6" />
            </div>
            Companies & Groups
          </h1>
          <p className="text-gray-500 text-sm mt-2 ml-11">Manage your organization hierarchy.</p>
        </div>
        <button onClick={openCreateModal} className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition shadow-sm text-sm font-semibold">
          <Plus className="h-4 w-4" /> Create New
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <DataTable data={companies} columns={columns} searchPlaceholder="Search by name, code or email..." />
      </div>

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">
                {editingId ? 'Edit Company / Group' : 'Create Company / Group'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              
              {/* 🆕 Logo Upload */}
              <div>
                <label className={labelClass}>Company Logo</label>
                <div className="flex items-center gap-4 mt-1">
                  <div className="h-16 w-16 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                    {logoUrl ? (
                      <img src={`http://localhost:8080${logoUrl}`} className="h-full w-full object-contain bg-white p-1" />
                    ) : (
                      <Building2 className="h-8 w-8 text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleLogoUpload} 
                      className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition-colors" 
                    />
                    <p className="text-[10px] text-slate-400 mt-1">Square image recommended (PNG/JPG).</p>
                  </div>
                  {uploading && <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Code *</label>
                  <input type="text" required value={code} onChange={e => setCode(e.target.value)} className={inputClass} placeholder="MONIK-IT" />
                </div>
                <div>
                  <label className={labelClass}>Name *</label>
                  <input type="text" required value={name} onChange={e => setName(e.target.value)} className={inputClass} placeholder="Monik IT" />
                </div>
              </div>
              
              <div>
                <label className={labelClass}>Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} placeholder="info@monik.lk" />
              </div>

              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                <label className="block text-sm font-semibold text-indigo-900 mb-1">Belongs to Group (Parent)</label>
                <select value={parentCompanyId} onChange={e => setParentCompanyId(e.target.value)} className="w-full border border-indigo-200 rounded-lg p-2.5 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none mt-1">
                  <option value="">-- None (Make this a Parent Group) --</option>
                  {availableGroups.map(g => (
                    <option key={g.id} value={g.id}>{g.name} ({g.code})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={uploading} className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                  {editingId ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}