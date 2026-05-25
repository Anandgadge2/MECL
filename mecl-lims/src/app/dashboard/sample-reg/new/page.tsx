// MECL LIMS — Sample Intake Registration Wizard Form Page
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as zod from 'zod';
import { 
  ArrowLeft, 
  Database, 
  FlaskConical, 
  Loader2, 
  Save, 
  Layers,
  MapPin,
  Clipboard,
  User,
  Plus
} from 'lucide-react';
import { toast } from 'react-toastify';
import Link from 'next/link';

// Zod validation scheme
const registrationFormSchema = zod.object({
  registrationType: zod.enum(['Routine', 'NonRoutine']),
  customerId: zod.string().optional().nullable(),
  customerNameManual: zod.string().optional().nullable(),
  sampleTypeId: zod.string().min(1, 'Please select a sample mineral type'),
  areaId: zod.string().min(1, 'Please select an exploration region'),
  projectId: zod.string().optional().nullable(),
  projectNameManual: zod.string().optional().nullable(),
  numberOfSamples: zod.number().int().min(1, 'Minimum 1 sample core is required'),
  dateOfReceipt: zod.string().min(1, 'Intake receipt date is required'),
  sampleConditionId: zod.string().min(1, 'Please select receiving sample condition'),
  remarks: zod.string().optional().nullable(),
  parameterIds: zod.array(zod.string()).min(1, 'Please select at least one parameter for assay testing')
});

type RegistrationFormData = zod.infer<typeof registrationFormSchema>;

export default function NewSampleRegistrationPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Lookups lookup data lists
  const [customers, setCustomers] = useState<any[]>([]);
  const [sampleTypes, setSampleTypes] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [conditions, setConditions] = useState<any[]>([]);
  const [parameters, setParameters] = useState<any[]>([]);

  // Form setup
  const form = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      registrationType: 'Routine',
      customerId: '',
      customerNameManual: '',
      sampleTypeId: '',
      areaId: '',
      projectId: '',
      projectNameManual: '',
      numberOfSamples: 1,
      dateOfReceipt: new Date().toISOString().slice(0, 10), // today
      sampleConditionId: '',
      remarks: '',
      parameterIds: []
    }
  });

  // Watch selected values for dynamic rendering
  const watchedSampleTypeId = form.watch('sampleTypeId');
  const watchedAreaId = form.watch('areaId');
  const watchedCustomerId = form.watch('customerId');
  const watchedProjectId = form.watch('projectId');

  // Load basic lookup lists on mount
  useEffect(() => {
    const loadLookups = async () => {
      try {
        const custRes = await fetch('/api/master/customers?all=true');
        const custData = await custRes.json();
        if (custData.success) setCustomers(custData.data);

        const stRes = await fetch('/api/master/sample-types?all=true');
        const stData = await stRes.json();
        if (stData.success) setSampleTypes(stData.data);

        const areaRes = await fetch('/api/master/areas?all=true');
        const areaData = await areaRes.json();
        if (areaData.success) setAreas(areaData.data);

        const condRes = await fetch('/api/master/conditions?all=true');
        const condData = await condRes.json();
        if (condData.success) setConditions(condData.data);
      } catch (error) {
        toast.error('Failed to load form lookup directories.');
      }
    };
    loadLookups();
  }, []);

  // Dynamically load projects when Area changes
  useEffect(() => {
    const loadProjects = async () => {
      if (!watchedAreaId) {
        setProjects([]);
        form.setValue('projectId', '');
        return;
      }
      try {
        const res = await fetch(`/api/master/projects?all=true&areaId=${watchedAreaId}`);
        const data = await res.json();
        if (data.success) {
          setProjects(data.data);
        }
      } catch (error) {
        console.error('Failed to load projects for area', error);
      }
    };
    loadProjects();
  }, [watchedAreaId, form]);

  // Dynamically load parameters when SampleType changes
  useEffect(() => {
    const loadParameters = async () => {
      if (!watchedSampleTypeId) {
        setParameters([]);
        form.setValue('parameterIds', []);
        return;
      }
      try {
        const res = await fetch(`/api/master/parameters?sampleTypeId=${watchedSampleTypeId}`);
        const data = await res.json();
        if (data.success) {
          setParameters(data.data);
          form.setValue('parameterIds', []); // Reset checks
        }
      } catch (error) {
        console.error('Failed to load parameters', error);
      }
    };
    loadParameters();
  }, [watchedSampleTypeId, form]);

  // Handle Form Submit
  const onSubmit = async (data: RegistrationFormData) => {
    setIsSubmitting(true);
    try {
      // Cast customer/project empty strings to null
      const formattedData = {
        ...data,
        customerId: data.customerId || null,
        customerNameManual: data.customerNameManual || null,
        projectId: data.projectId || null,
        projectNameManual: data.projectNameManual || null
      };

      const response = await fetch('/api/samples', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formattedData)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        toast.success(`Core samples batch ${result.data.registrationNumber} registered!`);
        router.push('/dashboard/sample-reg');
      } else {
        toast.error(result.errors?.[0]?.message || result.message || 'Intake registration failed');
      }
    } catch (error) {
      toast.error('Network gateway error during submission.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectAllParameters = () => {
    const allIds = parameters.map(p => p.id);
    form.setValue('parameterIds', allIds);
  };

  const deselectAllParameters = () => {
    form.setValue('parameterIds', []);
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-12">
      
      {/* Header and Back Button */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <Link
          href="/dashboard/sample-reg"
          className="p-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-800 tracking-tight">New Sample Registration</h1>
          <p className="text-xs font-semibold text-slate-400">Initialize a new batch exploration intake and compile unique sample barcode entries.</p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs font-semibold text-slate-700">
        
        {/* LEFT COLUMN: CORE INTENT DETAILS */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Card 1: Registration Details */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4 elevation-sm">
            <h3 className="font-display font-extrabold text-sm text-slate-800 flex items-center gap-2 pb-2 border-b border-slate-100">
              <Layers className="h-4.5 w-4.5 text-brand-650" /> 1. Intake Profile Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Registration Type */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase text-slate-405">Registration Type <span className="text-danger-500">*</span></label>
                <select
                  {...form.register('registrationType')}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                >
                  <option value="Routine">Routine Exploration</option>
                  <option value="NonRoutine">Non-Routine / Specialty</option>
                </select>
              </div>

              {/* Date of Receipt */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase text-slate-405">Date of Receipt <span className="text-danger-500">*</span></label>
                <input
                  type="date"
                  {...form.register('dateOfReceipt')}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                />
              </div>

              {/* Number of Samples */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase text-slate-405">Number of Samples <span className="text-danger-500">*</span></label>
                <input
                  type="number"
                  {...form.register('numberOfSamples', { valueAsNumber: true })}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500 font-bold"
                />
                {form.formState.errors.numberOfSamples && <span className="text-[10px] text-danger-550">{form.formState.errors.numberOfSamples.message}</span>}
              </div>
            </div>
          </div>

          {/* Card 2: Customer / Sponsor Identity */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4 elevation-sm">
            <h3 className="font-display font-extrabold text-sm text-slate-800 flex items-center gap-2 pb-2 border-b border-slate-100">
              <User className="h-4.5 w-4.5 text-brand-650" /> 2. Corporate Sponsor Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Select Customer */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase text-slate-405">Select Registered Customer</label>
                <select
                  {...form.register('customerId')}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500 font-semibold text-slate-700"
                >
                  <option value="">-- Select Registered Client (Or leave for manual entry) --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.customerCode})</option>
                  ))}
                </select>
              </div>

              {/* Manual Customer Name */}
              {!watchedCustomerId && (
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Customer Name (Manual Entry)</label>
                  <input
                    type="text"
                    {...form.register('customerNameManual')}
                    placeholder="Enter customer name if not in list..."
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Card 3: Sample physical details and Drilling Project */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4 elevation-sm">
            <h3 className="font-display font-extrabold text-sm text-slate-800 flex items-center gap-2 pb-2 border-b border-slate-100">
              <MapPin className="h-4.5 w-4.5 text-brand-650" /> 3. Sample Classification & drilling location
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Sample Type dropdown */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase text-slate-405">Mineral classification <span className="text-danger-500">*</span></label>
                <select
                  {...form.register('sampleTypeId')}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                >
                  <option value="">-- Select Mineral Type --</option>
                  {sampleTypes.map(st => (
                    <option key={st.id} value={st.id}>{st.name}</option>
                  ))}
                </select>
                {form.formState.errors.sampleTypeId && <span className="text-[10px] text-danger-550">{form.formState.errors.sampleTypeId.message}</span>}
              </div>

              {/* Receiving Condition */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase text-slate-405">Condition on Receipt <span className="text-danger-500">*</span></label>
                <select
                  {...form.register('sampleConditionId')}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                >
                  <option value="">-- Select Sample Condition --</option>
                  {conditions.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {form.formState.errors.sampleConditionId && <span className="text-[10px] text-danger-550">{form.formState.errors.sampleConditionId.message}</span>}
              </div>

              {/* Exploration Area */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase text-slate-405">Exploration Area / HQ Region <span className="text-danger-500">*</span></label>
                <select
                  {...form.register('areaId')}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                >
                  <option value="">-- Select Region --</option>
                  {areas.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
                {form.formState.errors.areaId && <span className="text-[10px] text-danger-550">{form.formState.errors.areaId.message}</span>}
              </div>

              {/* Exploration Project */}
              {watchedAreaId && (
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase text-slate-405">Drilling Project Block</label>
                  <select
                    {...form.register('projectId')}
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  >
                    <option value="">-- Select Drilling Project (or enter manually) --</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Manual Project name */}
              {watchedAreaId && !watchedProjectId && (
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-[10px] uppercase text-slate-405">Project Block Name (Manual Entry)</label>
                  <input
                    type="text"
                    {...form.register('projectNameManual')}
                    placeholder="Enter exploration block details manually..."
                    className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Remarks Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4 elevation-sm">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase text-slate-405 font-bold">Special Intake instructions / Remarks</label>
              <textarea
                {...form.register('remarks')}
                placeholder="Enter core logging detail remarks, urgent assay directives, SLA warnings..."
                rows={3}
                className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-400 focus:border-brand-500"
              />
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: TEST PARAMETERS SELECTION */}
        <div className="flex flex-col gap-6">
          
          {/* Card 4: Dynamic Parameter Selection */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4 elevation-sm min-h-[300px]">
            <h3 className="font-display font-extrabold text-sm text-slate-800 flex items-center gap-2 pb-2 border-b border-slate-100">
              <FlaskConical className="h-4.5 w-4.5 text-brand-655" /> 4. Assay test scope
            </h3>

            {!watchedSampleTypeId ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400 gap-1.5">
                <Clipboard className="h-8 w-8 stroke-1" />
                <span className="font-semibold text-xs">Mineral Type Unselected</span>
                <span className="text-[10px] leading-normal text-slate-350">Please choose a mineral classification on the left to load parameters checklist.</span>
              </div>
            ) : parameters.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <span className="font-semibold text-xs">No assay parameters configured</span>
                <span className="text-[10px] text-slate-350 mt-1">This mineral group has no standard parameter group definitions in the master directory.</span>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between bg-slate-50 p-2 rounded border border-slate-200">
                  <span className="text-[9px] text-slate-500 font-bold">Parameters scope ({parameters.length})</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={selectAllParameters} className="text-[9px] text-brand-650 hover:underline">Select All</button>
                    <span className="text-slate-300">|</span>
                    <button type="button" onClick={deselectAllParameters} className="text-[9px] text-brand-650 hover:underline">Clear</button>
                  </div>
                </div>

                <div className="flex flex-col gap-2 p-1 max-h-[320px] overflow-y-auto">
                  {parameters.map(p => (
                    <label key={p.id} className="flex items-start gap-2.5 p-2 bg-slate-50/50 hover:bg-slate-50 border border-slate-150 rounded-lg cursor-pointer hover:border-brand-200 transition-colors group">
                      <input
                        type="checkbox"
                        value={p.id}
                        {...form.register('parameterIds')}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-4 w-4 shrink-0 mt-0.5"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-slate-800 font-mono text-[11px] group-hover:text-brand-650">{p.code}</span>
                          {p.isNabl ? (
                            <span className="text-[8px] bg-success-50 text-success-700 border border-success-200 rounded px-1 font-bold">NABL</span>
                          ) : (
                            <span className="text-[8px] bg-slate-100 text-slate-400 border border-slate-200 rounded px-1">Non-NABL</span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium leading-tight mt-0.5">{p.name}</p>
                        <div className="flex gap-2 text-[9px] text-slate-405 font-bold mt-1">
                          <span>Unit: {p.unit || 'N/A'}</span>
                          <span>|</span>
                          <span>Method: {p.testMethod || 'N/A'}</span>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
                {form.formState.errors.parameterIds && (
                  <span className="text-[10px] text-danger-550 bg-danger-50 p-2 rounded border border-danger-200">{form.formState.errors.parameterIds.message}</span>
                )}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-2.5 elevation-sm">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold elevation-sm hover:elevation-md transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Registering Batch...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Register sample batch</span>
                </>
              )}
            </button>
            <Link
              href="/dashboard/sample-reg"
              className="w-full py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-lg font-bold text-center"
            >
              Cancel Intake
            </Link>
          </div>

        </div>

      </form>
    </div>
  );
}
