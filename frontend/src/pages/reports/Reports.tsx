import { useState, useEffect, useRef } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Users, Clock, Calendar, DollarSign, Box, Shield, FileSpreadsheet,
  Download, RefreshCw, ChevronDown, Search, X, Eye, Car, MapPin
} from 'lucide-react';

const REPORT_CATEGORIES = [
  { id: 'HR', name: 'HR Reports', icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  { id: 'ATTENDANCE', name: 'Attendance Reports', icon: Clock, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { id: 'LEAVE', name: 'Leave Reports', icon: Calendar, color: 'text-amber-600', bg: 'bg-amber-50' },
  { id: 'PAYROLL', name: 'Payroll Reports', icon: DollarSign, color: 'text-blue-600', bg: 'bg-blue-50' },
  { id: 'ASSET', name: 'Asset Reports', icon: Box, color: 'text-purple-600', bg: 'bg-purple-50' },
  { id: 'AUDIT', name: 'Audit Reports', icon: Shield, color: 'text-rose-600', bg: 'bg-rose-50' },
  { id: 'FLEET', name: 'Fleet Reports', icon: Car, color: 'text-cyan-600', bg: 'bg-cyan-50' },
];

const REPORTS_MAP: Record<string, string[]> = {
  HR: ['Staff Profile', 'Staff Demographics', 'Staff Skills', 'Birthday List', 'Contract Expiry', 'Staff Bank Information'],
  ATTENDANCE: ['Late Report', 'Attendance Register', 'Daily Absent Report', 'OT Claimed vs Approved'],
  LEAVE: ['Leave Balance Summary', 'Leave Taken Report', 'No Pay Report'],
  PAYROLL: ['Monthly Payroll Summary', 'Bank Transfer Report'],
  ASSET: ['Employee Asset Allocation', 'Asset Inventory'],
  AUDIT: ['System Audit Logs', 'Login History'],
  FLEET: ['Fuel Allowance Report', 'Trip Details']
};

interface Company { id: number; name: string; }
interface Branch { id: number; name: string; companyId: number; }
interface Department { id: number; name: string; companyId: number; }
interface Employee { id: number; firstName: string; lastName: string; empNo: string; companyId: number; branchId: number | null; departmentId: number | null; }

const labelClass = "block text-xs font-semibold text-slate-600 uppercase mb-1.5";
const selectClass = "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

export default function Reports() {
  const [activeCategory, setActiveCategory] = useState<string>('HR');
  const [selectedReport, setSelectedReport] = useState<string>('');

  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [companyId, setCompanyId] = useState<string>('');
  const [branchId, setBranchId] = useState<string>('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([]);
  const [empSearch, setEmpSearch] = useState<string>('');

  const [fromDate, setFromDate] = useState<string>(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [toDate, setToDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const [generating, setGenerating] = useState(false);
  
  const [previewData, setPreviewData] = useState<any[] | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // 🆕 Map Modal State
  const [mapTrip, setMapTrip] = useState<any | null>(null);

  const [isEmpDropdownOpen, setIsEmpDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsEmpDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    Promise.all([
      axiosClient.get('/organization/companies'),
      axiosClient.get('/organization/branches'),
      axiosClient.get('/organization/departments'),
      axiosClient.get('/employees')
    ]).then(([cRes, bRes, dRes, eRes]) => {
      setCompanies(cRes.data.filter((c: any) => !c.deleted));
      setBranches(bRes.data.filter((b: any) => !b.deleted));
      setDepartments(dRes.data.filter((d: any) => !d.deleted));
      setEmployees(eRes.data.filter((e: any) => !e.deleted));
    }).catch(console.error);
  }, []);

  const filteredBranches = branches.filter(b => !companyId || b.companyId === Number(companyId));
  const filteredDepartments = departments.filter(d => !companyId || d.companyId === Number(companyId));
  
  const finalFilteredEmployees = employees.filter(e => {
    if (companyId && e.companyId !== Number(companyId)) return false;
    if (branchId && e.branchId !== Number(branchId)) return false;
    if (departmentId && e.departmentId !== Number(departmentId)) return false;
    const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
    const empNo = e.empNo.toLowerCase();
    const searchLower = empSearch.toLowerCase();
    if (empSearch && !fullName.includes(searchLower) && !empNo.includes(searchLower)) return false;
    return true;
  });

  const toggleEmployee = (id: number) => {
    if (selectedEmployeeIds.includes(id)) setSelectedEmployeeIds(selectedEmployeeIds.filter(empId => empId !== id));
    else setSelectedEmployeeIds([...selectedEmployeeIds, id]);
  };

  const selectAllEmployees = () => {
    const visibleIds = finalFilteredEmployees.map(e => e.id);
    const allVisibleSelected = visibleIds.every(id => selectedEmployeeIds.includes(id));
    if (allVisibleSelected) setSelectedEmployeeIds(selectedEmployeeIds.filter(id => !visibleIds.includes(id)));
    else setSelectedEmployeeIds(Array.from(new Set([...selectedEmployeeIds, ...visibleIds])));
  };

  const handlePreview = async () => {
    if (!selectedReport) return alert('Please select a report type first.');
    setLoadingPreview(true);
    setIsPreviewModalOpen(true);
    setPreviewData(null); 
    try {
      const response = await axiosClient.get('/reports/preview', {
        params: {
          reportType: selectedReport, category: activeCategory, fromDate, toDate,
          companyId: companyId || null, branchId: branchId || null, departmentId: departmentId || null,
          employeeIds: selectedEmployeeIds.length > 0 ? selectedEmployeeIds.join(',') : null
        }
      });
      setPreviewData(response.data);
    } catch (err) {
      alert('Failed to load preview data.');
      setIsPreviewModalOpen(false);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const response = await axiosClient.get('/reports/generate', {
        params: {
          reportType: selectedReport, category: activeCategory, fromDate, toDate,
          companyId: companyId || null, branchId: branchId || null, departmentId: departmentId || null,
          employeeIds: selectedEmployeeIds.length > 0 ? selectedEmployeeIds.join(',') : null
        },
        responseType: 'blob' 
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${selectedReport.replace(/\s+/g, '_')}_Report.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><FileSpreadsheet className="h-6 w-6" /></div>
          System Reports
        </h1>
        <p className="text-gray-500 text-sm mt-2 ml-11">Generate and download comprehensive reports.</p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4">Report Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {REPORT_CATEGORIES.map(cat => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => { setActiveCategory(cat.id); setSelectedReport(''); }}
                className={`flex flex-col items-center justify-center p-4 rounded-xl border transition-all duration-200 gap-3 ${
                  isActive ? 'border-indigo-600 bg-indigo-50/50 shadow-md ring-1 ring-indigo-500' : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                }`}
              >
                <div className={`p-3 rounded-full ${isActive ? cat.bg : 'bg-slate-100'}`}>
                  <Icon className={`h-6 w-6 ${isActive ? cat.color : 'text-slate-400'}`} />
                </div>
                <span className={`text-sm font-semibold text-center ${isActive ? 'text-indigo-800' : 'text-slate-600'}`}>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-sm font-bold text-slate-800 mb-4">Available Reports</h2>
        <div className="flex flex-wrap gap-3">
          {REPORTS_MAP[activeCategory]?.map(reportName => (
            <button
              key={reportName}
              onClick={() => setSelectedReport(reportName)}
              className={`px-4 py-2.5 rounded-lg border text-sm font-medium transition-all duration-200 ${
                selectedReport === reportName ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {reportName}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2"><Calendar className="h-4 w-4 text-indigo-600" /> Report Parameters</h2>
        
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={labelClass}>Company</label>
              <select value={companyId} onChange={e => { setCompanyId(e.target.value); setBranchId(''); setDepartmentId(''); setSelectedEmployeeIds([]); }} className={selectClass}>
                <option value="">All Companies</option>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Branch</label>
              <select value={branchId} onChange={e => { setBranchId(e.target.value); setSelectedEmployeeIds([]); }} className={selectClass}>
                <option value="">All Branches</option>
                {filteredBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Department</label>
              <select value={departmentId} onChange={e => { setDepartmentId(e.target.value); setSelectedEmployeeIds([]); }} className={selectClass}>
                <option value="">All Departments</option>
                {filteredDepartments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            
            <div className="relative" ref={dropdownRef}>
              <label className={labelClass}>Employees (Select multiple)</label>
              <div onClick={() => setIsEmpDropdownOpen(!isEmpDropdownOpen)} className={`${selectClass} cursor-pointer flex items-center justify-between min-h-[42px] flex-wrap gap-1`}>
                {selectedEmployeeIds.length === 0 ? <span className="text-slate-400">All Employees</span> : <span className="text-indigo-700 bg-indigo-50 font-semibold px-2 py-0.5 rounded border border-indigo-200 text-xs">{selectedEmployeeIds.length} Selected</span>}
                <ChevronDown className="h-4 w-4 text-slate-400 ml-2" />
              </div>

              {isEmpDropdownOpen && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-xl max-h-72 overflow-hidden flex flex-col">
                  <div className="p-2 border-b border-slate-100 bg-slate-50 space-y-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                      <input type="text" placeholder="Search employee..." value={empSearch} onChange={(e) => setEmpSearch(e.target.value)} onClick={(e) => e.stopPropagation()} className="w-full pl-8 pr-2 py-1.5 text-xs border border-slate-200 rounded-md focus:ring-1 focus:ring-indigo-500 focus:outline-none" />
                    </div>
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Found: {finalFilteredEmployees.length}</span>
                      <button type="button" onClick={selectAllEmployees} className="text-xs text-indigo-600 hover:underline font-semibold">
                        {finalFilteredEmployees.length > 0 && finalFilteredEmployees.every(e => selectedEmployeeIds.includes(e.id)) ? 'Deselect Visible' : 'Select Visible'}
                      </button>
                    </div>
                  </div>
                  <div className="overflow-y-auto flex-1 p-1">
                    {finalFilteredEmployees.length === 0 ? <p className="p-4 text-xs text-center text-slate-500 italic">No employees found.</p> : finalFilteredEmployees.map(emp => (
                      <label key={emp.id} className="flex items-center gap-3 px-2 py-2 hover:bg-slate-50 cursor-pointer rounded-md transition-colors">
                        <input type="checkbox" checked={selectedEmployeeIds.includes(emp.id)} onChange={() => toggleEmployee(emp.id)} className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" />
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-slate-800">{emp.firstName} {emp.lastName}</span>
                          <span className="text-[10px] text-slate-500 font-mono">{emp.empNo}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl border-t border-slate-100 pt-4">
            <div>
              <label className={labelClass}>From Date</label>
              <input type="date" required value={fromDate} onChange={e => setFromDate(e.target.value)} className={selectClass} />
            </div>
            <div>
              <label className={labelClass}>To Date</label>
              <input type="date" required value={toDate} onChange={e => setToDate(e.target.value)} className={selectClass} />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => { setSelectedReport(''); setCompanyId(''); setBranchId(''); setDepartmentId(''); setSelectedEmployeeIds([]); setEmpSearch(''); }} className="px-5 py-2.5 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-2">
              <RefreshCw className="h-4 w-4" /> Clear
            </button>
            
            <button type="button" onClick={handlePreview} disabled={!selectedReport} className="px-6 py-2.5 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2">
              <Eye className="h-4 w-4" /> Preview
            </button>

            <button type="button" onClick={handleGenerate} disabled={!selectedReport || generating} className="px-6 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-all shadow-sm flex items-center gap-2">
              {generating ? <><RefreshCw className="h-4 w-4 animate-spin" /> Downloading...</> : <><Download className="h-4 w-4" /> Download Excel</>}
            </button>
          </div>
        </div>
      </div>

      {/* PREVIEW MODAL */}
      {isPreviewModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-indigo-600" /> Report Preview
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{selectedReport}</p>
              </div>
              <button onClick={() => setIsPreviewModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-6 bg-slate-50/50">
              {loadingPreview ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                  <RefreshCw className="h-8 w-8 animate-spin mb-3" />
                  <p>Loading preview data...</p>
                </div>
              ) : !previewData || previewData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-500 bg-white rounded-xl border border-slate-200">
                  <Search className="h-10 w-10 text-slate-300 mb-2" />
                  <p className="font-semibold">No Data Found</p>
                  <p className="text-sm">Try changing the filters.</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm w-full">
                  <table className="w-full text-sm text-left whitespace-nowrap">
                    <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 uppercase tracking-wider text-xs">
                      <tr>
                        {Object.keys(previewData[0]).map(key => {
                          // 🆕 Lat/Lng columns හංගමු
                          if (key.includes('Lat') || key.includes('Lng')) return null;
                          return <th key={key} className="px-4 py-3 font-semibold whitespace-nowrap">{key}</th>;
                        })}
                        {selectedReport === 'Trip Details' && <th className="px-4 py-3 font-semibold whitespace-nowrap">Location</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewData.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          {Object.entries(row).map(([key, val]: any, i) => {
                            if (key.includes('Lat') || key.includes('Lng')) return null;
                            return <td key={i} className="px-4 py-3 text-slate-700 whitespace-nowrap">{val}</td>;
                          })}
                          {selectedReport === 'Trip Details' && (
                            <td className="px-4 py-3">
                              <button 
                                onClick={() => setMapTrip(row)} 
                                className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-semibold text-xs bg-indigo-50 px-2 py-1 rounded"
                              >
                                <MapPin className="h-3.5 w-3.5" /> View Map
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-white flex justify-between items-center shrink-0">
              <p className="text-sm text-slate-500">Showing {previewData?.length || 0} records</p>
              <div className="flex gap-2">
                <button onClick={() => setIsPreviewModalOpen(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Close</button>
                <button onClick={handleGenerate} disabled={generating || !previewData?.length} className="px-5 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2">
                  {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download Excel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🆕 MAP MODAL (FleetManagement.tsx එකේ විදිහටම) */}
      {mapTrip && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Trip Route Map</h3>
                <p className="text-sm text-slate-500">{mapTrip['Employee Name']} • {mapTrip['Vehicle No']}</p>
              </div>
              <button onClick={() => setMapTrip(null)} className="p-2 hover:bg-slate-200 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="w-full h-[500px]">
              <iframe 
                width="100%" 
                height="100%" 
                style={{ border: 0 }} 
                src={
                  mapTrip['End Lat'] && mapTrip['End Lng'] 
                    ? `https://maps.google.com/maps?saddr=${mapTrip['Start Lat']},${mapTrip['Start Lng']}&daddr=${mapTrip['End Lat']},${mapTrip['End Lng']}&output=embed` 
                    : `https://maps.google.com/maps?q=${mapTrip['Start Lat']},${mapTrip['Start Lng']}&z=15&output=embed`
                }
              ></iframe>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}