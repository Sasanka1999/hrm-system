import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { ArrowLeft, MonitorSmartphone, Clock, User, CheckCircle2, Loader2, UserPlus, X, Search, Users } from 'lucide-react';

interface DeviceDetailsData { id: number; serialNumber: string; name: string; location: string; active: boolean; lastPingTime: string | null; }
interface AttendanceRecord { id: number; punchTime: string; punchType: string; employee: { empNo: string; firstName: string; lastName: string; companyName: string; }; }
interface Employee { id: number; empNo: string; name: string; department: string; companyName?: string; }

export default function DeviceDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [device, setDevice] = useState<DeviceDetailsData | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [mappedEmployees, setMappedEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // 🆕 Search Filters
  const [searchMapped, setSearchMapped] = useState('');
  const [searchAttendance, setSearchAttendance] = useState('');

  const [isPushModalOpen, setIsPushModalOpen] = useState(false);
  const [availableEmployees, setAvailableEmployees] = useState<Employee[]>([]);
  const [selectedEmpIds, setSelectedEmpIds] = useState<number[]>([]);
  const [pushing, setPushing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { fetchDetails(); }, [id]);

  const fetchDetails = async () => {
    setLoading(true);
    
    // 🆕 Promise.all වෙනුවට වෙන වෙනම කෝල් කරමු. එකක් ෆේල් වුනත් අනිත් ඒවා වැඩ කරයි.
    try {
      const deviceRes = await axiosClient.get(`/devices/${id}`);
      setDevice(deviceRes.data);
    } catch (err) {
      console.error("Failed to load device info:", err);
      setDevice(null);
    }

    try {
      const attRes = await axiosClient.get(`/devices/${id}/attendance`);
      setAttendance(attRes.data);
    } catch (err) {
      console.error("Failed to load attendance:", err);
      setAttendance([]);
    }

    try {
      const mappedRes = await axiosClient.get(`/devices/${id}/mapped-employees`);
      setMappedEmployees(mappedRes.data);
    } catch (err) {
      console.error("Failed to load mapped employees:", err);
      setMappedEmployees([]);
    }

    setLoading(false);
  };

  const loadAvailableEmployees = async () => {
    try {
      const res = await axiosClient.get(`/devices/available-employees?deviceId=${id}`);
      setAvailableEmployees(res.data);
      setIsPushModalOpen(true);
      setSelectedEmpIds([]);
      setSearchQuery('');
    } catch (err) {
      alert('Failed to load employees.');
    }
  };

  const toggleEmployeeSelection = (empId: number) => {
    setSelectedEmpIds(prev => prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId]);
  };

  const handlePushEmployees = async () => {
    if (selectedEmpIds.length === 0) return alert('Please select at least one employee.');
    setPushing(true);
    try {
      const res = await axiosClient.post(`/devices/${id}/push-employees`, selectedEmpIds);
      alert(res.data);
      setIsPushModalOpen(false);
      fetchDetails();
    } catch (err: any) {
      alert(err.response?.data?.message || err.response?.data || 'Push failed');
    } finally {
      setPushing(false);
    }
  };

  // 🆕 Filter Logic
  const filteredEmployees = availableEmployees.filter(e =>
    e.name.toLowerCase().includes(searchQuery.toLowerCase()) || e.empNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredMapped = mappedEmployees.filter(e =>
    e.name.toLowerCase().includes(searchMapped.toLowerCase()) || e.empNo.toLowerCase().includes(searchMapped.toLowerCase())
  );

  const filteredAttendance = attendance.filter(a =>
    a.employee.firstName.toLowerCase().includes(searchAttendance.toLowerCase()) ||
    a.employee.lastName.toLowerCase().includes(searchAttendance.toLowerCase()) ||
    a.employee.empNo.toLowerCase().includes(searchAttendance.toLowerCase())
  );

  if (loading) {
    return <div className="flex flex-col items-center justify-center h-[60vh]"><Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mb-4" /><p className="text-slate-500 font-bold">Loading Device Details...</p></div>;
  }

  if (!device) {
    return <div className="text-center p-20"><h2 className="text-xl font-bold text-slate-800">Device Not Found</h2><button onClick={() => navigate('/devices')} className="text-[#005b9f] mt-4 hover:underline">Go Back</button></div>;
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/devices')} className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm"><ArrowLeft className="h-5 w-5 text-slate-700" /></button>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-2"><MonitorSmartphone className="h-6 w-6 text-[#005b9f]" /> {device.name}</h1>
            <p className="text-sm font-semibold text-slate-500">Serial: {device.serialNumber} • Location: {device.location}</p>
          </div>
        </div>
        <button onClick={loadAvailableEmployees} className="flex items-center gap-2 bg-[#005b9f] text-white px-5 py-2.5 rounded-lg hover:bg-[#004a82] text-sm font-semibold shadow-sm transition-colors"><UserPlus className="h-4 w-4" /> Push Employees</button>
      </div>

      {/* 🆕 Mapped Employees List with Search */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="font-bold text-slate-800 flex items-center gap-2"><Users className="h-5 w-5 text-[#005b9f]" /> Synced Employees</h2>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input type="text" placeholder="Search synced employees..." value={searchMapped} onChange={(e) => setSearchMapped(e.target.value)} className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#005b9f] outline-none text-sm" />
            </div>
            <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full whitespace-nowrap">{filteredMapped.length} Synced</span>
          </div>
        </div>
        {filteredMapped.length === 0 ? (
          <div className="p-10 text-center text-slate-500 italic">No synced employees found.</div>
        ) : (
          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-200 sticky top-0">
                <tr><th className="px-6 py-3">Employee</th><th className="px-6 py-3">Emp No</th><th className="px-6 py-3">Department</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMapped.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-bold text-slate-700">{emp.name}</td>
                    <td className="px-6 py-3 font-mono text-slate-600">{emp.empNo}</td>
                    <td className="px-6 py-3 text-slate-500">{emp.department}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Attendance List with Search */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="font-bold text-slate-800 flex items-center gap-2"><Clock className="h-5 w-5 text-[#f97316]" /> Recent Punches</h2>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input type="text" placeholder="Search punches..." value={searchAttendance} onChange={(e) => setSearchAttendance(e.target.value)} className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#005b9f] outline-none text-sm" />
            </div>
            <span className="text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-full whitespace-nowrap">{filteredAttendance.length} Records</span>
          </div>
        </div>
        {filteredAttendance.length === 0 ? (
          <div className="p-16 text-center"><Clock className="h-12 w-12 text-slate-300 mx-auto mb-3" /><h3 className="text-lg font-bold text-slate-700">No Attendance Records</h3><p className="text-sm text-slate-500">No employees have punched in on this device yet.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr><th className="px-6 py-4">Employee</th><th className="px-6 py-4">Emp No</th><th className="px-6 py-4">Company</th><th className="px-6 py-4">Date & Time</th><th className="px-6 py-4">Type</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAttendance.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4"><div className="flex items-center gap-3"><div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700"><User className="h-4 w-4" /></div><span className="font-bold text-slate-800">{record.employee.firstName} {record.employee.lastName}</span></div></td>
                    <td className="px-6 py-4 font-mono font-semibold text-slate-600">{record.employee.empNo}</td>
                    <td className="px-6 py-4 text-slate-500 font-medium">{record.employee.companyName}</td>
                    <td className="px-6 py-4 font-semibold text-slate-700">{new Date(record.punchTime).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="px-6 py-4"><span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide ${record.punchType === 'IN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}><CheckCircle2 className="h-3.5 w-3.5" />{record.punchType}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PUSH EMPLOYEES MODAL */}
      {isPushModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><UserPlus className="h-5 w-5 text-[#005b9f]" /> Push Employees to Device</h2>
              <button onClick={() => setIsPushModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-4 border-b border-slate-100 bg-white">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                <input type="text" placeholder="Search by name or Emp No..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#005b9f] outline-none text-sm" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredEmployees.length === 0 ? <p className="text-center text-slate-500 py-6">No available employees found.</p> : (
                filteredEmployees.map(emp => (
                  <label key={emp.id} className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input type="checkbox" checked={selectedEmpIds.includes(emp.id)} onChange={() => toggleEmployeeSelection(emp.id)} className="w-5 h-5 text-[#005b9f] rounded border-slate-300 focus:ring-[#005b9f]" />
                    <div className="flex flex-col"><span className="font-bold text-slate-800">{emp.name}</span><span className="text-xs text-slate-500 font-mono">{emp.empNo} • {emp.department}</span></div>
                  </label>
                ))
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
              <span className="text-sm font-bold text-slate-600">{selectedEmpIds.length} Employees Selected</span>
              <div className="flex gap-2">
                <button onClick={() => setIsPushModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors">Cancel</button>
                <button onClick={handlePushEmployees} disabled={pushing || selectedEmpIds.length === 0} className="px-5 py-2 text-sm font-bold bg-[#005b9f] text-white rounded-lg hover:bg-[#004a82] disabled:opacity-50 transition-colors flex items-center gap-2 shadow-sm">{pushing ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}{pushing ? 'Pushing...' : 'Push to Device'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}