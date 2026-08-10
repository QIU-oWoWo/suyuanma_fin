import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Button, Tag, Select, Space, Typography, InputNumber, message, Card, Descriptions, Steps,
  Table, Divider, Modal, Progress,
} from 'antd';
import {
  PrinterOutlined,
  FileTextOutlined, EditOutlined,
  CheckCircleOutlined, ArrowLeftOutlined,
} from '@ant-design/icons';
import { useSegmentStore } from '../../store/segmentStore';
import { usePrintStore } from '../../store/printStore';
import { usePermission } from '../../store/authStore';
import { AllocationMethod, PlatformRole, PrintMethod, PrintTaskStatus } from '../../types';

const { Title, Text } = Typography;

type PrintMode = 'by-po' | 'manual';

export default function SupplierPrintCenter() {
  const navigate = useNavigate();
  const { user } = usePermission();
  const { purchaseOrders, segmentBatches, updateBatchUsedCount } = useSegmentStore();
  const { createPrintTask, printTasks } = usePrintStore();
  const [searchParams] = useSearchParams();

  const supplierCode = user?.supplierCode || '000002';

  // --- Step ---
  const [step, setStep] = useState<1 | 2>(1);

  // --- Selection ---
  const [mode, setMode] = useState<PrintMode>('by-po');
  const [selectedPO, setSelectedPO] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [byPoQuantity, setByPoQuantity] = useState<number>(0);
  const [manualQuantity, setManualQuantity] = useState<number>(0);
  const [manualSearchMaterial, setManualSearchMaterial] = useState('');
  const [manualSource, setManualSource] = useState<'po' | 'supplement'>('po');
  const [manualPO, setManualPO] = useState('');

  // --- Print progress simulation ---
  const [printProgress, setPrintProgress] = useState(0);
  const [printStatus, setPrintStatus] = useState<'idle' | 'printing' | 'paused'>('idle');
  const printTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingPrintRef = useRef<{ poNo: string; materialCode: string; materialName: string; qty: number; startCode: string; endCode: string } | null>(null);

  // URL 参数预填
  useEffect(() => {
    const poParam = searchParams.get('po');
    const materialParam = searchParams.get('material');
    if (poParam) setSelectedPO(poParam);
    if (materialParam) {
      if (mode === 'by-po') setSelectedMaterial(materialParam);
      else setManualSearchMaterial(materialParam);
    }
  }, [searchParams]);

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

  const cancelPrint = () => {
    if (printTimerRef.current) clearInterval(printTimerRef.current);
    printTimerRef.current = null;
    setPrintStatus('idle');
    setPrintProgress(0);
    pendingPrintRef.current = null;
  };

  // 打印完成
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
          printNode: 'PRINT-DG-FAC01',
          operator: user?.userName || '供应商',
          operatorRole: PlatformRole.SUPPLIER,
        });
        updateBatchUsedCount(p.materialCode, p.startCode, p.qty);
        message.success(`✅ 打印成功！${p.qty} 张标签已发送至打印机`);
        setPrintStatus('idle');
        setPrintProgress(0);
        pendingPrintRef.current = null;
        reset();
      }, 400);
    }
  }, [printProgress, printStatus]);

  // --- 供应商可打印的 PO（只有 SYNC_WITH_PO 的） ---
  const mySyncPOs = useMemo(() => {
    return purchaseOrders.filter(
      (p) => p.supplierCode === supplierCode &&
        p.allocationMethod === AllocationMethod.SYNC_WITH_PO,
    );
  }, [purchaseOrders, supplierCode]);

  // --- PO 选项 ---
  const poOptions = useMemo(() => {
    const set = new Set<string>();
    segmentBatches
      .filter((b) => b.totalCount > b.usedCount && b.allocationMethod === AllocationMethod.SYNC_WITH_PO)
      .forEach((b) => {
        const po = mySyncPOs.find((p) => p.purchaseOrderNo === b.purchaseOrderNo);
        if (po) set.add(b.purchaseOrderNo);
      });
    return Array.from(set).map((poNo) => {
      const po = mySyncPOs.find((x) => x.purchaseOrderNo === poNo);
      return { value: poNo, label: `${poNo} — ${po?.supplierName || ''}` };
    });
  }, [segmentBatches, mySyncPOs]);

  // --- 物料选项（物料维度汇总可用数） ---
  const materialOptions = useMemo(() => {
    const map = new Map<string, { name: string; avail: number }>();
    const batches = selectedPO
      ? segmentBatches.filter((b) => b.purchaseOrderNo === selectedPO && b.totalCount > b.usedCount)
      : segmentBatches.filter((b) => b.allocationMethod === AllocationMethod.SYNC_WITH_PO && b.totalCount > b.usedCount);

    batches.forEach((b) => {
      if (b.allocationMethod !== AllocationMethod.SYNC_WITH_PO) return;
      const po = mySyncPOs.find((p) => p.purchaseOrderNo === b.purchaseOrderNo);
      if (!po) return;
      const item = po.items.find((i) => i.materialCode === b.materialCode);
      const batchAvail = b.totalCount - b.usedCount;
      const existing = map.get(b.materialCode);
      map.set(b.materialCode, {
        name: item?.materialName || b.materialCode,
        avail: (existing?.avail || 0) + batchAvail,  // 跨PO累加
      });
    });
    return Array.from(map.entries()).map(([code, { name, avail }]) => ({
      value: code,
      label: `${name}（${code}）`,
    }));
  }, [segmentBatches, mySyncPOs, selectedPO]);

  // --- 打印预览（物料维度汇总可用数） ---
  const printPreview = useMemo(() => {
    const mc = mode === 'manual' ? manualSearchMaterial : selectedMaterial;
    if (!mc) return null;
    const effectivePO = mode === 'manual' && manualSource === 'po' ? manualPO : (mode === 'manual' && manualSource === 'supplement' ? '' : selectedPO);
    const matches = segmentBatches
      .filter((b) => b.materialCode === mc)
      .filter((b) => {
        if (mode === 'manual' && manualSource === 'supplement') return !b.purchaseOrderNo;
        return b.allocationMethod === AllocationMethod.SYNC_WITH_PO;
      })
      .filter((b) => effectivePO ? b.purchaseOrderNo === effectivePO : true);
    const totalAvail = matches.reduce((sum, b) => sum + b.totalCount - b.usedCount, 0);
    const batch = matches.sort((a, b) => (b.totalCount - b.usedCount) - (a.totalCount - a.usedCount))[0];
    if (!batch || totalAvail <= 0) return null;

    const po = mySyncPOs.find((p) => p.purchaseOrderNo === batch.purchaseOrderNo);
    const item = po?.items.find((i) => i.materialCode === batch.materialCode);
    const qty = mode === 'manual' ? Math.min(manualQuantity, totalAvail) : Math.min(byPoQuantity, totalAvail);

    return {
      poNo: batch.purchaseOrderNo,
      supplierName: po?.supplierName || user?.supplierName || '',
      materialName: item?.materialName || mc,
      materialCode: mc,
      category: item?.category || '',
      totalCodes: batch.totalCount,
      availableCodes: totalAvail,
      willPrint: qty,
      startCode: batch.startCode.replace(/\d{9}$/, String(batch.usedCount + 1).padStart(9, '0')),
      endCode: batch.startCode.replace(/\d{9}$/, String(batch.usedCount + qty).padStart(9, '0')),
      rangeStart: batch.startCode,
      rangeEnd: batch.endCode,
    };
  }, [selectedMaterial, manualSearchMaterial, selectedPO, manualPO, manualSource, manualQuantity, byPoQuantity, mode, segmentBatches, mySyncPOs, user]);

  // --- 操作 ---
  const goToConfirm = () => {
    if (mode === 'by-po') {
      if (!selectedPO || !selectedMaterial || byPoQuantity <= 0) { message.warning('请完善打印信息'); return; }
      const batch = segmentBatches.find(b => b.purchaseOrderNo === selectedPO && b.materialCode === selectedMaterial && b.allocationMethod === AllocationMethod.SYNC_WITH_PO);
      const maxQty = batch ? batch.totalCount - batch.usedCount : 0;
      if (byPoQuantity > maxQty) { message.warning(`超出可用数量，最多可打印 ${maxQty} 个`); return; }
    }
    if (mode === 'manual') {
      if (!manualSearchMaterial || manualQuantity <= 0) { message.warning('请选择物料并输入数量'); return; }
      if (manualSource === 'po' && !manualPO) { message.warning('请选择采购单'); return; }
      const batches = segmentBatches.filter(b => {
        if (b.materialCode !== manualSearchMaterial) return false;
        if (b.totalCount <= b.usedCount) return false;
        if (manualSource === 'supplement') return !b.purchaseOrderNo;
        if (manualPO) return b.purchaseOrderNo === manualPO;
        return b.allocationMethod === AllocationMethod.SYNC_WITH_PO;
      });
      const totalAvail = batches.reduce((sum, b) => sum + b.totalCount - b.usedCount, 0);
      if (manualQuantity > totalAvail) { message.warning(`超出可用数量，最多可打印 ${totalAvail} 个`); return; }
      setSelectedMaterial(manualSearchMaterial);
      if (manualSource === 'po') setSelectedPO(manualPO);
      else setSelectedPO('');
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
    setManualSource('po');
    setManualPO('');
  };

  // --- 打印历史 ---
  const myHistory = useMemo(() => {
    return printTasks
      .filter((t) => t.operatorRole === PlatformRole.SUPPLIER)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [printTasks]);

  return (
    <div>
      {/* 返回 */}
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate('/supplier/pending-list')}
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
          选择采购单和物料，系统将自动匹配已接收码段进行打印
        </Text>
      </div>

      {/* 打印进度弹窗 */}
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
                ? `PO ${pendingPrintRef.current.poNo} · ${(pendingPrintRef.current.materialName || '').slice(0, 16)}`
                : ''}
            </Text>
          </div>
          {printStatus === 'printing' && (
            <Button danger onClick={cancelPrint} style={{ marginTop: 20 }}>取消打印</Button>
          )}
        </div>
      </Modal>

      {/* Steps */}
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

      {/* ===== STEP 1 ===== */}
      {step === 1 && (
        <div>
          {/* 模式选择 */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
            {([
              { key: 'by-po' as const, icon: <FileTextOutlined />, label: '按采购单打印', desc: '选PO → 选物料 → 自动取号' },
              { key: 'manual' as const, icon: <EditOutlined />, label: '手动输入', desc: '输物料编码 + 数量' },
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

          <Card style={{ borderRadius: 10 }}>
            {mode === 'by-po' && (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>选择采购单</Text>
                  <Select size="large" placeholder="搜索采购单号..." showSearch style={{ width: '100%' }}
                    value={selectedPO || undefined} onChange={(v) => { setSelectedPO(v || ''); setSelectedMaterial(''); }}
                    options={poOptions}
                    filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())}
                    notFoundContent={<Text type="secondary">暂无可用采购单</Text>}
                  />
                </div>
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>选择物料</Text>
                  <Select size="large" placeholder={selectedPO ? '选择需要打印的物料...' : '请先选择采购单'} showSearch style={{ width: '100%' }}
                    value={selectedMaterial || undefined}
                    onChange={(v) => {
                      setSelectedMaterial(v || '');
                      if (v) {
                        const batch = segmentBatches.find(b => b.purchaseOrderNo === selectedPO && b.materialCode === v && b.allocationMethod === AllocationMethod.SYNC_WITH_PO);
                        setByPoQuantity(batch ? batch.totalCount - batch.usedCount : 0);
                      }
                    }}
                    disabled={!selectedPO} options={materialOptions}
                    notFoundContent={<Text type="secondary">暂无可打印物料</Text>}
                  />
                </div>
                {selectedMaterial && (
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>打印数量</Text>
                    <InputNumber size="large" style={{ width: '100%' }} min={1}
                      max={(() => {
                        const batch = segmentBatches.find(b => b.purchaseOrderNo === selectedPO && b.materialCode === selectedMaterial && b.allocationMethod === AllocationMethod.SYNC_WITH_PO);
                        return batch ? batch.totalCount - batch.usedCount : 0;
                      })()}
                      value={byPoQuantity || null} onChange={(v) => setByPoQuantity(v || 0)} />
                    <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>
                      还需打印 {(() => {
                        const batch = segmentBatches.find(b => b.purchaseOrderNo === selectedPO && b.materialCode === selectedMaterial && b.allocationMethod === AllocationMethod.SYNC_WITH_PO);
                        return batch ? batch.totalCount - batch.usedCount : 0;
                      })()} 个 · 可用 {(() => {
                        return segmentBatches.filter(b => b.materialCode === selectedMaterial && b.allocationMethod === AllocationMethod.SYNC_WITH_PO && mySyncPOs.some(p => p.purchaseOrderNo === b.purchaseOrderNo)).reduce((s, b) => s + b.totalCount - b.usedCount, 0);
                      })()} 个
                    </Text>
                  </div>
                )}
                <Button type="primary" size="large" onClick={goToConfirm} block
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
                    value={manualSearchMaterial || undefined} onChange={(v) => { setManualSearchMaterial(v || ''); setManualPO(''); }}
                    options={materialOptions}
                    filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())}
                    notFoundContent={<Text type="secondary">暂无可打印物料</Text>}
                  />
                </div>
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>关联采购单</Text>
                  <Select size="large" placeholder="选择采购单或选补号..." showSearch style={{ width: '100%' }}
                    value={manualSource === 'supplement' ? '__supplement__' : (manualPO || undefined)}
                    onChange={(v) => {
                      if (v === '__supplement__') { setManualSource('supplement'); setManualPO(''); }
                      else { setManualSource('po'); setManualPO(v); }
                    }}
                    disabled={!manualSearchMaterial}
                    options={[
                      ...poOptions.filter(o => {
                        const po = mySyncPOs.find(p => p.purchaseOrderNo === o.value);
                        return po && po.items.some(i => i.needsTraceCode && i.materialCode === manualSearchMaterial);
                      }),
                      { value: '__supplement__', label: '补号（不关联采购单）' },
                    ]}
                    filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())}
                  />
                </div>
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>打印数量</Text>
                  <InputNumber size="large" placeholder="输入需要打印的标签数量" style={{ width: '100%' }} min={1}
                    max={(() => {
                      if (!manualSearchMaterial) return undefined;
                      const batches = segmentBatches.filter((b) => {
                        if (b.materialCode !== manualSearchMaterial) return false;
                        if (b.totalCount <= b.usedCount) return false;
                        if (manualSource === 'supplement') return !b.purchaseOrderNo;
                        if (manualPO) return b.purchaseOrderNo === manualPO;
                        return b.allocationMethod === AllocationMethod.SYNC_WITH_PO;
                      });
                      const totalAvail = batches.reduce((sum, b) => sum + b.totalCount - b.usedCount, 0);
                      return totalAvail > 0 ? totalAvail : undefined;
                    })()}
                    value={manualQuantity || null} onChange={(v) => setManualQuantity(v || 0)} />
                  {manualSearchMaterial && (
                    <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>
                      {manualSource === 'po' && !manualPO && '请在上方选择关联采购单'}
                      {manualSource === 'po' && manualPO && (() => {
                        const batch = segmentBatches.find(b => b.purchaseOrderNo === manualPO && b.materialCode === manualSearchMaterial);
                        const remaining = batch ? batch.totalCount - batch.usedCount : 0;
                        const totalAvail = segmentBatches
                          .filter(b => b.materialCode === manualSearchMaterial && b.allocationMethod === AllocationMethod.SYNC_WITH_PO && mySyncPOs.some(p => p.purchaseOrderNo === b.purchaseOrderNo))
                          .reduce((s, b) => s + b.totalCount - b.usedCount, 0);
                        return `还需打印 ${remaining} 个 · 可用 ${totalAvail} 个`;
                      })()}
                      {manualSource === 'supplement' && (() => {
                        const totalAvail = segmentBatches
                          .filter(b => b.materialCode === manualSearchMaterial && !b.purchaseOrderNo && b.totalCount > b.usedCount)
                          .reduce((s, b) => s + b.totalCount - b.usedCount, 0);
                        return `可用 ${totalAvail} 个`;
                      })()}
                    </Text>
                  )}
                </div>
                <Button type="primary" size="large" onClick={goToConfirm} block
                  disabled={!manualSearchMaterial || manualQuantity <= 0 || (manualSource === 'po' && !manualPO)}>
                  生成码段并确认打印信息
                </Button>
              </Space>
            )}
          </Card>
        </div>
      )}

      {/* ===== STEP 2: 确认打印（对标管理员 PrintFlow） ===== */}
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
                <Tag color="processing">随PO同步</Tag>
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

              {printPreview.availableCodes < printPreview.totalCodes && (
                <div style={{
                  background: '#FFFBEB', borderRadius: 6, border: '1px solid #FDE68A',
                  padding: '10px 14px', marginTop: 12,
                }}>
                  <Text style={{ fontSize: 12, color: '#92400E' }}>
                    ⚠️ 可用码段不足，建议打印可用部分后返回待打印清单申请补号
                  </Text>
                </div>
              )}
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
              <Button size="large" onClick={reset}>返回修改</Button>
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
          dataSource={myHistory}
          rowKey="taskId"
          size="small"
          pagination={{ defaultPageSize: 10, showTotal: (t: number) => `共 ${t} 条` }}
          columns={[
            { title: '任务编号', dataIndex: 'taskId', width: 130, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
            { title: '采购单号', dataIndex: 'purchaseOrderNo', width: 120, render: (v: string) => v ? <span className="mono" style={{ fontSize: 12 }}>{v}</span> : <Text type="secondary">—</Text> },
            { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
            { title: '数量', dataIndex: 'quantity', width: 60, align: 'right' as const, render: (v: number) => <Text strong>{v}</Text> },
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
