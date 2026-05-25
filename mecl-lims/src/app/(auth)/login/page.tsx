// MECL LIMS — Government of India PSU Style Login Portal
'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { 
  ShieldAlert, 
  Lock, 
  User as UserIcon, 
  Loader2, 
  Accessibility, 
  Calendar,
  Volume2,
  AlertCircle
} from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Validation Schema using Zod
const loginSchema = zod.object({
  username: zod.string().min(1, { message: 'Username / Employee Code is required.' }),
  password: zod.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

type LoginFormData = zod.infer<typeof loginSchema>;

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/dashboard';
  const lockReason = searchParams.get('reason');

  const [isLoading, setIsLoading] = useState(false);
  const [textSize, setTextSize] = useState<'normal' | 'large'>('normal');

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema)
  });

  // Handle Form Submission
  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        toast.error(result.message || 'Invalid username or password.', {
          position: 'top-right',
          autoClose: 5000,
        });
        setIsLoading(false);
        return;
      }

      toast.success('Access Authenticated successfully!', {
        position: 'top-right',
        autoClose: 1500,
      });

      // Save credentials locally for display if needed
      localStorage.setItem('lims_user', JSON.stringify(result.data.user));
      localStorage.setItem('lims_permissions', JSON.stringify(result.data.permissions));
      localStorage.setItem('lims_roles', JSON.stringify(result.data.roles));

      // Wait a moment for cookie configuration and redirect
      setTimeout(() => {
        router.push(redirectPath);
      }, 1000);
    } catch (error: any) {
      toast.error('Network Error: Unable to reach the authentication gateway.', {
        position: 'top-right',
      });
      setIsLoading(false);
    }
  };

  return (
    <div className={`min-h-screen bg-[#f1f5f9] flex flex-col font-sans select-none ${textSize === 'large' ? 'text-lg' : 'text-sm'}`}>
      <ToastContainer />
      
      {/* =======================================================
          1. OFFICIAL GOVT UTILITY BAR & ACCESSIBILITY CONTROLS
          ======================================================= */}
      <div className="bg-[#0f172a] text-slate-300 text-xs px-6 py-1.5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-[11px] tracking-wider text-slate-400">भारत सरकार | GOVERNMENT OF INDIA</span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:inline text-slate-400">खान मंत्रालय | MINISTRY OF MINES</span>
        </div>
        
        {/* Accessibility Buttons (A-, A, A+, Bilingual check) */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 border-r border-slate-700 pr-4">
            <button 
              onClick={() => setTextSize('normal')}
              className={`px-1.5 py-0.5 rounded border text-[10px] ${textSize === 'normal' ? 'bg-brand-600 border-brand-500 text-white' : 'border-slate-700 hover:bg-slate-800'}`}
              title="Normal Text Size"
            >
              A
            </button>
            <button 
              onClick={() => setTextSize('large')}
              className={`px-1.5 py-0.5 rounded border text-[10px] ${textSize === 'large' ? 'bg-brand-600 border-brand-500 text-white' : 'border-slate-700 hover:bg-slate-800'}`}
              title="Increase Text Size"
            >
              A+
            </button>
            <span className="text-slate-700">|</span>
            <span title="Accessibility Options">
              <Accessibility className="h-3.5 w-3.5 text-slate-400 cursor-pointer hover:text-white" />
            </span>
            <span title="Screen Reader Screen">
              <Volume2 className="h-3.5 w-3.5 text-slate-400 cursor-pointer hover:text-white" />
            </span>
          </div>
          <div className="flex items-center gap-1 cursor-pointer hover:text-white">
            <span className="font-bold text-[10px]">ENGLISH</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-400 text-[10px]">हिन्दी</span>
          </div>
        </div>
      </div>

      {/* Tri-color national border strip */}
      <div className="h-1 w-full bg-gradient-to-r from-[#ff9933] via-white to-[#128807]"></div>

      {/* =======================================================
          2. MECL PSU BRANDING HEADER
          ======================================================= */}
      <header className="bg-white py-4 px-6 border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* National emblem display box */}
            <div className="w-12 h-14 bg-slate-100 flex items-center justify-center border border-slate-200 rounded text-slate-400 text-[10px] text-center font-bold font-display uppercase leading-tight select-none">
              Govt<br/>Emblem
            </div>
            <div>
              <h1 className="font-display font-black text-xl tracking-tight text-slate-800 leading-none">
                MINERAL EXPLORATION AND CONSULTANCY LIMITED
              </h1>
              <p className="text-slate-400 text-xs font-bold mt-1 tracking-wider">
                A Miniratna Category-I PSU | ISO 9001:2015 Laboratory Systems
              </p>
            </div>
          </div>
          <div className="text-right hidden lg:block text-xs font-semibold text-slate-500">
            <div className="flex items-center gap-1 justify-end">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>System Date: {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Secure LIMS Intranet Node Nagpur</p>
          </div>
        </div>
      </header>

      {/* =======================================================
          3. MAIN SECURE LOGIN SECTOR
          ======================================================= */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 flex flex-col lg:flex-row gap-8 items-stretch">
        
        {/* Left column: PSU Notices & SOP guidelines */}
        <div className="flex-1 bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-6 shadow-xs">
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <div className="w-1.5 h-6 bg-brand-600 rounded"></div>
            <h2 className="font-display font-bold text-lg text-slate-800">
              Official Notices & Lab Directives
            </h2>
          </div>

          <div className="flex flex-col gap-4 flex-1 overflow-y-auto max-h-[360px] pr-2">
            
            <div className="p-3.5 bg-brand-50/50 border border-brand-100 rounded-lg flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-brand-700">
                <span>Directives No: MECL/LAB/2026/SOP</span>
                <span>Active</span>
              </div>
              <h3 className="font-bold text-xs text-slate-800">SOP Updates for Gibbsitic Bauxite Assays</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                SROs and Chemists are directed to follow updated IS-3067 titration limits on silica components.
              </p>
            </div>

            <div className="p-3.5 bg-yellow-50/50 border border-yellow-100 rounded-lg flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-yellow-700">
                <span>Security Notice</span>
                <span>Mandatory</span>
              </div>
              <h3 className="font-bold text-xs text-slate-800">Monthly Calibration Audits</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                Equipment calibrated after May 20th must have physical certificates uploaded inside the Calibration Module.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-lg flex flex-col gap-1.5">
              <div className="text-[11px] font-bold text-slate-500">Security Access Policy</div>
              <h3 className="font-bold text-xs text-slate-800">Strict Intranet Monitoring</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                All logins, Excel worksheet uploads, and SAP data push syncs are recorded with source IP address.
              </p>
            </div>

          </div>

          {/* Secure System Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-brand-600 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-slate-400 font-semibold">
              <span className="text-slate-700 font-bold block mb-0.5">AUTHORIZED PERSONNEL ONLY</span>
              This LIMS portal is classified as MECL PSU Internal. Unauthorized access attempts constitute a violation of government directives and are subject to immediate administrative action.
            </div>
          </div>
        </div>

        {/* Right column: Login Interface Form */}
        <div className="w-full lg:w-[450px] bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between shadow-sm relative">
          
          <div>
            {/* Header logo/indicator */}
            <div className="flex flex-col items-center text-center gap-1.5 mb-8">
              <div className="h-10 w-10 bg-brand-50 border border-brand-200 text-brand-600 rounded-lg flex items-center justify-center elevation-sm">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="font-display font-extrabold text-lg text-slate-800">
                MECL LIMS Secure Login
              </h2>
              <p className="text-xs text-slate-400 font-semibold">
                Provide credentials issued by the Nagpur LIMS Administrator
              </p>
            </div>

            {/* Locked account notice */}
            {lockReason === 'expired' && (
              <div className="mb-4 p-3 bg-danger-50 border border-danger-100 text-danger-600 rounded-lg flex items-center gap-2 text-xs font-semibold">
                <AlertCircle className="h-4 w-4 text-danger-500" />
                <span>Session expired. Please re-authenticate.</span>
              </div>
            )}

            {/* Main Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
              
              {/* Username Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500">
                  Username / Employee Code
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                    <UserIcon className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    autoComplete="username"
                    className={`w-full pl-9.5 pr-4 py-2 text-sm border rounded-lg bg-[#f8fafc] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-400 ${
                      errors.username ? 'border-danger-500 focus:ring-danger-400' : 'border-slate-200 focus:border-brand-500'
                    }`}
                    placeholder="e.g. superadmin or EMP001"
                    {...register('username')}
                    disabled={isLoading}
                  />
                </div>
                {errors.username && (
                  <span className="text-[11px] font-bold text-danger-600">{errors.username.message}</span>
                )}
              </div>

              {/* Password Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    className={`w-full pl-9.5 pr-4 py-2 text-sm border rounded-lg bg-[#f8fafc] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-400 ${
                      errors.password ? 'border-danger-500 focus:ring-danger-400' : 'border-slate-200 focus:border-brand-500'
                    }`}
                    placeholder="••••••••••••"
                    {...register('password')}
                    disabled={isLoading}
                  />
                </div>
                {errors.password && (
                  <span className="text-[11px] font-bold text-danger-600">{errors.password.message}</span>
                )}
              </div>

              {/* Remember cues */}
              <div className="flex items-center justify-between text-xs font-bold text-brand-600 mt-1">
                <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer">
                  <input type="checkbox" className="rounded border-slate-300 focus:ring-brand-400" />
                  <span>Remember Session</span>
                </label>
                <span className="cursor-pointer hover:underline">Forgot Password?</span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-bold elevation-sm hover:elevation-md flex items-center justify-center gap-1.5 transition-all select-none"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>Access Secure Portal</span>
                )}
              </button>

            </form>
          </div>

          <div className="mt-8 text-center text-[10px] font-bold text-slate-400 border-t border-slate-100 pt-4">
            Security audit session code: <span className="text-slate-600">8103-ef3d</span>
          </div>

        </div>

      </main>

      {/* =======================================================
          4. NIC/GOVERNMENT HOSTING FOOTER
          ======================================================= */}
      <footer className="bg-[#0f172a] text-slate-400 text-xs py-8 px-6 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col gap-1 text-center md:text-left">
            <span className="font-bold text-slate-200">Laboratory Information Management System (LIMS)</span>
            <span className="text-[11px] text-slate-400">Developed by MECL Corporate IT & Lab Division, Nagpur, India.</span>
            <span className="text-[11px] text-slate-500">© 2026 Mineral Exploration and Consultancy Limited (A Government of India Enterprise).</span>
          </div>
          
          <div className="flex flex-col items-center md:items-end gap-1.5 text-[10px] font-bold">
            <div className="flex gap-4 text-slate-400">
              <span className="cursor-pointer hover:text-white">Security Policy</span>
              <span className="text-slate-700">|</span>
              <span className="cursor-pointer hover:text-white">Terms of Use</span>
              <span className="text-slate-700">|</span>
              <span className="cursor-pointer hover:text-white">Hyperlink Policy</span>
            </div>
            <div className="text-slate-500 text-right mt-1">
              Hosted at NIC Secure Cloud Data Center.
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}
