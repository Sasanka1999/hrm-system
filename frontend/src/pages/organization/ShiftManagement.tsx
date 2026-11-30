import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import { Plus, Clock, Pencil, Trash2 } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Company { id: number; name: string; code: string; }
interface Shift {
  id: number;
  companyId: number;
  companyName: string;
  code: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  graceMinutes: number;
  halfDayHours: number;
  isNightShift: boolean;
  active: boolean;
}

export default function ShiftManagement() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const confirm = useConfirm();

  const [companyId, setCompanyId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('17:30');
  const [breakMinutes, setBreakMinutes] = useState(60);
  const [graceMinutes, setGraceMinutes] = useState(10);
  const [halfDayHours, setHalfDayHours] = useState(4);
  const [isNightShift, setIsNightShift] = useState(false);

  const fetchData = async () => {
    try {
      const [shiftRes, compRes] = await Promise.all([
        axiosClient.get('/organization/shifts'),
        axiosClient.get('/organization/companies')
      ]);
      setShifts(shiftRes.data.filter((s: any) => !s.deleted));
      setCompanies(compRes.data.filter((c: any) => !c.deleted));
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return alert('Please select a company.');

    try {
      const payload = {
        companyId: Number(companyId),
        code,
        name,
        startTime: `${startTime}:00`,
        endTime: `${endTime}:00`,
        breakMinutes: Number(breakMinutes),
        graceMinutes: Number(graceMinutes),
        halfDayHours: Number(halfDayHours),
        isNightShift,
        active: true
      };

      if (editingId) {
        await axiosClient.put(`/organization/shifts/${editingId}`, payload);
      } else {
        await axiosClient.post('/organization/shifts', payload);
      }

      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving shift');
    }
  };

  const handleEdit = (s: Shift) => {
    setEditingId(s.id);
    setCompanyId(String(s.companyId));
    setCode(s.code);
    setName(s.name);
    setStartTime(s.startTime.substring(0, 5));
    setEndTime(s.endTime.substring(0, 5));
    setBreakMinutes(s.breakMinutes);
    setGraceMinutes(s.graceMinutes);
    setHalfDayHours(s.halfDayHours);
    setIsNightShift(s.isNightShift);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: 'Delete Shift',
      message: 'Are you sure you want to delete this shift?',
      confirmText: 'Yes, Delete',
      type: 'danger'
    });
    if (!ok) return;
    try {
      await axiosClient.delete(`/organization/shifts/${id}`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete shift');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setCompanyId('');
    setCode('');
    setName('');
    setStartTime('08:30');
    setEndTime('17:30');
    setBreakMinutes(60);
    setGraceMinutes(10);
    setHalfDayHours(4);
    setIsNightShift(false);
  };

  const columns: Column<Shift>[] = [
    { header: 'Code', accessor: 'code', render: r => <span className="font-semibold text-slate-700">{r.code}</span> },
    { header: 'Name', accessor: 'name' },
    { header: 'Company', accessor: 'companyName' },
    {
      header: 'Time',
      accessor: 'startTime',
      render: r => (
        <span className="flex items-center gap-1 bg-slate-100 px-2 py-1 rounded text-sm">
          <Clock className="h-3 w-3" /> {r.startTime.substring(0, 5)} - {r.endTime.substring(0, 5)}
        </span>
      )
    },
    { header: 'Break', accessor: 'breakMinutes', render: r => `${r.breakMinutes} min` },
    { header: 'Grace', accessor: 'graceMinutes', render: r => `${r.graceMinutes} min` },
    { header: 'Night?', accessor: 'isNightShift', render: r => r.isNightShift ? 'Yes' : 'No' },
    {
      header: 'Actions',
      accessor: 'actions',
      render: r => (
        <div className="flex gap-3">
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
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Clock className="h-6 w-6 text-indigo-600" /> Shift Management
          </h1>
          <p className="text-gray-500 text-sm mt-1">Manage working shifts for employees.</p>
        </div>
        <button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition shadow-sm text-sm font-medium flex items-center gap-2"
        >
          <Plus className="h-4 w-4" /> Add Shift
        </button>
      </div>

      <DataTable data={shifts} columns={columns} searchPlaceholder="Search shifts..." />

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-[600px] p-6 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4 text-gray-800">{editingId ? 'Edit Shift' : 'Add Shift'}</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
                <select required value={companyId} onChange={e => setCompanyId(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none">
                  <option value="">-- Select Company --</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shift Code *</label>
                  <input type="text" required value={code} onChange={e => setCode(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="SFT_DAY" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shift Name *</label>
                  <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Day Shift" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time *</label>
                  <input type="time" required value={startTime} onChange={e => setStartTime(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Time *</label>
                  <input type="time" required value={endTime} onChange={e => setEndTime(e.target.value)} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Break (mins)</label>
                  <input type="number" value={breakMinutes} onChange={e => setBreakMinutes(Number(e.target.value))} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Grace (mins)</label>
                  <input type="number" value={graceMinutes} onChange={e => setGraceMinutes(Number(e.target.value))} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Half Day (hrs)</label>
                  <input type="number" step="0.5" value={halfDayHours} onChange={e => setHalfDayHours(Number(e.target.value))} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input type="checkbox" id="night" checked={isNightShift} onChange={e => setIsNightShift(e.target.checked)} className="h-4 w-4 text-indigo-600 rounded" />
                <label htmlFor="night" className="text-sm font-medium text-gray-700">Night Shift</label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">{editingId ? 'Update' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}