// MECL LIMS — Database Seed Script
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is missing.');
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Start seeding LIMS database...');

  // 1. CLEAR EXISTING DATA (To ensure clean seed run)
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "user_roles" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "role_permissions" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "permissions" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "roles" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "users" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "customers" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "sample_types" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "parameters" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "parameter_groups" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "parameter_group_items" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "test_methods" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "areas" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "projects" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "sample_conditions" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "units_of_measurement" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "report_disclaimer_templates" CASCADE;`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "system_settings" CASCADE;`);

  console.log('🧹 Cleaned existing tables.');

  // 2. SEED SYSTEM ROLES
  const roles = [
    { code: 'SUPER_ADMIN', name: 'Super Admin', description: 'Full system authorization with global settings' },
    { code: 'ADMIN', name: 'Administrator', description: 'Manage users, assign jobs, and manage master directories' },
    { code: 'SRO', name: 'Sample Registration Officer', description: 'Bulk sample intake, USC generation, and QR labeling' },
    { code: 'CHEMIST', name: 'Chemist / Analyst', description: 'Perform laboratory assays, input results, and upload excel workbooks' },
    { code: 'REVIEWER', name: 'Reviewing Authority', description: 'Verify chemistry worksheets and check compliance before approval' },
    { code: 'APPROVER', name: 'Approving Authority', description: 'Final report approval, digitally sign, and sync with SAP ERP' },
    { code: 'INVENTORY_MGR', name: 'Inventory Manager', description: 'Track store chemicals, calibration times, and low stock alarms' },
    { code: 'MANAGEMENT', name: 'Management', description: 'Read-only dashboard trends, chemist workloads, and TAT progress' },
    { code: 'SAP_USER', name: 'SAP Integration User', description: 'ERP sync logs, integration parameters, and retry failures' },
    { code: 'AUDITOR', name: 'Auditor', description: 'Read-only access to audit logs, user list, and reports' }
  ];

  const seededRoles: { [key: string]: any } = {};
  for (const r of roles) {
    seededRoles[r.code] = await prisma.role.create({ data: r });
  }
  console.log(`🔑 Seeded ${roles.length} roles.`);

  // 3. SEED GRANULAR PERMISSIONS
  const permissions = [
    // Auth & Users
    { code: 'USER.CREATE', module: 'AUTH', name: 'Create Users', description: 'Add new employees' },
    { code: 'USER.READ', module: 'AUTH', name: 'View Users', description: 'Read employee roster' },
    { code: 'USER.UPDATE', module: 'AUTH', name: 'Update Users', description: 'Edit employee details' },
    { code: 'USER.DELETE', module: 'AUTH', name: 'Delete Users', description: 'Soft delete users' },
    { code: 'USER.ACTIVATE', module: 'AUTH', name: 'Toggle User Access', description: 'Lock/unlock/activate users' },
    { code: 'ROLE.ASSIGN', module: 'AUTH', name: 'Assign Roles', description: 'Assign roles and permissions' },

    // Master Directory
    { code: 'MASTER.READ', module: 'MASTER', name: 'Read Master Data', description: 'View drop menus and directories' },
    { code: 'MASTER.MANAGE', module: 'MASTER', name: 'Manage Master Data', description: 'Create, update, delete master records' },

    // Sample Registration
    { code: 'SAMPLE.REGISTER', module: 'SAMPLE', name: 'Register Samples', description: 'Register routine and non-routine batches' },
    { code: 'SAMPLE.READ', module: 'SAMPLE', name: 'View Samples', description: 'Browse registered sample batches' },
    { code: 'SAMPLE.CANCEL', module: 'SAMPLE', name: 'Cancel Samples', description: 'Cancel samples before final approval' },

    // QR Labeling
    { code: 'QR.GENERATE', module: 'QR', name: 'Generate QRs', description: 'Create QR records for unique sample codes' },
    { code: 'QR.PRINT', module: 'QR', name: 'Print QRs', description: 'Generate and print PDF A4 sticker grids' },
    { code: 'QR.SCAN', module: 'QR', name: 'Scan QRs', description: 'Scan QR to resolve sample statuses' },

    // Job Allotment
    { code: 'JOB.ALLOT', module: 'JOB', name: 'Allot Jobs', description: 'Assign samples/parameters to chemists' },
    { code: 'JOB.READ', module: 'JOB', name: 'View Jobs', description: 'View assigned or global allotment boards' },
    { code: 'JOB.REVERT', module: 'JOB', name: 'Revert/Reassign Jobs', description: 'Reassign or cancel allotments' },

    // Results Entry
    { code: 'RESULT.CREATE', module: 'RESULT', name: 'Enter Results', description: 'Input test parameters' },
    { code: 'RESULT.IMPORT', module: 'RESULT', name: 'Import Excel Sheets', description: 'Upload bulk assay sheets' },
    { code: 'RESULT.SUBMIT', module: 'RESULT', name: 'Submit for Review', description: 'Submit workbooks to reviewing authorities' },

    // Review Process
    { code: 'REVIEW.EXECUTE', module: 'REVIEW', name: 'Review Results', description: 'Review, comment, return, or forward to approver' },
    
    // Approval Process
    { code: 'APPROVAL.EXECUTE', module: 'APPROVAL', name: 'Approve Results', description: 'Approve, return, or revert final chemistry values' },

    // Reports Generation
    { code: 'REPORT.GENERATE', module: 'REPORT', name: 'Generate Reports', description: 'Compile and generate PDF/Excel Test Reports' },
    { code: 'REPORT.DOWNLOAD', module: 'REPORT', name: 'Download Reports', description: 'Download generated PDF files' },

    // Inventory Store
    { code: 'INVENTORY.MANAGE', module: 'INVENTORY', name: 'Manage Inventory', description: 'CRUD items, adjust stock, supplier logs' },
    
    // Equipment & Calibration
    { code: 'EQUIPMENT.MANAGE', module: 'EQUIP', name: 'Manage Equipment', description: 'Tool inventories, Calibration records' },

    // Quality Control
    { code: 'QC.MANAGE', module: 'QC', name: 'Manage Quality Control', description: 'Schedule retests, replicates, blind testing' },

    // Dashboard & Support
    { code: 'DASHBOARD.VIEW', module: 'DASHBOARD', name: 'View Dashboards', description: 'View workload analysis charts' },
    { code: 'SUPPORT.MANAGE', module: 'SUPPORT', name: 'Support Tickets', description: 'Create support tickets, add comments' },
    { code: 'CHANGE.MANAGE', module: 'CHANGE', name: 'Change Requests', description: 'File and approve change requests' },
    { code: 'DOCUMENT.MANAGE', module: 'DOC', name: 'Document Library', description: 'Upload SOPs and templates' },
    { code: 'AUDIT.VIEW', module: 'AUDIT', name: 'View Audit Logs', description: 'Track user operations' },
    { code: 'SETTINGS.MANAGE', module: 'SETTINGS', name: 'System Settings', description: 'SMTP parameters and global keys' }
  ];

  const seededPermissions: { [key: string]: any } = {};
  for (const p of permissions) {
    seededPermissions[p.code] = await prisma.permission.create({ data: p });
  }
  console.log(`🔐 Seeded ${permissions.length} permissions.`);

  // 4. MAP ROLE PERMISSIONS
  // SUPER_ADMIN gets everything
  for (const key in seededPermissions) {
    await prisma.rolePermission.create({
      data: {
        roleId: seededRoles['SUPER_ADMIN'].id,
        permissionId: seededPermissions[key].id
      }
    });
  }

  // ADMIN permissions
  const adminPerms = [
    'USER.CREATE', 'USER.READ', 'USER.UPDATE', 'USER.ACTIVATE', 'ROLE.ASSIGN',
    'MASTER.READ', 'MASTER.MANAGE', 'SAMPLE.READ', 'QR.SCAN',
    'JOB.ALLOT', 'JOB.READ', 'JOB.REVERT', 'REPORT.DOWNLOAD',
    'DASHBOARD.VIEW', 'SUPPORT.MANAGE', 'CHANGE.MANAGE', 'DOCUMENT.MANAGE', 'AUDIT.VIEW'
  ];
  for (const code of adminPerms) {
    await prisma.rolePermission.create({
      data: {
        roleId: seededRoles['ADMIN'].id,
        permissionId: seededPermissions[code].id
      }
    });
  }

  // SRO permissions
  const sroPerms = [
    'MASTER.READ', 'SAMPLE.REGISTER', 'SAMPLE.READ', 'SAMPLE.CANCEL',
    'QR.GENERATE', 'QR.PRINT', 'QR.SCAN', 'SUPPORT.MANAGE', 'DOCUMENT.MANAGE'
  ];
  for (const code of sroPerms) {
    await prisma.rolePermission.create({
      data: {
        roleId: seededRoles['SRO'].id,
        permissionId: seededPermissions[code].id
      }
    });
  }

  // CHEMIST permissions
  const chemistPerms = [
    'MASTER.READ', 'JOB.READ', 'RESULT.CREATE', 'RESULT.IMPORT', 'RESULT.SUBMIT',
    'SUPPORT.MANAGE', 'DOCUMENT.MANAGE', 'DASHBOARD.VIEW'
  ];
  for (const code of chemistPerms) {
    await prisma.rolePermission.create({
      data: {
        roleId: seededRoles['CHEMIST'].id,
        permissionId: seededPermissions[code].id
      }
    });
  }

  // REVIEWER permissions
  const reviewerPerms = [
    'MASTER.READ', 'JOB.READ', 'REVIEW.EXECUTE', 'SUPPORT.MANAGE', 'DOCUMENT.MANAGE', 'DASHBOARD.VIEW'
  ];
  for (const code of reviewerPerms) {
    await prisma.rolePermission.create({
      data: {
        roleId: seededRoles['REVIEWER'].id,
        permissionId: seededPermissions[code].id
      }
    });
  }

  // APPROVER permissions
  const approverPerms = [
    'MASTER.READ', 'JOB.READ', 'APPROVAL.EXECUTE', 'REPORT.GENERATE', 'REPORT.DOWNLOAD',
    'SUPPORT.MANAGE', 'DOCUMENT.MANAGE', 'DASHBOARD.VIEW'
  ];
  for (const code of approverPerms) {
    await prisma.rolePermission.create({
      data: {
        roleId: seededRoles['APPROVER'].id,
        permissionId: seededPermissions[code].id
      }
    });
  }

  // INVENTORY MANAGER permissions
  const invPerms = [
    'MASTER.READ', 'INVENTORY.MANAGE', 'EQUIPMENT.MANAGE', 'SUPPORT.MANAGE', 'DOCUMENT.MANAGE', 'DASHBOARD.VIEW'
  ];
  for (const code of invPerms) {
    await prisma.rolePermission.create({
      data: {
        roleId: seededRoles['INVENTORY_MGR'].id,
        permissionId: seededPermissions[code].id
      }
    });
  }

  console.log('🤝 Role-Permission bindings mapped.');

  // 5. SEED USERS & ROLES
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('MECL@lims2026', salt);

  const users = [
    { employeeCode: 'EMP001', username: 'superadmin', email: 'superadmin@mecl.gov.in', firstName: 'Chief LIMS', lastName: 'Admin', designation: 'General Manager (IT)', department: 'Information Technology', role: 'SUPER_ADMIN' },
    { employeeCode: 'EMP002', username: 'admin', email: 'admin@mecl.gov.in', firstName: 'LIMS', lastName: 'Administrator', designation: 'Senior Manager (Lab)', department: 'Laboratory Administration', role: 'ADMIN' },
    { employeeCode: 'EMP003', username: 'sro', email: 'sro@mecl.gov.in', firstName: 'Sanjay', lastName: 'Rao', designation: 'Sample Intake Officer', department: 'Sample Registration', role: 'SRO' },
    { employeeCode: 'EMP004', username: 'chemist', email: 'chemist@mecl.gov.in', firstName: 'Dr. Anjali', lastName: 'Sharma', designation: 'Senior Analyst (ICP/AAS)', department: 'Chemical Assaying Division', role: 'CHEMIST' },
    { employeeCode: 'EMP005', username: 'reviewer', email: 'reviewer@mecl.gov.in', firstName: 'Ramanujan', lastName: 'Das', designation: 'Chief Chemist', department: 'Assay Review Division', role: 'REVIEWER' },
    { employeeCode: 'EMP006', username: 'approver', email: 'approver@mecl.gov.in', firstName: 'Dr. Mukund', lastName: 'Jha', designation: 'Head of Quality Assurance', department: 'Management Board', role: 'APPROVER' },
    { employeeCode: 'EMP007', username: 'inventory', email: 'inventory@mecl.gov.in', firstName: 'Naresh', lastName: 'Verma', designation: 'Store Officer', department: 'Inventory & CRM Stores', role: 'INVENTORY_MGR' },
    { employeeCode: 'EMP008', username: 'auditor', email: 'auditor@mecl.gov.in', firstName: 'Satyajit', lastName: 'Ray', designation: 'Independent Lead Auditor', department: 'External Audit Services', role: 'AUDITOR' }
  ];

  for (const u of users) {
    const user = await prisma.user.create({
      data: {
        employeeCode: u.employeeCode,
        username: u.username,
        email: u.email,
        passwordHash: passwordHash,
        firstName: u.firstName,
        lastName: u.lastName,
        designation: u.designation,
        department: u.department,
        isActive: true
      }
    });

    await prisma.userRole.create({
      data: {
        userId: user.id,
        roleId: seededRoles[u.role].id
      }
    });
  }
  console.log(`👤 Seeded ${users.length} administrative and workflow employees.`);

  // 6. SEED REGIONS & EXPLORATION PROJECTS
  const areas = [
    { code: 'CR', name: 'Central Region (Nagpur HQ)' },
    { code: 'WR', name: 'Western Region (Jaipur HQ)' }
  ];
  const seededAreas: { [key: string]: any } = {};
  for (const a of areas) {
    seededAreas[a.code] = await prisma.area.create({ data: a });
  }

  const projects = [
    { areaId: seededAreas['CR'].id, code: 'IR-01', name: 'Gariadin Iron Ore Block', description: 'Core sampling project for low-grade hematite' },
    { areaId: seededAreas['CR'].id, code: 'BX-02', name: 'Mainpat Bauxite Drilling', description: 'Grade determination block for industrial refractory' },
    { areaId: seededAreas['WR'].id, code: 'CL-03', name: 'Barmer Lignite Coal Project', description: 'Lignite depth-grade thermal coal characterization' }
  ];
  for (const p of projects) {
    await prisma.project.create({ data: p });
  }
  console.log('📍 Seeded Areas and Drilling Projects.');

  // 7. SEED SAMPLE CONDITIONS
  const conditions = [
    { name: 'Intact Drill Core', description: 'Core segments arranged neatly in heavy wooden sample boxes' },
    { name: 'Pulverized Powder (-200 mesh)', description: 'Prepared lab-ready powder sealed inside moisture-proof packets' },
    { name: 'Coarse Drilled Chips', description: 'Crushed rock chunks stored in canvas sample sacks' },
    { name: 'Petrography Specimen Block', description: 'Uncrushed rock hand specimens for slide cutting' }
  ];
  for (const c of conditions) {
    await prisma.sampleCondition.create({ data: c });
  }

  // 8. SEED UNITS OF MEASUREMENT
  const units = [
    { code: 'PCT', name: 'Weight Percentage', symbol: 'wt%' },
    { code: 'PPM', name: 'Parts per Million', symbol: 'ppm' },
    { code: 'PPB', name: 'Parts per Billion', symbol: 'ppb' },
    { code: 'GT', name: 'Grams per Tonne', symbol: 'g/t' },
    { code: 'KCAL', name: 'Kilo-Calories per Kilogram', symbol: 'kcal/kg' }
  ];
  const seededUnits: { [key: string]: any } = {};
  for (const u of units) {
    seededUnits[u.code] = await prisma.unitOfMeasurement.create({ data: u });
  }

  // 9. SEED TEST METHODS
  const methods = [
    { code: 'IS-1917', name: 'IS:1917 (Iron Ore Assaying)', standardReference: 'IS:1917 Part 1 to 14 - Assaying of Iron ore parameters by gravimetric & volumetric modes' },
    { code: 'IS-3067', name: 'IS:3067 (Bauxite Assaying)', standardReference: 'IS:3067 Chemical assay guidelines of gibbsite-bauxite core parameters' },
    { code: 'MECL-XRD-01', name: 'MECL SOP-XRD-01', standardReference: 'Quantitative XRD mineral identification & phase determination standard SOP' },
    { code: 'MECL-PET-02', name: 'MECL SOP-PET-02', standardReference: 'Thin-section slide petrographic study under polarizing mineral microscopes' }
  ];
  const seededMethods: { [key: string]: any } = {};
  for (const m of methods) {
    seededMethods[m.code] = await prisma.testMethod.create({ data: m });
  }
  console.log('🧪 Seeded lab units, conditions, and standard test methods.');

  // 10. SEED SAMPLE TYPES
  const sampleTypes = [
    { code: 'IRON_ORE', name: 'Iron Ore Core', description: 'Core samples containing hematite, magnetite, or goethite ores' },
    { code: 'BAUXITE', name: 'Gibbsitic Bauxite', description: 'Drill core/pit samples containing alumina ores' },
    { code: 'COAL', name: 'Thermal Lignite Coal', description: 'Solid fossil fuel samples for proximate and calorific values' },
    { code: 'PETROLOGY', name: 'Polished Thin Rock Block', description: 'Hard rock specimen blocks for mineral phase structure studies' }
  ];
  const seededSampleTypes: { [key: string]: any } = {};
  for (const s of sampleTypes) {
    seededSampleTypes[s.code] = await prisma.sampleType.create({ data: s });
  }

  // 11. SEED TEST PARAMETERS
  const parameters = [
    // Iron Ore Parameters
    { code: 'Fe', name: 'Total Iron (as Fe)', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-1917'].id, isNabl: true, defaultDetectionLimit: '0.01', resultType: 'Numeric', displayOrder: 1 },
    { code: 'Al2O3_FE', name: 'Alumina (Al2O3) in Iron Ore', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-1917'].id, isNabl: true, defaultDetectionLimit: '0.05', resultType: 'Numeric', displayOrder: 2 },
    { code: 'SiO2_FE', name: 'Silica (SiO2) in Iron Ore', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-1917'].id, isNabl: true, defaultDetectionLimit: '0.05', resultType: 'Numeric', displayOrder: 3 },
    { code: 'LOI_FE', name: 'Loss on Ignition (LOI) in Iron Ore', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-1917'].id, isNabl: false, defaultDetectionLimit: '0.01', resultType: 'Numeric', displayOrder: 4 },

    // Bauxite Parameters
    { code: 'Al2O3_BX', name: 'Available Alumina (Al2O3)', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-3067'].id, isNabl: true, defaultDetectionLimit: '0.1', resultType: 'Numeric', displayOrder: 1 },
    { code: 'SiO2_BX', name: 'Reactive Silica (SiO2)', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-3067'].id, isNabl: true, defaultDetectionLimit: '0.1', resultType: 'Numeric', displayOrder: 2 },
    { code: 'Fe2O3_BX', name: 'Ferric Oxide (Fe2O3) in Bauxite', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-3067'].id, isNabl: false, defaultDetectionLimit: '0.05', resultType: 'Numeric', displayOrder: 3 },
    { code: 'TiO2_BX', name: 'Titania (TiO2) in Bauxite', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-3067'].id, isNabl: false, defaultDetectionLimit: '0.01', resultType: 'Numeric', displayOrder: 4 },

    // Coal Parameters
    { code: 'Moisture', name: 'Inherent Moisture', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-1917'].id, isNabl: true, defaultDetectionLimit: '0.01', resultType: 'Numeric', displayOrder: 1 },
    { code: 'Ash', name: 'Ash Yield', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['IS-1917'].id, isNabl: true, defaultDetectionLimit: '0.01', resultType: 'Numeric', displayOrder: 2 },
    { code: 'GCV', name: 'Gross Calorific Value (GCV)', unitOfMeasurementId: seededUnits['KCAL'].id, testMethodId: seededMethods['IS-1917'].id, isNabl: true, defaultDetectionLimit: '1', resultType: 'Numeric', displayOrder: 3 },

    // Petrology parameters
    { code: 'Quartz_P', name: 'Quartz Content', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['MECL-PET-02'].id, isNabl: false, defaultDetectionLimit: '0.1', resultType: 'Numeric', displayOrder: 1 },
    { code: 'Feldspar_P', name: 'Feldspar Content', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['MECL-PET-02'].id, isNabl: false, defaultDetectionLimit: '0.1', resultType: 'Numeric', displayOrder: 2 },
    { code: 'Carbonates_P', name: 'Total Carbonates', unitOfMeasurementId: seededUnits['PCT'].id, testMethodId: seededMethods['MECL-PET-02'].id, isNabl: false, defaultDetectionLimit: '0.1', resultType: 'Numeric', displayOrder: 3 },
    { code: 'MicroTexture', name: 'Micro-structural Mineral Texture', unitOfMeasurementId: seededUnits['PPM'].id, testMethodId: seededMethods['MECL-PET-02'].id, isNabl: false, defaultDetectionLimit: '-', resultType: 'Text', displayOrder: 4 }
  ];

  const seededParams: { [key: string]: any } = {};
  for (const p of parameters) {
    seededParams[p.code] = await prisma.parameter.create({ data: p });
  }

  // 12. MAP PARAMETER GROUPS
  // Create Parameter Groups for Sample Types
  const ironOreGroup = await prisma.parameterGroup.create({
    data: {
      sampleTypeId: seededSampleTypes['IRON_ORE'].id,
      name: 'Iron Ore Core Chemistry Package',
      description: 'Standard suite of chemical values required to catalog hematite/magnetite iron exploration cores'
    }
  });
  const ironParams = ['Fe', 'Al2O3_FE', 'SiO2_FE', 'LOI_FE'];
  for (let idx = 0; idx < ironParams.length; idx++) {
    await prisma.parameterGroupItem.create({
      data: {
        parameterGroupId: ironOreGroup.id,
        parameterId: seededParams[ironParams[idx]].id,
        displayOrder: idx + 1
      }
    });
  }

  const bauxiteGroup = await prisma.parameterGroup.create({
    data: {
      sampleTypeId: seededSampleTypes['BAUXITE'].id,
      name: 'Bauxite Assaying Package',
      description: 'Suite of Alumina, Reactive Silica, and associated elements for Gibbsite ores'
    }
  });
  const bxParams = ['Al2O3_BX', 'SiO2_BX', 'Fe2O3_BX', 'TiO2_BX'];
  for (let idx = 0; idx < bxParams.length; idx++) {
    await prisma.parameterGroupItem.create({
      data: {
        parameterGroupId: bauxiteGroup.id,
        parameterId: seededParams[bxParams[idx]].id,
        displayOrder: idx + 1
      }
    });
  }

  const coalGroup = await prisma.parameterGroup.create({
    data: {
      sampleTypeId: seededSampleTypes['COAL'].id,
      name: 'Coal Proximate Analysis & GCV',
      description: 'Proximate analysis package including Moisture, Ash, and GCV thermal value'
    }
  });
  const coalParams = ['Moisture', 'Ash', 'GCV'];
  for (let idx = 0; idx < coalParams.length; idx++) {
    await prisma.parameterGroupItem.create({
      data: {
        parameterGroupId: coalGroup.id,
        parameterId: seededParams[coalParams[idx]].id,
        displayOrder: idx + 1
      }
    });
  }

  console.log('📦 Created parameter groups and mapped parameter lists.');

  // 13. SEED REPORT DISCLAIMERS
  await prisma.reportDisclaimerTemplate.create({
    data: {
      name: 'Official MECL Lab Disclaimer (NABL Standard)',
      content: '1. The results relate only to the items tested and as received.\n2. Total parameter values verified represent the sample as provided. MECL holds no liability for core representativeness.\n3. This test report shall not be reproduced except in full, without prior written permission from the laboratory.\n4. Parameters marked with * are outside our accredited NABL scope.\n5. The remaining core/pulverized powder samples will be stored at laboratory archives for 180 days only from date of report issue.',
      isDefault: true,
      isActive: true
    }
  });

  // 14. SEED SYSTEM SETTINGS
  const settings = [
    { settingKey: 'SmtpHost', settingValue: 'smtp.mailtrap.io', settingType: 'String', description: 'Internal mailer SMTP host server address' },
    { settingKey: 'SmtpPort', settingValue: '2525', settingType: 'Number', description: 'Mailer SMTP server transmission port' },
    { settingKey: 'SmtpUser', settingValue: 'mecl_lims_smtp_user', settingType: 'String', description: 'SMTP username' },
    { settingKey: 'LowStockAlertPercent', settingValue: '15.0', settingType: 'Number', description: 'Inventory stock alarm percent' },
    { settingKey: 'TicketSlaBreachWarningHours', settingValue: '4', settingType: 'Number', description: 'Time window before ticket SLA breach to raise visual alert' },
    { settingKey: 'ReportNablLogoConfig', settingValue: '{"enable": true, "showCertNo": true}', settingType: 'JSON', description: 'Display and certification settings for NABL visual header' }
  ];
  for (const s of settings) {
    await prisma.systemSetting.create({ data: s });
  }

  console.log('⚙️ Seeded system parameters and lab report disclaimers.');

  console.log('✅ MECL LIMS database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed with error:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
