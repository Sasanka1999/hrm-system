import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import CompanyAccessModal from '../../components/CompanyAccessModal';
import { 
  Plus, UserCog, Shield, Pencil, Trash2, Key, RefreshCw, UserCheck, Building2, Globe, ShieldAlert
} from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

interface Company { id: number; name: string; }
interface Employee { id: number; firstName: string; lastName: string; empNo: string; }
interface Role { id: number; code: string; name: string; }

interface User {
  id: number;
  companyId: number | null;
  companyName: string | null;
  employeeId: number | null;
  employeeName: string | null;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  roles: string[];
  accessibleCompanyIds?: number[];
}

const labelClass = "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";
const inputClass = "block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 font-medium shadow-sm transition-all focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60 disabled:cursor-not-allowed";

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [accessModalUser, setAccessModalUser] = useState<User | null>(null);
  const confirm = useConfirm();

  // 🆕 Current User ගේ Roles බලමු
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const isCurrentUserSuperAdmin = currentUser.roles?.includes('SUPER_ADMIN');

  // Form State
  const [companyId, setCompanyId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);

  // 🆕 තෝරාගෙන තියෙන Roles වල SUPER_ADMIN තියෙනවද බලමු
  const isSuperAdminSelected = roles
    .filter(r => selectedRoleIds.includes(r.id))
    .some(r => r.code === 'SUPER_ADMIN');

  const fetchAllData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const results = await Promise.allSettled([
        axiosClient.get('/users'),
        axiosClient.get('/organization/companies'),
        axiosClient.get('/employees'),
        axiosClient.get('/roles')
      ]);

      if (results[0].status === 'fulfilled') setUsers(results[0].value.data.filter((u: any) => !u.deleted));
      if (results[1].status === 'fulfilled') setCompanies(results[1].value.data.filter((c: any) => !c.deleted));
      if (results[2].status === 'fulfilled') setEmployees(results[2].value.data.filter((e: any) => !e.deleted));
      if (results[3].status === 'fulfilled') setRoles(results[3].value.data);

      const failed = results.find(r => r.status === 'rejected');
      if (failed && failed.status === 'rejected') {
        console.error('API Error:', failed.reason);
        setErrorMsg('Some data could not be loaded. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, []);

  const handleSyncUsers = async () => {
    const isConfirmed = await confirm({
      title: 'Sync Missing Users',
      message: 'This will scan all active employees and automatically create missing User accounts for them. Do you want to proceed?',
      confirmText: 'Sync Users',
      type: 'info'
    });
    if (!isConfirmed) return;
    setSyncing(true);
    try {
      const res = await axiosClient.post('/employees/sync-users');
      alert(res.data || 'Sync completed successfully.');
      fetchAllData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to sync users. Check backend logs.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        // 🆕 Super Admin නම් companyId null කරනවා
        companyId: isSuperAdminSelected ? null : (companyId ? Number(companyId) : null),
        employeeId: employeeId ? Number(employeeId) : null,
        username, email, firstName, lastName,
        password: password || null,
        roleIds: selectedRoleIds
      };

      if (editingId) {
        await axiosClient.put(`/users/${editingId}`, payload);
      } else {
        await axiosClient.post('/users', payload);
      }
      setIsModalOpen(false);
      resetForm();
      fetchAllData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving user. Check if Username/Email already exists.');
    }
  };

  const handleEdit = (user: User) => {
    setEditingId(user.id);
    setCompanyId(user.companyId ? String(user.companyId) : '');
    setEmployeeId(user.employeeId ? String(user.employeeId) : '');
    setUsername(user.username);
    setEmail(user.email);
    setFirstName(user.firstName || '');
    setLastName(user.lastName || '');
    setPassword(''); 
    
    const roleIds = roles.filter(r => user.roles.includes(r.name)).map(r => r.id);
    setSelectedRoleIds(roleIds);
    
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Delete User',
      message: 'Are you sure you want to delete this user? They will no longer be able to log in.',
      confirmText: 'Yes, Delete', type: 'danger'
    });
    if (isConfirmed) {
      try {
        await axiosClient.delete(`/users/${id}`);
        fetchAllData();
      } catch (err) { alert('Error deleting user.'); }
    }
  };

  const handleResetPassword = async (user: User) => {
    const isConfirmed = await confirm({
      title: 'Send Password Reset',
      message: `Send a password reset link to ${user.email}?`,
      confirmText: 'Send Link',
      type: 'info'
    });
    if (isConfirmed) {
      try {
        await axiosClient.post(`/users/${user.id}/reset-password`);
        alert(`Password reset link sent to ${user.email} successfully!`);
      } catch (err: any) {
        alert(err.response?.data?.message || 'Failed to send password reset email. Check mail settings.');
      }
    }
  };

  const resetForm = () => {
    setEditingId(null); setCompanyId(''); setEmployeeId(''); setUsername('');
    setEmail(''); setPassword(''); setFirstName(''); setLastName(''); setSelectedRoleIds([]);
  };

  const toggleRole = (roleId: number) => {
    if (selectedRoleIds.includes(roleId)) {
      setSelectedRoleIds(selectedRoleIds.filter(id => id !== roleId));
    } else {
      setSelectedRoleIds([...selectedRoleIds, roleId]);
    }
  };

  const columns: Column<User>[] = [
    { 
      header: 'User', accessor: 'username',
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-bold shadow-sm">
            {u.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-bold text-slate-800">{u.username}</div>
            <div className="text-[12px] text-slate-500 font-medium">{u.email}</div>
          </div>
        </div>
      )
    },
    { 
      header: 'Employee', accessor: 'employeeName',
      render: (u) => u.employeeName ? (
        <div className="flex items-center gap-2">
          <UserCog className="h-4 w-4 text-slate-400" />
          <span className="text-sm font-medium text-slate-700">{u.employeeName}</span>
        </div>
      ) : <span className="text-slate-400 text-xs italic bg-slate-50 px-2 py-1 rounded border border-slate-200">Not Linked</span>
    },
    { 
      header: 'Company', accessor: 'companyName', 
      render: (u) => u.roles.includes('SUPER_ADMIN') ? (
        <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
          <Globe className="h-3.5 w-3.5" /> Global Access
        </span>
      ) : (
        <span className="text-sm font-medium text-slate-600">{u.companyName || 'N/A'}</span>
      )
    },
    { 
      header: 'Roles', accessor: 'roles',
      render: (u) => (
        <div className="flex flex-wrap gap-1">
          {u.roles.map(r => (
            <span key={r} className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 border ${r === 'SUPER_ADMIN' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-indigo-50 text-indigo-700 border-indigo-100'}`}>
              <Shield className="h-3 w-3" /> {r}
            </span>
          ))}
        </div>
      )
    },
    { 
      header: 'Status', accessor: 'status',
      render: (u) => (
        <span className={`px-2.5 py-1 rounded-lg text-[11px] uppercase tracking-wide font-bold border ${u.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
          {u.status}
        </span>
      )
    },
    {
      header: 'Actions', accessor: 'actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button onClick={() => setAccessModalUser(r)} className="text-emerald-600 hover:bg-emerald-50 hover:text-emerald-800 p-1.5 rounded-lg transition-colors" title="Manage Company Access"><Building2 className="h-4 w-4" /></button>
          <button onClick={() => handleResetPassword(r)} className="text-orange-500 hover:bg-orange-50 hover:text-orange-700 p-1.5 rounded-lg transition-colors" title="Send Password Reset Link"><Key className="h-4 w-4" /></button>
          <button onClick={() => handleEdit(r)} className="text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50 p-1.5 rounded-lg transition-all" title="Edit User"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => handleDelete(r.id)} className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg transition-all" title="Delete User"><Trash2 className="h-4 w-4" /></button>
        </div>
      )
    }
  ];

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* Header Area */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-600/30">
              <UserCog className="h-6 w-6" />
            </div>
            User Management
          </h1>
          <p className="text-slate-500 text-sm mt-2 ml-[3.5rem] font-medium">Manage system access, roles, and company assignments.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={handleSyncUsers} disabled={syncing} className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl hover:bg-slate-50 transition-all shadow-sm text-sm font-semibold active:scale-95 disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'Syncing...' : 'Sync Users'}
          </button>
          <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/20 text-sm font-semibold active:scale-95">
            <Plus className="h-4 w-4" /> Add User
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border-l-4 border-rose-500 p-4 mb-6 rounded-r-xl text-rose-700 shadow-sm flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Error</p>
            <p className="text-sm">{errorMsg}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border border-slate-200 text-center text-slate-500 font-medium">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-3 text-indigo-500" />
          Loading users...
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <DataTable data={users} columns={columns} searchPlaceholder="Search by username or email..." />
        </div>
      )}

      {/* Add / Edit User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-start justify-center z-50 overflow-y-auto py-10 custom-scrollbar animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl p-6 sm:p-8 my-8 animate-in zoom-in-95 duration-200 border border-slate-100">
            <h2 className="text-xl font-extrabold mb-6 text-slate-800 flex items-center gap-2">
              <UserCheck className="h-6 w-6 text-indigo-500" /> 
              {editingId ? 'Edit User Details' : 'Create New User'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Organization Section */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Building2 className="h-4 w-4 text-indigo-500"/> Organization Access</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className={labelClass}>Company {!isSuperAdminSelected && '*'}</label>
                    <select 
                      required={!isSuperAdminSelected} 
                      disabled={isSuperAdminSelected}
                      value={isSuperAdminSelected ? '' : companyId} 
                      onChange={e => setCompanyId(e.target.value)} 
                      className={inputClass}
                    >
                      <option value="">{isSuperAdminSelected ? 'All Companies (Super Admin)' : 'Select Company'}</option>
                      {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    {isSuperAdminSelected && <p className="text-[10px] text-indigo-600 font-bold mt-1.5 flex items-center gap-1"><Globe className="h-3 w-3"/> Super Admin has global access.</p>}
                  </div>
                  <div>
                    <label className={labelClass}>Link to Employee (Optional)</label>
                    <select value={employeeId} onChange={e => setEmployeeId(e.target.value)} disabled={!companyId || isSuperAdminSelected} className={inputClass}>
                      <option value="">-- No Linked Employee --</option>
                      {employees.filter(e => !companyId || e.id !== 0).map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.empNo})</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Personal Details */}
              <div className="grid grid-cols-2 gap-5">
                <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} className={inputClass} /></div>
                <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={e => setLastName(e.target.value)} className={inputClass} /></div>
              </div>

              {/* Credentials */}
              <div>
                <h3 className="text-sm font-bold text-indigo-700 mb-3 border-b border-indigo-100 pb-2">Login Credentials</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div><label className={labelClass}>Username *</label><input type="text" required value={username} onChange={e => setUsername(e.target.value)} className={inputClass} /></div>
                  <div><label className={labelClass}>Email *</label><input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={inputClass} /></div>
                  <div>
                    <label className={labelClass}>Password {editingId ? '(Blank = Keep)' : '*'}</label>
                    <input type="password" required={!editingId} value={password} onChange={e => setPassword(e.target.value)} className={inputClass} placeholder={editingId ? "Leave empty to keep current" : ""} />
                  </div>
                </div>
              </div>

              {/* 🆕 Roles Section (Super Admin ට විතරක් SUPER_ADMIN පේන විදියට) */}
              <div>
                <h3 className="text-sm font-bold text-indigo-700 mb-3 border-b border-indigo-100 pb-2">Assign Roles</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  {roles.filter(role => role.code !== 'SUPER_ADMIN' || isCurrentUserSuperAdmin).map(role => (
                    <label key={role.id} className={`flex items-center gap-3 cursor-pointer p-3 rounded-xl transition border ${selectedRoleIds.includes(role.id) ? 'bg-white border-indigo-300 shadow-sm ring-1 ring-indigo-500/20' : 'border-transparent hover:bg-white/60'}`}>
                      <input type="checkbox" checked={selectedRoleIds.includes(role.id)} onChange={() => toggleRole(role.id)} className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer" />
                      <div>
                        <span className="block text-sm font-bold text-slate-700">{role.name}</span>
                        <span className="block text-[10px] text-slate-400 font-mono">{role.code}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-all">Cancel</button>
                <button type="submit" className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 transition shadow-md shadow-indigo-600/20 active:scale-95">{editingId ? 'Update User' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Company Access Modal */}
      {accessModalUser && (
        <CompanyAccessModal
          userId={accessModalUser.id}
          username={accessModalUser.username}
          currentAccess={accessModalUser.accessibleCompanyIds || []}
          onClose={() => setAccessModalUser(null)}
          onSuccess={fetchAllData}
        />
      )}
    </div>
  );
}