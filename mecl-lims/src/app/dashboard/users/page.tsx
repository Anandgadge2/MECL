// MECL LIMS — Employee Directory & User Management Portal Page
'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  ShieldAlert, 
  X, 
  Loader2,
  CheckCircle,
  UserMinus,
  Lock,
  Unlock
} from 'lucide-react';
import { toast } from 'react-toastify';
import DataTable, { ColumnConfig } from '@/components/common/data-table';

// Validation Schemas
const createUserSchema = zod.object({
  username: zod.string().min(3, 'Username must be at least 3 characters'),
  email: zod.string().email('Invalid email address'),
  password: zod.string().min(6, 'Password must be at least 6 characters'),
  firstName: zod.string().min(1, 'First name is required'),
  lastName: zod.string().min(1, 'Last name is required'),
  phone: zod.string().optional().nullable(),
  designation: zod.string().optional().nullable(),
  department: zod.string().optional().nullable(),
  roleIds: zod.array(zod.string()).min(1, 'At least one role is required')
});

const updateUserSchema = zod.object({
  firstName: zod.string().min(1, 'First name is required'),
  lastName: zod.string().min(1, 'Last name is required'),
  phone: zod.string().optional().nullable(),
  designation: zod.string().optional().nullable(),
  department: zod.string().optional().nullable(),
  roleIds: zod.array(zod.string()).min(1, 'At least one role is required'),
  isActive: zod.boolean(),
  isLocked: zod.boolean()
});

type CreateUserFormData = zod.infer<typeof createUserSchema>;
type UpdateUserFormData = zod.infer<typeof updateUserSchema>;

export default function UserManagementPage() {
  // Data States
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filter States
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forms
  const addForm = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      username: '', email: '', password: '', firstName: '', lastName: '',
      phone: '', designation: '', department: '', roleIds: []
    }
  });

  const editForm = useForm<UpdateUserFormData>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      firstName: '', lastName: '', phone: '', designation: '',
      department: '', roleIds: [], isActive: true, isLocked: false
    }
  });

  // Fetch Users on Filter/Page change
  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search,
        roleId: selectedRole,
        status: selectedStatus,
        sortBy,
        sortOrder
      });

      const response = await fetch(`/api/users?${query}`);
      const result = await response.json();

      if (result.success) {
        setUsers(result.data);
        setTotalRecords(result.meta?.totalRecords || 0);
      } else {
        toast.error(result.message || 'Failed to fetch users');
      }
    } catch (error) {
      toast.error('Network error loading users.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch roles for dropdowns/checkboxes
  const fetchRoles = async () => {
    try {
      const response = await fetch('/api/roles?all=true');
      const result = await response.json();
      if (result.success) {
        setRoles(result.data);
      }
    } catch (error) {
      console.error('Failed to load system roles', error);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [page, limit, search, selectedRole, selectedStatus, sortBy, sortOrder]);

  // Actions
  const handleOpenAddModal = () => {
    addForm.reset();
    setIsAddModalOpen(true);
  };

  const handleCreateUser = async (data: CreateUserFormData) => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success('Employee account registered successfully!');
        setIsAddModalOpen(false);
        fetchUsers();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to register employee');
      }
    } catch (error) {
      toast.error('Network gateway failure.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditModal = (user: any) => {
    setSelectedUser(user);
    editForm.reset({
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone || '',
      designation: user.designation || '',
      department: user.department || '',
      roleIds: user.roles.map((r: any) => r.id),
      isActive: user.isActive,
      isLocked: user.isLocked
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateUser = async (data: UpdateUserFormData) => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/users/${selectedUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success('Employee record updated successfully!');
        setIsEditModalOpen(false);
        fetchUsers();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to update employee details');
      }
    } catch (error) {
      toast.error('Network gateway failure.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDeleteModal = (user: any) => {
    setSelectedUser(user);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/users/${selectedUser.id}`, {
        method: 'DELETE'
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success(result.message || 'Employee deleted successfully');
        setIsDeleteModalOpen(false);
        fetchUsers();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to delete employee account');
      }
    } catch (error) {
      toast.error('Network gateway failure.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenViewModal = (user: any) => {
    setSelectedUser(user);
    setIsViewModalOpen(true);
  };

  // DataTable column configuration
  const columns: ColumnConfig[] = [
    { header: 'Emp. Code', accessor: 'employeeCode', sortable: true },
    { 
      header: 'Full Name', 
      accessor: 'firstName', 
      sortable: true,
      cell: (row) => `${row.firstName} ${row.lastName}`
    },
    { header: 'Username', accessor: 'username', sortable: true },
    { header: 'Email', accessor: 'email', sortable: true },
    { header: 'Department', accessor: 'department' },
    { header: 'Designation', accessor: 'designation' },
    { 
      header: 'Security Roles', 
      accessor: 'roles',
      cell: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.roles.map((r: any) => (
            <span key={r.id} className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-50 text-brand-700 border border-brand-200">
              {r.name}
            </span>
          ))}
        </div>
      )
    },
    { 
      header: 'Status', 
      accessor: 'isActive',
      cell: (row) => {
        if (row.isLocked) {
          return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-warning-55 bg-amber-50 text-amber-700 border border-amber-250 flex items-center gap-1 w-fit"><Lock className="h-3 w-3" /> Locked</span>;
        }
        return row.isActive ? (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-success-50 text-success-700 border border-success-200 flex items-center gap-1 w-fit"><CheckCircle className="h-3 w-3" /> Active</span>
        ) : (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-danger-50 text-danger-700 border border-danger-200 flex items-center gap-1 w-fit"><UserMinus className="h-3 w-3" /> Inactive</span>
        );
      }
    },
    {
      header: 'Actions',
      accessor: 'actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleOpenViewModal(row)}
            className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition-colors"
            title="View Details"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleOpenEditModal(row)}
            className="p-1 hover:bg-brand-50 rounded text-brand-650 hover:text-brand-700 transition-colors"
            title="Edit User"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleOpenDeleteModal(row)}
            className="p-1 hover:bg-danger-50 rounded text-danger-500 hover:text-danger-700 transition-colors"
            title="Delete User"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-800 tracking-tight">Employee Registry</h1>
          <p className="text-xs font-semibold text-slate-400">Manage internal accounts, system workflows, and security credentials.</p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-lg elevation-sm hover:elevation-md transition-all self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Employee</span>
        </button>
      </div>

      {/* Filters Area */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-4 elevation-sm">
        {/* Role Filter */}
        <div className="flex flex-col gap-1 shrink-0 w-44">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Filter by Role</label>
          <select
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
            value={selectedRole}
            onChange={(e) => { setSelectedRole(e.target.value); setPage(1); }}
          >
            <option value="">All Roles</option>
            {roles.map(r => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex flex-col gap-1 shrink-0 w-44">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-405">Filter by Status</label>
          <select
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
            value={selectedStatus}
            onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="locked">Locked</option>
          </select>
        </div>
      </div>

      {/* Grid Roster */}
      <DataTable
        columns={columns}
        data={users}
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
        searchPlaceholder="Search employees by name, email, employee code, or username..."
      />

      {/* =======================================================
          MODAL 1: ADD NEW EMPLOYEE
          ======================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full elevation-lg overflow-hidden animate-fade-in my-8">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">Add New Employee Account</span>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-750 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <form onSubmit={addForm.handleSubmit(handleCreateUser)} className="p-6 flex flex-col gap-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* First Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">First Name <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    {...addForm.register('firstName')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {addForm.formState.errors.firstName && <span className="text-[10px] text-danger-550 mt-0.5">{addForm.formState.errors.firstName.message}</span>}
                </div>

                {/* Last Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Last Name <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    {...addForm.register('lastName')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {addForm.formState.errors.lastName && <span className="text-[10px] text-danger-550 mt-0.5">{addForm.formState.errors.lastName.message}</span>}
                </div>

                {/* Username */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Username <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    {...addForm.register('username')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {addForm.formState.errors.username && <span className="text-[10px] text-danger-550 mt-0.5">{addForm.formState.errors.username.message}</span>}
                </div>

                {/* Password */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Temporary Password <span className="text-danger-500">*</span></label>
                  <input
                    type="password"
                    {...addForm.register('password')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {addForm.formState.errors.password && <span className="text-[10px] text-danger-550 mt-0.5">{addForm.formState.errors.password.message}</span>}
                </div>

                {/* Email */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Official Email <span className="text-danger-500">*</span></label>
                  <input
                    type="email"
                    {...addForm.register('email')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {addForm.formState.errors.email && <span className="text-[10px] text-danger-550 mt-0.5">{addForm.formState.errors.email.message}</span>}
                </div>

                {/* Phone */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Contact Phone</label>
                  <input
                    type="text"
                    {...addForm.register('phone')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>

                {/* Department */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Department</label>
                  <input
                    type="text"
                    {...addForm.register('department')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>

                {/* Designation */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Designation</label>
                  <input
                    type="text"
                    {...addForm.register('designation')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Roles Multi-check */}
              <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
                <label className="text-[10px] uppercase text-slate-405">Assign Work Roles <span className="text-danger-500">*</span></label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  {roles.map(role => (
                    <label key={role.id} className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-slate-650 hover:text-slate-800">
                      <input
                        type="checkbox"
                        value={role.id}
                        {...addForm.register('roleIds')}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-4 w-4 shrink-0"
                      />
                      <span>{role.name}</span>
                    </label>
                  ))}
                </div>
                {addForm.formState.errors.roleIds && <span className="text-[10px] text-danger-550">{addForm.formState.errors.roleIds.message}</span>}
              </div>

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
                  disabled={isSubmitting}
                  className="flex items-center justify-center gap-1.5 px-4.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Register Account</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================
          MODAL 2: EDIT EMPLOYEE Details
          ======================================================= */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full elevation-lg overflow-hidden animate-fade-in my-8">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">Edit Employee Details — {selectedUser?.employeeCode}</span>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-750 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <form onSubmit={editForm.handleSubmit(handleUpdateUser)} className="p-6 flex flex-col gap-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* First Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">First Name <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    {...editForm.register('firstName')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {editForm.formState.errors.firstName && <span className="text-[10px] text-danger-550 mt-0.5">{editForm.formState.errors.firstName.message}</span>}
                </div>

                {/* Last Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Last Name <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    {...editForm.register('lastName')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {editForm.formState.errors.lastName && <span className="text-[10px] text-danger-550 mt-0.5">{editForm.formState.errors.lastName.message}</span>}
                </div>

                {/* Phone */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Contact Phone</label>
                  <input
                    type="text"
                    {...editForm.register('phone')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>

                {/* Department */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Department</label>
                  <input
                    type="text"
                    {...editForm.register('department')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>

                {/* Designation */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Designation</label>
                  <input
                    type="text"
                    {...editForm.register('designation')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>

                {/* Checkbox settings */}
                <div className="flex flex-col gap-3 justify-center mt-2.5 p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="checkbox"
                      {...editForm.register('isActive')}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-4 w-4"
                    />
                    <span>Account Active (Allowed to sign in)</span>
                  </label>
                  
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-amber-700">
                    <input
                      type="checkbox"
                      {...editForm.register('isLocked')}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-4 w-4"
                    />
                    <span className="flex items-center gap-1"><Lock className="h-3.5 w-3.5" /> Lock Account (Temporary suspend)</span>
                  </label>
                </div>
              </div>

              {/* Roles check */}
              <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
                <label className="text-[10px] uppercase text-slate-405">Assign Work Roles <span className="text-danger-500">*</span></label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  {roles.map(role => (
                    <label key={role.id} className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-slate-650 hover:text-slate-800">
                      <input
                        type="checkbox"
                        value={role.id}
                        {...editForm.register('roleIds')}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-4 w-4 shrink-0"
                      />
                      <span>{role.name}</span>
                    </label>
                  ))}
                </div>
                {editForm.formState.errors.roleIds && <span className="text-[10px] text-danger-550">{editForm.formState.errors.roleIds.message}</span>}
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center justify-center gap-1.5 px-4.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================
          MODAL 3: VIEW EMPLOYEE DETAILS
          ======================================================= */}
      {isViewModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full elevation-lg overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">Employee Details</span>
              <button onClick={() => setIsViewModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-750 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4 text-xs">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                <div className="h-12 w-12 rounded-lg bg-brand-600 text-white font-display font-extrabold text-sm flex items-center justify-center uppercase">
                  {selectedUser.firstName[0]}
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-800">{selectedUser.firstName} {selectedUser.lastName}</h3>
                  <p className="font-bold text-brand-650">{selectedUser.employeeCode}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-3.5 gap-x-2 font-semibold">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] uppercase tracking-wider text-slate-400">Username</span>
                  <span className="text-slate-800 font-bold">{selectedUser.username}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] uppercase tracking-wider text-slate-400">Official Email</span>
                  <span className="text-slate-800 truncate font-bold">{selectedUser.email}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] uppercase tracking-wider text-slate-400">Phone Contact</span>
                  <span className="text-slate-850">{selectedUser.phone || 'N/A'}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] uppercase tracking-wider text-slate-400">Department</span>
                  <span className="text-slate-850">{selectedUser.department || 'N/A'}</span>
                </div>
                <div className="flex flex-col gap-0.5 col-span-2">
                  <span className="text-[9px] uppercase tracking-wider text-slate-400">Designation / Role Title</span>
                  <span className="text-slate-850 font-bold">{selectedUser.designation || 'N/A'}</span>
                </div>
                <div className="flex flex-col gap-0.5 col-span-2">
                  <span className="text-[9px] uppercase tracking-wider text-slate-400">Workflow Permissions Roles</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedUser.roles.map((r: any) => (
                      <span key={r.id} className="px-2.5 py-0.5 bg-brand-50 border border-brand-200 text-brand-700 rounded text-[10px] font-bold">
                        {r.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end border-t border-slate-100 pt-4 mt-2">
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold"
                >
                  Close View
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================
          MODAL 4: DELETE CONFIRMATION
          ======================================================= */}
      {isDeleteModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full elevation-lg overflow-hidden animate-fade-in">
            <div className="p-6 flex flex-col items-center text-center gap-4">
              <div className="h-12 w-12 rounded-full bg-danger-50 flex items-center justify-center text-danger-600 border border-danger-100">
                <ShieldAlert className="h-6 w-6 animate-pulse" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="font-display font-bold text-sm text-slate-800">Delete Employee Account?</h3>
                <p className="text-xs text-slate-400 font-semibold max-w-[280px] leading-relaxed">
                  Are you absolutely sure you want to delete <span className="text-slate-800 font-bold">{selectedUser.firstName} {selectedUser.lastName}</span>? This will deactivate the employee and block access to the LIMS portal immediately.
                </p>
              </div>
              
              <div className="flex items-center gap-2.5 w-full mt-2 text-xs font-bold">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg"
                >
                  Keep Account
                </button>
                <button
                  onClick={handleDeleteUser}
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 bg-danger-600 hover:bg-danger-700 text-white rounded-lg flex items-center justify-center gap-1.5"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <span>Deactivate & Delete</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
