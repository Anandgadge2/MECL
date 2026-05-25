// MECL LIMS — Roles and Security Permissions Control Panel Page
'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { 
  Plus, 
  Edit, 
  Trash2, 
  ShieldAlert, 
  X, 
  Loader2,
  CheckCircle,
  Key,
  Lock
} from 'lucide-react';
import { toast } from 'react-toastify';
import DataTable, { ColumnConfig } from '@/components/common/data-table';

// Zod validation schemas
const createRoleSchema = zod.object({
  code: zod.string().min(2, 'Role Code must be at least 2 characters').toUpperCase(),
  name: zod.string().min(1, 'Role Name is required'),
  description: zod.string().optional().nullable(),
  permissionIds: zod.array(zod.string())
});

const updateRoleSchema = zod.object({
  name: zod.string().min(1, 'Role Name is required'),
  description: zod.string().optional().nullable(),
  isActive: zod.boolean(),
  permissionIds: zod.array(zod.string())
});

type CreateRoleFormData = zod.infer<typeof createRoleSchema>;
type UpdateRoleFormData = zod.infer<typeof updateRoleSchema>;

export default function RolesManagementPage() {
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forms
  const addForm = useForm<CreateRoleFormData>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: { code: '', name: '', description: '', permissionIds: [] }
  });

  const editForm = useForm<UpdateRoleFormData>({
    resolver: zodResolver(updateRoleSchema),
    defaultValues: { name: '', description: '', isActive: true, permissionIds: [] }
  });

  // Fetch roles
  const fetchRoles = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/roles');
      const result = await response.json();
      if (result.success) {
        setRoles(result.data);
      } else {
        toast.error(result.message || 'Failed to load roles');
      }
    } catch (error) {
      toast.error('Network failure loading roles.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch all permissions grouped
  const fetchPermissions = async () => {
    try {
      const response = await fetch('/api/permissions');
      const result = await response.json();
      if (result.success) {
        setPermissions(result.data);
      }
    } catch (error) {
      console.error('Failed to load permissions list', error);
    }
  };

  useEffect(() => {
    fetchRoles();
    fetchPermissions();
  }, []);

  // Group permissions by module
  const permissionsByModule = permissions.reduce((acc: { [key: string]: any[] }, curr) => {
    if (!acc[curr.module]) {
      acc[curr.module] = [];
    }
    acc[curr.module].push(curr);
    return acc;
  }, {});

  // Actions
  const handleOpenAddModal = () => {
    addForm.reset({ code: '', name: '', description: '', permissionIds: [] });
    setIsAddModalOpen(true);
  };

  const handleCreateRole = async (data: CreateRoleFormData) => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success('Security role registered successfully!');
        setIsAddModalOpen(false);
        fetchRoles();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to create role');
      }
    } catch (error) {
      toast.error('Network gateway error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditModal = async (role: any) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/roles/${role.id}`);
      const result = await response.json();
      if (response.ok && result.success) {
        const roleData = result.data.role;
        setSelectedRole(roleData);
        editForm.reset({
          name: roleData.name,
          description: roleData.description || '',
          isActive: roleData.isActive,
          permissionIds: roleData.permissionIds
        });
        setIsEditModalOpen(true);
      } else {
        toast.error(result.message || 'Failed to fetch role details');
      }
    } catch (error) {
      toast.error('Failed to fetch role details from server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateRole = async (data: UpdateRoleFormData) => {
    if (!selectedRole) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/roles/${selectedRole.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success('Security role permissions updated!');
        setIsEditModalOpen(false);
        fetchRoles();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to update role');
      }
    } catch (error) {
      toast.error('Network gateway failure.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDeleteModal = (role: any) => {
    setSelectedRole(role);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteRole = async () => {
    if (!selectedRole) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/roles/${selectedRole.id}`, {
        method: 'DELETE'
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success(result.message || 'Role deleted successfully');
        setIsDeleteModalOpen(false);
        fetchRoles();
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Failed to delete role');
      }
    } catch (error) {
      toast.error('Network gateway failure.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // DataTable Columns Configuration
  const columns: ColumnConfig[] = [
    { 
      header: 'Role Code', 
      accessor: 'code', 
      cell: (row) => (
        <span className="font-mono font-bold text-slate-800 text-xs px-2 py-0.5 bg-slate-100 border border-slate-200 rounded">
          {row.code}
        </span>
      )
    },
    { header: 'Role Name', accessor: 'name', sortable: true },
    { header: 'Description', accessor: 'description' },
    { 
      header: 'Permissions Mapped', 
      accessor: 'permissionsCount',
      cell: (row) => (
        <span className="font-bold text-slate-700 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded text-[11px]">
          {row.permissionsCount} Permissions
        </span>
      )
    },
    { 
      header: 'Assigned Employees', 
      accessor: 'usersCount',
      cell: (row) => (
        <span className="font-bold text-slate-750 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
          {row.usersCount} active accounts
        </span>
      )
    },
    { 
      header: 'Status', 
      accessor: 'isActive',
      cell: (row) => row.isActive ? (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-success-50 text-success-700 border border-success-200 flex items-center gap-1 w-fit"><CheckCircle className="h-3 w-3" /> Active</span>
      ) : (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-400 border border-slate-200 flex items-center gap-1 w-fit"><Lock className="h-3 w-3" /> Inactive</span>
      )
    },
    {
      header: 'Actions',
      accessor: 'actions',
      cell: (row) => {
        const isCoreRole = ['SUPER_ADMIN', 'ADMIN', 'CHEMIST', 'REVIEWER', 'APPROVER'].includes(row.code);
        return (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleOpenEditModal(row)}
              className="p-1 hover:bg-brand-50 rounded text-brand-650 hover:text-brand-700 transition-colors"
              title="Edit Permissions"
            >
              <Edit className="h-4 w-4" />
            </button>
            {!isCoreRole && (
              <button
                onClick={() => handleOpenDeleteModal(row)}
                className="p-1 hover:bg-danger-50 rounded text-danger-500 hover:text-danger-700 transition-colors"
                title="Delete Role"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-800 tracking-tight">Roles & Permissions</h1>
          <p className="text-xs font-semibold text-slate-400">Configure access rights, module permission arrays, and user authorization gates.</p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-lg elevation-sm hover:elevation-md transition-all self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          <span>Add Custom Role</span>
        </button>
      </div>

      {/* Roster list */}
      <DataTable
        columns={columns}
        data={roles}
        isLoading={isLoading}
        totalRecords={roles.length}
        currentPage={1}
        limit={100} // Fetch all since roles are few
        searchPlaceholder="Filter roles by name..."
      />

      {/* =======================================================
          MODAL 1: ADD NEW SECURITY ROLE
          ======================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full elevation-lg overflow-hidden animate-fade-in my-8">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">Add New Security Role</span>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-750 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <form onSubmit={addForm.handleSubmit(handleCreateRole)} className="p-6 flex flex-col gap-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Role Code */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Role Code (System identifier) <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    {...addForm.register('code')}
                    placeholder="e.g. DRILLING_COORD"
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500 font-mono"
                  />
                  {addForm.formState.errors.code && <span className="text-[10px] text-danger-550 mt-0.5">{addForm.formState.errors.code.message}</span>}
                </div>

                {/* Role Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Role Display Name <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    {...addForm.register('name')}
                    placeholder="e.g. Drilling Coordinator"
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {addForm.formState.errors.name && <span className="text-[10px] text-danger-550 mt-0.5">{addForm.formState.errors.name.message}</span>}
                </div>

                {/* Description */}
                <div className="flex flex-col gap-1 col-span-2">
                  <label className="text-[10px] uppercase text-slate-405">Role Scope Description</label>
                  <textarea
                    {...addForm.register('description')}
                    placeholder="Provide details about what responsibilities are authorized under this role..."
                    rows={2}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Permissions Checkbox Matrix */}
              <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between pb-1">
                  <label className="text-[10px] uppercase text-slate-405">Map Permissions Array <span className="text-danger-500">*</span></label>
                  <span className="text-[9px] text-slate-400 font-bold">Select all capabilities assigned to this role</span>
                </div>
                
                <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-150 bg-slate-50/50">
                  {Object.keys(permissionsByModule).map(moduleName => (
                    <div key={moduleName} className="p-3.5 flex flex-col sm:flex-row gap-3">
                      <div className="w-full sm:w-1/4 shrink-0 font-display font-extrabold text-[10px] uppercase tracking-wider text-brand-700">
                        {moduleName} Module
                      </div>
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-slate-600 font-semibold">
                        {permissionsByModule[moduleName].map(p => (
                          <label key={p.id} className="flex items-start gap-2 cursor-pointer hover:text-slate-900 group">
                            <input
                              type="checkbox"
                              value={p.id}
                              {...addForm.register('permissionIds')}
                              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-3.5 w-3.5 mt-0.5 shrink-0"
                            />
                            <div>
                              <p className="font-bold text-slate-800 group-hover:text-brand-650">{p.name}</p>
                              <p className="text-[9px] text-slate-400 font-medium leading-tight">{p.description}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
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
                    <span>Register Security Role</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================
          MODAL 2: EDIT SECURITY ROLE
          ======================================================= */}
      {isEditModalOpen && selectedRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full elevation-lg overflow-hidden animate-fade-in my-8">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-slate-800">Edit Security Role — {selectedRole.code}</span>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-750 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <form onSubmit={editForm.handleSubmit(handleUpdateRole)} className="p-6 flex flex-col gap-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Role Code (ReadOnly) */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase text-slate-400">Role Code (System identifier)</span>
                  <span className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-100 font-mono text-slate-600 select-none">
                    {selectedRole.code}
                  </span>
                </div>

                {/* Role Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Role Display Name <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    {...editForm.register('name')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                  {editForm.formState.errors.name && <span className="text-[10px] text-danger-550 mt-0.5">{editForm.formState.errors.name.message}</span>}
                </div>

                {/* Description */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Role Scope Description</label>
                  <textarea
                    {...editForm.register('description')}
                    rows={2}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>

                {/* Active check */}
                <div className="flex flex-col gap-1 justify-center p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="checkbox"
                      {...editForm.register('isActive')}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-4 w-4"
                    />
                    <span>Role Active (Eligible for assignment)</span>
                  </label>
                </div>
              </div>

              {/* Permissions Checkbox Matrix */}
              <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between pb-1">
                  <label className="text-[10px] uppercase text-slate-405">Map Permissions Array <span className="text-danger-500">*</span></label>
                  <span className="text-[9px] text-slate-400 font-bold">Select all capabilities assigned to this role</span>
                </div>
                
                <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-150 bg-slate-50/50">
                  {Object.keys(permissionsByModule).map(moduleName => (
                    <div key={moduleName} className="p-3.5 flex flex-col sm:flex-row gap-3">
                      <div className="w-full sm:w-1/4 shrink-0 font-display font-extrabold text-[10px] uppercase tracking-wider text-brand-700">
                        {moduleName} Module
                      </div>
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-slate-600 font-semibold">
                        {permissionsByModule[moduleName].map(p => (
                          <label key={p.id} className="flex items-start gap-2 cursor-pointer hover:text-slate-900 group">
                            <input
                              type="checkbox"
                              value={p.id}
                              {...editForm.register('permissionIds')}
                              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-3.5 w-3.5 mt-0.5 shrink-0"
                            />
                            <div>
                              <p className="font-bold text-slate-800 group-hover:text-brand-650">{p.name}</p>
                              <p className="text-[9px] text-slate-400 font-medium leading-tight">{p.description}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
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
                    <span>Save Role Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================
          MODAL 3: DELETE CONFIRMATION
          ======================================================= */}
      {isDeleteModalOpen && selectedRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full elevation-lg overflow-hidden animate-fade-in">
            <div className="p-6 flex flex-col items-center text-center gap-4">
              <div className="h-12 w-12 rounded-full bg-danger-50 flex items-center justify-center text-danger-600 border border-danger-100">
                <ShieldAlert className="h-6 w-6 animate-pulse" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="font-display font-bold text-sm text-slate-800">Delete Security Role?</h3>
                <p className="text-xs text-slate-400 font-semibold max-w-[280px] leading-relaxed">
                  Are you absolutely sure you want to delete the role <span className="text-slate-850 font-bold">{selectedRole.name}</span>? This action is permanent and will remove access for all assigned accounts immediately.
                </p>
              </div>
              
              <div className="flex items-center gap-2.5 w-full mt-2 text-xs font-bold">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteRole}
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 bg-danger-600 hover:bg-danger-700 text-white rounded-lg flex items-center justify-center gap-1.5"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <span>Confirm Delete</span>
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
