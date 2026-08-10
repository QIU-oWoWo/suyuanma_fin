import { create } from 'zustand';
import {
  mockInspectionRecords, mockWorkOrders, mockSystemConfig,
  mockSpecialCaseReports, mockConfigChangeLogs,
} from '../mock/data';
import {
  InspectionRecord, WorkOrder, SystemConfig, SpecialCaseReport, ConfigChangeLog,
  InspectionType, AnomalyStatus, AuditStatus, VerifiedStatus, WorkOrderStatus,
} from '../types';

export interface FilterOptions {
  suppliers: string[];
  categories: string[];
  scanProvinces: string[];
  scanCities: string[];
  shipmentProvinces: string[];
  shipmentCities: string[];
}

interface InspectionState {
  records: InspectionRecord[];
  workOrders: WorkOrder[];
  config: SystemConfig;
  specialCaseReports: SpecialCaseReport[];
  configChangeLogs: ConfigChangeLog[];

  // Ledger
  getRecordsByType: (type: InspectionType) => InspectionRecord[];
  getFilterOptions: (type?: InspectionType) => FilterOptions;
  updateAnomalyStatus: (recordId: string, newStatus: AnomalyStatus, remark?: string) => void;

  // Dashboard
  getTodayStats: () => { newAnomalies: number; pending: number; processing: number; closed: number; privateSale: number; diversion: number };

  // Special Case Audit
  approveReport: (reportId: string, auditorName: string) => void;
  rejectReport: (reportId: string, auditorName: string, comment: string) => void;

  // Config
  updateConfig: (updates: Partial<SystemConfig>, reason: string) => void;

  // Legacy compatibility
  getTodayStatsLegacy: () => { newAnomalies: number; pendingOrders: number; privateSale: number; diversion: number };
  updateVerifiedStatus: (recordId: string, status: VerifiedStatus, reason?: string) => void;
  createWorkOrder: (recordId: string, description: string, assignee: string) => void;
}

export const useInspectionStore = create<InspectionState>((set, get) => ({
  records: [...mockInspectionRecords],
  workOrders: [...mockWorkOrders],
  config: { ...mockSystemConfig },
  specialCaseReports: [...mockSpecialCaseReports],
  configChangeLogs: [...mockConfigChangeLogs],

  // --- Ledger ---
  getRecordsByType: (type) => {
    return get().records.filter((r) => r.anomalyType === type);
  },

  getFilterOptions: (type?) => {
    const base = type ? get().records.filter((r) => r.anomalyType === type) : get().records;
    return {
      suppliers: [...new Set(base.map((r) => r.supplierName))],
      categories: [...new Set(base.map((r) => r.category))],
      scanProvinces: [...new Set(base.map((r) => r.scanProvince))],
      scanCities: [...new Set(base.map((r) => r.scanCity))],
      shipmentProvinces: [...new Set(base.filter((r) => r.receiveProvince).map((r) => r.receiveProvince!))],
      shipmentCities: [...new Set(base.filter((r) => r.receiveCity).map((r) => r.receiveCity!))],
    };
  },

  updateAnomalyStatus: (recordId, newStatus, remark?) => {
    set((state) => ({
      records: state.records.map((r) =>
        r.recordId === recordId
          ? { ...r, status: newStatus, remark: remark !== undefined ? remark : r.remark }
          : r
      ),
    }));
  },

  // --- Dashboard ---
  getTodayStats: () => {
    const today = new Date().toISOString().slice(0, 10);
    const records = get().records;
    const todayRecords = records.filter((r) => r.checkTime.startsWith(today));
    return {
      newAnomalies: todayRecords.length,
      pending: records.filter((r) => r.status === AnomalyStatus.PENDING).length,
      processing: records.filter((r) => r.status === AnomalyStatus.PROCESSING).length,
      closed: records.filter((r) => r.status === AnomalyStatus.CLOSED).length,
      privateSale: records.filter((r) => r.anomalyType === InspectionType.SUPPLIER_PRIVATE_SALE).length,
      diversion: records.filter((r) => r.anomalyType === InspectionType.CHANNEL_DIVERSION).length,
    };
  },

  // --- Special Case Audit ---
  approveReport: (reportId, auditorName) => {
    const now = new Date().toISOString();
    set((state) => {
      const report = state.specialCaseReports.find((r) => r.reportId === reportId);
      if (!report || report.auditStatus !== AuditStatus.PENDING_AUDIT) return state;

      return {
        specialCaseReports: state.specialCaseReports.map((r) =>
          r.reportId === reportId
            ? { ...r, auditStatus: AuditStatus.APPROVED, auditorName, auditTime: now, auditComment: `特殊情况审核通过-${r.specialType}` }
            : r
        ),
        records: state.records.map((r) =>
          r.recordId === report.recordId
            ? { ...r, status: AnomalyStatus.CLOSED, remark: `特殊情况审核通过-${report.specialType}` }
            : r
        ),
      };
    });
  },

  rejectReport: (reportId, auditorName, comment) => {
    const now = new Date().toISOString();
    set((state) => ({
      specialCaseReports: state.specialCaseReports.map((r) =>
        r.reportId === reportId
          ? { ...r, auditStatus: AuditStatus.REJECTED, auditorName, auditTime: now, auditComment: comment }
          : r
      ),
    }));
  },

  // --- Config ---
  updateConfig: (updates, reason) => {
    const state = get();
    const now = new Date().toISOString();
    const operator = '管理员A'; // Mock: current user

    const logs: ConfigChangeLog[] = Object.entries(updates).map(([key, newValue]) => ({
      operator,
      operatedAt: now,
      configKey: key,
      oldValue: String((state.config as any)[key] ?? ''),
      newValue: String(newValue),
      changeReason: reason,
    }));

    set((s) => ({
      config: { ...s.config, ...updates },
      configChangeLogs: [...logs, ...s.configChangeLogs].slice(0, 50),
    }));
  },

  // --- Legacy compatibility (for other modules) ---
  getTodayStatsLegacy: () => {
    const today = new Date().toISOString().slice(0, 10);
    const records = get().records;
    const todayRecords = records.filter((r) => r.checkTime.startsWith(today));
    const workOrders = get().workOrders;

    return {
      newAnomalies: todayRecords.length,
      pendingOrders: workOrders.filter((w) => w.status === WorkOrderStatus.PENDING).length,
      privateSale: records.filter((r) => r.anomalyType === InspectionType.SUPPLIER_PRIVATE_SALE).length,
      diversion: records.filter((r) => r.anomalyType === InspectionType.CHANNEL_DIVERSION).length,
    };
  },

  updateVerifiedStatus: (recordId, _status, reason?) => {
    set((state) => ({
      records: state.records.map((r) =>
        r.recordId === recordId
          ? { ...r, remark: reason || r.remark }
          : r
      ),
    }));
  },

  createWorkOrder: (recordId, description, assignee) => {
    const record = get().records.find((r) => r.recordId === recordId);
    if (!record) return;
    const newWO: WorkOrder = {
      orderId: `WO-${String(get().workOrders.length + 1).padStart(3, '0')}`,
      inspectionRecordId: recordId,
      type: record.anomalyType,
      status: WorkOrderStatus.PENDING,
      assignee,
      description,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };
    set((state) => ({
      workOrders: [newWO, ...state.workOrders],
    }));
  },
}));
