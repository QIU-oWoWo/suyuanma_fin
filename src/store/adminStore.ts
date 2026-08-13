import { create } from 'zustand';
import {
  mockNodes, mockNodeMaterialPermissions,
  mockVerificationEvents, mockAnomalyRecords, mockTraceCodes,
  mockMaterials, mockSuppliers, mockSegmentBatches, mockCodeGenerationBatches,
  mockSpecialCaseReports,
} from '../mock/data';
import {
  Node, NodeMaterialPermission, VerificationEvent, AnomalyRecord,
  TraceCode, NodeType, InspectionType, AnomalyStatus, TraceNode,
  TraceCodeStatus, VerifyResult, PermissionStatus,
  SpecialCaseReport, AuditStatus,
} from '../types';

export interface FilterOptions {
  suppliers: string[];
  categories: string[];
  scanProvinces: string[];
  scanCities: string[];
  shipmentProvinces: string[];
  shipmentCities: string[];
}

interface AdminState {
  nodes: Node[];
  nodePermissions: NodeMaterialPermission[];
  verificationEvents: VerificationEvent[];
  anomalyRecords: AnomalyRecord[];
  specialCaseReports: SpecialCaseReport[];

  // 节点管理
  getNodesByType: (type: NodeType) => Node[];
  getNodePermissions: (nodeCode: string) => NodeMaterialPermission[];
  updateNodePermission: (nodeCode: string, materialCode: string, status: PermissionStatus) => void;
  addNodePermission: (nodeCode: string, materialCode: string) => void;
  removeNodePermission: (nodeCode: string, materialCode: string) => void;

  // 查验记录
  getVerificationEvents: (filters: Partial<{ dateRange: [string, string]; role: string; result: string; keyword: string }>) => VerificationEvent[];

  // 轨迹查询
  getTraceDetail: (code: string) => { code: TraceCode | null; nodes: TraceNode[]; materialName: string; category: string; supplierName: string };

  // 异常台账
  getRecordsByType: (type: InspectionType) => AnomalyRecord[];
  getFilterOptions: (type?: InspectionType) => FilterOptions;
  updateAnomalyStatus: (recordId: string, status: AnomalyStatus, remark?: string) => void;

  // 特殊情况审批
  approveReport: (reportId: string, auditorName: string) => void;
  rejectReport: (reportId: string, auditorName: string, comment: string) => void;
}

export const useAdminStore = create<AdminState>((set, get) => ({
  nodes: [...mockNodes],
  nodePermissions: [...mockNodeMaterialPermissions],
  verificationEvents: [...mockVerificationEvents],
  anomalyRecords: [...mockAnomalyRecords],
  specialCaseReports: [...mockSpecialCaseReports],

  getNodesByType: (type) => {
    return get().nodes.filter(n => n.nodeType === type);
  },

  getNodePermissions: (nodeCode) => {
    return get().nodePermissions.filter(p => p.nodeCode === nodeCode);
  },

  updateNodePermission: (nodeCode, materialCode, status) => {
    const now = new Date().toISOString();
    set((state) => ({
      nodePermissions: state.nodePermissions.map((p) =>
        p.nodeCode === nodeCode && p.materialCode === materialCode
          ? { ...p, permissionStatus: status, grantedAt: status === PermissionStatus.AUTHORIZED ? now : p.grantedAt }
          : p
      ),
      nodes: state.nodes.map((n) =>
        n.nodeCode === nodeCode
          ? { ...n, lastPermissionUpdatedAt: now }
          : n
      ),
    }));
  },

  addNodePermission: (nodeCode, materialCode) => {
    const mat = mockMaterials.find(m => m.materialCode === materialCode);
    const now = new Date().toISOString();
    set((state) => ({
      nodePermissions: [
        ...state.nodePermissions,
        {
          nodeCode,
          materialCode,
          materialName: mat?.materialName || materialCode,
          permissionStatus: PermissionStatus.AUTHORIZED,
          grantedAt: now,
          operatorName: '管理员',
        },
      ],
      nodes: state.nodes.map((n) =>
        n.nodeCode === nodeCode
          ? { ...n, lastPermissionUpdatedAt: now }
          : n
      ),
    }));
  },

  removeNodePermission: (nodeCode, materialCode) => {
    const now = new Date().toISOString();
    set((state) => ({
      nodePermissions: state.nodePermissions.filter((p) => !(p.nodeCode === nodeCode && p.materialCode === materialCode)),
      nodes: state.nodes.map((n) =>
        n.nodeCode === nodeCode
          ? { ...n, lastPermissionUpdatedAt: now }
          : n
      ),
    }));
  },

  getVerificationEvents: (filters) => {
    let list = [...get().verificationEvents];
    if (filters.role) {
      list = list.filter(e => e.verifyRole === filters.role);
    }
    if (filters.result) {
      list = list.filter(e => e.result === filters.result);
    }
    if (filters.keyword) {
      const q = filters.keyword.toLowerCase();
      list = list.filter(e =>
        e.traceCode.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.province.toLowerCase().includes(q)
      );
    }
    if (filters.dateRange && filters.dateRange[0] && filters.dateRange[1]) {
      list = list.filter(e =>
        e.verifiedAt >= filters.dateRange![0] && e.verifiedAt <= filters.dateRange![1]
      );
    }
    return list.sort((a, b) => b.verifiedAt.localeCompare(a.verifiedAt));
  },

  getTraceDetail: (code) => {
    const traceCode = mockTraceCodes.find(tc => tc.code === code);
    if (!traceCode) {
      return { code: null, nodes: [], materialName: '', category: '', supplierName: '' };
    }

    const material = mockMaterials.find(m => m.materialCode === traceCode.materialCode);
    const supplier = mockSuppliers.find(s => s.supplierCode === traceCode.supplierCode);
    const genBatch = mockCodeGenerationBatches.find(g => g.batchNo === traceCode.generationBatchNo);
    const segBatch = mockSegmentBatches.find(sb => sb.supplierCode === traceCode.supplierCode && sb.items.some(i => i.materialCode === traceCode.materialCode));

    const nodes: TraceNode[] = [
      {
        nodeId: 1,
        nodeName: '码生成',
        timestamp: traceCode.createdAt,
        location: '雅迪溯源码平台',
        operator: genBatch?.operator || '系统',
        detail: {
          '批次号': traceCode.generationBatchNo,
          '物料编码': traceCode.materialCode,
          '物料名称': material?.materialName || '',
          '采购单号': genBatch?.purchaseOrderNo || '—',
        },
        isAnomaly: false,
      },
      {
        nodeId: 2,
        nodeName: '标签打印',
        timestamp: traceCode.status !== TraceCodeStatus.GENERATED ? traceCode.updatedAt : null,
        location: supplier?.supplierName || '—',
        operator: supplier?.contactPerson || '—',
        detail: {
          '号段批次': segBatch?.batchId || '—',
          '打印任务': traceCode.printTaskId || '—',
        },
        isAnomaly: [TraceCodeStatus.GENERATED].includes(traceCode.status),
      },
      {
        nodeId: 3,
        nodeName: '出库激活',
        timestamp: [TraceCodeStatus.OUTBOUND, TraceCodeStatus.VERIFIED].includes(traceCode.status) ? traceCode.updatedAt : null,
        location: traceCode.currentCity || '—',
        operator: '仓库管理系统',
        detail: {
          '出库单号': traceCode.outboundRecordId || '—',
          '目标城市': traceCode.currentCity || '—',
        },
        isAnomaly: [TraceCodeStatus.GENERATED, TraceCodeStatus.ALLOCATED, TraceCodeStatus.PRINTED].includes(traceCode.status),
      },
      {
        nodeId: 4,
        nodeName: '物流中转',
        timestamp: traceCode.status === TraceCodeStatus.VERIFIED ? traceCode.updatedAt : null,
        location: traceCode.currentCity || '—',
        operator: '物流系统',
        detail: { '物流状态': traceCode.status === TraceCodeStatus.VERIFIED ? '已完成' : '—' },
        isAnomaly: false,
      },
      {
        nodeId: 5,
        nodeName: '经销商签收',
        timestamp: traceCode.status === TraceCodeStatus.VERIFIED ? traceCode.updatedAt : null,
        location: traceCode.currentCity || '—',
        operator: '经销商',
        detail: { '签收状态': traceCode.status === TraceCodeStatus.VERIFIED ? '已签收' : '未签收' },
        isAnomaly: false,
      },
      {
        nodeId: 6,
        nodeName: '市场查验',
        timestamp: traceCode.status === TraceCodeStatus.VERIFIED ? traceCode.updatedAt : null,
        location: traceCode.currentCity || '—',
        operator: '消费者/经销商',
        detail: { '查验结果': traceCode.status === TraceCodeStatus.VERIFIED ? '正品' : '未查验' },
        isAnomaly: false,
      },
    ];

    return {
      code: traceCode,
      nodes,
      materialName: material?.materialName || traceCode.materialCode,
      category: material?.category || '未知',
      supplierName: supplier?.supplierName || traceCode.supplierCode,
    };
  },

  getRecordsByType: (type) => {
    return get().anomalyRecords.filter(r => r.anomalyType === type);
  },

  getFilterOptions: (type?) => {
    const base = type ? get().anomalyRecords.filter(r => r.anomalyType === type) : get().anomalyRecords;
    return {
      suppliers: [...new Set(base.map(r => r.supplierName))],
      categories: [...new Set(base.map(r => r.category))],
      scanProvinces: [...new Set(base.map(r => r.scanProvince))],
      scanCities: [...new Set(base.map(r => r.scanCity))],
      shipmentProvinces: [...new Set(base.filter(r => r.receiveProvince).map(r => r.receiveProvince!))],
      shipmentCities: [...new Set(base.filter(r => r.receiveCity).map(r => r.receiveCity!))],
    };
  },

  updateAnomalyStatus: (recordId, status, remark?) => {
    set((state) => ({
      anomalyRecords: state.anomalyRecords.map((r) =>
        r.recordId === recordId
          ? { ...r, status, remark: remark !== undefined ? remark : r.remark }
          : r
      ),
    }));
  },

  approveReport: (reportId, auditorName) => {
    const now = new Date().toISOString();
    set((state) => {
      const report = state.specialCaseReports.find((r) => r.reportId === reportId);
      if (!report || report.auditStatus !== AuditStatus.PENDING_AUDIT) return state;
      return {
        specialCaseReports: state.specialCaseReports.map((r) =>
          r.reportId === reportId
            ? { ...r, auditStatus: AuditStatus.APPROVED, auditorName, auditTime: now, auditComment: '审核通过' }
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
}));
