// MECL LIMS — Peer Review & Quality Assurance Validation Page
'use client';

import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, 
  ChevronLeft, 
  Loader2, 
  CheckCircle2, 
  CornerUpLeft,
  X,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';
import { toast } from 'react-toastify';
import DataTable, { ColumnConfig } from '@/components/common/data-table';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');

  // Active review states
  const [activeReview, setActiveReview] = useState<any>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch review request list
  const fetchReviews = async () => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search
      });
      const response = await fetch(`/api/reviews?${query}`);
      const result = await response.json();

      if (result.success) {
        setReviews(result.data);
        setTotalRecords(result.meta?.totalRecords || 0);
      } else {
        toast.error(result.message || 'Failed to fetch review queue');
      }
    } catch (error) {
      toast.error('Network gateway error loading review queue.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [page, limit, search]);

  const handleOpenReview = async (reviewId: string) => {
    setIsLoadingDetails(true);
    try {
      const response = await fetch(`/api/reviews/${reviewId}`);
      const result = await response.json();

      if (response.ok && result.success) {
        setActiveReview(result.data);
        setComments('');
      } else {
        toast.error(result.message || 'Failed to load review request details');
      }
    } catch (error) {
      toast.error('Network error loading details.');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleProcessReview = async (action: 'Approve' | 'Return') => {
    if (!activeReview || !comments.trim()) {
      toast.error('Please enter review comments or justification reason.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/reviews/${activeReview.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, comments })
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success(result.message || `Worksheet successfully ${action === 'Approve' ? 'approved' : 'returned'}.`);
        setActiveReview(null);
        fetchReviews();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to process review');
      }
    } catch (error) {
      toast.error('Network gateway communication failure.');
    } finally {
      setIsSubmitting(false);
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

  // DataTable column definitions
  const columns: ColumnConfig[] = [
    { 
      header: 'Job Number', 
      accessor: 'jobAllotment',
      cell: (row) => (
        <span className="font-mono font-bold text-slate-800">
          {row.worksheet?.jobAllotment?.jobNumber}
        </span>
      )
    },
    { 
      header: 'Assay Parameter', 
      accessor: 'parameter',
      cell: (row) => (
        <span className="font-bold text-brand-700">
          {row.worksheet?.parameter?.name} ({row.worksheet?.parameter?.code})
        </span>
      )
    },
    { 
      header: 'Analyst Chemist', 
      accessor: 'chemist',
      cell: (row) => row.worksheet?.jobAllotment?.chemist
        ? `${row.worksheet.jobAllotment.chemist.firstName} ${row.worksheet.jobAllotment.chemist.lastName}`
        : '-'
    },
    { 
      header: 'No. of Samples', 
      accessor: 'samplesCount',
      cell: (row) => <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">{row.worksheet?._count?.results} samples</span>
    },
    { header: 'Submission Date', accessor: 'createdAt', cell: (row) => formatDate(row.createdAt) },
    {
      header: 'Action',
      accessor: 'action',
      cell: (row) => (
        <button
          onClick={() => handleOpenReview(row.id)}
          className="flex items-center gap-1 px-3 py-1 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold border border-brand-200 rounded-lg text-xs transition-all"
        >
          <CheckSquare className="h-3.5 w-3.5" />
          <span>Review Entries</span>
        </button>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      
      {/* 1. HEADER */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        {activeReview && (
          <button
            onClick={() => { setActiveReview(null); fetchReviews(); }}
            className="p-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg transition-all"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-800 tracking-tight">
            {activeReview ? 'Review Worksheet Verification' : 'Peer Review Queue'}
          </h1>
          <p className="text-xs font-semibold text-slate-400">
            {activeReview 
              ? `Verification Workbook: ${activeReview.worksheet?.jobAllotment?.jobNumber} | Analyst: ${activeReview.worksheet?.jobAllotment?.chemist?.firstName}`
              : 'Audit entered chemistry test parameters, cross-examine test method references and approve workflows.'}
          </p>
        </div>
      </div>

      {isLoadingDetails && (
        <div className="p-12 flex flex-col items-center justify-center gap-3 bg-white border border-slate-200 rounded-xl elevation-sm animate-pulse">
          <Loader2 className="h-8 w-8 animate-spin text-brand-655" />
          <span className="text-xs font-semibold text-slate-550 font-display">Loading worksheet results history...</span>
        </div>
      )}

      {/* 2. MAIN LAYOUT: LIST VS PANEL */}
      {!isLoadingDetails && (
        activeReview ? (
          <div className="flex flex-col gap-6 animate-fade-in text-xs font-semibold text-slate-700">
            {/* Metadata Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-white border border-slate-200 rounded-xl font-semibold elevation-sm">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-450">Analyst Chemist</span>
                <span className="text-slate-800 font-bold">
                  {activeReview.worksheet?.jobAllotment?.chemist?.firstName} {activeReview.worksheet?.jobAllotment?.chemist?.lastName} ({activeReview.worksheet?.jobAllotment?.chemist?.employeeCode})
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-450">Parameter under Review</span>
                <span className="text-slate-800 font-bold text-brand-700">{activeReview.worksheet?.parameter?.name} ({activeReview.worksheet?.parameter?.code})</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-455">Assay Method Standard</span>
                <span className="text-slate-850 font-bold">{activeReview.worksheet?.testMethod?.code} ({activeReview.worksheet?.testMethod?.name})</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] uppercase tracking-wider text-slate-450">Allotted Date</span>
                <span className="text-slate-850 font-bold">{formatDate(activeReview.worksheet?.jobAllotment?.allotmentDate)}</span>
              </div>
            </div>

            {/* Results Grid table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden elevation-sm">
              <div className="p-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
                <span className="font-display font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                  <FolderOpen className="h-4 w-4 text-brand-650" /> Chemistry Core Data Table
                </span>
                <span className="text-[9px] text-slate-400 font-bold uppercase">All results in {activeReview.worksheet?.parameter?.unit?.symbol}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 font-bold text-[10px] text-slate-500">
                      <th className="px-4 py-2 w-16 text-center">Sr.</th>
                      <th className="px-6 py-2">Unique Sample Code (USC)</th>
                      <th className="px-6 py-2 text-center">BDL Check</th>
                      <th className="px-6 py-2">Chemist Entry Value ({activeReview.worksheet?.parameter?.unit?.symbol})</th>
                      {activeReview.worksheet?.parameter?.code === 'MicroTexture' && <th className="px-6 py-2">Mineral Phase Map</th>}
                      <th className="px-6 py-2">Chemist Test Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                    {activeReview.worksheet?.results.map((res: any, index: number) => (
                      <tr key={res.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3.5 text-center text-slate-400">{res.sampleItem?.serialNumber}</td>
                        <td className="px-6 py-3.5 font-mono font-bold text-slate-800">{res.sampleItem?.usc}</td>
                        <td className="px-6 py-3.5 text-center">
                          {res.isBdl ? (
                            <span className="px-2 py-0.5 rounded text-[9.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200">Below Limit</span>
                          ) : (
                            <span className="text-[10px] text-slate-350">-</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 font-extrabold text-brand-800 text-sm">
                          {res.isBdl ? 'BDL' : res.resultValue}
                        </td>
                        {activeReview.worksheet?.parameter?.code === 'MicroTexture' && (
                          <td className="px-6 py-3.5">{res.mineralPhases || '-'}</td>
                        )}
                        <td className="px-6 py-3.5 text-slate-450 italic">{res.remarks || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Comments Area */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3 elevation-sm">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase text-slate-405 font-bold">Review Comments & Justification <span className="text-danger-500">*</span></label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Provide validation comments or specific return reason for the Chemist..."
                  rows={2}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500 font-medium"
                />
              </div>
            </div>

            {/* Actions Bar */}
            <div className="flex items-center justify-between border-t border-slate-200 pt-4 mt-2">
              <button
                type="button"
                onClick={() => { setActiveReview(null); fetchReviews(); }}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-505 rounded-lg font-bold"
              >
                Close Workbook
              </button>
              
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleProcessReview('Return')}
                  disabled={isSubmitting || !comments.trim()}
                  className="flex items-center justify-center gap-1.5 px-4 py-2 border border-danger-200 bg-danger-50 hover:bg-danger-100 text-danger-700 rounded-lg font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  <CornerUpLeft className="h-4 w-4" />
                  <span>Return to Chemist</span>
                </button>
                
                <button
                  type="button"
                  onClick={() => handleProcessReview('Approve')}
                  disabled={isSubmitting || !comments.trim()}
                  className="flex items-center justify-center gap-1.5 px-4.5 py-2 bg-[#128807] hover:bg-[#0f7206] text-white rounded-lg font-bold transition-all cursor-pointer elevation-sm hover:elevation-md disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Approve & Forward</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          // Review listing list view
          <div className="flex flex-col gap-6 animate-fade-in">
            <DataTable
              columns={columns}
              data={reviews}
              isLoading={isLoading}
              totalRecords={totalRecords}
              currentPage={page}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={setLimit}
              onSearch={setSearch}
              searchPlaceholder="Search review queue by job number..."
            />
          </div>
        )
      )}

    </div>
  );
}
