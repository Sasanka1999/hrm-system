import { useEffect, useState, useRef } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Plus, Search, UserCheck, Trash2, X, Save, Loader2, PackageOpen, Tag, 
  Box, Users, Download, Upload, FileSpreadsheet, ChevronDown
} from 'lucide-react';

interface Company { id: number; name: string; }
interface Branch { id: number; name: string; companyId: number; }
interface Department { id: number; name: string; companyId: number; }
interface AssetCategory { id: number; name: string; description: string; fields: string | null; }
interface Employee { id: number; firstName: string; lastName: string; empNo: string; companyId: number; branchId: number | null; departmentId: number | null; }
interface Asset {
  id: number; companyId: number; companyName: string;
  categoryId: number; categoryName: string;
  assetName: string; serialNumber: string; status: string;
  totalQuantity: number; availableQuantity: number; isGroupAsset: boolean;
  details: string | null;
  purchaseDate: string | null; notes: string | null;
  currentEmployeeId: number | null; currentEmployeeName: string | null;
}

export default function AssetManagement() {
  const [activeTab, setActiveTab] = useState<'EMPLOYEE_ASSETS' | 'ALL_ASSETS' | 'CATEGORIES' | 'REPORTS'>('EMPLOYEE_ASSETS');
  
  const [assets, setAssets] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<AssetCategory[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [selectedAssetForAssign, setSelectedAssetForAssign] = useState<Asset | null>(null);
  
  // Employee Assets Tab (Single Select with Search)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [empSearch, setEmpSearch] = useState('');
  const [isEmpDropdownOpen, setIsEmpDropdownOpen] = useState(false);
  const empDropdownRef = useRef<HTMLDivElement>(null);

  const [employeeAssets, setEmployeeAssets] = useState<any[]>([]);
  const [loadingEmpAssets, setLoadingEmpAssets] = useState(false);

  const [selectedAssignment, setSelectedAssignment] = useState<any>(null);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [assetHistory, setAssetHistory] = useState<any[]>([]);
  const [historyAssetName, setHistoryAssetName] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [returnForm, setReturnForm] = useState({
    condition: 'GOOD',
    returnedDate: new Date().toISOString().split('T')[0],
    remarks: ''
  });
  const [transferForm, setTransferForm] = useState({
    employeeId: '',
    transferDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  // Reports Tab (Multi Select with Search)
  const [filterCompany, setFilterCompany] = useState('');
  const [filterBranch, setFilterBranch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSearch, setFilterSearch] = useState('');
  const [reportSelectedEmployeeIds, setReportSelectedEmployeeIds] = useState<number[]>([]);
  const [reportEmpSearch, setReportEmpSearch] = useState('');
  const [isReportEmpDropdownOpen, setIsReportEmpDropdownOpen] = useState(false);
  const reportEmpDropdownRef = useRef<HTMLDivElement>(null);

  const [saving, setSaving] = useState(false);

  // Forms
  const [assetForm, setAssetForm] = useState({ 
    companyId: '', categoryId: '', assetName: '', serialNumber: '', 
    totalQuantity: '1', isGroupAsset: false, purchaseDate: '', notes: '',
    dynamicDetails: {} as Record<string, string>
  });
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '', fields: [] as string[] });
  const [newFieldName, setNewFieldName] = useState('');
  
  const [assignForm, setAssignForm] = useState({ employeeId: '', assignedDate: new Date().toISOString().split('T')[0], quantityTaken: '1', notes: '' });
  const [assignEmpSearch, setAssignEmpSearch] = useState('');

  // Bulk Upload State
  const [bulkCompanyId, setBulkCompanyId] = useState('');
  const [bulkCategoryId, setBulkCategoryId] = useState(''); // ÃƒÂ°Ã…Â¸Ã¢â‚¬Â Ã¢â‚¬Â¢ Added
  const [bulkFile, setBulkFile] = useState<File | null>(null);

  // Handle click outside for dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (empDropdownRef.current && !empDropdownRef.current.contains(event.target as Node)) setIsEmpDropdownOpen(false);
      if (reportEmpDropdownRef.current && !reportEmpDropdownRef.current.contains(event.target as Node)) setIsReportEmpDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [aRes, eRes, cRes, bRes, dRes, catRes] = await Promise.all([
        axiosClient.get('/assets'),
        axiosClient.get('/assets/employees'),
        axiosClient.get('/organization/companies'),
        axiosClient.get('/organization/branches'),
        axiosClient.get('/organization/departments'),
        axiosClient.get('/assets/categories')
      ]);
      setAssets(aRes.data);
      setEmployees(eRes.data.filter((e: any) => !e.deleted));
      setCompanies(cRes.data.filter((c: any) => !c.deleted));
      setBranches(bRes.data.filter((b: any) => !b.deleted));
      setDepartments(dRes.data.filter((d: any) => !d.deleted));
      setCategories(catRes.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  // --- Handlers ---
  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const detailsObj: any = {};
      Object.entries(assetForm.dynamicDetails).forEach(([key, val]) => {
        if (val.trim() !== '') detailsObj[key] = val;
      });

      await axiosClient.post('/assets', {
        ...assetForm,
        companyId: Number(assetForm.companyId),
        categoryId: Number(assetForm.categoryId),
        totalQuantity: Number(assetForm.totalQuantity),
        details: Object.keys(detailsObj).length > 0 ? JSON.stringify(detailsObj) : null
      });
      setIsAssetModalOpen(false);
      resetAssetForm();
      fetchData();
    } catch (err: any) { alert(err.response?.data?.message || 'Failed'); } 
    finally { setSaving(false); }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axiosClient.post('/assets/categories', {
        name: categoryForm.name,
        description: categoryForm.description,
        fields: categoryForm.fields.length > 0 ? JSON.stringify(categoryForm.fields) : null
      });
      setIsCategoryModalOpen(false);
      setCategoryForm({ name: '', description: '', fields: [] });
      setNewFieldName('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || (typeof err.response?.data === 'string' ? err.response.data : null) || err.message || 'Assign failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleAssignAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetForAssign) return;
    setSaving(true);
    try {
      await axiosClient.post('/assets/assign', {
        assetId: selectedAssetForAssign.id,
        employeeId: Number(assignForm.employeeId),
        assignedDate: assignForm.assignedDate || new Date().toISOString().split('T')[0],
        quantityTaken: Number(assignForm.quantityTaken) || 1,
        notes: assignForm.notes
      });
      setIsAssignModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || (typeof err.response?.data === 'string' ? err.response.data : null) || err.message || 'Assign failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkFile || !bulkCompanyId || !bulkCategoryId) { alert('Please select company, category and file.'); return; }
    
    const formData = new FormData();
    formData.append('file', bulkFile);
    formData.append('companyId', bulkCompanyId);
    formData.append('categoryId', bulkCategoryId); // ÃƒÂ°Ã…Â¸Ã¢â‚¬Â Ã¢â‚¬Â¢ Added
    
    setSaving(true);
    try {
      const res = await axiosClient.post(`/assets/bulk-upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert(res.data);
      setIsBulkModalOpen(false);
      setBulkFile(null);
      fetchData();
    } catch (err: any) { alert('Bulk upload failed: ' + (err.response?.data || err.message)); } finally { setSaving(false); }
  };

  const handleDownloadTemplate = async () => {
    if (!bulkCategoryId) { alert('Please select a Category to download the template.'); return; }
    try {
      const res = await axiosClient.get(`/assets/bulk-upload/template?categoryId=${bulkCategoryId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Asset_Bulk_Upload_Template.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) { alert('Failed to download template'); }
  };

  const handleDeleteAsset = async (id: number) => {
    if (!window.confirm('Delete this asset?')) return;
    try { await axiosClient.delete(`/assets/${id}`); fetchData(); } catch (err) { alert('Failed'); }
  };

  const handleFetchEmployeeAssets = async (empId: string) => {
    setSelectedEmployeeId(empId);
    setIsEmpDropdownOpen(false);
    if (!empId) { setEmployeeAssets([]); return; }
    setLoadingEmpAssets(true);
    try {
      const res = await axiosClient.get(`/assets/employee/${empId}`);
      setEmployeeAssets(res.data);
    } catch (err) { console.error(err); } finally { setLoadingEmpAssets(false); }
  };

  const refreshSelectedEmployeeAssets = async () => {
    if (!selectedEmployeeId) return;
    const res = await axiosClient.get(`/assets/employee/${selectedEmployeeId}`);
    setEmployeeAssets(res.data);
  };

  const handleReturnAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;

    setSaving(true);
    try {
      await axiosClient.put(`/assets/return/${selectedAssignment.id}`, returnForm);
      setIsReturnModalOpen(false);
      setSelectedAssignment(null);
      await fetchData();
      await refreshSelectedEmployeeAssets();
      alert('Asset returned successfully.');
    } catch (err: any) {
      alert(err.response?.data?.message || err.response?.data || 'Return failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleTransferAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !transferForm.employeeId) return;

    setSaving(true);
    try {
      await axiosClient.put(`/assets/transfer/${selectedAssignment.id}`, {
        employeeId: Number(transferForm.employeeId),
        transferDate: transferForm.transferDate,
        notes: transferForm.notes
      });
      setIsTransferModalOpen(false);
      setSelectedAssignment(null);
      await fetchData();
      await refreshSelectedEmployeeAssets();
      alert('Asset transferred successfully.');
    } catch (err: any) {
      alert(err.response?.data?.message || err.response?.data || 'Transfer failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleViewAssetHistory = async (assetId: number, assetName: string) => {
    setHistoryAssetName(assetName);
    setIsHistoryModalOpen(true);
    setLoadingHistory(true);
    setAssetHistory([]);

    try {
      const res = await axiosClient.get(`/assets/${assetId}/history`);
      setAssetHistory(res.data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Unable to load asset history.');
      setIsHistoryModalOpen(false);
    } finally {
      setLoadingHistory(false);
    }
  };
const resetAssetForm = () => {
    setAssetForm({ 
      companyId: '', categoryId: '', assetName: '', serialNumber: '', 
      totalQuantity: '1', isGroupAsset: false, purchaseDate: '', notes: '',
      dynamicDetails: {}
    });
  };

  const selectedCategory = categories.find(c => c.id === Number(assetForm.categoryId));
  let parsedFields: string[] = [];
  try {
    if (selectedCategory?.fields) parsedFields = JSON.parse(selectedCategory.fields);
  } catch (e) { console.error("Error parsing fields"); }

  const filteredEmployees = employees.filter(e => {
    const search = empSearch.toLowerCase();
    return e.firstName.toLowerCase().includes(search) || e.lastName.toLowerCase().includes(search) || e.empNo.toLowerCase().includes(search);
  });

  const filteredReportEmployees = employees.filter(e => {
    const search = reportEmpSearch.toLowerCase();
    return e.firstName.toLowerCase().includes(search) || e.lastName.toLowerCase().includes(search) || e.empNo.toLowerCase().includes(search);
  });

  const toggleReportEmployee = (id: number) => {
    if (reportSelectedEmployeeIds.includes(id)) setReportSelectedEmployeeIds(reportSelectedEmployeeIds.filter(empId => empId !== id));
    else setReportSelectedEmployeeIds([...reportSelectedEmployeeIds, id]);
  };

  const reportFilteredAssets = assets.filter(a => {
    if (filterCompany && a.companyId !== Number(filterCompany)) return false;
    if (filterCategory && a.categoryId !== Number(filterCategory)) return false;
    if (reportSelectedEmployeeIds.length > 0) {
      if (!a.currentEmployeeId || !reportSelectedEmployeeIds.includes(a.currentEmployeeId)) return false;
    }
    if (filterBranch || filterDept) {
        const emp = employees.find(e => e.id === a.currentEmployeeId);
        if (filterBranch && emp?.branchId !== Number(filterBranch)) return false;
        if (filterDept && emp?.departmentId !== Number(filterDept)) return false;
    }
    if (filterSearch && !a.assetName.toLowerCase().includes(filterSearch.toLowerCase()) && !a.serialNumber?.toLowerCase().includes(filterSearch.toLowerCase())) return false;
    return true;
  });

  const handleExportReport = () => {
    const headers = ['Asset Name', 'Category', 'Serial No', 'Details', 'Status', 'Assigned To', 'Emp No', 'Company'];
    const rows = reportFilteredAssets.map(a => {
      const emp = employees.find(e => e.id === a.currentEmployeeId);
      return [
        a.assetName, a.categoryName, a.serialNumber || '', a.details || '', a.status, a.currentEmployeeName || 'None', emp?.empNo || '', a.companyName
      ];
    });
    const csvContent = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Assets_Report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><Box className="h-6 w-6" /></div>
            Asset Management
          </h1>
          <p className="text-gray-500 text-sm mt-2 ml-11">Manage company assets, SIMs, Uniforms, Laptops, and employee assignments.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setIsBulkModalOpen(true)} className="flex items-center gap-2 bg-white border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg hover:bg-slate-50 transition shadow-sm text-sm font-semibold">
            <Upload className="h-4 w-4" /> Bulk Upload
          </button>
          <button onClick={() => setIsCategoryModalOpen(true)} className="flex items-center gap-2 bg-white border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg hover:bg-slate-50 transition shadow-sm text-sm font-semibold">
            <Tag className="h-4 w-4" /> New Category
          </button>
          <button onClick={() => setIsAssetModalOpen(true)} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-lg hover:bg-indigo-700 transition shadow-sm text-sm font-semibold">
            <Plus className="h-4 w-4" /> Add Asset
          </button>
        </div>
      </div>

      <div className="flex overflow-x-auto bg-white border border-slate-200 rounded-xl shadow-sm">
        <button onClick={() => setActiveTab('EMPLOYEE_ASSETS')} className={`flex-1 min-w-[150px] py-3 text-sm font-semibold border-b-2 flex items-center justify-center gap-2 ${activeTab === 'EMPLOYEE_ASSETS' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' : 'border-transparent text-slate-500'}`}>
          <Users className="h-4 w-4" /> Employee Assets
        </button>
        <button onClick={() => setActiveTab('ALL_ASSETS')} className={`flex-1 min-w-[150px] py-3 text-sm font-semibold border-b-2 flex items-center justify-center gap-2 ${activeTab === 'ALL_ASSETS' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' : 'border-transparent text-slate-500'}`}>
          <Box className="h-4 w-4" /> All Assets
        </button>
        <button onClick={() => setActiveTab('REPORTS')} className={`flex-1 min-w-[150px] py-3 text-sm font-semibold border-b-2 flex items-center justify-center gap-2 ${activeTab === 'REPORTS' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' : 'border-transparent text-slate-500'}`}>
          <FileSpreadsheet className="h-4 w-4" /> Reports & Export
        </button>
        <button onClick={() => setActiveTab('CATEGORIES')} className={`flex-1 min-w-[150px] py-3 text-sm font-semibold border-b-2 flex items-center justify-center gap-2 ${activeTab === 'CATEGORIES' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' : 'border-transparent text-slate-500'}`}>
          <Tag className="h-4 w-4" /> Categories
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-visible">
        {activeTab === 'EMPLOYEE_ASSETS' && (
          <div className="p-6">
            <div className="max-w-md mb-6 relative" ref={empDropdownRef}>
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-2">Select Employee to View Assets</label>
              <div onClick={() => setIsEmpDropdownOpen(!isEmpDropdownOpen)} className="w-full border rounded-lg p-2.5 text-sm bg-white cursor-pointer flex items-center justify-between">
                <span className={selectedEmployeeId ? 'text-slate-800' : 'text-slate-400'}>
                  {selectedEmployeeId ? `${employees.find(e => e.id.toString() === selectedEmployeeId)?.firstName} ${employees.find(e => e.id.toString() === selectedEmployeeId)?.lastName}` : '-- Search & Choose Employee --'}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </div>

              {isEmpDropdownOpen && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-60 overflow-hidden flex flex-col">
                  <div className="p-2 border-b bg-slate-50">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                      <input type="text" placeholder="Search by name or Emp No..." value={empSearch} onChange={(e) => setEmpSearch(e.target.value)} onClick={(e) => e.stopPropagation()} className="w-full pl-8 pr-2 py-1.5 text-xs border rounded-md focus:ring-1 focus:ring-indigo-500 outline-none" />
                    </div>
                  </div>
                  <div className="overflow-y-auto flex-1 p-1">
                    {filteredEmployees.length === 0 ? <p className="p-3 text-xs text-center text-slate-500">No employee found.</p> : filteredEmployees.map(emp => (
                      <div key={emp.id} onClick={() => handleFetchEmployeeAssets(emp.id.toString())} className="px-3 py-2 hover:bg-indigo-50 cursor-pointer rounded-md flex flex-col">
                        <span className="text-sm font-semibold text-slate-800">{emp.firstName} {emp.lastName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{emp.empNo}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {loadingEmpAssets ? (
              <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-indigo-500" /></div>
            ) : selectedEmployeeId && employeeAssets.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-12 text-center">
                <PackageOpen className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 font-medium">No assets assigned to this employee yet.</p>
              </div>
            ) : employeeAssets.length > 0 ? (
              <div className="space-y-4">
                <h3 className="font-bold text-lg text-slate-800 mb-4">Assets held by {employees.find(e => e.id.toString() === selectedEmployeeId)?.firstName}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {employeeAssets.map(ea => (
                    <div key={ea.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                      <div className={`absolute top-0 left-0 w-1 h-full ${ea.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">{ea.quantityTaken} Qty</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${ea.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{ea.status}</span>
                      </div>
                      <h4 className="font-bold text-slate-800 text-lg">{ea.assetName}</h4>
                      <p className="text-xs text-slate-500 font-mono mt-1">{ea.serialNumber || 'No Serial'}</p>
                      {ea.details && <p className="text-[10px] text-indigo-600 mt-1">{ea.details}</p>}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                        <span className="text-slate-500">Assigned: <strong className="text-slate-700">{new Date(ea.assignedDate).toLocaleDateString()}</strong></span>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => handleViewAssetHistory(ea.assetId, ea.assetName)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200">History</button>
                          {ea.status === 'ACTIVE' && (
                            <>
                              <button type="button" onClick={() => { setSelectedAssignment(ea); setReturnForm({ condition: 'GOOD', returnedDate: new Date().toISOString().split('T')[0], remarks: '' }); setIsReturnModalOpen(true); }} className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100">Return</button>
                              <button type="button" onClick={() => { setSelectedAssignment(ea); setTransferForm({ employeeId: '', transferDate: new Date().toISOString().split('T')[0], notes: '' }); setIsTransferModalOpen(true); }} className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100">Transfer</button>
                            </>
                          )}
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}

        {activeTab === 'ALL_ASSETS' && (
          <>
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <div className="relative max-w-md w-full">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input type="text" placeholder="Search assets..." value={filterSearch} onChange={e => setFilterSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
            </div>
            {loading ? (
              <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>
            ) : reportFilteredAssets.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No assets found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Asset Details</th>
                      <th className="px-6 py-4 font-semibold">Category</th>
                      <th className="px-6 py-4 font-semibold text-center">Stock</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 font-semibold">Assigned To</th>
                      <th className="px-6 py-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportFilteredAssets.map(asset => {
                      const assignedEmp = employees.find(e => e.id === asset.currentEmployeeId);
                      return (
                        <tr key={asset.id} className="hover:bg-slate-50/50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800">{asset.assetName}</span>
                              {asset.isGroupAsset && <span className="bg-purple-100 text-purple-700 text-[9px] font-bold px-1.5 py-0.5 rounded border border-purple-200">GROUP</span>}
                            </div>
                            <div className="text-xs text-slate-500 font-mono mt-0.5">{asset.serialNumber || 'No Serial'}</div>
                            {asset.details && <div className="text-[10px] text-indigo-500 mt-0.5">{asset.details}</div>}
                          </td>
                          <td className="px-6 py-4 font-medium text-slate-700">{asset.categoryName}</td>
                          <td className="px-6 py-4 text-center">
                            <div className="font-bold text-slate-800">{asset.availableQuantity} <span className="text-slate-400 font-normal">/ {asset.totalQuantity}</span></div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold border ${asset.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>{asset.status}</span>
                          </td>
                          <td className="px-6 py-4">
                            {asset.currentEmployeeName ? (
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1.5 text-emerald-700 font-semibold text-xs"><UserCheck className="h-3.5 w-3.5"/> {asset.currentEmployeeName}</div>
                                <span className="text-[10px] text-slate-500 font-mono ml-5">{assignedEmp?.empNo}</span>
                              </div>
                            ) : <span className="text-slate-400 italic text-xs">None</span>}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2">
                              {asset.availableQuantity > 0 && (
                                <button onClick={() => { setSelectedAssetForAssign(asset); setIsAssignModalOpen(true); }} className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-bold rounded-lg transition-colors">Assign</button>
                              )}
                              {asset.status === 'MAINTENANCE' && (
                                <button
                                  onClick={async () => {
                                    if (!window.confirm('Repair all maintenance stock and make it available?')) return;
                                    try {
                                      await axiosClient.put(`/assets/${asset.id}/repair`);
                                      alert('Asset repaired and moved to available stock.');
                                      fetchData();
                                    } catch (err: any) {
                                      alert(err.response?.data?.message || 'Repair failed.');
                                    }
                                  }}
                                  className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold rounded-lg"
                                >Repair & Make Available</button>
                              )}
                              <button onClick={() => handleDeleteAsset(asset.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="h-4 w-4" /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {activeTab === 'REPORTS' && (
          <div className="p-6 space-y-6">
            <div className="flex flex-col md:flex-row justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Generate Asset Reports</h2>
                <p className="text-sm text-slate-500">Filter assets by company, branch, department, or specific employees and export to CSV.</p>
              </div>
              <button onClick={handleExportReport} className="flex items-center justify-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-lg hover:bg-emerald-700 text-sm font-semibold shadow-sm">
                <Download className="h-4 w-4" /> Export to CSV
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Company</label>
                <select value={filterCompany} onChange={e => setFilterCompany(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                  <option value="">All Companies</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Branch</label>
                <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                  <option value="">All Branches</option>
                  {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Department</label>
                <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                  <option value="">All Depts</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Category</label>
                <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                  <option value="">All Categories</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              
              <div className="relative" ref={reportEmpDropdownRef}>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Employees (Multi-Select)</label>
                <div onClick={() => setIsReportEmpDropdownOpen(!isReportEmpDropdownOpen)} className="w-full border rounded-lg p-2 text-sm bg-white cursor-pointer flex items-center justify-between min-h-[38px]">
                  <span className={reportSelectedEmployeeIds.length > 0 ? 'text-indigo-700 font-semibold' : 'text-slate-500'}>
                    {reportSelectedEmployeeIds.length > 0 ? `${reportSelectedEmployeeIds.length} Selected` : 'All Employees'}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </div>

                {isReportEmpDropdownOpen && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-60 overflow-hidden flex flex-col right-0 min-w-[200px]">
                    <div className="p-2 border-b bg-slate-50">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input type="text" placeholder="Search employee..." value={reportEmpSearch} onChange={(e) => setReportEmpSearch(e.target.value)} onClick={(e) => e.stopPropagation()} className="w-full pl-8 pr-2 py-1.5 text-xs border rounded-md focus:ring-1 focus:ring-indigo-500 outline-none" />
                      </div>
                    </div>
                    <div className="overflow-y-auto flex-1 p-1">
                      {filteredReportEmployees.map(emp => (
                        <label key={emp.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-50 cursor-pointer rounded-md">
                          <input type="checkbox" checked={reportSelectedEmployeeIds.includes(emp.id)} onChange={() => toggleReportEmployee(emp.id)} className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" />
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-slate-800">{emp.firstName} {emp.lastName}</span>
                            <span className="text-[10px] text-slate-500 font-mono">{emp.empNo}</span>
                          </div>
                        </label>
                      ))}
                      {filteredReportEmployees.length === 0 && <p className="p-3 text-xs text-center text-slate-500">No employee found.</p>}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Asset</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Serial / Details</th>
                    <th className="px-4 py-3 font-semibold">Company</th>
                    <th className="px-4 py-3 font-semibold">Assigned To</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reportFilteredAssets.map(a => {
                    const emp = employees.find(e => e.id === a.currentEmployeeId);
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-semibold text-slate-800">{a.assetName}</td>
                        <td className="px-4 py-3 text-slate-600">{a.categoryName}</td>
                        <td className="px-4 py-3 text-xs font-mono text-slate-500">{a.serialNumber || '-'} <br/> <span className="text-indigo-500">{a.details}</span></td>
                        <td className="px-4 py-3 text-slate-600 text-xs">{a.companyName}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {a.currentEmployeeName ? (
                            <div className="flex flex-col">
                              <span>{a.currentEmployeeName}</span>
                              <span className="text-[10px] text-slate-400 font-mono">{emp?.empNo}</span>
                            </div>
                          ) : 'None'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded text-[10px] font-bold ${a.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>{a.status}</span>
                        </td>
                      </tr>
                    );
                  })}
                  {reportFilteredAssets.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-slate-400">No matching assets found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'CATEGORIES' && (
          <div className="overflow-x-auto">
             {categories.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No categories created yet.</div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-xs">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Category Name</th>
                    <th className="px-6 py-4 font-semibold">Description</th>
                    <th className="px-6 py-4 font-semibold">Dynamic Fields</th>
                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map(cat => (
                    <tr key={cat.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-bold text-slate-800">{cat.name}</td>
                      <td className="px-6 py-4 text-slate-600">{cat.description || '-'}</td>
                      <td className="px-6 py-4 text-xs font-mono text-indigo-600">{cat.fields || 'None'}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => alert('Delete logic here')} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="h-4 w-4"/></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* --- MODALS --- */}

      {/* Create Asset Modal */}
      {isAssetModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Add New Asset</h2>
              <button onClick={() => setIsAssetModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateAsset} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Company</label>
                  <select required value={assetForm.companyId} onChange={e => setAssetForm({ ...assetForm, companyId: e.target.value })} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
                    <option value="">-- Select --</option>
                    {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Category</label>
                  <select required value={assetForm.categoryId} onChange={e => setAssetForm({ ...assetForm, categoryId: e.target.value, dynamicDetails: {} })} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
                    <option value="">-- Select --</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Asset Name</label>
                <input required value={assetForm.assetName} onChange={e => setAssetForm({ ...assetForm, assetName: e.target.value })} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Dell Latitude 5420" />
              </div>

              {parsedFields.length > 0 && (
                <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl space-y-3 animate-in fade-in">
                  <p className="text-xs font-bold text-indigo-800 uppercase mb-2">Category Specific Details</p>
                  {parsedFields.map((field, index) => (
                    <div key={index}>
                      <label className="block text-[11px] font-semibold text-indigo-700 mb-1">{field}</label>
                      <input value={assetForm.dynamicDetails[field] || ''} onChange={e => setAssetForm({ ...assetForm, dynamicDetails: { ...assetForm.dynamicDetails, [field]: e.target.value } })} className="w-full border rounded-lg p-2 text-sm" />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Serial No</label>
                  <input value={assetForm.serialNumber} onChange={e => setAssetForm({ ...assetForm, serialNumber: e.target.value })} className="w-full border rounded-lg p-2 text-sm" placeholder="Optional" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Qty</label>
                  <input type="number" min="1" required value={assetForm.totalQuantity} onChange={e => setAssetForm({ ...assetForm, totalQuantity: e.target.value })} className="w-full border rounded-lg p-2 text-sm" />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setIsAssetModalOpen(false)} className="px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 flex items-center gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Category Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Create Category</h2>
              <button onClick={() => setIsCategoryModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateCategory} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Category Name</label>
                <input required value={categoryForm.name} onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })} className="w-full border rounded-lg p-2 text-sm" placeholder="e.g. Laptops, SIM, Uniforms" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Description</label>
                <input value={categoryForm.description} onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })} className="w-full border rounded-lg p-2 text-sm" placeholder="Optional description..." />
              </div>
              
              <div className="border-t border-slate-100 pt-4 mt-4">
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-2">Data Fields to capture</label>
                <div className="flex gap-2 mb-2">
                  <input value={newFieldName} onChange={e => setNewFieldName(e.target.value)} className="flex-1 border rounded-lg p-2 text-sm" placeholder="Enter field name..." onKeyDown={e => { if(e.key === 'Enter') { e.preventDefault(); if(newFieldName.trim()) { setCategoryForm({...categoryForm, fields: [...categoryForm.fields, newFieldName.trim()]}); setNewFieldName(''); } } }} />
                  <button type="button" onClick={() => { if(newFieldName.trim()) { setCategoryForm({...categoryForm, fields: [...categoryForm.fields, newFieldName.trim()]}); setNewFieldName(''); } }} className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold">Add</button>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {categoryForm.fields.map((field, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-1 rounded text-xs font-semibold">
                      {field}
                      <button type="button" onClick={() => setCategoryForm({...categoryForm, fields: categoryForm.fields.filter((_, i) => i !== idx)})} className="text-indigo-400 hover:text-red-500"><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                  {categoryForm.fields.length === 0 && <p className="text-[11px] text-slate-400 italic">No custom fields added.</p>}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t mt-4">
                <button type="button" onClick={() => setIsCategoryModalOpen(false)} className="px-5 py-2 text-sm font-semibold text-slate-600">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700">Save Category</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {isAssignModalOpen && selectedAssetForAssign && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Assign Asset</h2>
              <button onClick={() => setIsAssignModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleAssignAsset} className="p-6 space-y-4">
              <div className="bg-indigo-50 p-3 rounded-lg mb-4">
                <p className="text-sm font-bold text-indigo-900">{selectedAssetForAssign.assetName}</p>
                <p className="text-xs text-indigo-600 font-mono mt-0.5">{selectedAssetForAssign.serialNumber}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Employee</label>
                <input
  required
  list="assign-employee-options"
  value={assignEmpSearch}
  placeholder="Search employee name or employee number..."
  onChange={e => {
    const value = e.target.value;
    setAssignEmpSearch(value);
    const selected = employees.find(emp =>
      `${emp.firstName} ${emp.lastName} (${emp.empNo})`.toLowerCase() === value.toLowerCase()
    );
    setAssignForm({ ...assignForm, employeeId: selected ? String(selected.id) : '' });
  }}
  className="w-full border rounded-lg p-2 text-sm bg-white"
/>
<datalist id="assign-employee-options">
  {employees.map(emp => (
    <option key={emp.id} value={`${emp.firstName} ${emp.lastName} (${emp.empNo})`} />
  ))}
</datalist>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Date</label>
                  <input type="date" required value={assignForm.assignedDate} onChange={e => setAssignForm({ ...assignForm, assignedDate: e.target.value })} className="w-full border rounded-lg p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Qty</label>
                  <input type="number" min="1" required value={assignForm.quantityTaken} onChange={e => setAssignForm({ ...assignForm, quantityTaken: e.target.value })} className="w-full border rounded-lg p-2 text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setIsAssignModalOpen(false)} className="px-5 py-2 text-sm font-semibold text-slate-600">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700">Confirm</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return Asset Modal */}
      {isReturnModalOpen && selectedAssignment && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Return Asset</h2>
            <p className="text-sm text-slate-600 mb-4">{selectedAssignment.assetName}</p>
            <form onSubmit={handleReturnAsset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Return Condition</label>
                <select required value={returnForm.condition}
                  onChange={e => setReturnForm({ ...returnForm, condition: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm bg-white">
                  <option value="GOOD">Good - Return to available stock</option>
                  <option value="DAMAGED">Damaged - Move to maintenance</option>
                  <option value="LOST">Lost - Move to lost stock</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Return Date</label>
                <input type="date" required value={returnForm.returnedDate}
                  onChange={e => setReturnForm({ ...returnForm, returnedDate: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Remarks</label>
                <textarea value={returnForm.remarks}
                  onChange={e => setReturnForm({ ...returnForm, remarks: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm" rows={3} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setIsReturnModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button type="submit" disabled={saving}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold disabled:opacity-50">
                  {saving ? 'Processing...' : 'Confirm Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Asset Modal */}
      {isTransferModalOpen && selectedAssignment && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Transfer Asset</h2>
            <p className="text-sm text-slate-600 mb-4">{selectedAssignment.assetName}</p>
            <form onSubmit={handleTransferAsset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">New Employee</label>
                <select required value={transferForm.employeeId}
                  onChange={e => setTransferForm({ ...transferForm, employeeId: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm bg-white">
                  <option value="">-- Select Employee --</option>
                  {employees
                    .filter(emp => {
                      const asset = assets.find(a => a.id === selectedAssignment.assetId);
                      if (!asset) return false;
                      if (emp.id === selectedAssignment.employeeId) return false;
                      return asset.isGroupAsset || emp.companyId === asset.companyId;
                    })
                    .map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName} ({emp.empNo})
                      </option>
                    ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  {assets.find(a => a.id === selectedAssignment.assetId)?.isGroupAsset
                    ? 'Group Asset: employees in the available group companies can be selected.'
                    : 'Individual Asset: only employees in the asset-owning company can be selected.'}
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Transfer Date</label>
                <input type="date" required value={transferForm.transferDate}
                  onChange={e => setTransferForm({ ...transferForm, transferDate: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
                <textarea value={transferForm.notes}
                  onChange={e => setTransferForm({ ...transferForm, notes: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm" rows={3} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setIsTransferModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button type="submit" disabled={saving || !transferForm.employeeId}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold disabled:opacity-50">
                  {saving ? 'Processing...' : 'Confirm Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Asset Assignment History Modal */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Asset Assignment History</h2>
                <p className="text-sm text-slate-500 mt-1">{historyAssetName}</p>
              </div>
              <button type="button" onClick={() => setIsHistoryModalOpen(false)} className="px-3 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200">Close</button>
            </div>

            {loadingHistory ? (
              <div className="py-10 text-center text-slate-500">Loading history...</div>
            ) : assetHistory.length === 0 ? (
              <div className="py-10 text-center text-slate-500">No assignment history found.</div>
            ) : (
              <div className="space-y-3">
                {assetHistory.map((item, index) => (
                  <div key={item.id || index} className="border border-slate-200 rounded-xl p-4">
                    <div className="flex flex-wrap justify-between gap-2 mb-3">
                      <div>
                        <p className="font-semibold text-slate-800">{item.employeeName || 'Unknown employee'}</p>
                        <p className="text-xs text-slate-500">Quantity: {item.quantityTaken ?? 1}</p>
                      </div>
                      <span className="h-fit px-2 py-1 rounded-md bg-slate-100 text-xs font-bold text-slate-700">{item.status}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                      <p>Assigned: <strong>{item.assignedDate || '-'}</strong></p>
                      <p>Returned: <strong>{item.returnedDate || '-'}</strong></p>
                      {item.returnCondition && <p>Return condition: <strong>{item.returnCondition}</strong></p>}
                      {item.returnRemarks && <p>Return remarks: {item.returnRemarks}</p>}
                      {item.transferredToEmployeeName && <p>Transferred to: <strong>{item.transferredToEmployeeName}</strong></p>}
                      {item.transferredDate && <p>Transfer date: <strong>{item.transferredDate}</strong></p>}
                      {item.notes && <p className="sm:col-span-2">Notes: {item.notes}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {/* Bulk Upload Modal */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Upload className="h-5 w-5 text-indigo-600" /> Bulk Upload
              </h2>
              <button onClick={() => setIsBulkModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full"><X className="h-4 w-4" /></button>
            </div>
            
            <form onSubmit={handleBulkUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Company</label>
                <select required value={bulkCompanyId} onChange={e => setBulkCompanyId(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                  <option value="">-- Choose Company --</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Category (For Template)</label>
                <select required value={bulkCategoryId} onChange={e => setBulkCategoryId(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                  <option value="">-- Choose Category --</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <p className="text-xs font-semibold text-slate-700 mb-2">Step 1: Download Template</p>
                <button type="button" onClick={handleDownloadTemplate} disabled={!bulkCategoryId} className="text-sm text-indigo-600 font-semibold hover:underline flex items-center gap-1 disabled:opacity-50">
                  <Download className="h-4 w-4" /> Download Excel Template
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">Step 2: Upload File</label>
                <input type="file" accept=".xlsx, .xls" required onChange={e => setBulkFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setIsBulkModalOpen(false)} className="px-5 py-2 text-sm font-semibold text-slate-600">Cancel</button>
                <button type="submit" disabled={saving || !bulkFile || !bulkCompanyId || !bulkCategoryId} className="px-6 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Upload Assets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


