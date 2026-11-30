import { useEffect, useState, Fragment } from 'react';
import axiosClient from '../../api/axiosClient';
import { 
  ChevronDown, ChevronRight, Clock, Search, Filter, 
  MapPin, X, Users, Loader2, CalendarDays, AlertCircle 
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

interface Punch { id: number; punchTime: string; punchType: string; status: string; distanceFromBranch: number | null | undefined; reason: string; branchName: string; latitude: number | null; longitude: number | null; }
interface AttendanceRecord { employeeId: number; employeeName: string; empNo: string; epfNo: string; companyName: string; departmentName: string; branchName: string; date: string; firstIn: string | null; lastOut: string | null; totalHours: string; lateMinutes: number; overtimeMinutes: number; status: string; punches: Punch[]; }
interface Company { id: number; name: string; }
interface Branch { id: number; name: string; companyId: number; }
interface Department { id: number; name: string; companyId: number; }

const labelClass = "block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";
const inputClass = "w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 focus:border-[#005b9f] focus:ring-1 focus:ring-[#005b9f] outline-none transition-all";

export default function SupervisorAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filterCompany, setFilterCompany] = useState('');
  const [filterBranch, setFilterBranch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [mapModalData, setMapModalData] = useState<{ lat: number, lng: number, name: string, time: string } | null>(null);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [compRes, branchRes, deptRes] = await Promise.all([
        axiosClient.get('/organization/companies'),
        axiosClient.get('/organization/branches'),
        axiosClient.get('/organization/departments')
      ]);
      setCompanies(compRes.data.filter((c: any) => !c.deleted));
      setBranches(branchRes.data.filter((b: any) => !b.deleted));
      setDepartments(deptRes.data.filter((d: any) => !d.deleted));
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const loadReport = async () => {
    setLoading(true);
    try {
      const params: any = {
        companyId: filterCompany ? Number(filterCompany) : null,
        branchId: filterBranch ? Number(filterBranch) : null,
        departmentId: filterDept ? Number(filterDept) : null,
        epfNo: searchQuery.trim() || null,
        startDate: startDate || null,
        endDate: endDate || null
      };

      const res = await axiosClient.get('/attendance/supervisor', { params });
      setRecords(res.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchAllData(); }, []);

  // Debounce Search & Auto Load
  useEffect(() => {
    const timer = setTimeout(() => {
      loadReport();
    }, 500);
    return () => clearTimeout(timer);
  }, [filterCompany, filterBranch, filterDept, searchQuery, startDate, endDate]);

  const toggleRow = (empId: number, date: string) => {
    const key = `${empId}_${date}`;
    setExpandedRow(expandedRow === key ? null : key);
  };

  const formatTime = (dateTimeStr: string | null) => {
    if (!dateTimeStr) return '-';
    return new Date(dateTimeStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const filteredBranches = branches.filter(b => !filterCompany || b.companyId === Number(filterCompany));
  const filteredDepartments = departments.filter(d => !filterCompany || d.companyId === Number(filterCompany));

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* 🆕 Professional Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <Users className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Team Attendance</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">View attendance records of your subordinates</p>
          </div>
        </div>
      </div>

      {/* 🆕 Filters Card */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-2 mb-4 text-sm font-bold text-slate-700 border-b border-slate-100 pb-3">
          <Filter className="h-4 w-4 text-[#005b9f]" /> Filter Records
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div>
            <label className={labelClass}>Company</label>
            <select value={filterCompany} onChange={e => { setFilterCompany(e.target.value); setFilterBranch(''); setFilterDept(''); }} className={inputClass}>
              <option value="">All Companies</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Branch</label>
            <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)} className={inputClass}>
              <option value="">All Branches</option>
              {filteredBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Department</label>
            <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className={inputClass}>
              <option value="">All Departments</option>
              {filteredDepartments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input 
                type="text" 
                value={searchQuery} 
                onChange={e => setSearchQuery(e.target.value)} 
                placeholder="Name / Emp No / EPF" 
                className={`${inputClass} pl-9`} 
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Start Date</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>End Date</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass} />
          </div>
        </div>
      </div>

      {/* 🆕 Data Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="w-12 px-4 py-4"></th>
                <th className="px-4 py-4">Employee</th>
                <th className="px-4 py-4">Department</th>
                <th className="px-4 py-4">Branch</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4">First IN / Last OUT</th>
                <th className="px-4 py-4">Total Hours</th>
                <th className="px-4 py-4">Late</th>
                <th className="px-4 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-16 text-center">
                    <Loader2 className="h-10 w-10 text-[#005b9f] animate-spin mx-auto mb-4" />
                    <p className="text-slate-500 font-medium">Loading records...</p>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-16 text-center">
                    <CalendarDays className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-bold text-slate-800 mb-1">No Records Found</h3>
                    <p className="text-slate-500">No team attendance records match your filters.</p>
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const rowKey = `${r.employeeId}_${r.date}`;
                  const isExpanded = expandedRow === rowKey;

                  return (
                    <Fragment key={rowKey}>
                      <tr className={`hover:bg-slate-50 transition-colors ${isExpanded ? 'bg-slate-50' : ''}`}>
                        <td className="px-4 py-4">
                          <button 
                            onClick={() => toggleRow(r.employeeId, r.date)} 
                            className={`p-1.5 rounded-lg transition-colors ${isExpanded ? 'bg-[#005b9f] text-white shadow-md' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                          >
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-bold text-slate-800">{r.employeeName}</div>
                          <div className="text-[11px] font-medium text-[#005b9f] mt-0.5">{r.empNo} <span className="text-slate-400 mx-1">|</span> EPF: {r.epfNo || '-'}</div>
                        </td>
                        <td className="px-4 py-4 text-slate-600 font-medium">{r.departmentName}</td>
                        <td className="px-4 py-4 text-slate-600 font-medium">{r.branchName}</td>
                        <td className="px-4 py-4 text-slate-700 font-semibold">
                          {new Date(r.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-emerald-600 font-semibold text-xs flex items-center gap-1"><Clock className="h-3 w-3"/> {formatTime(r.firstIn)}</span>
                            <span className="text-orange-500 font-semibold text-xs flex items-center gap-1"><Clock className="h-3 w-3"/> {formatTime(r.lastOut)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 font-bold text-[#005b9f]">{r.totalHours}</td>
                        <td className="px-4 py-4">
                          {r.lateMinutes > 0 ? (
                            <span className="text-rose-600 font-bold bg-rose-50 border border-rose-100 px-2 py-1 rounded-md text-xs inline-flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" /> {r.lateMinutes}m
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">-</span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] uppercase tracking-wide font-bold border ${
                            r.status === 'Present' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60' : 
                            r.status === 'Absent' ? 'bg-rose-50 text-rose-700 border-rose-200/60' :
                            'bg-amber-50 text-amber-700 border-amber-200/60'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                      </tr>
                      
                      {/* 🆕 Expanded Punches Section */}
                      {isExpanded && (
                        <tr className="bg-slate-50/50 border-b border-slate-200">
                          <td colSpan={9} className="px-10 py-5">
                            <div className="animate-in slide-in-from-top-2 duration-200">
                              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <Clock className="h-4 w-4 text-[#005b9f]" /> Detailed Punches
                              </h4>
                              <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm max-w-4xl">
                                <table className="w-full text-sm text-left">
                                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                                    <tr>
                                      <th className="px-4 py-2.5 font-bold">Time</th>
                                      <th className="px-4 py-2.5 font-bold">Type</th>
                                      <th className="px-4 py-2.5 font-bold">Status</th>
                                      <th className="px-4 py-2.5 font-bold">Distance / Location</th>
                                      <th className="px-4 py-2.5 font-bold">Reason</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {r.punches.map(p => {
                                      const isOutOfFence = p.status === 'OUT_OF_FENCE';
                                      const hasLocation = p.latitude && p.longitude;
                                      return (
                                        <tr key={p.id} className="hover:bg-slate-50">
                                          <td className="px-4 py-2.5 font-semibold text-slate-700">{formatTime(p.punchTime)}</td>
                                          <td className="px-4 py-2.5">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.punchType === 'IN' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                              {p.punchType}
                                            </span>
                                          </td>
                                          <td className="px-4 py-2.5">
                                            <span className={isOutOfFence ? 'text-rose-600 font-bold text-xs' : 'text-emerald-600 font-bold text-xs'}>{p.status}</span>
                                          </td>
                                          <td className="px-4 py-2.5">
                                            <div className="flex items-center gap-2">
                                              <span className={isOutOfFence ? 'text-rose-600 font-bold' : 'text-slate-600'}>
                                                {p.distanceFromBranch !== null && p.distanceFromBranch !== undefined ? `${p.distanceFromBranch.toFixed(0)}m` : '-'}
                                              </span>
                                              {hasLocation && (
                                                <button 
                                                  onClick={() => setMapModalData({ lat: Number(p.latitude), lng: Number(p.longitude), name: r.employeeName, time: formatTime(p.punchTime) })} 
                                                  className="text-[#005b9f] hover:text-[#003366] bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-1 rounded-md transition-colors flex items-center gap-1 text-xs font-bold" 
                                                  title="View on Map"
                                                >
                                                  <MapPin className="h-3 w-3" /> Map
                                                </button>
                                              )}
                                            </div>
                                          </td>
                                          <td className="px-4 py-2.5 text-slate-500 text-xs italic">{p.reason || '-'}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 🆕 Map Modal */}
      {mapModalData && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[100] backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden border border-white/20 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-rose-500" /> Punch Location
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">{mapModalData.name} <span className="mx-1">•</span> {mapModalData.time}</p>
              </div>
              <button onClick={() => setMapModalData(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="h-[450px] w-full">
              <MapContainer center={[mapModalData.lat, mapModalData.lng]} zoom={16} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={[mapModalData.lat, mapModalData.lng]}>
                  <Popup className="font-bold">{mapModalData.name} <br /> Punched at {mapModalData.time}</Popup>
                </Marker>
              </MapContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}