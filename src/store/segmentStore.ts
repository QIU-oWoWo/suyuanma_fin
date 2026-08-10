import { create } from 'zustand';
import {
  mockPurchaseOrders, mockSegmentBatches, mockTraceCodes, mockSegmentApplications,
} from '../mock/data';
import {
  PurchaseOrder, SegmentBatch, TraceCode, SegmentApplication,
  AllocationMethod, TraceCodeStatus, SegmentApplyStatus,
} from '../types';

interface SegmentState {
  purchaseOrders: PurchaseOrder[];
  segmentBatches: SegmentBatch[];
  traceCodes: TraceCode[];
  applications: SegmentApplication[];

  // PO operations
  updateAllocationMethod: (poNo: string, method: AllocationMethod) => void;
  getPOByNo: (poNo: string) => PurchaseOrder | undefined;

  // Segment batch operations
  getBatchesByPO: (poNo: string) => SegmentBatch[];
  getAvailableCodes: (materialCode: string, supplierCode: string) => TraceCode[];

  // Application operations
  submitApplication: (app: Omit<SegmentApplication, 'applicationId' | 'status' | 'approverComment' | 'approvedAt' | 'resubmitCount' | 'history'>) => void;
  resubmitApplication: (appId: string, quantity: number, reason: string) => void;
  withdrawApplication: (appId: string) => void;
  approveApplication: (appId: string, comment: string) => void;
  rejectApplication: (appId: string, comment: string) => void;

  // Code operations
  markCodesAsPrinted: (codes: string[]) => void;

  // Batch usage tracking
  updateBatchUsedCount: (materialCode: string, startCode: string, quantity: number) => void;
  getBatchesByMaterial: (materialCode: string, supplierCode?: string, purchaseOrderNo?: string) => SegmentBatch[];
}

export const useSegmentStore = create<SegmentState>((set, get) => ({
  purchaseOrders: [...mockPurchaseOrders],
  segmentBatches: [...mockSegmentBatches],
  traceCodes: [...mockTraceCodes],
  applications: [...mockSegmentApplications],

  updateAllocationMethod: (poNo, method) => {
    set((state) => ({
      purchaseOrders: state.purchaseOrders.map((po) =>
        po.purchaseOrderNo === poNo ? { ...po, allocationMethod: method } : po
      ),
      segmentBatches: state.segmentBatches.map((sb) =>
        sb.purchaseOrderNo === poNo && sb.allocationMethod === AllocationMethod.UNALLOCATED
          ? { ...sb, allocationMethod: method }
          : sb
      ),
    }));
  },

  getPOByNo: (poNo) => {
    return get().purchaseOrders.find((po) => po.purchaseOrderNo === poNo);
  },

  getBatchesByPO: (poNo) => {
    return get().segmentBatches.filter((sb) => sb.purchaseOrderNo === poNo);
  },

  getAvailableCodes: (materialCode, supplierCode) => {
    return get().traceCodes.filter(
      (c) =>
        c.materialCode === materialCode &&
        c.supplierCode === supplierCode &&
        c.status === TraceCodeStatus.GENERATED
    );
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
    const state = get();
    const app = state.applications.find((a) => a.applicationId === appId);
    if (!app || app.resubmitCount >= 1) return;

    set((s) => ({
      applications: s.applications.map((a) =>
        a.applicationId === appId
          ? {
              ...a,
              // 将当前数据推入 history
              history: [
                ...a.history,
                {
                  quantity: a.quantity,
                  reason: a.reason,
                  status: a.status,
                  approverComment: a.approverComment,
                  submittedAt: a.appliedAt,
                  approvedAt: a.approvedAt,
                },
              ],
              // 更新为新数据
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
    const app = get().applications.find((a) => a.applicationId === appId);
    if (!app) return;

    set((state) => ({
      applications: state.applications.map((a) =>
        a.applicationId === appId
          ? { ...a, status: SegmentApplyStatus.APPROVED, approverComment: comment, approvedAt: new Date().toISOString() }
          : a
      ),
    }));

    // 审批通过后自动生成号段批次（补号池，不关联采购单）
    const batchId = `SEG-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Math.random()).slice(2, 8)}`;
    const newBatch: SegmentBatch = {
      batchId,
      purchaseOrderNo: '',
      materialCode: app.materialCode,
      supplierCode: app.supplierCode,
      startCode: `${app.materialCode}.${app.supplierCode}.${String(Date.now()).slice(-9)}`,
      endCode: `${app.materialCode}.${app.supplierCode}.${String(Date.now() + app.quantity).slice(-9)}`,
      totalCount: app.quantity,
      usedCount: 0,
      allocationMethod: AllocationMethod.SYNC_WITH_PO,
      status: 'UNUSED',
      generatedAt: new Date().toISOString(),
    };
    set((state) => ({
      segmentBatches: [...state.segmentBatches, newBatch],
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

  markCodesAsPrinted: (codes) => {
    const now = new Date().toISOString();
    set((state) => ({
      traceCodes: state.traceCodes.map((c) =>
        codes.includes(c.traceCode)
          ? { ...c, status: TraceCodeStatus.PRINTED, printedAt: now }
          : c
      ),
    }));
  },

  updateBatchUsedCount: (materialCode, startCode, quantity) => {
    set((state) => ({
      segmentBatches: state.segmentBatches.map((b) => {
        // 匹配：同物料编码 + startCode 在号段范围内
        if (b.materialCode === materialCode && startCode >= b.startCode && startCode <= b.endCode) {
          const newUsed = b.usedCount + quantity;
          return {
            ...b,
            usedCount: Math.min(newUsed, b.totalCount),
            status: newUsed >= b.totalCount ? 'FULLY_USED' as const : newUsed > 0 ? 'PARTIAL_USED' as const : b.status,
          };
        }
        return b;
      }),
    }));
  },

  getBatchesByMaterial: (materialCode, supplierCode, purchaseOrderNo) => {
    return get().segmentBatches.filter((b) => {
      if (b.materialCode !== materialCode) return false;
      if (supplierCode && b.supplierCode !== supplierCode) return false;
      if (purchaseOrderNo !== undefined && b.purchaseOrderNo !== purchaseOrderNo) return false;
      return true;
    });
  },
}));
