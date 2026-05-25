// MECL LIMS — Primary Dashboard Workstation Page
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Database, 
  ClipboardList, 
  FileSpreadsheet, 
  FileText, 
  TrendingUp, 
  AlertTriangle, 
  PlusCircle, 
  ArrowRight, 
  Clock, 
  FlaskConical, 
  ShieldAlert,
  Loader2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

export default function DashboardHome() {
  const [user, setUser] = useState<any>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [currentDate, setCurrentDate] = useState('');

  // Recharts hydration fix
  useEffect(() => {
    setIsMounted(true);
    const storedUser = localStorage.getItem('lims_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    // Set Indian formatted date (dd/MM/yyyy)
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    setCurrentDate(`${day}/${month}/${year}`);
  }, []);

  // Summary KPI mock values
  const kpis = [
    {
      title: 'Total Samples Registered',
      value: '14,250',
      change: '+12% from last month',
      isPositive: true,
      icon: Database,
      bgColor: 'bg-brand-50 border-brand-200 text-brand-700',
      iconColor: 'text-brand-650'
    },
    {
      title: 'Pending Job Allotments',
      value: '84',
      change: '14 urgent drilling batches',
      isPositive: false,
      icon: ClipboardList,
      bgColor: 'bg-warning-50 border-warning-200 text-warning-700',
      iconColor: 'text-warning-600'
    },
    {
      title: 'Test Reports Generated',
      value: '2,891',
      change: 'NABL accredited output',
      isPositive: true,
      icon: FileText,
      bgColor: 'bg-success-50 border-success-200 text-success-700',
      iconColor: 'text-success-600'
    },
    {
      title: 'Active Inventory Alarms',
      value: '3',
      change: 'Critical chemical limits reached',
      isPositive: false,
      icon: ShieldAlert,
      bgColor: 'bg-danger-50 border-danger-200 text-danger-700',
      iconColor: 'text-danger-600'
    }
  ];

  // Recharts Chart Data (Monthly Sample Registration Intake)
  const monthlyIntakeData = [
    { month: 'Dec', IronOre: 1200, Bauxite: 800, Coal: 400 },
    { month: 'Jan', IronOre: 1500, Bauxite: 900, Coal: 600 },
    { month: 'Feb', IronOre: 1800, Bauxite: 1100, Coal: 500 },
    { month: 'Mar', IronOre: 2200, Bauxite: 1300, Coal: 700 },
    { month: 'Apr', IronOre: 2100, Bauxite: 1200, Coal: 650 },
    { month: 'May', IronOre: 2500, Bauxite: 1400, Coal: 800 }
  ];

  // Sample Status distribution chart data
  const statusDistributionData = [
    { name: 'Registered', value: 3400, color: '#38bdf8' },  // brand-400
    { name: 'Allotted', value: 2100, color: '#eab308' },    // warning-500
    { name: 'Testing', value: 4500, color: '#0284c7' },     // brand-600
    { name: 'Review/Approval', value: 1200, color: '#16a34a' } // success-600
  ];

  // Mock list of 5 recent sample registrations
  const recentRegistrations = [
    { id: '1', number: 'MECL/LAB/2026/04910', date: '24/05/2026', customer: 'Tata Steel Ltd.', type: 'IRON_ORE', count: 180, status: 'Registered' },
    { id: '2', number: 'MECL/LAB/2026/04909', date: '23/05/2026', customer: 'NALCO Bauxite', type: 'BAUXITE', count: 95, status: 'JobAllotted' },
    { id: '3', number: 'MECL/LAB/2026/04908', date: '23/05/2026', customer: 'Coal India Ltd.', type: 'COAL', count: 320, status: 'Testing' },
    { id: '4', number: 'MECL/LAB/2026/04907', date: '22/05/2026', customer: 'Jindal Power', type: 'COAL', count: 150, status: 'Completed' },
    { id: '5', number: 'MECL/LAB/2026/04906', date: '21/05/2026', customer: 'Mineral Corp.', type: 'PETROLOGY', count: 12, status: 'Approved' }
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Registered':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 text-brand-700 border border-brand-200">Registered</span>;
      case 'JobAllotted':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-warning-50 text-warning-700 border border-warning-200">Job Allotted</span>;
      case 'Testing':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">Assaying</span>;
      case 'Completed':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-success-50 text-success-700 border border-success-200">Completed</span>;
      case 'Approved':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#128807]/10 text-[#128807] border border-[#128807]/20">Approved</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-50 text-slate-600 border border-slate-200">{status}</span>;
    }
  };

  const getSampleTypeBadge = (type: string) => {
    switch (type) {
      case 'IRON_ORE':
        return <span className="text-slate-600 font-semibold text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Iron Ore</span>;
      case 'BAUXITE':
        return <span className="text-[#a16207] font-semibold text-xs bg-[#fef9c3] px-2 py-0.5 rounded border border-[#fef08a]">Bauxite</span>;
      case 'COAL':
        return <span className="text-[#334155] font-semibold text-xs bg-[#f1f5f9] px-2 py-0.5 rounded border border-[#e2e8f0]">Lignite Coal</span>;
      case 'PETROLOGY':
        return <span className="text-[#701a75] font-semibold text-xs bg-[#fae8ff] px-2 py-0.5 rounded border border-[#f5d0fe]">Petrology</span>;
      default:
        return <span className="text-slate-500 font-semibold text-xs">{type}</span>;
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* 1. WELCOME GOVERNMENT BANNER */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 elevation-sm">
        <div className="flex flex-col gap-1">
          <h1 className="font-display font-extrabold text-xl sm:text-2xl text-slate-800 tracking-tight">
            Welcome, <span className="text-brand-650">{user ? `${user.firstName} ${user.lastName}` : 'LIMS Officer'}</span>
          </h1>
          <p className="text-xs font-semibold text-slate-400">
            {user?.designation || 'LIMS Operations'} | {user?.department || 'Mineral Analysis Laboratory'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-slate-50 border border-slate-200 px-4 py-2 rounded-lg ml-auto md:ml-0">
          <Clock className="h-4 w-4 text-brand-600" />
          <span>Date: {currentDate || 'Loading...'}</span>
        </div>
      </div>

      {/* 2. KPI METRICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3 elevation-sm hover:elevation-md transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-display font-bold text-slate-400 tracking-wider uppercase">{kpi.title}</span>
                <div className={`p-2 rounded-lg border ${kpi.bgColor} flex items-center justify-center shrink-0`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-800 tracking-tight">{kpi.value}</p>
                <p className="text-[10px] text-slate-450 font-semibold mt-1 flex items-center gap-1">
                  {kpi.isPositive ? (
                    <span className="text-success-600 font-bold">▲</span>
                  ) : (
                    <span className="text-warning-600 font-bold">●</span>
                  )}
                  <span>{kpi.change}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. QUICK ACTIONS BAR */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 elevation-sm flex flex-col gap-3">
        <h3 className="font-display font-bold text-xs text-slate-400 uppercase tracking-wider">Quick Actions Portal</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Link href="/dashboard/sample-reg/new" className="flex items-center justify-between p-3.5 border border-brand-100 hover:border-brand-300 bg-brand-50/20 hover:bg-brand-50/50 rounded-xl text-brand-700 text-xs font-bold transition-all group">
            <span>New Sample Registration</span>
            <PlusCircle className="h-4 w-4 group-hover:scale-105 transition-all text-brand-650" />
          </Link>
          <Link href="/dashboard/job-allotment" className="flex items-center justify-between p-3.5 border border-warning-100 hover:border-warning-300 bg-warning-50/10 hover:bg-warning-50/30 rounded-xl text-warning-700 text-xs font-bold transition-all group">
            <span>Allot Assay Jobs</span>
            <ClipboardList className="h-4 w-4 group-hover:scale-105 transition-all text-warning-600" />
          </Link>
          <Link href="/dashboard/worksheets" className="flex items-center justify-between p-3.5 border border-blue-100 hover:border-blue-300 bg-blue-50/10 hover:bg-blue-50/30 rounded-xl text-blue-700 text-xs font-bold transition-all group">
            <span>Chemist Worksheets</span>
            <FileSpreadsheet className="h-4 w-4 group-hover:scale-105 transition-all text-blue-650" />
          </Link>
          <Link href="/dashboard/test-reports" className="flex items-center justify-between p-3.5 border border-success-100 hover:border-success-300 bg-success-50/10 hover:bg-success-50/30 rounded-xl text-success-700 text-xs font-bold transition-all group">
            <span>Generate Certified Reports</span>
            <FileText className="h-4 w-4 group-hover:scale-105 transition-all text-success-600" />
          </Link>
        </div>
      </div>

      {/* 4. ANALYTICS CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sample Intake Intake History */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 elevation-sm lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display font-bold text-sm text-slate-800">Sample Registration Intake Trends</h3>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-150 text-slate-650 rounded-full">Last 6 Months</span>
          </div>
          
          <div className="h-72 w-full flex items-center justify-center">
            {!isMounted ? (
              <Loader2 className="h-8 w-8 animate-spin text-slate-355" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyIntakeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fontWeight: 650, fill: '#64748b' }} stroke="#cbd5e1" />
                  <YAxis tick={{ fontSize: 10, fontWeight: 650, fill: '#64748b' }} stroke="#cbd5e1" />
                  <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '11px', fontWeight: '600' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', paddingTop: '10px' }} />
                  <Bar dataKey="IronOre" name="Iron Ore" fill="#38bdf8" stackId="a" />
                  <Bar dataKey="Bauxite" name="Bauxite" fill="#facc15" stackId="a" />
                  <Bar dataKey="Coal" name="Thermal Coal" fill="#475569" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Current State Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 elevation-sm flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display font-bold text-sm text-slate-800">Workload Distribution</h3>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-brand-50 text-brand-700 border border-brand-200 rounded-full">Real-time</span>
          </div>

          <div className="h-60 w-full flex items-center justify-center relative">
            {!isMounted ? (
              <Loader2 className="h-8 w-8 animate-spin text-slate-355" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '11px', fontWeight: '600' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="absolute flex flex-col items-center justify-center select-none pointer-events-none">
              <span className="text-xl font-extrabold text-slate-800">11,200</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Total Active</span>
            </div>
          </div>

          {/* Custom legend */}
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold mt-auto pt-2 border-t border-slate-100">
            {statusDistributionData.map((entry, index) => (
              <div key={index} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                <span className="truncate text-slate-655">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. RECENT ACTIVITY TABLE */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 elevation-sm flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-display font-bold text-sm text-slate-800">Recent Laboratory Registrations</h3>
          <Link href="/dashboard/sample-reg" className="text-xs font-bold text-brand-650 hover:underline flex items-center gap-1">
            <span>View All Registrations</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-2.5 text-[10px] font-display font-extrabold uppercase text-slate-450 tracking-wider w-12 text-center">Sr.</th>
                <th className="px-4 py-2.5 text-[10px] font-display font-extrabold uppercase text-slate-450 tracking-wider">Registration Number</th>
                <th className="px-4 py-2.5 text-[10px] font-display font-extrabold uppercase text-slate-450 tracking-wider">Customer Name</th>
                <th className="px-4 py-2.5 text-[10px] font-display font-extrabold uppercase text-slate-450 tracking-wider">Sample Type</th>
                <th className="px-4 py-2.5 text-[10px] font-display font-extrabold uppercase text-slate-450 tracking-wider text-center">No. of Samples</th>
                <th className="px-4 py-2.5 text-[10px] font-display font-extrabold uppercase text-slate-450 tracking-wider text-center">Receipt Date</th>
                <th className="px-4 py-2.5 text-[10px] font-display font-extrabold uppercase text-slate-450 tracking-wider text-center">Current Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-xs text-slate-700">
              {recentRegistrations.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                  <td className="px-4 py-3 text-brand-700 font-bold">
                    <Link href={`/dashboard/sample-reg/${item.id}`} className="hover:underline">
                      {item.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{item.customer}</td>
                  <td className="px-4 py-3">{getSampleTypeBadge(item.type)}</td>
                  <td className="px-4 py-3 text-center font-bold text-slate-800">{item.count}</td>
                  <td className="px-4 py-3 text-center text-slate-400">{item.date}</td>
                  <td className="px-4 py-3 text-center">{getStatusBadge(item.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
