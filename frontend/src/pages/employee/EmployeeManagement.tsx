import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import DocumentsModal from '../../components/DocumentsModal';
import SalaryStructureModal from '../../components/SalaryStructureModal';
import EmployeeFinancesModal from '../../components/EmployeeFinancesModal';
import BulkUploadModal from '../../components/BulkUploadModal';
import EmployeeMovementsModal from '../../components/EmployeeMovementsModal';
import {
  Plus, UserCircle, Pencil, Trash2, Phone, Landmark, Briefcase, Globe, Sparkles, FileText, DollarSign, Wallet, Upload, UserMinus, UserPlus, X, User, Building2, MapPin, GraduationCap, Save, Users, Activity, Download, Filter, UserX, UserCheck, LayoutDashboard, ShieldCheck, Mail, IdCard, Car } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

// ==========================================
// INTERFACES
// ==========================================
interface Company { id: number; code: string; name: string; }
interface Branch { id: number; name: string; companyId: number; }
interface Shift { id: number; name: string; code: string; companyId: number; }
interface Department { id: number; name: string; companyId: number; }
interface Designation { id: number; name: string; companyId: number; }
interface Grade { id: number; name: string; companyId: number; }
interface EmployeeType { id: number; name: string; }
interface EmploymentStatus { id: number; name: string; }

interface ReportingPerson { id: number; name: string; level: number; }
interface BankDetail { bankName: string; branchName: string; accountNumber: string; accountHolderName: string; }
interface EmergencyContact { contactName: string; relationship: string; phoneNumber: string; address: string; }
interface PreviousEmployment { jobTitle: string; companyName: string; startDate: string; endDate: string; reasonForLeaving: string; }
interface Skill { skillName: string; proficiency: string; yearsOfExperience: number | null; }
interface Language { language: string; proficiency: string; }

interface Employee {
  id: number;
  companyId: number; companyName: string;
  branchId: number | null; branchName: string | null;
  shiftId: number | null; shiftCode: string | null; shiftName: string | null;
  departmentId: number | null; departmentName: string | null;
  designationId: number | null; designationName: string | null;
  gradeId: number | null; gradeName: string | null;
  
  employeeTypeId: number | null; employeeTypeName: string | null;
  employmentStatusId: number | null; employmentStatusName: string | null;
  probationEndDate: string | null;
  probationExtended: boolean;

  salaryType: string;
  dailyRate: number | null;
  dailyTransportAllowance: number | null;

  reportingPersons: ReportingPerson[];
  bankDetails: BankDetail[];
  emergencyContacts: EmergencyContact[];
  previousEmployments: PreviousEmployment[];
  skills: Skill[];
  languages: Language[];
  empNo: string; firstName: string; lastName: string; title: string | null; fullName: string | null;
  email: string; mobile: string;
  dateOfBirth: string; dateOfJoining: string;
  employmentType: string;
  photoUrl: string | null;
  nic: string;
  active: boolean;
  employmentStatus?: string;
  epfNo: string; etfNo: string;
  gender: string | null; maritalStatus: string | null;
  nationality: string | null; religion: string | null;
  race: string | null; bloodGroup: string | null;
  totalExperienceYears: number | null; highestEducationLevel: string | null;
  passportNo: string | null; passportExpiry: string | null;
  drivingLicenseNo: string | null; drivingLicenseCategory: string | null;
  age: number | null;
  experienceAtCompany: string | null;
  yearsToRetirement: number | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
}

const labelClass = "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";
const inputClass = "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 font-medium shadow-sm transition-all focus:border-[#005b9f] focus:outline-none focus:ring-1 focus:ring-[#005b9f] disabled:opacity-60 disabled:bg-slate-50";

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [employeeTypes, setEmployeeTypes] = useState<EmployeeType[]>([]);
  const [employmentStatuses, setEmploymentStatuses] = useState<EmploymentStatus[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const confirm = useConfirm();

  const [activeSection, setActiveSection] = useState('organization'); 
  const [filterCompanyId, setFilterCompanyId] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Modals State
  const [resignEmp, setResignEmp] = useState<Employee | null>(null);
  const [resignReason, setResignReason] = useState('');
  const [lastWorkingDate, setLastWorkingDate] = useState('');
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [docsModalEmpId, setDocsModalEmpId] = useState<number | null>(null);
  const [docsModalEmpName, setDocsModalEmpName] = useState('');
  const [salaryModalOpen, setSalaryModalOpen] = useState(false);
  const [salaryModalEmpId, setSalaryModalEmpId] = useState<number | null>(null);
  const [salaryModalEmpName, setSalaryModalEmpName] = useState('');
  const [salaryModalEmpNo, setSalaryModalEmpNo] = useState('');
  const [financesModalOpen, setFinancesModalOpen] = useState(false);
  const [financesEmpId, setFinancesEmpId] = useState<number | null>(null);
  const [financesEmpName, setFinancesEmpName] = useState('');
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [movementsModalEmp, setMovementsModalEmp] = useState<Employee | null>(null);

  // Form State
  const [companyId, setCompanyId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [designationId, setDesignationId] = useState('');
  const [gradeId, setGradeId] = useState('');
  const [employeeTypeId, setEmployeeTypeId] = useState('');
  const [employmentStatusId, setEmploymentStatusId] = useState('');
  const [probationEndDate, setProbationEndDate] = useState('');
  const [probationExtended, setProbationExtended] = useState(false);
  const [empNo, setEmpNo] = useState('');
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [title, setTitle] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [dateOfJoining, setDateOfJoining] = useState('');
  const [employmentType, setEmploymentType] = useState('FULL_TIME');
  const [photoUrl, setPhotoUrl] = useState('');
  const [nic, setNic] = useState('');
  const [epfNo, setEpfNo] = useState('');
  const [etfNo, setEtfNo] = useState('');
  const [passportNo, setPassportNo] = useState('');
  const [passportExpiry, setPassportExpiry] = useState('');
  const [drivingLicenseNo, setDrivingLicenseNo] = useState('');
  const [drivingLicenseCategory, setDrivingLicenseCategory] = useState('');
  const [highestEducationLevel, setHighestEducationLevel] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [gender, setGender] = useState('');
  const [maritalStatus, setMaritalStatus] = useState('');
  const [nationality, setNationality] = useState('Sri Lankan');
  const [religion, setReligion] = useState('');
  const [race, setRace] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');

  // Salary Settings State
  const [salaryType, setSalaryType] = useState<'MONTHLY' | 'DAILY'>('MONTHLY');
  const [dailyRate, setDailyRate] = useState<number | ''>('');
  const [dailyTransportAllowance, setDailyTransportAllowance] = useState<number | ''>('');

  const [reportingPersonIds, setReportingPersonIds] = useState<string[]>([]);
  const [bankDetails, setBankDetails] = useState<BankDetail[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [previousEmployments, setPreviousEmployments] = useState<PreviousEmployment[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [uploading, setUploading] = useState(false);

  // Fuel Settings State
  const [fuelType, setFuelType] = useState('NONE');
  const [fixedFuelAmount, setFixedFuelAmount] = useState(0);
  const [ratePerKm, setRatePerKm] = useState(0);
  const [maxMonthlyLimit, setMaxMonthlyLimit] = useState(0);
  const [vehicleType, setVehicleType] = useState('PERSONAL'); 
  const [vehicleNo, setVehicleNo] = useState('');
  // Ã°Å¸â€ â€¢ Liters States
  const [fuelQuotaLiters, setFuelQuotaLiters] = useState(0);
  const [kmPerLiter, setKmPerLiter] = useState(0);

  const selectedCompany = companies.find(c => c.id === Number(companyId));
  const companyCode = selectedCompany ? selectedCompany.code : '';

  const fetchAllData = async () => {
    try {
      const [empRes, compRes, branchRes, shiftRes, deptRes, desigRes, gradeRes, typeRes, statusRes] = await Promise.all([
        axiosClient.get('/employees').catch(() => ({ data: [] })),
        axiosClient.get('/organization/companies').catch(() => ({ data: [] })),
        axiosClient.get('/organization/branches').catch(() => ({ data: [] })),
        axiosClient.get('/organization/shifts').catch(() => ({ data: [] })),
        axiosClient.get('/organization/departments').catch(() => ({ data: [] })),
        axiosClient.get('/organization/designations').catch(() => ({ data: [] })),
        axiosClient.get('/organization/grades').catch(() => ({ data: [] })),
        axiosClient.get('/employee-types').catch(() => ({ data: [] })),
        axiosClient.get('/employment-statuses').catch(() => ({ data: [] }))
      ]);
      
      setEmployees(Array.isArray(empRes.data) ? empRes.data.filter((e: any) => !e.deleted) : []);
      setCompanies(Array.isArray(compRes.data) ? compRes.data.filter((c: any) => !c.deleted) : []);
      setBranches(Array.isArray(branchRes.data) ? branchRes.data.filter((b: any) => !b.deleted) : []);
      setShifts(Array.isArray(shiftRes.data) ? shiftRes.data.filter((s: any) => !s.deleted) : []);
      setDepartments(Array.isArray(deptRes.data) ? deptRes.data.filter((d: any) => !d.deleted) : []);
      setDesignations(Array.isArray(desigRes.data) ? desigRes.data.filter((d: any) => !d.deleted) : []);
      setGrades(Array.isArray(gradeRes.data) ? gradeRes.data.filter((g: any) => !g.deleted) : []);
      setEmployeeTypes(Array.isArray(typeRes.data) ? typeRes.data : []);
      setEmploymentStatuses(Array.isArray(statusRes.data) ? statusRes.data : []);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchAllData(); }, []);

  const handleEmpNoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (editingId) { setEmpNo(e.target.value); return; }
    if (!companyCode) return;
    
    let val = e.target.value;
    let typedPart = val.startsWith(companyCode) ? val.substring(companyCode.length) : val;
    typedPart = typedPart.replace(/[^a-zA-Z0-9]/g, '').substring(0, 6);
    
    setEmpNo(companyCode + typedPart);
  };

  const handleExport = () => {
    const headers = ['Emp No', 'First Name', 'Last Name', 'Email', 'Mobile', 'Company', 'Designation', 'Type', 'Status', 'Date Joined'];
    const rows = filteredEmployees.map(emp => [
      emp.empNo, emp.firstName, emp.lastName, emp.email || '', emp.mobile || '',
      emp.companyName, emp.designationName || '', emp.employeeTypeName || '', emp.employmentStatusName || 'Active', emp.dateOfJoining || ''
    ]);
    const csvContent = [headers.join(','), ...rows.map(row => row.map(cell => `"${cell}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a'); const url = URL.createObjectURL(blob);
    link.setAttribute('href', url); link.setAttribute('download', `Employees_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const formData = new FormData(); formData.append('file', file); setUploading(true);
    try {
      const res = await axiosClient.post('/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPhotoUrl(res.data.url);
    } catch (err) { alert('Error uploading photo'); } finally { setUploading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) {
      if (!companyCode) return alert('Please select a company first to generate the Employee Number.');
      if (empNo.length !== companyCode.length + 6) return alert(`Employee Number must be exactly 6 characters after the company code (${companyCode}).`);
    }

    try {
      const payload = {
        companyId: Number(companyId), branchId: branchId ? Number(branchId) : null,
        shiftId: shiftId ? Number(shiftId) : null,
        departmentId: departmentId ? Number(departmentId) : null, designationId: designationId ? Number(designationId) : null,
        gradeId: gradeId ? Number(gradeId) : null, 
        employeeTypeId: employeeTypeId ? Number(employeeTypeId) : null,
        employmentStatusId: employmentStatusId ? Number(employmentStatusId) : null,
        probationEndDate: probationEndDate || null,
        probationExtended,
        reportingPersonIds: reportingPersonIds.filter(id => id !== '').map(Number),
        bankDetails, emergencyContacts, previousEmployments, skills, languages,
        empNo, firstName, lastName, title: title || null,
        fullName: fullName.trim() || (firstName.trim() + " " + lastName.trim()),
        email, mobile,
        dateOfBirth: dateOfBirth || null, dateOfJoining: dateOfJoining || null,
        employmentType, photoUrl: photoUrl || null, nic, epfNo, etfNo,
        addressLine1: addressLine1 || null, addressLine2: addressLine2 || null, city: city || null,
        gender: gender || null, maritalStatus: maritalStatus || null,
        nationality, religion: religion || null, race: race || null, bloodGroup: bloodGroup || null,
        totalExperienceYears: calculateTotalExperienceYears(), highestEducationLevel: highestEducationLevel || null,
        passportNo: passportNo || null, passportExpiry: passportExpiry || null,
        drivingLicenseNo: drivingLicenseNo || null, drivingLicenseCategory: drivingLicenseCategory || null,
        salaryType,
        dailyRate: salaryType === 'DAILY' && dailyRate !== '' ? Number(dailyRate) : null,
        dailyTransportAllowance: salaryType === 'DAILY' && dailyTransportAllowance !== '' ? Number(dailyTransportAllowance) : null,
      };

      let savedEmpId = editingId;

      if (editingId) {
        await axiosClient.put(`/employees/${editingId}`, payload);
      } else {
        const res = await axiosClient.post('/employees', payload);
        savedEmpId = res.data.id;
      }

      if (savedEmpId) {
        try {
          await axiosClient.post(`/fleet/settings/employee/${savedEmpId}`, {
            allowanceType: fuelType,
            fixedAmount: Number(fixedFuelAmount) || 0,
            ratePerKm: Number(ratePerKm) || 0,
            maxMonthlyLimit: Number(maxMonthlyLimit) || 0,
            vehicleType: fuelType !== 'NONE' ? vehicleType : 'NONE',
            assignedVehicleNo: fuelType !== 'NONE' ? vehicleNo : null,
            fuelQuotaLiters: Number(fuelQuotaLiters) || 0,
            kmPerLiter: Number(kmPerLiter) || 0
          });
        } catch (error) {
          console.error("Failed to save fuel settings", error);
        }
      }

      setIsModalOpen(false); resetForm(); fetchAllData();
    } catch (err: any) {
      const backendError = err.response?.data?.message || err.response?.data?.detail || err.response?.data?.error;
      alert(backendError || 'Error saving employee.');
    }
  };

  const handleResignSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!resignEmp) return;
    try {
      await axiosClient.put(`/employees/${resignEmp.id}/resign`, { reason: resignReason, lastWorkingDate });
      alert('Employee resigned successfully!'); setResignEmp(null); setResignReason(''); setLastWorkingDate(''); fetchAllData();
    } catch (err: any) { alert(err.response?.data?.message || 'Failed to resign employee'); }
  };

  const handleRejoin = async (id: number) => {
    if (!window.confirm("Are you sure you want to rejoin this employee?")) return;
    try { await axiosClient.put(`/employees/${id}/rejoin`); alert('Employee rejoined successfully!'); fetchAllData(); }
    catch (err: any) { alert(err.response?.data?.message || 'Failed to rejoin employee'); }
  };

  const handleEdit = async (emp: Employee) => {
    setEditingId(emp.id); setCompanyId(String(emp.companyId));
    setBranchId(emp.branchId ? String(emp.branchId) : '');
    setShiftId(emp.shiftId ? String(emp.shiftId) : '');
    setDepartmentId(emp.departmentId ? String(emp.departmentId) : '');
    setDesignationId(emp.designationId ? String(emp.designationId) : '');
    setGradeId(emp.gradeId ? String(emp.gradeId) : '');
    setEmployeeTypeId(emp.employeeTypeId ? String(emp.employeeTypeId) : '');
    setEmploymentStatusId(emp.employmentStatusId ? String(emp.employmentStatusId) : '');
    setProbationEndDate(emp.probationEndDate || '');
    setProbationExtended(emp.probationExtended || false);
    
    setSalaryType(emp.salaryType === 'DAILY' ? 'DAILY' : 'MONTHLY');
    setDailyRate(emp.dailyRate || '');
    setDailyTransportAllowance(emp.dailyTransportAllowance || '');

    setReportingPersonIds(emp.reportingPersons ? emp.reportingPersons.map(rp => String(rp.id)) : []);
    setBankDetails(emp.bankDetails || []); setEmergencyContacts(emp.emergencyContacts || []);
    setPreviousEmployments(emp.previousEmployments || []); setSkills(emp.skills || []); setLanguages(emp.languages || []);
    
    setEmpNo(emp.empNo);

    setFirstName(emp.firstName); setLastName(emp.lastName); setTitle(emp.title || ''); setFullName(emp.fullName || '');
    setEmail(emp.email || ''); setMobile(emp.mobile || ''); setDateOfBirth(emp.dateOfBirth || ''); setDateOfJoining(emp.dateOfJoining || '');
    setEmploymentType(emp.employmentType || 'FULL_TIME'); setPhotoUrl(emp.photoUrl || ''); setNic(emp.nic || '');
    setEpfNo(emp.epfNo || ''); setEtfNo(emp.etfNo || ''); setAddressLine1(emp.addressLine1 || ''); setAddressLine2(emp.addressLine2 || ''); setCity(emp.city || '');
    setGender(emp.gender || ''); setMaritalStatus(emp.maritalStatus || ''); setNationality(emp.nationality || 'Sri Lankan');
    setReligion(emp.religion || ''); setRace(emp.race || ''); setBloodGroup(emp.bloodGroup || ''); setHighestEducationLevel(emp.highestEducationLevel || '');
    setPassportNo(emp.passportNo || ''); setPassportExpiry(emp.passportExpiry || ''); setDrivingLicenseNo(emp.drivingLicenseNo || ''); setDrivingLicenseCategory(emp.drivingLicenseCategory || '');

    try {
      const fuelRes = await axiosClient.get(`/fleet/settings/employee/${emp.id}`);
      if (fuelRes.data) {
        setFuelType(fuelRes.data.allowanceType || 'NONE');
        setFixedFuelAmount(fuelRes.data.fixedAmount || 0);
        setRatePerKm(fuelRes.data.ratePerKm || 0);
        setMaxMonthlyLimit(fuelRes.data.maxMonthlyLimit || 0);
        setVehicleType(fuelRes.data.vehicleType || 'PERSONAL');
        setVehicleNo(fuelRes.data.assignedVehicleNo || '');
        setFuelQuotaLiters(fuelRes.data.fuelQuotaLiters || 0);
        setKmPerLiter(fuelRes.data.kmPerLiter || 0);
      }
    } catch (e) {}

    setActiveSection('overview');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: 'Delete Employee', message: 'Are you sure you want to delete this employee? This action cannot be undone.', confirmText: 'Yes, Delete', type: 'danger' });
    if (ok) { try { await axiosClient.delete(`/employees/${id}`); fetchAllData(); } catch (err) { alert('Error deleting employee.'); } }
  };

  const resetForm = () => {
    setEditingId(null); setCompanyId(''); setBranchId(''); setShiftId(''); setDepartmentId(''); setDesignationId(''); setGradeId('');
    setEmployeeTypeId(''); setEmploymentStatusId(''); setProbationEndDate(''); setProbationExtended(false);
    setReportingPersonIds([]); setBankDetails([]); setEmergencyContacts([]); setPreviousEmployments([]); setSkills([]); setLanguages([]);
    
    setEmpNo('');
    
    setFirstName(''); setLastName(''); setTitle(''); setFullName(''); setEmail(''); setMobile('');
    setDateOfBirth(''); setDateOfJoining(''); setEmploymentType('FULL_TIME'); setPhotoUrl(''); setNic(''); setEpfNo(''); setEtfNo('');
    setAddressLine1(''); setAddressLine2(''); setCity(''); setGender(''); setMaritalStatus(''); setNationality('Sri Lankan');
    setReligion(''); setRace(''); setBloodGroup(''); setHighestEducationLevel(''); setPassportNo(''); setPassportExpiry('');
    setDrivingLicenseNo(''); setDrivingLicenseCategory(''); setUploading(false); 
    setActiveSection('organization'); 
    
    setSalaryType('MONTHLY'); setDailyRate(''); setDailyTransportAllowance('');
    setFuelType('NONE'); setFixedFuelAmount(0); setRatePerKm(0); setMaxMonthlyLimit(0);
    setVehicleType('PERSONAL'); setVehicleNo('');
    setFuelQuotaLiters(0); setKmPerLiter(0);
  };

  const calculateTotalExperienceMonths = (): number => {
    let totalMonths = 0;
    previousEmployments.forEach(prev => {
      if (prev.startDate && prev.endDate) {
        const start = new Date(prev.startDate); const end = new Date(prev.endDate);
        if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && end > start) totalMonths += (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
      }
    });
    if (dateOfJoining) {
      const joinDate = new Date(dateOfJoining); const now = new Date();
      if (!isNaN(joinDate.getTime()) && now > joinDate) totalMonths += (now.getFullYear() - joinDate.getFullYear()) * 12 + (now.getMonth() - joinDate.getMonth());
    }
    return totalMonths;
  };

  const formatTotalExperience = (): string => {
    const totalMonths = calculateTotalExperienceMonths();
    if (totalMonths <= 0) return '-';
    const years = Math.floor(totalMonths / 12); const months = totalMonths % 12;
    if (years === 0) return `${months} month${months !== 1 ? 's' : ''}`;
    if (months === 0) return `${years} year${years !== 1 ? 's' : ''}`;
    return `${years} year${years !== 1 ? 's' : ''} ${months} month${months !== 1 ? 's' : ''}`;
  };

  const calculateTotalExperienceYears = (): number | null => {
    const totalMonths = calculateTotalExperienceMonths();
    return totalMonths > 0 ? Math.floor(totalMonths / 12) : null;
  };

  const addBank = () => setBankDetails([...bankDetails, { bankName: '', branchName: '', accountNumber: '', accountHolderName: '' }]);
  const updateBank = (i: number, f: keyof BankDetail, v: string) => { const a = [...bankDetails]; a[i][f] = v; setBankDetails(a); };
  const removeBank = (i: number) => setBankDetails(bankDetails.filter((_, idx) => idx !== i));
  const addEmergency = () => setEmergencyContacts([...emergencyContacts, { contactName: '', relationship: '', phoneNumber: '', address: '' }]);
  const updateEmergency = (i: number, f: keyof EmergencyContact, v: string) => { const a = [...emergencyContacts]; a[i][f] = v; setEmergencyContacts(a); };
  const removeEmergency = (i: number) => setEmergencyContacts(emergencyContacts.filter((_, idx) => idx !== i));
  const addSkill = () => setSkills([...skills, { skillName: '', proficiency: 'INTERMEDIATE', yearsOfExperience: null }]);
  const updateSkill = (i: number, f: keyof Skill, v: any) => { const a = [...skills]; (a[i] as any)[f] = v; setSkills(a); };
  const removeSkill = (i: number) => setSkills(skills.filter((_, idx) => idx !== i));
  const addLanguage = () => setLanguages([...languages, { language: '', proficiency: 'INTERMEDIATE' }]);
  const updateLang = (i: number, f: keyof Language, v: string) => { const a = [...languages]; a[i][f] = v; setLanguages(a); };
  const removeLang = (i: number) => setLanguages(languages.filter((_, idx) => idx !== i));

  const filteredBranches = branches.filter(b => b.companyId === Number(companyId));
  const filteredShifts = shifts.filter(s => s.companyId === Number(companyId));
  const filteredDepartments = departments.filter(d => d.companyId === Number(companyId));
  const filteredDesignations = designations.filter(d => d.companyId === Number(companyId));
  const filteredGrades = grades.filter(g => g.companyId === Number(companyId));

  const filteredEmployees = employees.filter(emp => {
    const matchCompany = filterCompanyId === 'ALL' || emp.companyId.toString() === filterCompanyId;
    const currentStatus = emp.employmentStatusName || 'Active';
    const matchStatus = filterStatus === 'ALL' || currentStatus === filterStatus;
    return matchCompany && matchStatus;
  });

  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(e => e.active).length;
  const resignedEmployees = employees.filter(e => (e.employmentStatusName || '').toLowerCase() === 'resigned').length;

  const columns: Column<Employee>[] = [
    { header: 'Emp No', accessor: 'empNo', render: (r) => <span className="font-bold text-[#003366]">{r.empNo}</span> },
    {
      header: 'Employee', accessor: 'firstName',
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-slate-100 overflow-hidden flex-shrink-0 border border-slate-200 shadow-sm">
            {r.photoUrl ? <img src={r.photoUrl} className="h-full w-full object-cover" /> : <UserCircle className="h-10 w-10 text-slate-400" />}
          </div>
          <div>
            <div className="font-bold text-slate-800 tracking-tight">{r.fullName || `${r.firstName} ${r.lastName}`}</div>
            <div className="text-[12px] text-slate-500 font-medium">{r.email || 'No email'}</div>
          </div>
        </div>
      )
    },
    { header: 'Company', accessor: 'companyName', render: (r) => <span className="text-sm font-semibold text-slate-600">{r.companyName}</span> },
    { header: 'Type', accessor: 'employeeTypeName', render: (r) => <span className="text-sm font-medium text-slate-500">{r.employeeTypeName || '-'}</span> },
    {
      header: 'Status', accessor: 'employmentStatusName',
      render: (r) => {
        const status = r.employmentStatusName || 'Active';
        let color = 'bg-emerald-50 text-emerald-700 border-emerald-200/60 ring-1 ring-emerald-500/10';
        if (status.toLowerCase() === 'resigned' || status.toLowerCase() === 'terminated') color = 'bg-rose-50 text-rose-700 border-rose-200/60 ring-1 ring-rose-500/10';
        if (status.toLowerCase() === 'on probation') color = 'bg-amber-50 text-amber-700 border-amber-200/60 ring-1 ring-amber-500/10';
        return <span className={`px-2.5 py-1 rounded-lg text-[11px] uppercase tracking-wide font-bold border ${color}`}>{status}</span>;
      }
    },
    {
      header: 'Actions', accessor: 'actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <div className="flex bg-slate-50 rounded-xl p-1 border border-slate-200/60 shadow-sm">
            <button onClick={() => { setDocsModalEmpId(r.id); setDocsModalEmpName(r.fullName || `${r.firstName} ${r.lastName}`); setDocsModalOpen(true); }} className="text-slate-400 hover:text-[#005b9f] hover:bg-white p-1.5 rounded-lg transition-all" title="Documents"><FileText className="h-4 w-4" /></button>
            <button onClick={() => { setSalaryModalEmpId(r.id); setSalaryModalEmpName(r.fullName || `${r.firstName} ${r.lastName}`); setSalaryModalEmpNo(r.empNo); setSalaryModalOpen(true); }} className="text-slate-400 hover:text-emerald-600 hover:bg-white p-1.5 rounded-lg transition-all" title="Salary Structure"><DollarSign className="h-4 w-4" /></button>
            <button onClick={() => { setFinancesEmpId(r.id); setFinancesEmpName(r.fullName || `${r.firstName} ${r.lastName}`); setFinancesModalOpen(true); }} className="text-slate-400 hover:text-[#f97316] hover:bg-white p-1.5 rounded-lg transition-all" title="Finances"><Wallet className="h-4 w-4" /></button>
            <button onClick={() => setMovementsModalEmp(r)} className="text-slate-400 hover:text-amber-600 hover:bg-white p-1.5 rounded-lg transition-all" title="Movements"><Activity className="h-4 w-4" /></button>
          </div>
          
          <div className="w-px h-5 bg-slate-200 mx-1"></div>
          
          <div className="flex gap-1">
            {r.active ? (
              <button onClick={() => setResignEmp(r)} className="text-orange-400 hover:text-orange-600 hover:bg-orange-50 p-1.5 rounded-lg transition-all" title="Resign"><UserMinus className="h-4 w-4" /></button>
            ) : (
              <button onClick={() => handleRejoin(r.id)} className="text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 p-1.5 rounded-lg transition-all" title="Rejoin"><UserPlus className="h-4 w-4" /></button>
            )}
            <button onClick={() => handleEdit(r)} className="text-[#005b9f] hover:text-[#003366] hover:bg-blue-50 p-1.5 rounded-lg transition-all" title="Edit"><Pencil className="h-4 w-4" /></button>
            <button onClick={() => handleDelete(r.id)} className="text-rose-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-all" title="Delete"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mt-2 bg-gradient-to-r from-[#003366] to-[#1e5a96] p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="relative z-10">
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <div className="p-2 bg-[#f97316] text-white rounded-xl shadow-lg">
              <Users className="h-6 w-6" />
            </div>
            Employee Directory
          </h1>
          <p className="text-blue-100 text-sm mt-2 ml-[3.5rem] font-medium">Manage employee profiles, details, documents, and movements.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <button onClick={handleExport} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-xl transition-all shadow-sm text-sm font-semibold">
            <Download className="h-4 w-4" /> Export
          </button>
          <button onClick={() => setBulkModalOpen(true)} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-xl transition-all shadow-sm text-sm font-semibold">
            <Upload className="h-4 w-4" /> Bulk Upload
          </button>
          <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="flex items-center gap-2 bg-[#f97316] hover:bg-[#ea580c] text-white px-5 py-2.5 rounded-xl transition-all shadow-md text-sm font-semibold active:scale-95">
            <Plus className="h-4 w-4" /> Add Employee
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex items-center gap-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#003366]/5 rounded-full blur-2xl -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
          <div className="p-4 bg-blue-50 text-[#003366] rounded-2xl ring-1 ring-blue-100"><Users className="h-7 w-7" /></div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Employees</p>
            <p className="text-3xl font-extrabold text-slate-800 tracking-tight">{totalEmployees}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex items-center gap-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl ring-1 ring-emerald-100"><UserCheck className="h-7 w-7" /></div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Active Employees</p>
            <p className="text-3xl font-extrabold text-slate-800 tracking-tight">{activeEmployees}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex items-center gap-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#f97316]/5 rounded-full blur-2xl -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
          <div className="p-4 bg-orange-50 text-[#f97316] rounded-2xl ring-1 ring-orange-100"><UserX className="h-7 w-7" /></div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Resigned</p>
            <p className="text-3xl font-extrabold text-slate-800 tracking-tight">{resignedEmployees}</p>
          </div>
        </div>
      </div>

      {/* TABLE AREA */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2 text-slate-500 font-bold text-sm tracking-wide">
              <Filter className="h-4 w-4" /> Filters
            </div>
            <div className="h-5 w-px bg-slate-300 hidden sm:block"></div>
            <select value={filterCompanyId} onChange={(e) => setFilterCompanyId(e.target.value)} className="w-full sm:w-56 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 font-semibold shadow-sm focus:border-[#005b9f] focus:outline-none focus:ring-2 focus:ring-[#005b9f]/20">
              <option value="ALL">All Companies</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-full sm:w-44 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 font-semibold shadow-sm focus:border-[#005b9f] focus:outline-none focus:ring-2 focus:ring-[#005b9f]/20">
              <option value="ALL">All Statuses</option>
              {employmentStatuses.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <div className="p-0 sm:p-2">
          <DataTable data={filteredEmployees} columns={columns} searchPlaceholder="Search by name, emp no or email..." />
        </div>
      </div>

      {/* RESIGN MODAL */}
      {resignEmp && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="p-6 border-b border-rose-100 bg-rose-50/50">
              <h2 className="text-xl font-bold text-rose-700 flex items-center gap-2"><UserMinus className="h-5 w-5" /> Resign Employee</h2>
              <p className="text-sm text-rose-600/80 font-medium mt-1">{resignEmp.firstName} {resignEmp.lastName} ({resignEmp.empNo})</p>
            </div>
            <form onSubmit={handleResignSubmit} className="p-6 space-y-5">
              <div><label className={labelClass}>Last Working Date *</label><input type="date" required value={lastWorkingDate} onChange={e => setLastWorkingDate(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Reason for Resignation *</label><textarea required value={resignReason} onChange={e => setResignReason(e.target.value)} className={inputClass} rows={3} placeholder="E.g., Career change, personal reasons..." /></div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setResignEmp(null)} className="px-5 py-2.5 text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all">Cancel</button>
                <button type="submit" className="px-5 py-2.5 text-sm font-semibold bg-rose-600 text-white rounded-xl hover:bg-rose-700 shadow-md shadow-rose-600/20 transition-all active:scale-95">Confirm Resignation</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ã°Å¸Å¡â‚¬ ENTERPRISE PROFILE MODAL Ã°Å¸Å¡â‚¬ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 overflow-hidden animate-in fade-in duration-200">
          <div className="flex flex-col w-full max-w-[1300px] h-[90vh] bg-[#f1f5f9] rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-white/20">
            
            {/* Top Banner Header */}
            <div className="relative bg-gradient-to-r from-[#003366] to-[#1e5a96] p-8 pb-12 shrink-0">
              <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 p-2 text-white/70 hover:bg-white/10 hover:text-white rounded-full transition-all"><X className="h-6 w-6" /></button>
              
              <div className="flex items-center gap-6 relative z-10">
                {/* Photo */}
                <div className="relative group h-28 w-28 rounded-full bg-white p-1 shadow-lg shrink-0">
                  <div className="h-full w-full rounded-full overflow-hidden bg-slate-100 flex items-center justify-center">
                    {photoUrl ? <img src={photoUrl} className="h-full w-full object-cover" /> : <User className="h-12 w-12 text-slate-300" />}
                  </div>
                  <label className="absolute bottom-0 right-0 p-1.5 bg-[#f97316] text-white rounded-full cursor-pointer hover:bg-[#ea580c] transition-colors shadow-md">
                    <Upload className="h-4 w-4" />
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  {uploading && <div className="absolute inset-0 bg-white/80 rounded-full flex items-center justify-center backdrop-blur-sm"><span className="text-[10px] font-bold text-[#005b9f] animate-pulse">...</span></div>}
                </div>
                
                {/* Title */}
                <div className="text-white flex-1">
                  <h2 className="text-3xl font-bold tracking-tight">{firstName || 'New'} {lastName || 'Employee'}</h2>
                  <div className="flex items-center gap-4 mt-2 text-sm text-blue-100">
                    <span className="flex items-center gap-1.5"><IdCard className="h-4 w-4" /> {empNo || 'EMP-XXXXXX'}</span>
                    <span className="flex items-center gap-1.5"><Mail className="h-4 w-4" /> {email || 'email@example.com'}</span>
                    <span className="flex items-center gap-1.5"><Building2 className="h-4 w-4" /> {companyCode || 'Company'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Body */}
            <form onSubmit={handleSubmit} className="flex flex-1 overflow-hidden -mt-6 relative z-20 px-6 pb-6 gap-6">
              
              {/* Left Sidebar Navigation */}
              <div className="w-64 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col py-4 overflow-y-auto custom-scrollbar shrink-0">
                <p className="px-6 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Profile Sections</p>
                
                <button type="button" onClick={() => setActiveSection('organization')} className={`flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all border-l-4 ${activeSection === 'organization' ? 'border-[#f97316] text-[#f97316] bg-orange-50/50' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                  <Building2 className="h-4 w-4" /> Organization Details
                </button>
                <button type="button" onClick={() => setActiveSection('overview')} className={`flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all border-l-4 ${activeSection === 'overview' ? 'border-[#f97316] text-[#f97316] bg-orange-50/50' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                  <LayoutDashboard className="h-4 w-4" /> Overview
                </button>
                <button type="button" onClick={() => setActiveSection('employment')} className={`flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all border-l-4 ${activeSection === 'employment' ? 'border-[#f97316] text-[#f97316] bg-orange-50/50' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                  <Briefcase className="h-4 w-4" /> Employment
                </button>
                <button type="button" onClick={() => setActiveSection('personal')} className={`flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all border-l-4 ${activeSection === 'personal' ? 'border-[#f97316] text-[#f97316] bg-orange-50/50' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                  <User className="h-4 w-4" /> Personal Info
                </button>
                <button type="button" onClick={() => setActiveSection('finance')} className={`flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all border-l-4 ${activeSection === 'finance' ? 'border-[#f97316] text-[#f97316] bg-orange-50/50' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                  <Landmark className="h-4 w-4" /> Bank & Finance
                </button>
                <button type="button" onClick={() => setActiveSection('docs')} className={`flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all border-l-4 ${activeSection === 'docs' ? 'border-[#f97316] text-[#f97316] bg-orange-50/50' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                  <FileText className="h-4 w-4" /> Statutory & Docs
                </button>
                <button type="button" onClick={() => setActiveSection('skills')} className={`flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all border-l-4 ${activeSection === 'skills' ? 'border-[#f97316] text-[#f97316] bg-orange-50/50' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                  <Sparkles className="h-4 w-4" /> Skills & Education
                </button>
                <button type="button" onClick={() => setActiveSection('contacts')} className={`flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all border-l-4 ${activeSection === 'contacts' ? 'border-[#f97316] text-[#f97316] bg-orange-50/50' : 'border-transparent text-slate-600 hover:bg-slate-50'}`}>
                  <Phone className="h-4 w-4" /> Contacts & Relations
                </button>
              </div>

              {/* Right Content Area */}
              <div className="flex-1 bg-transparent overflow-y-auto custom-scrollbar pr-2 space-y-6">
                
                {/* --- ORGANIZATION (Ã Â¶Â´Ã Â·â€¦Ã Â·â‚¬Ã Â·â„¢Ã Â¶Â±Ã Â·â€™Ã Â¶ÂºÃ Â¶Â§ Ã Â¶â€˜Ã Â¶Â±Ã Â·Å Ã Â¶Â±Ã Â·Å¡ Ã Â¶Â¸Ã Â·Å¡Ã Â¶Å¡) --- */}
                {activeSection === 'organization' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><Building2 className="h-4 w-4 text-[#005b9f]" /> Organization Details</h3>
                      </div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div>
                          <label className={labelClass}>Company *</label>
                          <select required value={companyId} onChange={e => {
                            const newId = e.target.value; setCompanyId(newId); setBranchId(''); setShiftId(''); setDepartmentId(''); setDesignationId(''); setGradeId('');
                          }} className={inputClass}>
                            <option value="">Select Company</option>
                            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </div>
                        <div><label className={labelClass}>Branch</label><select value={branchId} onChange={e => setBranchId(e.target.value)} disabled={!companyId} className={inputClass}><option value="">None</option>{filteredBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
                        <div><label className={labelClass}>Shift</label><select value={shiftId} onChange={e => setShiftId(e.target.value)} disabled={!companyId} className={inputClass}><option value="">None</option>{filteredShifts.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}</select></div>
                        <div><label className={labelClass}>Department</label><select value={departmentId} onChange={e => setDepartmentId(e.target.value)} disabled={!companyId} className={inputClass}><option value="">None</option>{filteredDepartments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                        <div><label className={labelClass}>Designation</label><select value={designationId} onChange={e => setDesignationId(e.target.value)} disabled={!companyId} className={inputClass}><option value="">None</option>{filteredDesignations.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                        <div><label className={labelClass}>Grade</label><select value={gradeId} onChange={e => setGradeId(e.target.value)} disabled={!companyId} className={inputClass}><option value="">None</option>{filteredGrades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><Users className="h-4 w-4 text-[#005b9f]" /> Reporting Persons</h3>
                        <button type="button" onClick={() => setReportingPersonIds([...reportingPersonIds, ''])} className="text-xs font-bold text-[#005b9f] bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors">+ Add Level</button>
                      </div>
                      <div className="p-6 space-y-3">
                        {reportingPersonIds.length === 0 && <p className="text-sm text-slate-400 italic">No reporting persons assigned.</p>}
                        {reportingPersonIds.map((rpId, index) => (
                          <div key={index} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                            <span className="bg-[#005b9f] text-white text-xs font-bold px-3 py-1.5 rounded-lg w-24 text-center shrink-0">Level {index + 1}</span>
                            <select value={rpId} onChange={(e) => { const a = [...reportingPersonIds]; a[index] = e.target.value; setReportingPersonIds(a); }} className={`${inputClass} flex-1`}><option value="">-- Select Employee --</option>{employees.filter(e => e.id !== editingId).map(emp => (<option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.empNo})</option>))}</select>
                            <button type="button" onClick={() => setReportingPersonIds(reportingPersonIds.filter((_, i) => i !== index))} className="p-2 text-rose-500 hover:bg-rose-100 rounded-lg transition-colors shrink-0"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* --- OVERVIEW --- */}
                {activeSection === 'overview' && (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                      <h3 className="font-bold text-slate-800 flex items-center gap-2"><User className="h-4 w-4 text-[#005b9f]" /> Basic Information</h3>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <div><label className={labelClass}>First Name *</label><input type="text" required value={firstName} onChange={e => setFirstName(e.target.value)} className={inputClass} /></div>
                      <div><label className={labelClass}>Last Name *</label><input type="text" required value={lastName} onChange={e => setLastName(e.target.value)} className={inputClass} /></div>
                      <div><label className={labelClass}>Employee Title</label><select value={title} onChange={e => setTitle(e.target.value)} className={inputClass}><option value="">Select Title</option><option value="Mr">Mr</option><option value="Mrs">Mrs</option><option value="Ms">Ms</option><option value="Dr">Dr</option></select></div>
                      <div><label className={labelClass}>Full Name</label><input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className={inputClass} /></div>
                      <div><label className={labelClass}>Email Address</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} /></div>
                      <div><label className={labelClass}>Mobile Number</label><input type="text" value={mobile} onChange={e => setMobile(e.target.value)} className={inputClass} /></div>
                      
                      <div>
                        <label className={labelClass}>Employee Number *</label>
                        <input 
                          type="text" 
                          required 
                          value={empNo} 
                          onChange={handleEmpNoChange} 
                          className={`${inputClass} font-mono tracking-wider`} 
                          disabled={!companyId || !!editingId} 
                          placeholder={companyCode ? `${companyCode}XXXXXX` : "Select a company first"}
                        />
                        {!editingId && (
                           <p className="text-[10px] text-slate-400 mt-1">Type 6 characters (letters or numbers) after the company code.</p>
                        )}
                      </div>

                    </div>
                  </div>
                )}

                {/* --- EMPLOYMENT --- */}
                {activeSection === 'employment' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><Briefcase className="h-4 w-4 text-[#005b9f]" /> Employment Classification</h3>
                      </div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                          <label className={labelClass}>Employee Type *</label>
                          <select required value={employeeTypeId} onChange={e => setEmployeeTypeId(e.target.value)} className={inputClass}>
                            <option value="">Select Type</option>
                            {employeeTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>Employment Status *</label>
                          <select required value={employmentStatusId} onChange={e => setEmploymentStatusId(e.target.value)} className={inputClass}>
                            <option value="">Select Status</option>
                            {employmentStatuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                        </div>
                        {employmentStatuses.find(s => s.id === Number(employmentStatusId))?.name === 'On Probation' && (
                          <div className="animate-in fade-in zoom-in-95 duration-200">
                            <label className={labelClass}>Probation End Date *</label>
                            <input type="date" required value={probationEndDate} onChange={e => setProbationEndDate(e.target.value)} className={inputClass} />
                          </div>
                        )}
                        <div><label className={labelClass}>Work Type</label><select value={employmentType} onChange={e => setEmploymentType(e.target.value)} className={inputClass}><option value="FULL_TIME">Full Time</option><option value="PART_TIME">Part Time</option><option value="CONTRACT">Contract</option></select></div>
                        <div><label className={labelClass}>Date of Joining</label><input type="date" value={dateOfJoining} onChange={e => setDateOfJoining(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>Total Experience</label><input type="text" value={formatTotalExperience()} readOnly className={`${inputClass} !bg-blue-50 !text-[#005b9f] font-bold border-blue-100`} /></div>
                      </div>
                    </div>

                    {/* Salary Setup */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><DollarSign className="h-4 w-4 text-[#005b9f]" /> Salary Setup</h3>
                      </div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                          <label className={labelClass}>Salary Type *</label>
                          <select required value={salaryType} onChange={e => setSalaryType(e.target.value as 'MONTHLY' | 'DAILY')} className={inputClass}>
                            <option value="MONTHLY">Monthly Paid</option>
                            <option value="DAILY">Daily Paid</option>
                          </select>
                        </div>
                        {salaryType === 'DAILY' && (
                          <>
                            <div className="animate-in fade-in zoom-in-95">
                              <label className={labelClass}>Daily Rate (LKR) *</label>
                              <input type="number" required value={dailyRate} onChange={e => setDailyRate(e.target.value === '' ? '' : Number(e.target.value))} className={inputClass} placeholder="e.g. 1500" />
                            </div>
                            <div className="animate-in fade-in zoom-in-95">
                              <label className={labelClass}>Daily Transport Allowance (LKR)</label>
                              <input type="number" value={dailyTransportAllowance} onChange={e => setDailyTransportAllowance(e.target.value === '' ? '' : Number(e.target.value))} className={inputClass} placeholder="e.g. 200" />
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Fuel Settings */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><Car className="h-4 w-4 text-[#005b9f]" /> Fuel Allowance Settings</h3>
                      </div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className={labelClass}>Allowance Type</label>
                          <select value={fuelType} onChange={e => setFuelType(e.target.value)} className={inputClass}>
                            <option value="NONE">None (No Fuel Allowance)</option>
                            <option value="FIXED">Fixed Amount</option>
                            <option value="DISTANCE">Distance Based (Per KM)</option>
                            <option value="LITERS">Liters Based (Quota)</option>
                          </select>
                        </div>
                        
                        {fuelType === 'FIXED' && (
                          <div className="animate-in fade-in zoom-in-95">
                            <label className={labelClass}>Fixed Amount (LKR)</label>
                            <input type="number" value={fixedFuelAmount} onChange={e => setFixedFuelAmount(Number(e.target.value))} className={inputClass} />
                          </div>
                        )}
                        
                        {fuelType === 'DISTANCE' && (
                          <>
                            <div className="animate-in fade-in zoom-in-95">
                              <label className={labelClass}>Rate per KM (LKR)</label>
                              <input type="number" value={ratePerKm} onChange={e => setRatePerKm(Number(e.target.value))} className={inputClass} />
                            </div>
                            <div className="animate-in fade-in zoom-in-95">
                              <label className={labelClass}>Max Monthly Limit (LKR) - Optional</label>
                              <input type="number" value={maxMonthlyLimit} onChange={e => setMaxMonthlyLimit(Number(e.target.value))} className={inputClass} placeholder="0 for no limit" />
                            </div>
                          </>
                        )}

                        {fuelType === 'LITERS' && (
                          <>
                            <div className="animate-in fade-in zoom-in-95">
                              <label className={labelClass}>Monthly Fuel Quota (Liters)</label>
                              <input type="number" value={fuelQuotaLiters} onChange={e => setFuelQuotaLiters(Number(e.target.value))} className={inputClass} placeholder="e.g. 50" />
                            </div>
                            <div className="animate-in fade-in zoom-in-95">
                              <label className={labelClass}>Vehicle KM per Liter</label>
                              <input type="number" value={kmPerLiter} onChange={e => setKmPerLiter(Number(e.target.value))} className={inputClass} placeholder="e.g. 12 (km per 1L)" />
                            </div>
                          </>
                        )}

                        {fuelType !== 'NONE' && (
                          <>
                            <div className="animate-in fade-in zoom-in-95">
                              <label className={labelClass}>Vehicle Type</label>
                              <select value={vehicleType} onChange={e => setVehicleType(e.target.value)} className={inputClass}>
                                <option value="PERSONAL">Personal Vehicle</option>
                                <option value="OFFICE">Office Vehicle</option>
                              </select>
                            </div>
                            <div className="animate-in fade-in zoom-in-95">
                              <label className={labelClass}>Vehicle Number</label>
                              <input type="text" value={vehicleNo} onChange={e => setVehicleNo(e.target.value)} className={inputClass} placeholder="e.g. CAB-1234" />
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* --- PERSONAL --- */}
                {activeSection === 'personal' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100"><h3 className="font-bold text-slate-800 flex items-center gap-2"><User className="h-4 w-4 text-[#005b9f]" /> Personal Details</h3></div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div><label className={labelClass}>NIC</label><input type="text" value={nic} onChange={e => setNic(e.target.value)} className={inputClass} placeholder="199012345678" /></div>
                        <div><label className={labelClass}>Date of Birth</label><input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>Gender</label><select value={gender} onChange={e => setGender(e.target.value)} className={inputClass}><option value="">Select</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></select></div>
                        <div><label className={labelClass}>Marital Status</label><select value={maritalStatus} onChange={e => setMaritalStatus(e.target.value)} className={inputClass}><option value="">Select</option><option value="SINGLE">Single</option><option value="MARRIED">Married</option><option value="DIVORCED">Divorced</option><option value="WIDOWED">Widowed</option></select></div>
                        <div><label className={labelClass}>Nationality</label><input type="text" value={nationality} onChange={e => setNationality(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>Religion</label><input type="text" value={religion} onChange={e => setReligion(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>Race</label><input type="text" value={race} onChange={e => setRace(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>Blood Group</label><select value={bloodGroup} onChange={e => setBloodGroup(e.target.value)} className={inputClass}><option value="">Select</option>{['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}</select></div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100"><h3 className="font-bold text-slate-800 flex items-center gap-2"><MapPin className="h-4 w-4 text-[#005b9f]" /> Address Details</h3></div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2"><label className={labelClass}>Address Line 1</label><input type="text" value={addressLine1} onChange={e => setAddressLine1(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>Address Line 2</label><input type="text" value={addressLine2} onChange={e => setAddressLine2(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>City</label><input type="text" value={city} onChange={e => setCity(e.target.value)} className={inputClass} /></div>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- FINANCE --- */}
                {activeSection === 'finance' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-slate-800 flex items-center gap-2"><Landmark className="h-4 w-4 text-[#005b9f]" /> Bank Accounts</h3>
                      <button type="button" onClick={addBank} className="inline-flex items-center gap-1.5 text-xs bg-[#005b9f] text-white font-bold px-3 py-2 rounded-lg hover:bg-[#004b87] transition-colors"><Plus className="h-3.5 w-3.5" /> Add Account</button>
                    </div>
                    
                    {bankDetails.length === 0 && <p className="text-sm text-slate-500 italic bg-white p-6 rounded-xl border border-slate-200">No bank accounts added.</p>}
                    
                    {bankDetails.map((bank, i) => (
                      <div key={i} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="bg-[#005b9f] px-6 py-4 flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/20 rounded-lg"><Landmark className="h-5 w-5 text-white" /></div>
                            <div>
                              <h4 className="text-white font-bold text-lg">{bank.bankName || 'Bank Name'}</h4>
                            </div>
                          </div>
                          <span className="bg-white text-[#005b9f] text-xs font-bold px-3 py-1 rounded-full shadow-sm">Default</span>
                        </div>
                        
                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                          <button type="button" onClick={() => removeBank(i)} className="absolute top-2 right-2 p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"><Trash2 className="h-4 w-4" /></button>
                          
                          <div><label className={labelClass}>Bank Name</label><input value={bank.bankName} onChange={e => updateBank(i, 'bankName', e.target.value)} className={inputClass} /></div>
                          <div><label className={labelClass}>Branch Name</label><input value={bank.branchName} onChange={e => updateBank(i, 'branchName', e.target.value)} className={inputClass} /></div>
                          <div><label className={labelClass}>Account Number</label><input value={bank.accountNumber} onChange={e => updateBank(i, 'accountNumber', e.target.value)} className={inputClass} /></div>
                          <div><label className={labelClass}>Account Holder Name</label><input value={bank.accountHolderName} onChange={e => updateBank(i, 'accountHolderName', e.target.value)} className={inputClass} /></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* --- DOCS --- */}
                {activeSection === 'docs' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100"><h3 className="font-bold text-slate-800 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#005b9f]" /> Official Documents</h3></div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div><label className={labelClass}>Passport No</label><input type="text" value={passportNo} onChange={e => setPassportNo(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>Passport Expiry</label><input type="date" value={passportExpiry} onChange={e => setPassportExpiry(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>Driving License</label><input type="text" value={drivingLicenseNo} onChange={e => setDrivingLicenseNo(e.target.value)} className={inputClass} /></div>
                        <div><label className={labelClass}>License Category</label><input type="text" value={drivingLicenseCategory} onChange={e => setDrivingLicenseCategory(e.target.value)} className={inputClass} /></div>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- SKILLS --- */}
                {activeSection === 'skills' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><GraduationCap className="h-4 w-4 text-[#005b9f]" /> Education & Experience</h3>
                      </div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className={labelClass}>Highest Education Level</label>
                          <select value={highestEducationLevel} onChange={e => setHighestEducationLevel(e.target.value)} className={inputClass}>
                            <option value="">Select Qualification</option>
                            <optgroup label="School"><option value="PRIMARY">Primary</option><option value="OL">Ordinary Level (O/L)</option><option value="AL">Advanced Level (A/L)</option></optgroup>
                            <optgroup label="Vocational"><option value="CERTIFICATE">Certificate</option><option value="DIPLOMA">Diploma</option><option value="HND">Higher National Diploma (HND)</option></optgroup>
                            <optgroup label="University"><option value="DEGREE">Bachelor's Degree</option><option value="PGDIPLOMA">Postgraduate Diploma</option><option value="MASTERS">Master's Degree</option><option value="MPHIL">MPhil</option><option value="PHD">PhD / Doctorate</option></optgroup>
                            <optgroup label="Professional"><option value="PROFESSIONAL">Professional (CIMA, ACCA, etc.)</option></optgroup>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#005b9f]" /> Skills</h3>
                        <button type="button" onClick={addSkill} className="inline-flex items-center gap-1.5 text-xs bg-[#005b9f] text-white font-bold px-3 py-2 rounded-lg hover:bg-[#004b87] transition-colors"><Plus className="h-3.5 w-3.5" /> Add Skill</button>
                      </div>
                      <div className="p-6 space-y-3">
                        {skills.length === 0 && <p className="text-sm text-slate-400 italic">No skills added.</p>}
                        {skills.map((s, i) => (
                          <div key={i} className="flex flex-col md:flex-row items-start md:items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1 w-full">
                              <div><label className={labelClass}>Skill Name</label><input value={s.skillName} onChange={e => updateSkill(i, 'skillName', e.target.value)} className={`${inputClass} !bg-white`} /></div>
                              <div><label className={labelClass}>Proficiency</label><select value={s.proficiency} onChange={e => updateSkill(i, 'proficiency', e.target.value)} className={`${inputClass} !bg-white`}><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="EXPERT">Expert</option></select></div>
                              <div><label className={labelClass}>Years of Exp</label><input type="number" value={s.yearsOfExperience ?? ''} onChange={e => updateSkill(i, 'yearsOfExperience', e.target.value ? Number(e.target.value) : null)} className={`${inputClass} !bg-white`} /></div>
                            </div>
                            <button type="button" onClick={() => removeSkill(i)} className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors mt-2 md:mt-6 shrink-0"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><Globe className="h-4 w-4 text-[#005b9f]" /> Languages</h3>
                        <button type="button" onClick={addLanguage} className="inline-flex items-center gap-1.5 text-xs bg-[#005b9f] text-white font-bold px-3 py-2 rounded-lg hover:bg-[#004b87] transition-colors"><Plus className="h-3.5 w-3.5" /> Add Language</button>
                      </div>
                      <div className="p-6 space-y-3">
                        {languages.length === 0 && <p className="text-sm text-slate-400 italic">No languages added.</p>}
                        {languages.map((l, i) => (
                          <div key={i} className="flex flex-col md:flex-row items-start md:items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 w-full">
                              <div><label className={labelClass}>Language</label><input value={l.language} onChange={e => updateLang(i, 'language', e.target.value)} className={`${inputClass} !bg-white`} /></div>
                              <div><label className={labelClass}>Proficiency</label><select value={l.proficiency} onChange={e => updateLang(i, 'proficiency', e.target.value)} className={`${inputClass} !bg-white`}><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="EXPERT">Expert</option></select></div>
                            </div>
                            <button type="button" onClick={() => removeLang(i)} className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors mt-2 md:mt-6 shrink-0"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* --- CONTACTS --- */}
                {activeSection === 'contacts' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><Phone className="h-4 w-4 text-[#005b9f]" /> Emergency Contacts</h3>
                        <button type="button" onClick={addEmergency} className="inline-flex items-center gap-1.5 text-xs bg-[#005b9f] text-white font-bold px-3 py-2 rounded-lg hover:bg-[#004b87] transition-colors"><Plus className="h-3.5 w-3.5" /> Add Contact</button>
                      </div>
                      <div className="p-6 space-y-3">
                        {emergencyContacts.length === 0 && <p className="text-sm text-slate-400 italic">No emergency contacts added.</p>}
                        {emergencyContacts.map((ec, i) => (
                          <div key={i} className="flex flex-col md:flex-row items-start md:items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 flex-1 w-full">
                              <div><label className={labelClass}>Name</label><input value={ec.contactName} onChange={e => updateEmergency(i, 'contactName', e.target.value)} className={`${inputClass} !bg-white`} /></div>
                              <div><label className={labelClass}>Relationship</label><input value={ec.relationship} onChange={e => updateEmergency(i, 'relationship', e.target.value)} className={`${inputClass} !bg-white`} /></div>
                              <div><label className={labelClass}>Phone</label><input value={ec.phoneNumber} onChange={e => updateEmergency(i, 'phoneNumber', e.target.value)} className={`${inputClass} !bg-white`} /></div>
                              <div><label className={labelClass}>Address</label><input value={ec.address} onChange={e => updateEmergency(i, 'address', e.target.value)} className={`${inputClass} !bg-white`} /></div>
                            </div>
                            <button type="button" onClick={() => removeEmergency(i)} className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors mt-2 md:mt-6 shrink-0"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </form>

            {/* Footer */}
            <div className="px-8 py-5 bg-white border-t border-slate-200 flex justify-end gap-3 shrink-0">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-all shadow-sm">Cancel</button>
              <button type="button" onClick={handleSubmit} className="inline-flex items-center gap-2 px-8 py-2.5 bg-[#f97316] text-white text-sm font-bold rounded-xl shadow-md shadow-orange-600/20 hover:bg-[#ea580c] focus:outline-none focus:ring-4 focus:ring-orange-500/20 transition-all active:scale-95"><Save className="h-4 w-4" />{editingId ? 'Update Employee' : 'Save Employee'}</button>
            </div>
          </div>
        </div>
      )}

      {/* OTHER MODALS */}
      {docsModalOpen && docsModalEmpId !== null && (<DocumentsModal employeeId={docsModalEmpId} employeeName={docsModalEmpName} canVerify={true} canUpload={true} onClose={() => { setDocsModalOpen(false); setDocsModalEmpId(null); setDocsModalEmpName(''); }} />)}
      {salaryModalOpen && salaryModalEmpId !== null && (<SalaryStructureModal employeeId={salaryModalEmpId} employeeName={salaryModalEmpName} empNo={salaryModalEmpNo} canEdit={true} onClose={() => { setSalaryModalOpen(false); setSalaryModalEmpId(null); setSalaryModalEmpName(''); setSalaryModalEmpNo(''); }} />)}
      {financesModalOpen && financesEmpId !== null && (<EmployeeFinancesModal employeeId={financesEmpId} employeeName={financesEmpName} onClose={() => { setFinancesModalOpen(false); setFinancesEmpId(null); setFinancesEmpName(''); }} />)}
      {bulkModalOpen && (<BulkUploadModal companies={companies} onClose={() => setBulkModalOpen(false)} onSuccess={() => fetchAllData()} />)}
      {movementsModalEmp && (<EmployeeMovementsModal employee={{ ...movementsModalEmp, fullName: movementsModalEmp.fullName || `${movementsModalEmp.firstName} ${movementsModalEmp.lastName}` }} branches={branches} departments={departments} designations={designations} grades={grades} onClose={() => setMovementsModalEmp(null)} />)}
    </div>
  );
}
