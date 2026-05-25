// MECL LIMS — Core Dashboard Layout Shell (Government Portal Style)
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { 
  Home, 
  Database, 
  ClipboardList, 
  FileSpreadsheet, 
  CheckSquare, 
  ShieldCheck, 
  FileText, 
  Boxes, 
  Settings, 
  Activity, 
  UserCog, 
  Key, 
  History, 
  HelpCircle, 
  FileEdit, 
  FolderOpen,
  Menu,
  ChevronLeft,
  ChevronRight,
  Bell,
  LogOut,
  User,
  Lock,
  ChevronDown,
  Loader2
} from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Menu item configuration type
interface MenuItem {
  label: string;
  path: string;
  icon: React.ComponentType<any>;
  permission?: string;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  
  // Auth state
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  // UI States
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Refs for closing dropdowns on click outside
  const profileRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Authentication & session validation
  useEffect(() => {
    const storedUser = localStorage.getItem('lims_user');
    const storedRoles = localStorage.getItem('lims_roles');
    const storedPermissions = localStorage.getItem('lims_permissions');

    if (!storedUser) {
      toast.error('Session expired. Please log in again.');
      router.push('/login?reason=unauthenticated');
      return;
    }

    try {
      setCurrentUser(JSON.parse(storedUser));
      setUserRoles(JSON.parse(storedRoles || '[]'));
      setUserPermissions(JSON.parse(storedPermissions || '[]'));
    } catch (error) {
      router.push('/login?reason=invalid_session');
      return;
    } finally {
      setIsLoadingAuth(false);
    }
  }, [router]);

  // Click outside listener for dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileDropdownOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      localStorage.clear();
      router.push('/login');
    } catch (error) {
      toast.error('Failed to log out cleanly.');
    }
  };

  // Helper to determine if user has permission for a route
  const isSuperAdmin = userRoles.includes('SUPER_ADMIN');
  const hasPermission = (permission?: string) => {
    if (!permission) return true; // Public dashboard routes
    return isSuperAdmin || userPermissions.includes(permission);
  };

  // Sidebar Menu Definition (grouped by specifications)
  const menuSections: MenuSection[] = [
    {
      title: 'Operations',
      items: [
        { label: 'Dashboard Overview', path: '/dashboard', icon: Home },
        { label: 'Sample Registration', path: '/dashboard/sample-reg', icon: Database, permission: 'SAMPLE.READ' },
        { label: 'Job Allotment', path: '/dashboard/job-allotment', icon: ClipboardList, permission: 'JOB.READ' },
        { label: 'Worksheets', path: '/dashboard/worksheets', icon: FileSpreadsheet, permission: 'RESULT.CREATE' }
      ]
    },
    {
      title: 'Review & Reports',
      items: [
        { label: 'Reviews', path: '/dashboard/reviews', icon: CheckSquare, permission: 'REVIEW.EXECUTE' },
        { label: 'Approvals', path: '/dashboard/approvals', icon: ShieldCheck, permission: 'APPROVAL.EXECUTE' },
        { label: 'Test Reports', path: '/dashboard/test-reports', icon: FileText, permission: 'REPORT.DOWNLOAD' }
      ]
    },
    {
      title: 'Management',
      items: [
        { label: 'Inventory Store', path: '/dashboard/inventory', icon: Boxes, permission: 'INVENTORY.MANAGE' },
        { label: 'Equipment & Calib.', path: '/dashboard/equipment', icon: Settings, permission: 'EQUIPMENT.MANAGE' },
        { label: 'Quality Control', path: '/dashboard/quality-control', icon: Activity, permission: 'QC.MANAGE' }
      ]
    },
    {
      title: 'Administration',
      items: [
        { label: 'User Directory', path: '/dashboard/users', icon: UserCog, permission: 'USER.READ' },
        { label: 'Roles & Security', path: '/dashboard/roles', icon: Key, permission: 'ROLE.ASSIGN' },
        { label: 'Master Directories', path: '/dashboard/master', icon: Database, permission: 'MASTER.READ' },
        { label: 'Audit Logs', path: '/dashboard/audit-logs', icon: History, permission: 'AUDIT.VIEW' },
        { label: 'System Settings', path: '/dashboard/settings', icon: Settings, permission: 'SETTINGS.MANAGE' }
      ]
    },
    {
      title: 'Support & Docs',
      items: [
        { label: 'Support Tickets', path: '/dashboard/support', icon: HelpCircle, permission: 'SUPPORT.MANAGE' },
        { label: 'Change Requests', path: '/dashboard/change-requests', icon: FileEdit, permission: 'CHANGE.MANAGE' },
        { label: 'Document Library', path: '/dashboard/documents', icon: FolderOpen, permission: 'DOCUMENT.MANAGE' }
      ]
    }
  ];

  // Filter sections and items based on permissions
  const filteredSections = menuSections.map(section => ({
    ...section,
    items: section.items.filter(item => hasPermission(item.permission))
  })).filter(section => section.items.length > 0);

  // Generate breadcrumb indicators based on current pathname
  const getBreadcrumbs = () => {
    const segments = pathname.split('/').filter(x => x);
    return segments.map((seg, idx) => {
      const url = `/${segments.slice(0, idx + 1).join('/')}`;
      const isLast = idx === segments.length - 1;
      const displayLabel = seg === 'dashboard' ? 'Home' : seg.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      
      return (
        <span key={url} className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
          {idx > 0 && <span className="text-slate-350">/</span>}
          {isLast ? (
            <span className="text-slate-800 font-bold">{displayLabel}</span>
          ) : (
            <Link href={url} className="hover:text-brand-600 transition-colors">
              {displayLabel}
            </Link>
          )}
        </span>
      );
    });
  };

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-brand-600" />
        <p className="text-sm font-bold text-slate-600">Verifying LIMS security token...</p>
      </div>
    );
  }

  // Active user full name
  const userFullName = currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'LIMS User';
  const userDesignation = currentUser?.designation || 'Specialist';
  const mainRoleCode = userRoles[0] || 'EMPLOYEE';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-800 antialiased">
      <ToastContainer />

      {/* =======================================================
          1. GOVT BRANDING & UTILITY TOP HEADER
          ======================================================= */}
      <header className="sticky top-0 z-40 w-full flex flex-col elevation-sm">
        {/* National Utility Strip */}
        <div className="bg-[#0f172a] text-slate-300 text-[10px] sm:text-[11px] font-semibold px-6 py-1.5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-4">
            <span className="tracking-wider text-slate-400">भारत सरकार | GOVERNMENT OF INDIA</span>
            <span className="hidden md:inline text-slate-600">|</span>
            <span className="hidden md:inline text-slate-400">खान मंत्रालय | MINISTRY OF MINES</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Official Portal of MECL</span>
          </div>
        </div>

        {/* Tricolor Identity Ribbon */}
        <div className="h-1 bg-gradient-to-r from-[#ff9933] via-white to-[#128807] w-full" />

        {/* Enterprise Brand Header */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              className="lg:hidden p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-400"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Sidebar Toggle (Desktop) */}
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="hidden lg:block p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
            >
              {isSidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>

            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-lg sm:text-xl tracking-wide text-slate-850">
                MECL <span className="text-brand-650 bg-gradient-to-r from-brand-700 to-brand-550 bg-clip-text text-transparent">LIMS</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-brand-50 text-brand-700 border border-brand-200 rounded-full">
                PSU Portal
              </span>
            </div>

            {/* Breadcrumb Indicators */}
            <div className="hidden md:flex items-center gap-2 border-l border-slate-200 pl-4 ml-2">
              {getBreadcrumbs()}
            </div>
          </div>

          {/* Quick Actions & Profile Panel */}
          <div className="flex items-center gap-3">
            {/* Notifications Panel */}
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg relative transition-all"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-danger-500" />
              </button>

              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl elevation-lg overflow-hidden z-50">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-display font-bold text-xs text-slate-700">Notifications</span>
                    <button className="text-[10px] text-brand-600 hover:underline">Mark all read</button>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 text-xs">
                    <div className="p-3.5 hover:bg-slate-50 flex gap-2">
                      <div className="h-2 w-2 rounded-full bg-brand-500 mt-1.5 shrink-0" />
                      <div>
                        <p className="font-bold text-slate-700">Database Seed Completed</p>
                        <p className="text-slate-400 mt-0.5">Primary roles and accounts populated successfully.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="flex items-center gap-2 pl-2 pr-1.5 py-1 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all focus:outline-none"
              >
                <div className="h-7 w-7 rounded-lg bg-brand-600 text-white font-display font-bold text-xs flex items-center justify-center uppercase elevation-sm">
                  {currentUser?.firstName[0] || 'U'}
                </div>
                <div className="hidden sm:block text-left text-xs font-semibold text-slate-700 pr-1 select-none">
                  <p className="truncate max-w-[120px] font-bold">{userFullName}</p>
                  <p className="text-[10px] text-slate-400 font-medium truncate max-w-[120px]">{mainRoleCode}</p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </button>

              {isProfileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl elevation-lg overflow-hidden z-50">
                  <div className="p-3 bg-slate-50 border-b border-slate-150">
                    <p className="text-xs font-bold text-slate-800 truncate">{userFullName}</p>
                    <p className="text-[10px] text-slate-400 font-medium truncate">{currentUser?.email}</p>
                  </div>
                  <div className="p-1.5 text-xs text-slate-700">
                    <Link
                      href="/dashboard/profile"
                      className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 transition-all font-semibold"
                      onClick={() => setIsProfileDropdownOpen(false)}
                    >
                      <User className="h-4 w-4 text-slate-400" />
                      <span>My Profile</span>
                    </Link>
                    <Link
                      href="/dashboard/change-password"
                      className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 transition-all font-semibold"
                      onClick={() => setIsProfileDropdownOpen(false)}
                    >
                      <Lock className="h-4 w-4 text-slate-400" />
                      <span>Change Password</span>
                    </Link>
                    <hr className="my-1 border-slate-100" />
                    <button
                      onClick={() => {
                        setIsProfileDropdownOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 rounded-lg hover:bg-danger-50 text-danger-600 transition-all font-bold"
                    >
                      <LogOut className="h-4 w-4 text-danger-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* =======================================================
          2. CORE CONTENT WRAPPER: SIDEBAR + MAIN PAGE
          ======================================================= */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* SIDEBAR NAVIGATION (DESKTOP) */}
        <aside
          className={`hidden lg:flex flex-col bg-white border-r border-slate-200 transition-all duration-300 ${
            isSidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          <div className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-5 select-none">
            {filteredSections.map((section, secIdx) => (
              <div key={secIdx} className="flex flex-col gap-1.5">
                {/* Section Title (only visible if sidebar expanded) */}
                {!isSidebarCollapsed && (
                  <h4 className="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-400 px-3">
                    {section.title}
                  </h4>
                )}

                {/* Items */}
                <div className="flex flex-col gap-0.5">
                  {section.items.map((item, itemIdx) => {
                    const isActive = pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path));
                    const Icon = item.icon;

                    return (
                      <Link
                        key={itemIdx}
                        href={item.path}
                        title={isSidebarCollapsed ? item.label : undefined}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-brand-50 text-brand-700 border-l-4 border-brand-600 pl-2 rounded-l-none'
                            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
                        }`}
                      >
                        <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-brand-650' : 'text-slate-400'}`} />
                        {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="p-3.5 border-t border-slate-150 bg-slate-50/50 text-[10px] font-semibold text-slate-400 text-center">
            {!isSidebarCollapsed ? (
              <p>MECL LIMS Portal v1.1</p>
            ) : (
              <p>v1.1</p>
            )}
          </div>
        </aside>

        {/* MOBILE SIDEBAR DRAW (OVERLAY DRAWER) */}
        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden bg-slate-900/40 backdrop-blur-xs">
            <div className="w-64 bg-white h-full flex flex-col border-r border-slate-200">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <span className="font-display font-extrabold text-slate-800">MECL LIMS</span>
                <button
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="p-1 hover:bg-slate-100 rounded-lg text-slate-500"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-5">
                {filteredSections.map((section, secIdx) => (
                  <div key={secIdx} className="flex flex-col gap-1.5">
                    <h4 className="text-[10px] font-display font-extrabold uppercase tracking-wider text-slate-400 px-3">
                      {section.title}
                    </h4>
                    <div className="flex flex-col gap-0.5">
                      {section.items.map((item, itemIdx) => {
                        const isActive = pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path));
                        const Icon = item.icon;

                        return (
                          <Link
                            key={itemIdx}
                            href={item.path}
                            onClick={() => setIsMobileSidebarOpen(false)}
                            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                              isActive
                                ? 'bg-brand-50 text-brand-700 border-l-4 border-brand-600 pl-2 rounded-l-none'
                                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
                            }`}
                          >
                            <Icon className="h-4.5 w-4.5 text-slate-400" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1" onClick={() => setIsMobileSidebarOpen(false)} />
          </div>
        )}

        {/* MAIN PANEL CONTENT VIEW */}
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8 flex flex-col">
          <div className="max-w-7xl w-full mx-auto flex-1 flex flex-col gap-6 animate-fade-in">
            {children}
          </div>
        </main>

      </div>
    </div>
  );
}
