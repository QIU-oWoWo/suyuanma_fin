import { create } from 'zustand';
import { mockTraceCodes, mockMaterials, mockActivationEvents, mockVerificationEvents } from '../mock/data';
import { TraceCode, ActivationEvent, VerificationEvent, TraceCodeStatus } from '../types';

export interface TraceQueryResult {
  traceCode: TraceCode | null;
  materialName: string;
  category: string;
  activationEvents: ActivationEvent[];
  verificationEvents: VerificationEvent[];
}

interface TraceState {
  /* ===== 可变数据（中央数据源） ===== */
  traceCodes: TraceCode[];
  activationEvents: ActivationEvent[];
  verificationEvents: VerificationEvent[];

  /* ===== 查询 ===== */
  queryCode: (code: string) => TraceQueryResult;

  /* ===== 变更（供其他 store 调用） ===== */
  /** 打印：标记范围内所有码为 PRINTED */
  markRangeAsPrinted: (startCode: string, endCode: string, operator: string) => void;
  /** 出库激活：标记单个码为 ACTIVATED，并追加激活事件 */
  markAsActivated: (code: string, deliveryNoteNo: string, city: string, dealerCode: string, dealerName: string) => void;
  /** 查验：追加一条查验事件 */
  addVerificationEvent: (event: VerificationEvent) => void;
}

export const useTraceStore = create<TraceState>((set, get) => ({
  traceCodes: [...mockTraceCodes],
  activationEvents: [...mockActivationEvents],
  verificationEvents: [...mockVerificationEvents],

  /* ===== 查询 ===== */
  queryCode: (code: string): TraceQueryResult => {
    const state = get();
    const traceCode = state.traceCodes.find((c) => c.traceCode === code);
    if (!traceCode) {
      return { traceCode: null, materialName: '', category: '', activationEvents: [], verificationEvents: [] };
    }

    const material = mockMaterials.find((m) => m.materialCode === traceCode.materialCode);
    const activationEvents = state.activationEvents.filter((e) => e.traceCode === code);
    const verificationEvents = state.verificationEvents.filter((e) => e.traceCode === code);

    return {
      traceCode,
      materialName: material?.materialName || traceCode.materialCode,
      category: material?.category || '未知',
      activationEvents,
      verificationEvents,
    };
  },

  /* ===== 变更 ===== */
  markRangeAsPrinted: (startCode: string, endCode: string, operator: string) => {
    const now = new Date().toISOString();
    set((state) => ({
      traceCodes: state.traceCodes.map((c) =>
        c.traceCode >= startCode && c.traceCode <= endCode && c.status === TraceCodeStatus.GENERATED
          ? { ...c, status: TraceCodeStatus.PRINTED, printedAt: now }
          : c
      ),
    }));
  },

  markAsActivated: (code: string, deliveryNoteNo: string, city: string, dealerCode: string, dealerName: string) => {
    const now = new Date().toISOString();
    const eventId = `AE-${now.slice(0, 10).replace(/-/g, '')}-${String(get().activationEvents.length + 1).padStart(4, '0')}`;
    const event: ActivationEvent = {
      eventId,
      traceCode: code,
      deliveryNoteNo,
      baseCode: 'BASE-001',
      baseName: '杭州基地',
      dealerCode,
      dealerName,
      city,
      activatedAt: now,
    };
    set((state) => ({
      traceCodes: state.traceCodes.map((c) =>
        c.traceCode === code
          ? { ...c, status: TraceCodeStatus.ACTIVATED, activatedAt: now, currentDeliveryNote: deliveryNoteNo, currentCity: city, currentDealerCode: dealerCode }
          : c
      ),
      activationEvents: [...state.activationEvents, event],
    }));
  },

  addVerificationEvent: (event: VerificationEvent) => {
    set((state) => ({
      verificationEvents: [...state.verificationEvents, event],
    }));
  },
}));
