import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button, Space, Typography, Card, Table,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PrinterOutlined,
} from '@ant-design/icons';
import { useSegmentStore } from '../../store/segmentStore';
import { AllocationMethod, POItem } from '../../types';

const { Title, Text } = Typography;

interface MaterialProgress {
  materialCode: string;
  materialName: string;
  totalCodes: number;
  printedQty: number;
  available: number;
  done: boolean;
}

interface PORow {
  purchaseOrderNo: string;
  supplierName: string;
  materials: MaterialProgress[];
  traceableQuantity: number;
  createdAt: string;
  items: POItem[];
  status: string;
  totalQuantity: number;
}

export default function AdminPendingList() {
  const navigate = useNavigate();
  const { purchaseOrders, segmentBatches } = useSegmentStore();

  // ========== 待打印数据 ==========
  const pendingData = useMemo<PORow[]>(() => {
    return purchaseOrders
      .filter((p) =>
        p.allocationMethod === AllocationMethod.SELF_PRINT_SHIP &&
        segmentBatches.some((b) => b.purchaseOrderNo === p.purchaseOrderNo && b.totalCount > 0),
      )
      .map((po) => {
        const batches = segmentBatches.filter((b) => b.purchaseOrderNo === po.purchaseOrderNo && b.totalCount > 0);
        const traceItems = po.items.filter((i) => i.needsTraceCode);

        const materials: MaterialProgress[] = traceItems.map((item) => {
          const batch = batches.find((b) => b.materialCode === item.materialCode);
          const totalCodes = batch?.totalCount || 0;
          const printedQty = batch?.usedCount || 0;
          const available = Math.max(0, totalCodes - printedQty);
          return {
            materialCode: item.materialCode,
            materialName: item.materialName,
            totalCodes,
            printedQty,
            available,
            done: totalCodes > 0 && printedQty >= totalCodes,
          };
        }).filter((m) => m.totalCodes > 0 && !m.done);

        return {
          purchaseOrderNo: po.purchaseOrderNo,
          supplierName: po.supplierName,
          materials,
          traceableQuantity: po.traceableQuantity,
          createdAt: po.createdAt,
          items: po.items,
          status: po.status,
          totalQuantity: po.totalQuantity,
        };
      })
      .filter((p) => p.materials.length > 0)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [purchaseOrders, segmentBatches]);

  // ========== 左边框颜色（对标 AdminWorkspace） ==========
  const getRowClassName = (r: PORow) => {
    const allFresh = r.materials.every((m) => m.printedQty === 0);
    if (allFresh) return 'pending-row--fresh';
    return 'pending-row--partial';
  };

  // ========== 表格列（对标 AdminWorkspace 采购单列表） ==========
  const columns: ColumnsType<PORow> = [
    {
      title: '采购单号', dataIndex: 'purchaseOrderNo', width: 150,
      render: (v: string) => <span className="mono" style={{ fontWeight: 600, fontSize: 13 }}>{v}</span>,
    },
    {
      title: '供应商', dataIndex: 'supplierName', width: 160, ellipsis: true,
      render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text>,
    },
    {
      title: '物料', key: 'material', width: 220,
      render: (_: any, r: PORow) => (
        <Space direction="vertical" size={0}>
          {r.materials.map((m) => (
            <Text key={m.materialCode} style={{ fontSize: 12 }}>
              🏷️ {m.materialName.length > 14 ? m.materialName.slice(0, 14) + '...' : m.materialName}
              <Text type="secondary"> ×{m.totalCodes.toLocaleString()}</Text>
            </Text>
          ))}
        </Space>
      ),
    },
    {
      title: '打印进度', key: 'progress', width: 200,
      render: (_: any, r: PORow) => (
        <Space direction="vertical" size={2}>
          {r.materials.map((m) => {
            const pct = m.totalCodes > 0 ? Math.round((m.printedQty / m.totalCodes) * 100) : 0;
            return (
              <div key={m.materialCode} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 60, height: 6, borderRadius: 3, background: '#F0F0F0', overflow: 'hidden', flexShrink: 0 }}>
                  <div style={{
                    height: '100%', borderRadius: 3,
                    background: m.done ? '#16A34A' : '#ED6A0C',
                    width: `${pct}%`, transition: 'width 0.3s',
                  }} />
                </div>
                <Text style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                  <Text strong style={{ color: '#ED6A0C' }}>{m.printedQty}</Text>
                  <Text type="secondary">/{m.totalCodes}</Text>
                </Text>
              </div>
            );
          })}
        </Space>
      ),
    },
    {
      title: '创建日期', dataIndex: 'createdAt', width: 110,
      render: (v: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{v.slice(0, 10)}</Text>,
    },
    {
      title: '操作', key: 'action', width: 160, fixed: 'right' as const,
      render: (_: any, r: PORow) => (
        <Space size={4}>
          <Button type="primary" size="small" icon={<PrinterOutlined />}
            onClick={() => navigate(`/print-center?po=${r.purchaseOrderNo}`)}>
            去打印
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>待打印清单</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          基地自行打印快递的采购单，按采购单追踪码段打印进度
        </Text>
      </div>

      {/* ===== 待打印清单 Table ===== */}
      <Card
        title={<Text strong style={{ fontSize: 16 }}>待打印清单（{pendingData.length}个采购单）</Text>}
        style={{ borderRadius: 10, marginBottom: 24 }}
      >
        <Table
          columns={columns}
          dataSource={pendingData}
          rowKey="purchaseOrderNo"
          rowClassName={getRowClassName}
          scroll={{ x: 1000 }}
          size="middle"
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: ['10', '15', '20', '50'],
            showTotal: (t: number) => `共 ${t} 条`,
          }}
        />
      </Card>

      <style>{`
        .pending-row--fresh td:first-child { border-left: 3px solid #16A34A !important; }
        .pending-row--partial td:first-child { border-left: 3px solid #ED6A0C !important; }
      `}</style>

    </div>
  );
}
