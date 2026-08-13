/* ===== Enums (from PRD v2.0 §5.3) ===== */

/** 用户角色（v2.0 精简为2个） */
export enum UserRole {
  ADMIN = 'ADMIN',
  SUPPLIER = 'SUPPLIER',
}

/** 溯源码状态 */
export enum TraceCodeStatus {
  GENERATED = 'GENERATED',
  ALLOCATED = 'ALLOCATED',
  PRINTED = 'PRINTED',
  OUTBOUND = 'OUTBOUND',
  VERIFIED = 'VERIFIED',
}

/** 号段来源 */
export enum SegmentSource {
  PO_SYNC = 'PO_SYNC',
  APPLY_APPROVED = 'APPLY_APPROVED',
  SELF_GENERATED = 'SELF_GENERATED',
}

/** 号段申请状态 */
export enum SegmentApplyStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN',
}

/** 打印输出方式 */
export enum PrintOutput {
  PRINTER_API = 'PRINTER_API',
  EXCEL_EXPORT = 'EXCEL_EXPORT',
}

/** 打印任务状态 */
export enum PrintTaskStatus {
  CREATED = 'CREATED',
  SENT = 'SENT',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/** 查验结果 */
export enum VerifyResult {
  NORMAL = 'NORMAL',
  SUSPECT_PRIVATE_SALE = 'SUSPECT_PRIVATE_SALE',
  SUSPECT_DIVERSION = 'SUSPECT_DIVERSION',
}

/** 查验角色 */
export enum VerifyRole {
  CONSUMER = 'CONSUMER',
  DEALER = 'DEALER',
  SERVICE_MANAGER = 'SERVICE_MANAGER',
}

/** 异常类型（台账专用） */
export enum InspectionType {
  SUPPLIER_PRIVATE_SALE = 'SUPPLIER_PRIVATE_SALE',
  CHANNEL_DIVERSION = 'CHANNEL_DIVERSION',
}

/** @deprecated 使用 InspectionType */
export { InspectionType as AnomalyType };

/** 台账查验人角色 */
export enum CheckerRole {
  DEALER = 'dealer',
  CONSUMER = 'consumer',
  SERVICE_MANAGER = 'service_manager',
}

/** 标签激活状态 */
export enum ActivationStatus {
  INACTIVE = 'inactive',
  ACTIVE = 'active',
}

/** 异常处理状态 */
export enum AnomalyStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  CLOSED = 'CLOSED',
}

/** 特殊情况类型 */
export enum SpecialType {
  LOGISTICS_ERROR = 'logistics_error',
  GIFT_TRANSFER = 'gift_transfer',
  AFTERMARKET_REPLACE = 'aftermarket_replace',
  OTHER = 'other',
}

/** 特殊情况审核状态 */
export enum AuditStatus {
  PENDING_AUDIT = 'pending_audit',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

/** 节点类型 */
export enum NodeType {
  SUPPLIER = 'SUPPLIER',
  BASE = 'BASE',
}

/** 授权状态 */
export enum PermissionStatus {
  AUTHORIZED = 'AUTHORIZED',
  UNAUTHORIZED = 'UNAUTHORIZED',
}

/* ===== Core Entity Interfaces (from PRD v2.0 §5.4) ===== */

/** 物料 */
export interface Material {
  materialCode: string;
  materialName: string;
  category: string;
  supplierCode: string;
  supplierName: string;
  unitPrice: number;
  status: 'active' | 'inactive';
}

/** 供应商 */
export interface Supplier {
  supplierCode: string;
  supplierName: string;
  factoryCode: string;
  contactPerson: string;
  phone: string;
  status: 'active' | 'inactive';
}

/** 溯源码 */
export interface TraceCode {
  code: string;
  materialCode: string;
  materialName: string;
  supplierCode: string;
  generationBatchNo: string;
  status: TraceCodeStatus;
  allocationMethod: SegmentSource;
  printTaskId: string | null;
  outboundRecordId: string | null;
  currentCity: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 号码生成批次 */
export interface CodeGenerationBatch {
  batchNo: string;
  materialCode: string;
  materialName: string;
  supplierCode: string;
  supplierName: string;
  startCode: string;
  endCode: string;
  totalCount: number;
  purchaseOrderNo: string | null;
  operator: string;
  generatedAt: string;
}

/** 号段批次 */
export interface SegmentBatchItem {
  materialCode: string;
  materialName: string;
  startCode: string;
  endCode: string;
  totalCount: number;
  usedCount: number;
}

export interface SegmentBatch {
  batchId: string;
  purchaseOrderNo: string;
  supplierCode: string;
  supplierName: string;
  items: SegmentBatchItem[];
  source: SegmentSource;
  status: 'UNUSED' | 'PARTIAL_USED' | 'FULLY_USED';
  generatedAt: string;
}

/** 号段申请 */
export interface SegmentApplication {
  applicationId: string;
  supplierCode: string;
  supplierName: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  reason: string;
  status: SegmentApplyStatus;
  approverComment: string;
  appliedAt: string;
  approvedAt: string | null;
  resubmitCount: number;
  history: SubmissionRecord[];
}

/** 提交历史记录 */
export interface SubmissionRecord {
  quantity: number;
  reason: string;
  status: SegmentApplyStatus;
  approverComment: string;
  submittedAt: string;
  approvedAt: string | null;
}

/** 打印任务 */
export interface PrintTask {
  taskId: string;
  segmentBatchId: string;
  purchaseOrderNo: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  startCode: string;
  endCode: string;
  outputMethod: PrintOutput;
  operator: string;
  operatorRole: UserRole;
  status: PrintTaskStatus;
  createdAt: string;
}

/** 查验事件 */
export interface VerificationEvent {
  eventId: string;
  traceCode: string;
  verifyRole: VerifyRole;
  result: VerifyResult;
  province: string;
  city: string;
  deviceId: string;
  verifiedAt: string;
}

/** 异常台账记录（对齐旧版 InspectionRecord 完整字段） */
export interface AnomalyRecord {
  recordId: string;              // YD-{YYYYMMDD}-{6-digit}
  anomalyType: InspectionType;   // 异常类型（仅2种）
  traceCode: string;             // 溯源码
  materialCode: string;          // 物料编码
  partName: string;              // 配件名称
  category: string;              // 产品品类
  supplierName: string;          // 供应商名称
  dealerName: string | null;     // 经销商名称（窜货时显示）
  scanAccount: string;           // 扫码账号
  scanProvince: string;          // 扫码省份
  scanCity: string;              // 扫码城市
  receiveProvince: string | null;// 收货省份（窜货时显示）
  receiveCity: string | null;    // 收货城市（窜货时显示）
  checkTime: string;             // 查验时间
  checkerRole: CheckerRole;      // 查验人角色
  activationStatus: ActivationStatus; // 标签激活状态
  createdAt: string;             // 台账生成时间（后台用）
  status: AnomalyStatus;         // 处理状态
  remark: string;                // 管理员备注
}

/** 特殊情况上报单 */
export interface SpecialCaseReport {
  reportId: string;              // SP-{YYYYMMDD}-{6-digit}
  traceCode: string;
  reporterName: string;
  reportTime: string;
  specialType: SpecialType;
  description: string;
  attachments: string[];         // Mock：文件名列表
  auditStatus: AuditStatus;
  auditComment: string;
  auditorName: string;
  auditTime: string | null;
}

/** 节点（供应商/基地） */
export interface Node {
  nodeCode: string;
  nodeType: NodeType;
  name: string;
  contactPerson: string;
  contactPhone: string;
  authorizedMaterialCount: number;
  lastPermissionUpdatedAt: string;
}

/** 节点-物料授权 */
export interface NodeMaterialPermission {
  nodeCode: string;
  materialCode: string;
  materialName: string;
  permissionStatus: PermissionStatus;
  grantedAt: string | null;
  operatorName: string | null;
}

/** 轨迹节点 */
export interface TraceNode {
  nodeId: number;
  nodeName: string;
  timestamp: string | null;
  location: string;
  operator: string;
  detail: Record<string, string>;
  isAnomaly: boolean;
  anomalyLabel?: string;
}

/* ===== Auth ===== */
export interface UserInfo {
  userId: string;
  userName: string;
  role: UserRole;
  supplierCode?: string;
  supplierName?: string;
  baseCode?: string;
  baseName?: string;
}

/* ===== Navigation ===== */
export interface NavItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  path?: string;
  children?: NavItem[];
}

export interface NavGroup {
  groupLabel: string;
  items: NavItem[];
}

/* ===== Display Labels ===== */
export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.ADMIN]: '管理员',
  [UserRole.SUPPLIER]: '供应商',
};

export const TRACE_CODE_STATUS_LABELS: Record<TraceCodeStatus, string> = {
  [TraceCodeStatus.GENERATED]: '已生码',
  [TraceCodeStatus.ALLOCATED]: '已分配',
  [TraceCodeStatus.PRINTED]: '已打印',
  [TraceCodeStatus.OUTBOUND]: '已出库',
  [TraceCodeStatus.VERIFIED]: '已查验',
};

export const SEGMENT_SOURCE_LABELS: Record<SegmentSource, string> = {
  [SegmentSource.PO_SYNC]: '采购单下发',
  [SegmentSource.APPLY_APPROVED]: '申请下发',
  [SegmentSource.SELF_GENERATED]: '基地自生成',
};

export const SEGMENT_APPLY_STATUS_LABELS: Record<SegmentApplyStatus, string> = {
  [SegmentApplyStatus.PENDING]: '待审批',
  [SegmentApplyStatus.APPROVED]: '已通过',
  [SegmentApplyStatus.REJECTED]: '已驳回',
  [SegmentApplyStatus.WITHDRAWN]: '已撤回',
};

export const PRINT_OUTPUT_LABELS: Record<PrintOutput, string> = {
  [PrintOutput.PRINTER_API]: '接口打印',
  [PrintOutput.EXCEL_EXPORT]: 'Excel导出',
};

export const PRINT_TASK_STATUS_LABELS: Record<PrintTaskStatus, string> = {
  [PrintTaskStatus.CREATED]: '已创建',
  [PrintTaskStatus.SENT]: '已发送',
  [PrintTaskStatus.COMPLETED]: '已完成',
  [PrintTaskStatus.FAILED]: '失败',
};

export const VERIFY_RESULT_LABELS: Record<VerifyResult, string> = {
  [VerifyResult.NORMAL]: '正品',
  [VerifyResult.SUSPECT_PRIVATE_SALE]: '疑似私售',
  [VerifyResult.SUSPECT_DIVERSION]: '疑似窜货',
};

export const VERIFY_ROLE_LABELS: Record<VerifyRole, string> = {
  [VerifyRole.CONSUMER]: '车主',
  [VerifyRole.DEALER]: '经销商',
  [VerifyRole.SERVICE_MANAGER]: '服务经理',
};

export const INSPECTION_TYPE_LABELS: Record<InspectionType, string> = {
  [InspectionType.SUPPLIER_PRIVATE_SALE]: '供应商私售',
  [InspectionType.CHANNEL_DIVERSION]: '经销商窜货',
};

export const CHECKER_ROLE_LABELS: Record<CheckerRole, string> = {
  [CheckerRole.DEALER]: '经销商',
  [CheckerRole.CONSUMER]: '消费者',
  [CheckerRole.SERVICE_MANAGER]: '服务经理',
};

export const ACTIVATION_STATUS_LABELS: Record<ActivationStatus, string> = {
  [ActivationStatus.INACTIVE]: '未激活',
  [ActivationStatus.ACTIVE]: '已激活',
};

export const ANOMALY_STATUS_LABELS: Record<AnomalyStatus, string> = {
  [AnomalyStatus.PENDING]: '待处理',
  [AnomalyStatus.PROCESSING]: '处理中',
  [AnomalyStatus.CLOSED]: '已关闭',
};

export const SPECIAL_TYPE_LABELS: Record<SpecialType, string> = {
  [SpecialType.LOGISTICS_ERROR]: '物流错发',
  [SpecialType.GIFT_TRANSFER]: '赠品调拨',
  [SpecialType.AFTERMARKET_REPLACE]: '售后换件',
  [SpecialType.OTHER]: '其他',
};

export const AUDIT_STATUS_LABELS: Record<AuditStatus, string> = {
  [AuditStatus.PENDING_AUDIT]: '待审核',
  [AuditStatus.APPROVED]: '已通过',
  [AuditStatus.REJECTED]: '已驳回',
};

export const NODE_TYPE_LABELS: Record<NodeType, string> = {
  [NodeType.SUPPLIER]: '供应商',
  [NodeType.BASE]: '基地',
};

export const PERMISSION_STATUS_LABELS: Record<PermissionStatus, string> = {
  [PermissionStatus.AUTHORIZED]: '已授权',
  [PermissionStatus.UNAUTHORIZED]: '未授权',
};

/* ===== System Config ===== */
export interface SystemConfig {
  /** 单个打印任务上限 */
  maxPrintPerTask: number;
  /** 数据保留周期 */
  dataRetentionPeriod: '1y' | '2y' | '3y' | 'permanent';
  /** 归档触发时间（cron） */
  archiveSchedule: string;
  /** 需要打印溯源码的物料编码列表 */
  printableMaterials: string[];
}

export interface ConfigChangeLog {
  description: string;
  operator: string;
  operatedAt: string;
}

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  maxPrintPerTask: 5000,
  dataRetentionPeriod: '3y',
  archiveSchedule: '0 1 1 * *',
  printableMaterials: [
    '32110-G005-0100', '32110-G005-0101', '32110-G005-0102', '32110-G005-0103',
    '32110-G006-0100', '32110-G006-0101', '32110-G006-0102', '32110-G006-0103',
    '32110-G007-0100', '32110-G007-0101', '32110-G007-0102', '32110-G007-0103',
    '32110-G008-0100', '32110-G008-0101', '32110-G008-0102', '32110-G008-0103',
    '32110-G009-0100', '32110-G009-0101', '32110-G009-0102', '32110-G009-0103',
  ],
};
