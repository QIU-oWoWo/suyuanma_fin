/* ===== Enums (from PRD §6.3) ===== */

/** 溯源码状态 */
export enum TraceCodeStatus {
  GENERATED = 'GENERATED',
  PRINTED = 'PRINTED',
  ACTIVATED = 'ACTIVATED',
  VERIFIED = 'VERIFIED',
}

/** 打印方式 */
export enum PrintMethod {
  BY_PO = 'BY_PO',
  MANUAL = 'MANUAL',
}

/** 码段分配方式 */
export enum AllocationMethod {
  SYNC_WITH_PO = 'SYNC_WITH_PO',
  SELF_PRINT_SHIP = 'SELF_PRINT_SHIP',
  UNALLOCATED = 'UNALLOCATED',
  WAREHOUSE_INSPECTION = 'WAREHOUSE_INSPECTION',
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
  NOT_GENUINE = 'NOT_GENUINE',
}

/** 扫码角色 */
export enum ScanRole {
  CONSUMER = 'CONSUMER',
  DEALER = 'DEALER',
  SERVICE_MANAGER = 'SERVICE_MANAGER',
}

/** 稽查台账类型 */
export enum InspectionType {
  SUPPLIER_PRIVATE_SALE = 'SUPPLIER_PRIVATE_SALE',
  CHANNEL_DIVERSION = 'CHANNEL_DIVERSION',
}

/** 台账处理状态 */
export enum AnomalyStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  CLOSED = 'closed',
}

/** 查验人角色（PRD checker_role） */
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

/** 特殊情况类型 */
export enum SpecialType {
  LOGISTICS_ERROR = 'logistics_error',
  GIFT_TRANSFER = 'gift_transfer',
  AFTERMARKET_REPLACE = 'aftermarket_replace',
  OTHER = 'other',
}

/** 审核状态 */
export enum AuditStatus {
  PENDING_AUDIT = 'pending_audit',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

/** 核实状态（保留兼容） */
export enum VerifiedStatus {
  PENDING = 'PENDING',
  VERIFIED_NORMAL = 'VERIFIED_NORMAL',
  CONFIRMED_ANOMALY = 'CONFIRMED_ANOMALY',
}

/** 补贴标原因 */
export enum SubsidyReason {
  LABEL_FALLEN_OFF = 'LABEL_FALLEN_OFF',
  NOT_LABELED = 'NOT_LABELED',
  LABEL_DAMAGED = 'LABEL_DAMAGED',
  OTHER = 'OTHER',
}

/** 补打来源 */
export enum ReprintSource {
  INBOUND_SUBSIDY = 'INBOUND_SUBSIDY',
  OUTBOUND_REPRINT = 'OUTBOUND_REPRINT',
}

/** 工单状态 */
export enum WorkOrderStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** 平台角色 */
export enum PlatformRole {
  ADMIN = 'ADMIN',
  SUPPLIER = 'SUPPLIER',
  WAREHOUSE = 'WAREHOUSE',
  SHIPPING = 'SHIPPING',
  SCAN_USER = 'SCAN_USER',
  INSPECTION = 'INSPECTION',
}

/** 号段申请状态 */
export enum SegmentApplyStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN',
}

/** 贴标状态 */
export enum LabelStatus {
  NOT_LABELED = 'NOT_LABELED',
  LABELED = 'LABELED',
  PARTIAL = 'PARTIAL',
}

/** 交货单扫码状态 */
export enum DNScanStatus {
  PENDING = 'PENDING',
  PICKING_DONE = 'PICKING_DONE',
  SCANNING = 'SCANNING',
  COMPLETED = 'COMPLETED',
}

/* ===== Core Entity Interfaces (from PRD §6.2) ===== */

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
  traceCode: string;
  materialCode: string;
  supplierCode: string;
  segmentBatchId: string;
  status: TraceCodeStatus;
  currentDeliveryNote: string | null;
  currentDealerCode: string | null;
  currentCity: string | null;
  generatedAt: string;
  printedAt: string | null;
  activatedAt: string | null;
}

/** 号段批次 */
export interface SegmentBatch {
  batchId: string;
  purchaseOrderNo: string;
  materialCode: string;
  supplierCode: string;
  startCode: string;
  endCode: string;
  totalCount: number;
  usedCount: number;
  allocationMethod: AllocationMethod;
  status: 'UNUSED' | 'PARTIAL_USED' | 'FULLY_USED';
  generatedAt: string;
}

/** PO 物料行 */
export interface POItem {
  materialCode: string;
  materialName: string;
  quantity: number;
  needsTraceCode: boolean;       // 是否需要贴溯源码
  generatedCodeCount: number;    // 系统已自动生成的溯源码数量
  unitPrice?: number;
  category?: string;
}

/** 采购单（码段由系统自动生成，管理员仅选择交付方式） */
export interface PurchaseOrder {
  purchaseOrderNo: string;
  supplierCode: string;
  supplierName: string;
  items: POItem[];               // 物料行列表
  allocationMethod: AllocationMethod;
  status: 'PENDING' | 'APPROVED' | 'COMPLETED';
  createdAt: string;

  // 计算字段
  totalQuantity: number;
  traceableQuantity: number;
  traceableItemCount: number;
}

/** 打印任务 */
export interface PrintTask {
  taskId: string;
  printMethod: PrintMethod;
  purchaseOrderNo: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  startCode: string;
  endCode: string;
  printNode: string;
  operator: string;
  operatorRole: PlatformRole;
  status: PrintTaskStatus;
  createdAt: string;
}

/** 交货单 */
export interface DeliveryNote {
  deliveryNoteNo: string;
  baseCode: string;
  baseName: string;
  dealerCode: string;
  dealerName: string;
  destinationCity: string;
  items: DNItem[];
  shipDate: string;
  scanStatus: DNScanStatus;
  scannedCount: number;
}

export interface DNItem {
  materialCode: string;
  materialName: string;
  quantity: number;
}

/** 激活事件 */
export interface ActivationEvent {
  eventId: string;
  traceCode: string;
  deliveryNoteNo: string;
  baseCode: string;
  baseName: string;
  dealerCode: string;
  dealerName: string;
  city: string;
  activatedAt: string;
}

/** 查验事件 */
export interface VerificationEvent {
  eventId: string;
  traceCode: string;
  scanAccount: string;
  deviceUid: string;
  roleType: ScanRole;
  scanProvince: string;
  scanCity: string;
  result: VerifyResult;
  isSpecialCase: boolean;
  scannedAt: string;
}

/** 稽查记录（PRD v1.0） */
export interface InspectionRecord {
  recordId: string;              // YD-{YYYYMMDD}-{6-digit}
  anomalyType: InspectionType;   // 异常类型（仅2种）
  traceCode: string;             // 溯源码
  materialCode: string;          // 物料编码
  partName: string;              // 配件名称（物料名称）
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

/** 台账筛选条件 */
export interface LedgerFilters {
  anomalyType: InspectionType | undefined;
  status: AnomalyStatus | undefined;
  dateRange: [string, string] | null;
  keyword: string;               // 供应商/经销商名称模糊搜索
  traceCode: string;             // 溯源码精确搜索
}

/** 特殊情况上报单 */
export interface SpecialCaseReport {
  reportId: string;              // SP-{YYYYMMDD}-{6-digit}
  traceCode: string;
  recordId: string;              // 关联台账编号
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

/** 轨迹节点 */
export interface TraceNode {
  nodeId: number;                // 1-5
  nodeName: string;
  timestamp: string;
  location: string;
  operator: string;
  detail: Record<string, string>;
  isAnomaly: boolean;
  anomalyRecordId?: string;
}

/** 配置变更日志 */
export interface ConfigChangeLog {
  operator: string;
  operatedAt: string;
  configKey: string;
  oldValue: string;
  newValue: string;
  changeReason: string;
}

/** 补贴标/补打记录 */
export interface SubsidyRecord {
  recordId: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  reason: SubsidyReason;
  reprintSource: ReprintSource;
  inboundBatch: string | null;
  deliveryNoteNo: string | null;
  printTaskId: string;
  operator: string;
  createdAt: string;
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

/** 号段申请 */
export interface SegmentApplication {
  applicationId: string;
  purchaseOrderNo: string;
  materialCode: string;
  materialName: string;
  supplierCode: string;
  supplierName: string;
  quantity: number;
  reason: string;
  status: SegmentApplyStatus;
  approverComment: string;
  applicantId: string;
  appliedAt: string;
  approvedAt: string | null;
  resubmitCount: number;
  /** 提交历史（每次驳回后重提时记录上一轮数据） */
  history: SubmissionRecord[];
}

/** 处置工单 */
export interface WorkOrder {
  orderId: string;
  inspectionRecordId: string;
  type: InspectionType;
  status: WorkOrderStatus;
  assignee: string;
  description: string;
  createdAt: string;
  resolvedAt: string | null;
}

/** 入库批次 */
export interface InboundBatch {
  batchId: string;
  materialCode: string;
  materialName: string;
  supplierCode: string;
  supplierName: string;
  quantity: number;
  labeledCount: number;
  labelStatus: LabelStatus;
  arrivedAt: string;
}

/** 系统配置 */
export interface SystemConfig {
  crossSellDistanceKm: number;
  maxPrintPerTask: number;
  subsidyRateAlertPercent: number;
  labelTemplateVersion: string;
  dataRetentionPeriod: '1y' | '2y' | '3y' | 'permanent';
  archiveSchedule: string;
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

/* ===== Auth ===== */
export interface UserInfo {
  userId: string;
  userName: string;
  role: PlatformRole;
  supplierCode?: string;
  supplierName?: string;
  baseCode?: string;
  baseName?: string;
}

/* ===== Display labels ===== */
export const TRACE_CODE_STATUS_LABELS: Record<TraceCodeStatus, string> = {
  [TraceCodeStatus.GENERATED]: '已生码',
  [TraceCodeStatus.PRINTED]: '已打印',
  [TraceCodeStatus.ACTIVATED]: '已激活',
  [TraceCodeStatus.VERIFIED]: '已扫码',
};

export const ALLOCATION_METHOD_LABELS: Record<AllocationMethod, string> = {
  [AllocationMethod.SYNC_WITH_PO]: '随PO同步',
  [AllocationMethod.SELF_PRINT_SHIP]: '自行打印快递',
  [AllocationMethod.UNALLOCATED]: '未分配',
  [AllocationMethod.WAREHOUSE_INSPECTION]: '库管到货查验贴标',
};

export const PRINT_TASK_STATUS_LABELS: Record<PrintTaskStatus, string> = {
  [PrintTaskStatus.CREATED]: '已创建',
  [PrintTaskStatus.SENT]: '已发送',
  [PrintTaskStatus.COMPLETED]: '已完成',
  [PrintTaskStatus.FAILED]: '失败',
};

export const VERIFY_RESULT_LABELS: Record<VerifyResult, string> = {
  [VerifyResult.NORMAL]: '正常',
  [VerifyResult.SUSPECT_PRIVATE_SALE]: '疑似私售',
  [VerifyResult.SUSPECT_DIVERSION]: '疑似窜货',
  [VerifyResult.NOT_GENUINE]: '非正品',
};

export const INSPECTION_TYPE_LABELS: Record<InspectionType, string> = {
  [InspectionType.SUPPLIER_PRIVATE_SALE]: '供应商私售',
  [InspectionType.CHANNEL_DIVERSION]: '经销商窜货',
};

export const ANOMALY_STATUS_LABELS: Record<AnomalyStatus, string> = {
  [AnomalyStatus.PENDING]: '待处理',
  [AnomalyStatus.PROCESSING]: '处理中',
  [AnomalyStatus.CLOSED]: '已关闭',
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

export const SUBSIDY_REASON_LABELS: Record<SubsidyReason, string> = {
  [SubsidyReason.LABEL_FALLEN_OFF]: '标签脱落',
  [SubsidyReason.NOT_LABELED]: '未贴标',
  [SubsidyReason.LABEL_DAMAGED]: '标签损坏',
  [SubsidyReason.OTHER]: '其他',
};

export const ROLE_LABELS: Record<PlatformRole, string> = {
  [PlatformRole.ADMIN]: '基地标签管理员',
  [PlatformRole.SUPPLIER]: '供应商',
  [PlatformRole.WAREHOUSE]: '仓库管理员',
  [PlatformRole.SHIPPING]: '发货员',
  [PlatformRole.SCAN_USER]: '扫码用户',
  [PlatformRole.INSPECTION]: '稽查团队',
};
