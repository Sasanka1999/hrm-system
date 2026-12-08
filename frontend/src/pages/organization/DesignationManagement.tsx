import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { Plus, Briefcase, Pencil, Trash2 } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Company { id: number; name: string; }
interface Grade { id: number; name: string; companyId: number; }
interface Designation {
  id: number; companyId: number; companyName: string;
  gradeId: number | null; gradeName: string | null;
  code: string; name: string;
}

export default function DesignationManagement() {
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [filterCompanyId, setFilterCompanyId] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const confirm = useConfirm();
  
  const [companyId, setCompanyId] = useState('');
  const [gradeId, setGradeId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');

  const fetchData = async () => {
    try {
      const [desigRes, compRes, gradeRes] = await Promise.all([
        axiosClient.get('/organization/designations'),
        axiosClient.get('/organization/companies'),
        axiosClient.get('/organization/grades')
      ]);
      setDesignations(desigRes.data.filter((d: any) => !d.deleted));
      setCompanies(compRes.data.filter((c: any) => !c.deleted));
      setGrades(gradeRes.data.filter((g: any) => !g.deleted));
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        companyId: Number(companyId),
        gradeId: gradeId ? Number(gradeId) : null,
        code, name
      };

      if (editingId) {
        await axiosClient.put(`/organization/designations/${editingId}`, payload);
      } else {
        await axiosClient.post('/organization/designations', payload);
      }
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (err) { alert('Error saving designation'); }
  };

  const handleEdit = (d: Designation) => {
    setEditingId(d.id);
    setCompanyId(String(d.companyId));
    setGradeId(d.gradeId ? String(d.gradeId) : '');
    setCode(d.code); setName(d.name);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Delete Designation',
      message: 'Are you sure you want to delete this designation?',
      confirmText: 'Yes, Delete', type: 'danger'
    });
    if (isConfirmed) {
      try {
        await axiosClient.delete(`/organization/designations/${id}`);
        fetchData();
      } catch (err) { alert('Error deleting designation.'); }
    }
  };

  const resetForm = () => {
    setEditingId(null); setCompanyId(''); setGradeId(''); setCode(''); setName('');
  };

  // Filter grades based on selected company
  const filteredGrades = grades.filter(g => g.companyId === Number(companyId));
  const filteredDesignations = filterCompanyId
    ? designations.filter(d => d.companyId === Number(filterCompanyId))
    : designations;

  const columns: Column<Designation>[] = [
    { header: 'Code', accessor: 'code', render: (r) => <span className="font-semibold text-slate-700">{r.code}</span> },
    { 
      header: 'Designation', accessor: 'name',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-indigo-500" />
          <span className="font-medium text-gray-900">{r.name}</span>
        </div>
      )
    },
    { header: 'Grade', accessor: 'gradeName', render: (r) => r.gradeName ? <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs font-bold">{r.gradeName}</span> : '-' },
    { header: 'Company', accessor: 'companyName' },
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
          <h1 className="text-2xl font-bold text-gray-800">Designations</h1>
          <p className="text-gray-500 text-sm mt-1">Manage employee job titles and designations</p>
        </div>
        <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition">
          <Plus className="h-4 w-4" /> Add Designation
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

      <DataTable data={filteredDesignations} columns={columns} searchPlaceholder="Search designations..." />

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-[500px] p-6 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4 text-gray-800">{editingId ? 'Edit Designation' : 'Add New Designation'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
                <select required value={companyId} onChange={e => { setCompanyId(e.target.value); setGradeId(''); }} className="w-full border rounded-lg p-2 bg-white">
                  <option value="">-- Select Company --</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Grade (Optional)</label>
                <select value={gradeId} onChange={e => setGradeId(e.target.value)} disabled={!companyId} className="w-full border rounded-lg p-2 bg-white disabled:bg-gray-100">
                  <option value="">-- No Grade --</option>
                  {filteredGrades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
                  <input type="text" required value={code} onChange={e => setCode(e.target.value)} className="w-full border rounded-lg p-2" placeholder="SE-01" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full border rounded-lg p-2" placeholder="Software Engineer" />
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