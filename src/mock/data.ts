import {
  Material, Supplier, TraceCode, CodeGenerationBatch, SegmentBatch,
  SegmentApplication, PrintTask, VerificationEvent, AnomalyRecord,
  Node, NodeMaterialPermission, SpecialCaseReport,
  TraceCodeStatus, SegmentSource, SegmentApplyStatus,
  PrintOutput, PrintTaskStatus,
  VerifyResult, VerifyRole, InspectionType, AnomalyStatus,
  CheckerRole, ActivationStatus, SpecialType, AuditStatus,
  NodeType, PermissionStatus,
  UserRole,
} from '../types';

/* ===== Helpers ===== */

/**
 * 溯源码编码规范：{物料编码}.{供应商编码(6位hex)}.{序列号(9位hex)}
 * 物料编码：MDM物料编码，如 32110-G005-0100（15字符含分隔符）
 * 供应商编码：24bits = 6位16进制大写，取自供应商工厂编码
 * 序列号：36bits = 9位16进制大写，同一供应商+物料下唯一自增
 */
function formatTraceCode(materialCode: string, supplierCode: string, sequence: number): string {
  const supplierNum = parseInt(supplierCode, 10);
  const supplierHex = supplierNum.toString(16).toUpperCase().padStart(6, '0');
  const seqHex = sequence.toString(16).toUpperCase().padStart(9, '0');
  return `${materialCode}.${supplierHex}.${seqHex}`;
}

function generateTraceCodes(
  materialCode: string, materialName: string, supplierCode: string,
  batchNo: string, startSeq: number, count: number,
  status: TraceCodeStatus,
  baseTime: string
): TraceCode[] {
  const codes: TraceCode[] = [];
  const needsOutbound = [TraceCodeStatus.OUTBOUND, TraceCodeStatus.VERIFIED].includes(status);
  const needsVerified = status === TraceCodeStatus.VERIFIED;
  const cities = ['杭州', '上海', '南京', '苏州', '宁波', '北京', '广州', '深圳', '成都', '武汉'];

  for (let i = 0; i < count; i++) {
    const offset = i * 60000;
    codes.push({
      code: formatTraceCode(materialCode, supplierCode, startSeq + i),
      materialCode,
      materialName,
      supplierCode,
      generationBatchNo: batchNo,
      status,
      allocationMethod: SegmentSource.SELF_GENERATED,
      printTaskId: status !== TraceCodeStatus.GENERATED ? `PT-mock-${batchNo}-${i}` : null,
      outboundRecordId: needsOutbound ? `OB-${batchNo}-${i}` : null,
      currentCity: needsOutbound ? cities[i % cities.length] : null,
      createdAt: new Date(new Date(baseTime).getTime() + offset).toISOString(),
      updatedAt: new Date(new Date(baseTime).getTime() + offset + (needsVerified ? 7200000 : needsOutbound ? 3600000 : 0)).toISOString(),
    });
  }
  return codes;
}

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
  // 充电器 (4)
  { materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', category: '充电器', supplierCode: '000001', supplierName: '深圳XX电子有限公司', unitPrice: 85, status: 'active' },
  { materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', category: '充电器', supplierCode: '000001', supplierName: '深圳XX电子有限公司', unitPrice: 95, status: 'active' },
  { materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', category: '充电器', supplierCode: '000002', supplierName: '东莞YY科技有限公司', unitPrice: 110, status: 'active' },
  { materialCode: '32110-G005-0103', materialName: '雅迪电动车充电器48V12Ah', category: '充电器', supplierCode: '000002', supplierName: '东莞YY科技有限公司', unitPrice: 65, status: 'active' },
  // 电池 (4)
  { materialCode: '32110-G006-0100', materialName: '雅迪电动车电池60V20Ah铅酸', category: '电池', supplierCode: '000001', supplierName: '深圳XX电子有限公司', unitPrice: 450, status: 'active' },
  { materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', category: '电池', supplierCode: '000002', supplierName: '东莞YY科技有限公司', unitPrice: 520, status: 'active' },
  { materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', category: '电池', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', unitPrice: 1200, status: 'active' },
  { materialCode: '32110-G006-0103', materialName: '雅迪电动车锂电池60V26Ah', category: '电池', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', unitPrice: 1500, status: 'active' },
  // 控制器 (4)
  { materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', category: '控制器', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', unitPrice: 180, status: 'active' },
  { materialCode: '32110-G007-0101', materialName: '雅迪电动车控制器72V正弦波', category: '控制器', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', unitPrice: 220, status: 'active' },
  { materialCode: '32110-G007-0102', materialName: '雅迪电动车控制器48V方波', category: '控制器', supplierCode: '000001', supplierName: '深圳XX电子有限公司', unitPrice: 150, status: 'active' },
  { materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', category: '控制器', supplierCode: '000002', supplierName: '东莞YY科技有限公司', unitPrice: 260, status: 'active' },
  // 灯具 (4)
  { materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', category: '灯具', supplierCode: '000005', supplierName: '宁波BB光电有限公司', unitPrice: 75, status: 'active' },
  { materialCode: '32110-G008-0101', materialName: '雅迪电动车LED尾灯总成', category: '灯具', supplierCode: '000005', supplierName: '宁波BB光电有限公司', unitPrice: 45, status: 'active' },
  { materialCode: '32110-G008-0102', materialName: '雅迪电动车转向灯组', category: '灯具', supplierCode: '000005', supplierName: '宁波BB光电有限公司', unitPrice: 35, status: 'active' },
  { materialCode: '32110-G008-0103', materialName: '雅迪电动车日行灯模组', category: '灯具', supplierCode: '000005', supplierName: '宁波BB光电有限公司', unitPrice: 55, status: 'active' },
  // 轮胎 (4)
  { materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', category: '轮胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', unitPrice: 80, status: 'active' },
  { materialCode: '32110-G009-0101', materialName: '雅迪电动车轮胎90/90-12真空胎', category: '轮胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', unitPrice: 95, status: 'active' },
  { materialCode: '32110-G009-0102', materialName: '雅迪电动车轮胎3.50-10真空胎', category: '轮胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', unitPrice: 85, status: 'active' },
  { materialCode: '32110-G009-0103', materialName: '雅迪电动车内胎3.00-10', category: '轮胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', unitPrice: 25, status: 'active' },
];

/* ===== Code Generation Batches (管理员生成记录) ===== */
export const mockCodeGenerationBatches: CodeGenerationBatch[] = [
  { batchNo: 'GEN-20260801-001', materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', supplierCode: '000001', supplierName: '深圳XX电子有限公司', startCode: formatTraceCode('32110-G005-0100', '000001', 100000), endCode: formatTraceCode('32110-G005-0100', '000001', 100299), totalCount: 300, purchaseOrderNo: 'PO-2026-090', operator: '赵六', generatedAt: '2026-08-01T08:00:00Z' },
  { batchNo: 'GEN-20260801-002', materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', supplierCode: '000001', supplierName: '深圳XX电子有限公司', startCode: formatTraceCode('32110-G005-0101', '000001', 100300), endCode: formatTraceCode('32110-G005-0101', '000001', 100449), totalCount: 150, purchaseOrderNo: 'PO-2026-090', operator: '赵六', generatedAt: '2026-08-01T09:00:00Z' },
  { batchNo: 'GEN-20260802-001', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', supplierCode: '000002', supplierName: '东莞YY科技有限公司', startCode: formatTraceCode('32110-G006-0101', '000002', 100500), endCode: formatTraceCode('32110-G006-0101', '000002', 100699), totalCount: 200, purchaseOrderNo: 'PO-2026-093', operator: '赵六', generatedAt: '2026-08-02T10:00:00Z' },
  { batchNo: 'GEN-20260803-001', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', startCode: formatTraceCode('32110-G007-0100', '000003', 100700), endCode: formatTraceCode('32110-G007-0100', '000003', 100819), totalCount: 120, purchaseOrderNo: 'PO-2026-086', operator: '赵六', generatedAt: '2026-08-03T11:00:00Z' },
  { batchNo: 'GEN-20260803-002', materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', supplierCode: '000002', supplierName: '东莞YY科技有限公司', startCode: formatTraceCode('32110-G007-0103', '000002', 100820), endCode: formatTraceCode('32110-G007-0103', '000002', 100909), totalCount: 90, purchaseOrderNo: null, operator: '赵六', generatedAt: '2026-08-03T14:00:00Z' },
  { batchNo: 'GEN-20260804-001', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', startCode: formatTraceCode('32110-G009-0100', '000004', 100910), endCode: formatTraceCode('32110-G009-0100', '000004', 101109), totalCount: 200, purchaseOrderNo: 'PO-2026-082', operator: '赵六', generatedAt: '2026-08-04T08:00:00Z' },
  { batchNo: 'GEN-20260804-002', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', supplierCode: '000002', supplierName: '东莞YY科技有限公司', startCode: formatTraceCode('32110-G005-0102', '000002', 101110), endCode: formatTraceCode('32110-G005-0102', '000002', 101209), totalCount: 100, purchaseOrderNo: 'PO-2026-087', operator: '赵六', generatedAt: '2026-08-04T09:30:00Z' },
  { batchNo: 'GEN-20260805-001', materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', startCode: formatTraceCode('32110-G006-0102', '000003', 101210), endCode: formatTraceCode('32110-G006-0102', '000003', 101309), totalCount: 100, purchaseOrderNo: 'PO-2026-094', operator: '赵六', generatedAt: '2026-08-05T08:00:00Z' },
];

/* ===== Trace Codes ===== */
export const mockTraceCodes: TraceCode[] = [
  ...generateTraceCodes('32110-G005-0100', '雅迪电动车充电器48V20Ah', '000001', 'GEN-20260801-001', 100000, 300, TraceCodeStatus.GENERATED, '2026-08-01T08:00:00Z'),
  ...generateTraceCodes('32110-G005-0101', '雅迪电动车充电器60V20Ah', '000001', 'GEN-20260801-002', 100300, 50, TraceCodeStatus.PRINTED, '2026-08-01T09:00:00Z'),
  ...generateTraceCodes('32110-G005-0101', '雅迪电动车充电器60V20Ah', '000001', 'GEN-20260801-002', 100350, 100, TraceCodeStatus.GENERATED, '2026-08-01T09:00:00Z'),
  ...generateTraceCodes('32110-G006-0101', '雅迪电动车电池72V20Ah铅酸', '000002', 'GEN-20260802-001', 100500, 80, TraceCodeStatus.PRINTED, '2026-08-02T10:00:00Z'),
  ...generateTraceCodes('32110-G006-0101', '雅迪电动车电池72V20Ah铅酸', '000002', 'GEN-20260802-001', 100580, 40, TraceCodeStatus.OUTBOUND, '2026-08-02T10:00:00Z'),
  ...generateTraceCodes('32110-G006-0101', '雅迪电动车电池72V20Ah铅酸', '000002', 'GEN-20260802-001', 100620, 80, TraceCodeStatus.GENERATED, '2026-08-02T10:00:00Z'),
  ...generateTraceCodes('32110-G007-0100', '雅迪电动车控制器48V/60V通用', '000003', 'GEN-20260803-001', 100700, 60, TraceCodeStatus.PRINTED, '2026-08-03T11:00:00Z'),
  ...generateTraceCodes('32110-G007-0100', '雅迪电动车控制器48V/60V通用', '000003', 'GEN-20260803-001', 100760, 30, TraceCodeStatus.VERIFIED, '2026-08-03T11:00:00Z'),
  ...generateTraceCodes('32110-G007-0100', '雅迪电动车控制器48V/60V通用', '000003', 'GEN-20260803-001', 100790, 30, TraceCodeStatus.GENERATED, '2026-08-03T11:00:00Z'),
  ...generateTraceCodes('32110-G007-0103', '雅迪电动车控制器60V智能', '000002', 'GEN-20260803-002', 100820, 30, TraceCodeStatus.ALLOCATED, '2026-08-03T14:00:00Z'),
  ...generateTraceCodes('32110-G007-0103', '雅迪电动车控制器60V智能', '000002', 'GEN-20260803-002', 100850, 60, TraceCodeStatus.GENERATED, '2026-08-03T14:00:00Z'),
  ...generateTraceCodes('32110-G009-0100', '雅迪电动车轮胎3.00-10真空胎', '000004', 'GEN-20260804-001', 100910, 100, TraceCodeStatus.PRINTED, '2026-08-04T08:00:00Z'),
  ...generateTraceCodes('32110-G009-0100', '雅迪电动车轮胎3.00-10真空胎', '000004', 'GEN-20260804-001', 101010, 50, TraceCodeStatus.OUTBOUND, '2026-08-04T08:00:00Z'),
  ...generateTraceCodes('32110-G009-0100', '雅迪电动车轮胎3.00-10真空胎', '000004', 'GEN-20260804-001', 101060, 50, TraceCodeStatus.GENERATED, '2026-08-04T08:00:00Z'),
  ...generateTraceCodes('32110-G005-0102', '雅迪电动车充电器72V20Ah', '000002', 'GEN-20260804-002', 101110, 40, TraceCodeStatus.PRINTED, '2026-08-04T09:30:00Z'),
  ...generateTraceCodes('32110-G005-0102', '雅迪电动车充电器72V20Ah', '000002', 'GEN-20260804-002', 101150, 30, TraceCodeStatus.VERIFIED, '2026-08-04T09:30:00Z'),
  ...generateTraceCodes('32110-G005-0102', '雅迪电动车充电器72V20Ah', '000002', 'GEN-20260804-002', 101180, 30, TraceCodeStatus.GENERATED, '2026-08-04T09:30:00Z'),
  ...generateTraceCodes('32110-G006-0102', '雅迪电动车锂电池48V24Ah', '000003', 'GEN-20260805-001', 101210, 45, TraceCodeStatus.ALLOCATED, '2026-08-05T08:00:00Z'),
  ...generateTraceCodes('32110-G006-0102', '雅迪电动车锂电池48V24Ah', '000003', 'GEN-20260805-001', 101255, 55, TraceCodeStatus.GENERATED, '2026-08-05T08:00:00Z'),
];

/* ===== Segment Batches ===== */
export const mockSegmentBatches: SegmentBatch[] = [
  { batchId: 'SEG-20260801-001', purchaseOrderNo: 'PO-2026-090', supplierCode: '000001', supplierName: '深圳XX电子有限公司',
    source: SegmentSource.SELF_GENERATED, status: 'UNUSED', generatedAt: '2026-08-01T08:00:00Z',
    items: [
      { materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', startCode: formatTraceCode('32110-G005-0100', '000001', 100000), endCode: formatTraceCode('32110-G005-0100', '000001', 100299), totalCount: 300, usedCount: 0 },
      { materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', startCode: formatTraceCode('32110-G005-0101', '000001', 100300), endCode: formatTraceCode('32110-G005-0101', '000001', 100449), totalCount: 150, usedCount: 0 },
    ] },
  { batchId: 'SEG-20260802-001', purchaseOrderNo: 'PO-2026-093', supplierCode: '000002', supplierName: '东莞YY科技有限公司',
    source: SegmentSource.PO_SYNC, status: 'FULLY_USED', generatedAt: '2026-08-02T10:00:00Z',
    items: [
      { materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', startCode: formatTraceCode('32110-G006-0101', '000002', 100500), endCode: formatTraceCode('32110-G006-0101', '000002', 100699), totalCount: 200, usedCount: 200 },
    ] },
  { batchId: 'SEG-20260803-001', purchaseOrderNo: 'PO-2026-086', supplierCode: '000003', supplierName: '常州ZZ电气有限公司',
    source: SegmentSource.PO_SYNC, status: 'FULLY_USED', generatedAt: '2026-08-03T11:00:00Z',
    items: [
      { materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', startCode: formatTraceCode('32110-G007-0100', '000003', 100700), endCode: formatTraceCode('32110-G007-0100', '000003', 100819), totalCount: 120, usedCount: 120 },
    ] },
  { batchId: 'SEG-20260803-002', purchaseOrderNo: '', supplierCode: '000002', supplierName: '东莞YY科技有限公司',
    source: SegmentSource.APPLY_APPROVED, status: 'FULLY_USED', generatedAt: '2026-08-03T14:00:00Z',
    items: [
      { materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', startCode: formatTraceCode('32110-G007-0103', '000002', 100820), endCode: formatTraceCode('32110-G007-0103', '000002', 100909), totalCount: 90, usedCount: 90 },
    ] },
  { batchId: 'SEG-20260804-001', purchaseOrderNo: 'PO-2026-082', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司',
    source: SegmentSource.PO_SYNC, status: 'FULLY_USED', generatedAt: '2026-08-04T08:00:00Z',
    items: [
      { materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', startCode: formatTraceCode('32110-G009-0100', '000004', 100910), endCode: formatTraceCode('32110-G009-0100', '000004', 101109), totalCount: 200, usedCount: 200 },
    ] },
  { batchId: 'SEG-20260804-002', purchaseOrderNo: 'PO-2026-087', supplierCode: '000002', supplierName: '东莞YY科技有限公司',
    source: SegmentSource.PO_SYNC, status: 'FULLY_USED', generatedAt: '2026-08-04T09:30:00Z',
    items: [
      { materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', startCode: formatTraceCode('32110-G005-0102', '000002', 101110), endCode: formatTraceCode('32110-G005-0102', '000002', 101209), totalCount: 100, usedCount: 100 },
    ] },
  { batchId: 'SEG-20260805-001', purchaseOrderNo: 'PO-2026-094', supplierCode: '000003', supplierName: '常州ZZ电气有限公司',
    source: SegmentSource.APPLY_APPROVED, status: 'FULLY_USED', generatedAt: '2026-08-05T08:00:00Z',
    items: [
      { materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', startCode: formatTraceCode('32110-G006-0102', '000003', 101210), endCode: formatTraceCode('32110-G006-0102', '000003', 101309), totalCount: 100, usedCount: 100 },
    ] },
  { batchId: 'SEG-20260725-001', purchaseOrderNo: '', supplierCode: '000002', supplierName: '东莞YY科技有限公司',
    source: SegmentSource.APPLY_APPROVED, status: 'FULLY_USED', generatedAt: '2026-07-25T10:00:00Z',
    items: [
      { materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', startCode: formatTraceCode('32110-G005-0102', '000002', 101310), endCode: formatTraceCode('32110-G005-0102', '000002', 101459), totalCount: 150, usedCount: 150 },
    ] },
  { batchId: 'SEG-20260720-001', purchaseOrderNo: 'PO-2026-080', supplierCode: '000001', supplierName: '深圳XX电子有限公司',
    source: SegmentSource.PO_SYNC, status: 'UNUSED', generatedAt: '2026-07-20T08:00:00Z',
    items: [
      { materialCode: '32110-G006-0100', materialName: '雅迪电动车电池60V20Ah铅酸', startCode: formatTraceCode('32110-G006-0100', '000001', 101460), endCode: formatTraceCode('32110-G006-0100', '000001', 101559), totalCount: 100, usedCount: 0 },
    ] },
  { batchId: 'SEG-20260806-001', purchaseOrderNo: 'PO-2026-097', supplierCode: '000001', supplierName: '深圳XX电子有限公司',
    source: SegmentSource.PO_SYNC, status: 'UNUSED', generatedAt: '2026-08-06T08:00:00Z',
    items: [
      { materialCode: '32110-G007-0102', materialName: '雅迪电动车控制器72V方波', startCode: formatTraceCode('32110-G007-0102', '000001', 101560), endCode: formatTraceCode('32110-G007-0102', '000001', 101659), totalCount: 100, usedCount: 0 },
    ] },
  { batchId: 'SEG-20260806-002', purchaseOrderNo: 'PO-2026-098', supplierCode: '000005', supplierName: '宁波BB光电有限公司',
    source: SegmentSource.PO_SYNC, status: 'UNUSED', generatedAt: '2026-08-06T10:00:00Z',
    items: [
      { materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', startCode: formatTraceCode('32110-G008-0100', '000005', 101660), endCode: formatTraceCode('32110-G008-0100', '000005', 101809), totalCount: 150, usedCount: 0 },
    ] },
];

/* ===== Segment Applications ===== */
export const mockSegmentApplications: SegmentApplication[] = [
  { applicationId: 'SA-001', supplierCode: '000002', supplierName: '东莞YY科技有限公司', materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', quantity: 60, reason: '码段不足，需补充打印', status: SegmentApplyStatus.APPROVED, approverComment: '同意补号', appliedAt: '2026-08-03T12:00:00Z', approvedAt: '2026-08-03T14:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-002', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', quantity: 45, reason: '新增订单需求', status: SegmentApplyStatus.APPROVED, approverComment: '通过，已生成号段', appliedAt: '2026-08-04T15:00:00Z', approvedAt: '2026-08-05T08:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-003', supplierCode: '000002', supplierName: '东莞YY科技有限公司', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 80, reason: '损耗超标', status: SegmentApplyStatus.APPROVED, approverComment: '同意', appliedAt: '2026-07-24T09:00:00Z', approvedAt: '2026-07-25T10:00:00Z', resubmitCount: 1, history: [
    { quantity: 120, reason: '损耗超标', status: SegmentApplyStatus.REJECTED, approverComment: '数量偏大，请重新评估实际需求', submittedAt: '2026-07-23T14:00:00Z', approvedAt: '2026-07-24T08:00:00Z' },
  ] },
  { applicationId: 'SA-004', supplierCode: '000001', supplierName: '深圳XX电子有限公司', materialCode: '32110-G005-0100', materialName: '雅迪电动车充电器48V20Ah', quantity: 50, reason: '产能不足', status: SegmentApplyStatus.PENDING, approverComment: '', appliedAt: '2026-08-06T08:00:00Z', approvedAt: null, resubmitCount: 0, history: [] },
  { applicationId: 'SA-005', supplierCode: '000004', supplierName: '无锡AA橡塑有限公司', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', quantity: 100, reason: '新增订单', status: SegmentApplyStatus.PENDING, approverComment: '', appliedAt: '2026-08-06T09:00:00Z', approvedAt: null, resubmitCount: 0, history: [] },
  { applicationId: 'SA-006', supplierCode: '000005', supplierName: '宁波BB光电有限公司', materialCode: '32110-G008-0100', materialName: '雅迪电动车LED前大灯总成', quantity: 30, reason: '损耗超标', status: SegmentApplyStatus.PENDING, approverComment: '', appliedAt: '2026-08-06T10:00:00Z', approvedAt: null, resubmitCount: 0, history: [] },
  { applicationId: 'SA-007', supplierCode: '000002', supplierName: '东莞YY科技有限公司', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', quantity: 150, reason: '新增订单', status: SegmentApplyStatus.REJECTED, approverComment: '数量过大，请根据实际需求分批次申请', appliedAt: '2026-08-05T10:00:00Z', approvedAt: '2026-08-05T15:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-008', supplierCode: '000001', supplierName: '深圳XX电子有限公司', materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', quantity: 30, reason: '标签损坏补打', status: SegmentApplyStatus.REJECTED, approverComment: '标签损坏请走补打流程，非号段申请', appliedAt: '2026-08-04T08:00:00Z', approvedAt: '2026-08-04T10:00:00Z', resubmitCount: 0, history: [] },
  { applicationId: 'SA-009', supplierCode: '000003', supplierName: '常州ZZ电气有限公司', materialCode: '32110-G007-0101', materialName: '雅迪电动车控制器72V正弦波', quantity: 40, reason: '新增订单', status: SegmentApplyStatus.WITHDRAWN, approverComment: '', appliedAt: '2026-08-02T08:00:00Z', approvedAt: '2026-08-03T09:00:00Z', resubmitCount: 0, history: [] },
];

/* ===== Print Tasks ===== */
export const mockPrintTasks: PrintTask[] = [
  { taskId: 'PT-20260801-001', segmentBatchId: 'SEG-20260801-001', purchaseOrderNo: 'PO-2026-090', materialCode: '32110-G005-0101', materialName: '雅迪电动车充电器60V20Ah', quantity: 50, startCode: formatTraceCode('32110-G005-0101', '000003', 100300), endCode: formatTraceCode('32110-G005-0101', '000003', 100349), outputMethod: PrintOutput.PRINTER_API, operator: '赵六', operatorRole: UserRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-01T14:00:00Z' },
  { taskId: 'PT-20260802-001', segmentBatchId: 'SEG-20260802-001', purchaseOrderNo: 'PO-2026-093', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', quantity: 80, startCode: formatTraceCode('32110-G006-0101', '000003', 100500), endCode: formatTraceCode('32110-G006-0101', '000003', 100579), outputMethod: PrintOutput.PRINTER_API, operator: '李四', operatorRole: UserRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-02T14:00:00Z' },
  { taskId: 'PT-20260802-002', segmentBatchId: 'SEG-20260802-001', purchaseOrderNo: 'PO-2026-093', materialCode: '32110-G006-0101', materialName: '雅迪电动车电池72V20Ah铅酸', quantity: 40, startCode: formatTraceCode('32110-G006-0101', '000003', 100580), endCode: formatTraceCode('32110-G006-0101', '000003', 100619), outputMethod: PrintOutput.EXCEL_EXPORT, operator: '李四', operatorRole: UserRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-02T16:00:00Z' },
  { taskId: 'PT-20260803-001', segmentBatchId: 'SEG-20260803-001', purchaseOrderNo: 'PO-2026-086', materialCode: '32110-G007-0100', materialName: '雅迪电动车控制器48V/60V通用', quantity: 60, startCode: formatTraceCode('32110-G007-0100', '000003', 100700), endCode: formatTraceCode('32110-G007-0100', '000003', 100759), outputMethod: PrintOutput.PRINTER_API, operator: '赵六', operatorRole: UserRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-03T15:00:00Z' },
  { taskId: 'PT-20260803-002', segmentBatchId: 'SEG-20260803-002', purchaseOrderNo: '', materialCode: '32110-G007-0103', materialName: '雅迪电动车控制器60V智能', quantity: 30, startCode: formatTraceCode('32110-G007-0103', '000003', 100820), endCode: formatTraceCode('32110-G007-0103', '000003', 100849), outputMethod: PrintOutput.PRINTER_API, operator: '李四', operatorRole: UserRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-03T16:00:00Z' },
  { taskId: 'PT-20260804-001', segmentBatchId: 'SEG-20260804-001', purchaseOrderNo: 'PO-2026-082', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', quantity: 100, startCode: formatTraceCode('32110-G009-0100', '000003', 100910), endCode: formatTraceCode('32110-G009-0100', '000003', 101009), outputMethod: PrintOutput.PRINTER_API, operator: '赵六', operatorRole: UserRole.ADMIN, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-04T10:00:00Z' },
  { taskId: 'PT-20260804-002', segmentBatchId: 'SEG-20260804-002', purchaseOrderNo: 'PO-2026-087', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 40, startCode: formatTraceCode('32110-G005-0102', '000003', 101110), endCode: formatTraceCode('32110-G005-0102', '000003', 101149), outputMethod: PrintOutput.EXCEL_EXPORT, operator: '李四', operatorRole: UserRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-04T14:00:00Z' },
  { taskId: 'PT-20260805-001', segmentBatchId: 'SEG-20260805-001', purchaseOrderNo: 'PO-2026-094', materialCode: '32110-G006-0102', materialName: '雅迪电动车锂电池48V24Ah', quantity: 45, startCode: formatTraceCode('32110-G006-0102', '000003', 101210), endCode: formatTraceCode('32110-G006-0102', '000003', 101254), outputMethod: PrintOutput.PRINTER_API, operator: '王五', operatorRole: UserRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-08-05T10:00:00Z' },
  { taskId: 'PT-20260806-001', segmentBatchId: 'SEG-20260804-001', purchaseOrderNo: 'PO-2026-082', materialCode: '32110-G009-0100', materialName: '雅迪电动车轮胎3.00-10真空胎', quantity: 50, startCode: formatTraceCode('32110-G009-0100', '000003', 101010), endCode: formatTraceCode('32110-G009-0100', '000003', 101059), outputMethod: PrintOutput.PRINTER_API, operator: '赵六', operatorRole: UserRole.ADMIN, status: PrintTaskStatus.CREATED, createdAt: '2026-08-06T08:00:00Z' },
  { taskId: 'PT-20260730-001', segmentBatchId: 'SEG-20260725-001', purchaseOrderNo: '', materialCode: '32110-G005-0102', materialName: '雅迪电动车充电器72V20Ah', quantity: 50, startCode: formatTraceCode('32110-G005-0102', '000003', 101310), endCode: formatTraceCode('32110-G005-0102', '000003', 101359), outputMethod: PrintOutput.PRINTER_API, operator: '李四', operatorRole: UserRole.SUPPLIER, status: PrintTaskStatus.COMPLETED, createdAt: '2026-07-30T09:00:00Z' },
];

/* ===== Verification Events ===== */
export const mockVerificationEvents: VerificationEvent[] = (() => {
  const events: VerificationEvent[] = [];
  let id = 1;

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

  const roles = [VerifyRole.CONSUMER, VerifyRole.DEALER, VerifyRole.SERVICE_MANAGER];
  const verifiedCodes = mockTraceCodes.filter(c =>
    [TraceCodeStatus.OUTBOUND, TraceCodeStatus.VERIFIED].includes(c.status)
  );

  // Normal verifications for VERIFIED codes
  for (let i = 0; i < Math.min(30, verifiedCodes.length); i++) {
    const code = verifiedCodes[i];
    const loc = scanLocations[i % scanLocations.length];
    events.push({
      eventId: `VER-${String(id++).padStart(4, '0')}`,
      traceCode: code.code,
      verifyRole: roles[i % 3],
      result: VerifyResult.NORMAL,
      province: loc.province,
      city: loc.city,
      deviceId: `DEV-iPhone-${String(i).padStart(3, '0')}`,
      verifiedAt: `2026-08-0${(i % 7) + 1}T${String(8 + (i % 12)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00Z`,
    });
  }

  // Suspicious verifications (diversion - city mismatch)
  for (let i = 0; i < 15; i++) {
    const code = verifiedCodes[(i + 10) % verifiedCodes.length];
    const shipLoc = scanLocations[i % scanLocations.length];
    const scanLoc = scanLocations[(i + 3) % scanLocations.length];
    events.push({
      eventId: `VER-${String(id++).padStart(4, '0')}`,
      traceCode: code.code,
      verifyRole: roles[i % 3],
      result: VerifyResult.SUSPECT_DIVERSION,
      province: scanLoc.province,
      city: scanLoc.city,
      deviceId: `DEV-Android-${String(i).padStart(3, '0')}`,
      verifiedAt: `2026-08-0${(i % 5) + 3}T${String(10 + (i % 10)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:00Z`,
    });
  }

  // Private sale suspicions (printed but no outbound record, yet there's a verification)
  const printedCodes = mockTraceCodes.filter(c => c.status === TraceCodeStatus.PRINTED);
  for (let i = 0; i < 10; i++) {
    const code = printedCodes[i % printedCodes.length];
    const loc = scanLocations[i % scanLocations.length];
    events.push({
      eventId: `VER-${String(id++).padStart(4, '0')}`,
      traceCode: code.code,
      verifyRole: [VerifyRole.CONSUMER, VerifyRole.DEALER][i % 2],
      result: VerifyResult.SUSPECT_PRIVATE_SALE,
      province: loc.province,
      city: loc.city,
      deviceId: `DEV-Android-${String(i).padStart(3, '0')}`,
      verifiedAt: `2026-08-06T${String(8 + i).padStart(2, '0')}:${String(i * 3).padStart(2, '0')}:00Z`,
    });
  }

  return events;
})();

/* ===== Anomaly Records (对齐旧版 InspectionLedger 字段) ===== */
export const mockAnomalyRecords: AnomalyRecord[] = (() => {
  const records: AnomalyRecord[] = [];
  const today = '20260807';
  const yesterday = '20260806';

  const matInfo = (code: string) => {
    const m = mockMaterials.find(mt => code.startsWith(mt.materialCode));
    const s = mockSuppliers.find(sp => code.split('.')[1] && code.split('.')[1].startsWith(sp.supplierCode));
    return {
      materialCode: m?.materialCode || code.split('.')[0] || '32110-G005-0100',
      partName: m?.materialName || code.split('.')[0] || '未知配件',
      category: m?.category || '未知',
      supplierName: s?.supplierName || code.split('.')[1] || '未知供应商',
    };
  };

  const provinceCityMap: { province: string; city: string; dealer: string }[] = [
    { province: '江苏省', city: '南京市', dealer: '南京江宁雅迪专卖店' },
    { province: '江苏省', city: '苏州市', dealer: '苏州工业园区雅迪旗舰店' },
    { province: '江苏省', city: '无锡市', dealer: '无锡滨湖雅迪专卖店' },
    { province: '浙江省', city: '杭州市', dealer: '杭州西湖雅迪专卖店' },
    { province: '浙江省', city: '宁波市', dealer: '宁波海曙雅迪旗舰店' },
    { province: '上海市', city: '上海市', dealer: '上海浦东雅迪旗舰店' },
    { province: '安徽省', city: '合肥市', dealer: '合肥蜀山雅迪专卖店' },
    { province: '山东省', city: '济南市', dealer: '济南历下雅迪专卖店' },
  ];

  const scanAccounts = ['user_zhangwei', 'user_liming', 'user_wangfang', 'dealer_nj001', 'dealer_sz002', 'consumer_app_01', 'service_wx001'];
  const checkerRoles = [CheckerRole.CONSUMER, CheckerRole.DEALER, CheckerRole.SERVICE_MANAGER, CheckerRole.CONSUMER, CheckerRole.DEALER];
  const statuses = [AnomalyStatus.PENDING, AnomalyStatus.PENDING, AnomalyStatus.PENDING, AnomalyStatus.PROCESSING, AnomalyStatus.PROCESSING, AnomalyStatus.CLOSED, AnomalyStatus.PENDING, AnomalyStatus.PENDING, AnomalyStatus.PROCESSING, AnomalyStatus.CLOSED];

  // Supplier private sale records (8)
  const privateSaleEvents = mockVerificationEvents.filter(e => e.result === VerifyResult.SUSPECT_PRIVATE_SALE);
  for (let i = 0; i < 8; i++) {
    const event = privateSaleEvents[i % privateSaleEvents.length];
    if (!event) continue;
    const info = matInfo(event.traceCode);
    const loc = provinceCityMap[i % provinceCityMap.length];
    const date = i < 6 ? today : yesterday;

    records.push({
      recordId: `YD-${date}-${String(i + 1).padStart(6, '0')}`,
      anomalyType: InspectionType.SUPPLIER_PRIVATE_SALE,
      traceCode: event.traceCode,
      materialCode: info.materialCode,
      partName: info.partName,
      category: info.category,
      supplierName: info.supplierName,
      dealerName: null,
      scanAccount: scanAccounts[i % scanAccounts.length],
      scanProvince: loc.province,
      scanCity: loc.city,
      receiveProvince: null,
      receiveCity: null,
      checkTime: `2026-08-0${(i % 7) + 1}T${String(8 + (i % 12)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:00Z`,
      checkerRole: checkerRoles[i % checkerRoles.length],
      activationStatus: i < 8 ? ActivationStatus.ACTIVE : ActivationStatus.INACTIVE,
      createdAt: event.verifiedAt,
      status: statuses[i % statuses.length],
      remark: statuses[i % statuses.length] === AnomalyStatus.CLOSED ? '已联系供应商确认，确属违规私售' : '',
    });
  }

  // Channel diversion records (8)
  const diversionEvents = mockVerificationEvents.filter(e => e.result === VerifyResult.SUSPECT_DIVERSION);
  for (let i = 0; i < 8; i++) {
    const event = diversionEvents[i % diversionEvents.length];
    if (!event) continue;
    const info = matInfo(event.traceCode);
    const shipLoc = provinceCityMap[i % provinceCityMap.length];
    const scanLoc = provinceCityMap[(i + 3) % provinceCityMap.length];
    const date = i < 6 ? today : yesterday;

    records.push({
      recordId: `YD-${date}-${String(i + 9).padStart(6, '0')}`,
      anomalyType: InspectionType.CHANNEL_DIVERSION,
      traceCode: event.traceCode,
      materialCode: info.materialCode,
      partName: info.partName,
      category: info.category,
      supplierName: info.supplierName,
      dealerName: shipLoc.dealer,
      scanAccount: scanAccounts[(i + 2) % scanAccounts.length],
      scanProvince: scanLoc.province,
      scanCity: scanLoc.city,
      receiveProvince: shipLoc.province,
      receiveCity: shipLoc.city,
      checkTime: `2026-08-0${(i % 5) + 3}T${String(10 + (i % 10)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}:00Z`,
      checkerRole: checkerRoles[(i + 1) % checkerRoles.length],
      activationStatus: ActivationStatus.ACTIVE,
      createdAt: event.verifiedAt,
      status: statuses[(i + 3) % statuses.length],
      remark: statuses[(i + 3) % statuses.length] === AnomalyStatus.CLOSED ? '经核实为经销商跨区域销售' : '',
    });
  }

  return records.sort((a, b) => b.checkTime.localeCompare(a.checkTime));
})();

/* ===== Special Case Reports (特殊情况上报审核) ===== */
export const mockSpecialCaseReports: SpecialCaseReport[] = (() => {
  const typeSeq: SpecialType[] = [
    SpecialType.LOGISTICS_ERROR, SpecialType.GIFT_TRANSFER, SpecialType.AFTERMARKET_REPLACE, SpecialType.OTHER,
    SpecialType.LOGISTICS_ERROR, SpecialType.GIFT_TRANSFER, SpecialType.AFTERMARKET_REPLACE, SpecialType.OTHER,
    SpecialType.LOGISTICS_ERROR, SpecialType.OTHER,
  ];
  const reporters = ['张明', '李强', '王芳', '赵刚', '陈伟'];
  const statusSeq: AuditStatus[] = [
    AuditStatus.PENDING_AUDIT, AuditStatus.PENDING_AUDIT, AuditStatus.PENDING_AUDIT, AuditStatus.PENDING_AUDIT, AuditStatus.PENDING_AUDIT,
    AuditStatus.APPROVED, AuditStatus.APPROVED, AuditStatus.APPROVED,
    AuditStatus.REJECTED, AuditStatus.REJECTED,
  ];
  const descByType: Record<SpecialType, string> = {
    [SpecialType.LOGISTICS_ERROR]: '物流中转错误导致发往错误城市，物流公司已出具错发证明',
    [SpecialType.GIFT_TRANSFER]: '因促销/年会活动将配件作为赠品调拨，有内部审批单可证明',
    [SpecialType.AFTERMARKET_REPLACE]: '质保期内出现质量问题，售后检测确认后完成换件处理',
    [SpecialType.OTHER]: '经销商门店搬迁/应急调货等合理情形，已提交相应证明材料',
  };
  const attachmentsByType: Record<SpecialType, string[]> = {
    [SpecialType.LOGISTICS_ERROR]: ['物流错发证明.jpg', '快递单号截图.png'],
    [SpecialType.GIFT_TRANSFER]: ['调拨审批单.pdf', '活动方案.pdf'],
    [SpecialType.AFTERMARKET_REPLACE]: ['售后工单.pdf', '客户签收单.jpg'],
    [SpecialType.OTHER]: ['工商变更登记.pdf', '调货审批单.pdf'],
  };

  // 从异常台账中取真实溯源码，保证「详情」能跳到真实轨迹
  const source = mockAnomalyRecords.slice(0, typeSeq.length);

  return source.map((rec, i) => {
    const status = statusSeq[i];
    const isAudited = status !== AuditStatus.PENDING_AUDIT;
    const day = String(7 - (i % 4)).padStart(2, '0');
    return {
      reportId: `SP-202608${day}-${String(i + 1).padStart(6, '0')}`,
      traceCode: rec.traceCode,
      reporterName: reporters[i % reporters.length],
      reportTime: `2026-08-${day}T${String(9 + (i % 9)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}:00Z`,
      specialType: typeSeq[i],
      description: descByType[typeSeq[i]],
      attachments: attachmentsByType[typeSeq[i]],
      auditStatus: status,
      auditComment: status === AuditStatus.APPROVED
        ? '材料齐全，情况属实，予以通过。关联台账已自动关闭'
        : status === AuditStatus.REJECTED
          ? '证明材料不全或所述情况不符合认定标准，请补充材料后重新提交'
          : '',
      auditorName: isAudited ? (i % 2 === 0 ? '管理员A' : '管理员B') : '',
      auditTime: isAudited ? `2026-08-${day}T15:00:00Z` : null,
    };
  });
})();

/* ===== Nodes ===== */
export const mockNodes: Node[] = [
  // 供应商节点 (5)
  { nodeCode: 'SUP-001', nodeType: NodeType.SUPPLIER, name: '深圳XX电子有限公司', contactPerson: '张三', contactPhone: '138****1234', authorizedMaterialCount: 4, lastPermissionUpdatedAt: '2026-08-05T10:00:00Z' },
  { nodeCode: 'SUP-002', nodeType: NodeType.SUPPLIER, name: '东莞YY科技有限公司', contactPerson: '李四', contactPhone: '139****2345', authorizedMaterialCount: 5, lastPermissionUpdatedAt: '2026-08-06T09:00:00Z' },
  { nodeCode: 'SUP-003', nodeType: NodeType.SUPPLIER, name: '常州ZZ电气有限公司', contactPerson: '王五', contactPhone: '137****3456', authorizedMaterialCount: 3, lastPermissionUpdatedAt: '2026-08-04T14:00:00Z' },
  { nodeCode: 'SUP-004', nodeType: NodeType.SUPPLIER, name: '无锡AA橡塑有限公司', contactPerson: '赵六', contactPhone: '136****4567', authorizedMaterialCount: 2, lastPermissionUpdatedAt: '2026-08-03T11:00:00Z' },
  { nodeCode: 'SUP-005', nodeType: NodeType.SUPPLIER, name: '宁波BB光电有限公司', contactPerson: '钱七', contactPhone: '135****5678', authorizedMaterialCount: 3, lastPermissionUpdatedAt: '2026-08-05T16:00:00Z' },
  // 基地节点 (5)
  { nodeCode: 'BASE-WX-01', nodeType: NodeType.BASE, name: '无锡基地', contactPerson: '周八', contactPhone: '133****6789', authorizedMaterialCount: 8, lastPermissionUpdatedAt: '2026-08-07T08:00:00Z' },
  { nodeCode: 'BASE-SZ-01', nodeType: NodeType.BASE, name: '深圳基地', contactPerson: '吴九', contactPhone: '132****7890', authorizedMaterialCount: 5, lastPermissionUpdatedAt: '2026-08-06T10:00:00Z' },
  { nodeCode: 'BASE-CZ-01', nodeType: NodeType.BASE, name: '常州基地', contactPerson: '郑十', contactPhone: '131****8901', authorizedMaterialCount: 6, lastPermissionUpdatedAt: '2026-08-04T15:00:00Z' },
  { nodeCode: 'BASE-TJ-01', nodeType: NodeType.BASE, name: '天津基地', contactPerson: '孙一', contactPhone: '130****9012', authorizedMaterialCount: 4, lastPermissionUpdatedAt: '2026-08-05T12:00:00Z' },
  { nodeCode: 'BASE-NB-01', nodeType: NodeType.BASE, name: '宁波基地', contactPerson: '刘二', contactPhone: '129****0123', authorizedMaterialCount: 0, lastPermissionUpdatedAt: '2026-08-02T09:00:00Z' },
];

/* ===== Node Material Permissions ===== */
export const mockNodeMaterialPermissions: NodeMaterialPermission[] = (() => {
  const perms: NodeMaterialPermission[] = [];
  let id = 1;

  // Supplier permissions — nodeCode matches supplierCode for lookup
  const supMatMap: Record<string, string[]> = {
    '000001': ['32110-G005-0100', '32110-G005-0101', '32110-G006-0100', '32110-G007-0102'],
    '000002': ['32110-G005-0102', '32110-G005-0103', '32110-G006-0101', '32110-G007-0103', '32110-G005-0100'],
    '000003': ['32110-G006-0102', '32110-G006-0103', '32110-G007-0100'],
    '000004': ['32110-G009-0100', '32110-G009-0101'],
    '000005': ['32110-G008-0100', '32110-G008-0101', '32110-G008-0102'],
  };

  Object.entries(supMatMap).forEach(([nodeCode, matCodes]) => {
    matCodes.forEach((matCode, idx) => {
      const mat = mockMaterials.find(m => m.materialCode === matCode);
      perms.push({
        nodeCode,
        materialCode: matCode,
        materialName: mat?.materialName || matCode,
        permissionStatus: idx < (matCodes.length - 1) ? PermissionStatus.AUTHORIZED : (id % 3 === 0 ? PermissionStatus.AUTHORIZED : PermissionStatus.UNAUTHORIZED),
        grantedAt: `2026-08-0${(idx % 5) + 1}T10:00:00Z`,
        operatorName: '赵六',
      });
      id++;
    });
  });

  // Base permissions
  const baseMatMap: Record<string, string[]> = {
    'BASE-WX-01': ['32110-G005-0100', '32110-G005-0101', '32110-G006-0100', '32110-G006-0101', '32110-G007-0100', '32110-G009-0100', '32110-G009-0101', '32110-G009-0102'],
    'BASE-SZ-01': ['32110-G005-0100', '32110-G005-0101', '32110-G006-0100', '32110-G007-0101', '32110-G007-0102'],
    'BASE-CZ-01': ['32110-G006-0102', '32110-G006-0103', '32110-G007-0100', '32110-G007-0101', '32110-G008-0100', '32110-G008-0101'],
    'BASE-TJ-01': ['32110-G005-0102', '32110-G005-0103', '32110-G009-0100', '32110-G009-0103'],
    'BASE-NB-01': [],
  };

  Object.entries(baseMatMap).forEach(([nodeCode, matCodes]) => {
    matCodes.forEach((matCode, idx) => {
      const mat = mockMaterials.find(m => m.materialCode === matCode);
      perms.push({
        nodeCode,
        materialCode: matCode,
        materialName: mat?.materialName || matCode,
        permissionStatus: PermissionStatus.AUTHORIZED,
        grantedAt: `2026-08-0${(idx % 5) + 1}T10:00:00Z`,
        operatorName: '赵六',
      });
      id++;
    });
  });

  return perms;
})();

/* ===== Sync trace code statuses with verification events ===== */
(function syncVerifiedStatuses() {
  const verifiedCodeSet = new Set(
    mockVerificationEvents
      .filter(e => !e.traceCode.startsWith('INVALID-CODE-'))
      .map(e => e.traceCode)
  );
  for (const tc of mockTraceCodes) {
    if (verifiedCodeSet.has(tc.code) && tc.status !== TraceCodeStatus.VERIFIED) {
      (tc as any).status = TraceCodeStatus.VERIFIED;
    }
  }
})();
