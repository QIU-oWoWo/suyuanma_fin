import { create } from 'zustand';
import { mockDeliveryNotes, mockTraceCodes, mockSubsidyRecords } from '../mock/data';
import { DeliveryNote, TraceCode, SubsidyRecord, DNScanStatus, TraceCodeStatus, ReprintSource, SubsidyReason } from '../types';
import { useTraceStore } from './traceStore';

interface ScanResult {
  traceCode: string;
  materialCode: string;
  materialName: string;
  status: 'ok' | 'duplicate' | 'invalid' | 'mismatch' | 'already_active';
  message: string;
}

interface ShippingState {
  deliveryNotes: DeliveryNote[];
  scanResults: Record<string, ScanResult[]>; // keyed by DN
  reprintRecords: SubsidyRecord[];

  getDNByNo: (dnNo: string) => DeliveryNote | undefined;
  scanCode: (dnNo: string, code: string) => ScanResult;
  getScanProgress: (dnNo: string) => { scanned: number; total: number };
  submitOutbound: (dnNo: string) => Promise<{ wms: boolean; platform: boolean; logistics: boolean }>;
  addReprintRecord: (record: Omit<SubsidyRecord, 'recordId' | 'createdAt' | 'reprintSource'>) => void;
}

export const useShippingStore = create<ShippingState>((set, get) => ({
  deliveryNotes: [...mockDeliveryNotes],
  scanResults: {},
  reprintRecords: mockSubsidyRecords.filter((r) => r.reprintSource === ReprintSource.OUTBOUND_REPRINT),

  getDNByNo: (dnNo) => {
    return get().deliveryNotes.find((d) => d.deliveryNoteNo === dnNo);
  },

  scanCode: (dnNo, code) => {
    const dn = get().deliveryNotes.find((d) => d.deliveryNoteNo === dnNo);
    const existing = get().scanResults[dnNo] || [];

    // Check duplicate
    if (existing.some((r) => r.traceCode === code)) {
      const result: ScanResult = {
        traceCode: code,
        materialCode: '',
        materialName: '',
        status: 'duplicate',
        message: '该码已扫描，请勿重复扫描',
      };
      set((state) => ({
        scanResults: { ...state.scanResults, [dnNo]: [...existing, result] },
      }));
      return result;
    }

    // Find code in system
    const traceCode = mockTraceCodes.find((c) => c.traceCode === code);

    if (!traceCode) {
      const result: ScanResult = {
        traceCode: code,
        materialCode: '',
        materialName: '',
        status: 'invalid',
        message: '无效码：该溯源码不存在',
      };
      set((state) => ({
        scanResults: { ...state.scanResults, [dnNo]: [...existing, result] },
      }));
      return result;
    }

    // Already activated by another DN
    if (traceCode.status === TraceCodeStatus.ACTIVATED && traceCode.currentDeliveryNote !== dnNo) {
      const result: ScanResult = {
        traceCode: code,
        materialCode: traceCode.materialCode,
        materialName: traceCode.materialCode,
        status: 'already_active',
        message: `该码曾关联${traceCode.currentDeliveryNote}，现重新关联`,
      };
      set((state) => ({
        scanResults: { ...state.scanResults, [dnNo]: [...existing, result] },
      }));
      return result;
    }

    // Check material match
    const dnItems = dn?.items || [];
    const matchedItem = dnItems.find((item) => item.materialCode === traceCode.materialCode);
    if (!matchedItem) {
      const result: ScanResult = {
        traceCode: code,
        materialCode: traceCode.materialCode,
        materialName: traceCode.materialCode,
        status: 'mismatch',
        message: `物料不匹配：该码对应物料不在交货单中`,
      };
      set((state) => ({
        scanResults: { ...state.scanResults, [dnNo]: [...existing, result] },
      }));
      return result;
    }

    // Valid scan
    const result: ScanResult = {
      traceCode: code,
      materialCode: traceCode.materialCode,
      materialName: matchedItem.materialName,
      status: 'ok',
      message: '校验通过',
    };

    const newResults = [...existing, result];
    const okCount = newResults.filter((r) => r.status === 'ok').length;
    const totalQty = dnItems.reduce((sum, item) => sum + item.quantity, 0);

    set((state) => ({
      scanResults: { ...state.scanResults, [dnNo]: newResults },
      deliveryNotes: state.deliveryNotes.map((d) =>
        d.deliveryNoteNo === dnNo
          ? {
              ...d,
              scannedCount: okCount,
              scanStatus:
                okCount === 0
                  ? DNScanStatus.PENDING
                  : okCount >= totalQty
                  ? DNScanStatus.COMPLETED
                  : DNScanStatus.SCANNING,
            }
          : d
      ),
    }));

    return result;
  },

  getScanProgress: (dnNo) => {
    const dn = get().deliveryNotes.find((d) => d.deliveryNoteNo === dnNo);
    const total = dn?.items.reduce((sum, item) => sum + item.quantity, 0) || 0;
    const results = get().scanResults[dnNo] || [];
    const scanned = results.filter((r) => r.status === 'ok').length;
    return { scanned, total };
  },

  submitOutbound: async (dnNo) => {
    // Simulate parallel submission
    const results = await Promise.allSettled([
      new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 500)),  // WMS
      new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 300)),  // Platform
      new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 400)),  // Logistics
    ]);

    const wms = results[0].status === 'fulfilled';
    const platform = results[1].status === 'fulfilled';
    const logistics = results[2].status === 'fulfilled';

    if (platform) {
      // 联动 traceStore：标记已扫描码为 ACTIVATED
      const okResults = (get().scanResults[dnNo] || []).filter((r) => r.status === 'ok');
      const dn = get().deliveryNotes.find((d) => d.deliveryNoteNo === dnNo);
      okResults.forEach((r) => {
        useTraceStore.getState().markAsActivated(
          r.traceCode, dnNo,
          dn?.destinationCity || '杭州',
          dn?.dealerCode || 'DEALER-001',
          dn?.dealerName || '杭州雅迪专卖店',
        );
      });

      set((state) => ({
        deliveryNotes: state.deliveryNotes.map((d) =>
          d.deliveryNoteNo === dnNo
            ? { ...d, scanStatus: DNScanStatus.COMPLETED }
            : d
        ),
      }));
    }

    return { wms, platform, logistics };
  },

  addReprintRecord: (record) => {
    const newRecord: SubsidyRecord = {
      ...record,
      recordId: `SUB-${String(get().reprintRecords.length + 11).padStart(3, '0')}`,
      reprintSource: ReprintSource.OUTBOUND_REPRINT,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({
      reprintRecords: [newRecord, ...state.reprintRecords],
    }));
  },
}));
