import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button, Tag, Select, Space, Typography, Checkbox, message,
  Divider, Card, Descriptions, Steps, Modal, Progress, Table,
} from 'antd';
import {
  PrinterOutlined, FileTextOutlined, EditOutlined,
  CheckCircleOutlined, RightOutlined, LeftOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCodeStore } from '../../store/codeStore';
import { useAdminStore } from '../../store/adminStore';
import { useAuthStore } from '../../store/authStore';
import {
  PrintTask, PrintTaskStatus, SegmentSource, UserRole,
  SEGMENT_SOURCE_LABELS, SegmentBatch, NodeMaterialPermission, PermissionStatus,
} from '../../types';

const { Title, Text } = Typography;

type PrintMode = 'by-po' | 'manual';
type PrintMethod = 'supplier' | 'base';

interface PrintPreviewItem {
  batchId: string;
  poNo: string;
  supplierName: string;
  materialName: string;
  materialCode: string;
  totalCodes: number;
  willPrint: number;
  startCode: string;
  endCode: string;
  source: SegmentSource;
}

interface PrintPreview {
  items: PrintPreviewItem[];
  poNo: string;
  supplierName: string;
  totalWillPrint: number;
}

interface PendingPrintItem {
  batchId: string; poNo: string; materialCode: string; materialName: string;
  qty: number; startCode: string; endCode: string;
}

function determinePrintMethod(
  batch: SegmentBatch,
  nodePermissions: NodeMaterialPermission[],
): PrintMethod {
  if (batch.source === SegmentSource.SELF_GENERATED) return 'base';
  for (const item of batch.items) {
    const perm = nodePermissions.find(
      p => p.nodeCode === batch.supplierCode && p.materialCode === item.materialCode,
    );
    if (!perm || perm.permissionStatus !== PermissionStatus.AUTHORIZED) return 'base';
  }
  return 'supplier';
}

export default function SupplierPrint() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { segmentBatches, printTasks, createPrintTask, markAsPrinted } = useCodeStore();
  const { nodePermissions } = useAdminStore();

  const supplierCode = user?.supplierCode || '';
  const supplierName = user?.supplierName || '';

  // --- Step tracking ---
  const [step, setStep] = useState<1 | 2>(1);

  // --- Selection state ---
  const [mode, setMode] = useState<PrintMode>('by-po');
  const [selectedPO, setSelectedPO] = useState('');
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [manualSearchMaterial, setManualSearchMaterial] = useState('');

  // --- Print job simulation (no pause/cancel) ---
  const [printProgress, setPrintProgress] = useState(0);
  const [printStatus, setPrintStatus] = useState<'idle' | 'printing'>('idle');
  const printTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingPrintRef = useRef<{ items: PendingPrintItem[]; totalQty: number } | null>(null);

  // Available batches — only this supplier's, unprinted only (binary state)
  const availableBatches = useMemo(() =>
    segmentBatches
      .filter(b => b.supplierCode === supplierCode && b.items.some(i => i.usedCount === 0))
      .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt)),
    [segmentBatches, supplierCode],
  );

  // --- PO Options: only supplier-print POs ---
  const poOptions = useMemo(() => {
    const set = new Map<string, { poNo: string }>();
    availableBatches.forEach(b => {
      if (!b.purchaseOrderNo) return;
      const method = determinePrintMethod(b, nodePermissions);
      if (method !== 'supplier') return;
      if (!set.has(b.purchaseOrderNo)) {
        set.set(b.purchaseOrderNo, { poNo: b.purchaseOrderNo });
      }
    });
    return Array.from(set.values()).map(p => ({ value: p.poNo, label: p.poNo }));
  }, [availableBatches, nodePermissions]);

  // --- Material Options ---
  const materialOptions = useMemo(() => {
    const map = new Map<string, string>();
    const batches = selectedPO
      ? availableBatches.filter(b => b.purchaseOrderNo === selectedPO)
      : availableBatches;
    batches.forEach(b => {
      b.items.forEach(item => {
        if (!map.has(item.materialCode)) map.set(item.materialCode, item.materialName);
      });
    });
    return Array.from(map.entries()).map(([code, name]) => ({
      value: code,
      label: `${name}（${code}）`,
    }));
  }, [availableBatches, selectedPO]);

  // --- Manual mode: only supplier's own in-stock materials ---
  const manualMaterialOptions = useMemo(() => {
    const seen = new Set<string>();
    const result: { value: string; label: string }[] = [];
    availableBatches
      .filter(b => determinePrintMethod(b, nodePermissions) === 'supplier')
      .forEach(b => {
        b.items.forEach(item => {
          if (seen.has(item.materialCode)) return;
          seen.add(item.materialCode);
          result.push({ value: item.materialCode, label: `${item.materialName}（${item.materialCode}）` });
        });
      });
    return result;
  }, [availableBatches, nodePermissions]);

  // --- Print preview ---
  const printPreview = useMemo((): PrintPreview | null => {
    if (selectedMaterials.length === 0) return null;
    const items: PrintPreviewItem[] = [];
    for (const matCode of selectedMaterials) {
      const batch = availableBatches.find(b => {
        if (selectedPO && b.purchaseOrderNo !== selectedPO) return false;
        return b.items.some(i => i.materialCode === matCode);
      });
      if (!batch) continue;
      const batchItem = batch.items.find(i => i.materialCode === matCode);
      if (!batchItem) continue;
      items.push({
        batchId: batch.batchId,
        poNo: batch.purchaseOrderNo,
        supplierName: batch.supplierName,
        materialName: batchItem.materialName,
        materialCode: batchItem.materialCode,
        totalCodes: batchItem.totalCount,
        willPrint: batchItem.totalCount - batchItem.usedCount,
        startCode: batchItem.startCode,
        endCode: batchItem.endCode,
        source: batch.source,
      });
    }
    if (items.length === 0) return null;
    return {
      items,
      poNo: items[0].poNo,
      supplierName: items[0].supplierName,
      totalWillPrint: items.reduce((s, i) => s + i.willPrint, 0),
    };
  }, [selectedMaterials, selectedPO, availableBatches]);

  // --- Print simulation ---
  const startPrintSimulation = () => {
    setPrintProgress(0);
    setPrintStatus('printing');
    printTimerRef.current = setInterval(() => {
      setPrintProgress(prev => {
        if (prev >= 100) { clearInterval(printTimerRef.current!); printTimerRef.current = null; return 100; }
        return prev + Math.floor(Math.random() * 8) + 3;
      });
    }, 100);
  };

  useEffect(() => {
    if (printProgress >= 100 && printStatus === 'printing' && pendingPrintRef.current) {
      const p = pendingPrintRef.current;
      setTimeout(() => {
        p.items.forEach(item => {
          createPrintTask({
            segmentBatchId: item.batchId,
            purchaseOrderNo: item.poNo,
            materialCode: item.materialCode,
            materialName: item.materialName,
            quantity: item.qty,
            startCode: item.startCode,
            endCode: item.endCode,
            outputMethod: 'PRINTER_API' as any,
            operator: supplierName || '供应商',
            operatorRole: UserRole.SUPPLIER,
          });
          markAsPrinted(item.batchId, item.materialCode, item.qty);
        });
        message.success(`✅ 打印成功！${p.totalQty.toLocaleString()} 张标签已发送至打印机`);
        setPrintStatus('idle');
        setPrintProgress(0);
        pendingPrintRef.current = null;
        setStep(1);
        setSelectedPO('');
        setSelectedMaterials([]);
      }, 400);
    }
  }, [printProgress, printStatus]);

  // --- Actions ---
  const goToConfirm = () => {
    if (mode === 'by-po') {
      if (!selectedPO || selectedMaterials.length === 0) { message.warning('请选择采购单和至少一种物料'); return; }
    }
    if (mode === 'manual') {
      if (!manualSearchMaterial) { message.warning('请选择物料'); return; }
      const hasAvailable = availableBatches.some(
        b => b.items.some(i => i.materialCode === manualSearchMaterial && i.usedCount === 0),
      );
      if (!hasAvailable) { message.warning('所选物料暂无可用码段，无法打印'); return; }
      setSelectedMaterials([manualSearchMaterial]);
    }
    setStep(2);
  };

  const handlePrint = () => {
    if (!printPreview || printPreview.totalWillPrint <= 0) return;
    pendingPrintRef.current = {
      items: printPreview.items.map((item: PrintPreviewItem): PendingPrintItem => ({
        batchId: item.batchId,
        poNo: item.poNo,
        materialCode: item.materialCode,
        materialName: item.materialName,
        qty: item.willPrint,
        startCode: item.startCode,
        endCode: item.endCode,
      })),
      totalQty: printPreview.totalWillPrint,
    };
    startPrintSimulation();
  };

  const toggleSelectAll = (checked: boolean) => {
    setSelectedMaterials(checked ? materialOptions.map(m => m.value) : []);
  };

  const reset = () => {
    setStep(1);
    setSelectedPO('');
    setSelectedMaterials([]);
    setManualSearchMaterial('');
  };

  const supplierPrintTasks = useMemo(() =>
    printTasks.filter(t => t.operatorRole === UserRole.SUPPLIER).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [printTasks],
  );

  // ==================== RENDER ====================
  return (
    <div>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={3} style={{ margin: 0 }}>
            <PrinterOutlined style={{ marginRight: 8, color: '#1677FF' }} />
            打印标签
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {supplierName} · 选择采购单和物料，系统将自动打印全部未打印码段
          </Text>
        </div>

        {/* ===== Print Progress Modal (no pause/cancel) ===== */}
        <Modal title="正在打印..." open={printStatus !== 'idle'} footer={null} closable={false} maskClosable={false} width={420}>
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <Progress type="circle" percent={printProgress}
              status={printProgress >= 100 ? 'success' : 'active'} strokeColor="#1677FF" />
            <div style={{ marginTop: 20 }}>
              <Text style={{ fontSize: 14 }}>
                {printProgress >= 100
                  ? '打印完成！'
                  : `正在打印 ${pendingPrintRef.current?.totalQty.toLocaleString() || 0} 张标签...`}
              </Text>
            </div>
            <div style={{ marginTop: 8 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {pendingPrintRef.current
                  ? `PO ${pendingPrintRef.current.items[0]?.poNo} · ${pendingPrintRef.current.items.length} 种物料`
                  : ''}
              </Text>
            </div>
          </div>
        </Modal>

        {/* Steps indicator */}
        <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'center' }}>
          <Steps current={step - 1} size="small" style={{ maxWidth: 400 }}
            items={[{ title: '选择打印内容' }, { title: '确认并打印' }]} />
        </div>

        {/* ===== STEP 1: Selection ===== */}
        {step === 1 && (
          <div>
            {/* Mode selector */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
              {([
                { key: 'by-po' as const, icon: <FileTextOutlined />, label: '按采购单打印', desc: '选PO → 选物料（可多选）' },
                { key: 'manual' as const, icon: <EditOutlined />, label: '手动输入', desc: '编码选择物料' },
              ]).map(m => (
                <div key={m.key} onClick={() => { setMode(m.key); setSelectedMaterials([]); setSelectedPO(''); }}
                  style={{
                    flex: 1, cursor: 'pointer', borderRadius: 8,
                    border: `2px solid ${mode === m.key ? '#1677FF' : '#E8E8E8'}`,
                    background: mode === m.key ? '#EFF6FF' : '#fff',
                    padding: '18px 16px', textAlign: 'center', transition: 'all 0.2s',
                  }}>
                  <div style={{ fontSize: 26, color: mode === m.key ? '#1677FF' : '#BFBFBF', marginBottom: 8 }}>
                    {m.icon}
                  </div>
                  <Text strong style={{ display: 'block', fontSize: 14 }}>{m.label}</Text>
                  <Text style={{ fontSize: 11, color: '#8C8C8C' }}>{m.desc}</Text>
                </div>
              ))}
            </div>

            {/* Selection form */}
            <Card style={{ borderRadius: 10 }}>
              {mode === 'by-po' && (
                <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>选择采购单（仅供应商打印）</Text>
                    <Select size="large" placeholder="搜索采购单号..." showSearch style={{ width: '100%' }}
                      value={selectedPO || undefined}
                      onChange={(v) => { setSelectedPO(v || ''); setSelectedMaterials([]); }}
                      options={poOptions}
                      filterOption={(input, option) =>
                        (option?.label as string || '').toLowerCase().includes(input.toLowerCase())} />
                  </div>

                  {selectedPO && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <Text strong style={{ fontSize: 13 }}>选择物料（可多选，全量打印）</Text>
                        <Checkbox
                          checked={selectedMaterials.length === materialOptions.length && materialOptions.length > 0}
                          indeterminate={selectedMaterials.length > 0 && selectedMaterials.length < materialOptions.length}
                          onChange={(e) => toggleSelectAll(e.target.checked)}>
                          全选
                        </Checkbox>
                      </div>
                      <Checkbox.Group
                        value={selectedMaterials}
                        onChange={(values) => setSelectedMaterials(values as string[])}
                        style={{ width: '100%', display: 'block' }}>
                        <div style={{
                          border: '1px solid #E8E8E8', borderRadius: 8, padding: '12px 16px',
                          maxHeight: 280, overflowY: 'auto',
                        }}>
                          {materialOptions.map(m => {
                            const batch = availableBatches.find(
                              b => b.purchaseOrderNo === selectedPO && b.items.some(i => i.materialCode === m.value),
                            );
                            const item = batch?.items.find(i => i.materialCode === m.value);
                            const remaining = item ? item.totalCount - item.usedCount : 0;
                            return (
                              <div key={m.value} style={{ padding: '6px 0', borderBottom: '1px solid #FAFAFA' }}>
                                <Checkbox value={m.value}>
                                  <Text style={{ fontSize: 13 }}>{m.label}</Text>
                                  <Text type="secondary" style={{ fontSize: 11, marginLeft: 8 }}>
                                    未打印 {remaining.toLocaleString()} 个
                                  </Text>
                                </Checkbox>
                              </div>
                            );
                          })}
                        </div>
                      </Checkbox.Group>
                      {selectedMaterials.length > 0 && (
                        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
                          已选 {selectedMaterials.length} 种物料，
                          共计 {selectedMaterials.reduce((sum, code) => {
                            const b = availableBatches.find(x => x.purchaseOrderNo === selectedPO && x.items.some(i => i.materialCode === code));
                            if (!b) return sum;
                            const item = b.items.find(i => i.materialCode === code);
                            return sum + (item ? item.totalCount - item.usedCount : 0);
                          }, 0).toLocaleString()} 张标签
                        </Text>
                      )}
                    </div>
                  )}

                  <Button type="primary" size="large" icon={<RightOutlined />} onClick={goToConfirm} block
                    disabled={!selectedPO || selectedMaterials.length === 0}>
                    确认打印信息
                  </Button>
                </Space>
              )}

              {mode === 'manual' && (
                <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>物料编码（库存物料）</Text>
                    <Select size="large" placeholder="搜索或输入物料编码..." showSearch style={{ width: '100%' }}
                      value={manualSearchMaterial || undefined}
                      onChange={(v) => setManualSearchMaterial(v || '')}
                      options={manualMaterialOptions}
                      filterOption={(input, option) =>
                        (option?.label as string || '').toLowerCase().includes(input.toLowerCase())} />
                    {manualSearchMaterial && (
                      <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>
                        {(() => {
                          const totalAvail = availableBatches
                            .reduce((s, b) => {
                              const item = b.items.find(i => i.materialCode === manualSearchMaterial);
                              return s + (item ? item.totalCount - item.usedCount : 0);
                            }, 0);
                          return totalAvail > 0
                            ? `可用码段：${totalAvail.toLocaleString()} 个`
                            : '⚠️ 该物料暂无可用码段';
                        })()}
                      </Text>
                    )}
                  </div>
                  <Button type="primary" size="large" icon={<RightOutlined />} onClick={goToConfirm} block
                    disabled={!manualSearchMaterial}>
                    确认打印信息
                  </Button>
                </Space>
              )}
            </Card>
          </div>
        )}

        {/* ===== STEP 2: Confirm & Print ===== */}
        {step === 2 && printPreview && (
          <div>
            <Card style={{ borderRadius: 10, marginBottom: 20 }}>
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <CheckCircleOutlined style={{ fontSize: 40, color: '#16A34A', marginBottom: 8 }} />
                <Title level={4} style={{ margin: 0 }}>打印信息确认</Title>
                <Text type="secondary">确认后将打印全部未打印码段，码段立即标记为已打印且不可撤销</Text>
              </div>

              <Descriptions column={2} bordered size="small" style={{ marginBottom: 20 }}>
                <Descriptions.Item label="采购单号">
                  <span className="mono" style={{ fontWeight: 600 }}>{printPreview.poNo}</span>
                </Descriptions.Item>
                <Descriptions.Item label="供应商">{printPreview.supplierName}</Descriptions.Item>
                <Descriptions.Item label="物料数量">
                  <Text strong>{printPreview.items.length} 种物料</Text>
                </Descriptions.Item>
                <Descriptions.Item label="合计打印">
                  <Text strong style={{ fontSize: 16, color: '#1677FF' }}>
                    {printPreview.totalWillPrint.toLocaleString()} 张标签
                  </Text>
                </Descriptions.Item>
              </Descriptions>

              <Divider />

              <div style={{ background: '#FAFBFC', borderRadius: 8, padding: '16px 20px', marginBottom: 20 }}>
                <Text strong style={{ display: 'block', marginBottom: 12, fontSize: 14 }}>📋 码段明细</Text>
                {printPreview.items.map((item, idx) => (
                  <div key={item.materialCode} style={{
                    padding: '10px 0',
                    borderBottom: idx < printPreview.items.length - 1 ? '1px solid #E8E8E8' : 'none',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ minWidth: 180 }}>
                        <Text style={{ fontSize: 13 }}>🏷️ {item.materialName}</Text>
                        <Tag style={{ marginLeft: 8, fontSize: 11 }}
                          color={item.source === SegmentSource.PO_SYNC ? 'processing' : 'success'}>
                          {SEGMENT_SOURCE_LABELS[item.source]}
                        </Tag>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <Text strong style={{ fontSize: 16, color: '#1677FF' }}>
                          {item.willPrint.toLocaleString()} 张
                        </Text>
                        <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>
                          号段：{item.startCode.slice(0, 16)}... ~ {item.endCode.slice(0, 16)}...
                        </Text>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{
                background: '#FFFBEB', borderRadius: 6, border: '1px solid #FDE68A',
                padding: '10px 14px', marginBottom: 20,
              }}>
                <Text style={{ fontSize: 12, color: '#92400E' }}>
                  ⚠️ 打印后这 {printPreview.totalWillPrint.toLocaleString()} 个码段将
                  <span style={{ fontWeight: 600 }}>立即标记为「已打印」</span>，不可撤销或重复打印。
                </Text>
              </div>

              <Space size={12} style={{ width: '100%', justifyContent: 'center' }}>
                <Button size="large" icon={<LeftOutlined />} onClick={reset}>返回修改</Button>
                <Button type="primary" size="large" icon={<PrinterOutlined />} onClick={handlePrint}
                  style={{ minWidth: 200, height: 48, fontSize: 16 }}>
                  确认打印 {printPreview.totalWillPrint.toLocaleString()} 张标签
                </Button>
              </Space>
            </Card>
          </div>
        )}
      </div>

      {/* ===== Print History ===== */}
      <Card style={{ borderRadius: 10, marginTop: 24 }}>
        <Text strong style={{ fontSize: 16, display: 'block', marginBottom: 16 }}>📋 打印历史</Text>
        <Table
          dataSource={supplierPrintTasks}
          rowKey="taskId"
          size="small"
          pagination={{ defaultPageSize: 10, showTotal: (t: number) => `共 ${t} 条` }}
          columns={[
            { title: '任务编号', dataIndex: 'taskId', width: 130, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
            { title: '采购单号', dataIndex: 'purchaseOrderNo', width: 120, render: (v: string) => v ? <span className="mono" style={{ fontSize: 12 }}>{v}</span> : <Text type="secondary">—</Text> },
            { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
            { title: '数量', dataIndex: 'quantity', width: 70, align: 'right' as const, render: (v: number) => <Text strong>{v.toLocaleString()}</Text> },
            { title: '号段批次', dataIndex: 'segmentBatchId', width: 130, render: (v: string) => <Text style={{ fontSize: 12 }}>{v}</Text> },
            {
              title: '状态', dataIndex: 'status', width: 80,
              render: (s: PrintTaskStatus) => {
                const m: Record<string, { c: string; t: string }> = {
                  CREATED: { c: 'default', t: '已创建' },
                  SENT: { c: 'processing', t: '已发送' },
                  COMPLETED: { c: 'success', t: '已完成' },
                  FAILED: { c: 'error', t: '失败' },
                };
                return <Tag color={m[s]?.c}>{m[s]?.t}</Tag>;
              },
            },
            { title: '时间', dataIndex: 'createdAt', width: 90, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t?.slice(0, 10)}</Text> },
          ]}
        />
      </Card>
    </div>
  );
}
