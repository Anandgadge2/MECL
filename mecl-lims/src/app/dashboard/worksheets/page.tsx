// MECL LIMS — Chemist Worksheet Results Input workstation Page
'use client';

import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Eye, 
  Edit3, 
  Save, 
  Send, 
  ChevronLeft, 
  Loader2, 
  AlertTriangle,
  CheckCircle,
  FolderOpen
} from 'lucide-react';
import { toast } from 'react-toastify';
import DataTable, { ColumnConfig } from '@/components/common/data-table';

export default function WorksheetsPage() {
  const [worksheets, setWorksheets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Active worksheet editor states
  const [activeWorksheet, setActiveWorksheet] = useState<any>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [resultsState, setResultsState] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch worksheets list
  const fetchWorksheets = async () => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search,
        status: statusFilter
      });
      const response = await fetch(`/api/worksheets?${query}`);
      const result = await response.json();

      if (result.success) {
        setWorksheets(result.data);
        setTotalRecords(result.meta?.totalRecords || 0);
      } else {
        toast.error(result.message || 'Failed to load worksheets');
      }
    } catch (error) {
      toast.error('Network gateway error loading worksheets.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWorksheets();
  }, [page, limit, search, statusFilter]);

  // Load a single worksheet for results entry
  const handleOpenWorksheet = async (wsId: string) => {
    setIsLoadingDetails(true);
    try {
      const response = await fetch(`/api/worksheets/${wsId}`);
      const result = await response.json();

      if (response.ok && result.success) {
        setActiveWorksheet(result.data);
        // Initialize results state from DB values
        setResultsState(result.data.results.map((r: any) => ({
          id: r.id,
          usc: r.sampleItem?.usc || '',
          serialNumber: r.sampleItem?.serialNumber || 1,
          resultValue: r.resultValue || '',
          isBdl: r.isBdl || false,
          mineralPhases: r.mineralPhases || '',
          remarks: r.remarks || ''
        })));
      } else {
        toast.error(result.message || 'Failed to load worksheet details');
      }
    } catch (error) {
      toast.error('Network error fetching worksheet.');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  // Handle cell text edits in the result matrix
  const handleResultChange = (index: number, field: string, value: any) => {
    const updated = [...resultsState];
    if (field === 'isBdl') {
      updated[index].isBdl = value;
      if (value) {
        updated[index].resultValue = 'BDL'; // Mark as BDL text
      } else {
        updated[index].resultValue = '';
      }
    } else {
      updated[index][field] = value;
    }
    setResultsState(updated);
  };

  // Save Draft (sends PUT request)
  const handleSaveDraft = async () => {
    if (!activeWorksheet) return;
    setIsSaving(true);
    try {
      const response = await fetch(`/api/worksheets/${activeWorksheet.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results: resultsState })
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success('Worksheet results successfully saved as draft.');
        // Refresh details
        handleOpenWorksheet(activeWorksheet.id);
      } else {
        toast.error(result.message || 'Failed to save draft');
      }
    } catch (error) {
      toast.error('Network error saving draft.');
    } finally {
      setIsSaving(false);
    }
  };

  // Submit Worksheet (sends PATCH request)
  const handleSubmitWorksheet = async () => {
    if (!activeWorksheet) return;

    // Validate that all results are filled before final submission
    const emptyCells = resultsState.filter(r => !r.isBdl && !r.resultValue.trim());
    if (emptyCells.length > 0) {
      toast.error(`Incomplete worksheet: Please enter chemistry values for all ${emptyCells.length} pending samples.`);
      return;
    }

    setIsSubmitting(true);
    try {
      // First save current values as draft
      const saveRes = await fetch(`/api/worksheets/${activeWorksheet.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results: resultsState })
      });

      if (!saveRes.ok) {
        toast.error('Failed to auto-save current draft before submitting.');
        setIsSubmitting(false);
        return;
      }

      // Perform final submission
      const response = await fetch(`/api/worksheets/${activeWorksheet.id}`, {
        method: 'PATCH'
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success('Worksheet submitted successfully to reviewer.');
        setActiveWorksheet(null);
        fetchWorksheets();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to submit worksheet');
      }
    } catch (error) {
      toast.error('Network failure submitting worksheet.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Draft':
        return <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200">Draft</span>;
      case 'Saved':
        return <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">Draft Saved</span>;
      case 'Submitted':
        return <span className="px-2 py-0.5 rounded bg-success-50 text-success-700 border border-success-200">Submitted</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-slate-150 text-slate-600 border border-slate-200">{status}</span>;
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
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

  // Main columns configuration
  const columns: ColumnConfig[] = [
    { 
      header: 'Allotment Job', 
      accessor: 'jobAllotment',
      cell: (row) => (
        <span className="font-mono font-bold text-slate-800">
          {row.jobAllotment?.jobNumber}
        </span>
      )
    },
    { 
      header: 'Test Parameter', 
      accessor: 'parameter', 
      cell: (row) => (
        <span className="font-bold text-brand-700">
          {row.parameter?.name} ({row.parameter?.code})
        </span>
      )
    },
    { header: 'Test Method', accessor: 'testMethod', cell: (row) => row.testMethod?.code || '-' },
    { 
      header: 'Assay Samples', 
      accessor: 'samplesCount',
      cell: (row) => <span className="font-bold text-slate-655 bg-slate-100 px-2 py-0.5 rounded text-[11px]">{row._count?.results} samples</span>
    },
    { header: 'Date Allotted', accessor: 'jobAllotment', cell: (row) => formatDate(row.jobAllotment?.allotmentDate) },
    { header: 'Status', accessor: 'status', cell: (row) => getStatusBadge(row.status) },
    {
      header: 'Actions',
      accessor: 'actions',
      cell: (row) => (
        <button
          onClick={() => handleOpenWorksheet(row.id)}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg transition-all ${
            row.status === 'Submitted'
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-300'
              : 'bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200'
          }`}
        >
          {row.status === 'Submitted' ? (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span>View Entries</span>
            </>
          ) : (
            <>
              <Edit3 className="h-3.5 w-3.5" />
              <span>Input Results</span>
            </>
          )}
        </button>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      
      {/* 1. HEADER SECTION */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        {activeWorksheet && (
          <button
            onClick={() => { setActiveWorksheet(null); fetchWorksheets(); }}
            className="p-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg transition-all"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-800 tracking-tight">
            {activeWorksheet ? 'Results Entry Workbook' : 'Chemist Worksheets'}
          </h1>
          <p className="text-xs font-semibold text-slate-400">
            {activeWorksheet 
              ? `Job Code: ${activeWorksheet.jobAllotment?.jobNumber} | Parameter: ${activeWorksheet.parameter?.name}`
              : 'Perform laboratory assay testing, enter values, and submit to reviews.'}
          </p>
        </div>
      </div>

      {isLoadingDetails && (
        <div className="p-12 flex flex-col items-center justify-center gap-3 bg-white border border-slate-200 rounded-xl elevation-sm">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
          <span className="text-xs font-semibold text-slate-500 font-display">Opening LIMS worksheet...</span>
        </div>
      )}

      {/* 2. DYNAMIC VIEW: WORKBOOK EDITOR VS LIST */}
      {!isLoadingDetails && (
        activeWorksheet ? (
          // ==========================================
          // CHEMISTRY WORKBOOK RESULT ENTRY MODULE
          // ==========================================
          <div className="flex flex-col gap-6 animate-fade-in">
            {/* Meta Data Panel */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-white border border-slate-200 rounded-xl font-semibold text-xs elevation-sm">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-400">Mineral Type</span>
                <span className="text-slate-800 font-bold">{activeWorksheet.jobAllotment?.registration?.sampleType?.name || 'General Ore'}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-400">Parameter under Test</span>
                <span className="text-slate-800 font-bold text-brand-700">{activeWorksheet.parameter?.name} ({activeWorksheet.parameter?.code})</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-400">Standard reference Method</span>
                <span className="text-slate-850 font-bold">{activeWorksheet.testMethod?.code} ({activeWorksheet.testMethod?.name})</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-400">Assay Unit</span>
                <span className="text-slate-850 font-bold">{activeWorksheet.parameter?.unit?.symbol || 'wt%'}</span>
              </div>
            </div>

            {/* Locked Warning */}
            {activeWorksheet.status === 'Submitted' && (
              <div className="bg-success-50 border border-success-200 text-success-800 p-3.5 rounded-lg flex items-start gap-2.5">
                <CheckCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[10px] uppercase text-success-600">Workbook Submitted</p>
                  <p className="font-medium text-xs mt-0.5">This worksheet was submitted on {formatDate(activeWorksheet.submittedAt)} and is currently locked for review.</p>
                </div>
              </div>
            )}

            {/* Results Grid Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden elevation-sm">
              <div className="p-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
                <span className="font-display font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                  <FolderOpen className="h-4 w-4 text-brand-650" /> Assay Core Samples Grid
                </span>
                <span className="text-[9px] text-slate-400 font-bold uppercase">All values in {activeWorksheet.parameter?.unit?.symbol}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 font-bold text-[10px] text-slate-500">
                      <th className="px-4 py-2 w-16 text-center">Sr.</th>
                      <th className="px-6 py-2 w-64">Unique Sample Code (USC)</th>
                      <th className="px-6 py-2 w-48 text-center">BDL Check</th>
                      <th className="px-6 py-2 w-64">Assay Result Value ({activeWorksheet.parameter?.unit?.symbol})</th>
                      {activeWorksheet.parameter?.code === 'MicroTexture' && <th className="px-6 py-2">Mineral Phase Map</th>}
                      <th className="px-6 py-2">Chemist Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-semibold">
                    {resultsState.map((res, index) => {
                      const isDisabled = activeWorksheet.status === 'Submitted';
                      return (
                        <tr key={res.id} className="hover:bg-slate-50/30">
                          <td className="px-4 py-3 text-center text-slate-400">{res.serialNumber}</td>
                          <td className="px-6 py-3 font-mono font-bold text-slate-800">{res.usc}</td>
                          <td className="px-6 py-3 text-center">
                            <label className="inline-flex items-center gap-1 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                disabled={isDisabled}
                                checked={res.isBdl}
                                onChange={(e) => handleResultChange(index, 'isBdl', e.target.checked)}
                                className="rounded border-slate-350 text-brand-600 h-4 w-4 disabled:opacity-50"
                              />
                              <span className="text-[10px] font-bold text-slate-500">Below Detection</span>
                            </label>
                          </td>
                          <td className="px-6 py-3">
                            <input
                              type="text"
                              disabled={isDisabled || res.isBdl}
                              value={res.resultValue}
                              onChange={(e) => handleResultChange(index, 'resultValue', e.target.value)}
                              placeholder={res.isBdl ? 'BDL' : `Enter value (${activeWorksheet.parameter?.unit?.symbol})...`}
                              className={`w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500 font-bold ${
                                res.isBdl ? 'bg-slate-150 font-mono text-slate-400 text-center select-none' : 'text-slate-800'
                              }`}
                            />
                          </td>
                          {activeWorksheet.parameter?.code === 'MicroTexture' && (
                            <td className="px-6 py-3">
                              <input
                                type="text"
                                disabled={isDisabled}
                                value={res.mineralPhases}
                                onChange={(e) => handleResultChange(index, 'mineralPhases', e.target.value)}
                                placeholder="Quartz, Feldspar, etc..."
                                className="w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none"
                              />
                            </td>
                          )}
                          <td className="px-6 py-3">
                            <input
                              type="text"
                              disabled={isDisabled}
                              value={res.remarks}
                              onChange={(e) => handleResultChange(index, 'remarks', e.target.value)}
                              placeholder="Add audit/test notes..."
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Submit Toolbar */}
            {activeWorksheet.status !== 'Submitted' && (
              <div className="flex items-center justify-between border-t border-slate-200 pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => { setActiveWorksheet(null); fetchWorksheets(); }}
                  className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-505 rounded-lg font-bold"
                >
                  Cancel & Exit
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isSaving}
                    className="flex items-center justify-center gap-1.5 px-4.5 py-2 border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg font-bold transition-all cursor-pointer"
                  >
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span>Save Draft</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitWorksheet}
                    disabled={isSubmitting}
                    className="flex items-center justify-center gap-1.5 px-5 py-2 bg-success-600 hover:bg-success-700 text-white rounded-lg font-bold transition-all cursor-pointer elevation-sm hover:elevation-md"
                  >
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    <span>Submit for Peer Review</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          // ==========================================
          // WORKSHEETS DIRECTORY LISTING
          // ==========================================
          <div className="flex flex-col gap-6 animate-fade-in">
            {/* Filters Area */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 elevation-sm">
              {/* Status Filter */}
              <div className="flex flex-col gap-1 w-44">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Filter by Status</label>
                <select
                  className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                >
                  <option value="">All Worksheets</option>
                  <option value="Draft">Draft</option>
                  <option value="Saved">Draft Saved</option>
                  <option value="Submitted">Submitted</option>
                </select>
              </div>
            </div>

            {/* List */}
            <DataTable
              columns={columns}
              data={worksheets}
              isLoading={isLoading}
              totalRecords={totalRecords}
              currentPage={page}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={setLimit}
              onSearch={setSearch}
              searchPlaceholder="Search by job code, parameter code..."
            />
          </div>
        )
      )}

    </div>
  );
}
