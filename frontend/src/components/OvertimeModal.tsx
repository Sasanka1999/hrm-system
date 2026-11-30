import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { X, Clock, Save, CheckCircle2, XCircle, CalendarDays } from 'lucide-react';

interface Props {
  employeeId: number;
  employeeName: string;
  onClose: () => void;
}

export default function OvertimeModal({ employeeId, employeeName, onClose }: Props) {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // 🆕 Form (Month/Year වෙනුවට Date සහ Reason)
  const [otDate, setOtDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [hours, setHours] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    axiosClient.get(`/overtime/employee/${employeeId}`)
      .then(res => setRecords(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [employeeId]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axiosClient.post(`/overtime/employee/${employeeId}`, {
        otDate: otDate, 
        reason: reason,
        hours: Number(hours)
      });
      setHours('');
      setReason('');
      load();
    } catch (err) { alert('Error saving OT'); } finally { setSaving(false); }
  };

  const statusBadge = (s: string) => {
    if (s === 'APPROVED') return <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold flex items-center gap-1 w-max"><CheckCircle2 className="h-3 w-3"/> Approved</span>;
    if (s === 'REJECTED') return <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold flex items-center gap-1 w-max"><XCircle className="h-3 w-3"/> Rejected</span>;
    return <span className="text-[10px] bg-orange-100 text-orange-700 px-2 py-0.5 rounded font-bold flex items-center gap-1 w-max"><Clock className="h-3 w-3"/> Pending</span>;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 backdrop-blur-sm overflow-y-auto py-10">
      <div className="bg-white rounded-xl shadow-xl w-[750px] my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-600" /> Manual OT Entry
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">{employeeName}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* 🆕 අලුත් Form එක (Date + Reason + Hours) */}
          <form onSubmit={save} className="bg-orange-50 border border-orange-200 p-4 rounded-lg grid grid-cols-5 gap-3 items-end">
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-gray-600 mb-1">Date</label>
              <input type="date" required value={otDate} onChange={e => setOtDate(e.target.value)} className="w-full border rounded p-1.5 text-sm" />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-bold text-gray-600 mb-1">Reason</label>
              <input type="text" required placeholder="e.g., Month-end closing" value={reason} onChange={e => setReason(e.target.value)} className="w-full border rounded p-1.5 text-sm" />
            </div>
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-gray-600 mb-1">Hours</label>
              <input type="number" step="0.5" required value={hours} onChange={e => setHours(e.target.value)} className="w-full border rounded p-1.5 text-sm" />
            </div>
            <button type="submit" disabled={saving} className="col-span-1 bg-orange-600 text-white rounded py-1.5 text-sm font-medium hover:bg-orange-700 flex items-center justify-center gap-1">
              <Save className="h-4 w-4" /> {saving ? 'Saving' : 'Submit'}
            </button>
          </form>

          <table className="w-full text-sm">
            <thead className="bg-gray-100 text-gray-600">
              <tr>
                <th className="text-left px-3 py-2">Date</th>
                <th className="text-left px-3 py-2">Reason</th>
                <th className="text-right px-3 py-2">OT Hours</th>
                <th className="text-center px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Approver Comment</th>
              </tr>
            </thead>
            <tbody>
              {records.map(r => (
                <tr key={r.id} className="border-b">
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-1 text-gray-800">
                      <CalendarDays className="h-3 w-3 text-gray-400" />
                      {new Date(r.otDate).toLocaleDateString('en-GB')}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-gray-600 text-xs max-w-[150px] truncate" title={r.reason}>{r.reason}</td>
                  <td className="px-3 py-2 text-right font-bold text-orange-600">{r.hours} hrs</td>
                  <td className="px-3 py-2 text-center">{statusBadge(r.status)}</td>
                  <td className="px-3 py-2 text-xs text-gray-600 italic">
                    {r.approverComment ? `"${r.approverComment}"` : '-'}
                  </td>
                </tr>
              ))}
              {records.length === 0 && <tr><td colSpan={5} className="text-center py-6 text-gray-400">No OT records found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}