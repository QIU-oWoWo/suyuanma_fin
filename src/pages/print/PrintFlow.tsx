import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Button, Tag, Select, Input, Space, Typography, InputNumber, message, Divider, Card, Descriptions, Steps, Modal, Progress, Table,
} from 'antd';
import {
  PrinterOutlined,
  FileTextOutlined, EditOutlined,
  CheckCircleOutlined, RightOutlined, LeftOutlined, ArrowLeftOutlined,
} from '@ant-design/icons';
import { useSegmentStore } from '../../store/segmentStore';
import { usePrintStore } from '../../store/printStore';
import { usePermission } from '../../store/authStore';
import { AllocationMethod, PlatformRole, PrintMethod, PrintTaskStatus } from '../../types';

const { Title, Text } = Typography;

type PrintMode = 'by-po' | 'manual';

export default function PrintFlow() {
  const navigate = useNavigate();
  const { user } = usePermission();
  const { purchaseOrders, segmentBatches, updateBatchUsedCount } = useSegmentStore();
  const { createPrintTask, printTasks } = usePrintStore();
  const [searchParams] = useSearchParams();

  // --- Step tracking ---
  const [step, setStep] = useState<1 | 2>(1);

  // --- Selection state ---
  const [mode, setMode] = useState<PrintMode>('by-po');
  const [selectedPO, setSelectedPO] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [byPoQuantity, setByPoQuantity] = useState<number>(0);
  const [manualQuantity, setManualQuantity] = useState<number>(0);
  const [manualSearchMaterial, setManualSearchMaterial] = useState('');

  // 从URL参数自动选中PO和物料
  useEffect(() => {
    const poParam = searchParams.get('po');
    const materialParam = searchParams.get('material');
    if (poParam) {
      setSelectedPO(poParam);
    }
    if (materialParam) {
      setSelectedMaterial(materialParam);
    }
  }, [searchParams]);

  // --- Print job simulation ---
  const [printProgress, setPrintProgress] = useState(0);
  const [printStatus, setPrintStatus] = useState<'idle' | 'printing' | 'paused'>('idle');
  const printTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingPrintRef = useRef<{ poNo: string; materialCode: string; materialName: string; qty: number; startCode: string; endCode: string } | null>(null);

  const startPrintSimulation = () => {
    setPrintProgress(0);
    setPrintStatus('printing');
    printTimerRef.current = setInterval(() => {
      setPrintProgress((prev) => {
        if (prev >= 100) {
          clearInterval(printTimerRef.current!);
          printTimerRef.current = null;
          return 100;
        }
        return prev + Math.floor(Math.random() * 5) + 1;
      });
    }, 100);
  };

  const pausePrint = () => {
    if (printTimerRef.current) clearInterval(printTimerRef.current);
    printTimerRef.current = null;
    setPrintStatus('paused');
  };

  const cancelPrint = () => {
    if (printTimerRef.current) clearInterval(printTimerRef.current);
    printTimerRef.current = null;
    setPrintStatus('idle');
    setPrintProgress(0);
    pendingPrintRef.current = null;
    message.info('打印已取消');
  };

  // Complete print when progress reaches 100
  useEffect(() => {
    if (printProgress >= 100 && printStatus === 'printing' && pendingPrintRef.current) {
      const p = pendingPrintRef.current;
      setTimeout(() => {
        createPrintTask({
          printMethod: PrintMethod.BY_PO,
          purchaseOrderNo: p.poNo,
          materialCode: p.materialCode,
          materialName: p.materialName,
          quantity: p.qty,
          startCode: p.startCode,
          endCode: p.endCode,
          printNode: 'PRINT-SZ-FAC01',
          operator: user?.userName || '管理员',
          operatorRole: PlatformRole.ADMIN,
        });
        updateBatchUsedCount(p.materialCode, p.startCode, p.qty);
        message.success(`✅ 打印成功！${p.qty} 张标签已发送至打印机`);
        setPrintStatus('idle');
        setPrintProgress(0);
        pendingPrintRef.current = null;
        setStep(1);
        setSelectedPO('');
        setSelectedMaterial('');
        setManualQuantity(0);
        setManualSearchMaterial('');
      }, 400);
    }
  }, [printProgress, printStatus]);

  // --- Computed: what will be printed ---
  const printPreview = useMemo(() => {
    if (!selectedMaterial) return null;
    const matches = segmentBatches
      .filter((b) => b.materialCode === selectedMaterial)
      .filter((b) => selectedPO ? b.purchaseOrderNo === selectedPO : true);

    const batch = matches.sort((a, b) => b.totalCount - a.totalCount)[0];
    if (!batch) return null;

    const po = purchaseOrders.find((p) => p.purchaseOrderNo === batch.purchaseOrderNo);
    const item = po?.items.find((i) => i.materialCode === batch.materialCode);

    const qty = mode === 'manual' ? Math.min(manualQuantity, batch.totalCount) : Math.min(byPoQuantity, batch.totalCount);

    return {
      poNo: batch.purchaseOrderNo,
      supplierName: po?.supplierName || '',
      materialName: item?.materialName || batch.materialCode,
      materialCode: batch.materialCode,
      category: item?.category || '',
      totalCodes: batch.totalCount,
      willPrint: qty,
      startCode: batch.startCode.replace(/\d{9}$/, '000000001'),
      endCode: batch.startCode.replace(/\d{9}$/, String(qty).padStart(9, '0')),
      rangeStart: batch.startCode,
      rangeEnd: batch.endCode,
      alloc: batch.allocationMethod,
    };
  }, [selectedMaterial, selectedPO, manualQuantity, mode, segmentBatches, purchaseOrders]);

  // --- Options ---
  const poOptions = useMemo(() => {
    const selfPrintPOs = new Set(
      purchaseOrders
        .filter((p) => p.allocationMethod === AllocationMethod.SELF_PRINT_SHIP)
        .map((p) => p.purchaseOrderNo),
    );
    const set = new Set<string>();
    segmentBatches
      .filter((b) => b.totalCount > 0 && selfPrintPOs.has(b.purchaseOrderNo) && b.totalCount > b.usedCount)
      .forEach((b) => { set.add(b.purchaseOrderNo); });
    return Array.from(set).map((po) => {
      const p = purchaseOrders.find((x) => x.purchaseOrderNo === po);
      return { value: po, label: `${po} — ${p?.supplierName || ''}` };
    });
  }, [segmentBatches, purchaseOrders]);

  const materialOptions = useMemo(() => {
    const map = new Map<string, string>();
    const batches = selectedPO
      ? segmentBatches.filter((b) => b.purchaseOrderNo === selectedPO && b.totalCount > 0)
      : segmentBatches.filter((b) => b.totalCount > 0);

    batches.forEach((b) => {
      const po = purchaseOrders.find((p) => p.purchaseOrderNo === b.purchaseOrderNo);
      const item = po?.items.find((i) => i.materialCode === b.materialCode);
      if (!map.has(b.materialCode)) {
        map.set(b.materialCode, item?.materialName || b.materialCode);
      }
    });

    return Array.from(map.entries()).map(([code, name]) => ({
      value: code,
      label: `${name}（${code}）`,
    }));
  }, [segmentBatches, purchaseOrders, selectedPO]);

  // --- Actions ---
  const goToConfirm = () => {
    if (mode === 'by-po') {
      if (!selectedPO || !selectedMaterial || byPoQuantity <= 0) { message.warning('请完善打印信息'); return; }
      const batch = segmentBatches.find(b => b.purchaseOrderNo === selectedPO && b.materialCode === selectedMaterial);
      const maxQty = batch ? batch.totalCount - batch.usedCount : 0;
      if (byPoQuantity > maxQty) { message.warning(`超出可用数量，最多可打印 ${maxQty} 个`); return; }
    }
    if (mode === 'manual') {
      if (!manualSearchMaterial || manualQuantity <= 0) { message.warning('请选择物料并输入数量'); return; }
      const totalAvail = segmentBatches
        .filter(b => b.materialCode === manualSearchMaterial && b.totalCount > b.usedCount)
        .reduce((s, b) => s + b.totalCount - b.usedCount, 0);
      if (manualQuantity > totalAvail) { message.warning(`超出可用数量，最多可打印 ${totalAvail} 个`); return; }
      setSelectedMaterial(manualSearchMaterial);
    }
    setStep(2);
  };

  const handlePrint = () => {
    if (!printPreview || printPreview.willPrint <= 0) return;
    pendingPrintRef.current = {
      poNo: printPreview.poNo,
      materialCode: printPreview.materialCode,
      materialName: printPreview.materialName,
      qty: printPreview.willPrint,
      startCode: printPreview.startCode,
      endCode: printPreview.endCode,
    };
    startPrintSimulation();
  };

  const reset = () => {
    setStep(1);
    setSelectedPO('');
    setSelectedMaterial('');
    setByPoQuantity(0);
    setManualQuantity(0);
    setManualSearchMaterial('');
  };

  // ==================== RENDER ====================
  return (
    <div>
      {/* Back link */}
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate('/pending-list')}
        style={{ marginBottom: 16, padding: 0 }}>
        返回待打印清单
      </Button>

      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Title level={3} style={{ margin: 0 }}>
          <PrinterOutlined style={{ marginRight: 8, color: '#ED6A0C' }} />
          打印标签
        </Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          选择采购单和物料，系统将自动匹配对应码段进行打印
        </Text>
      </div>

      {/* ===== 打印进度模拟弹窗 ===== */}
      <Modal
        title="正在打印..."
        open={printStatus !== 'idle'}
        footer={null}
        closable={false}
        maskClosable={false}
        width={420}
      >
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <Progress
            type="circle"
            percent={printProgress}
            status={printProgress >= 100 ? 'success' : 'active'}
            strokeColor="#ED6A0C"
          />
          <div style={{ marginTop: 20 }}>
            <Text style={{ fontSize: 14 }}>
              {printProgress >= 100
                ? '打印完成！'
                : `正在打印 ${pendingPrintRef.current?.qty || 0} 张标签...`}
            </Text>
          </div>
          <div style={{ marginTop: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {pendingPrintRef.current
                ? `PO ${pendingPrintRef.current.poNo} · ${pendingPrintRef.current.materialName.slice(0, 16)}`
                : ''}
            </Text>
          </div>
          <Space style={{ marginTop: 24 }}>
            {printStatus === 'printing' && (
              <>
                <Button onClick={pausePrint} icon={<LeftOutlined />}>暂停</Button>
                <Button danger onClick={cancelPrint}>取消</Button>
              </>
            )}
            {printStatus === 'paused' && (
              <>
                <Button type="primary" onClick={startPrintSimulation}>继续打印</Button>
                <Button danger onClick={cancelPrint}>取消</Button>
              </>
            )}
          </Space>
        </div>
      </Modal>

      {/* Steps indicator */}
      <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'center' }}>
        <Steps
          current={step - 1}
          size="small"
          style={{ maxWidth: 400 }}
          items={[
            { title: '选择打印内容' },
            { title: '确认并打印' },
          ]}
        />
      </div>

      {/* ===== STEP 1: Selection ===== */}
      {step === 1 && (
        <div>
          {/* Mode selector */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
            {([
              { key: 'by-po' as const, icon: <FileTextOutlined />, label: '按采购单打印', desc: '选PO → 选物料' },
              { key: 'manual' as const, icon: <EditOutlined />, label: '手动输入', desc: '编码 + 数量' },
            ]).map((m) => (
              <div key={m.key} onClick={() => { setMode(m.key); setSelectedMaterial(''); setSelectedPO(''); }}
                style={{
                  flex: 1, cursor: 'pointer', borderRadius: 8,
                  border: `2px solid ${mode === m.key ? '#ED6A0C' : '#E8E8E8'}`,
                  background: mode === m.key ? '#FFF4EC' : '#fff',
                  padding: '18px 16px', textAlign: 'center', transition: 'all 0.2s',
                }}>
                <div style={{ fontSize: 26, color: mode === m.key ? '#ED6A0C' : '#BFBFBF', marginBottom: 8 }}>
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
                  <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>选择采购单</Text>
                  <Select size="large" placeholder="搜索采购单号或供应商..." showSearch style={{ width: '100%' }}
                    value={selectedPO || undefined} onChange={(v) => { setSelectedPO(v || ''); setSelectedMaterial(''); }}
                    options={poOptions}
                    filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())} />
                </div>
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>选择物料</Text>
                  <Select size="large" placeholder={selectedPO ? '选择需要打印的物料...' : '请先选择采购单'} showSearch style={{ width: '100%' }}
                    value={selectedMaterial || undefined}
                    onChange={(v) => {
                      setSelectedMaterial(v || '');
                      if (v) {
                        const batch = segmentBatches.find(b => b.purchaseOrderNo === selectedPO && b.materialCode === v);
                        setByPoQuantity(batch ? batch.totalCount - batch.usedCount : 0);
                      }
                    }}
                    disabled={!selectedPO} options={materialOptions} />
                </div>
                {selectedMaterial && (
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>打印数量</Text>
                    <InputNumber size="large" style={{ width: '100%' }} min={1}
                      max={(() => {
                        const batch = segmentBatches.find(b => b.purchaseOrderNo === selectedPO && b.materialCode === selectedMaterial);
                        return batch ? batch.totalCount - batch.usedCount : 0;
                      })()}
                      value={byPoQuantity || null} onChange={(v) => setByPoQuantity(v || 0)} />
                    <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>
                      还需打印 {(() => {
                        const batch = segmentBatches.find(b => b.purchaseOrderNo === selectedPO && b.materialCode === selectedMaterial);
                        return batch ? batch.totalCount - batch.usedCount : 0;
                      })()} 个
                    </Text>
                  </div>
                )}
                <Button type="primary" size="large" icon={<RightOutlined />} onClick={goToConfirm} block
                  disabled={!selectedPO || !selectedMaterial || byPoQuantity <= 0}>
                  生成码段并确认打印信息
                </Button>
              </Space>
            )}

            {mode === 'manual' && (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>物料编码</Text>
                  <Select size="large" placeholder="搜索物料名称或编码..." showSearch style={{ width: '100%' }}
                    value={manualSearchMaterial || undefined} onChange={(v) => setManualSearchMaterial(v || '')}
                    options={materialOptions}
                    filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())} />
                </div>
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>打印数量</Text>
                  <InputNumber size="large" placeholder="输入需要打印的标签数量" style={{ width: '100%' }} min={1}
                    value={manualQuantity || null} onChange={(v) => setManualQuantity(v || 0)} />
                </div>
                <Button type="primary" size="large" icon={<RightOutlined />} onClick={goToConfirm} block
                  disabled={!manualSearchMaterial || manualQuantity <= 0}>
                  生成码段并确认打印信息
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
              <Text type="secondary">请确认以下打印内容，确认后码段将立即标记为已打印</Text>
            </div>

            <Descriptions column={2} bordered size="small" style={{ marginBottom: 20 }}>
              <Descriptions.Item label="采购单号">
                <span className="mono" style={{ fontWeight: 600 }}>{printPreview.poNo}</span>
              </Descriptions.Item>
              <Descriptions.Item label="供应商">{printPreview.supplierName}</Descriptions.Item>
              <Descriptions.Item label="物料名称">
                <Text strong>{printPreview.materialName}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="物料编码">
                <span className="mono">{printPreview.materialCode}</span>
              </Descriptions.Item>
              <Descriptions.Item label="品类">{printPreview.category || '—'}</Descriptions.Item>
              <Descriptions.Item label="交付方式">
                {printPreview.alloc === AllocationMethod.UNALLOCATED ? <Tag color="warning">待选择</Tag> :
                 printPreview.alloc === AllocationMethod.SYNC_WITH_PO ? <Tag color="processing">随PO同步</Tag> :
                 printPreview.alloc === AllocationMethod.WAREHOUSE_INSPECTION ? <Tag color="success">库管到货查验贴标</Tag> :
                 <Tag>自行打印快递</Tag>}
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <div style={{ background: '#FAFBFC', borderRadius: 8, padding: '16px 20px', marginBottom: 20 }}>
              <Text strong style={{ display: 'block', marginBottom: 12, fontSize: 14 }}>📋 码段信息</Text>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>号段总量</Text>
                  <Text strong style={{ fontSize: 18 }}>{printPreview.totalCodes.toLocaleString()} 个</Text>
                </div>
                <div>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>本次打印数量</Text>
                  <Text strong style={{ fontSize: 22, color: '#ED6A0C' }}>{printPreview.willPrint.toLocaleString()} 张</Text>
                </div>
                <div>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>本次打印号段</Text>
                  <div className="mono" style={{ fontSize: 11, color: '#595959', marginTop: 2 }}>
                    <div>{printPreview.startCode}</div>
                    <div>~ {printPreview.endCode}</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{
              background: '#FFFBEB', borderRadius: 6, border: '1px solid #FDE68A',
              padding: '10px 14px', marginBottom: 20,
            }}>
              <Text style={{ fontSize: 12, color: '#92400E' }}>
                ⚠️ 打印后这 {printPreview.willPrint} 个码段将<span style={{ fontWeight: 600 }}>立即标记为「已打印」</span>，不可撤销或重复打印。
              </Text>
            </div>

            <Space size={12} style={{ width: '100%', justifyContent: 'center' }}>
              <Button size="large" icon={<LeftOutlined />} onClick={reset}>返回修改</Button>
              <Button type="primary" size="large" icon={<PrinterOutlined />} onClick={handlePrint}
                style={{ minWidth: 200, height: 48, fontSize: 16 }}>
                确认打印 {printPreview.willPrint} 张标签
              </Button>
            </Space>
          </Card>
        </div>
      )}
      </div>

      {/* ===== 打印历史 ===== */}
      <Card style={{ borderRadius: 10, marginTop: 24 }}>
        <Text strong style={{ fontSize: 16, display: 'block', marginBottom: 16 }}>📋 打印历史</Text>
        <Table
          dataSource={[...printTasks].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
          rowKey="taskId"
          size="small"
          pagination={{ defaultPageSize: 10, showTotal: (t: number) => `共 ${t} 条` }}
          columns={[
            { title: '任务编号', dataIndex: 'taskId', width: 130, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
            { title: '采购单号', dataIndex: 'purchaseOrderNo', width: 120, render: (v: string) => v ? <span className="mono" style={{ fontSize: 12 }}>{v}</span> : <Text type="secondary">—</Text> },
            { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
            { title: '数量', dataIndex: 'quantity', width: 60, align: 'right' as const, render: (v: number) => <Text strong>{v.toLocaleString()}</Text> },
            { title: '打印机', dataIndex: 'printNode', width: 130, render: (v: string) => <Text style={{ fontSize: 12 }}>{v}</Text> },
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
