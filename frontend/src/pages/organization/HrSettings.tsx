import { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';
import { Settings, Save, ShieldAlert, Clock, CalendarDays } from 'lucide-react';

export default function HrSettings() {
  const [companies, setCompanies] = useState<{id: number, name: string}[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  
  const [defaultMonths, setDefaultMonths] = useState(6);
  const [maxExtensionMonths, setMaxExtensionMonths] = useState(3);
  const [notificationDays, setNotificationDays] = useState(7);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      const res = await axiosClient.get('/organization/companies');
      setCompanies(res.data);
      if (res.data.length > 0) {
        setSelectedCompanyId(res.data[0].id.toString());
        fetchSettings(res.data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSettings = async (companyId: number) => {
    try {
      const res = await axiosClient.get(`/organization/hr-settings/${companyId}`);
      setDefaultMonths(res.data.defaultProbationMonths);
      setMaxExtensionMonths(res.data.maxProbationExtensionMonths);
      setNotificationDays(res.data.probationNotificationDays);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCompanyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCompanyId(e.target.value);
    fetchSettings(Number(e.target.value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axiosClient.put(`/organization/hr-settings/${selectedCompanyId}`, {
        defaultProbationMonths: defaultMonths,
        maxProbationExtensionMonths: maxExtensionMonths,
        probationNotificationDays: notificationDays
      });
      alert('HR Settings updated successfully!');
    } catch (err: any) {
      // මෙතන තමයි වෙනස: Backend එකෙන් එන අසල් error එක පෙන්නනවා
      const errorMsg = err.response?.data?.message || err.response?.data?.error || 'Failed to update settings. Check backend logs.';
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl shadow-sm">
          <Settings className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">HR Settings</h1>
          <p className="text-sm text-slate-500">Configure automated HR workflows and probation policies.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="mb-8">
          <label className="block text-sm font-bold text-slate-700 mb-2">Select Company</label>
          <select 
            value={selectedCompanyId} 
            onChange={handleCompanyChange}
            className="w-full sm:w-1/2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          >
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2 text-indigo-600 font-semibold mb-2">
                <Clock className="h-4 w-4" /> Default Probation
              </div>
              <label className="block text-xs text-slate-500 mb-1">Duration in Months</label>
              <input 
                type="number" 
                value={defaultMonths} 
                onChange={e => setDefaultMonths(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2 text-amber-600 font-semibold mb-2">
                <CalendarDays className="h-4 w-4" /> Max Extension
              </div>
              <label className="block text-xs text-slate-500 mb-1">Limit in Months</label>
              <input 
                type="number" 
                value={maxExtensionMonths} 
                onChange={e => setMaxExtensionMonths(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2 text-rose-600 font-semibold mb-2">
                <ShieldAlert className="h-4 w-4" /> Notification Alert
              </div>
              <label className="block text-xs text-slate-500 mb-1">Days Before End Date</label>
              <input 
                type="number" 
                value={notificationDays} 
                onChange={e => setNotificationDays(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button 
              type="submit" 
              disabled={loading}
              className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition shadow-md font-semibold text-sm active:scale-95 disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> {loading ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}