// MECL LIMS — Reusable Data Table Component (Next.js & Tailwind 4)
'use client';

import React, { useState, useEffect } from 'react';
import { 
  ChevronUp, 
  ChevronDown, 
  ChevronsUpDown, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  Download, 
  Loader2 
} from 'lucide-react';

export interface ColumnConfig<T = any> {
  header: string;
  accessor: keyof T | string;
  sortable?: boolean;
  cell?: (row: T, index: number) => React.ReactNode;
}

interface DataTableProps<T = any> {
  columns: ColumnConfig<T>[];
  data: T[];
  isLoading?: boolean;
  
  // Pagination (Server or Client)
  totalRecords?: number;
  currentPage?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  
  // Sorting & Filtering
  onSort?: (field: string, order: 'asc' | 'desc') => void;
  onSearch?: (query: string) => void;
  
  // Actions
  onExport?: () => void;
  exportLabel?: string;
  searchPlaceholder?: string;
}

export default function DataTable<T = any>({
  columns,
  data,
  isLoading = false,
  totalRecords = 0,
  currentPage = 1,
  limit = 10,
  onPageChange,
  onLimitChange,
  onSort,
  onSearch,
  onExport,
  exportLabel = 'Export Excel',
  searchPlaceholder = 'Search records...'
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Debounce search query
  useEffect(() => {
    if (onSearch) {
      const timer = setTimeout(() => {
        onSearch(searchQuery);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [searchQuery, onSearch]);

  const handleSort = (field: string) => {
    if (!onSort) return;
    const newOrder = sortField === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortField(field);
    setSortOrder(newOrder);
    onSort(field, newOrder);
  };

  const totalPages = Math.ceil(totalRecords / limit) || 1;
  const startRecord = (currentPage - 1) * limit + 1;
  const endRecord = Math.min(currentPage * limit, totalRecords);

  return (
    <div className="w-full glass-panel elevation-md rounded-xl overflow-hidden border border-slate-200">
      
      {/* 1. TABLE TOP CONTROLS (Search & Actions) */}
      <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white">
        
        {/* Search Box */}
        {onSearch && (
          <div className="relative flex-1 max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-[#f8fafc] text-[#0f172a] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-brand-500 transition-all"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        {/* Action Panel */}
        <div className="flex items-center gap-2 ml-auto">
          {onExport && (
            <button
              onClick={onExport}
              className="flex items-center gap-1.5 px-4 py-2 border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 text-sm font-semibold rounded-lg transition-all"
            >
              <Download className="h-4 w-4" />
              <span>{exportLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. TABLE INNER LAYOUT */}
      <div className="relative overflow-x-auto w-full">
        {isLoading && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex items-center justify-center z-10">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
              <span className="text-xs font-semibold text-slate-600">Loading LIMS records...</span>
            </div>
          </div>
        )}

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {/* Mandatory Sr. No. Header (Section 23 requirement) */}
              <th className="px-4 py-3 text-xs table-header text-slate-500 uppercase tracking-wider w-16 text-center">
                Sr. No.
              </th>
              
              {/* Dynamic Columns */}
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  onClick={() => col.sortable && handleSort(col.accessor as string)}
                  className={`px-6 py-3 text-xs table-header text-slate-500 uppercase tracking-wider ${
                    col.sortable ? 'cursor-pointer hover:bg-slate-100 hover:text-slate-700 select-none' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col.header}</span>
                    {col.sortable && onSort && (
                      <span className="text-slate-400">
                        {sortField === col.accessor ? (
                          sortOrder === 'asc' ? <ChevronUp className="h-3 w-3 text-brand-600" /> : <ChevronDown className="h-3 w-3 text-brand-600" />
                        ) : (
                          <ChevronsUpDown className="h-3 w-3" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-100 bg-white">
            {data.length > 0 ? (
              data.map((row, rowIdx) => (
                <tr 
                  key={rowIdx} 
                  className="hover:bg-slate-50/50 transition-colors animate-fade-in"
                >
                  {/* Sr. No. Cell (Section 23 requirement) */}
                  <td className="px-4 py-3.5 text-sm text-slate-500 text-center font-medium">
                    {startRecord + rowIdx}
                  </td>
                  
                  {/* Dynamic Column Cells */}
                  {columns.map((col, colIdx) => {
                    const value = col.cell 
                      ? col.cell(row, rowIdx) 
                      : (row[col.accessor as keyof T] as any);
                    
                    return (
                      <td key={colIdx} className="px-6 py-3.5 text-sm text-[#334155] font-medium whitespace-nowrap">
                        {value !== undefined && value !== null ? value : '-'}
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              !isLoading && (
                <tr>
                  <td colSpan={columns.length + 1} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
                      <Search className="h-8 w-8 stroke-1" />
                      <span className="text-sm font-semibold mt-1">No LIMS records found</span>
                      <span className="text-xs">Try adjusting your filters or search keywords</span>
                    </div>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>

      {/* 3. TABLE BOTTOM CONTROLS (Pagination) */}
      {onPageChange && onLimitChange && totalRecords > 0 && (
        <div className="p-4 border-t border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs font-semibold text-slate-500">
          
          {/* Record summary */}
          <div>
            Showing <span className="text-slate-800">{startRecord}</span> to{' '}
            <span className="text-slate-800">{endRecord}</span> of{' '}
            <span className="text-slate-800">{totalRecords}</span> entries
          </div>

          {/* Controls */}
          <div className="flex items-center gap-4 ml-auto">
            {/* Limit Selector */}
            <div className="flex items-center gap-1.5">
              <span>Show</span>
              <select
                className="border border-slate-200 rounded px-2 py-1 text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                value={limit}
                onChange={(e) => onLimitChange(Number(e.target.value))}
              >
                {[5, 10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>entries</span>
            </div>

            {/* Nav arrows */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1 || isLoading}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 disabled:opacity-50 disabled:hover:bg-transparent transition-all"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              
              <div className="flex items-center gap-1 px-1 text-slate-800 select-none">
                Page <span className="font-bold">{currentPage}</span> of{' '}
                <span className="font-bold">{totalPages}</span>
              </div>

              <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages || isLoading}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 disabled:opacity-50 disabled:hover:bg-transparent transition-all"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
