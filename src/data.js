export const INITIAL_SUPPLIERS = [
  { id: 'SUP-101', name: 'RheinMetall Alloy GmbH', category: 'Raw Metals & Extrusions', contact: 'Klaus Weber', email: 'k.weber@rheinmetall-alloy.de', leadTimeDays: 5, onTimeRate: 96.4, defectRate: 0.8, rating: 4.8, status: 'Preferred' },
  { id: 'SUP-102', name: 'PrecisionFasteners Corp', category: 'CNC Hardware & Fasteners', contact: 'Elena Rostova', email: 'erostova@precisionfast.com', leadTimeDays: 3, onTimeRate: 91.2, defectRate: 1.4, rating: 4.4, status: 'Active' },
  { id: 'SUP-103', name: 'Nordic Polymer & Resins', category: 'Industrial Polymers', contact: 'Soren Lindqvist', email: 'orders@nordicpoly.se', leadTimeDays: 7, onTimeRate: 84.5, defectRate: 3.1, rating: 3.7, status: 'Under Review' },
  { id: 'SUP-104', name: 'VoltDrive MicroSystems', category: 'PCBs & Servo Actuators', contact: 'Marcus Vance', email: 'mvance@voltdrive.io', leadTimeDays: 10, onTimeRate: 98.0, defectRate: 0.3, rating: 4.9, status: 'Preferred' }
];

export const INITIAL_PRODUCTS = [
  { sku: 'RM-AL-6061', name: '6061-T6 Aluminum Billet (100mm)', category: 'Raw Material', uom: 'Units', unitCost: 42.5, stockOnHand: 85, reorderPoint: 100, reorderQty: 150, supplierId: 'SUP-101', location: 'WH-A1-04' },
  { sku: 'HW-M8-SS316', name: 'M8 Hex Socket Cap Screw (SS316)', category: 'Fasteners', uom: 'Boxes (100ct)', unitCost: 18.0, stockOnHand: 42, reorderPoint: 50, reorderQty: 100, supplierId: 'SUP-102', location: 'WH-B2-11' },
  { sku: 'PL-ABS-BLK', name: 'High-Impact ABS Pellet Resin (25kg)', category: 'Polymers', uom: 'Bags', unitCost: 68.0, stockOnHand: 190, reorderPoint: 80, reorderQty: 120, supplierId: 'SUP-103', location: 'WH-C1-02' },
  { sku: 'EL-SRV-400W', name: '400W Brushless Servo Motor Assembly', category: 'Sub-Assembly', uom: 'Units', unitCost: 185.0, stockOnHand: 18, reorderPoint: 25, reorderQty: 40, supplierId: 'SUP-104', location: 'WH-D4-01' },
  { sku: 'EL-PCB-CTRL', name: 'Main Motion Controller PCB v3.2', category: 'Electronics', uom: 'Units', unitCost: 94.0, stockOnHand: 64, reorderPoint: 40, reorderQty: 60, supplierId: 'SUP-104', location: 'WH-D4-08' },
  { sku: 'RM-ST-304', name: '304 Stainless Sheet (2mm x 1250mm)', category: 'Raw Material', uom: 'Sheets', unitCost: 112.0, stockOnHand: 28, reorderPoint: 30, reorderQty: 50, supplierId: 'SUP-101', location: 'WH-A2-01' }
];

export const INITIAL_POS = [
  { id: 'PO-2026-0891', supplierId: 'SUP-101', orderDate: '2026-11-28', expectedDate: '2026-12-03', status: 'Issued', createdBy: 'A. Malandu', items: [{ sku: 'RM-AL-6061', qtyOrdered: 150, qtyReceived: 0, unitPrice: 42.5 }] },
  { id: 'PO-2026-0892', supplierId: 'SUP-104', orderDate: '2026-11-25', expectedDate: '2026-12-05', status: 'Partially Received', createdBy: 'A. Malandu', items: [{ sku: 'EL-SRV-400W', qtyOrdered: 40, qtyReceived: 25, unitPrice: 185.0 }, { sku: 'EL-PCB-CTRL', qtyOrdered: 30, qtyReceived: 30, unitPrice: 94.0 }] },
  { id: 'PO-2026-0888', supplierId: 'SUP-103', orderDate: '2026-11-15', expectedDate: '2026-11-22', status: 'Completed', createdBy: 'S. Jenkins', items: [{ sku: 'PL-ABS-BLK', qtyOrdered: 120, qtyReceived: 120, unitPrice: 68.0 }] }
];

export const INITIAL_MOVEMENTS = [
  { id: 'MOV-9041', timestamp: '2026-12-06 14:22', sku: 'EL-SRV-400W', type: 'GRN_RECEIPT', qtyChange: 25, reference: 'GRN-402 (PO-2026-0892)', user: 'Warehouse Dock 2', notes: 'QA Passed: 25/25 units verified' },
  { id: 'MOV-9040', timestamp: '2026-12-06 11:05', sku: 'RM-AL-6061', type: 'PROD_ISSUE', qtyChange: -35, reference: 'WO-7712 (CNC Line B)', user: 'M. Kovacs', notes: 'Issued to chassis milling batch' },
  { id: 'MOV-9039', timestamp: '2026-12-05 16:40', sku: 'HW-M8-SS316', type: 'PROD_ISSUE', qtyChange: -18, reference: 'WO-7709 (Assembly)', user: 'L. Chen', notes: 'Sub-assembly fastening kit' },
  { id: 'MOV-9038', timestamp: '2026-12-04 09:15', sku: 'PL-ABS-BLK', type: 'CYCLE_ADJUST', qtyChange: -2, reference: 'CC-2026-Q4', user: 'A. Malandu', notes: 'Damaged packaging write-off' }
];

export const MONTHLY_SPEND_DATA = [
  { month: 'Jul', spend: 68000, budget: 75000 },
  { month: 'Aug', spend: 74500, budget: 75000 },
  { month: 'Sep', spend: 82000, budget: 80000 },
  { month: 'Oct', spend: 71200, budget: 80000 },
  { month: 'Nov', spend: 88400, budget: 85000 },
  { month: 'Dec', spend: 62300, budget: 85000 }
];