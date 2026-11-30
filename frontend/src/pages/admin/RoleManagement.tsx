import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { Plus, Shield, Pencil, Trash2, Lock } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Company { id: number; name: string; }
interface Role {
  id: number;
  companyId: number;
  companyName: string;
  code: string;
  name: string;
  description: string;
  systemRole: boolean;
}

export default function RoleManagement() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const confirm = useConfirm();
  
  const [companyId, setCompanyId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const fetchData = async () => {
    try {
      const [roleRes, compRes] = await Promise.all([
        axiosClient.get('/roles'),
        axiosClient.get('/organization/companies')
      ]);
      setRoles(roleRes.data);
      setCompanies(compRes.data.filter((c: any) => !c.deleted));
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { companyId: Number(companyId), code, name, description };
      
      if (editingId) {
        await axiosClient.put(`/roles/${editingId}`, payload);
      } else {
        await axiosClient.post('/roles', payload);
      }
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (err: any) { 
      alert(err.response?.data?.message || 'Error saving role'); 
    }
  };

  const handleEdit = (role: Role) => {
    if (role.systemRole) return alert("System roles cannot be edited.");
    setEditingId(role.id);
    setCompanyId(String(role.companyId));
    setCode(role.code);
    setName(role.name);
    setDescription(role.description || '');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number, isSystem: boolean) => {
    if (isSystem) return alert("System roles cannot be deleted.");
    
    const isConfirmed = await confirm({
      title: 'Delete Role',
      message: 'Are you sure you want to delete this role?',
      confirmText: 'Yes, Delete', type: 'danger'
    });
    if (isConfirmed) {
      try {
        await axiosClient.delete(`/roles/${id}`);
        fetchData();
      } catch (err) { alert('Error deleting role.'); }
    }
  };

  const resetForm = () => {
    setEditingId(null); setCompanyId(''); setCode(''); setName(''); setDescription('');
  };

  const columns: Column<Role>[] = [
    { 
      header: 'Code', 
      accessor: 'code', 
      render: (r) => <span className="font-bold text-indigo-700">{r.code}</span> 
    },
    { 
      header: 'Role Name', 
      accessor: 'name',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-gray-500" />
          <span className="font-medium text-gray-900">{r.name}</span>
        </div>
      )
    },
    { header: 'Company', accessor: 'companyName' },
    { header: 'Description', accessor: 'description', render: (r) => r.description || '-' },
    { 
      header: 'Type', 
      accessor: 'systemRole',
      render: (r) => r.systemRole ? (
        <span className="flex items-center gap-1 w-max bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">
          <Lock className="h-3 w-3" /> System Role
        </span>
      ) : (
        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Custom Role</span>
      )
    },
    {
      header: 'Actions', 
      accessor: 'actions',
      render: (r) => (
        <div className="flex items-center gap-3">
          <button 
            onClick={() => handleEdit(r)} 
            disabled={r.systemRole}
            className={`${r.systemRole ? 'text-gray-300 cursor-not-allowed' : 'text-blue-600 hover:text-blue-800'}`}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button 
            onClick={() => handleDelete(r.id, r.systemRole)} 
            disabled={r.systemRole}
            className={`${r.systemRole ? 'text-gray-300 cursor-not-allowed' : 'text-red-600 hover:text-red-800'}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Role Management</h1>
          <p className="text-gray-500 text-sm mt-1">Define system roles and permissions</p>
        </div>
        <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition shadow-sm text-sm font-medium">
          <Plus className="h-4 w-4" /> Create Role
        </button>
      </div>

      <DataTable data={roles} columns={columns} searchPlaceholder="Search roles..." />

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-[500px] p-6 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4 text-gray-800">{editingId ? 'Edit Role' : 'Create New Role'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
                <select required value={companyId} onChange={e => setCompanyId(e.target.value)} disabled={!!editingId} className="w-full border rounded-lg p-2 bg-white disabled:bg-gray-100">
                  <option value="">-- Select Company --</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role Code *</label>
                  <input type="text" required value={code} onChange={e => setCode(e.target.value)} disabled={!!editingId} className="w-full border rounded-lg p-2 disabled:bg-gray-100" placeholder="BRANCH_MGR" />
                  <p className="text-[10px] text-gray-500 mt-1">Use UPPERCASE letters and underscores.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role Name *</label>
                  <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full border rounded-lg p-2" placeholder="Branch Manager" />
                </div>
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input type="text" value={description} onChange={e => setDescription(e.target.value)} className="w-full border rounded-lg p-2" placeholder="Manages branch operations..." />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingId ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}