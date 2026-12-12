import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { type ReactNode } from 'react';

import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import MainLayout from './layouts/MainLayout';
import MobileLayout from './layouts/MobileLayout';
import CompanyManagement from './pages/organization/CompanyManagement';
import BranchManagement from './pages/organization/BranchManagement';
import ShiftManagement from './pages/organization/ShiftManagement';
import DepartmentManagement from './pages/organization/DepartmentManagement';
import GradeManagement from './pages/organization/GradeManagement';
import DesignationManagement from './pages/organization/DesignationManagement';
import EmployeeManagement from './pages/employee/EmployeeManagement';
import UserManagement from './pages/admin/UserManagement';
import RoleManagement from './pages/admin/RoleManagement';
import RolePermissions from './pages/admin/RolePermissions';
import AttendancePunch from './pages/attendance/AttendancePunch';
import AttendanceHistory from './pages/attendance/AttendanceHistory';
import LeaveManagement from './pages/leaves/LeaveManagement';
import LeaveApproval from './pages/leaves/LeaveApproval';
import CoverRequests from './pages/leaves/CoverRequests';
import AdminAttendance from './pages/attendance/AdminAttendance';
import ApprovalRequests from './pages/leaves/ApprovalRequests';
import AdjustmentApprovals from './pages/attendance/AdjustmentApprovals';
import MyProfile from './pages/profile/MyProfile';
import EmployeeAnalytics from './pages/reports/EmployeeAnalytics';
import CompanyPayrollSettings from './pages/payroll/CompanyPayrollSettings';
import MyPayslips from './pages/payroll/MyPayslips';
import DeviceManagement from './pages/attendance/DeviceManagement';
import DeviceDetails from './pages/attendance/DeviceDetails';
import SupervisorAttendance from './pages/attendance/SupervisorAttendance';
import AuditLogPage from './pages/admin/AuditLogPage';
import MovementApprovals from './pages/employee/MovementApprovals';
import LeaveSettings from './pages/leaves/LeaveSettings';
import NoticeBoard from './pages/communication/NoticeBoard';
import AssetManagement from './pages/assets/AssetManagement';
import Reports from './pages/reports/Reports';
import OTApprovals from './pages/attendance/OTApprovals'; 
import MobileDashboard from './pages/mobile/MobileDashboard';
import MobileAttendance from './pages/mobile/MobileAttendance';
import CalendarPage from './pages/calendar/CalendarPage';
import HrSettings from './pages/organization/HrSettings';
import ProbationApprovals from './pages/employee/ProbationApprovals';
import FleetManagement from './pages/fleet/FleetManagement';
import FleetReports from './pages/fleet/FleetReports';
import { ConfirmProvider } from './contexts/ConfirmContext';
import GlobalNetworkNotice from './components/GlobalNetworkNotice';

import PayrollRuns from './pages/payroll/PayrollRuns';
import DailyWagePayroll from './pages/payroll/DailyWagePayroll';
import DailyWageSettings from './pages/payroll/DailyWageSettings';

// ðŸ†• à¶†à¶»à¶šà·Šà·‚à·’à¶­ Route à¶‘à¶š (à¶½à·œà¶œà·Š à·€à·™à¶½à· à¶±à·à¶­à·Šà¶±à¶¸à·Š Login à¶‘à¶šà¶§ à¶ºà·€à¶±à·€à·)
const ProtectedRoute = ({ requiredPermission, children }: { requiredPermission?: string, children: ReactNode }) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const permissions = JSON.parse(localStorage.getItem('permissions') || '{}');

  // 1. à¶½à·œà¶œà·Š à·€à·™à¶½à· à¶±à·à¶­à·Šà¶±à¶¸à·Š à¶šà·™à¶½à·’à¶±à·Šà¶¸ Login à¶‘à¶šà¶§ à¶ºà·€à¶±à·Šà¶±
  if (!token) return <Navigate to="/" replace />;

  // 2. Permission à¶‘à¶šà¶šà·Š à¶…à·€à·à·Šâ€à¶º à¶±à¶¸à·Š à¶’à¶š à¶´à¶»à·“à¶šà·Šà·‚à· à¶šà¶»à¶±à·Šà¶±
  if (requiredPermission) {
    const isSuperAdmin = user.roles?.includes('SUPER_ADMIN');
    const isAdmin = user.roles?.includes('ADMIN');

    if (isSuperAdmin || isAdmin) return <>{children}</>;

    if (!permissions[requiredPermission]?.view) {
      return (
        <div className="flex h-full items-center justify-center">
          <div className="text-center p-8 bg-red-50 rounded-xl border border-red-200">
            <h2 className="text-2xl font-bold text-red-600 mb-2">Access Denied</h2>
            <p className="text-gray-600">You do not have permission to view this page.</p>
          </div>
        </div>
      );
    }
  }
  return <>{children}</>;
};

function App() {
  return (
    <ConfirmProvider>
      <Router>
        <GlobalNetworkNotice />
        <Routes>
          {/* ================= PUBLIC ROUTES ================= */}
          <Route path="/" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* ================= MOBILE APP ROUTES ================= */}
          <Route element={<MobileLayout />}>
            <Route path="/m-dashboard" element={<ProtectedRoute requiredPermission="DASHBOARD"><MobileDashboard /></ProtectedRoute>} />
            <Route path="/m/attendance" element={<ProtectedRoute requiredPermission="ESS_ATTENDANCE"><AttendancePunch /></ProtectedRoute>} />
            <Route path="/m/attendance/history" element={<ProtectedRoute requiredPermission="ESS_ATTENDANCE"><AttendanceHistory /></ProtectedRoute>} />
            <Route path="/m/attendance/team" element={<ProtectedRoute requiredPermission="SUPERVISOR_ATTENDANCE"><SupervisorAttendance /></ProtectedRoute>} />
            <Route path="/m/leaves" element={<ProtectedRoute requiredPermission="ESS_LEAVE"><LeaveManagement /></ProtectedRoute>} />
            <Route path="/m/leaves/my-approvals" element={<ProtectedRoute requiredPermission="ESS_LEAVE"><ApprovalRequests /></ProtectedRoute>} />
            <Route path="/m/notices" element={<NoticeBoard />} />
            <Route path="/m/employees" element={<ProtectedRoute requiredPermission="EMP_MANAGEMENT"><EmployeeManagement /></ProtectedRoute>} />
            <Route path="/m/payroll/my-payslips" element={<ProtectedRoute requiredPermission="MY_PAYSLIPS"><MyPayslips /></ProtectedRoute>} />
          </Route>

          {/* ================= DESKTOP PROTECTED ROUTES ================= */}
          <Route element={<MainLayout />}>
            {/* ðŸ†• Dashboard à¶‘à¶šà¶§ à¶ºà¶±à·Šà¶± Login à·€à·™à¶½à· à¶‰à¶±à·Šà¶± à¶•à¶±à·š */}
            <Route path="/dashboard" element={<ProtectedRoute requiredPermission="DASHBOARD"><Dashboard /></ProtectedRoute>} />
            
            <Route path="/calendar" element={<ProtectedRoute requiredPermission="CALENDAR"><CalendarPage /></ProtectedRoute>} />

            {/* Organization */}
            <Route path="/organization/companies" element={<ProtectedRoute requiredPermission="ORG_COMPANY"><CompanyManagement /></ProtectedRoute>} />
            <Route path="/organization/branches" element={<ProtectedRoute requiredPermission="ORG_BRANCH"><BranchManagement /></ProtectedRoute>} />
            <Route path="/organization/shifts" element={<ProtectedRoute requiredPermission="SHIFT_MANAGEMENT"><ShiftManagement /></ProtectedRoute>} />
            <Route path="/organization/departments" element={<ProtectedRoute requiredPermission="ORG_DEPARTMENT"><DepartmentManagement /></ProtectedRoute>} />
            <Route path="/organization/grades" element={<ProtectedRoute requiredPermission="ORG_GRADE"><GradeManagement /></ProtectedRoute>} />
            <Route path="/organization/designations" element={<ProtectedRoute requiredPermission="ORG_DESIGNATION"><DesignationManagement /></ProtectedRoute>} />
            <Route path="/organization/hr-settings" element={<ProtectedRoute requiredPermission="ORG_COMPANY"><HrSettings /></ProtectedRoute>} />

            {/* Employees */}
            <Route path="/employees" element={<ProtectedRoute requiredPermission="EMP_MANAGEMENT"><EmployeeManagement /></ProtectedRoute>} />
            <Route path="/movements" element={<ProtectedRoute requiredPermission="EMP_MANAGEMENT"><MovementApprovals /></ProtectedRoute>} />
            <Route path="/employees/probation-approvals" element={<ProtectedRoute requiredPermission="EMP_MANAGEMENT"><ProbationApprovals /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="/admin/users" element={<ProtectedRoute requiredPermission="USER_USERS"><UserManagement /></ProtectedRoute>} />
            <Route path="/admin/roles" element={<ProtectedRoute requiredPermission="USER_ROLES"><RoleManagement /></ProtectedRoute>} />
            <Route path="/admin/permissions" element={<ProtectedRoute requiredPermission="USER_ROLE_RIGHTS"><RolePermissions /></ProtectedRoute>} />
            <Route path="/admin/audit-logs" element={<ProtectedRoute requiredPermission="USER_ROLES"><AuditLogPage /></ProtectedRoute>} />

            {/* Attendance & Devices */}
            <Route path="/attendance" element={<ProtectedRoute requiredPermission="ESS_ATTENDANCE"><AttendancePunch /></ProtectedRoute>} />
            <Route path="/attendance/history" element={<ProtectedRoute requiredPermission="ESS_ATTENDANCE"><AttendanceHistory /></ProtectedRoute>} />
            <Route path="/attendance/adjustment-approvals" element={<ProtectedRoute requiredPermission="ESS_ATTENDANCE"><AdjustmentApprovals /></ProtectedRoute>} />
            <Route path="/attendance/report" element={<ProtectedRoute requiredPermission="HR_ATTENDANCE_REPORT"><AdminAttendance /></ProtectedRoute>} />
            <Route path="/attendance/ot-approvals" element={<ProtectedRoute requiredPermission="OT_APPROVALS"><OTApprovals /></ProtectedRoute>} />
            <Route path="/attendance/team" element={<ProtectedRoute requiredPermission="SUPERVISOR_ATTENDANCE"><SupervisorAttendance /></ProtectedRoute>} />
            <Route path="/attendance/devices" element={<ProtectedRoute requiredPermission="HR_ATTENDANCE_REPORT"><DeviceManagement /></ProtectedRoute>} />
            
            {/* ðŸ†• Device Details Route */}
            <Route path="/devices/:id" element={<ProtectedRoute requiredPermission="HR_ATTENDANCE_REPORT"><DeviceDetails /></ProtectedRoute>} />
            
            <Route path="/m/attendance" element={<MobileAttendance />} /> 

            {/* Leaves */}
            <Route path="/leaves" element={<ProtectedRoute requiredPermission="ESS_LEAVE"><LeaveManagement /></ProtectedRoute>} />
            <Route path="/leaves/my-approvals" element={<ProtectedRoute requiredPermission="ESS_LEAVE"><ApprovalRequests /></ProtectedRoute>} />
            <Route path="/leaves/approvals" element={<ProtectedRoute requiredPermission="HR_LEAVE_APPROVAL"><LeaveApproval /></ProtectedRoute>} />
            <Route path="/leaves/covers" element={<ProtectedRoute requiredPermission="ESS_LEAVE"><CoverRequests /></ProtectedRoute>} />
            <Route path="/leaves/settings" element={<ProtectedRoute requiredPermission="HR_LEAVE_APPROVAL"><LeaveSettings /></ProtectedRoute>} />

            {/* Profile & Reports */}
            <Route path="/profile" element={<ProtectedRoute requiredPermission="ESS_PROFILE"><MyProfile /></ProtectedRoute>} />
            <Route path="/reports/employee-analytics" element={<ProtectedRoute requiredPermission="HR_ANALYTICS"><EmployeeAnalytics /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute requiredPermission="HR_ANALYTICS"><Reports /></ProtectedRoute>} />

            {/* Communication & Assets */}
            <Route path="/notices" element={<ProtectedRoute requiredPermission="COMMUNICATION"><NoticeBoard /></ProtectedRoute>} />
            <Route path="/assets" element={<ProtectedRoute requiredPermission="ASSET_MANAGEMENT"><AssetManagement /></ProtectedRoute>} />

            {/* Payroll */}
            <Route path="/payroll/settings" element={<ProtectedRoute requiredPermission="PAYROLL_SETTINGS"><CompanyPayrollSettings /></ProtectedRoute>} />
            <Route path="/payroll/runs" element={<ProtectedRoute requiredPermission="PAYROLL_RUNS"><PayrollRuns /></ProtectedRoute>} />  
            <Route path="/payroll/my-payslips" element={<ProtectedRoute requiredPermission="MY_PAYSLIPS"><MyPayslips /></ProtectedRoute>} />
            <Route path="/payroll/daily-wage" element={<ProtectedRoute requiredPermission="DAILY_WAGE_PAYROLL"><DailyWagePayroll /></ProtectedRoute>} />
            <Route path="/payroll/daily-wage-settings" element={<ProtectedRoute requiredPermission="PAYROLL_SETTINGS"><DailyWageSettings /></ProtectedRoute>} />

            {/* Fleet & Reports */}
            <Route path="/fleet" element={<ProtectedRoute requiredPermission="FLEET_MANAGEMENT"><FleetManagement /></ProtectedRoute>} />
            <Route path="/fleet/reports" element={<ProtectedRoute requiredPermission="FLEET_REPORTS"><FleetReports /></ProtectedRoute>} />
          </Route>
        </Routes>
      </Router>
    </ConfirmProvider>
  );
}

export default App;

