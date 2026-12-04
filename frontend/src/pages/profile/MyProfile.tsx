import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DocumentsModal from '../../components/DocumentsModal';
import {
  User, Mail, Building2, Briefcase, CreditCard, Edit3, Send, CheckCircle2, XCircle, Clock, Lock, Landmark, Users, Upload, AlertTriangle, GraduationCap, Globe, FileText, Sparkles, Heart, BriefcaseBusiness, MapPin, IdCard, ShieldCheck, Camera
} from 'lucide-react';

// ============================================================
// INTERFACES
// ============================================================
interface PreviousEmployment {
  jobTitle: string;
  companyName: string;
  startDate: string;
  endDate: string;
  reasonForLeaving: string;
}

interface Skill {
  skillName: string;
  proficiency: string;
  yearsOfExperience: number | null;
}

interface Language {
  language: string;
  proficiency: string;
}

interface Employee {
  id: number;
  companyName: string;
  branchName: string | null;
  departmentName: string | null;
  designationName: string | null;
  gradeName: string | null;
  reportingPersons: { id: number; name: string; level: number }[];
  bankDetails: { bankName: string; branchName: string; accountNumber: string; accountHolderName: string }[];
  emergencyContacts: { contactName: string; relationship: string; phoneNumber: string; address: string }[];
  previousEmployments: PreviousEmployment[];
  skills: Skill[];
  languages: Language[];
  empNo: string;
  firstName: string;
  lastName: string;
  fullName: string | null;
  email: string;
  mobile: string;
  dateOfBirth: string;
  dateOfJoining: string;
  employmentType: string;
  epfNo: string;
  etfNo: string;
  nic: string;
  photoUrl: string | null;
  active: boolean;

  gender: string | null;
  maritalStatus: string | null;
  nationality: string | null;
  religion: string | null;
  race: string | null;
  bloodGroup: string | null;

  totalExperienceYears: number | null;
  highestEducationLevel: string | null;

  passportNo: string | null;
  passportExpiry: string | null;
  drivingLicenseNo: string | null;
  drivingLicenseCategory: string | null;

  age: number | null;
  experienceAtCompany: string | null;
  yearsToRetirement: number | null;
}

interface ChangeRequest {
  id: number;
  changeType: string;
  requestData: string;
  status: string;
  currentApproverName: string | null;
  adminComment: string | null;
  requestedAt: string;
  employeeName?: string;
  empNo?: string;
}

// ============================================================
// HELPERS
// ============================================================
const EDUCATION_LABELS: Record<string, string> = {
  PRIMARY: 'Primary / Grade 8', OL: 'Ordinary Level (O/L)', AL: 'Advanced Level (A/L)',
  CERTIFICATE: 'Certificate', DIPLOMA: 'Diploma', HND: 'Higher National Diploma',
  DEGREE: "Bachelor's Degree", PGDIPLOMA: 'Postgraduate Diploma', MASTERS: "Master's Degree",
  MPHIL: 'MPhil', PHD: 'PhD / Doctorate', PROFESSIONAL: 'Professional Qualification',
};

const PROFICIENCY_LABELS: Record<string, string> = {
  BEGINNER: 'Beginner', INTERMEDIATE: 'Intermediate', EXPERT: 'Expert',
};

const GENDER_LABELS: Record<string, string> = {
  MALE: 'Male', FEMALE: 'Female', OTHER: 'Other',
};

const MARITAL_LABELS: Record<string, string> = {
  SINGLE: 'Single', MARRIED: 'Married', DIVORCED: 'Divorced', WIDOWED: 'Widowed',
};

const formatDate = (d: string | null | undefined) => {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch { return d; }
};

const labelClass = "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";
const inputClass = "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-[#005b9f] focus:outline-none focus:ring-1 focus:ring-[#005b9f] disabled:bg-slate-50 disabled:text-slate-500";

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function MyProfile() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isSuperAdmin = user.roles?.includes('SUPER_ADMIN'); // ðŸ†• Super Admin Check

  const [profile, setProfile] = useState<Employee | null>(null);
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<ChangeRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'PERSONAL' | 'REQUESTS' | 'DOCUMENTS' | 'READONLY'>('PERSONAL');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [docsModalOpen, setDocsModalOpen] = useState(false);

  // Editable fields
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [emergencyContacts, setEmergencyContacts] = useState<Employee['emergencyContacts']>([]);
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Change request form
  const [bankForm, setBankForm] = useState({ bankName: '', branchName: '', accountNumber: '', accountHolderName: '' });
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  const fetchAll = async () => {
    if (!user.employeeId) {
      setLoading(false);
      setErrorMsg("You are logged in as a System Administrator. 'My Profile' is only available for Employee accounts.");
      return;
    }
    try {
      const [pRes, rRes, aRes] = await Promise.all([
        axiosClient.get('/profile/me'),
        axiosClient.get('/profile/my-change-requests'),
        axiosClient.get('/profile/pending-approvals')
      ]);
      const p: Employee = pRes.data;
      setProfile(p);
      setMobile(p.mobile || '');
      setEmail(p.email || '');
      setPhotoUrl(p.photoUrl || '');
      setEmergencyContacts(p.emergencyContacts || []);
      setRequests(rRes.data);
      setPendingApprovals(aRes.data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Failed to load profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setUploading(true);
    try {
      const res = await axiosClient.post('/files/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPhotoUrl(res.data.url);
    } catch (err) {
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const savePersonalInfo = async () => {
    setSaving(true);
    try {
      await axiosClient.put('/profile/me', { mobile, email, emergencyContacts, photoUrl });
      alert('Profile updated successfully!');
      fetchAll();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const addEmergency = () => setEmergencyContacts([...emergencyContacts, { contactName: '', relationship: '', phoneNumber: '', address: '' }]);
  const removeEmergency = (i: number) => setEmergencyContacts(emergencyContacts.filter((_, idx) => idx !== i));
  const updateEmergency = (i: number, field: string, value: string) => {
    const arr = [...emergencyContacts];
    (arr[i] as any)[field] = value;
    setEmergencyContacts(arr);
  };

  const submitBankChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestSubmitting(true);
    try {
      await axiosClient.post('/profile/change-requests', { changeType: 'BANK_DETAIL', data: bankForm });
      alert('Bank change request submitted!');
      setBankForm({ bankName: '', branchName: '', accountNumber: '', accountHolderName: '' });
      fetchAll();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setRequestSubmitting(false);
    }
  };

  const approveOrReject = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    const comment = prompt(`Enter ${status === 'APPROVED' ? 'approval' : 'rejection'} comment (optional):`);
    try {
      await axiosClient.put(`/profile/change-requests/${id}/approve`, { status, adminComment: comment || null });
      fetchAll();
    } catch (err) { alert('Action failed'); }
  };

  const statusBadge = (s: string) => {
    if (s === 'APPROVED') return <span className="bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 w-max"><CheckCircle2 className="h-3 w-3" /> Approved</span>;
    if (s === 'REJECTED') return <span className="bg-red-100 text-red-700 border border-red-200 px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 w-max"><XCircle className="h-3 w-3" /> Rejected</span>;
    return <span className="bg-amber-100 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 w-max"><Clock className="h-3 w-3" /> Pending</span>;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#005b9f] mx-auto"></div>
        <p className="mt-4 text-slate-500 text-sm font-medium">Loading your profile...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="max-w-2xl mx-auto mt-12">
        <div className="bg-orange-50 border border-orange-200 p-6 rounded-xl shadow-sm flex items-start gap-4">
          <div className="bg-orange-100 p-3 rounded-full flex-shrink-0"><AlertTriangle className="h-6 w-6 text-[#f97316]" /></div>
          <div>
            <h2 className="text-lg font-bold text-orange-800 mb-1">Profile Not Available</h2>
            <p className="text-sm text-orange-700">{errorMsg}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return <div className="p-10 text-center text-gray-500">No profile data.</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">

      {/* ðŸš€ HEADER PROFILE CARD ðŸš€ */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden relative">
        {/* Dark Blue Banner */}
        <div className="h-48 bg-gradient-to-r from-[#003366] to-[#1e5a96] relative">
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
        </div>

        <div className="px-6 sm:px-12 pb-8 flex flex-col sm:flex-row gap-6 sm:gap-8 items-center sm:items-end -mt-20 sm:-mt-16 relative z-10">
          {/* Avatar */}
          <div className="h-36 w-36 sm:h-44 sm:w-44 rounded-full bg-white p-2 shadow-2xl shrink-0 relative group">
            <div className="h-full w-full rounded-full overflow-hidden bg-slate-100 flex items-center justify-center border-4 border-slate-50">
              {profile.photoUrl ? (
                <img src={profile.photoUrl} className="h-full w-full object-cover" alt="Profile" />
              ) : (
                <User className="h-16 w-16 text-slate-300" />
              )}
            </div>
            {/* Camera Icon Overlay */}
            <label
              className={`absolute bottom-1 right-1 p-2 bg-[#f97316] text-white rounded-full transition-colors shadow-lg border-2 border-white ${uploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-[#ea580c]'
                }`}
              title={uploading ? 'Uploading photo...' : 'Change profile photo'}
            >
              {uploading ? (
                <span className="text-[10px] font-bold">...</span>
              ) : (
                <Camera className="h-4 w-4" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>

          {/* Info */}
          <div className="flex-1 text-center sm:text-left mb-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {profile.fullName || `${profile.firstName} ${profile.lastName}`}
            </h1>
            <p className="text-[#f97316] font-bold text-lg mt-1 tracking-wide">
              {profile.designationName || 'No Designation'}
            </p>

            {/* Badges */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                <IdCard className="h-4 w-4 text-[#005b9f]" /> {profile.empNo}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                <Mail className="h-4 w-4 text-[#005b9f]" /> {profile.email}
              </span>

              {/* ðŸ†• Company / Global Access Logic */}
              {isSuperAdmin ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200">
                  <Globe className="h-4 w-4 text-indigo-600" /> Global Access
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                  <Building2 className="h-4 w-4 text-[#005b9f]" /> {profile.companyName}
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                <MapPin className="h-4 w-4 text-[#005b9f]" /> {profile.branchName || 'Head Office'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ðŸš€ TABS NAVIGATION ðŸš€ */}
      <div className="flex overflow-x-auto bg-white border border-slate-200 rounded-2xl shadow-sm custom-scrollbar">
        {[
          { key: 'PERSONAL', label: 'Personal Info', icon: Edit3 },
          { key: 'REQUESTS', label: 'Change Requests', icon: Send },
          { key: 'DOCUMENTS', label: 'Documents', icon: FileText },
          { key: 'READONLY', label: 'Employment Details', icon: Lock }
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key as any)}
            className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 px-6 py-4 font-bold text-sm transition-all border-b-[3px] whitespace-nowrap ${activeTab === t.key
                ? 'border-[#f97316] text-[#f97316] bg-orange-50/30'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* ===== PERSONAL INFO TAB ===== */}
      {activeTab === 'PERSONAL' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-2 bg-blue-100 text-[#005b9f] rounded-lg"><Mail className="h-5 w-5" /></div>
              <h3 className="text-base font-bold text-slate-800">Contact Information</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={labelClass}>Email Address</label>
                <input value={email} onChange={e => setEmail(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Mobile Number</label>
                <input value={mobile} onChange={e => setMobile(e.target.value)} className={inputClass} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 text-[#f97316] rounded-lg"><Users className="h-5 w-5" /></div>
                <h3 className="text-base font-bold text-slate-800">Emergency Contacts</h3>
              </div>
            </div>
            <div className="p-6 space-y-4">
              {emergencyContacts.length === 0 && <p className="text-sm text-slate-500 italic">No emergency contacts added yet.</p>}
              {emergencyContacts.map((c, i) => (
                <div key={i} className="flex flex-col md:flex-row items-end gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1 w-full">
                    <div><label className={labelClass}>Name</label><input placeholder="Name" value={c.contactName} onChange={e => updateEmergency(i, 'contactName', e.target.value)} className={inputClass} /></div>
                    <div><label className={labelClass}>Relationship</label><input placeholder="Relation" value={c.relationship} onChange={e => updateEmergency(i, 'relationship', e.target.value)} className={inputClass} /></div>
                    <div><label className={labelClass}>Phone</label><input placeholder="Phone" value={c.phoneNumber} onChange={e => updateEmergency(i, 'phoneNumber', e.target.value)} className={inputClass} /></div>
                    <div><label className={labelClass}>Address</label><input placeholder="Address" value={c.address} onChange={e => updateEmergency(i, 'address', e.target.value)} className={inputClass} /></div>
                  </div>
                  <button onClick={() => removeEmergency(i)} className="p-2.5 text-rose-500 hover:bg-rose-100 rounded-lg transition-colors mb-1"><XCircle className="h-5 w-5" /></button>
                </div>
              ))}
              <button onClick={addEmergency} className="inline-flex items-center gap-1.5 text-sm text-[#005b9f] font-bold hover:text-[#003366] transition-colors mt-2 bg-blue-50 px-4 py-2 rounded-lg">
                + Add Emergency Contact
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button onClick={savePersonalInfo} disabled={saving} className="inline-flex items-center gap-2 px-8 py-3 bg-[#f97316] text-white text-sm font-bold rounded-xl shadow-md shadow-orange-500/20 hover:bg-[#ea580c] disabled:opacity-50 transition-all active:scale-95">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ===== CHANGE REQUESTS TAB ===== */}
      {activeTab === 'REQUESTS' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* Bank Form */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-2 bg-blue-100 text-[#005b9f] rounded-lg"><Landmark className="h-5 w-5" /></div>
              <h3 className="text-base font-bold text-slate-800">Request Bank Detail Change</h3>
            </div>
            <div className="p-6">
              <p className="text-xs text-slate-500 font-medium mb-4 flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> This change will go through the approval chain (Level 1 â†’ Level 2 â†’ HR).</p>
              <form onSubmit={submitBankChange} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div><label className={labelClass}>Bank Name</label><input required placeholder="Bank Name" value={bankForm.bankName} onChange={e => setBankForm({ ...bankForm, bankName: e.target.value })} className={inputClass} /></div>
                <div><label className={labelClass}>Branch</label><input required placeholder="Branch" value={bankForm.branchName} onChange={e => setBankForm({ ...bankForm, branchName: e.target.value })} className={inputClass} /></div>
                <div><label className={labelClass}>Account No</label><input required placeholder="Account No" value={bankForm.accountNumber} onChange={e => setBankForm({ ...bankForm, accountNumber: e.target.value })} className={inputClass} /></div>
                <div><label className={labelClass}>Account Holder</label><input required placeholder="Account Holder Name" value={bankForm.accountHolderName} onChange={e => setBankForm({ ...bankForm, accountHolderName: e.target.value })} className={inputClass} /></div>
                <div className="md:col-span-4 flex justify-end mt-2">
                  <button type="submit" disabled={requestSubmitting} className="px-6 py-2.5 bg-[#005b9f] text-white text-sm font-bold rounded-lg hover:bg-[#004b87] disabled:opacity-50 transition-all">
                    {requestSubmitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* My Requests Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-2 bg-slate-200 text-slate-600 rounded-lg"><Clock className="h-5 w-5" /></div>
              <h3 className="text-base font-bold text-slate-800">My Change Requests</h3>
            </div>
            <div className="p-0">
              {requests.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 italic">No requests submitted yet.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-6 py-3 font-bold">Type</th>
                      <th className="px-6 py-3 font-bold">Status</th>
                      <th className="px-6 py-3 font-bold">Current Approver</th>
                      <th className="px-6 py-3 font-bold">Requested On</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map(r => (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4 font-bold text-slate-800">{r.changeType}</td>
                        <td className="px-6 py-4">{statusBadge(r.status)}</td>
                        <td className="px-6 py-4 text-slate-600 font-medium">{r.currentApproverName || '-'}</td>
                        <td className="px-6 py-4 text-slate-500 font-medium">{new Date(r.requestedAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Pending Approvals Table */}
          {pendingApprovals.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-indigo-50/50 flex items-center gap-3">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><CheckCircle2 className="h-5 w-5" /></div>
                <h3 className="text-base font-bold text-slate-800">Pending My Approval</h3>
              </div>
              <div className="p-0">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-6 py-3 font-bold">Employee</th>
                      <th className="px-6 py-3 font-bold">Type</th>
                      <th className="px-6 py-3 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingApprovals.map(r => (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4 font-bold text-slate-800">{r.employeeName} <span className="text-xs font-medium text-slate-500">({r.empNo})</span></td>
                        <td className="px-6 py-4 text-slate-700 font-medium">{r.changeType}</td>
                        <td className="px-6 py-4 text-right flex justify-end gap-2">
                          <button onClick={() => approveOrReject(r.id, 'APPROVED')} className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors">Approve</button>
                          <button onClick={() => approveOrReject(r.id, 'REJECTED')} className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors">Reject</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== MY DOCUMENTS TAB ===== */}
      {activeTab === 'DOCUMENTS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="max-w-xl mx-auto">
            <div className="inline-flex p-6 bg-blue-50 text-[#005b9f] rounded-full mb-6 relative">
              <FileText className="h-12 w-12 relative z-10" />
              <div className="absolute inset-0 bg-blue-200/50 rounded-full blur-xl scale-125"></div>
            </div>
            <h3 className="text-2xl font-extrabold text-slate-800 mb-3 tracking-tight">My Documents</h3>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed font-medium">
              Upload and manage your personal and professional documents such as NIC, Passport, Educational Certificates, and Employment Contracts. Once uploaded, HR will verify your documents.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 mb-8 text-left">
              <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#f97316]" /> Accepted Document Types</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600 font-medium">
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> National ID (NIC)</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Passport</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Driving License</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Birth Certificate</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Degree / Diploma</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Employment Contract</div>
              </div>
            </div>

            <button onClick={() => setDocsModalOpen(true)} className="inline-flex items-center gap-2 bg-[#005b9f] text-white px-8 py-3 rounded-xl hover:bg-[#004b87] font-bold shadow-md shadow-blue-900/20 transition-all active:scale-95">
              <Upload className="h-5 w-5" /> Manage Documents
            </button>
          </div>
        </div>
      )}

      {/* ===== READ-ONLY TAB (EMPLOYMENT DETAILS) ===== */}
      {activeTab === 'READONLY' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">

          {/* Organization Info */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-2 bg-blue-100 text-[#005b9f] rounded-lg"><Building2 className="h-5 w-5" /></div>
              <h3 className="text-base font-bold text-slate-800">Organization Details</h3>
            </div>
            <div className="p-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {/* ðŸ†• Organization Detail Company Fix */}
              <InfoItem label="Company" value={isSuperAdmin ? 'Global Access (All Companies)' : profile.companyName} />
              <InfoItem label="Branch" value={profile.branchName || '-'} />
              <InfoItem label="Department" value={profile.departmentName || '-'} />
              <InfoItem label="Designation" value={profile.designationName || '-'} />
              <InfoItem label="Grade" value={profile.gradeName || '-'} />
              <InfoItem label="Emp Type" value={profile.employmentType.replace('_', ' ')} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Employment Info */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><BriefcaseBusiness className="h-5 w-5" /></div>
                <h3 className="text-base font-bold text-slate-800">Employment Info</h3>
              </div>
              <div className="p-6 grid grid-cols-2 gap-y-6 gap-x-4">
                <InfoItem label="Emp No" value={profile.empNo} mono />
                <InfoItem label="NIC" value={profile.nic || '-'} mono />
                <InfoItem label="EPF No" value={profile.epfNo || '-'} mono />
                <InfoItem label="ETF No" value={profile.etfNo || '-'} mono />
                <InfoItem label="Date of Birth" value={formatDate(profile.dateOfBirth)} />
                <InfoItem label="Date of Joining" value={formatDate(profile.dateOfJoining)} />
              </div>
            </div>

            {/* Personal Details */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                <div className="p-2 bg-pink-100 text-pink-600 rounded-lg"><Heart className="h-5 w-5" /></div>
                <h3 className="text-base font-bold text-slate-800">Personal Details</h3>
              </div>
              <div className="p-6 grid grid-cols-2 gap-y-6 gap-x-4">
                <InfoItem label="Age" value={profile.age != null ? `${profile.age} years` : '-'} />
                <InfoItem label="Gender" value={profile.gender ? GENDER_LABELS[profile.gender] || profile.gender : '-'} />
                <InfoItem label="Marital Status" value={profile.maritalStatus ? MARITAL_LABELS[profile.maritalStatus] || profile.maritalStatus : '-'} />
                <InfoItem label="Nationality" value={profile.nationality || '-'} />
                <InfoItem label="Religion" value={profile.religion || '-'} />
                <InfoItem label="Blood Group" value={profile.bloodGroup || '-'} />
              </div>
            </div>
          </div>

          {/* ðŸš€ BANK DETAILS (Styled like the screenshot) ðŸš€ */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-2 bg-cyan-100 text-cyan-600 rounded-lg"><CreditCard className="h-5 w-5" /></div>
              <h3 className="text-base font-bold text-slate-800">Bank Details</h3>
            </div>
            <div className="p-6">
              {profile.bankDetails.length === 0 ? (
                <p className="text-sm text-slate-500 italic">No bank details on file.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {profile.bankDetails.map((b, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                      {/* Blue Header */}
                      <div className="bg-[#005b9f] px-5 py-4 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white/20 rounded-lg"><Landmark className="h-5 w-5 text-white" /></div>
                          <h4 className="text-white font-bold text-lg">{b.bankName}</h4>
                        </div>
                        <span className="bg-white text-[#005b9f] text-[10px] font-extrabold px-2.5 py-1 rounded-md shadow-sm uppercase tracking-wide">Default</span>
                      </div>

                      {/* Body */}
                      <div className="p-5 flex-1 grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Account Holder</p>
                          <p className="text-sm font-bold text-slate-800">{b.accountHolderName}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Branch</p>
                          <p className="text-sm font-bold text-slate-800">{b.branchName}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Account Number</p>
                          <p className="text-lg font-mono font-bold text-[#005b9f] tracking-wider">{b.accountNumber}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-[#005b9f] font-bold mt-6 flex items-center gap-1.5 bg-blue-50 p-3 rounded-lg w-max">
                <AlertTriangle className="h-3.5 w-3.5" /> To change bank details, please use the "Change Requests" tab.
              </p>
            </div>
          </div>

          {/* Education & Docs */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-2 bg-orange-100 text-[#f97316] rounded-lg"><GraduationCap className="h-5 w-5" /></div>
              <h3 className="text-base font-bold text-slate-800">Education & Documents</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <InfoItem label="Highest Education" value={profile.highestEducationLevel ? EDUCATION_LABELS[profile.highestEducationLevel] || profile.highestEducationLevel : '-'} />
              <InfoItem label="Total Experience" value={profile.totalExperienceYears != null ? `${profile.totalExperienceYears} years` : '-'} />
              <InfoItem label="Passport No" value={profile.passportNo || '-'} mono />
              <InfoItem label="Driving License" value={profile.drivingLicenseNo || '-'} mono />
            </div>
          </div>

          {/* Previous Employments */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className="p-2 bg-slate-200 text-slate-600 rounded-lg"><Briefcase className="h-5 w-5" /></div>
              <h3 className="text-base font-bold text-slate-800">Previous Employments</h3>
            </div>
            <div className="p-0">
              {(!profile.previousEmployments || profile.previousEmployments.length === 0) ? (
                <p className="p-6 text-sm text-slate-500 italic">No previous employments recorded.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-6 py-4 font-bold">Job Title</th>
                      <th className="px-6 py-4 font-bold">Company</th>
                      <th className="px-6 py-4 font-bold">Duration</th>
                      <th className="px-6 py-4 font-bold">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {profile.previousEmployments.map((prev, i) => (
                      <tr key={i} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4 font-bold text-slate-800">{prev.jobTitle || '-'}</td>
                        <td className="px-6 py-4 text-slate-700 font-medium">{prev.companyName || '-'}</td>
                        <td className="px-6 py-4 text-slate-500 text-xs font-medium">{formatDate(prev.startDate)} - {formatDate(prev.endDate)}</td>
                        <td className="px-6 py-4 text-slate-500 text-xs font-medium">{prev.reasonForLeaving || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Skills & Languages & Reporting */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#f97316]" /> Skills</h3>
                {(!profile.skills || profile.skills.length === 0) ? <p className="text-sm text-slate-500 italic">No skills recorded.</p> : (
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((s, i) => (
                      <span key={i} className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1.5 rounded-lg text-xs font-bold">
                        {s.skillName} <span className="text-indigo-300">â€¢</span> {PROFICIENCY_LABELS[s.proficiency] || s.proficiency} {s.yearsOfExperience != null && `(${s.yearsOfExperience}y)`}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Globe className="h-4 w-4 text-teal-500" /> Languages</h3>
                {(!profile.languages || profile.languages.length === 0) ? <p className="text-sm text-slate-500 italic">No languages recorded.</p> : (
                  <div className="flex flex-wrap gap-2">
                    {profile.languages.map((l, i) => (
                      <span key={i} className="inline-flex items-center gap-1 bg-teal-50 text-teal-700 border border-teal-100 px-3 py-1.5 rounded-lg text-xs font-bold">
                        {l.language} <span className="text-teal-300">â€¢</span> {PROFICIENCY_LABELS[l.proficiency] || l.proficiency}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Users className="h-4 w-4 text-[#005b9f]" /> Reporting Persons</h3>
                {profile.reportingPersons.length === 0 ? <p className="text-sm text-slate-500 italic">No reporting persons assigned.</p> : (
                  <div className="flex flex-col gap-2">
                    {profile.reportingPersons.map(rp => (
                      <div key={rp.id} className="flex items-center gap-2 text-sm bg-slate-50 border border-slate-100 p-2 rounded-lg">
                        <span className="bg-[#005b9f] text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase">L{rp.level}</span>
                        <span className="font-bold text-slate-700">{rp.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Documents Modal */}
      {docsModalOpen && (
        <DocumentsModal employeeId={null} canVerify={false} canUpload={true} onClose={() => setDocsModalOpen(false)} />
      )}
    </div>
  );
}

// ============================================================
// SMALL HELPER COMPONENT
// ============================================================
function InfoItem({ label, value, mono = false }: { label: string; value: string | number | null | undefined; mono?: boolean; }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-sm font-bold text-slate-800 ${mono ? 'font-mono' : ''}`}>{value ?? '-'}</p>
    </div>
  );
}
