import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { Plus, Layers, Pencil, Trash2 } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Company { id: number; name: string; }
interface Grade {
  id: number; companyId: number; companyName: string;
  code: string; name: string; level: number;
  minSalary: number | null; maxSalary: number | null;
}

export default function GradeManagement() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const confirm = useConfirm();
  
  // Form State
  const [companyId, setCompanyId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [level, setLevel] = useState('1');
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');

  const fetchData = async () => {
    try {
      const [gradeRes, compRes] = await Promise.all([
        axiosClient.get('/organization/grades'),
        axiosClient.get('/organization/companies')
      ]);
      setGrades(gradeRes.data.filter((g: any) => !g.deleted));
      setCompanies(compRes.data.filter((c: any) => !c.deleted));
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        companyId: Number(companyId),
        code, name,
        level: Number(level),
        minSalary: minSalary ? Number(minSalary) : null,
        maxSalary: maxSalary ? Number(maxSalary) : null
      };

      if (editingId) {
        await axiosClient.put(`/organization/grades/${editingId}`, payload);
      } else {
        await axiosClient.post('/organization/grades', payload);
      }
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (err) { alert('Error saving grade'); }
  };

  const handleEdit = (g: Grade) => {
    setEditingId(g.id);
    setCompanyId(String(g.companyId));
    setCode(g.code); setName(g.name); setLevel(String(g.level));
    setMinSalary(g.minSalary ? String(g.minSalary) : '');
    setMaxSalary(g.maxSalary ? String(g.maxSalary) : '');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Delete Grade',
      message: 'Are you sure you want to delete this grade?',
      confirmText: 'Yes, Delete', type: 'danger'
    });
    if (isConfirmed) {
      try {
        await axiosClient.delete(`/organization/grades/${id}`);
        fetchData();
      } catch (err) { alert('Error deleting grade.'); }
    }
  };

  const resetForm = () => {
    setEditingId(null); setCompanyId(''); setCode(''); setName('');
    setLevel('1'); setMinSalary(''); setMaxSalary('');
  };

  const columns: Column<Grade>[] = [
    { header: 'Code', accessor: 'code', render: (r) => <span className="font-semibold text-slate-700">{r.code}</span> },
    { 
      header: 'Grade Name', accessor: 'name',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-orange-500" />
          <span className="font-medium text-gray-900">{r.name}</span>
        </div>
      )
    },
    { header: 'Level', accessor: 'level' },
    { header: 'Company', accessor: 'companyName' },
    { header: 'Min Salary', accessor: 'minSalary', render: (r) => r.minSalary ? `LKR ${r.minSalary}` : '-' },
    { header: 'Max Salary', accessor: 'maxSalary', render: (r) => r.maxSalary ? `LKR ${r.maxSalary}` : '-' },
    {
      header: 'Actions', accessor: 'actions',
      render: (r) => (
        <div className="flex items-center gap-3">
          <button onClick={() => handleEdit(r)} className="text-blue-600 hover:text-blue-800"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => handleDelete(r.id)} className="text-red-600 hover:text-red-800"><Trash2 className="h-4 w-4" /></button>
        </div>
      )
    }
  ];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Grades</h1>
          <p className="text-gray-500 text-sm mt-1">Manage employee grades and salary bands</p>
        </div>
        <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition">
          <Plus className="h-4 w-4" /> Add Grade
        </button>
      </div>

      <DataTable data={grades} columns={columns} searchPlaceholder="Search grades..." />

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-[500px] p-6 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4 text-gray-800">{editingId ? 'Edit Grade' : 'Add New Grade'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
                <select required value={companyId} onChange={e => setCompanyId(e.target.value)} className="w-full border rounded-lg p-2 bg-white">
                  <option value="">-- Select Company --</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
                  <input type="text" required value={code} onChange={e => setCode(e.target.value)} className="w-full border rounded-lg p-2" placeholder="G-01" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full border rounded-lg p-2" placeholder="Executive" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Level</label>
                  <input type="number" value={level} onChange={e => setLevel(e.target.value)} className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Salary</label>
                  <input type="number" value={minSalary} onChange={e => setMinSalary(e.target.value)} className="w-full border rounded-lg p-2" placeholder="50000" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Salary</label>
                  <input type="number" value={maxSalary} onChange={e => setMaxSalary(e.target.value)} className="w-full border rounded-lg p-2" placeholder="100000" />
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingId ? 'Update' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}