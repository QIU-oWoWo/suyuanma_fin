import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Space, Typography, Card, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PrinterOutlined } from '@ant-design/icons';
import { useCodeStore } from '../../store/codeStore';
import { useAdminStore } from '../../store/adminStore';
import { SegmentBatch, SegmentSource, PermissionStatus, NodeMaterialPermission } from '../../types';

const { Title, Text } = Typography;

type PrintMethod = 'supplier' | 'base';

interface MaterialProgress {
  materialCode: string;
  materialName: string;
  batchId: string;
  totalCodes: number;
}

interface PORow {
  key: string;
  purchaseOrderNo: string;
  supplierName: string;
  supplierCode: string;
  printMethod: PrintMethod;
  materials: MaterialProgress[];
  createdAt: string;
  batches: SegmentBatch[];
}

const PRINT_METHOD_LABELS: Record<PrintMethod, string> = {
  supplier: '供应商打印',
  base: '基地打印',
};

/** 白名单判定单批次打印方式 */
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

export default function POManagement() {
  const navigate = useNavigate();
  const { segmentBatches } = useCodeStore();
  const { nodePermissions } = useAdminStore();

  // ========== 待打印数据（仅未打印订单，按 PO+打印方式 分组） ==========
  const pendingData = useMemo<PORow[]>(() => {
    // 1. 过滤：有采购单号 & 至少一个物料项完全未打印（二元状态：usedCount===0=未打印）
    const activeBatches = segmentBatches.filter(
      b => b.purchaseOrderNo && b.items.some(i => i.usedCount === 0),
    );

    // 2. 按 (采购单号, 打印方式) 分组 — 同一PO不同打印方式拆成两行
    const groupMap = new Map<string, { method: PrintMethod; batches: SegmentBatch[] }>();
    activeBatches.forEach(b => {
      const method = determinePrintMethod(b, nodePermissions);
      const gkey = `${b.purchaseOrderNo}__${method}`;
      if (!groupMap.has(gkey)) {
        groupMap.set(gkey, { method, batches: [] });
      }
      groupMap.get(gkey)!.batches.push(b);
    });

    // 3. 构建行数据
    const rows: PORow[] = [];
    groupMap.forEach((group, gkey) => {
      const { method, batches } = group;
      const materials: MaterialProgress[] = batches.flatMap(b =>
        b.items
          .filter(i => i.usedCount === 0)
          .map(i => ({
            materialCode: i.materialCode,
            materialName: i.materialName,
            batchId: b.batchId,
            totalCodes: i.totalCount,
          })),
      );

      rows.push({
        key: gkey,
        purchaseOrderNo: batches[0].purchaseOrderNo,
        supplierName: batches[0].supplierName,
        supplierCode: batches[0].supplierCode,
        printMethod: method,
        materials,
        createdAt: batches.reduce(
          (earliest, b) => (b.generatedAt < earliest ? b.generatedAt : earliest),
          batches[0].generatedAt,
        ),
        batches,
      });
    });

    // 4. 排序：基地打印优先，其次按时间倒序
    return rows.sort((a, b) => {
      if (a.printMethod !== b.printMethod) return a.printMethod === 'base' ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [segmentBatches, nodePermissions]);

  // ========== 左边框颜色：区分打印方式 ==========
  const getRowClassName = (r: PORow) =>
    r.printMethod === 'base' ? 'po-row--base' : 'po-row--supplier';

  // ========== 表格列 ==========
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
      title: '物料', key: 'material', width: 280,
      render: (_: any, r: PORow) => (
        <Space direction="vertical" size={2}>
          {r.materials.map(m => (
            <Text key={m.materialCode} style={{ fontSize: 12 }}>
              🏷️ {m.materialName.length > 14 ? m.materialName.slice(0, 14) + '...' : m.materialName}
              <Text type="secondary"> ×{m.totalCodes.toLocaleString()}</Text>
              <Tag style={{ fontSize: 10, marginLeft: 6, lineHeight: '16px' }} color="default">待打印</Tag>
            </Text>
          ))}
        </Space>
      ),
    },
    {
      title: '打印类型', dataIndex: 'printMethod', width: 110, align: 'center' as const,
      render: (v: PrintMethod) => (
        <Tag color={v === 'supplier' ? 'blue' : 'orange'} style={{ fontSize: 12 }}>
          {PRINT_METHOD_LABELS[v]}
        </Tag>
      ),
    },
    {
      title: '创建日期', dataIndex: 'createdAt', width: 110,
      render: (v: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{v.slice(0, 10)}</Text>,
    },
    {
      title: '操作', key: 'action', width: 120, fixed: 'right' as const,
      render: (_: any, r: PORow) =>
        r.printMethod === 'base' ? (
          <Button type="primary" size="small" icon={<PrinterOutlined />}
            onClick={() => navigate(`/admin/print?po=${encodeURIComponent(r.purchaseOrderNo)}`)}>
            去打印
          </Button>
        ) : (
          <Text type="secondary" style={{ fontSize: 12 }}>供应商自行打印</Text>
        ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>采购单打印列表</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          基于供应商-物料白名单自动判定打印方式（基地打印优先），仅显示未打印订单，打印后自动移除
        </Text>
      </div>

      {/* ===== 待打印列表 ===== */}
      <Card
        title={<Text strong style={{ fontSize: 16 }}>待打印列表（{pendingData.length}条记录）</Text>}
        style={{ borderRadius: 10, marginBottom: 24 }}
      >
        <Table
          columns={columns}
          dataSource={pendingData}
          rowKey="key"
          rowClassName={getRowClassName}
          scroll={{ x: 1020 }}
          size="middle"
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: ['10', '15', '20', '50'],
            showTotal: (t: number) => `共 ${t} 条`,
          }}
          locale={{ emptyText: '暂无待打印采购单' }}
          expandable={{
            expandedRowRender: (row: PORow) => (
              <div style={{ padding: '8px 16px' }}>
                {row.batches.map(b => (
                  <div key={b.batchId} style={{ marginBottom: 12 }}>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      批次 {b.batchId.slice(0, 8)}... | 来源: {b.source}
                    </Text>
                    <Table
                      columns={[
                        { title: '物料编号', dataIndex: 'materialCode', width: 120,
                          render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
                        { title: '物料名称', dataIndex: 'materialName', width: 160, ellipsis: true },
                        { title: '起始码', dataIndex: 'startCode', width: 120,
                          render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
                        { title: '结束码', dataIndex: 'endCode', width: 120,
                          render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
                        { title: '码总数', dataIndex: 'totalCount', width: 100, align: 'right' as const,
                          render: (v: number) => <Text style={{ fontSize: 12, fontWeight: 500 }}>{v.toLocaleString()}</Text> },
                        { title: '已用码', dataIndex: 'usedCount', width: 100, align: 'right' as const,
                          render: (v: number) => <Text style={{ fontSize: 12, fontWeight: 500 }}>{v.toLocaleString()}</Text> },
                      ]}
                      dataSource={b.items}
                      rowKey="materialCode"
                      size="small"
                      pagination={false}
                    />
                  </div>
                ))}
              </div>
            ),
            rowExpandable: () => true,
          }}
        />
      </Card>

      <style>{`
        .po-row--base td:first-child { border-left: 3px solid #ED6A0C !important; }
        .po-row--supplier td:first-child { border-left: 3px solid #1677FF !important; }
      `}</style>
    </div>
  );
}
