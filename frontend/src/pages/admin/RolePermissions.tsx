import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { Save, ShieldCheck, CheckCircle2, Loader2 } from 'lucide-react';

interface Role { id: number; name: string; code: string; }
interface Menu { id: number; name: string; code: string; menuType: string; }
interface Permission { menuId: number; canView: boolean; canAdd: boolean; canUpdate: boolean; canDelete: boolean; }

export default function RolePermissions() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [permissions, setPermissions] = useState<Record<number, Permission>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // 🆕 ලොග් වෙලා ඉන්න කෙනා Super Admin ද කියලා බලමු
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const isCurrentUserSuperAdmin = currentUser.roles?.includes('SUPER_ADMIN');

  // 1. Roles සහ Menus ලෝඩ් කරගන්නවා
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [roleRes, menuRes] = await Promise.all([
          axiosClient.get('/roles'),
          axiosClient.get('/permissions/menus')
        ]);
        
        setRoles(roleRes.data);
        setMenus(menuRes.data.filter((m: Menu) => m.menuType === 'SCREEN' || m.menuType === 'MENU'));
      } catch (err) {
        console.error("Error fetching initial data", err);
      }
    };
    fetchData();
  }, []);

  // 2. Role එකක් තෝරාගත්තම ඒකේ Permissions ටික ගන්නවා
  useEffect(() => {
    if (!selectedRole || menus.length === 0) return;
    
    const fetchPermissions = async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get(`/permissions/roles/${selectedRole}`);
        
        const permMap: Record<number, Permission> = {};
        menus.forEach(menu => {
          const rolePerm = res.data[menu.id];
          permMap[menu.id] = {
            menuId: menu.id,
            canView: rolePerm?.canView || false,
            canAdd: rolePerm?.canAdd || false,
            canUpdate: rolePerm?.canUpdate || false,
            canDelete: rolePerm?.canDelete || false,
          };
        });
        setPermissions(permMap);
      } catch (err) {
        console.error("Error fetching permissions", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPermissions();
  }, [selectedRole, menus]);

  // 3. Checkbox Logic එක
  const handleToggle = (menuId: number, field: keyof Omit<Permission, 'menuId'>) => {
    setPermissions(prev => {
      const current = prev[menuId] || { menuId, canView: false, canAdd: false, canUpdate: false, canDelete: false };
      const updated = { ...current, [field]: !current[field] };

      if (field === 'canView' && !updated.canView) {
        updated.canAdd = false;
        updated.canUpdate = false;
        updated.canDelete = false;
      }
      
      if (field !== 'canView' && updated[field]) {
        updated.canView = true;
      }

      return { ...prev, [menuId]: updated };
    });
  };

  // 4. පේළියක ඔක්කොම තෝරන / අයින් කරන Function එක
  const handleSelectAllRow = (menuId: number) => {
    setPermissions(prev => {
      const current = prev[menuId];
      const allSelected = current.canView && current.canAdd && current.canUpdate && current.canDelete;
      
      return {
        ...prev,
        [menuId]: {
          menuId,
          canView: !allSelected,
          canAdd: !allSelected,
          canUpdate: !allSelected,
          canDelete: !allSelected,
        }
      };
    });
  };

  // 5. Save කරන්න
  const handleSave = async () => {
    if (!selectedRole) return;
    setSaving(true);
    setMessage('');
    try {
      const payload = Object.values(permissions);
      await axiosClient.put(`/permissions/roles/${selectedRole}`, payload);
      setMessage('Permissions updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      alert('Error saving permissions');
    } finally {
      setSaving(false);
    }
  };

  // 🆕 Dropdown එකේ පෙන්නන්න ඕන Roles ටික Filter කරමු
  const visibleRoles = roles.filter(role => {
    // SUPER_ADMIN කියන එක පෙන්නන්නේ Super Admin ට විතරයි
    if (role.code === 'SUPER_ADMIN') {
      return isCurrentUserSuperAdmin;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-indigo-600" /> Role Permissions
          </h1>
          <p className="text-slate-500 text-sm mt-1">Configure what each role can do in the system</p>
        </div>
      </div>

      {/* Role Selector */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <label className="block text-sm font-bold text-slate-700 mb-2">Select a Role to configure:</label>
        <select 
          value={selectedRole} 
          onChange={(e) => setSelectedRole(e.target.value)}
          className="w-full md:w-96 border border-slate-300 rounded-xl p-3 bg-slate-50 focus:ring-2 focus:ring-indigo-500 outline-none font-semibold text-slate-800 transition-all"
        >
          <option value="">-- Select Role --</option>
          {visibleRoles.map(r => <option key={r.id} value={r.id}>{r.name} ({r.code})</option>)}
        </select>
      </div>

      {/* Permissions Table */}
      {selectedRole && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative">
          
          {/* Table Header Bar */}
          <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row justify-between items-center gap-4">
            <h2 className="font-bold text-slate-700">Permission Matrix</h2>
            
            <div className="flex items-center gap-3">
              {message && (
                <div className="flex items-center gap-1.5 text-emerald-600 text-sm font-bold animate-pulse">
                  <CheckCircle2 className="h-4 w-4" /> {message}
                </div>
              )}
              <button 
                onClick={handleSave} 
                disabled={saving || loading}
                className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition shadow-sm text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} 
                Save Changes
              </button>
            </div>
          </div>

          {/* Loading Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-20 flex flex-col items-center justify-center">
              <Loader2 className="h-10 w-10 text-indigo-600 animate-spin mb-2" />
              <p className="text-sm font-bold text-slate-600">Loading Permissions...</p>
            </div>
          )}

          {/* 🆕 Sticky Header Table */}
          <div className="overflow-x-auto max-h-[65vh]">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead className="sticky top-0 z-10 shadow-sm">
                <tr className="bg-slate-100 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold">
                  <th className="p-4 w-1/3 bg-slate-100">Module / Screen</th>
                  <th className="p-4 text-center border-l border-slate-200 w-32 bg-slate-100">Can View</th>
                  <th className="p-4 text-center border-l border-slate-200 w-32 bg-slate-100">Can Add</th>
                  <th className="p-4 text-center border-l border-slate-200 w-32 bg-slate-100">Can Update</th>
                  <th className="p-4 text-center border-l border-slate-200 w-32 bg-slate-100">Can Delete</th>
                  <th className="p-4 text-center border-l border-slate-200 w-24 bg-slate-100">All</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {menus.map(menu => {
                  const perm = permissions[menu.id] || { canView: false, canAdd: false, canUpdate: false, canDelete: false };
                  const allSelected = perm.canView && perm.canAdd && perm.canUpdate && perm.canDelete;

                  return (
                    <tr key={menu.id} className="hover:bg-indigo-50/30 transition-colors group">
                      <td className="p-4">
                        <p className="font-bold text-slate-800">{menu.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase tracking-wider">{menu.code}</p>
                      </td>
                      
                      {/* Can View */}
                      <td className="p-4 text-center border-l border-slate-100">
                        <input 
                          type="checkbox"
                          className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer transition-transform hover:scale-110"
                          checked={perm.canView}
                          onChange={() => handleToggle(menu.id, 'canView')}
                        />
                      </td>

                      {/* Can Add */}
                      <td className="p-4 text-center border-l border-slate-100">
                        <input 
                          type="checkbox"
                          className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-transform hover:scale-110"
                          checked={perm.canAdd}
                          disabled={!perm.canView}
                          onChange={() => handleToggle(menu.id, 'canAdd')}
                        />
                      </td>

                      {/* Can Update */}
                      <td className="p-4 text-center border-l border-slate-100">
                        <input 
                          type="checkbox"
                          className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-transform hover:scale-110"
                          checked={perm.canUpdate}
                          disabled={!perm.canView}
                          onChange={() => handleToggle(menu.id, 'canUpdate')}
                        />
                      </td>

                      {/* Can Delete */}
                      <td className="p-4 text-center border-l border-slate-100">
                        <input 
                          type="checkbox"
                          className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-transform hover:scale-110"
                          checked={perm.canDelete}
                          disabled={!perm.canView}
                          onChange={() => handleToggle(menu.id, 'canDelete')}
                        />
                      </td>

                      {/* Select All Row */}
                      <td className="p-4 text-center border-l border-slate-100">
                        <button 
                          onClick={() => handleSelectAllRow(menu.id)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${
                            allSelected 
                              ? 'bg-rose-100 text-rose-600 hover:bg-rose-200' 
                              : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'
                          }`}
                        >
                          {allSelected ? 'Clear' : 'All'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {menus.length === 0 && !loading && (
            <div className="p-10 text-center text-slate-500">
              No menus found. Please check your database.
            </div>
          )}
        </div>
      )}
    </div>
  );
}