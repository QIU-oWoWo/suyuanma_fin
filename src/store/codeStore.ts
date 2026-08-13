import { create } from 'zustand';
import {
  mockTraceCodes, mockSegmentBatches, mockSegmentApplications,
  mockCodeGenerationBatches, mockPrintTasks, mockMaterials, mockSuppliers,
} from '../mock/data';
import {
  TraceCode, SegmentBatch, SegmentBatchItem, SegmentApplication, CodeGenerationBatch, PrintTask,
  TraceCodeStatus, SegmentSource, SegmentApplyStatus,
  PrintOutput, PrintTaskStatus, UserRole,
} from '../types';

/**
 * 溯源码编码规范：{物料编码}.{供应商编码(6位hex)}.{序列号(9位hex)}
 */
function formatTraceCode(materialCode: string, supplierCode: string, sequence: number): string {
  const supplierNum = parseInt(supplierCode, 10);
  const supplierHex = supplierNum.toString(16).toUpperCase().padStart(6, '0');
  const seqHex = sequence.toString(16).toUpperCase().padStart(9, '0');
  return `${materialCode}.${supplierHex}.${seqHex}`;
}

/** 生成号段批次ID：SEG-YYYYMMDD-NNN（每日独立序号，3位补零） */
function generateBatchId(existingBatches: SegmentBatch[]): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `SEG-${dateStr}`;
  const todayCount = existingBatches.filter(b => b.batchId.startsWith(prefix)).length;
  return `${prefix}-${String(todayCount + 1).padStart(3, '0')}`;
}

interface CodeState {
  traceCodes: TraceCode[];
  segmentBatches: SegmentBatch[];
  applications: SegmentApplication[];
  codeGenerationBatches: CodeGenerationBatch[];
  printTasks: PrintTask[];

  generateCodes: (materialCode: string, count: number, poNo?: string) => CodeGenerationBatch;

  submitApplication: (app: Omit<SegmentApplication, 'applicationId' | 'status' | 'approverComment' | 'approvedAt' | 'resubmitCount' | 'history'>) => void;
  resubmitApplication: (appId: string, quantity: number, reason: string) => void;
  withdrawApplication: (appId: string) => void;

  approveApplication: (appId: string, comment: string) => void;
  rejectApplication: (appId: string, comment: string) => void;

  markAsPrinted: (batchId: string, materialCode: string, quantity: number) => void;
  createPrintTask: (task: Omit<PrintTask, 'taskId' | 'status' | 'createdAt'>) => void;

  getBatchesBySupplier: (supplierCode: string) => SegmentBatch[];
  getAvailableBatches: (supplierCode?: string) => SegmentBatch[];
}

/** Compute batch status from items */
function batchStatus(items: SegmentBatchItem[]): SegmentBatch['status'] {
  const allUsed = items.every(i => i.usedCount >= i.totalCount);
  if (allUsed) return 'FULLY_USED';
  const anyUsed = items.some(i => i.usedCount > 0);
  return anyUsed ? 'PARTIAL_USED' : 'UNUSED';
}

export const useCodeStore = create<CodeState>((set, get) => ({
  traceCodes: [...mockTraceCodes],
  segmentBatches: [...mockSegmentBatches],
  applications: [...mockSegmentApplications],
  codeGenerationBatches: [...mockCodeGenerationBatches],
  printTasks: [...mockPrintTasks],

  generateCodes: (materialCode, count, poNo?) => {
    const mat = mockMaterials.find(m => m.materialCode === materialCode);
    const supplierCode = mat?.supplierCode || '000001';
    const supplierName = mat?.supplierName || '';
    const materialName = mat?.materialName || materialCode;

    const batchNo = `GEN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(get().codeGenerationBatches.length + 1).padStart(3, '0')}`;
    const baseSeed = Date.now() % 1000000;

    const startCode = formatTraceCode(materialCode, supplierCode, baseSeed);
    const endCode = formatTraceCode(materialCode, supplierCode, baseSeed + count - 1);

    const batch: CodeGenerationBatch = {
      batchNo,
      materialCode,
      materialName,
      supplierCode,
      supplierName,
      startCode,
      endCode,
      totalCount: count,
      purchaseOrderNo: poNo || null,
      operator: '赵六',
      generatedAt: new Date().toISOString(),
    };

    const codes: TraceCode[] = [];
    const now = new Date().toISOString();
    for (let i = 0; i < count; i++) {
      codes.push({
        code: formatTraceCode(materialCode, supplierCode, baseSeed + i),
        materialCode,
        materialName,
        supplierCode,
        generationBatchNo: batchNo,
        status: TraceCodeStatus.GENERATED,
        allocationMethod: SegmentSource.SELF_GENERATED,
        printTaskId: null,
        outboundRecordId: null,
        currentCity: null,
        createdAt: now,
        updatedAt: now,
      });
    }

    const segBatch: SegmentBatch = {
      batchId: generateBatchId(get().segmentBatches),
      purchaseOrderNo: poNo || '',
      supplierCode,
      supplierName,
      items: [{ materialCode, materialName, startCode, endCode, totalCount: count, usedCount: 0 }],
      source: SegmentSource.SELF_GENERATED,
      status: 'UNUSED',
      generatedAt: now,
    };

    set((state) => ({
      codeGenerationBatches: [batch, ...state.codeGenerationBatches],
      traceCodes: [...codes, ...state.traceCodes],
      segmentBatches: [segBatch, ...state.segmentBatches],
    }));

    return batch;
  },

  submitApplication: (app) => {
    const newApp: SegmentApplication = {
      ...app,
      applicationId: `SA-${String(Date.now()).slice(-6)}`,
      status: SegmentApplyStatus.PENDING,
      approverComment: '',
      approvedAt: null,
      resubmitCount: 0,
      history: [],
    };
    set((state) => ({
      applications: [newApp, ...state.applications],
    }));
  },

  resubmitApplication: (appId, quantity, reason) => {
    const app = get().applications.find(a => a.applicationId === appId);
    if (!app || app.resubmitCount >= 1) return;

    set((s) => ({
      applications: s.applications.map((a) =>
        a.applicationId === appId
          ? {
              ...a,
              history: [
                ...a.history,
                { quantity: a.quantity, reason: a.reason, status: a.status, approverComment: a.approverComment, submittedAt: a.appliedAt, approvedAt: a.approvedAt },
              ],
              quantity,
              reason,
              status: SegmentApplyStatus.PENDING,
              approverComment: '',
              approvedAt: null,
              appliedAt: new Date().toISOString(),
              resubmitCount: a.resubmitCount + 1,
            }
          : a
      ),
    }));
  },

  withdrawApplication: (appId) => {
    set((state) => ({
      applications: state.applications.map((a) =>
        a.applicationId === appId && a.status === SegmentApplyStatus.PENDING
          ? { ...a, status: SegmentApplyStatus.WITHDRAWN, approvedAt: new Date().toISOString() }
          : a
      ),
    }));
  },

  approveApplication: (appId, comment) => {
    const app = get().applications.find(a => a.applicationId === appId);
    if (!app) return;

    const now = new Date().toISOString();
    const batchId = generateBatchId(get().segmentBatches);
    const baseSeed = Date.now() % 1000000;

    const startCode = formatTraceCode(app.materialCode, app.supplierCode, baseSeed);
    const endCode = formatTraceCode(app.materialCode, app.supplierCode, baseSeed + app.quantity - 1);

    const codes: TraceCode[] = [];
    for (let i = 0; i < app.quantity; i++) {
      codes.push({
        code: formatTraceCode(app.materialCode, app.supplierCode, baseSeed + i),
        materialCode: app.materialCode,
        materialName: app.materialName,
        supplierCode: app.supplierCode,
        generationBatchNo: batchId,
        status: TraceCodeStatus.ALLOCATED,
        allocationMethod: SegmentSource.APPLY_APPROVED,
        printTaskId: null,
        outboundRecordId: null,
        currentCity: null,
        createdAt: now,
        updatedAt: now,
      });
    }

    const newBatch: SegmentBatch = {
      batchId,
      purchaseOrderNo: '',
      supplierCode: app.supplierCode,
      supplierName: app.supplierName,
      items: [{
        materialCode: app.materialCode,
        materialName: app.materialName,
        startCode,
        endCode,
        totalCount: app.quantity,
        usedCount: 0,
      }],
      source: SegmentSource.APPLY_APPROVED,
      status: 'UNUSED',
      generatedAt: now,
    };

    set((state) => ({
      applications: state.applications.map((a) =>
        a.applicationId === appId
          ? { ...a, status: SegmentApplyStatus.APPROVED, approverComment: comment, approvedAt: now }
          : a
      ),
      segmentBatches: [...state.segmentBatches, newBatch],
      traceCodes: [...codes, ...state.traceCodes],
    }));
  },

  rejectApplication: (appId, comment) => {
    set((state) => ({
      applications: state.applications.map((a) =>
        a.applicationId === appId
          ? { ...a, status: SegmentApplyStatus.REJECTED, approverComment: comment, approvedAt: new Date().toISOString() }
          : a
      ),
    }));
  },

  markAsPrinted: (batchId, materialCode, quantity) => {
    set((state) => ({
      segmentBatches: state.segmentBatches.map((b) => {
        if (b.batchId !== batchId) return b;
        const items = b.items.map(item => {
          if (item.materialCode !== materialCode) return item;
          const newUsed = Math.min(item.usedCount + quantity, item.totalCount);
          return { ...item, usedCount: newUsed };
        });
        return { ...b, items, status: batchStatus(items) };
      }),
    }));
  },

  createPrintTask: (task) => {
    const newTask: PrintTask = {
      ...task,
      taskId: `PT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(get().printTasks.length + 1).padStart(3, '0')}`,
      status: PrintTaskStatus.CREATED,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ printTasks: [newTask, ...state.printTasks] }));
    setTimeout(() => {
      set((state) => ({
        printTasks: state.printTasks.map((t) =>
          t.taskId === newTask.taskId ? { ...t, status: PrintTaskStatus.COMPLETED } : t
        ),
      }));
    }, 500);
  },

  getBatchesBySupplier: (supplierCode) => {
    return get().segmentBatches.filter(b => b.supplierCode === supplierCode);
  },

  getAvailableBatches: (supplierCode?) => {
    let batches = get().segmentBatches.filter(b => b.items.some(i => i.usedCount < i.totalCount));
    if (supplierCode) batches = batches.filter(b => b.supplierCode === supplierCode);
    return batches;
  },
}));
