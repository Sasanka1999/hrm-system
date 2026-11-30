import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Settings, Calendar, Save, Plus, Trash2, Loader2,
  Palmtree, AlertCircle, CheckCircle2
} from 'lucide-react';

interface Company { id: number; name: string; }
interface LeaveSetting {
  id?: number;
  companyId: number;
  annualLeaves: number;
  casualLeaves: number;
  sickLeaves: number;
  sundayWorking: boolean;
  saturdayFirstTwoOff: boolean;    // 🆕
  saturdayLastHalfDay: boolean;    // 🆕
}

interface Holiday {
  id: number;
  holidayDate: string;
  name: string;
  holidayType: string;
}

const labelClass = "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";
const inputClass = "w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#005b9f] focus:ring-1 focus:ring-[#005b9f] outline-none transition-all bg-white";

export default function LeaveSettings() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  
  const [settings, setSettings] = useState<LeaveSetting | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loadingHolidays, setLoadingHolidays] = useState(false);
  
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayType, setNewHolidayType] = useState('PUBLIC');
  const [addingHoliday, setAddingHoliday] = useState(false);

  useEffect(() => {
    axiosClient.get('/organization/companies').then(res => {
      const comps = res.data.filter((c: any) => !c.deleted);
      setCompanies(comps);
      if (comps.length > 0) setSelectedCompanyId(String(comps[0].id));
    });
  }, []);

  useEffect(() => {
    if (!selectedCompanyId) return;
    axiosClient.get(`/leave-settings/${selectedCompanyId}`).then(res => {
      setSettings(res.data);
    }).catch(err => console.error("Failed to load settings", err));
    fetchHolidays();
  }, [selectedCompanyId]);

  const fetchHolidays = async () => {
    setLoadingHolidays(true);
    try {
      const res = await axiosClient.get('/holidays');
      setHolidays(res.data);
    } catch (err) { console.error(err); } finally { setLoadingHolidays(false); }
  };

  const handleSaveSettings = async () => {
    if (!settings || !selectedCompanyId) return;
    setSavingSettings(true);
    setSettingsSaved(false);
    try {
      const payload = {
        companyId: Number(selectedCompanyId),
        annualLeaves: settings.annualLeaves,
        casualLeaves: settings.casualLeaves,
        sickLeaves: settings.sickLeaves,
        sundayWorking: settings.sundayWorking,
        saturdayFirstTwoOff: settings.saturdayFirstTwoOff,
        saturdayLastHalfDay: settings.saturdayLastHalfDay
        // 🆕 saturdayHalfDay අයින් කළා
      };
      const res = await axiosClient.post('/leave-settings', payload);
      setSettings(res.data);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save settings');
    } finally { setSavingSettings(false); }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayDate || !newHolidayName) return;
    setAddingHoliday(true);
    try {
      await axiosClient.post('/holidays', {
        holidayDate: newHolidayDate, name: newHolidayName, holidayType: newHolidayType
      });
      setNewHolidayDate(''); setNewHolidayName('');
      fetchHolidays();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to add holiday');
    } finally { setAddingHoliday(false); }
  };

  const handleDeleteHoliday = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this holiday?")) return;
    try {
      await axiosClient.delete(`/holidays/${id}`);
      fetchHolidays();
    } catch (err: any) { alert('Failed to delete holiday'); }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shadow-lg border border-white/20">
            <Settings className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Leave Settings & Calendar</h1>
            <p className="text-blue-100 text-sm mt-1 font-medium">Configure leave allocations, weekends, and public holidays.</p>
          </div>
        </div>
        <div className="relative z-10 w-full sm:w-72">
          <label className="block text-[10px] font-bold text-blue-200 uppercase tracking-wider mb-1.5">Select Company</label>
          <select
            value={selectedCompanyId}
            onChange={(e) => setSelectedCompanyId(e.target.value)}
            className="w-full rounded-xl border border-white/20 bg-white/10 text-white px-3 py-2.5 text-sm font-bold backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-white/50 cursor-pointer"
          >
            <option value="" className="text-slate-800">-- Choose --</option>
            {companies.map(c => (
              <option key={c.id} value={c.id} className="text-slate-800">{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {!selectedCompanyId ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center shadow-sm">
          <AlertCircle className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">No Company Selected</h3>
          <p className="text-slate-500 font-medium">Please select a company from the top menu to manage settings.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg ring-1 ring-indigo-100">
                  <Palmtree className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Leave Allocations</h3>
              </div>
              
              {settings ? (
                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-1 gap-5">
                    <div>
                      <label className={labelClass}>Annual Leaves (Days)</label>
                      <input type="number" min="0" value={settings.annualLeaves} onChange={e => setSettings({ ...settings, annualLeaves: Number(e.target.value) })} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Casual Leaves (Days)</label>
                      <input type="number" min="0" value={settings.casualLeaves} onChange={e => setSettings({ ...settings, casualLeaves: Number(e.target.value) })} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Sick Leaves (Days)</label>
                      <input type="number" min="0" value={settings.sickLeaves} onChange={e => setSettings({ ...settings, sickLeaves: Number(e.target.value) })} className={inputClass} />
                    </div>
                  </div>

                  <div className="pt-5 border-t border-slate-100 space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer bg-slate-50 p-3 rounded-xl border border-slate-200 hover:bg-slate-100 transition-colors">
                      <input type="checkbox" checked={settings.sundayWorking} onChange={e => setSettings({ ...settings, sundayWorking: e.target.checked })} className="w-4 h-4 text-[#005b9f] rounded border-slate-300 focus:ring-[#005b9f]" />
                      <span className="text-sm font-bold text-slate-700">Sunday is a Working Day</span>
                    </label>
                  </div>

                  {/* 🆕 New Saturday Rules */}
                  <div className="pt-5 border-t border-slate-100 space-y-3">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Advanced Saturday Rules</p>
                    <label className="flex items-center gap-3 cursor-pointer bg-blue-50 p-3 rounded-xl border border-blue-100 hover:bg-blue-100 transition-colors">
                      <input type="checkbox" checked={settings.saturdayFirstTwoOff} onChange={e => setSettings({ ...settings, saturdayFirstTwoOff: e.target.checked })} className="w-4 h-4 text-[#005b9f] rounded border-blue-300 focus:ring-[#005b9f]" />
                      <span className="text-sm font-bold text-blue-900">First 2 Saturdays of month are OFF</span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer bg-blue-50 p-3 rounded-xl border border-blue-100 hover:bg-blue-100 transition-colors">
                      <input type="checkbox" checked={settings.saturdayLastHalfDay} onChange={e => setSettings({ ...settings, saturdayLastHalfDay: e.target.checked })} className="w-4 h-4 text-[#005b9f] rounded border-blue-300 focus:ring-[#005b9f]" />
                      <span className="text-sm font-bold text-blue-900">Last 2/3 Saturdays are Half-Day</span>
                    </label>
                  </div>

                  <div className="pt-4">
                    <button onClick={handleSaveSettings} disabled={savingSettings} className="w-full flex items-center justify-center gap-2 bg-[#005b9f] text-white px-4 py-3 rounded-xl hover:bg-[#004b87] transition-all shadow-md text-sm font-bold disabled:opacity-50">
                      {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      {savingSettings ? 'Saving...' : 'Save Settings'}
                    </button>
                    {settingsSaved && (
                      <p className="text-emerald-600 text-xs font-bold text-center mt-3 flex items-center justify-center gap-1 animate-in fade-in">
                        <CheckCircle2 className="h-4 w-4" /> Settings saved successfully!
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-20 text-center"><Loader2 className="h-8 w-8 text-[#005b9f] animate-spin mx-auto mb-3" /><p className="text-sm font-bold text-slate-500">Loading settings...</p></div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg ring-1 ring-emerald-100">
                  <Calendar className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Add New Holiday</h3>
              </div>
              <form onSubmit={handleAddHoliday} className="p-6 flex flex-col sm:flex-row items-end gap-4">
                <div className="flex-1 w-full">
                  <label className={labelClass}>Date</label>
                  <input type="date" required value={newHolidayDate} onChange={e => setNewHolidayDate(e.target.value)} className={inputClass} />
                </div>
                <div className="flex-1 w-full">
                  <label className={labelClass}>Holiday Name</label>
                  <input type="text" required placeholder="e.g. Sinhala & Tamil New Year" value={newHolidayName} onChange={e => setNewHolidayName(e.target.value)} className={inputClass} />
                </div>
                <div className="w-full sm:w-32">
                  <label className={labelClass}>Type</label>
                  <select value={newHolidayType} onChange={e => setNewHolidayType(e.target.value)} className={inputClass}>
                    <option value="PUBLIC">Public</option>
                    <option value="COMPANY">Company</option>
                  </select>
                </div>
                <button type="submit" disabled={addingHoliday} className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all shadow-md text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 shrink-0">
                  {addingHoliday ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Holiday Calendar</h3>
                <span className="bg-[#005b9f] text-white text-xs font-bold px-3 py-1 rounded-lg shadow-sm">
                  {holidays.length} Days
                </span>
              </div>
              <div className="p-0">
                {loadingHolidays ? (
                  <div className="p-20 text-center"><Loader2 className="h-8 w-8 text-[#005b9f] animate-spin mx-auto mb-3" /><p className="text-sm font-bold text-slate-500">Loading holidays...</p></div>
                ) : holidays.length === 0 ? (
                  <div className="p-16 text-center">
                    <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm font-medium text-slate-500">No holidays added yet for this year.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto custom-scrollbar">
                    {holidays.map((h) => (
                      <div key={h.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                        <div className="flex items-center gap-4">
                          <div className="bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl p-2 text-center w-14 shrink-0">
                            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-indigo-500">
                              {new Date(h.holidayDate).toLocaleString('default', { month: 'short' })}
                            </span>
                            <span className="block text-xl font-extrabold leading-none mt-0.5">
                              {new Date(h.holidayDate).getDate()}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-800 group-hover:text-[#005b9f] transition-colors">{h.name}</p>
                            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mt-0.5">{h.holidayType}</p>
                          </div>
                        </div>
                        <button onClick={() => handleDeleteHoliday(h.id)} className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100" title="Delete Holiday">
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}