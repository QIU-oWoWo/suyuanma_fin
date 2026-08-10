import {
  Material, Supplier, PurchaseOrder, SegmentBatch, TraceCode, PrintTask,
  DeliveryNote, ActivationEvent, VerificationEvent, InspectionRecord,
  SubsidyRecord, SegmentApplication, InboundBatch, WorkOrder, SystemConfig,
  SpecialCaseReport, ConfigChangeLog,
  TraceCodeStatus, AllocationMethod, PrintMethod, PrintTaskStatus,
  VerifyResult, ScanRole, InspectionType, AnomalyStatus, VerifiedStatus,
  CheckerRole, ActivationStatus, SpecialType, AuditStatus, SubsidyReason,
  ReprintSource, SegmentApplyStatus, LabelStatus, DNScanStatus,
  PlatformRole, WorkOrderStatus,
} from '../types';

/* ===== Helper: generate trace codes ===== */
function generateTraceCodes(
  materialCode: string, supplierCode: string, batchId: string,
  startSeq: number, count: number, status: TraceCodeStatus,
  generatedAt: string
): TraceCode[] {
  const codes: TraceCode[] = [];
  const sCode = supplierCode.padEnd(6, '0').substring(0, 6);
  const baseTime = new Date(generatedAt).getTime();
  const needsPrint = [TraceCodeStatus.PRINTED, TraceCodeStatus.ACTIVATED, TraceCodeStatus.VERIFIED].includes(status);
  const needsActivate = [TraceCodeStatus.ACTIVATED, TraceCodeStatus.VERIFIED].includes(status);
  for (let i = 0; i < count; i++) {
    const seq = (startSeq + i).toString(16).toUpperCase().padStart(9, '0');
    const offset = i * 60000; // 每个码间隔 1 分钟，模拟真实生成顺序
    codes.push({
      traceCode: `${materialCode}.${sCode}.${seq}`,
      materialCode,
      supplierCode,
      segmentBatchId: batchId,
      status,
      currentDeliveryNote: needsActivate ? `DN-2026-0015${String(i % 9 + 1)}` : null,
      currentDealerCode: needsActivate ? `DEALER-00${String(i % 5 + 1)}` : null,
      currentCity: needsActivate ? ['杭州', '上海', '南京', '苏州', '宁波'][i % 5] : null,
      generatedAt: new Date(baseTime + offset).toISOString(),
      printedAt: needsPrint ? new Date(baseTime + offset + 3600000).toISOString() : null,
      activatedAt: needsActivate ? new Date(baseTime + offset + 7200000).toISOString() : null,
    });
  }
  return codes;
}

/* ===== System Config ===== */
export const mockSystemConfig: SystemConfig = {
  crossSellDistanceKm: 50,
  maxPrintPerTask: 1000,
  subsidyRateAlertPercent: 10,
  labelTemplateVersion: 'v2.1.0',
  dataRetentionPeriod: '3y',
  archiveSchedule: '0 2 1 * *',
};

/* ===== Suppliers (5) ===== */
export const mockSuppliers: Supplier[] = [
  { supplierCode: '000001', supplierName: '深圳XX电子有限公司', factoryCode: 'FAC-SZ-01', contactPerson: '张三', phone: '138****1234', status: 'active' },
  { supplierCode: '000002', supplierName: '东莞YY科技有限公司', factoryCode: 'FAC-DG-01', contactPerson: '李四', phone: '139****2345', status: 'active' },
  { supplierCode: '000003', supplierName: '常州ZZ电气有限公司', factoryCode: 'FAC-CZ-01', contactPerson: '王五', phone: '137****3456', status: 'active' },
  { supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', factoryCode: 'FAC-WX-01', contactPerson: '赵六', phone: '136****4567', status: 'active' },
  { supplierCode: '000005', supplierName: '宁波BB光电有限公司', factoryCode: 'FAC-NB-01', contactPerson: '钱七', phone: '135****5678', status: 'active' },
];

/* ===== Materials (20, 5 categories) ===== */
export const mockMaterials: Material[] = [
  // 充电器 (4) — category G005
  { materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', category: '充电器', supplierCode: '000001', supplierName: '深圳XX电子有限公司', unitPrice: 85, status: 'active' },
  { materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', category: '充电器', supplierCode: '000001', supplierName: '深圳XX电子有限公司', unitPrice: 95, status: 'active' },
  { materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', category: '充电器', supplierCode: '000002', supplierName: '东莞YY科技有限公司', unitPrice: 110, status: 'active' },
  { materialCode: '32110-G005-0103', materialName: '雅迪电动车充电器48V12Ah', category: '充电器', supplierCode: '000002', supplierName: '东莞YY科技有限公司', unitPrice: 65, status: 'active' },
  // 电池 (4) — category G006
  { materialCode: '32110-G006-0100', materialName: '雅迪电动车电池60V20Ah铅酸', category: '电池', supplierCode: '000001', supplierName: '深圳XX电子有限公司', unitPrice: 450, status: 'active' },
  { materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', category: '电池', supplierCode: '000002', supplierName: '东莞YY科技有限公司', unitPrice: 520, status: 'active' },
  { materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', category: '电池', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', unitPrice: 1200, status: 'active' },
  { materialCode: '32110-G006-0103', materialName: '雅迪电动车锂电池60V26Ah', category: '电池', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', unitPrice: 1500, status: 'active' },
  // 控制器 (4) — category G007
  { materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', category: '控制器', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', unitPrice: 180, status: 'active' },
  { materialCode: '32110-G007-0101', materialName: '雅迪电动车控制器72V正弦波', category: '控制器', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', unitPrice: 220, status: 'active' },
  { materialCode: '32110-G007-0102', materialName: '雅迪电动车控制器48V方波', category: '控制器', supplierCode: '000001', supplierName: '深圳XX电子有限公司', unitPrice: 150, status: 'active' },
  { materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', category: '控制器', supplierCode: '000002', supplierName: '东莞YY科技有限公司', unitPrice: 260, status: 'active' },
  // 灯具 (4) — category G008
  { materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', category: '灯具', supplierCode: '000005', supplierName: '宁波BB光电有限公司', unitPrice: 75, status: 'active' },
  { materialCode: '32110-G008-0101', materialName: '雅迪电动车LED尾灯总成', category: '灯具', supplierCode: '000005', supplierName: '宁波BB光电有限公司', unitPrice: 45, status: 'active' },
  { materialCode: '32110-G008-0102', materialName: '雅迪电动车转向灯组', category: '灯具', supplierCode: '000005', supplierName: '宁波BB光电有限公司', unitPrice: 35, status: 'active' },
  { materialCode: '32110-G008-0103', materialName: '雅迪电动车日行灯模组', category: '灯具', supplierCode: '000005', supplierName: '宁波BB光电有限公司', unitPrice: 55, status: 'active' },
  // 轮胎 (4) — category G009
  { materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', category: '轮胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', unitPrice: 80, status: 'active' },
  { materialCode: '32110-G009-0101', materialName: '雅迪电动车轮胎90/90-12真空胎', category: '轮胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', unitPrice: 95, status: 'active' },
  { materialCode: '32110-G009-0102', materialName: '雅迪电动车轮胎3.50-10真空胎', category: '轮胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', unitPrice: 85, status: 'active' },
  { materialCode: '32110-G009-0103', materialName: '雅迪电动车内胎3.00-10', category: '轮胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', unitPrice: 25, status: 'active' },
];

/* ===== Purchase Orders (10, now with multi-material items) ===== */
function makePO(no: string, supplierCode: string, supplierName: string, alloc: AllocationMethod, status: 'APPROVED'|'COMPLETED', date: string, matItems: [string, string, number, boolean, number][]): PurchaseOrder {
  const items = matItems.map(([mc, mn, qty, needs, gen]) => {
    const mat = mockMaterials.find(m => m.materialCode === mc);
    return { materialCode: mc, materialName: mn, quantity: qty, needsTraceCode: needs, generatedCodeCount: gen, category: mat?.category, unitPrice: mat?.unitPrice } as import('../types').POItem;
  });
  const traceQty = items.filter(i => i.needsTraceCode).reduce((s, i) => s + i.quantity, 0);
  const traceItems = items.filter(i => i.needsTraceCode).length;
  return { purchaseOrderNo: no, supplierCode, supplierName, items, allocationMethod: alloc, status, createdAt: date, totalQuantity: items.reduce((s,i)=>s+i.quantity,0), traceableQuantity: traceQty, traceableItemCount: traceItems };
}

export const mockPurchaseOrders: PurchaseOrder[] = [
  // PO-089: 充电器+电池，都需要溯源码
  makePO('PO-2026-089', '000001', '深圳XX电子有限公司', AllocationMethod.UNALLOCATED, 'APPROVED', '2026-08-01T08:00:00Z', [
    ['32110-G005-0100', '雅迪电动车充电器48V20Ah', 200, true, 0],
    ['32110-G006-0100', '雅迪电动车电池60V20Ah铅酸', 150, true, 0],
  ]),
  // PO-088: 控制器+轮胎，只有控制器需要溯源码
  makePO('PO-2026-088', '000001', '深圳XX电子有限公司', AllocationMethod.UNALLOCATED, 'APPROVED', '2026-08-01T09:00:00Z', [
    ['32110-G007-0102', '雅迪电动车控制器48V方波', 180, true, 0],
    ['32110-G009-0100', '雅迪电动车轮胎3.00-10真空胎', 300, false, 0],
  ]),
  // PO-087: 电池+充电器（东莞），都需要溯源码，已随PO同步
  makePO('PO-2026-087', '000002', '东莞YY科技有限公司', AllocationMethod.SYNC_WITH_PO, 'APPROVED', '2026-07-31T10:00:00Z', [
    ['32110-G006-0101', '雅迪电动车电池72V20Ah铅酸', 150, true, 150],
    ['32110-G005-0102', '雅迪电动车充电器72V20Ah', 100, true, 100],
  ]),
  // PO-086: 控制器+灯具+轮胎，控制器需要溯源码，灯具和轮胎不需要
  makePO('PO-2026-086', '000003', '常州ZZ电气有限公司', AllocationMethod.SYNC_WITH_PO, 'APPROVED', '2026-07-31T14:00:00Z', [
    ['32110-G007-0100', '雅迪电动车控制器48V/60V通用', 120, true, 120],
    ['32110-G008-0100', '雅迪电动车LED前大灯总成', 200, false, 0],
    ['32110-G009-0102', '雅迪电动车轮胎3.50-10真空胎', 100, false, 0],
  ]),
  // PO-085: 控制器（常州），需要溯源码，已自行打印快递
  makePO('PO-2026-085', '000003', '常州ZZ电气有限公司', AllocationMethod.SELF_PRINT_SHIP, 'APPROVED', '2026-07-30T09:00:00Z', [
    ['32110-G007-0101', '雅迪电动车控制器72V正弦波', 80, true, 80],
  ]),
  // PO-084: 充电器+电池（东莞），都需要溯源码，码段已全部用完（需申请）
  makePO('PO-2026-084', '000002', '东莞YY科技有限公司', AllocationMethod.SYNC_WITH_PO, 'APPROVED', '2026-07-30T11:00:00Z', [
    ['32110-G005-0103', '雅迪电动车充电器48V12Ah', 60, true, 60],
    ['32110-G006-0101', '雅迪电动车电池72V20Ah铅酸', 90, true, 90],
  ]),
  // PO-083: 灯具+电池（宁波），灯具不需要溯源码，锂电池需要
  makePO('PO-2026-083', '000005', '宁波BB光电有限公司', AllocationMethod.WAREHOUSE_INSPECTION, 'APPROVED', '2026-07-29T08:00:00Z', [
    ['32110-G008-0101', '雅迪电动车LED尾灯总成', 300, false, 0],
    ['32110-G008-0102', '雅迪电动车转向灯组', 200, false, 0],
    ['32110-G006-0102', '雅迪电动车锂电池48V24Ah', 60, true, 60],
  ]),
  // PO-082: 轮胎（无锡），需要溯源码，已完成
  makePO('PO-2026-082', '000004', '无锡AA橡塑有限公司', AllocationMethod.SYNC_WITH_PO, 'COMPLETED', '2026-07-28T13:00:00Z', [
    ['32110-G009-0100', '雅迪电动车轮胎3.00-10真空胎', 300, true, 300],
  ]),
  // PO-081: 锂电池+控制器（常州），都需要溯源码，已自行打印
  makePO('PO-2026-081', '000003', '常州ZZ电气有限公司', AllocationMethod.SELF_PRINT_SHIP, 'COMPLETED', '2026-07-27T10:00:00Z', [
    ['32110-G006-0102', '雅迪电动车锂电池48V24Ah', 60, true, 60],
    ['32110-G007-0100', '雅迪电动车控制器48V/60V通用', 40, true, 40],
  ]),
  // PO-080: 控制器（东莞），需要溯源码
  makePO('PO-2026-080', '000002', '东莞YY科技有限公司', AllocationMethod.WAREHOUSE_INSPECTION, 'APPROVED', '2026-07-26T15:00:00Z', [
    ['32110-G007-0103', '雅迪电动车控制器60V智能', 90, true, 90],
  ]),
  // === v2.2 新增：为待打印清单补充数据 ===
  // PO-090: 充电器（深圳），基地自行打印，部分已打印
  makePO('PO-2026-090', '000001', '深圳XX电子有限公司', AllocationMethod.SELF_PRINT_SHIP, 'APPROVED', '2026-08-03T08:00:00Z', [
    ['32110-G005-0100', '雅迪电动车充电器48V20Ah', 300, true, 300],
    ['32110-G005-0101', '雅迪电动车充电器60V20Ah', 150, true, 150],
  ]),
  // PO-091: 轮胎（无锡），基地自行打印，尚未开始
  makePO('PO-2026-091', '000004', '无锡AA橡塑有限公司', AllocationMethod.SELF_PRINT_SHIP, 'APPROVED', '2026-08-03T10:00:00Z', [
    ['32110-G009-0101', '雅迪电动车轮胎90/90-12真空胎', 200, true, 200],
  ]),
  // PO-092: 控制器（东莞），随PO同步，全新未打
  makePO('PO-2026-092', '000002', '东莞YY科技有限公司', AllocationMethod.SYNC_WITH_PO, 'APPROVED', '2026-08-04T09:00:00Z', [
    ['32110-G007-0103', '雅迪电动车控制器60V智能', 120, true, 120],
  ]),
  // PO-093: 充电器+电池（东莞），随PO同步，部分已打
  makePO('PO-2026-093', '000002', '东莞YY科技有限公司', AllocationMethod.SYNC_WITH_PO, 'APPROVED', '2026-08-04T14:00:00Z', [
    ['32110-G005-0102', '雅迪电动车充电器72V20Ah', 80, true, 80],
    ['32110-G006-0101', '雅迪电动车电池72V20Ah铅酸', 60, true, 60],
  ]),
  // PO-094: 锂电池（常州），随PO同步，部分已打
  makePO('PO-2026-094', '000003', '常州ZZ电气有限公司', AllocationMethod.SYNC_WITH_PO, 'APPROVED', '2026-08-02T11:00:00Z', [
    ['32110-G006-0102', '雅迪电动车锂电池48V24Ah', 100, true, 100],
  ]),
  // PO-095: 控制器+灯具（宁波），随PO同步，控制器需要码但不够
  makePO('PO-2026-095', '000005', '宁波BB光电有限公司', AllocationMethod.SYNC_WITH_PO, 'APPROVED', '2026-08-04T08:00:00Z', [
    ['32110-G007-0100', '雅迪电动车控制器48V/60V通用', 60, true, 60],
    ['32110-G008-0100', '雅迪电动车LED前大灯总成', 150, false, 0],
  ]),
];

/* ===== Segment Batches (13) ===== */
export const mockSegmentBatches: SegmentBatch[] = [
  { batchId: 'SEG-20260731-001', purchaseOrderNo: 'PO-2026-087', materialCode: '32110-G006-0101', supplierCode: '000002', startCode: '32110-G006-0101.000002.000000001', endCode: '32110-G006-0101.000002.000000096', totalCount: 150, usedCount: 70, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'PARTIAL_USED', generatedAt: '2026-07-31T10:00:00Z' },
  { batchId: 'SEG-20260731-003', purchaseOrderNo: 'PO-2026-087', materialCode: '32110-G005-0102', supplierCode: '000002', startCode: '32110-G005-0102.000002.000000001', endCode: '32110-G005-0102.000002.000000064', totalCount: 100, usedCount: 0, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'UNUSED', generatedAt: '2026-07-31T10:00:00Z' },
  { batchId: 'SEG-20260731-002', purchaseOrderNo: 'PO-2026-086', materialCode: '32110-G007-0100', supplierCode: '000003', startCode: '32110-G007-0100.000003.000000001', endCode: '32110-G007-0100.000003.000000078', totalCount: 120, usedCount: 0, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'UNUSED', generatedAt: '2026-07-31T14:00:00Z' },
  { batchId: 'SEG-20260730-001', purchaseOrderNo: 'PO-2026-085', materialCode: '32110-G007-0101', supplierCode: '000003', startCode: '32110-G007-0101.000003.000000001', endCode: '32110-G007-0101.000003.000000050', totalCount: 80, usedCount: 80, allocationMethod: AllocationMethod.SELF_PRINT_SHIP, status: 'FULLY_USED', generatedAt: '2026-07-30T09:00:00Z' },
  { batchId: 'SEG-20260730-002', purchaseOrderNo: 'PO-2026-084', materialCode: '32110-G005-0103', supplierCode: '000002', startCode: '32110-G005-0103.000002.000000001', endCode: '32110-G005-0103.000002.000000064', totalCount: 100, usedCount: 60, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'PARTIAL_USED', generatedAt: '2026-07-30T11:00:00Z' },
  { batchId: 'SEG-20260729-001', purchaseOrderNo: 'PO-2026-083', materialCode: '32110-G008-0100', supplierCode: '000005', startCode: '32110-G008-0100.000005.000000001', endCode: '32110-G008-0100.000005.0000000C8', totalCount: 200, usedCount: 0, allocationMethod: AllocationMethod.WAREHOUSE_INSPECTION, status: 'UNUSED', generatedAt: '2026-07-29T08:00:00Z' },
  // PO-084 also has BAT-00002 batch（已全部用完）
  { batchId: 'SEG-20260730-003', purchaseOrderNo: 'PO-2026-084', materialCode: '32110-G006-0101', supplierCode: '000002', startCode: '32110-G006-0101.000002.000000001', endCode: '32110-G006-0101.000002.00000005A', totalCount: 90, usedCount: 90, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'FULLY_USED', generatedAt: '2026-07-30T11:00:00Z' },
  { batchId: 'SEG-20260728-001', purchaseOrderNo: 'PO-2026-082', materialCode: '32110-G009-0100', supplierCode: '000004', startCode: '32110-G009-0100.000004.000000001', endCode: '32110-G009-0100.000004.00000012C', totalCount: 300, usedCount: 300, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'FULLY_USED', generatedAt: '2026-07-28T13:00:00Z' },
  { batchId: 'SEG-20260727-001', purchaseOrderNo: 'PO-2026-081', materialCode: '32110-G006-0102', supplierCode: '000003', startCode: '32110-G006-0102.000003.000000001', endCode: '32110-G006-0102.000003.00000003C', totalCount: 60, usedCount: 60, allocationMethod: AllocationMethod.SELF_PRINT_SHIP, status: 'FULLY_USED', generatedAt: '2026-07-27T10:00:00Z' },
  { batchId: 'SEG-20260726-001', purchaseOrderNo: 'PO-2026-080', materialCode: '32110-G007-0103', supplierCode: '000002', startCode: '32110-G007-0103.000002.000000001', endCode: '32110-G007-0103.000002.00000005A', totalCount: 90, usedCount: 0, allocationMethod: AllocationMethod.WAREHOUSE_INSPECTION, status: 'UNUSED', generatedAt: '2026-07-26T15:00:00Z' },
  // Extra batches for already-printed/activated codes
  { batchId: 'SEG-20260725-001', purchaseOrderNo: 'PO-2026-082', materialCode: '32110-G009-0100', supplierCode: '000004', startCode: '32110-G009-0100.000004.00000012D', endCode: '32110-G009-0100.000004.00000015E', totalCount: 50, usedCount: 50, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'FULLY_USED', generatedAt: '2026-07-25T10:00:00Z' },
  { batchId: 'SEG-20260725-002', purchaseOrderNo: 'PO-2026-084', materialCode: '32110-G005-0103', supplierCode: '000002', startCode: '32110-G005-0103.000002.000000065', endCode: '32110-G005-0103.000002.000000096', totalCount: 50, usedCount: 50, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'FULLY_USED', generatedAt: '2026-07-25T11:00:00Z' },
  { batchId: 'SEG-20260724-001', purchaseOrderNo: 'PO-2026-087', materialCode: '32110-G006-0101', supplierCode: '000002', startCode: '32110-G006-0101.000002.000000097', endCode: '32110-G006-0101.000002.0000000B4', totalCount: 30, usedCount: 30, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'FULLY_USED', generatedAt: '2026-07-24T09:00:00Z' },
  { batchId: 'SEG-20260723-001', purchaseOrderNo: 'PO-2026-083', materialCode: '32110-G008-0100', supplierCode: '000005', startCode: '32110-G008-0100.000005.0000000C9', endCode: '32110-G008-0100.000005.0000000FA', totalCount: 50, usedCount: 0, allocationMethod: AllocationMethod.WAREHOUSE_INSPECTION, status: 'UNUSED', generatedAt: '2026-07-23T08:00:00Z' },
  { batchId: 'SEG-20260722-001', purchaseOrderNo: 'PO-2026-080', materialCode: '32110-G007-0103', supplierCode: '000002', startCode: '32110-G007-0103.000002.00000005B', endCode: '32110-G007-0103.000002.00000008C', totalCount: 50, usedCount: 30, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'PARTIAL_USED', generatedAt: '2026-07-22T14:00:00Z' },
  // === v2.2 新增批次 ===
  // PO-090: 基地自行打印，充电器48V20Ah 300个（已打120）+ 充电器60V20Ah 150个（已打50）
  { batchId: 'SEG-20260803-001', purchaseOrderNo: 'PO-2026-090', materialCode: '32110-G005-0100', supplierCode: '000001', startCode: '32110-G005-0100.000001.00000012D', endCode: '32110-G005-0100.000001.000000258', totalCount: 300, usedCount: 120, allocationMethod: AllocationMethod.SELF_PRINT_SHIP, status: 'PARTIAL_USED', generatedAt: '2026-08-03T08:00:00Z' },
  { batchId: 'SEG-20260803-002', purchaseOrderNo: 'PO-2026-090', materialCode: '32110-G005-0101', supplierCode: '000001', startCode: '32110-G005-0101.000001.000000001', endCode: '32110-G005-0101.000001.000000096', totalCount: 150, usedCount: 50, allocationMethod: AllocationMethod.SELF_PRINT_SHIP, status: 'PARTIAL_USED', generatedAt: '2026-08-03T08:00:00Z' },
  // PO-091: 基地自行打印，轮胎 200个（全新未打）
  { batchId: 'SEG-20260803-003', purchaseOrderNo: 'PO-2026-091', materialCode: '32110-G009-0101', supplierCode: '000004', startCode: '32110-G009-0101.000004.000000001', endCode: '32110-G009-0101.000004.0000000C8', totalCount: 200, usedCount: 0, allocationMethod: AllocationMethod.SELF_PRINT_SHIP, status: 'UNUSED', generatedAt: '2026-08-03T10:00:00Z' },
  // PO-092: 随PO同步，控制器 120个（全新未打）
  { batchId: 'SEG-20260804-001', purchaseOrderNo: 'PO-2026-092', materialCode: '32110-G007-0103', supplierCode: '000002', startCode: '32110-G007-0103.000002.00000008D', endCode: '32110-G007-0103.000002.000000104', totalCount: 120, usedCount: 0, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'UNUSED', generatedAt: '2026-08-04T09:00:00Z' },
  // PO-093: 随PO同步，充电器72V 80个（已打30）+ 电池72V 60个（全新未打）
  { batchId: 'SEG-20260804-002', purchaseOrderNo: 'PO-2026-093', materialCode: '32110-G005-0102', supplierCode: '000002', startCode: '32110-G005-0102.000002.0000000C9', endCode: '32110-G005-0102.000002.000000118', totalCount: 80, usedCount: 0, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'UNUSED', generatedAt: '2026-08-04T14:00:00Z' },
  { batchId: 'SEG-20260804-003', purchaseOrderNo: 'PO-2026-093', materialCode: '32110-G006-0101', supplierCode: '000002', startCode: '32110-G006-0101.000002.0000000B5', endCode: '32110-G006-0101.000002.0000000F0', totalCount: 60, usedCount: 0, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'UNUSED', generatedAt: '2026-08-04T14:00:00Z' },
  // PO-094: 随PO同步，锂电池 100个（已打45）
  { batchId: 'SEG-20260802-002', purchaseOrderNo: 'PO-2026-094', materialCode: '32110-G006-0102', supplierCode: '000003', startCode: '32110-G006-0102.000003.00000003D', endCode: '32110-G006-0102.000003.0000000A0', totalCount: 100, usedCount: 45, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'PARTIAL_USED', generatedAt: '2026-08-02T11:00:00Z' },
  // PO-095: 随PO同步，控制器 60个（已打15）
  { batchId: 'SEG-20260804-004', purchaseOrderNo: 'PO-2026-095', materialCode: '32110-G007-0100', supplierCode: '000005', startCode: '32110-G007-0100.000005.000000001', endCode: '32110-G007-0100.000005.00000003C', totalCount: 60, usedCount: 15, allocationMethod: AllocationMethod.SYNC_WITH_PO, status: 'PARTIAL_USED', generatedAt: '2026-08-04T08:00:00Z' },
];

/* ===== Trace Codes (500, distributed across statuses) ===== */
function buildAllTraceCodes(): TraceCode[] {
  const all: TraceCode[] = [];

  // Batch 3: PO-2026-087 - 70 PRINTED + 80 GENERATED
  const b3Printed = generateTraceCodes('32110-G006-0101', '000002', 'SEG-20260731-001', 1, 70, TraceCodeStatus.PRINTED, '2026-07-31T10:00:00Z');
  b3Printed.forEach(c => { c.printedAt = '2026-08-01T10:30:00Z'; });
  all.push(...b3Printed);
  all.push(...generateTraceCodes('32110-G006-0101', '000002', 'SEG-20260731-001', 71, 80, TraceCodeStatus.GENERATED, '2026-07-31T10:00:00Z'));

  // Batch 4: PO-2026-086 - 120 GENERATED
  all.push(...generateTraceCodes('32110-G007-0100', '000003', 'SEG-20260731-002', 1, 120, TraceCodeStatus.GENERATED, '2026-07-31T14:00:00Z'));

  // Batch 5: PO-2026-085 - 80 PRINTED (all used)
  const b5Printed = generateTraceCodes('32110-G007-0101', '000003', 'SEG-20260730-001', 1, 80, TraceCodeStatus.PRINTED, '2026-07-30T09:00:00Z');
  b5Printed.forEach(c => { c.printedAt = '2026-07-30T15:00:00Z'; });
  all.push(...b5Printed);

  // Batch 6: PO-2026-084 - 50 ACTIVATED (printed then activated) + 50 GENERATED
  const b6Activated = generateTraceCodes('32110-G005-0102', '000002', 'SEG-20260730-002', 1, 50, TraceCodeStatus.ACTIVATED, '2026-07-30T11:00:00Z');
  b6Activated.forEach(c => {
    c.printedAt = '2026-07-31T09:00:00Z';
    c.activatedAt = '2026-08-02T14:00:00Z';
    c.currentDeliveryNote = 'DN-2026-00156';
    c.currentDealerCode = 'DLR-SH-005';
    c.currentCity = '上海市';
  });
  all.push(...b6Activated);
  all.push(...generateTraceCodes('32110-G005-0102', '000002', 'SEG-20260730-002', 51, 50, TraceCodeStatus.GENERATED, '2026-07-30T11:00:00Z'));

  // Batch 7: PO-2026-083 - 200 GENERATED
  all.push(...generateTraceCodes('32110-G008-0100', '000005', 'SEG-20260729-001', 1, 200, TraceCodeStatus.GENERATED, '2026-07-29T08:00:00Z'));

  // Batch 8: PO-2026-082 - 300 ACTIVATED (fully processed)
  const b8Activated = generateTraceCodes('32110-G009-0100', '000004', 'SEG-20260728-001', 1, 300, TraceCodeStatus.ACTIVATED, '2026-07-28T13:00:00Z');
  b8Activated.forEach(c => {
    c.printedAt = '2026-07-29T08:00:00Z';
    c.activatedAt = '2026-07-30T10:00:00Z';
    c.currentDeliveryNote = 'DN-2026-00154';
    c.currentDealerCode = 'DLR-NJ-003';
    c.currentCity = '南京市';
  });
  all.push(...b8Activated);

  // Batch 9: PO-2026-081 - 60 PRINTED
  const b9Printed = generateTraceCodes('32110-G006-0102', '000003', 'SEG-20260727-001', 1, 60, TraceCodeStatus.PRINTED, '2026-07-27T10:00:00Z');
  b9Printed.forEach(c => { c.printedAt = '2026-07-28T13:00:00Z'; });
  all.push(...b9Printed);

  // Batch 10: PO-2026-080 - 90 GENERATED
  all.push(...generateTraceCodes('32110-G007-0103', '000002', 'SEG-20260726-001', 1, 90, TraceCodeStatus.GENERATED, '2026-07-26T15:00:00Z'));

  // Batch 11: Extra activated codes (various cities for inspection diversity)
  const b11Activated = generateTraceCodes('32110-G009-0100', '000004', 'SEG-20260725-001', 301, 50, TraceCodeStatus.ACTIVATED, '2026-07-25T10:00:00Z');
  const cities = ['北京市', '上海市', '广州市', '深圳市', '杭州市', '成都市', '武汉市', '南京市', '重庆市', '西安市'];
  b11Activated.forEach((c, i) => {
    c.printedAt = '2026-07-26T08:00:00Z';
    c.activatedAt = '2026-07-27T10:00:00Z';
    c.currentDeliveryNote = `DN-2026-0015${i % 5}`;
    c.currentDealerCode = `DLR-${cities[i % 10].substring(0, 2)}-00${(i % 5) + 1}`;
    c.currentCity = cities[i % 10];
  });
  all.push(...b11Activated);

  // Batch 12: Extra printed codes
  const b12Printed = generateTraceCodes('32110-G005-0102', '000002', 'SEG-20260725-002', 101, 50, TraceCodeStatus.PRINTED, '2026-07-25T11:00:00Z');
  b12Printed.forEach(c => { c.printedAt = '2026-07-26T14:00:00Z'; });
  all.push(...b12Printed);

  // Batch 13-15: More mixed
  all.push(...generateTraceCodes('32110-G006-0101', '000002', 'SEG-20260724-001', 151, 30, TraceCodeStatus.PRINTED, '2026-07-24T09:00:00Z').map(c => { c.printedAt = '2026-07-25T10:00:00Z'; return c; }));
  all.push(...generateTraceCodes('32110-G008-0100', '000005', 'SEG-20260723-001', 201, 50, TraceCodeStatus.GENERATED, '2026-07-23T08:00:00Z'));
  const b15 = generateTraceCodes('32110-G007-0103', '000002', 'SEG-20260722-001', 91, 50, TraceCodeStatus.PRINTED, '2026-07-22T14:00:00Z');
  b15.forEach((c, i) => {
    if (i < 30) {
      c.status = TraceCodeStatus.ACTIVATED;
      c.printedAt = '2026-07-23T10:00:00Z';
      c.activatedAt = '2026-07-25T14:00:00Z';
      c.currentDeliveryNote = 'DN-2026-00123';
      c.currentDealerCode = 'DLR-SH-005';
      c.currentCity = '上海市';
    } else {
      c.printedAt = '2026-07-23T10:00:00Z';
    }
  });
  all.push(...b15);

  return all;
}

export const mockTraceCodes: TraceCode[] = buildAllTraceCodes();

/* ===== Print Tasks (20) ===== */
export const mockPrintTasks: PrintTask[] = [
  { taskId: 'PT-20260801-001', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-085', materialCode: '32110-G007-0101', materialName: '雅迪电动车控制器72V正弦波', quantity: 80, startCode: '32110-G007-0101.000003.000000001', endCode: '32110-G007-0101.000003.000000050', printNode: 'PRINT-SZ-FAC01', operator: '李四', operatorRole: PlatformRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-30T15:00:00Z' },
  { taskId: 'PT-20260801-002', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-087', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', quantity: 70, startCode: '32110-G006-0101.000002.000000001', endCode: '32110-G006-0101.000002.000000046', printNode: 'PRINT-DG-FAC01', operator: '李四', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-01T10:30:00Z' },
  { taskId: 'PT-20260731-001', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-084', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 50, startCode: '32110-G005-0102.000002.000000001', endCode: '32110-G005-0102.000002.000000032', printNode: 'PRINT-DG-FAC01', operator: '李四', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-31T09:00:00Z' },
  { taskId: 'PT-20260730-001', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-082', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', quantity: 300, startCode: '32110-G009-0100.000004.000000001', endCode: '32110-G009-0100.000004.00000012C', printNode: 'PRINT-WX-FAC01', operator: '王五', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-29T08:00:00Z' },
  { taskId: 'PT-20260729-001', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-081', materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', quantity: 60, startCode: '32110-G006-0102.000003.000000001', endCode: '32110-G006-0102.000003.00000003C', printNode: 'PRINT-CZ-FAC01', operator: '赵六', operatorRole: PlatformRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-28T13:00:00Z' },
  // More print tasks for history
  { taskId: 'PT-20260728-001', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', quantity: 20, startCode: '32110-G005-0100.000001.000000001', endCode: '32110-G005-0100.000001.000000014', printNode: 'PRINT-SZ-FAC01', operator: '赵六', operatorRole: PlatformRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-28T10:00:00Z' },
  { taskId: 'PT-20260727-001', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-082', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', quantity: 50, startCode: '32110-G009-0100.000004.00000012D', endCode: '32110-G009-0100.000004.00000015E', printNode: 'PRINT-WX-FAC01', operator: '王五', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-27T08:00:00Z' },
  { taskId: 'PT-20260726-001', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G008-0101', materialName: '雅迪电动车LED尾灯总成', quantity: 30, startCode: '32110-G008-0101.000005.000000001', endCode: '32110-G008-0101.000005.00000001E', printNode: 'PRINT-NB-FAC01', operator: '钱七', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-26T14:00:00Z' },
  { taskId: 'PT-20260725-001', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 50, startCode: '32110-G005-0102.000002.000000065', endCode: '32110-G005-0102.000002.000000096', printNode: 'PRINT-SZ-FAC01', operator: '赵六', operatorRole: PlatformRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-25T16:00:00Z' },
  { taskId: 'PT-20260724-001', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-087', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', quantity: 30, startCode: '32110-G006-0101.000002.000000097', endCode: '32110-G006-0101.000002.0000000B4', printNode: 'PRINT-DG-FAC01', operator: '李四', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-24T11:00:00Z' },
  // Subsidy print tasks
  { taskId: 'PT-20260802-001', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', quantity: 5, startCode: '32110-G005-0100.000001.0000000C9', endCode: '32110-G005-0100.000001.0000000CD', printNode: 'PRINT-SZ-FAC01', operator: '王五', operatorRole: PlatformRole.WAREHOUSE, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-02T09:10:00Z' },
  { taskId: 'PT-20260802-002', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G006-0100', materialName: '雅迪电动车电池60V20Ah铅酸', quantity: 3, startCode: '32110-G006-0100.000001.000000097', endCode: '32110-G006-0100.000001.000000099', printNode: 'PRINT-SZ-FAC01', operator: '王五', operatorRole: PlatformRole.WAREHOUSE, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-02T11:00:00Z' },
  { taskId: 'PT-20260802-003', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', quantity: 2, startCode: '32110-G007-0100.000003.000000079', endCode: '32110-G007-0100.000003.00000007A', printNode: 'PRINT-CZ-FAC01', operator: '王五', operatorRole: PlatformRole.WAREHOUSE, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-02T14:30:00Z' },
  // Outbound reprint tasks
  { taskId: 'PT-20260803-001', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 2, startCode: '32110-G005-0102.000002.000000097', endCode: '32110-G005-0102.000002.000000098', printNode: 'PRINT-DG-FAC01', operator: '赵六', operatorRole: PlatformRole.SHIPPING, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-03T11:00:00Z' },
  { taskId: 'PT-20260803-002', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 3, startCode: '32110-G005-0102.000002.000000099', endCode: '32110-G005-0102.000002.00000009B', printNode: 'PRINT-DG-FAC01', operator: '赵六', operatorRole: PlatformRole.SHIPPING, status: PrintTaskStatus.FAILED, createdAt: '2026-08-03T14:00:00Z' },
  // Recent pending
{ taskId: 'PT-20260804-002', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', quantity: 30, startCode: '32110-G007-0103.000002.00000005B', endCode: '32110-G007-0103.000002.000000078', printNode: 'PRINT-DG-FAC01', operator: '李四', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-04T10:00:00Z' },
{ taskId: 'PT-20260804-004', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-086', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', quantity: 60, startCode: '32110-G007-0100.000003.000000001', endCode: '32110-G007-0100.000003.00000003C', printNode: 'PRINT-CZ-FAC01', operator: '王五', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.SENT, createdAt: '2026-08-04T13:00:00Z' },
  { taskId: 'PT-20260804-005', printMethod: PrintMethod.MANUAL, purchaseOrderNo: '', materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', quantity: 10, startCode: '32110-G008-0100.000005.000000001', endCode: '32110-G008-0100.000005.00000000A', printNode: 'PRINT-NB-FAC01', operator: '赵六', operatorRole: PlatformRole.ADMIN, status: PrintTaskStatus.FAILED, createdAt: '2026-08-04T15:00:00Z' },
  // === v2.2 新增打印任务（配合待打印清单进度条） ===
  // 管理员自行打印 PO-090
  { taskId: 'PT-20260803-003', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-090', materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', quantity: 120, startCode: '32110-G005-0100.000001.00000012D', endCode: '32110-G005-0100.000001.0000001A4', printNode: 'PRINT-SZ-FAC01', operator: '赵六', operatorRole: PlatformRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-03T15:00:00Z' },
  { taskId: 'PT-20260804-006', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-090', materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', quantity: 50, startCode: '32110-G005-0101.000001.000000001', endCode: '32110-G005-0101.000001.000000032', printNode: 'PRINT-SZ-FAC01', operator: '赵六', operatorRole: PlatformRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-04T08:00:00Z' },
  // 供应商打印 PO-093 充电器72V（东莞YY）
  { taskId: 'PT-20260804-007', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-093', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 30, startCode: '32110-G005-0102.000002.0000000C9', endCode: '32110-G005-0102.000002.0000000E6', printNode: 'PRINT-DG-FAC01', operator: '李四', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-04T16:00:00Z' },
  // 供应商打印 PO-094 锂电池（常州ZZ）
  { taskId: 'PT-20260802-004', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-094', materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', quantity: 45, startCode: '32110-G006-0102.000003.00000003D', endCode: '32110-G006-0102.000003.000000069', printNode: 'PRINT-CZ-FAC01', operator: '王五', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-02T16:00:00Z' },
  // 供应商打印 PO-095 控制器（宁波BB）
  { taskId: 'PT-20260804-008', printMethod: PrintMethod.BY_PO, purchaseOrderNo: 'PO-2026-095', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', quantity: 15, startCode: '32110-G007-0100.000005.000000001', endCode: '32110-G007-0100.000005.00000000F', printNode: 'PRINT-NB-FAC01', operator: '钱七', operatorRole: PlatformRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-04T11:00:00Z' },
];

/* ===== Delivery Notes (8) ===== */
export const mockDeliveryNotes: DeliveryNote[] = [
  { deliveryNoteNo: 'DN-2026-00156', baseCode: 'BASE-WX-01', baseName: '无锡基地', dealerCode: 'DLR-SH-005', dealerName: '上海浦东雅迪专卖店', destinationCity: '上海市', items: [{ materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 50 }, { materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', quantity: 30 }], shipDate: '2026-08-03', scanStatus: DNScanStatus.SCANNING, scannedCount: 67 },
  { deliveryNoteNo: 'DN-2026-00155', baseCode: 'BASE-WX-01', baseName: '无锡基地', dealerCode: 'DLR-HZ-002', dealerName: '杭州西湖雅迪旗舰店', destinationCity: '杭州市', items: [{ materialCode: '32110-G007-0101', materialName: '雅迪电动车控制器72V正弦波', quantity: 40 }], shipDate: '2026-08-03', scanStatus: DNScanStatus.PICKING_DONE, scannedCount: 0 },
  { deliveryNoteNo: 'DN-2026-00154', baseCode: 'BASE-WX-01', baseName: '无锡基地', dealerCode: 'DLR-NJ-003', dealerName: '南京江宁雅迪专卖店', destinationCity: '南京市', items: [{ materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', quantity: 100 }], shipDate: '2026-08-02', scanStatus: DNScanStatus.COMPLETED, scannedCount: 100 },
  { deliveryNoteNo: 'DN-2026-00153', baseCode: 'BASE-BJ-01', baseName: '北京基地', dealerCode: 'DLR-BJ-001', dealerName: '北京朝阳雅迪旗舰店', destinationCity: '北京市', items: [{ materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', quantity: 30 }, { materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', quantity: 30 }], shipDate: '2026-08-03', scanStatus: DNScanStatus.PENDING, scannedCount: 0 },
  { deliveryNoteNo: 'DN-2026-00152', baseCode: 'BASE-GZ-01', baseName: '广州基地', dealerCode: 'DLR-GZ-002', dealerName: '广州天河雅迪专卖店', destinationCity: '广州市', items: [{ materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', quantity: 80 }], shipDate: '2026-08-02', scanStatus: DNScanStatus.COMPLETED, scannedCount: 80 },
  { deliveryNoteNo: 'DN-2026-00151', baseCode: 'BASE-WX-01', baseName: '无锡基地', dealerCode: 'DLR-CD-004', dealerName: '成都武侯雅迪专卖店', destinationCity: '成都市', items: [{ materialCode: '32110-G005-0103', materialName: '雅迪电动车充电器48V12Ah', quantity: 60 }], shipDate: '2026-08-04', scanStatus: DNScanStatus.PENDING, scannedCount: 0 },
  { deliveryNoteNo: 'DN-2026-00150', baseCode: 'BASE-BJ-01', baseName: '北京基地', dealerCode: 'DLR-WH-003', dealerName: '武汉武昌雅迪专卖店', destinationCity: '武汉市', items: [{ materialCode: '32110-G007-0102', materialName: '雅迪电动车控制器48V方波', quantity: 45 }], shipDate: '2026-08-04', scanStatus: DNScanStatus.PENDING, scannedCount: 0 },
  { deliveryNoteNo: 'DN-2026-00123', baseCode: 'BASE-WX-01', baseName: '无锡基地', dealerCode: 'DLR-SH-005', dealerName: '上海浦东雅迪专卖店', destinationCity: '上海市', items: [{ materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', quantity: 30 }], shipDate: '2026-07-25', scanStatus: DNScanStatus.COMPLETED, scannedCount: 30 },
];

/* ===== Activation Events (300 - generated from activated trace codes) ===== */
function buildActivationEvents(): ActivationEvent[] {
  const events: ActivationEvent[] = [];
  let id = 1;
  for (const code of mockTraceCodes) {
    if (code.status === TraceCodeStatus.ACTIVATED && code.currentDeliveryNote) {
      events.push({
        eventId: `ACT-${String(id).padStart(4, '0')}`,
        traceCode: code.traceCode,
        deliveryNoteNo: code.currentDeliveryNote,
        baseCode: 'BASE-HZ-01',
        baseName: '杭州基地',
        dealerCode: code.currentDealerCode || 'DLR-UNKNOWN',
        dealerName: code.currentDealerCode ? `经销商${code.currentDealerCode}` : '未知经销商',
        city: code.currentCity || '未知',
        activatedAt: code.activatedAt || code.generatedAt,
      });
      id++;
    }
  }
  return events;
}
export const mockActivationEvents: ActivationEvent[] = buildActivationEvents();

/* ===== Verification Events (100) ===== */
export const mockVerificationEvents: VerificationEvent[] = (() => {
  const events: VerificationEvent[] = [];
  let id = 1;
  const results = [VerifyResult.NORMAL, VerifyResult.SUSPECT_PRIVATE_SALE, VerifyResult.SUSPECT_DIVERSION, VerifyResult.NOT_GENUINE];
  const roles = [ScanRole.CONSUMER, ScanRole.DEALER, ScanRole.SERVICE_MANAGER];
  const scanLocations = [
    { province: '江苏省', city: '南京市' },
    { province: '江苏省', city: '苏州市' },
    { province: '江苏省', city: '无锡市' },
    { province: '浙江省', city: '杭州市' },
    { province: '浙江省', city: '宁波市' },
    { province: '上海市', city: '上海市' },
    { province: '安徽省', city: '合肥市' },
    { province: '山东省', city: '济南市' },
  ];

  // Generate verification events for activated codes (normal + diversion)
  const activatedCodes = mockTraceCodes.filter(c => c.status === TraceCodeStatus.ACTIVATED);
  for (let i = 0; i < Math.min(50, activatedCodes.length); i++) {
    const code = activatedCodes[i];
    const loc = scanLocations[i % scanLocations.length];
    const isDiversion = code.currentCity && code.currentCity !== loc.city && ['南京市', '苏州市', '杭州市'].includes(loc.city);
    events.push({
      eventId: `VER-${String(id++).padStart(4, '0')}`,
      traceCode: code.traceCode,
      scanAccount: `user_${loc.city}_${String(i).padStart(3, '0')}`,
      deviceUid: `DEV-iPhone-${String(i).padStart(3, '0')}`,
      roleType: roles[i % 3],
      scanProvince: loc.province,
      scanCity: loc.city,
      result: isDiversion ? VerifyResult.SUSPECT_DIVERSION : VerifyResult.NORMAL,
      isSpecialCase: false,
      scannedAt: `2026-08-0${(i % 5) + 1}T${String(8 + (i % 12)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00Z`,
    });
  }


  // Non-Yadi code events (random strings)
  for (let i = 0; i < 20; i++) {
    events.push({
      eventId: `VER-${String(id++).padStart(4, '0')}`,
      traceCode: `UNKNOWN-CODE-${String(i).padStart(5, '0')}`,
      scanAccount: `user_random_${String(i).padStart(3, '0')}`,
      deviceUid: `DEV-Unknown-${String(i).padStart(3, '0')}`,
      roleType: roles[i % 3],
      scanProvince: '四川省',
      scanCity: '成都市',
      result: VerifyResult.NOT_GENUINE,
      isSpecialCase: false,
      scannedAt: `2026-08-0${(i % 5) + 1}T${String(8 + (i % 12)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00Z`,
    });
  }

  return events;
})();

/* ===== Inspection Records (30) ===== */
function makeRecordId(dateStr: string, seq: number): string {
  return `YD-${dateStr}-${String(seq).padStart(6, '0')}`;
}

export const mockInspectionRecords: InspectionRecord[] = (() => {
  const records: InspectionRecord[] = [];
  const today = '20260807';
  const yesterday = '20260806';

  // 原材料信息查询辅助
  const matInfo = (code: string) => {
    const m = mockMaterials.find(mt => code.startsWith(mt.materialCode));
    const s = mockSuppliers.find(sp => code.split('.')[1] && code.split('.')[1].startsWith(sp.supplierCode));
    return {
      materialCode: m?.materialCode || code.split('.')[0],
      partName: m?.materialName || code.split('.')[0],
      category: m?.category || '未知',
      supplierName: s?.supplierName || code.split('.')[1] || '未知',
    };
  };

  // 省份-城市映射（以江苏省为主，兼顾周边）
  const provinceCityMap: { province: string; city: string; dealer: string }[] = [
    { province: '江苏省', city: '南京市', dealer: '南京江宁雅迪专卖店' },
    { province: '江苏省', city: '苏州市', dealer: '苏州工业园区雅迪旗舰店' },
    { province: '江苏省', city: '无锡市', dealer: '无锡滨湖雅迪专卖店' },
    { province: '江苏省', city: '常州市', dealer: '常州新北雅迪专卖店' },
    { province: '江苏省', city: '徐州市', dealer: '徐州鼓楼雅迪旗舰店' },
    { province: '江苏省', city: '南通市', dealer: '南通崇川雅迪专卖店' },
    { province: '江苏省', city: '扬州市', dealer: '扬州邗江雅迪专卖店' },
    { province: '江苏省', city: '镇江市', dealer: '镇江京口雅迪专卖店' },
    { province: '江苏省', city: '盐城市', dealer: '盐城亭湖雅迪旗舰店' },
    { province: '浙江省', city: '杭州市', dealer: '杭州西湖雅迪旗舰店' },
    { province: '浙江省', city: '宁波市', dealer: '宁波鄞州雅迪专卖店' },
    { province: '上海市', city: '上海市', dealer: '上海浦东雅迪专卖店' },
    { province: '安徽省', city: '合肥市', dealer: '合肥蜀山雅迪旗舰店' },
    { province: '山东省', city: '济南市', dealer: '济南历下雅迪专卖店' },
  ];
  const checkerRoles: CheckerRole[] = [CheckerRole.DEALER, CheckerRole.CONSUMER, CheckerRole.SERVICE_MANAGER];
  const statusPool: AnomalyStatus[] = [
    AnomalyStatus.PENDING, AnomalyStatus.PENDING, AnomalyStatus.PENDING,
    AnomalyStatus.PENDING, AnomalyStatus.PENDING, AnomalyStatus.PENDING,
    AnomalyStatus.PENDING, AnomalyStatus.PENDING, AnomalyStatus.PENDING,
    AnomalyStatus.PROCESSING, AnomalyStatus.PROCESSING, AnomalyStatus.PROCESSING,
    AnomalyStatus.PROCESSING, AnomalyStatus.PROCESSING, AnomalyStatus.CLOSED,
    AnomalyStatus.PENDING, AnomalyStatus.PENDING, AnomalyStatus.PENDING,
    AnomalyStatus.PENDING, AnomalyStatus.PENDING, AnomalyStatus.PENDING,
    AnomalyStatus.PROCESSING, AnomalyStatus.PROCESSING, AnomalyStatus.PROCESSING,
    AnomalyStatus.PROCESSING, AnomalyStatus.CLOSED, AnomalyStatus.CLOSED,
    AnomalyStatus.CLOSED, AnomalyStatus.PENDING, AnomalyStatus.PROCESSING,
  ];

  let id = 1;
  const d = (dateStr: string, offsetH: number, offsetM: number) => {
    const h = 8 + offsetH, m = offsetM % 60;
    return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`;
  };

  // ===== 供应商私售（15条）：引用 mockTraceCodes 中 PRINTED 状态的码 =====
  const psCodes = [
    '32110-G006-0101.000002.000000001', '32110-G007-0101.000003.000000001',
    '32110-G006-0102.000003.000000001', '32110-G005-0102.000002.000000065',
    '32110-G006-0101.000002.000000097', '32110-G007-0103.000002.00000008C',
    '32110-G006-0101.000002.00000000A', '32110-G007-0101.000003.00000000A',
    '32110-G006-0102.000003.00000000A', '32110-G005-0102.000002.00000006E',
    '32110-G006-0101.000002.0000000A0', '32110-G007-0103.000002.000000079',
    '32110-G006-0101.000002.000000014', '32110-G007-0101.000003.000000014',
    '32110-G006-0102.000003.000000014',
  ];
  for (let i = 0; i < 15; i++) {
    const code = psCodes[i];
    const info = matInfo(code);
    const loc = provinceCityMap[i % provinceCityMap.length];
    const ds = i < 7 ? today : yesterday;
    const ts = d(ds, Math.floor(i * 1.5), i * 17);
    records.push({
      recordId: makeRecordId(ds, id++),
      anomalyType: InspectionType.SUPPLIER_PRIVATE_SALE,
      traceCode: code,
      materialCode: info.materialCode,
      partName: info.partName,
      category: info.category,
      supplierName: info.supplierName,
      dealerName: null,
      scanAccount: 'mgr_' + ['zhang', 'li', 'wang'][i % 3],
      scanProvince: loc.province,
      scanCity: loc.city,
      receiveProvince: null, receiveCity: null,
      checkTime: ts,
      checkerRole: checkerRoles[i % 3],
      activationStatus: ActivationStatus.INACTIVE,
      createdAt: ts,
      status: statusPool[i],
      remark: statusPool[i] === AnomalyStatus.CLOSED ? '已联系供应商确认，确属违规私售' : '',
    });
  }

  // ===== 经销商窜货（15条）：引用 mockTraceCodes 中 ACTIVATED 状态的码 =====
  const cdCodes = [
    '32110-G005-0102.000002.000000001', '32110-G009-0100.000004.000000001',
    '32110-G009-0100.000004.00000012D', '32110-G007-0103.000002.00000005B',
    '32110-G005-0102.000002.00000000A', '32110-G009-0100.000004.00000000A',
    '32110-G009-0100.000004.000000136', '32110-G007-0103.000002.000000064',
    '32110-G005-0102.000002.000000014', '32110-G009-0100.000004.000000064',
    '32110-G009-0100.000004.00000013F', '32110-G007-0103.000002.00000006D',
    '32110-G005-0102.000002.00000001E', '32110-G009-0100.000004.0000000C8',
    '32110-G009-0100.000004.000000148',
  ];
  for (let i = 0; i < 15; i++) {
    const code = cdCodes[i];
    const info = matInfo(code);
    const shipLoc = provinceCityMap[i % provinceCityMap.length];
    const scanLoc = provinceCityMap[(i + 3) % provinceCityMap.length];
    const ds = i < 7 ? today : yesterday;
    const ts = d(ds, Math.floor(i * 1.3), i * 23);
    records.push({
      recordId: makeRecordId(ds, id++),
      anomalyType: InspectionType.CHANNEL_DIVERSION,
      traceCode: code,
      materialCode: info.materialCode,
      partName: info.partName,
      category: info.category,
      supplierName: info.supplierName,
      dealerName: shipLoc.dealer,
      scanAccount: 'mgr_' + ['zhao', 'chen', 'sun'][i % 3],
      scanProvince: scanLoc.province,
      scanCity: scanLoc.city,
      receiveProvince: shipLoc.province,
      receiveCity: shipLoc.city,
      checkTime: ts,
      checkerRole: checkerRoles[(i + 1) % 3],
      activationStatus: ActivationStatus.ACTIVE,
      createdAt: ts,
      status: statusPool[15 + i],
      remark: statusPool[15 + i] === AnomalyStatus.CLOSED ? '经核实为经销商跨区域销售' : '',
    });
  }

  return records;
})();

/* ===== Subsidy Records (15) ===== */
export const mockSubsidyRecords: SubsidyRecord[] = [
  // Inbound subsidy (10)
  { recordId: 'SUB-001', materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', quantity: 5, reason: SubsidyReason.LABEL_FALLEN_OFF, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260802-003', deliveryNoteNo: null, printTaskId: 'PT-20260802-001', operator: '王五', createdAt: '2026-08-02T09:15:00Z' },
  { recordId: 'SUB-002', materialCode: '32110-G006-0100', materialName: '雅迪电动车电池60V20Ah铅酸', quantity: 3, reason: SubsidyReason.NOT_LABELED, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260802-002', deliveryNoteNo: null, printTaskId: 'PT-20260802-002', operator: '王五', createdAt: '2026-08-02T11:00:00Z' },
  { recordId: 'SUB-003', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', quantity: 2, reason: SubsidyReason.LABEL_DAMAGED, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260802-001', deliveryNoteNo: null, printTaskId: 'PT-20260802-003', operator: '王五', createdAt: '2026-08-02T14:30:00Z' },
  { recordId: 'SUB-004', materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', quantity: 1, reason: SubsidyReason.OTHER, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260801-001', deliveryNoteNo: null, printTaskId: 'PT-20260801-004', operator: '王五', createdAt: '2026-08-01T16:00:00Z' },
  { recordId: 'SUB-005', materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', quantity: 8, reason: SubsidyReason.NOT_LABELED, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260801-002', deliveryNoteNo: null, printTaskId: 'PT-20260801-005', operator: '王五', createdAt: '2026-08-01T10:30:00Z' },
  { recordId: 'SUB-006', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', quantity: 4, reason: SubsidyReason.LABEL_FALLEN_OFF, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260801-003', deliveryNoteNo: null, printTaskId: 'PT-20260801-006', operator: '王五', createdAt: '2026-08-01T14:00:00Z' },
  { recordId: 'SUB-007', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', quantity: 2, reason: SubsidyReason.LABEL_DAMAGED, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260731-001', deliveryNoteNo: null, printTaskId: 'PT-20260731-003', operator: '王五', createdAt: '2026-07-31T15:00:00Z' },
  { recordId: 'SUB-008', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 6, reason: SubsidyReason.NOT_LABELED, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260731-002', deliveryNoteNo: null, printTaskId: 'PT-20260731-004', operator: '王五', createdAt: '2026-07-31T09:00:00Z' },
  { recordId: 'SUB-009', materialCode: '32110-G007-0102', materialName: '雅迪电动车控制器48V方波', quantity: 3, reason: SubsidyReason.LABEL_FALLEN_OFF, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260730-001', deliveryNoteNo: null, printTaskId: 'PT-20260730-003', operator: '王五', createdAt: '2026-07-30T11:00:00Z' },
  { recordId: 'SUB-010', materialCode: '32110-G008-0102', materialName: '雅迪电动车转向灯组', quantity: 2, reason: SubsidyReason.OTHER, reprintSource: ReprintSource.INBOUND_SUBSIDY, inboundBatch: 'IB-20260730-002', deliveryNoteNo: null, printTaskId: 'PT-20260730-004', operator: '王五', createdAt: '2026-07-30T16:00:00Z' },
  // Outbound reprint (5)
  { recordId: 'SUB-011', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 2, reason: SubsidyReason.LABEL_FALLEN_OFF, reprintSource: ReprintSource.OUTBOUND_REPRINT, inboundBatch: null, deliveryNoteNo: 'DN-2026-00156', printTaskId: 'PT-20260803-001', operator: '赵六', createdAt: '2026-08-03T11:00:00Z' },
  { recordId: 'SUB-012', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 3, reason: SubsidyReason.LABEL_DAMAGED, reprintSource: ReprintSource.OUTBOUND_REPRINT, inboundBatch: null, deliveryNoteNo: 'DN-2026-00156', printTaskId: 'PT-20260803-002', operator: '赵六', createdAt: '2026-08-03T14:00:00Z' },
  { recordId: 'SUB-013', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', quantity: 1, reason: SubsidyReason.LABEL_FALLEN_OFF, reprintSource: ReprintSource.OUTBOUND_REPRINT, inboundBatch: null, deliveryNoteNo: 'DN-2026-00155', printTaskId: 'PT-20260803-003', operator: '赵六', createdAt: '2026-08-03T10:00:00Z' },
  { recordId: 'SUB-014', materialCode: '32110-G007-0101', materialName: '雅迪电动车控制器72V正弦波', quantity: 2, reason: SubsidyReason.OTHER, reprintSource: ReprintSource.OUTBOUND_REPRINT, inboundBatch: null, deliveryNoteNo: 'DN-2026-00155', printTaskId: 'PT-20260803-004', operator: '赵六', createdAt: '2026-08-03T15:00:00Z' },
  { recordId: 'SUB-015', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', quantity: 1, reason: SubsidyReason.LABEL_DAMAGED, reprintSource: ReprintSource.OUTBOUND_REPRINT, inboundBatch: null, deliveryNoteNo: 'DN-2026-00154', printTaskId: 'PT-20260802-004', operator: '赵六', createdAt: '2026-08-02T16:00:00Z' },
];

/* ===== Segment Applications (10) ===== */
export const mockSegmentApplications: SegmentApplication[] = [
  { applicationId: 'SA-001', purchaseOrderNo: 'PO-2026-087', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', supplierCode: '000002', supplierName: '东莞YY科技有限公司', quantity: 70, reason: '码段不足，需补充打印', status: SegmentApplyStatus.APPROVED, approverComment: '同意补号', applicantId: '000002', appliedAt: '2026-08-01T09:00:00Z', approvedAt: '2026-08-01T10:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-002', purchaseOrderNo: 'PO-2026-084', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', supplierCode: '000002', supplierName: '东莞YY科技有限公司', quantity: 50, reason: '打印损耗补充', status: SegmentApplyStatus.APPROVED, approverComment: '通过', applicantId: '000002', appliedAt: '2026-07-30T15:00:00Z', approvedAt: '2026-07-30T16:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-003', purchaseOrderNo: 'PO-2026-082', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', quantity: 50, reason: '追加订单码段', status: SegmentApplyStatus.APPROVED, approverComment: '同意', applicantId: '000004', appliedAt: '2026-07-25T08:00:00Z', approvedAt: '2026-07-25T10:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-004', purchaseOrderNo: 'PO-2026-086', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', quantity: 30, reason: '补充打印损耗', status: SegmentApplyStatus.PENDING, approverComment: '', applicantId: '000003', appliedAt: '2026-08-04T08:00:00Z', approvedAt: null, resubmitCount: 0, history: [] },
  { applicationId: 'SA-005', purchaseOrderNo: 'PO-2026-089', materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', supplierCode: '000001', supplierName: '深圳XX电子有限公司', quantity: 20, reason: '标签损坏补打', status: SegmentApplyStatus.PENDING, approverComment: '', applicantId: '000001', appliedAt: '2026-08-04T09:00:00Z', approvedAt: null, resubmitCount: 0, history: [] },
  { applicationId: 'SA-006', purchaseOrderNo: 'PO-2026-083', materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', supplierCode: '000005', supplierName: '宁波BB光电有限公司', quantity: 15, reason: '运输途中标签脱落', status: SegmentApplyStatus.PENDING, approverComment: '', applicantId: '000005', appliedAt: '2026-08-04T10:00:00Z', approvedAt: null, resubmitCount: 0, history: [] },
  { applicationId: 'SA-007', purchaseOrderNo: 'PO-2026-095', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', supplierCode: '000005', supplierName: '宁波BB光电有限公司', quantity: 30, reason: '码段不足', status: SegmentApplyStatus.REJECTED, approverComment: '数量不合理，请重新评估实际需求', applicantId: '000005', appliedAt: '2026-08-04T14:00:00Z', approvedAt: '2026-08-05T09:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-008', purchaseOrderNo: 'PO-2026-080', materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', supplierCode: '000002', supplierName: '东莞YY科技有限公司', quantity: 40, reason: '补打需要', status: SegmentApplyStatus.APPROVED, approverComment: '通过', applicantId: '000002', appliedAt: '2026-07-22T10:00:00Z', approvedAt: '2026-07-22T14:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-009', purchaseOrderNo: '', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', supplierCode: '000002', supplierName: '东莞YY科技有限公司', quantity: 120, reason: '码段不足', status: SegmentApplyStatus.REJECTED, approverComment: '数量过大，请根据实际需求重新评估', applicantId: '000002', appliedAt: '2026-08-05T10:00:00Z', approvedAt: '2026-08-05T14:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-010', purchaseOrderNo: '', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', supplierCode: '000002', supplierName: '东莞YY科技有限公司', quantity: 60, reason: '损耗补充', status: SegmentApplyStatus.PENDING, approverComment: '', applicantId: '000002', appliedAt: '2026-08-06T08:00:00Z', approvedAt: null, resubmitCount: 0, history: [] },
];

/* ===== Inbound Batches (8) ===== */
export const mockInboundBatches: InboundBatch[] = [
  { batchId: 'IB-20260802-003', materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', supplierCode: '000001', supplierName: '深圳XX电子有限公司', quantity: 50, labeledCount: 0, labelStatus: LabelStatus.NOT_LABELED, arrivedAt: '2026-08-02T09:30:00Z' },
  { batchId: 'IB-20260802-002', materialCode: '32110-G006-0100', materialName: '雅迪电动车电池60V20Ah铅酸', supplierCode: '000001', supplierName: '深圳XX电子有限公司', quantity: 100, labeledCount: 100, labelStatus: LabelStatus.LABELED, arrivedAt: '2026-08-02T08:15:00Z' },
  { batchId: 'IB-20260802-001', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', quantity: 30, labeledCount: 20, labelStatus: LabelStatus.PARTIAL, arrivedAt: '2026-08-02T07:45:00Z' },
  { batchId: 'IB-20260801-003', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', quantity: 80, labeledCount: 0, labelStatus: LabelStatus.NOT_LABELED, arrivedAt: '2026-08-01T15:00:00Z' },
  { batchId: 'IB-20260801-002', materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', supplierCode: '000005', supplierName: '宁波BB光电有限公司', quantity: 60, labeledCount: 60, labelStatus: LabelStatus.LABELED, arrivedAt: '2026-08-01T10:00:00Z' },
  { batchId: 'IB-20260801-001', materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', supplierCode: '000001', supplierName: '深圳XX电子有限公司', quantity: 40, labeledCount: 40, labelStatus: LabelStatus.LABELED, arrivedAt: '2026-08-01T08:00:00Z' },
  { batchId: 'IB-20260731-002', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', supplierCode: '000002', supplierName: '东莞YY科技有限公司', quantity: 70, labeledCount: 70, labelStatus: LabelStatus.LABELED, arrivedAt: '2026-07-31T14:00:00Z' },
  { batchId: 'IB-20260731-001', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', supplierCode: '000002', supplierName: '东莞YY科技有限公司', quantity: 90, labeledCount: 90, labelStatus: LabelStatus.LABELED, arrivedAt: '2026-07-31T09:00:00Z' },
];

/* ===== Work Orders (5) ===== */
export const mockWorkOrders: WorkOrder[] = [
  { orderId: 'WO-001', inspectionRecordId: 'INS-0001', type: InspectionType.SUPPLIER_PRIVATE_SALE, status: WorkOrderStatus.IN_PROGRESS, assignee: '稽查员A', description: '深圳XX电子充电器私售问题', createdAt: '2026-08-03T10:00:00Z', resolvedAt: null },
  { orderId: 'WO-002', inspectionRecordId: 'INS-0007', type: InspectionType.CHANNEL_DIVERSION, status: WorkOrderStatus.PENDING, assignee: '稽查员B', description: '上海浦东店电池窜货', createdAt: '2026-08-04T09:00:00Z', resolvedAt: null },
  { orderId: 'WO-003', inspectionRecordId: 'INS-0012', type: InspectionType.SUPPLIER_PRIVATE_SALE, status: WorkOrderStatus.RESOLVED, assignee: '稽查员A', description: '东莞YY科技控制器私售', createdAt: '2026-08-01T14:00:00Z', resolvedAt: '2026-08-03T16:00:00Z' },
  { orderId: 'WO-004', inspectionRecordId: 'INS-0018', type: InspectionType.CHANNEL_DIVERSION, status: WorkOrderStatus.CLOSED, assignee: '稽查员C', description: '南京江宁店轮胎窜货', createdAt: '2026-07-30T11:00:00Z', resolvedAt: '2026-08-02T10:00:00Z' },
  { orderId: 'WO-005', inspectionRecordId: 'INS-0025', type: InspectionType.SUPPLIER_PRIVATE_SALE, status: WorkOrderStatus.PENDING, assignee: '稽查员B', description: '成都非雅迪码批量扫描', createdAt: '2026-08-04T08:00:00Z', resolvedAt: null },
];

/* ===== Special Case Reports (10) ===== */
export const mockSpecialCaseReports: SpecialCaseReport[] = [
  { reportId: 'SP-20260807-000001', traceCode: '32110-G006-0101.000002.000000001', recordId: 'YD-20260807-000001', reporterName: '张明', reportTime: '2026-08-07T09:30:00Z', specialType: SpecialType.LOGISTICS_ERROR, description: '该配件因物流中转错误导致发往了错误城市，实际应为上海浦东店收货，物流公司已出具错发证明', attachments: ['物流错发证明.jpg', '快递单号截图.png'], auditStatus: AuditStatus.PENDING_AUDIT, auditComment: '', auditorName: '', auditTime: null },
  { reportId: 'SP-20260807-000002', traceCode: '32110-G006-0102.000003.000000001', recordId: 'YD-20260807-000016', reporterName: '李强', reportTime: '2026-08-07T10:15:00Z', specialType: SpecialType.GIFT_TRANSFER, description: '杭州旗舰店因促销活动需要，将部分电池调拨至南京店作为赠品，有内部调拨审批单可证明', attachments: ['调拨审批单.pdf', '促销活动方案.pdf'], auditStatus: AuditStatus.PENDING_AUDIT, auditComment: '', auditorName: '', auditTime: null },
  { reportId: 'SP-20260807-000003', traceCode: '32110-G007-0101.000003.000000001', recordId: 'YD-20260806-000008', reporterName: '王芳', reportTime: '2026-08-07T11:00:00Z', specialType: SpecialType.AFTERMARKET_REPLACE, description: '客户购买的控制器出现质量问题，经售后检测确认后进行了换件处理，有售后工单和客户签字确认', attachments: ['售后工单.pdf', '客户签收单.jpg'], auditStatus: AuditStatus.PENDING_AUDIT, auditComment: '', auditorName: '', auditTime: null },
  { reportId: 'SP-20260806-000004', traceCode: '32110-G005-0102.000002.000000065', recordId: 'YD-20260806-000010', reporterName: '赵刚', reportTime: '2026-08-06T14:20:00Z', specialType: SpecialType.OTHER, description: '因经销商门店搬迁，新地址与原备案城市不同，已提交工商变更登记和新的经营地址证明文件', attachments: ['工商变更登记.pdf', '新地址租赁合同.pdf'], auditStatus: AuditStatus.PENDING_AUDIT, auditComment: '', auditorName: '', auditTime: null },
  { reportId: 'SP-20260806-000005', traceCode: '32110-G005-0102.000002.00000000A', recordId: 'YD-20260807-000017', reporterName: '陈伟', reportTime: '2026-08-06T16:45:00Z', specialType: SpecialType.LOGISTICS_ERROR, description: '灯具发运过程中因中转站操作失误导致错发城市，物流公司已确认并出具责任认定书', attachments: ['责任认定书.pdf', '错发说明.jpg'], auditStatus: AuditStatus.PENDING_AUDIT, auditComment: '', auditorName: '', auditTime: null },
  { reportId: 'SP-20260805-000006', traceCode: '32110-G006-0101.000002.00000000A', recordId: 'YD-20260806-000011', reporterName: '张明', reportTime: '2026-08-05T08:30:00Z', specialType: SpecialType.GIFT_TRANSFER, description: '经销商年会期间将电池作为抽奖礼品调拨至活动城市，有活动方案和签收记录为证', attachments: ['年会活动方案.pdf', '奖品签收表.jpg'], auditStatus: AuditStatus.APPROVED, auditComment: '材料齐全，调拨流程合规，予以通过。关联台账已自动关闭', auditorName: '管理员A', auditTime: '2026-08-06T09:00:00Z' },
  { reportId: 'SP-20260805-000007', traceCode: '32110-G009-0100.000004.000000001', recordId: 'YD-20260807-000018', reporterName: '李强', reportTime: '2026-08-05T11:00:00Z', specialType: SpecialType.AFTERMARKET_REPLACE, description: '控制器质保期内出现故障，售后已检测确认并完成换件，有完整售后服务记录', attachments: ['售后服务记录.pdf', '质保卡.jpg'], auditStatus: AuditStatus.APPROVED, auditComment: '售后服务记录完整，确认为正常售后换件', auditorName: '管理员A', auditTime: '2026-08-05T15:30:00Z' },
  { reportId: 'SP-20260804-000008', traceCode: '32110-G009-0100.000004.00000012D', recordId: 'YD-20260807-000019', reporterName: '王芳', reportTime: '2026-08-04T13:00:00Z', specialType: SpecialType.OTHER, description: '轮胎因经销商临时应急调货，属于同城不同门店间合理调配，有调货审批记录', attachments: ['调货审批单.pdf'], auditStatus: AuditStatus.APPROVED, auditComment: '同城调配手续完备，不属于跨区域窜货', auditorName: '管理员B', auditTime: '2026-08-05T10:00:00Z' },
  { reportId: 'SP-20260804-000009', traceCode: '32110-G007-0103.000002.00000005B', recordId: 'YD-20260806-000023', reporterName: '赵刚', reportTime: '2026-08-04T15:00:00Z', specialType: SpecialType.LOGISTICS_ERROR, description: '申请物流错发特殊处理，但提供的证明材料不足，请重新提供完整物流凭证', attachments: ['快递单.jpg'], auditStatus: AuditStatus.REJECTED, auditComment: '证明材料不全，仅提供快递单不足以证明物流错发，请补充物流公司正式出具的错发证明文件后重新提交', auditorName: '管理员A', auditTime: '2026-08-05T08:30:00Z' },
  { reportId: 'SP-20260803-000010', traceCode: '32110-G007-0103.000002.00000008C', recordId: 'YD-20260806-000024', reporterName: '陈伟', reportTime: '2026-08-03T09:30:00Z', specialType: SpecialType.OTHER, description: '申请将锂电池窜货记录标记为特殊情况，但所述原因不在现有分类范围内', attachments: ['说明文档.pdf'], auditStatus: AuditStatus.REJECTED, auditComment: '所述情况不符合特殊情况认定标准，且无法提供第三方证明材料，予以驳回。如确属合理情形，建议通过正式渠道提交材料', auditorName: '管理员B', auditTime: '2026-08-04T14:00:00Z' },
];

/* ===== Config Change Logs (15) ===== */
export const mockConfigChangeLogs: ConfigChangeLog[] = [
  { operator: '管理员A', operatedAt: '2026-08-07T14:30:00Z', configKey: 'crossSellDistanceKm', oldValue: '100', newValue: '50', changeReason: '根据最新渠道管理政策，收紧窜货判定标准' },
  { operator: '管理员B', operatedAt: '2026-08-06T10:00:00Z', configKey: 'maxPrintPerTask', oldValue: '500', newValue: '1000', changeReason: '供应商反馈单次打印上限过低影响效率，调整后提升至1000' },
  { operator: '管理员A', operatedAt: '2026-08-05T16:00:00Z', configKey: 'dataRetentionPeriod', oldValue: '1y', newValue: '3y', changeReason: '应审计要求，延长台账数据保留周期至3年' },
  { operator: '管理员A', operatedAt: '2026-08-04T09:00:00Z', configKey: 'archiveSchedule', oldValue: '0 2 1 * *', newValue: '0 3 1 * *', changeReason: '归档时间调整至凌晨3点以避开业务高峰期' },
  { operator: '管理员B', operatedAt: '2026-08-03T11:30:00Z', configKey: 'crossSellDistanceKm', oldValue: '200', newValue: '100', changeReason: '逐步收紧窜货判定距离，分阶段实施以降低对经销商的冲击' },
  { operator: '管理员A', operatedAt: '2026-08-02T15:00:00Z', configKey: 'subsidyRateAlertPercent', oldValue: '15', newValue: '10', changeReason: '贴标质量有所改善，适当下调告警阈值以匹配当前质量水平' },
  { operator: '管理员B', operatedAt: '2026-08-01T08:00:00Z', configKey: 'maxPrintPerTask', oldValue: '1000', newValue: '500', changeReason: '打印机负载过高，临时降低单次打印上限以保障打印稳定性' },
  { operator: '管理员A', operatedAt: '2026-07-31T17:00:00Z', configKey: 'dataRetentionPeriod', oldValue: 'permanent', newValue: '1y', changeReason: '数据库存储压力增大，调整为1年保留+自动归档策略' },
  { operator: '管理员B', operatedAt: '2026-07-30T13:00:00Z', configKey: 'crossSellDistanceKm', oldValue: '50', newValue: '200', changeReason: '临时放宽窜货判定标准，配合经销商渠道整合过渡期' },
  { operator: '管理员A', operatedAt: '2026-07-29T10:30:00Z', configKey: 'archiveSchedule', oldValue: '0 1 1 * *', newValue: '0 2 1 * *', changeReason: '统一归档任务调度时间，便于运维监控' },
  { operator: '管理员B', operatedAt: '2026-07-28T14:00:00Z', configKey: 'subsidyRateAlertPercent', oldValue: '20', newValue: '15', changeReason: '供应商贴标率达标后逐步收紧告警标准' },
  { operator: '管理员A', operatedAt: '2026-07-27T09:00:00Z', configKey: 'maxPrintPerTask', oldValue: '500', newValue: '1000', changeReason: '打印设备升级后恢复标准上限' },
];
