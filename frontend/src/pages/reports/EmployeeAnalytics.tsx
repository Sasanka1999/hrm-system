import { useEffect, useMemo, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Users, UserCheck, Calendar, AlertTriangle, Briefcase,
  GraduationCap, TrendingUp, PieChart as PieChartIcon, Sparkles, Globe, MapPin, Loader2
} from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';

// ============================================================
// COLORS & LABELS
// ============================================================
const GENDER_COLORS = ['#6366f1', '#ec4899', '#8b5cf6']; // Indigo, Pink, Violet
const AGE_COLORS = ['#93c5fd', '#60a5fa', '#3b82f6', '#2563eb', '#1d4ed8', '#1e40af', '#1e3a8a', '#0f172a', '#475569'];
const EDU_COLORS = ['#4f46e5', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#eab308', '#6366f1', '#14b8a6', '#f97316', '#84cc16'];
const RET_COLORS = ['#ef4444', '#f59e0b', '#eab308', '#06b6d4', '#10b981', '#8b5cf6'];
const SKILL_COLORS = ['#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe'];
const BRANCH_COLORS = ['#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd'];

const EDUCATION_LABELS: Record<string, string> = {
  PRIMARY: 'Primary', OL: 'O/L', AL: 'A/L', CERTIFICATE: 'Certificate',
  DIPLOMA: 'Diploma', HND: 'HND', DEGREE: "Bachelor's", PGDIPLOMA: 'PG Diploma',
  MASTERS: "Master's", MPHIL: 'MPhil', PHD: 'PhD', PROFESSIONAL: 'Professional',
};

const EMPLOYMENT_LABELS: Record<string, string> = {
  FULL_TIME: 'Full Time', PART_TIME: 'Part Time', CONTRACT: 'Contract',
};

export default function EmployeeAnalytics() {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosClient.get('/reports/employee-analytics')
      .then(res => setAnalyticsData(res.data))
      .catch(err => console.error('Analytics load failed:', err))
      .finally(() => setLoading(false));
  }, []);

  // ============================================================
  // MAP BACKEND DATA TO CHART FORMATS
  // ============================================================
  const analytics = useMemo(() => {
    if (!analyticsData) {
      return {
        total: 0, maleCount: 0, femaleCount: 0, avgAge: 0, retirementRisk: 0,
        genderData: [], ageData: [], deptData: [], eduData: [], empTypeData: [], retirementData: [],
        topSkills: [], langData: [], branchData: [],
      };
    }

    return {
      total: analyticsData.totalEmployees,
      maleCount: analyticsData.maleCount,
      femaleCount: analyticsData.femaleCount,
      avgAge: analyticsData.avgAge,
      retirementRisk: analyticsData.retirementRisk,

      genderData: analyticsData.genderDistribution.filter((d: any) => d.value > 0),
      ageData: analyticsData.ageDistribution.map((d: any) => ({ range: d.name, count: d.value })),
      deptData: analyticsData.departmentBreakdown,
      eduData: analyticsData.educationDistribution.map((d: any) => ({
        name: EDUCATION_LABELS[d.name] || d.name, value: d.value,
      })),
      empTypeData: analyticsData.employmentTypeDistribution.map((d: any) => ({
        name: EMPLOYMENT_LABELS[d.name] || d.name, value: d.value,
      })),
      retirementData: analyticsData.retirementForecast.map((d: any) => ({ range: d.name, count: d.value })),

      topSkills: analyticsData.topSkills.map((d: any) => ({ name: d.name, count: d.value })),
      langData: analyticsData.languageDistribution.map((d: any) => ({ name: d.name, value: d.value })),
      branchData: analyticsData.branchDistribution.map((d: any) => ({ name: d.name, count: d.value })),
    };
  }, [analyticsData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin mb-3" />
        <p className="text-sm">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
            <TrendingUp className="h-6 w-6" />
          </div>
          Employee Analytics
        </h1>
        <p className="text-gray-500 text-sm mt-2 ml-11">
          Insights and statistics about your workforce.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Employees" value={analytics.total} icon={<Users className="h-6 w-6" />} color="indigo" />
        <KpiCard title="Average Age" value={`${analytics.avgAge} yrs`} icon={<Calendar className="h-6 w-6" />} color="emerald" />
        <KpiCard title="Male / Female" value={`${analytics.maleCount}M / ${analytics.femaleCount}F`} icon={<UserCheck className="h-6 w-6" />} color="violet" />
        <KpiCard title="Retirement Risk (55+)" value={analytics.retirementRisk} icon={<AlertTriangle className="h-6 w-6" />} color="rose" />
      </div>

      {/* Row 1: Gender & Age */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Gender Distribution" icon={<PieChartIcon className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={analytics.genderData} cx="50%" cy="50%" labelLine={false}
                label={(p: any) => `${p.name}: ${((p.percent ?? 0) * 100).toFixed(0)}%`}
                outerRadius={90} innerRadius={50} dataKey="value">
                {analytics.genderData.map((_: any, i: number) => <Cell key={i} fill={GENDER_COLORS[i % GENDER_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Age Distribution" icon={<Calendar className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={analytics.ageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {analytics.ageData.map((_: any, i: number) => <Cell key={i} fill={AGE_COLORS[i % AGE_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 2: Department & Education */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Department Distribution" icon={<Briefcase className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.deptData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} width={110} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Bar dataKey="count" fill="#4f46e5" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Education Level" icon={<GraduationCap className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={analytics.eduData} cx="50%" cy="50%" labelLine={false}
                label={(p: any) => `${p.name} (${p.value})`} outerRadius={90} innerRadius={40} dataKey="value">
                {analytics.eduData.map((_: any, i: number) => <Cell key={i} fill={EDU_COLORS[i % EDU_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 3: Employment & Retirement */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Employment Type" icon={<TrendingUp className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={analytics.empTypeData} cx="50%" cy="50%" labelLine={false}
                label={(p: any) => `${p.name}: ${((p.percent ?? 0) * 100).toFixed(0)}%`} outerRadius={90} dataKey="value">
                {analytics.empTypeData.map((_: any, i: number) => <Cell key={i} fill={['#4f46e5', '#10b981', '#f59e0b'][i % 3]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Retirement Forecast" icon={<AlertTriangle className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={analytics.retirementData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="range" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {analytics.retirementData.map((_: any, i: number) => <Cell key={i} fill={RET_COLORS[i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 4: Skills & Languages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Top 10 Skills" icon={<Sparkles className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.topSkills} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} width={100} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {analytics.topSkills.map((_: any, i: number) => <Cell key={i} fill={SKILL_COLORS[i % SKILL_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Language Proficiency" icon={<Globe className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={analytics.langData} cx="50%" cy="50%" labelLine={false}
                label={(p: any) => `${p.name} (${p.value})`} outerRadius={90} dataKey="value">
                {analytics.langData.map((_: any, i: number) => <Cell key={i} fill={['#0d9488', '#14b8a6', '#5eead4', '#99f6e4', '#ccfbf1'][i % 5]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 5: Branch Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Branch Distribution" icon={<MapPin className="h-4 w-4" />}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.branchData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} width={110} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Bar dataKey="count" fill="#0ea5e9" radius={[0, 6, 6, 0]}>
                {analytics.branchData.map((_: any, i: number) => <Cell key={i} fill={BRANCH_COLORS[i % BRANCH_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        
        {/* Empty space to maintain 2-column layout on large screens */}
        <div className="hidden lg:block"></div>
      </div>

      {/* Department Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
          <div className="p-1.5 bg-indigo-100 text-indigo-600 rounded-md">
            <Briefcase className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-slate-800">Department Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-5 py-3 font-semibold">Department</th>
                <th className="px-5 py-3 font-semibold text-right">Total</th>
                <th className="px-5 py-3 font-semibold text-right">Male</th>
                <th className="px-5 py-3 font-semibold text-right">Female</th>
                <th className="px-5 py-3 font-semibold text-right">Avg Age</th>
                <th className="px-5 py-3 font-semibold text-right">Avg Experience</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.deptData.map((d: any, i: number) => (
                <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-3 font-semibold text-slate-800">{d.name}</td>
                  <td className="px-5 py-3 text-right font-bold text-indigo-600">{d.count}</td>
                  <td className="px-5 py-3 text-right text-slate-700">{d.male}</td>
                  <td className="px-5 py-3 text-right text-slate-700">{d.female}</td>
                  <td className="px-5 py-3 text-right text-slate-700">{d.avgAge || '-'}</td>
                  <td className="px-5 py-3 text-right text-slate-700">{d.avgExperience || '-'}</td>
                </tr>
              ))}
              {analytics.deptData.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400 italic">
                    No department data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SUB COMPONENTS
// ============================================================
function KpiCard({ title, value, icon, color }: {
  title: string; value: any; icon: React.ReactNode;
  color: 'indigo' | 'emerald' | 'violet' | 'rose';
}) {
  const colorMap = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    violet: 'bg-violet-50 text-violet-600 border-violet-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
  };
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className={`p-3 rounded-xl border ${colorMap[color]}`}>{icon}</div>
      <div>
        <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">{title}</p>
        <p className="text-2xl font-bold text-slate-800 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function ChartCard({ title, icon, children }: {
  title: string; icon: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
        <div className="p-1.5 bg-indigo-100 text-indigo-600 rounded-md">
          {icon}
        </div>
        <h2 className="text-sm font-bold text-slate-800">{title}</h2>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}