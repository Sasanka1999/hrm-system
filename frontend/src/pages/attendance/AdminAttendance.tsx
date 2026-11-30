import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Search, Download, ChevronLeft, ChevronRight, X, MapPin, AlertTriangle,
  Clock, FileText, CalendarX2, CalendarOff, UserX
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

interface Company { id: number; name: string; }
interface Branch { id: number; name: string; companyId: number; }
interface Department { id: number; name: string; companyId: number; }

interface DetailedPunch {
  id: number;
  punchTime: string;
  punchType: string;
  status: string;
  distanceFromBranch: number | null;
  reason: string | null;
  branchName: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface AttendanceRecord {
  employeeId: number;
  employeeName: string;
  empNo: string;
  epfNo: string;
  companyName: string;
  departmentName: string;
  branchName: string;
  date: string;
  firstIn: string | null;
  lastOut: string | null;
  totalHours: string;
  lateMinutes: number;
  overtimeMinutes: number;
  status: string;
  punches: DetailedPunch[];
}

export default function AdminAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [companyId, setCompanyId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [mapModalData, setMapModalData] = useState<{ lat: number, lng: number, name: string, time: string, type: string } | null>(null);

  useEffect(() => {
    Promise.all([
      axiosClient.get('/organization/companies'),
      axiosClient.get('/organization/branches'),
      axiosClient.get('/organization/departments')
    ]).then(([c, b, d]) => {
      setCompanies(c.data.filter((x: any) => !x.deleted));
      setBranches(b.data.filter((x: any) => !x.deleted));
      setDepartments(d.data.filter((x: any) => !x.deleted));
    }).catch(console.error);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params: any = {
        companyId: companyId ? Number(companyId) : null,
        branchId: branchId ? Number(branchId) : null,
        departmentId: departmentId ? Number(departmentId) : null,
        epfNo: searchQuery.trim() || null, 
        startDate: startDate || null,
        endDate: endDate || null
      };
      const res = await axiosClient.get('/attendance/admin', { params });
      setRecords(res.data);
      setPage(1); 
    } catch (err: any) {
      console.error(err);
      alert(`❌ ${err.response?.data?.message || err.message || 'Failed to load data'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => { fetchData(); }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, companyId, branchId, departmentId, startDate, endDate]);

  const handleExportExcel = async () => {
    try {
      const params = new URLSearchParams();
      if (companyId) params.append('companyId', companyId);
      if (branchId) params.append('branchId', branchId);
      if (departmentId) params.append('departmentId', departmentId);
      if (searchQuery) params.append('epfNo', searchQuery);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await axiosClient.get(`/attendance/admin/report/export?${params.toString()}`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Attendance_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Failed to download Excel file.');
    }
  };

  const totalPages = Math.ceil(records.length / rowsPerPage);
  const indexLast = page * rowsPerPage;
  const indexFirst = indexLast - rowsPerPage;
  const currentRecords = records.slice(indexFirst, indexLast);

  const handleClearFilters = () => {
    setCompanyId(''); setBranchId(''); setDepartmentId('');
    setSearchQuery(''); setStartDate(''); setEndDate('');
  };

  const filteredBranches = branches.filter(b => !companyId || b.companyId === Number(companyId));
  const filteredDepartments = departments.filter(d => !companyId || d.companyId === Number(companyId));

  // 🆕 Status එකට අනුව ලස්සන වර්ණ තෝරන Function එක
  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'Present': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Present (Out of Fence)': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Absent': return 'bg-rose-100 text-rose-700 border-rose-200';
      case 'Holiday': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'Weekend': return 'bg-slate-100 text-slate-600 border-slate-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
              <FileText className="h-6 w-6" />
            </div>
            Attendance Report
          </h1>
          <p className="text-gray-500 text-sm mt-2 ml-11">Filter and export detailed attendance records.</p>
        </div>
        <button onClick={handleExportExcel} className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-lg hover:bg-emerald-700 text-sm font-semibold shadow-sm transition-colors">
          <Download className="h-4 w-4" /> Export to Excel
        </button>
      </div>

      {/* Filters Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide border-b border-slate-100 pb-2">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Company</label>
            <select value={companyId} onChange={e => { setCompanyId(e.target.value); setBranchId(''); setDepartmentId(''); }} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none">
              <option value="">All Companies</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Branch</label>
            <select value={branchId} onChange={e => setBranchId(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none">
              <option value="">All Branches</option>
              {filteredBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Department</label>
            <select value={departmentId} onChange={e => setDepartmentId(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none">
              <option value="">All Departments</option>
              {filteredDepartments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input type="text" placeholder="Name / Emp No / EPF" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Start Date</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">End Date</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div className="flex items-end">
            <button onClick={handleClearFilters} className="px-4 py-2.5 text-sm text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg font-semibold flex items-center gap-2 w-full justify-center transition-colors">
              <X size={16} /> Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-4">Employee</th>
                <th className="px-6 py-4">Department</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">First IN</th>
                <th className="px-6 py-4">Last OUT</th>
                <th className="px-6 py-4">Hours</th>
                <th className="px-6 py-4">Late</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-center">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={9} className="p-8 text-center text-slate-500">Loading records...</td></tr>
              ) : currentRecords.length === 0 ? (
                <tr><td colSpan={9} className="p-8 text-center text-slate-500">No records found for the selected filters.</td></tr>
              ) : (
                currentRecords.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/80 transition-colors cursor-pointer" onClick={() => setSelectedRecord(r)}>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-800">{r.employeeName}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">{r.empNo} {r.epfNo && `• EPF: ${r.epfNo}`}</div>
                    </td>
                    <td className="px-6 py-4 font-medium">{r.departmentName}</td>
                    <td className="px-6 py-4 font-medium">{new Date(r.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td className="px-6 py-4 font-semibold text-emerald-600">
                      {r.firstIn ? new Date(r.firstIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 font-semibold text-orange-500">
                      {r.lastOut ? new Date(r.lastOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 font-medium">{r.totalHours}</td>
                    <td className="px-6 py-4">
                      <span className={r.lateMinutes > 0 ? 'text-rose-600 font-bold' : 'text-slate-400'}>
                        {r.lateMinutes > 0 ? `${r.lateMinutes} min` : '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${getStatusBadge(r.status)}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button className="text-indigo-600 hover:bg-indigo-50 p-2 rounded-lg transition" title="View Details">
                        <FileText size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center bg-slate-50 gap-4 text-sm">
          <div className="flex items-center gap-2 text-slate-600 font-medium">
            <span>Show</span>
            <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(1); }} className="border border-slate-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500 bg-white">
              {[10, 25, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
            </select>
            <span>entries (Total: {records.length})</span>
          </div>
          <div className="flex items-center gap-2">
            <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white disabled:opacity-50 hover:bg-slate-50 flex items-center gap-1 font-medium text-slate-700 transition-colors">
              <ChevronLeft size={16}/> Prev
            </button>
            <span className="font-semibold text-slate-700 px-2">Page {page} of {totalPages || 1}</span>
            <button disabled={page === totalPages || totalPages === 0} onClick={() => setPage(page + 1)} className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white disabled:opacity-50 hover:bg-slate-50 flex items-center gap-1 font-medium text-slate-700 transition-colors">
              Next <ChevronRight size={16}/>
            </button>
          </div>
        </div>
      </div>

      {/* Detailed Punches Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[100] backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
              <div>
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-indigo-600" /> Detailed Punches
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {selectedRecord.employeeName} ({selectedRecord.empNo}) • {new Date(selectedRecord.date).toLocaleDateString()}
                </p>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
              {selectedRecord.punches.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-500 bg-white rounded-xl border border-slate-200">
                  {selectedRecord.status === 'Holiday' ? <CalendarOff className="h-10 w-10 text-purple-300 mb-2" /> : 
                   selectedRecord.status === 'Weekend' ? <CalendarX2 className="h-10 w-10 text-slate-300 mb-2" /> :
                   <UserX className="h-10 w-10 text-rose-300 mb-2" />}
                  <p className="font-bold text-lg">No Punches Recorded</p>
                  <p className="text-sm mt-1">Status: <span className="font-bold">{selectedRecord.status}</span></p>
                </div>
              ) : (
                <table className="w-full text-left text-sm bg-white rounded-xl overflow-hidden border border-slate-200">
                  <thead className="bg-slate-100 text-slate-600 border-b border-slate-200 text-xs uppercase">
                    <tr>
                      <th className="p-3">Time</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Distance / Location</th>
                      <th className="p-3">Reason</th>
                      <th className="p-3 text-center">Map</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedRecord.punches.map(p => {
                      const isOutOfFence = p.status === 'OUT_OF_FENCE';
                      const hasValidLocation = p.latitude && p.longitude && p.latitude !== 0 && p.longitude !== 0;
                      const distanceVal = typeof p.distanceFromBranch === 'number' ? p.distanceFromBranch : null;
                      
                      return (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-slate-800">{new Date(p.punchTime).toLocaleTimeString()}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${p.punchType === 'IN' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-orange-100 text-orange-700 border-orange-200'}`}>
                              {p.punchType}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${!isOutOfFence ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100 flex items-center gap-1 w-max'}`}>
                              {isOutOfFence && <AlertTriangle size={12}/>}
                              {p.status}
                            </span>
                          </td>
                          <td className="p-3 text-xs">
                            <span className="font-semibold text-slate-700">{p.branchName || '-'}</span> <br/>
                            <span className="text-slate-500">
                              {distanceVal !== null 
                                ? (distanceVal === 0 && isOutOfFence ? 'Location Not Provided' : `${distanceVal.toFixed(0)} m away`) 
                                : '-'}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-slate-600 max-w-[200px] truncate" title={p.reason || ''}>
                            {p.reason || (isOutOfFence ? <span className="text-rose-500 italic">Reason missing</span> : '-')}
                          </td>
                          <td className="p-3 text-center">
                            {hasValidLocation ? (
                              <button 
                                onClick={() => setMapModalData({ 
                                  lat: Number(p.latitude), 
                                  lng: Number(p.longitude), 
                                  name: selectedRecord.employeeName, 
                                  time: new Date(p.punchTime).toLocaleTimeString(),
                                  type: p.punchType
                                })}
                                className="text-indigo-600 hover:bg-indigo-50 p-1.5 rounded-lg transition-colors"
                                title="View on Map"
                              >
                                <MapPin size={16} />
                              </button>
                            ) : (
                              <span className="text-slate-300 text-[10px] italic">No GPS</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Small Map Modal for Individual Punch */}
      {mapModalData && (
        <div className="fixed inset-0 bg-slate-900/70 flex items-center justify-center z-[110] backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-rose-500" /> Punch Location
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{mapModalData.name} • {mapModalData.type} at {mapModalData.time}</p>
              </div>
              <button onClick={() => setMapModalData(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="h-4 w-4 text-slate-500" /></button>
            </div>
            <div className="h-[350px] w-full z-0">
              <MapContainer center={[mapModalData.lat, mapModalData.lng]} zoom={16} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={[mapModalData.lat, mapModalData.lng]}>
                  <Popup>
                    <div className="text-sm font-semibold">
                      {mapModalData.type} at {mapModalData.time}
                    </div>
                  </Popup>
                </Marker>
              </MapContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}