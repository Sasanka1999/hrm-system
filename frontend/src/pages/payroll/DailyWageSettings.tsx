import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { Settings, Save, Loader2, ArrowLeft, Clock, Coffee } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function DailyWageSettings() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<any[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  
  // Settings State
  const [otMultiplier, setOtMultiplier] = useState<number>(1.50);
  const [otGraceMinutes, setOtGraceMinutes] = useState<number>(20);
  const [defaultBreakMinutes, setDefaultBreakMinutes] = useState<number>(60);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    axiosClient.get('/organization/companies').then(res => {
      setCompanies(res.data);
      if (res.data.length > 0) setSelectedCompanyId(String(res.data[0].id));
    });
  }, []);

  useEffect(() => {
    if (selectedCompanyId) {
      setIsLoading(true);
      setErrorMsg('');
      axiosClient.get(`/payroll/daily-wage/settings/${selectedCompanyId}`)
        .then(res => {
          setOtMultiplier(res.data.otMultiplier || 1.50);
          setOtGraceMinutes(res.data.otGraceMinutes || 20);
          setDefaultBreakMinutes(res.data.defaultBreakMinutes || 60);
        })
        .catch((err) => {
          console.error(err);
          setErrorMsg(err.response?.data?.message || err.message || 'Failed to load settings');
        })
        .finally(() => setIsLoading(false));
    }
  }, [selectedCompanyId]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await axiosClient.post(`/payroll/daily-wage/settings/${selectedCompanyId}`, { 
        otMultiplier, 
        otGraceMinutes, 
        defaultBreakMinutes 
      });
      alert('Daily Wage Settings saved successfully!');
    } catch (e: any) {
      alert(e.response?.data?.message || 'Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center gap-4 mt-2">
        <button onClick={() => navigate(-1)} className="p-2 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 transition-colors">
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-3">
            <div className="p-2 bg-[#f97316] text-white rounded-xl shadow-lg">
              <Settings className="h-6 w-6" />
            </div>
            Daily Wage Settings
          </h1>
          <p className="text-slate-500 text-sm mt-1 font-medium">Configure OT and Attendance rules for daily paid employees.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        {errorMsg && (
          <div className="mb-6 p-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm font-semibold">
            Error: {errorMsg}
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>
        ) : (
          <div className="space-y-8 max-w-2xl">
            
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Select Company</label>
              <select 
                value={selectedCompanyId} 
                onChange={e => setSelectedCompanyId(e.target.value)} 
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold focus:border-[#005b9f] focus:outline-none"
              >
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            {/* OT Settings */}
            <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100 space-y-6">
              <h3 className="font-bold text-[#005b9f] flex items-center gap-2 border-b border-blue-100 pb-2">
                <Clock className="h-4 w-4" /> Overtime Rules
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">OT Multiplier</label>
                  <input 
                    type="number" 
                    step="0.1" 
                    value={otMultiplier} 
                    onChange={e => setOtMultiplier(Number(e.target.value))} 
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-[#005b9f] focus:outline-none" 
                  />
                  <p className="text-xs text-slate-500 mt-2">OT Rate = (Daily Rate / Shift Hours) × {otMultiplier}</p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">OT Grace Period (Minutes)</label>
                  <input 
                    type="number" 
                    step="1" 
                    value={otGraceMinutes} 
                    onChange={e => setOtGraceMinutes(Number(e.target.value))} 
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-[#005b9f] focus:outline-none" 
                  />
                  <p className="text-xs text-slate-500 mt-2">Example: If 5:00 PM is shift end, OT starts after 5:{otGraceMinutes.toString().padStart(2, '0')} PM</p>
                </div>
              </div>
            </div>

            {/* Attendance Settings */}
            <div className="bg-emerald-50/50 p-6 rounded-2xl border border-emerald-100 space-y-6">
              <h3 className="font-bold text-emerald-700 flex items-center gap-2 border-b border-emerald-100 pb-2">
                <Coffee className="h-4 w-4" /> Attendance Rules
              </h3>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Default Break Time (Minutes)</label>
                <input 
                  type="number" 
                  step="1" 
                  value={defaultBreakMinutes} 
                  onChange={e => setDefaultBreakMinutes(Number(e.target.value))} 
                  className="w-full md:w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-[#005b9f] focus:outline-none" 
                />
                <p className="text-xs text-slate-500 mt-2">This break time will be deducted from the total worked hours (e.g., 60 minutes).</p>
              </div>
            </div>

            <button 
              onClick={handleSave} 
              disabled={isSaving} 
              className="flex items-center gap-2 bg-[#005b9f] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#004b87] transition-colors disabled:opacity-50 shadow-md"
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} 
              Save Settings
            </button>
          </div>
        )}
      </div>
    </div>
  );
}