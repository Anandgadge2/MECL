// MECL LIMS — Sample Intake Directory Listing Page
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Plus, 
  Eye, 
  XCircle, 
  Search, 
  Calendar,
  X, 
  Loader2,
  CheckCircle,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';
import { toast } from 'react-toastify';
import DataTable, { ColumnConfig } from '@/components/common/data-table';

export default function SampleRegistrationDirectoryPage() {
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [sampleTypes, setSampleTypes] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filter States
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [regType, setRegType] = useState('');
  const [selectedSampleType, setSelectedSampleType] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Cancel Modal States
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [selectedReg, setSelectedReg] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View Details Modal States
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewRegData, setViewRegData] = useState<any>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  // Fetch directory list
  const fetchRegistrations = async () => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search,
        status,
        registrationType: regType,
        sampleTypeId: selectedSampleType,
        areaId: selectedArea,
        sortBy,
        sortOrder
      });

      const response = await fetch(`/api/samples?${query}`);
      const result = await response.json();

      if (result.success) {
        setRegistrations(result.data);
        setTotalRecords(result.meta?.totalRecords || 0);
      } else {
        toast.error(result.message || 'Failed to load registrations');
      }
    } catch (error) {
      toast.error('Network gateway error loading samples.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch dropdown lookup lists
  const fetchLookups = async () => {
    try {
      const typeRes = await fetch('/api/master/sample-types?all=true');
      const typeResult = await typeRes.json();
      if (typeResult.success) setSampleTypes(typeResult.data);

      const areaRes = await fetch('/api/master/areas?all=true');
      const areaResult = await areaRes.json();
      if (areaResult.success) setAreas(areaResult.data);
    } catch (error) {
      console.error('Failed to load lookup tables', error);
    }
  };

  useEffect(() => {
    fetchLookups();
  }, []);

  useEffect(() => {
    fetchRegistrations();
  }, [page, limit, search, status, regType, selectedSampleType, selectedArea, sortBy, sortOrder]);

  const handleOpenCancelModal = (reg: any) => {
    setSelectedReg(reg);
    setCancelReason('');
    setIsCancelModalOpen(true);
  };

  const handleCancelRegistration = async () => {
    if (!selectedReg || !cancelReason.trim()) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/samples/${selectedReg.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cancellationReason: cancelReason })
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success(result.message || 'Sample batch cancelled.');
        setIsCancelModalOpen(false);
        fetchRegistrations();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to cancel sample batch');
      }
    } catch (error) {
      toast.error('Network gateway failure.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenViewModal = async (regId: string) => {
    setIsViewModalOpen(true);
    setIsLoadingDetails(true);
    try {
      const response = await fetch(`/api/samples/${regId}`);
      const result = await response.json();
      if (response.ok && result.success) {
        setViewRegData(result.data);
      } else {
        toast.error(result.message || 'Failed to fetch details');
        setIsViewModalOpen(false);
      }
    } catch (error) {
      toast.error('Network error loading details.');
      setIsViewModalOpen(false);
    } finally {
      setIsLoadingDetails(false);
    }
  };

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
      case 'Cancelled':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-danger-50 text-danger-700 border border-danger-200">Cancelled</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">{status}</span>;
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const d = new Date(dateString);
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateString;
    }
  };

  // DataTable column configurations
  const columns: ColumnConfig[] = [
    { 
      header: 'Registration No.', 
      accessor: 'registrationNumber',
      sortable: true,
      cell: (row) => (
        <span className="font-bold text-brand-700 hover:underline cursor-pointer" onClick={() => handleOpenViewModal(row.id)}>
          {row.registrationNumber}
        </span>
      )
    },
    { 
      header: 'Intake Type', 
      accessor: 'registrationType',
      cell: (row) => row.registrationType === 'Routine' 
        ? <span className="text-xs px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-bold">Routine</span>
        : <span className="text-xs px-2 py-0.5 rounded bg-purple-55 bg-purple-50 border border-purple-200 text-purple-700 font-bold">Non-Routine</span>
    },
    { 
      header: 'Client / Sponsor', 
      accessor: 'customer',
      cell: (row) => row.customer?.name || row.customerNameManual || 'Internal MECL Block'
    },
    { 
      header: 'Sample Type', 
      accessor: 'sampleType',
      cell: (row) => row.sampleType?.name || '-'
    },
    { 
      header: 'Exploration Region', 
      accessor: 'area',
      cell: (row) => row.area?.name || '-'
    },
    { 
      header: 'No. of Samples', 
      accessor: 'numberOfSamples',
      sortable: true,
      cell: (row) => <span className="font-extrabold text-slate-800">{row.numberOfSamples}</span>
    },
    { 
      header: 'Date of Receipt', 
      accessor: 'dateOfReceipt',
      sortable: true,
      cell: (row) => formatDate(row.dateOfReceipt)
    },
    { 
      header: 'Workflow Status', 
      accessor: 'status',
      cell: (row) => getStatusBadge(row.status)
    },
    {
      header: 'Actions',
      accessor: 'actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleOpenViewModal(row.id)}
            className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition-colors"
            title="View Details"
          >
            <Eye className="h-4 w-4" />
          </button>
          {!['Completed', 'Approved', 'Cancelled', 'SapSynced'].includes(row.status) && (
            <button
              onClick={() => handleOpenCancelModal(row)}
              className="p-1 hover:bg-danger-50 rounded text-danger-500 hover:text-danger-700 transition-colors"
              title="Cancel Batch"
            >
              <XCircle className="h-4 w-4" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-800 tracking-tight">Sample Intake Registry</h1>
          <p className="text-xs font-semibold text-slate-400">Track routine core sampling, USC logs, and analytical assay demands.</p>
        </div>
        <Link
          href="/dashboard/sample-reg/new"
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-lg elevation-sm hover:elevation-md transition-all self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          <span>New Sample Registration</span>
        </Link>
      </div>

      {/* Filters Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-4 elevation-sm">
        {/* Sample Type filter */}
        <div className="flex flex-col gap-1 shrink-0 w-44">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Mineral Type</label>
          <select
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
            value={selectedSampleType}
            onChange={(e) => { setSelectedSampleType(e.target.value); setPage(1); }}
          >
            <option value="">All Minerals</option>
            {sampleTypes.map(st => (
              <option key={st.id} value={st.id}>{st.name}</option>
            ))}
          </select>
        </div>

        {/* Region filter */}
        <div className="flex flex-col gap-1 shrink-0 w-44">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Region</label>
          <select
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
            value={selectedArea}
            onChange={(e) => { setSelectedArea(e.target.value); setPage(1); }}
          >
            <option value="">All Regions</option>
            {areas.map(a => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        {/* Type Filter */}
        <div className="flex flex-col gap-1 shrink-0 w-40">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Intake Type</label>
          <select
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
            value={regType}
            onChange={(e) => { setRegType(e.target.value); setPage(1); }}
          >
            <option value="">All Types</option>
            <option value="Routine">Routine</option>
            <option value="NonRoutine">Non-Routine</option>
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex flex-col gap-1 shrink-0 w-40">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Workflow Status</label>
          <select
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          >
            <option value="">All Statuses</option>
            <option value="Registered">Registered</option>
            <option value="JobAllotted">Job Allotted</option>
            <option value="Testing">Testing</option>
            <option value="Completed">Completed</option>
            <option value="Approved">Approved</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Grid listing */}
      <DataTable
        columns={columns}
        data={registrations}
        isLoading={isLoading}
        totalRecords={totalRecords}
        currentPage={page}
        limit={limit}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
        onSort={(field, order) => {
          setSortBy(field);
          setSortOrder(order);
        }}
        searchPlaceholder="Search by registration number, customer sponsor..."
      />

      {/* =======================================================
          MODAL 1: BATCH CANCELLATION
          ======================================================= */}
      {isCancelModalOpen && selectedReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full elevation-lg overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">Cancel Sample Batch</span>
              <button onClick={() => setIsCancelModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-705">
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="p-6 flex flex-col gap-4 text-xs font-semibold text-slate-700">
              <div className="bg-danger-50 border border-danger-200 rounded-lg p-3 flex gap-2 text-danger-800">
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Cancelling <span className="font-bold">{selectedReg.registrationNumber}</span> will immediately halt all assay allotments, invalidate all USCs, and flag items as cancelled.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase text-slate-405">Reason for Cancellation <span className="text-danger-500">*</span></label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Provide detailed justification for audit records..."
                  rows={3}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                />
              </div>

              <div className="flex items-center gap-2.5 mt-2">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(false)}
                  className="flex-1 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleCancelRegistration}
                  disabled={isSubmitting || !cancelReason.trim()}
                  className="flex-1 py-2 bg-danger-600 hover:bg-danger-700 text-white rounded-lg flex items-center justify-center gap-1.5"
                >
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <span>Confirm Cancel</span>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================
          MODAL 2: FULL DETAILS VIEW
          ======================================================= */}
      {isViewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full elevation-lg overflow-hidden animate-fade-in my-8">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">
                Sample Batch Profile — {viewRegData?.registrationNumber || 'Loading...'}
              </span>
              <button onClick={() => setIsViewModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            {isLoadingDetails ? (
              <div className="p-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
                <span className="text-xs font-semibold text-slate-500">Retrieving sample profiles...</span>
              </div>
            ) : (
              viewRegData && (
                <div className="p-6 flex flex-col gap-6 text-xs max-h-[80vh] overflow-y-auto">
                  {/* Meta Details */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Intake Type</span>
                      <span className="text-slate-800 font-bold">{viewRegData.registrationType}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Sponsor Sponsor</span>
                      <span className="text-slate-800 font-bold">
                        {viewRegData.customer?.name || viewRegData.customerNameManual || 'Internal Exploration'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Mineral Classification</span>
                      <span className="text-slate-800 font-bold">{viewRegData.sampleType?.name}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Exploration Region</span>
                      <span className="text-slate-800 font-bold">{viewRegData.area?.name}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Drilling Project</span>
                      <span className="text-slate-850 font-bold">{viewRegData.project?.name || viewRegData.projectNameManual || 'N/A'}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Condition on Receipt</span>
                      <span className="text-slate-850 font-bold">{viewRegData.condition?.name}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Receipt Date</span>
                      <span className="text-slate-850 font-bold">{formatDate(viewRegData.dateOfReceipt)}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Status</span>
                      <div className="mt-0.5">{getStatusBadge(viewRegData.status)}</div>
                    </div>
                  </div>

                  {/* Remarks & Cancellation */}
                  {viewRegData.status === 'Cancelled' && (
                    <div className="p-3.5 bg-danger-55 bg-red-50 border border-red-200 text-red-800 rounded-lg flex flex-col gap-1">
                      <p className="font-bold text-[10px] uppercase text-red-550 flex items-center gap-1">
                        <AlertTriangle className="h-4 w-4" /> Cancelled Batch Audit Details
                      </p>
                      <p className="font-medium">Cancellation Reason: <span className="font-bold text-slate-800">{viewRegData.cancellationReason}</span></p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Cancelled on: {formatDate(viewRegData.cancelledAt)}</p>
                    </div>
                  )}

                  {viewRegData.remarks && (
                    <div className="flex flex-col gap-1">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Registration Remarks</h4>
                      <p className="p-2.5 border border-slate-200 rounded-lg bg-slate-50/50 text-slate-700 italic font-medium">{viewRegData.remarks}</p>
                    </div>
                  )}

                  {/* Samples Table Grid */}
                  <div className="flex flex-col gap-2">
                    <h4 className="font-display font-extrabold text-xs text-slate-800 flex items-center gap-1">
                      <FolderOpen className="h-4.5 w-4.5 text-brand-650" /> Individual Unique Sample Codes (USCs)
                    </h4>
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 font-bold">
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider w-16 text-center">Sr.</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider">Unique Sample Code (USC)</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider">Assigned Test Parameters</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider text-center">Barcode</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                          {viewRegData.items.map((item: any, itemIdx: number) => (
                            <tr key={item.id} className="hover:bg-slate-50/50">
                              <td className="px-4 py-2.5 text-center text-slate-400">{item.serialNumber}</td>
                              <td className="px-4 py-2.5 font-bold font-mono text-slate-800">{item.usc}</td>
                              <td className="px-4 py-2.5">
                                <div className="flex flex-wrap gap-1">
                                  {item.parameters.map((p: any) => (
                                    <span key={p.id} className="bg-slate-100 border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded text-[9px]" title={p.parameter.name}>
                                      {p.parameter.code}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                <span className="font-mono text-[9px] bg-slate-100 px-2 py-0.5 rounded text-slate-500 border border-slate-200 select-all">
                                  {item.qrCode?.qrData || 'Generating...'}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-center">{getStatusBadge(item.status)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Footer buttons */}
                  <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 mt-2">
                    <button
                      onClick={() => setIsViewModalOpen(false)}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold"
                    >
                      Close View
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

    </div>
  );
}
