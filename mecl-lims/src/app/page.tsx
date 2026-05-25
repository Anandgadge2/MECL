// MECL LIMS — Primary Portal Entry View
import React from 'react';
import Link from 'next/link';
import { 
  Shield, 
  Database, 
  QrCode, 
  FlaskConical, 
  FileCheck, 
  RefreshCcw, 
  ArrowRight 
} from 'lucide-react';

export default function Home() {
  const features = [
    {
      icon: <Database className="h-6 w-6 text-brand-600" />,
      title: 'Routine & Non-Routine Intake',
      description: 'Support massive bulk intake batches (10,000+ samples) with automatic Unique Sample Code (USC) compilation.'
    },
    {
      icon: <QrCode className="h-6 w-6 text-brand-600" />,
      title: 'QR Code Sticker Matrix',
      description: 'Generate customizable 1x2 cm barcoding sticker sheets (65 labels per A4) and instant scanning resolves.'
    },
    {
      icon: <FlaskConical className="h-6 w-6 text-brand-600" />,
      title: 'Chemist Entry Worksheets',
      description: 'Direct workbook imports, manual input filters, Below Detection Limit (BDL) calculations, and XRD mineral maps.'
    },
    {
      icon: <FileCheck className="h-6 w-6 text-brand-600" />,
      title: 'Review & Approval Flow',
      description: 'Dynamic email alerts, multi-authority vetting, customizable return triggers, and digitally signed reports.'
    },
    {
      icon: <RefreshCcw className="h-6 w-6 text-brand-600" />,
      title: 'SAP ECC 6.0 Integration',
      description: 'Enterprise integration modules designed to push verified assays and synchronize exploration batches.'
    },
    {
      icon: <Shield className="h-6 w-6 text-brand-600" />,
      title: 'Auditable Log Trails',
      description: 'Granular role permissions (RBAC) protecting all endpoints and tracing all operations securely.'
    }
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      
      {/* 1. HERO BRANDING SECTION */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-brand-600 text-white p-2 rounded-lg elevation-sm">
              <FlaskConical className="h-5 w-5" />
            </div>
            <span className="font-display font-bold text-lg tracking-wide text-slate-800">
              MECL <span className="text-brand-600">LIMS</span>
            </span>
          </div>
          <Link
            href="/login"
            className="flex items-center gap-1.5 px-4.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold rounded-lg elevation-sm hover:elevation-md transition-all"
          >
            <span>Access Portal</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* 2. BODY CONTENT SECTION */}
      <main className="flex-1 flex flex-col">
        {/* Banner introduction */}
        <section className="py-20 px-6 max-w-5xl mx-auto text-center flex flex-col items-center gap-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-50 text-brand-700 text-xs font-bold rounded-full border border-brand-200">
            <span>Mineral Exploration and Consultancy Limited</span>
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl leading-tight text-slate-800 tracking-tight max-w-3xl">
            Enterprise Laboratory Information <br />
            <span className="text-brand-600 bg-gradient-to-r from-brand-600 to-brand-500 bg-clip-text text-transparent">Management System</span>
          </h1>
          <p className="text-md sm:text-lg text-slate-500 max-w-2xl leading-relaxed font-medium">
            An all-in-one, highly scalable platform designed to catalog core mineral exploration arrays, automate chemistry workflows, track stock levels, and generate certified NABL test reports.
          </p>
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <Link
              href="/login"
              className="flex items-center justify-center gap-1.5 px-7 py-3 bg-brand-600 hover:bg-brand-700 text-white text-base font-bold rounded-xl elevation-md hover:elevation-lg transition-all"
            >
              <span>Access System Portal</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
            <a
              href="https://www.mecl.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center px-7 py-3 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-base font-bold rounded-xl elevation-sm transition-all"
            >
              Learn More About MECL
            </a>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="bg-white py-16 px-6 border-t border-slate-200">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-xl mx-auto mb-12 flex flex-col gap-2">
              <h2 className="font-display font-bold text-2xl text-slate-800">
                Core Laboratory Capabilities
              </h2>
              <p className="text-sm text-slate-400 font-semibold">
                Designed to cover every single node of laboratory workflows with extreme precision.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((feat, idx) => (
                <div 
                  key={idx} 
                  className="p-6 border border-slate-100 hover:border-brand-200 rounded-xl hover:bg-brand-50/20 transition-all duration-300 flex flex-col gap-3 group bg-[#f8fafc]/50"
                >
                  <div className="bg-white p-3 rounded-lg border border-slate-200 w-12 h-12 flex items-center justify-center elevation-sm group-hover:scale-105 transition-all">
                    {feat.icon}
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-800">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 3. FOOTER SIGNATURE */}
      <footer className="bg-slate-50 border-t border-slate-200 py-8 px-6 text-center text-xs font-semibold text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            &copy; {new Date().getFullYear()} MECL LIMS. All Rights Reserved.
          </div>
          <div className="flex gap-4">
            <span className="text-slate-300">|</span>
            <span>Security Classification: Restricted</span>
            <span className="text-slate-300">|</span>
            <span>Version 1.1</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
