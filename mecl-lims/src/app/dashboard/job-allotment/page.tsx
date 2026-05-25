// MECL LIMS — Job Allotment & Work Load Scheduling Page
'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { 
  Plus, 
  Eye, 
  X, 
  Loader2,
  CheckCircle,
  ClipboardList,
  AlertTriangle,
  User,
  Search,
  Calendar
} from 'lucide-react';
import { toast } from 'react-toastify';
import DataTable, { ColumnConfig } from '@/components/common/data-table';

// Validation Schema
const jobCreateSchema = zod.object({
  registrationId: zod.string().min(1, 'Please select a registered sample batch'),
  assignedChemistId: zod.string().min(1, 'Please select an analyst chemist'),
  remarks: zod.string().optional().nullable(),
  selectedPairs: zod.array(zod.string()).min(1, 'Please select at least one sample item parameter pair')
});

type JobCreateFormData = zod.infer<typeof jobCreateSchema>;

export default function JobAllotmentPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [chemists, setChemists] = useState<any[]>([]);
  const [pendingRegistrations, setPendingRegistrations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filter States
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [selectedChemistFilter, setSelectedChemistFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedJobDetails, setSelectedJobDetails] = useState<any>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Allotment Form States
  const [selectedRegDetails, setSelectedRegDetails] = useState<any>(null);
  const [isLoadingRegDetails, setIsLoadingRegDetails] = useState(false);

  const form = useForm<JobCreateFormData>({
    resolver: zodResolver(jobCreateSchema),
    defaultValues: { registrationId: '', assignedChemistId: '', remarks: '', selectedPairs: [] }
  });

  const watchedRegId = form.watch('registrationId');

  // Fetch jobs list
  const fetchJobs = async () => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search,
        status: selectedStatusFilter,
        chemistId: selectedChemistFilter
      });
      const response = await fetch(`/api/jobs?${query}`);
      const result = await response.json();

      if (result.success) {
        setJobs(result.data);
        setTotalRecords(result.meta?.totalRecords || 0);
      } else {
        toast.error(result.message || 'Failed to fetch job allotments');
      }
    } catch (error) {
      toast.error('Network gateway error loading jobs.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch lookups: chemists and pending registrations
  const fetchLookups = async () => {
    try {
      // 1. Get chemists
      const userRes = await fetch('/api/users?limit=100');
      const userResult = await userRes.json();
      if (userResult.success) {
        // filter chemists based on role
        const chemistList = userResult.data.filter((u: any) => 
          u.roles.some((r: any) => r.code === 'CHEMIST' || r.code === 'SUPER_ADMIN')
        );
        setChemists(chemistList);
      }

      // 2. Get pending registrations (Registered status)
      const regRes = await fetch('/api/samples?limit=100&status=Registered');
      const regResult = await regRes.json();
      if (regResult.success) {
        setPendingRegistrations(regResult.data);
      }
    } catch (error) {
      console.error('Failed to load job lookups', error);
    }
  };

  useEffect(() => {
    fetchLookups();
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [page, limit, search, selectedChemistFilter, selectedStatusFilter]);

  // Load sample item parameter details when a registration is selected in form
  useEffect(() => {
    const loadRegDetails = async () => {
      if (!watchedRegId) {
        setSelectedRegDetails(null);
        form.setValue('selectedPairs', []);
        return;
      }
      setIsLoadingRegDetails(true);
      try {
        const response = await fetch(`/api/samples/${watchedRegId}`);
        const result = await response.json();
        if (result.success) {
          setSelectedRegDetails(result.data);
          // By default, check all sample-parameter combinations
          const allPairs: string[] = [];
          result.data.items.forEach((item: any) => {
            item.parameters.forEach((p: any) => {
              allPairs.push(`${item.id}_${p.parameterId}`);
            });
          });
          form.setValue('selectedPairs', allPairs);
        }
      } catch (error) {
        toast.error('Failed to load sample registration breakdown details.');
      } finally {
        setIsLoadingRegDetails(false);
      }
    };
    loadRegDetails();
  }, [watchedRegId, form]);

  const handleOpenAddModal = () => {
    form.reset({ registrationId: '', assignedChemistId: '', remarks: '', selectedPairs: [] });
    setSelectedRegDetails(null);
    setIsAddModalOpen(true);
  };

  const handleAllotJob = async (data: JobCreateFormData) => {
    setIsSubmitting(true);
    try {
      // Map selected pairs string array back to object array
      const items = data.selectedPairs.map(pair => {
        const [sampleItemId, parameterId] = pair.split('_');
        return { sampleItemId, parameterId };
      });

      const payload = {
        registrationId: data.registrationId,
        assignedChemistId: data.assignedChemistId,
        remarks: data.remarks,
        items
      };

      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success(`Jobs successfully scheduled under allotment: ${result.data.jobNumber}`);
        setIsAddModalOpen(false);
        fetchJobs();
        fetchLookups(); // Refresh lookups list
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Job allotment failed');
      }
    } catch (error) {
      toast.error('Network gateway submission failure.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenViewModal = async (jobId: string) => {
    setIsViewModalOpen(true);
    setIsLoadingDetails(true);
    try {
      const response = await fetch(`/api/jobs/${jobId}`);
      const result = await response.json();
      if (response.ok && result.success) {
        setSelectedJobDetails(result.data);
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Allotted':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 text-brand-700 border border-brand-200">Scheduled</span>;
      case 'Completed':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-success-50 text-success-700 border border-success-200">Completed</span>;
      case 'Reverted':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-danger-50 text-danger-700 border border-danger-200">Reverted</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-655 border border-slate-200">{status}</span>;
    }
  };

  const columns: ColumnConfig[] = [
    { 
      header: 'Job Number', 
      accessor: 'jobNumber',
      cell: (row) => (
        <span className="font-mono font-bold text-brand-700 hover:underline cursor-pointer" onClick={() => handleOpenViewModal(row.id)}>
          {row.jobNumber}
        </span>
      )
    },
    { header: 'Registration No.', accessor: 'registration', cell: (row) => row.registration?.registrationNumber || '-' },
    { header: 'Mineral Category', accessor: 'mineral', cell: (row) => row.registration?.sampleType?.name || '-' },
    { 
      header: 'Assigned Chemist', 
      accessor: 'chemist', 
      cell: (row) => row.chemist ? `${row.chemist.firstName} ${row.chemist.lastName} (${row.chemist.employeeCode})` : '-'
    },
    { header: 'Allotment Date', accessor: 'allotmentDate', cell: (row) => formatDate(row.allotmentDate) },
    { 
      header: 'Assay Scope', 
      accessor: 'itemsCount',
      cell: (row) => <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">{row._count?.items || 0} Assays</span>
    },
    { header: 'Status', accessor: 'status', cell: (row) => getStatusBadge(row.status) },
    {
      header: 'Actions',
      accessor: 'actions',
      cell: (row) => (
        <button
          onClick={() => handleOpenViewModal(row.id)}
          className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition-colors"
          title="View Details"
        >
          <Eye className="h-4 w-4" />
        </button>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-800 tracking-tight">Job Allotment Board</h1>
          <p className="text-xs font-semibold text-slate-400">Allot sample parameters to specific chemists, initialize worksheets, and track workloads.</p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-lg elevation-sm hover:elevation-md transition-all self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          <span>Allot New Jobs</span>
        </button>
      </div>

      {/* Filters Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-4 elevation-sm">
        {/* Chemist Filter */}
        <div className="flex flex-col gap-1 shrink-0 w-52">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Filter by Chemist</label>
          <select
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
            value={selectedChemistFilter}
            onChange={(e) => { setSelectedChemistFilter(e.target.value); setPage(1); }}
          >
            <option value="">All Analysts</option>
            {chemists.map(c => (
              <option key={c.id} value={c.id}>{c.firstName} {c.lastName} ({c.employeeCode})</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex flex-col gap-1 shrink-0 w-44">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Workflow Status</label>
          <select
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
            value={selectedStatusFilter}
            onChange={(e) => { setSelectedStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="">All Statuses</option>
            <option value="Allotted">Scheduled</option>
            <option value="Completed">Completed</option>
            <option value="Reverted">Reverted</option>
          </select>
        </div>
      </div>

      {/* Grid listing */}
      <DataTable
        columns={columns}
        data={jobs}
        isLoading={isLoading}
        totalRecords={totalRecords}
        currentPage={page}
        limit={limit}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
        searchPlaceholder="Search by job number, registration number..."
      />

      {/* =======================================================
          MODAL 1: CREATE NEW JOB ALLOTMENT
          ======================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full elevation-lg overflow-hidden animate-fade-in my-8">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">Allot New Assay Jobs</span>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <form onSubmit={form.handleSubmit(handleAllotJob)} className="p-6 flex flex-col gap-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Select Registration */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Select Registered Sample Batch <span className="text-danger-500">*</span></label>
                  <select
                    {...form.register('registrationId')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500 font-semibold"
                  >
                    <option value="">-- Choose Pending Registration --</option>
                    {pendingRegistrations.map(r => (
                      <option key={r.id} value={r.id}>{r.registrationNumber} ({r.customer?.name || r.customerNameManual || 'Internal'})</option>
                    ))}
                  </select>
                  {form.formState.errors.registrationId && <span className="text-[10px] text-danger-550">{form.formState.errors.registrationId.message}</span>}
                </div>

                {/* Select Chemist */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Assign Analyst Chemist <span className="text-danger-500">*</span></label>
                  <select
                    {...form.register('assignedChemistId')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500 font-semibold"
                  >
                    <option value="">-- Choose Analyst --</option>
                    {chemists.map(c => (
                      <option key={c.id} value={c.id}>{c.firstName} {c.lastName} ({c.employeeCode})</option>
                    ))}
                  </select>
                  {form.formState.errors.assignedChemistId && <span className="text-[10px] text-danger-550">{form.formState.errors.assignedChemistId.message}</span>}
                </div>

                {/* Remarks */}
                <div className="flex flex-col gap-1 col-span-2">
                  <label className="text-[10px] uppercase text-slate-405">Assignment Instructions</label>
                  <textarea
                    {...form.register('remarks')}
                    placeholder="Enter specific testing directions, methods reference, or timeline alerts..."
                    rows={2}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Dynamic Sample Items & Parameters Selection */}
              {isLoadingRegDetails ? (
                <div className="p-8 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
                  <span className="text-slate-450">Loading registration breakdown...</span>
                </div>
              ) : selectedRegDetails ? (
                <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between pb-1">
                    <label className="text-[10px] uppercase text-slate-405 font-bold">Select Sample Assays to Allot</label>
                    <span className="text-[9px] text-slate-400 font-bold bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
                      Mineral Type: {selectedRegDetails.sampleType?.name}
                    </span>
                  </div>

                  <div className="border border-slate-250 rounded-lg overflow-hidden max-h-72 overflow-y-auto">
                    <table className="w-full text-left border-collapse bg-white">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold">
                          <th className="px-4 py-2 w-12 text-center">Sr.</th>
                          <th className="px-4 py-2">Unique Sample Code (USC)</th>
                          <th className="px-4 py-2">Assay Parameters Checklist</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {selectedRegDetails.items.map((item: any, idx: number) => (
                          <tr key={item.id} className="hover:bg-slate-50/50">
                            <td className="px-4 py-3 text-center text-slate-450 font-bold">{idx + 1}</td>
                            <td className="px-4 py-3 font-mono font-bold text-slate-800">{item.usc}</td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-3">
                                {item.parameters.map((p: any) => {
                                  const checkboxVal = `${item.id}_${p.parameterId}`;
                                  return (
                                    <label key={p.id} className="flex items-center gap-1.5 cursor-pointer text-[11px] hover:text-slate-900 font-bold text-slate-600">
                                      <input
                                        type="checkbox"
                                        value={checkboxVal}
                                        {...form.register('selectedPairs')}
                                        className="rounded border-slate-350 text-brand-600 h-3.5 w-3.5"
                                      />
                                      <span>{p.parameter.code}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {form.formState.errors.selectedPairs && (
                    <span className="text-[10px] text-danger-550 bg-danger-50 p-2 rounded border border-danger-200">{form.formState.errors.selectedPairs.message}</span>
                  )}
                </div>
              ) : (
                <div className="p-8 border border-dashed border-slate-200 rounded-lg text-center text-slate-400">
                  Please select a pending sample registration from the dropdown above to load items list.
                </div>
              )}

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedRegDetails}
                  className="flex items-center justify-center gap-1.5 px-4.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Scheduling...</span>
                    </>
                  ) : (
                    <span>Allot & Schedule Jobs</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================
          MODAL 2: VIEW ALLOTMENT DETAILS
          ======================================================= */}
      {isViewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full elevation-lg overflow-hidden animate-fade-in my-8">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">
                Job Allotment Details — {selectedJobDetails?.jobNumber || 'Loading...'}
              </span>
              <button onClick={() => setIsViewModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            {isLoadingDetails ? (
              <div className="p-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
                <span className="text-xs font-semibold text-slate-500">Retrieving job allotment breakdown...</span>
              </div>
            ) : (
              selectedJobDetails && (
                <div className="p-6 flex flex-col gap-6 text-xs max-h-[80vh] overflow-y-auto">
                  {/* Summary grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Sample Batch</span>
                      <span className="text-slate-800 font-bold">{selectedJobDetails.registration?.registrationNumber}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Assigned Chemist</span>
                      <span className="text-slate-800 font-bold">
                        {selectedJobDetails.chemist?.firstName} {selectedJobDetails.chemist?.lastName}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Mineral Category</span>
                      <span className="text-slate-800 font-bold">{selectedJobDetails.registration?.sampleType?.name}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Allotment Date</span>
                      <span className="text-slate-850 font-bold">{formatDate(selectedJobDetails.allotmentDate)}</span>
                    </div>
                    <div className="flex flex-col gap-0.5 col-span-2">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">HQ Exploration Region / Drill Project</span>
                      <span className="text-slate-850 font-bold">
                        {selectedJobDetails.registration?.area?.name} | {selectedJobDetails.registration?.project?.name || selectedJobDetails.registration?.projectNameManual || 'N/A'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">Status</span>
                      <div className="mt-0.5">{getStatusBadge(selectedJobDetails.status)}</div>
                    </div>
                  </div>

                  {/* Remarks */}
                  {selectedJobDetails.remarks && (
                    <div className="flex flex-col gap-1">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assignment Instructions</h4>
                      <p className="p-2.5 border border-slate-200 rounded-lg bg-slate-50/50 text-slate-700 italic font-medium">{selectedJobDetails.remarks}</p>
                    </div>
                  )}

                  {/* Items list */}
                  <div className="flex flex-col gap-2">
                    <h4 className="font-display font-extrabold text-xs text-slate-800">Job Item Parameters Breakdown</h4>
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 font-bold">
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider w-16 text-center">Sr.</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider">Unique Sample Code (USC)</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider">Assay Parameter</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider">Unit</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider">Test Method Reference</th>
                            <th className="px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                          {selectedJobDetails.items.map((item: any, itemIdx: number) => (
                            <tr key={item.id} className="hover:bg-slate-50/50">
                              <td className="px-4 py-2.5 text-center text-slate-400">{itemIdx + 1}</td>
                              <td className="px-4 py-2.5 font-bold font-mono text-slate-800">{item.sampleItem?.usc}</td>
                              <td className="px-4 py-2.5 font-bold text-brand-700">{item.parameter?.name} ({item.parameter?.code})</td>
                              <td className="px-4 py-2.5">{item.parameter?.unit?.symbol || '-'}</td>
                              <td className="px-4 py-2.5 text-slate-450">{item.parameter?.testMethod?.name || '-'}</td>
                              <td className="px-4 py-2.5 text-center">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                  item.status === 'Pending' ? 'bg-slate-100 text-slate-500 border border-slate-200' : 'bg-success-50 text-success-700 border border-success-200'
                                }`}>
                                  {item.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Worksheets links */}
                  <div className="flex flex-col gap-2">
                    <h4 className="font-display font-extrabold text-xs text-slate-800">Generated Chemistry Worksheets</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedJobDetails.worksheets.map((ws: any) => (
                        <div key={ws.id} className="border border-slate-200 rounded-lg p-3 bg-slate-50/50 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-slate-800 text-[11px]">{ws.parameter?.code} Analysis</span>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              ws.status === 'Submitted' ? 'bg-success-50 text-success-700 border border-success-200' : 'bg-warning-50 text-warning-700 border border-warning-200'
                            }`}>
                              {ws.status}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-medium">Method: {ws.testMethod?.code} ({ws.testMethod?.name})</p>
                        </div>
                      ))}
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
