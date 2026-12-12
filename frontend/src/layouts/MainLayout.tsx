import { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronDown, LayoutDashboard, Users, FileText,
  Clock, Calendar, DollarSign, Building2, Settings, Shield,
  AArrowUp, AArrowDown, LogOut, Menu, MonitorSmartphone, X,
  Activity, ChevronsLeft, ChevronsRight, Megaphone, Box, FileSpreadsheet,
  Minus, UserCheck, Car, BarChart3 // ðŸ†• BarChart3 à¶…à¶ºà·’à¶šà¶±à·Š à¶‘à¶š à¶‘à¶šà¶­à·” à¶šà·…à·
} from 'lucide-react';
import NoticePopup from '../components/NoticePopup';

interface MenuItem {
  name: string;
  path?: string;
  icon?: React.ReactNode;
  code?: string;
  requireEmployee?: boolean;
  children?: MenuItem[];
}

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const permissions = JSON.parse(localStorage.getItem('permissions') || '{}');

  const isSuperAdmin = user.roles?.includes('SUPER_ADMIN');
  const isAdmin = user.roles?.includes('ADMIN');
  const isHR = user.roles?.includes('HR_EXECUTIVE');
  const hasEmployee = !!user.employeeId;

  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  useEffect(() => {
    const savedSize = localStorage.getItem('hrm_font_size') as 'sm' | 'base' | 'lg';
    if (savedSize) setFontSize(savedSize);
  }, []);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const changeFontSize = (size: 'sm' | 'base' | 'lg') => {
    setFontSize(size);
    localStorage.setItem('hrm_font_size', size);
  };

  const confirmLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('permissions');
    sessionStorage.removeItem('dismissed_popups');
    navigate('/');
  };

  const hasAccess = (code?: string) => {
    if (!code) return true;
    if (code === 'DASHBOARD') return true;
    if (isSuperAdmin || isAdmin) return true;
    return permissions[code]?.view === true;
  };

  const toggleMenu = (name: string) => {
    setExpandedMenus(prev =>
      prev.includes(name) ? prev.filter(m => m !== name) : [...prev, name]
    );
  };

  const menuTree: MenuItem[] = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="h-5 w-5" />, code: 'DASHBOARD' },
    { name: 'Calendar', path: '/calendar', icon: <Calendar className="h-5 w-5" />, code: 'CALENDAR' },
    { name: 'My Profile', path: '/profile', icon: <Users className="h-5 w-5" />, code: 'ESS_PROFILE', requireEmployee: true },
    {
      name: 'Communication', icon: <Megaphone className="h-5 w-5" />,
      children: [{ name: 'Notice Board', path: '/notices', icon: <Megaphone className="h-4 w-4" /> }]
    },
    {
      name: 'Employees HR', icon: <Users className="h-5 w-5" />,
      children: [
        { name: 'All Employees', path: '/employees', icon: <Users className="h-4 w-4" />, code: 'EMP_MANAGEMENT' },
        { name: 'Movement Approvals', path: '/movements', icon: <Activity className="h-4 w-4" />, code: 'EMP_MANAGEMENT' },
        { name: 'Probation Approvals', path: '/employees/probation-approvals', icon: <UserCheck className="h-4 w-4" />, code: 'EMP_MANAGEMENT' },
      ]
    },
    {
      name: 'Operations', icon: <Box className="h-5 w-5" />,
      children: [
        { name: 'Asset Management', path: '/assets', icon: <Box className="h-4 w-4" />, code: 'ASSET_MANAGEMENT' },
        { name: 'Fleet & Trips', path: '/fleet', icon: <Car className="h-4 w-4" />, code: 'FLEET_MANAGEMENT' },
        { name: 'Fuel Reports', path: '/fleet/reports', icon: <BarChart3 className="h-4 w-4" />, code: 'FLEET_REPORTS' }, // ðŸ†• à¶…à¶½à·”à¶­à·Š à¶½à·’à¶±à·Šà¶šà·Š à¶‘à¶š
      ]
    },
    {
      name: 'Reports', icon: <FileText className="h-5 w-5" />,
      children: [
        { name: 'Employee Analytics', path: '/reports/employee-analytics', icon: <FileText className="h-4 w-4" />, code: 'HR_ANALYTICS' },
        { name: 'System Reports', path: '/reports', icon: <FileSpreadsheet className="h-4 w-4" />, code: 'HR_ANALYTICS' },
      ]
    },
    {
      name: 'Attendance', icon: <Clock className="h-5 w-5" />,
      children: [
        { name: 'Attendance Punch', path: '/attendance', icon: <Clock className="h-4 w-4" />, code: 'ESS_ATTENDANCE', requireEmployee: true },
        { name: 'My History', path: '/attendance/history', icon: <Calendar className="h-4 w-4" />, code: 'ESS_ATTENDANCE', requireEmployee: true },
        { name: 'Adjustment Approvals', path: '/attendance/adjustment-approvals', icon: <Shield className="h-4 w-4" />, code: 'ESS_ATTENDANCE' },
        { name: 'Attendance Report', path: '/attendance/report', icon: <FileText className="h-4 w-4" />, code: 'HR_ATTENDANCE_REPORT' },
        { name: 'OT Approvals', path: '/attendance/ot-approvals', icon: <Clock className="h-4 w-4" />, code: 'OT_APPROVALS', requireEmployee: true },
        { name: 'Manage Devices', path: '/attendance/devices', icon: <MonitorSmartphone className="h-4 w-4" />, code: 'HR_ATTENDANCE_REPORT' },
        { name: 'Team Attendance', path: '/attendance/team', icon: <Users className="h-4 w-4" />, code: 'SUPERVISOR_ATTENDANCE', requireEmployee: true },
      ]
    },
    {
      name: 'Leaves', icon: <Calendar className="h-5 w-5" />,
      children: [
        { name: 'My Leaves', path: '/leaves', icon: <Calendar className="h-4 w-4" />, code: 'ESS_LEAVE', requireEmployee: true },
        { name: 'My Approvals', path: '/leaves/my-approvals', icon: <Shield className="h-4 w-4" />, code: 'ESS_LEAVE', requireEmployee: true },
        { name: 'Leave Approvals (Admin)', path: '/leaves/approvals', icon: <Shield className="h-4 w-4" />, code: 'HR_LEAVE_APPROVAL' },
        { name: 'Leave Settings', path: '/leaves/settings', icon: <Settings className="h-4 w-4" />, code: 'HR_LEAVE_APPROVAL' },
      ]
    },
    {
      name: 'Payroll', icon: <DollarSign className="h-5 w-5" />,
      children: [
        { name: 'Payroll Settings', path: '/payroll/settings', icon: <Settings className="h-4 w-4" />, code: 'PAYROLL_SETTINGS' },
        { name: 'Payroll Runs', path: '/payroll/runs', icon: <DollarSign className="h-4 w-4" />, code: 'PAYROLL_RUNS' },
        { name: 'Daily Wage Payroll', path: '/payroll/daily-wage', icon: <Calendar className="h-4 w-4" />, code: 'DAILY_WAGE_PAYROLL' },
        { name: 'Daily Wage Settings', path: '/payroll/daily-wage-settings', icon: <Settings className="h-4 w-4" />, code: 'PAYROLL_SETTINGS' },
        { name: 'My Payslips', path: '/payroll/my-payslips', icon: <FileText className="h-4 w-4" />, code: 'MY_PAYSLIPS', requireEmployee: true },
      ]
    },
    {
      name: 'Organization', icon: <Building2 className="h-5 w-5" />,
      children: [
        { name: 'Companies', path: '/organization/companies', icon: <Building2 className="h-4 w-4" />, code: 'ORG_COMPANY' },
        { name: 'Branches', path: '/organization/branches', icon: <Building2 className="h-4 w-4" />, code: 'ORG_BRANCH' },
        { name: 'Shift Management', path: '/organization/shifts', icon: <Clock className="h-4 w-4" />, code: 'SHIFT_MANAGEMENT' },
        { name: 'Departments', path: '/organization/departments', icon: <Building2 className="h-4 w-4" />, code: 'ORG_DEPARTMENT' },
        { name: 'Grades', path: '/organization/grades', icon: <AArrowUp className="h-4 w-4" />, code: 'ORG_GRADE' },
        { name: 'Designations', path: '/organization/designations', icon: <Users className="h-4 w-4" />, code: 'ORG_DESIGNATION' },
        { name: 'HR Settings', path: '/organization/hr-settings', icon: <Settings className="h-4 w-4" />, code: 'ORG_COMPANY' },
      ]
    },
    {
      name: 'Administration', icon: <Settings className="h-5 w-5" />,
      children: [
        { name: 'User Management', path: '/admin/users', icon: <Users className="h-4 w-4" />, code: 'USER_USERS' },
        { name: 'Role Management', path: '/admin/roles', icon: <Shield className="h-4 w-4" />, code: 'USER_ROLES' },
        { name: 'Role Permissions', path: '/admin/permissions', icon: <Shield className="h-4 w-4" />, code: 'USER_ROLE_RIGHTS' },
        { name: 'Audit Logs', path: '/admin/audit-logs', icon: <Shield className="h-4 w-4" />, code: 'USER_ROLES' },
      ]
    }
  ];

  const filteredMenu = menuTree.map(item => {
    if (item.children) {
      const visibleChildren = item.children.filter(child => hasAccess(child.code)).filter(child => !child.requireEmployee || hasEmployee);
      if (visibleChildren.length > 0) return { ...item, children: visibleChildren };
      return null;
    }
    if (!hasAccess(item.code)) return null;
    if (item.requireEmployee && !hasEmployee) return null;
    return item;
  }).filter(Boolean) as MenuItem[];

  const roleDisplay = isSuperAdmin ? 'Super Admin' : isAdmin ? 'Administrator' : isHR ? 'HR Executive' : 'Employee';
  const fontSizeClass = fontSize === 'sm' ? 'text-sm' : fontSize === 'lg' ? 'text-[17px]' : 'text-base';

  return (
    <div className={`flex h-screen bg-[#f8fafc] overflow-hidden print:block print:h-auto print:bg-white ${fontSizeClass}`}>
      <NoticePopup />

      {isSidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 md:hidden transition-opacity" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar - Deep Navy Theme */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 bg-[#0c1c36] text-slate-300 flex flex-col transition-all duration-300 ease-in-out print:hidden shadow-2xl
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
        ${isCollapsed ? 'w-64 md:w-[80px]' : 'w-72'}
      `}>
        <div className={`h-16 flex items-center ${isCollapsed ? 'md:justify-center' : 'justify-between'} px-4 md:px-6 border-b border-[#1e3a8a]/50 bg-[#0a1629]`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="bg-[#f97316] p-2 rounded-xl shrink-0 shadow-lg shadow-orange-500/30">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div className={`transition-opacity duration-300 whitespace-nowrap ${isCollapsed ? 'md:hidden opacity-0' : 'opacity-100'}`}>
              <h1 className="text-[17px] font-bold text-white tracking-wide leading-tight">HRM System</h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase mt-0.5">Enterprise Edition</p>
            </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-slate-400 hover:text-white">
            <X className="h-6 w-6" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto overflow-x-hidden custom-scrollbar">
          {filteredMenu.map((item) => {
            if (item.children) {
              const isExpanded = expandedMenus.includes(item.name);
              const isChildActive = item.children.some(child => location.pathname === child.path);

              return (
                <div key={item.name} className="mb-1">
                  <button
                    onClick={() => {
                      if (isCollapsed) {
                        setIsCollapsed(false);
                        if (!isExpanded) toggleMenu(item.name);
                      } else {
                        toggleMenu(item.name);
                      }
                    }}
                    title={isCollapsed ? item.name : undefined}
                    className={`w-full flex items-center ${isCollapsed ? 'md:justify-center' : 'justify-between'} px-3 py-2.5 rounded-xl transition-all font-medium text-sm ${
                      isChildActive && !isExpanded && !isCollapsed ? 'bg-[#1e3a8a]/50 text-white' : 'text-slate-400 hover:bg-[#1e3a8a]/30 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center">
                      <span className={`${isCollapsed ? 'md:mr-0' : 'mr-3'} shrink-0`}>{item.icon}</span>
                      <span className={`whitespace-nowrap transition-opacity duration-300 ${isCollapsed ? 'md:hidden opacity-0' : 'opacity-100'}`}>{item.name}</span>
                    </div>
                    {!isCollapsed && (
                      <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-[#f97316]' : 'text-slate-600'}`} />
                    )}
                  </button>

                  {!isCollapsed && (
                    <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-96 opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                      <div className="ml-4 pl-3 border-l border-[#1e3a8a]/50 space-y-1">
                        {item.children.map((child) => (
                          <Link
                            key={child.path}
                            to={child.path!}
                            className={`block px-3 py-2 rounded-lg transition-all text-[13px] whitespace-nowrap ${
                              location.pathname === child.path
                                ? 'bg-[#005b9f] text-white font-semibold shadow-md'
                                : 'text-slate-400 hover:bg-[#1e3a8a]/30 hover:text-white'
                            }`}
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.path}
                to={item.path!}
                title={isCollapsed ? item.name : undefined}
                className={`flex items-center ${isCollapsed ? 'md:justify-center' : ''} px-3 py-2.5 rounded-xl transition-all font-medium text-sm ${
                  location.pathname === item.path
                    ? 'bg-[#005b9f] text-white shadow-md'
                    : 'text-slate-400 hover:bg-[#1e3a8a]/30 hover:text-white'
                }`}
              >
                <span className={`${isCollapsed ? 'md:mr-0' : 'mr-3'} shrink-0`}>{item.icon}</span>
                <span className={`whitespace-nowrap transition-opacity duration-300 ${isCollapsed ? 'md:hidden opacity-0' : 'opacity-100'}`}>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden print:overflow-visible print:block bg-[#f8fafc]">
        
        {/* Header */}
        <header className="h-[72px] bg-white shadow-sm border-b border-slate-200 flex items-center justify-between px-4 md:px-8 z-10 print:hidden sticky top-0">
          <div className="flex items-center gap-3 md:gap-5">
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg -ml-2 transition-colors">
              <Menu className="h-6 w-6" />
            </button>
            <button onClick={() => setIsCollapsed(!isCollapsed)} className="hidden md:flex p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 rounded-lg transition-colors border border-transparent hover:border-slate-200" title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}>
              {isCollapsed ? <ChevronsRight className="h-5 w-5" /> : <ChevronsLeft className="h-5 w-5" />}
            </button>

            <div>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight line-clamp-1 flex items-center gap-2">
                Welcome, {user.username || 'Admin'}
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5 flex items-center gap-1.5">
                Role: <span className="bg-blue-50 text-[#005b9f] px-2 py-0.5 rounded-md font-semibold border border-blue-100">{roleDisplay}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
            <div className="hidden md:flex items-center bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 shadow-inner">
              <button onClick={() => changeFontSize('sm')} className={`p-1.5 rounded-lg transition-all ${fontSize === 'sm' ? 'bg-white shadow-sm text-[#005b9f] ring-1 ring-slate-900/5' : 'text-slate-400 hover:text-slate-600'}`} title="Small Text"><AArrowDown className="h-4 w-4" /></button>
              <button onClick={() => changeFontSize('base')} className={`p-1.5 rounded-lg transition-all ${fontSize === 'base' ? 'bg-white shadow-sm text-[#005b9f] ring-1 ring-slate-900/5' : 'text-slate-400 hover:text-slate-600'}`} title="Normal Text"><Minus className="h-4 w-4" /></button>
              <button onClick={() => changeFontSize('lg')} className={`p-1.5 rounded-lg transition-all ${fontSize === 'lg' ? 'bg-white shadow-sm text-[#005b9f] ring-1 ring-slate-900/5' : 'text-slate-400 hover:text-slate-600'}`} title="Large Text"><AArrowUp className="h-4 w-4" /></button>
            </div>

            <div className="w-px h-6 bg-slate-200 hidden md:block"></div>

            <button onClick={() => setIsLogoutModalOpen(true)} className="group bg-white text-slate-600 hover:text-rose-600 px-4 py-2 rounded-xl hover:bg-rose-50 transition-all font-semibold flex items-center gap-2 border border-slate-200 hover:border-rose-200 shadow-sm text-sm active:scale-95">
              <LogOut className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" /> <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8 print:p-0 print:overflow-visible custom-scrollbar">
          <Outlet />
        </main>
      </div>

      {/* LOGOUT CONFIRMATION MODAL */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="p-8 text-center">
              <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-rose-50 mb-6 border-[6px] border-white shadow-sm ring-1 ring-rose-100">
                <LogOut className="h-8 w-8 text-rose-500 ml-1" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Ready to leave?</h3>
              <p className="text-sm text-slate-500 leading-relaxed px-2">
                Are you sure you want to log out? You will need to login again to access the system.
              </p>
            </div>
            <div className="px-6 py-5 bg-slate-50/80 border-t border-slate-100 flex justify-center gap-3">
              <button onClick={() => setIsLogoutModalOpen(false)} className="w-full px-5 py-2.5 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-800 transition-all active:scale-95 shadow-sm">
                Cancel
              </button>
              <button onClick={confirmLogout} className="w-full px-5 py-2.5 text-sm font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700 shadow-md shadow-rose-600/20 transition-all active:scale-95">
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
