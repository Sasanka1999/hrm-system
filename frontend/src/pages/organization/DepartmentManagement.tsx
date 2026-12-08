import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { Plus, Network, Pencil, Trash2 } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Company { id: number; name: string; }
interface Branch { id: number; name: string; companyId: number; }
interface Department {
  id: number;
  companyId: number;
  companyName: string;
  branchId: number | null;
  branchName: string | null;
  parentId: number | null;
  parentName: string | null;
  code: string;
  name: string;
  description: string;
}

export default function DepartmentManagement() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filterCompanyId, setFilterCompanyId] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const confirm = useConfirm();
  
  // Form State
  const [companyId, setCompanyId] = useState<string>('');
  const [branchId, setBranchId] = useState<string>('');
  const [parentId, setParentId] = useState<string>('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const fetchData = async () => {
    try {
      const [deptRes, compRes, branchRes] = await Promise.all([
        axiosClient.get('/organization/departments'),
        axiosClient.get('/organization/companies'),
        axiosClient.get('/organization/branches')
      ]);
      setDepartments(deptRes.data.filter((d: any) => !d.deleted));
      setCompanies(compRes.data.filter((c: any) => !c.deleted));
      setBranches(branchRes.data.filter((b: any) => !b.deleted));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return alert("Please select a company");
    
    try {
      const payload = {
        companyId: Number(companyId),
        branchId: branchId ? Number(branchId) : null,
        parentId: parentId ? Number(parentId) : null,
        code,
        name,
        description
      };

      if (editingId) {
        await axiosClient.put(`/organization/departments/${editingId}`, payload);
      } else {
        await axiosClient.post('/organization/departments', payload);
      }
      
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (err) {
      alert('Error saving department');
    }
  };

  const handleEdit = (dept: Department) => {
    setEditingId(dept.id);
    setCompanyId(String(dept.companyId));
    setBranchId(dept.branchId ? String(dept.branchId) : '');
    setParentId(dept.parentId ? String(dept.parentId) : '');
    setCode(dept.code);
    setName(dept.name);
    setDescription(dept.description || '');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Delete Department',
      message: 'Are you sure you want to delete this department? Any sub-departments under it will also be deleted.',
      confirmText: 'Yes, Delete',
      type: 'danger'
    });

    if (isConfirmed) {
      try {
        await axiosClient.delete(`/organization/departments/${id}`);
        fetchData();
      } catch (err) {
        alert('Error deleting department.');
      }
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setCompanyId('');
    setBranchId('');
    setParentId('');
    setCode('');
    setName('');
    setDescription('');
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  // Dropdown filters
  const filteredBranches = branches.filter(b => b.companyId === Number(companyId));
  const availableParents = departments.filter(d => d.companyId === Number(companyId) && d.id !== editingId);
  const filteredDepartments = filterCompanyId
    ? departments.filter(d => d.companyId === Number(filterCompanyId))
    : departments;

  // Table Columns
  const columns: Column<Department>[] = [
    { header: 'Code', accessor: 'code', render: (row) => <span className="font-semibold text-slate-700">{row.code}</span> },
    { 
      header: 'Department Name', 
      accessor: 'name',
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.parentId ? <span className="text-gray-400 ml-4">↳</span> : <Network className="h-4 w-4 text-purple-600" />}
          <span className={row.parentId ? 'text-gray-700' : 'font-bold text-gray-900'}>{row.name}</span>
        </div>
      )
    },
    { header: 'Company', accessor: 'companyName' },
    { header: 'Branch', accessor: 'branchName', render: (row) => row.branchName || '-' },
    { header: 'Parent Dept', accessor: 'parentName', render: (row) => row.parentName || '-' },
    {
      header: 'Actions',
      accessor: 'actions',
      render: (row) => (
        <div className="flex items-center gap-3">
          <button onClick={() => handleEdit(row)} className="text-blue-600 hover:text-blue-800 transition"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => handleDelete(row.id)} className="text-red-600 hover:text-red-800 transition"><Trash2 className="h-4 w-4" /></button>
        </div>
      )
    }
  ];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Departments</h1>
          <p className="text-gray-500 text-sm mt-1">Manage company departments and sub-departments</p>
        </div>
        <button onClick={openCreateModal} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition shadow-sm text-sm font-medium">
          <Plus className="h-4 w-4" /> Add Department
        </button>
      </div>

      <div className="mb-4 max-w-sm">
        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Company</label>
        <select
          value={filterCompanyId}
          onChange={e => setFilterCompanyId(e.target.value)}
          className="w-full border rounded-lg p-2 bg-white"
        >
          <option value="">All Companies</option>
          {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <DataTable data={filteredDepartments} columns={columns} searchPlaceholder="Search departments..." />

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-[600px] p-6 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4 text-gray-800">{editingId ? 'Edit Department' : 'Add New Department'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
                  <select required value={companyId} onChange={e => { setCompanyId(e.target.value); setBranchId(''); setParentId(''); }}
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                    <option value="">-- Select Company --</option>
                    {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Branch (Optional)</label>
                  <select value={branchId} onChange={e => setBranchId(e.target.value)} disabled={!companyId}
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:bg-gray-100">
                    <option value="">-- No Branch --</option>
                    {filteredBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department Code *</label>
                  <input type="text" required value={code} onChange={e => setCode(e.target.value)}
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="IT-SOFT" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department Name *</label>
                  <input type="text" required value={name} onChange={e => setName(e.target.value)}
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Software Engineering" />
                </div>
              </div>

              <div className="mb-4 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                <label className="block text-sm font-medium text-blue-900 mb-1">Parent Department (Optional)</label>
                <select value={parentId} onChange={e => setParentId(e.target.value)} disabled={!companyId}
                  className="w-full border border-blue-200 rounded-lg p-2 bg-white focus:ring-2 focus:ring-blue-500 outline-none mt-1">
                  <option value="">-- None (Make this a Main Department) --</option>
                  {availableParents.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input type="text" value={description} onChange={e => setDescription(e.target.value)}
                  className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Handles all software development..." />
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                  {editingId ? 'Update' : 'Save Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}