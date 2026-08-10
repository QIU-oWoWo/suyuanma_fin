import { create } from 'zustand';
import { mockInboundBatches, mockSubsidyRecords } from '../mock/data';
import { InboundBatch, SubsidyRecord, LabelStatus, SubsidyReason, ReprintSource } from '../types';

interface WarehouseState {
  inboundBatches: InboundBatch[];
  subsidyRecords: SubsidyRecord[];

  updateLabelStatus: (batchId: string, labeledCount: number) => void;
  addSubsidyRecord: (record: Omit<SubsidyRecord, 'recordId' | 'createdAt' | 'reprintSource'>) => void;
  getTodayBatches: () => InboundBatch[];
  getSubsidyStats: () => { total: number; todayCount: number; rate: number };
}

export const useWarehouseStore = create<WarehouseState>((set, get) => ({
  inboundBatches: [...mockInboundBatches],
  subsidyRecords: [...mockSubsidyRecords],

  updateLabelStatus: (batchId, labeledCount) => {
    set((state) => ({
      inboundBatches: state.inboundBatches.map((b) => {
        if (b.batchId !== batchId) return b;
        const newLabeled = b.labeledCount + labeledCount;
        let labelStatus: LabelStatus;
        if (newLabeled === 0) labelStatus = LabelStatus.NOT_LABELED;
        else if (newLabeled >= b.quantity) labelStatus = LabelStatus.LABELED;
        else labelStatus = LabelStatus.PARTIAL;
        return { ...b, labeledCount: newLabeled, labelStatus };
      }),
    }));
  },

  addSubsidyRecord: (record) => {
    const newRecord: SubsidyRecord = {
      ...record,
      recordId: `SUB-${String(get().subsidyRecords.length + 1).padStart(3, '0')}`,
      reprintSource: ReprintSource.INBOUND_SUBSIDY,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({
      subsidyRecords: [newRecord, ...state.subsidyRecords],
    }));
  },

  getTodayBatches: () => {
    const today = new Date().toISOString().slice(0, 10);
    return get().inboundBatches.filter((b) => b.arrivedAt.startsWith(today));
  },

  getSubsidyStats: () => {
    const records = get().subsidyRecords.filter(
      (r) => r.reprintSource === ReprintSource.INBOUND_SUBSIDY
    );
    const today = new Date().toISOString().slice(0, 10);
    const todayRecords = records.filter((r) => r.createdAt.startsWith(today));
    const batches = get().inboundBatches;
    const totalArrived = batches.reduce((sum, b) => sum + b.quantity, 0);
    const totalSubsidy = records.reduce((sum, r) => sum + r.quantity, 0);
    return {
      total: totalSubsidy,
      todayCount: todayRecords.reduce((sum, r) => sum + r.quantity, 0),
      rate: totalArrived > 0 ? (totalSubsidy / totalArrived) * 100 : 0,
    };
  },
}));
